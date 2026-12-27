import {chartFrame} from './src/data/spatial.js'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  await mkdir('preview',{recursive:true})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.context().setOffline(true)
  await page.goto(new URL('./dist/campus.html',import.meta.url).href)
  await page.waitForSelector('#loading',{state:'detached',timeout:30000})
  async function shot(name){
    await page.waitForTimeout(350)
    await page.screenshot({animations:'disabled',path:'preview/'+name+'.jpg',quality:92})
    console.log(name,await page.locator('#name').innerText())
  }
  await shot('east-start')
  await page.keyboard.press('b')
  assert.equal(await page.locator('#name').innerText(),'北门')
  assert.equal(await page.locator('nav .active').innerText(),'北门')
  await shot('north-gate')
  await page.keyboard.press('v')
  assert.equal(await page.locator('#fly span').innerText(),'步行')
  await page.getByRole('button',{name:'北门'}).click()
  assert.equal(await page.locator('nav .active').innerText(),'北门')
  await page.keyboard.press('7')
  const mapPixels=()=>page.locator('#map').evaluate(el=>el.toDataURL())
  await page.waitForFunction(()=>document.querySelector('nav .active')?.textContent==='东门')
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const originalMap=await mapPixels()
  await page.keyboard.press('n')
  await page.waitForFunction(v=>document.querySelector('#map').toDataURL()!==v,originalMap)
  await page.keyboard.press('n')
  await page.waitForFunction(v=>document.querySelector('#map').toDataURL()===v,originalMap)
  await page.keyboard.press('3')
  await shot('lake')
  const names=['南门','图书馆','天汉湖','明德楼','田径场','全景','东门']
  for(const i of [1,2,4,5,6,7]){
    await page.keyboard.press(String(i))
    assert.equal(await page.locator('#name').innerText(),names[i-1])
    await shot(['gate','library','lake','mingde','stadium','campus','east-gate'][i-1])
  }
  await page.setViewportSize({width:1005,height:1261})
  await shot('east-portrait')
  await page.setViewportSize({width:800,height:500})
  // Walk through both openings and verify the centre stone stops the camera.
  const paths=await page.evaluate(async frameOrigin=>{
    const ctx=document.querySelector('#map').getContext('2d')
    const draw=ctx.drawImage
    let x,z
    ctx.drawImage=function(img,u,v,w,h,...args){
      x=u+w/2+frameOrigin.x
      z=v+h/2+frameOrigin.z
      return draw.call(this,img,u,v,w,h,...args)
    }
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
    const paths=[]
    try{
      for(const side of ['KeyA','KeyD',null]){
        document.querySelector('nav button[data-view="6"]').click()
        document.querySelector('#fly').click()
        await frame()
        key('keydown','ShiftLeft')
        if(side){
          key('keydown',side)
          for(let i=0;i<240&&Math.abs(z-558)<15.1;i++)await frame()
          key('keyup',side)
        }
        key('keydown','KeyW')
        // Sprinting players may reach a closed wing before its swing completes.
        let stalled=0
        for(let i=0;i<600&&x>912;i++){
          const prev=x
          await frame()
          if(prev!==x)stalled=0
          else if(!side||x<926||x>928)break
          else if(!stalled)stalled=performance.now()
          else if(performance.now()-stalled>1000)throw Error('Gate did not release')
        }
        key('keyup','KeyW')
        key('keyup','ShiftLeft')
        paths.push([x,z])
        if(side==='KeyA'){
          const walk=async(code,until)=>{
            key('keydown',code)
            const t=performance.now()
            for(let j=0;!until();j++){
              if(performance.now()-t>30000)throw Error('Walk stalled at '+x+', '+z)
              if(j%40===0){
                key('keydown','ShiftLeft')
                key('keydown',code)
              }
              await frame()
            }
            key('keyup',code)
          }
          key('keydown','ShiftLeft')
          await walk('KeyW',()=>x<869)
          await walk('KeyD',()=>z<558.6)
          await walk('KeyW',()=>x<784)
          key('keyup','ShiftLeft')
          paths.push([x,z])
        }
      }
      return paths
    }finally{ctx.drawImage=draw}
  },chartFrame)
  console.log('East entrance paths',paths)
  assert.ok(paths[0][0]<=912&&paths[0][1]>568)
  assert.ok(paths[1][0]<784&&Math.abs(paths[1][1]-558)<1)
  assert.ok(paths[2][0]<=912&&paths[2][1]<548)
  assert.ok(paths[3][0]>927&&paths[3][0]<929)
  await page.setViewportSize({width:1440,height:900})
  await page.keyboard.press('7')
  await page.keyboard.press('v')
  await shot('east-walk')
  await page.setViewportSize({width:1440,height:900})
  await page.getByRole('button',{name:'南门'}).click()
  await page.keyboard.press('v')
  assert.equal(await page.locator('#fly span').innerText(),'步行')
  const radar=()=>page.locator('#map').evaluate(el=>el.toDataURL())
  const a=await radar()
  await page.keyboard.down('w')
  await page.waitForTimeout(650)
  await page.keyboard.up('w')
  assert.ok(await radar()!==a)
  const stopped=await radar()
  await page.waitForTimeout(260)
  assert.equal(await radar()===stopped,true,'Camera kept moving after W was released')
  // The map crops around the camera. Read that crop to measure travel per frame.
  async function checkMovement(baseSpeed){
    const speeds=await page.evaluate(async()=>{
      const ctx=document.querySelector('#map').getContext('2d')
      const draw=ctx.drawImage
      let position
      ctx.drawImage=function(img,x,y,w,h,...args){
        position=[x+w/2,y+h/2]
        return draw.call(this,img,x,y,w,h,...args)
      }
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
      const steps=[]
      try{
        key('keydown','KeyW')
        let last=await frame()
        async function sample(){
          const prev=position
          const now=await frame()
          const dt=Math.min(.065,(now-last)/1000)
          steps.push([(position[0]-prev[0])/dt,(position[1]-prev[1])/dt])
          last=now
        }
        await sample()
        key('keydown','ShiftLeft')
        await sample()
        key('keyup','ShiftLeft')
        await sample()
        key('keyup','KeyW')
        for(const code of ['KeyS','KeyA','KeyD']){
          key('keydown',code)
          await sample()
          key('keyup',code)
        }
        return steps
      }finally{ctx.drawImage=draw}
    })
    for(const [i,[x,z]] of speeds.entries()){
      assert.ok(Math.abs(Math.hypot(x,z)-baseSpeed*(i===1?2.85:1))<.01)
    }
    assert.ok(speeds[0][1]<0&&speeds[3][1]>0&&speeds[4][0]<0&&speeds[5][0]>0)
  }
  await checkMovement(5.9)
  await page.keyboard.press('v')
  await checkMovement(17)
  await page.mouse.dblclick(640,440)
  await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#world'),null,{timeout:4000})
  const facing=await radar()
  await page.mouse.move(710,445)
  await page.waitForTimeout(180)
  assert.ok(await radar()!==facing)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForFunction(()=>!document.pointerLockElement)
  await page.mouse.move(600,450)
  await page.mouse.down()
  await page.mouse.move(660,470)
  await page.mouse.up()
  await page.keyboard.press('h')
  assert.ok(await page.locator('dialog').isVisible())
  await page.selectOption('#quality','low')
  await page.waitForTimeout(200)
  await page.selectOption('#quality','auto')
  await page.keyboard.press('Escape')
  await page.keyboard.press('u')
  assert.ok(await page.locator('#hud').isHidden())
  await page.keyboard.press('u')
  if(!process.argv.includes('--desktop')){
    await page.keyboard.press('3')
    await page.setViewportSize({width:390,height:830})
    await shot('portrait')
    await page.close()
    const phone=await browser.newPage({viewport:{width:390,height:830},hasTouch:true,isMobile:true,deviceScaleFactor:2})
    phone.on('pageerror',e=>errors.push(e.message))
    phone.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await phone.context().setOffline(true)
    await phone.goto(new URL('./dist/campus.html',import.meta.url).href)
    await phone.waitForSelector('#loading',{state:'detached'})
    assert.ok(await phone.locator('.stick').isVisible())
    await phone.locator('#fly').tap()
    assert.equal(await phone.locator('#fly span').innerText(),'步行')
    await phone.getByRole('button',{name:'天汉湖'}).tap()
    await phone.waitForTimeout(400)
    await phone.screenshot({path:'preview/mobile.jpg',quality:93})
    await phone.getByRole('button',{name:'东门'}).tap()
    assert.equal(await phone.locator('#name').innerText(),'东门')
    await phone.waitForTimeout(350)
    await phone.screenshot({path:'preview/east-mobile.jpg',quality:92})
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  if(errors.length)console.error(errors)
}

