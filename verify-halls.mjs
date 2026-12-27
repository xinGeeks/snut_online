import {chartFrame} from './src/data/spatial.js'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const before=process.argv.includes('--before')
const server=before?await createServer({server:{host:'127.0.0.1',hmr:false}}):null
let browser
try{
  await mkdir('preview',{recursive:true})
  if(server)await server.listen()
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(!server)await page.context().setOffline(true)
  await page.goto(server?server.resolvedUrls.local[0]:new URL('./dist/campus.html',import.meta.url).href)
  await page.waitForSelector('#loading',{state:'detached'})
  await page.keyboard.press('u')
  for(const [key,name,slug,width,height] of [
    ['8','知行楼','zhixing-front',1623,957],['9','艺术楼','art',1587,784],['0','致远楼','zhiyuan',1333,736]
  ]){
    await page.setViewportSize({width,height})
    await page.keyboard.press(key)
    await page.waitForTimeout(420)
    assert.equal(await page.locator('#name').textContent(),name)
    await page.screenshot({path:'preview/'+(before?'before-':'east-')+slug+'.jpg',quality:95})
    console.log(key,name)
  }
  if(!before){
    await page.setViewportSize({width:1005,height:1261})
    await page.keyboard.press('0')
    await page.waitForTimeout(350)
    await page.screenshot({path:'preview/east-zhiyuan-portrait.jpg',quality:93})
    // Read map centres from the actual offline HUD, without exposing a scene API.
    await page.setViewportSize({width:720,height:420})
    const stops=await page.evaluate(async frameOrigin=>{
      const ctx=document.querySelector('#map').getContext('2d'),draw=ctx.drawImage
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const press=(code,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
      const tap=code=>{press(code);press(code,false)}
      const result=[]
      let x,z
      ctx.drawImage=function(img,u,v,w,h,...args){
        x=u+w/2+frameOrigin.x
        z=v+h/2+frameOrigin.z
        return draw.call(this,img,u,v,w,h,...args)
      }
      try{
        for(const key of ['8','9','0']){
          tap('Digit'+key)
          tap('KeyV')
          await frame()
          press('ShiftLeft');press('KeyW')
          for(let n=0,still=0;n<1100&&still<5;n++){
            const px=x,pz=z
            await frame()
            still=px===x&&pz===z?still+1:0
          }
          press('KeyW',false);press('ShiftLeft',false)
          result.push([x,z,document.querySelector('#name').textContent])
        }
      }finally{ctx.drawImage=draw}
      return result
    },chartFrame)
    console.log('Walk stops',stops)
    // Movement is split into collision checks no more than .35 units apart.
    const doors=[[782.085,558,'知行楼'],[841,499.9,'艺术楼'],[852,611.18,'致远楼']]
    for(const [i,[x,z,name]] of stops.entries()){
      const [doorX,doorZ,expected]=doors[i]
      assert.equal(name,expected)
      assert.ok(Math.hypot(x-doorX,z-doorZ)<.36,name)
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await server?.close()
}
