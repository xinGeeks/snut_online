// Fixed desktop cameras. Inject the pose setter only into the test server.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'

const pools=process.argv.includes('--pools')
const gate=process.argv.includes('--gate')
const green=process.argv.includes('--green')
const street=process.argv.includes('--street')
const daylight=process.argv.includes('--daylight')
const views=daylight?[
  ['reference',[981,26.8,558],[925,23.35,558],1967,1188],
  ['gate',[981,26.8,558],[925,23.35,558],1440,1264],
  ['entry',[912,2.12,547.6],[866,6.25,557]],
  ['walk',[950,2.12,558],[930,5.142704,558]],
  ['trees',[866,2.12,535],[853,5.6,528]],
  ['north',[833,21.7,583],[833,8.4,501],1587,784],
  ['skyline',[888,64,523],[377,24,419],1600,900]
]:street?[
  ['parking',[862,2.12,522],[854,1.68,516]],
  ['art',[839.8,2.12,514.3],[835.6,6.4,499]],
  ['windows',[829.2,2.12,504.4],[825.7,3.08,499]],
  ['zhiyuan',[854.4,2.12,601.2],[852,4.51,612.1]],
  ['doors',[789,7.52,561],[781.49,7.58,558]],
  ['zhixing',[832,2.12,565],[776,20,558]],
  ['aerial',[833,21.7,583],[833,8.4,501],1587,784]
]:green?[
  ['trees',[866,2.12,535],[853,5.6,528]],
  ['sun',[874,2.12,581],[851,3.55,590]],
  ['garden',[818,2.12,547.8],[807,1.05,533]],
  ['parking',[862,2.12,522],[854,1.68,516]],
  ['plaza',[897,2.12,541],[850,10.4,532]],
  ['art',[833,21.7,583],[833,8.4,501],1587,784],
  ['reference',[981,26.8,558],[925,23.35,558],1967,1188]
]:gate?[
  ['walk',[950,2.12,558],[930,5.142704,558]],
  ['reference',[981,26.8,558],[925,23.35,558],1967,1188],
  ['stone',[933.6,2.12,561.2],[925.5,1.95,558]],
  ['arcade',[934,2.12,574],[920,2.24,574]],
  ['entry',[912,2.12,547.6],[866,6.25,557]],
  ['plaza',[897,2.12,541],[850,10.4,532]],
  ['exit',[905,2.12,564],[926,4,558]]
]:pools?[
  ['pool-road',[825,7.4,522],[805,-2.35,522],1005,1261],
  ['pool-road-left',[825,7.4,594],[805,-2.35,594],1005,1261],
  ['pool',[824,6.4,560],[792,1.7,570.6],1005,1261],
  ['pool-mark',[821,7.4,560],[792,-2.15,570.9],1005,1261],
  ['pool-near',[809,2.12,582],[792,1.6,578]],
  ['pool-pair',[822,24,558],[792,1.2,558],1600,900],
  ['pool-right',[812,5.7,546],[792,1.6,537]]
]:[
  ['reference',[981,26.8,558],[925,23.35,558],1967,1188],
  ['walk',[950,2.12,558],[930,5.142704,558]],
  ['plaza',[897,2.12,541],[850,10.4,532]],
  ['trees',[866,2.12,535],[853,5.6,528]],
  ['zhixing',[832,2.12,565],[776,20,558]],
  ['arcade',[934,2.12,574],[920,2.24,574]],
  ['parking',[862,2.12,522],[854,1.68,516]]
]
const server=await createServer({server:{host:'127.0.0.1',port:5297,hmr:false},plugins:[{
  name:'east-test-cameras',
  transform(src,id){
    if(id.endsWith('/src/main.js'))return src+`
      window.testGrass=()=>{
        const grass=eastDetails.getObjectByName('Near lawn blades')
        return grass?.visible?grass.count:0
      }
      window.testPools=()=>{
        const pool=scene.getObjectByName('Zhixing garden pools')
        const positions=pool.geometry.attributes.position
        const corners=[]
        for(let i=0;i<positions.count;i++){
          const p=pool.localToWorld(new T.Vector3().fromBufferAttribute(positions,i))
          corners.push([p.x,Math.abs(p.z-558)].map(x=>+x.toFixed(2)))
        }
        return {corners,blocked:!free(792,536)&&!free(792,580),stairs:free(792,558)}
      }
      window.testStreet=()=>{
        let cars=0,wood=0,missing=0
        const matrix=new T.Matrix4()
        eastDetails.traverse(o=>{
          if(!o.isInstancedMesh)return
          if(o.material.name==='Paint')cars+=o.count
          else if(o.material.name==='Bark')wood+=o.count
          else return
          for(let index=0;index<o.count;index++){
            o.getMatrixAt(index,matrix)
            const [x,y,z]=matrix.elements.slice(12,15)
            if(y!==0||free(x,z))missing++
          }
        })
        return {cars,trees:wood/2,missing,clear:free(862,522)&&free(866,535)}
      }
      window.testApproaches=()=>{
        const routes=[
          [856,558,-1,0,73,5.4,781.5,558],
          [841,583,0,-1,82.5,.4,841,499.4],
          [852,561,0,1,49.5,.6,852,611.7]
        ]
        return routes.map(([x,z,dx,dz,length,height,wallX,wallZ])=>{
          let prev=0
          for(let n=0;n<=length*4;n++){
            const px=x+n*.25*dx,pz=z+n*.25*dz,h=eastFloor(px,pz)
            if(!free(px,pz)||h<prev||h-prev>.181)return {px,pz,prev,h}
            prev=h
          }
          return Math.abs(prev-height)<.001&&!free(wallX,wallZ)
        })
      }
      window.testGates=()=>{
        const x=926.37
        const advance=(px,z,walking=true,count=80)=>{
          for(let i=0;i<count;i++)updateGates({x:px,z},walking,1/60)
        }
        const results=[]
        for(const side of [-1,1])for(const offset of [15.395,17.985]){
          const z=558+side*offset
          const other=558+side*(offset===15.395?17.985:15.395)
          for(const direction of [-1,1]){
            const start=x+direction*2.8
            advance(start,z,false)
            const closed=!free(x,z)&&free(start,z)
            advance(start,z,true,8)
            const opening=!free(x,z)
            advance(start,z)
            const open=free(x,z)&&!free(x,other)&&!free(x,558+side*16.85)
            advance(x,z)
            const held=free(x,z)
            advance(x-direction*5,z)
            results.push(closed&&opening&&open&&held&&!free(x,z))
          }
        }
        return results
      }
      window.testCamera=([name,pos,target])=>{
        setFlight(name!=='access')
        eye.set(...pos)
        camera.lookAt(...target)
        state.yaw=camera.rotation.y
        state.pitch=camera.rotation.x+(name==='reference'?.092:0)
        state.dirty=true
      }`
  }
}]})
let browser
try{
  await mkdir('preview',{recursive:true})
  await server.listen()
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'detached'})
  if(!process.argv.includes('--assets-before')&&!process.argv.includes('--before')){
    const counts=await page.evaluate(()=>window.testStreet())
    console.log(counts)
    assert.deepEqual(counts,{cars:30,trees:52,missing:0,clear:true})
    assert.deepEqual(await page.evaluate(()=>window.testApproaches()),[true,true,true])
    if(pools){
      const {corners,blocked,stairs}=await page.evaluate(()=>window.testPools())
      assert.ok(blocked&&stairs)
      const rim=[[783.98,9.33],[783.98,34.22],[800.02,9.33],[800.02,34.22]]
      assert.deepEqual(corners.sort(),[...rim,...rim].sort())
    }
  }
  await page.keyboard.press('u')
  if(street||daylight){
    await page.setViewportSize({width:1920,height:1080})
    const measurements=await page.evaluate(async()=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const samples=[]
      for(let i=-30;i<=240;i++){
        const x=880-70*Math.max(0,i)/240
        window.testCamera(['drive',[x,2.12,522],[x-17,3.5,514]])
        const now=await frame()
        if(i>=0)samples.push(now)
      }
      const durations=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b)
      return {frames:240,viewport:[innerWidth,innerHeight],fps:+(240000/(samples.at(-1)-samples[0])).toFixed(1),
        medianFrameMs:+durations[119].toFixed(1),p95FrameMs:+durations[227].toFixed(1)}
    })
    console.log(measurements)
    await writeFile('preview/'+(daylight?'daylight-':'street-')+(process.argv.includes('--before')?'old':'new')+'-benchmark.json',JSON.stringify(measurements,null,2))
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  if(green&&!process.argv.includes('--before')){
    await page.setViewportSize({width:1440,height:900})
    assert.equal(await page.evaluate(()=>window.testGrass()),0)
    await page.evaluate(v=>window.testCamera(v),views[2])
    await page.waitForFunction(()=>window.testGrass()>0)
    await page.selectOption('#quality','low',{force:true})
    await page.waitForFunction(()=>window.testGrass()===0)
    await page.selectOption('#quality','auto',{force:true})
    await page.waitForFunction(()=>window.testGrass()>0)
    // Check the actual tree pixels with the camera parked. This crop excludes
    // the water and HUD, both of which can move independently of the wind.
    const canopy=()=>page.screenshot({clip:{x:680,y:164,width:312,height:287}})
    for(const reducedMotion of ['no-preference','reduce']){
      await page.emulateMedia({reducedMotion})
      await page.evaluate(v=>window.testCamera(v),views[0])
      await page.waitForTimeout(350)
      const a=await canopy()
      await page.waitForTimeout(500)
      assert.equal(a.equals(await canopy()),reducedMotion==='reduce','Wind: '+reducedMotion)
    }
    await page.emulateMedia({reducedMotion:'no-preference'})
    console.log('Verified grass distance, quality switching and wind motion preferences')
  }
  if(gate&&!process.argv.includes('--before')){
    assert.deepEqual(await page.evaluate(()=>window.testGates()),Array(8).fill(true))
    await page.setViewportSize({width:1440,height:900})
    await page.evaluate(()=>window.testCamera(['access',[929.78,2.12,573.4],[926.37,1.37,573.4]]))
    await page.waitForTimeout(750)
    await page.screenshot({path:'preview/gate-open.jpg',quality:95})
    await page.evaluate(()=>window.testCamera(['reader',[929.26,2.12,572.85],[927.35,1.64,572.1]]))
    await page.waitForTimeout(1400)
    await page.screenshot({path:'preview/gate-reader.jpg',quality:95})
    console.log('Verified four gates in both directions')
  }
  for(const view of views){
    const [name,,,width=1440,height=900]=view
    await page.setViewportSize({width,height})
    await page.evaluate(view=>window.testCamera(view),view)
    await page.waitForTimeout(300)
    const prefix=daylight?(process.argv.includes('--before')?'daylight-old-':'daylight-new-'):
      street?(process.argv.includes('--before')?'street-old-':'street-new-'):
      green?(process.argv.includes('--before')?'green-old-':'green-new-'):
      gate?(process.argv.includes('--before')?'gate-old-':'gate-new-'):
      process.argv.includes('--assets-before')?'previous-':process.argv.includes('--before')?'before-':'east-'
    await page.screenshot({path:'preview/'+prefix+name+'.jpg',quality:95})
    console.log(name)
  }
  if(!pools&&!process.argv.includes('--before')&&!process.argv.includes('--assets-before')){
    await page.context().setOffline(true)
    await page.goto(new URL('./preview/compare.html'+(daylight?'#daylight':street?'#street':green?'#green':gate?'#gate':''),import.meta.url).href)
    const buttons=page.locator('nav button')
    assert.equal(await buttons.count(),views.length)
    for(const [i,view] of views.entries()){
      await buttons.nth(i).click()
      const [a,b]=await page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{
        await img.decode()
        return [img.naturalWidth,img.naturalHeight]
      })))
      assert.deepEqual(a,b,view[0])
      assert.ok(a[0]>=1440)
    }
    const slider=page.locator('input')
    const bounds=await slider.boundingBox()
    await slider.click({position:{x:bounds.width*.25,y:50}})
    const split=await page.locator('figure').evaluate(el=>parseFloat(el.style.getPropertyValue('--split')))
    assert.ok(split>22&&split<28)
    console.log('Offline comparison verified')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
