import {checkLayout} from './scripts/check-layout.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'

// Fixed, fog-free orthographic cameras. Never ship the test camera in main.
const server=await createServer({server:{host:'127.0.0.1',hmr:false},plugins:[{
  name:'layout-check',
  transform(src,id){
    if(id.endsWith('/src/main.js'))return src+`
      window.auditPlan=([,x,z,w,h,width,height])=>{
        const plan=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,1600)
        plan.position.set(x,980,z)
        plan.up.set(0,0,-1);plan.lookAt(x,0,z)
        scene.fog.density=0
        eastVisibility(plan.position)
        updateShadow(renderer,530,800,true)
        renderer.setPixelRatio(1);renderer.setSize(width,height,false)
        renderer.render(scene,plan)
        return canvas.toDataURL('image/jpeg',.96)
      }
      window.groundView=([name,eye,target],profile=false)=>{
        if(profile){
          eastVisibility({x:eye[0],y:eye[1],z:eye[2]})
          updateGrass(eastDetails,new T.Vector3(...eye),true)
          planting?.update(new T.Vector3(...eye),true)
        }
        const cam=new T.PerspectiveCamera(60,1.6,.15,1600)
        cam.position.set(...eye)
        cam.lookAt(...target)
        updateShadow(renderer,eye[0],eye[2],true)
        renderer.setPixelRatio(1);renderer.setSize(1440,900,false)
        renderer.render(scene,cam)
        if(profile){
          const gl=renderer.getContext(),pixel=new Uint8Array(4)
          const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
          sync()
          const jpeg=canvas.toDataURL('image/jpeg',.96)
          const start=performance.now(),frames=12
          for(let i=0;i<frames;i++){
            cam.position.x+=.045
            renderer.render(scene,cam)
          }
          sync()
          const ms=+((performance.now()-start)/frames).toFixed(2)
          const {calls,triangles}=renderer.info.render
          const lawn=scene.getObjectByName('Campus lawn blades')
          const patches=lawn?.visible?lawn.count:0
          planting?.update(cam.position,false)
          if(lawn?.visible)throw Error('Grass still visible in low detail')
          return {jpeg,stats:{name,frames,ms,calls,triangles,patches}}
        }
        return canvas.toDataURL('image/jpeg',.96)
      }
      window.roadAudit=()=>{
        const net=roadNetwork(),seen=new Set(),parts=[]
        for(const {from} of net.edges)if(!seen.has(from)){
          const nodes=new Set([from])
          for(const node of nodes){
            seen.add(node)
            for(const [n] of node.next)nodes.add(n)
          }
          parts.push([nodes.size,from.p.map(Math.round)])
        }
        const blocked=net.blocked.filter(({a:[x,z]})=>x>144&&x<931&&z>320&&z<1284).map(({a,b})=>{
          const o=spatial.obstacleBetween(...a,...b,net.clearance)
          return [a.map(Math.round),o&&[o.name,o.x,o.z,o.w,o.d]]
        })
        return JSON.stringify({parts,blocked})
      }
      window.laneReport=()=>{
        const net=roadNetwork()
        return net.blocked.filter(({a:[x,z]})=>x>680&&x<940&&z>490&&z<622).map(({a,b})=>{
          const o=spatial.obstacleBetween(...a,...b,net.clearance)
          return [a.map(Math.round),o&&[o.name,o.x,o.z,o.w,o.d]]
        })
      }
      window.planData=()=>spatial.objects.filter(b=>b.draw)
    `
  }
}]})
const wings=process.argv.includes('--wings')
const perimeter=process.argv.includes('--perimeter')
const lanes=process.argv.includes('--lanes')
const roads=process.argv.includes('--roads')
const vegetation=process.argv.includes('--vegetation')
const views=vegetation?[
  ['track',[283,2.3,787.4],[334,4.35,792]],
  ['east',[719,3.1,604],[767,4,614]],
  ['lake',[536,3.2,1108],[580,6,1055]],
  ['garden',[709,2.4,986],[729,4,1006]],
  ['north',[422,3.1,346],[506,4,322]],
  ['meadow',[716,1.9,554],[717,2.4,495]],
  ['aerial',[879,141,703],[570,8,607]]
]:roads?[
  ['turn',[718,15,620],[751,0,596]],
  ['walk',[750,2.15,605.5],[786,1.25,601.6]],
  ['back',[731,3.2,535],[737,1.2,580]],
  ['crossing',[727,6,507],[739,0,524]],
  ['dorm',[764,3.5,882],[764,1.1,949]],
  ['track',[278,4,787],[376,1,780]],
  ['plan',790,555,300,187.5,1600,1000]
]:lanes?[
  ['plan',813,558,268,167.5,1600,1000],
  ['south',[806,3,595.1],[738,3,602]],
  ['north',[806,3,520.9],[738,3,514]],
  ['corner',[712,21,624],[757,0,596]],
  ['back',[733,6,561],[736,2,604]],
  ['approach',[740,4.4,602],[825,2,596]],
  ['entry',[876,34,566],[781,0,558]]
]:perimeter?[
  ['north',520,363,890,350,1780,700],
  ['gate',[527,4.3,380],[541,4.1,416]],
  ['inside',[556,8,427],[525,3,406]],
  ['street',[427,6,344],[515,5,322]],
  ['district',[774,115,443],[640,6,337]],
  ['west',[111,5,648],[154,4,650]],
  ['campus',520,760,960,1200,1440,1800]
]:wings?[
  ['west',258,1063,255,456,1020,1824],
  ['boxue',[327,49,952],[230,8,917]],
  ['bosi',[334,63,1118],[199,11,1066]],
  ['boyuan',[295,67,1156],[247,9,1243]],
  ['east',788,866,304,518,1094,1864],
  ['dorms',[914,84,783],[785,8,668]],
  ['garden',[757,18,982],[700,8,953]]
]:[
  ['campus',520,760,960,1200,1920,2400],
  ['sports',300,630,480,400,1440,1200],
  ['track',823,1054,360,300,1440,1200],
  ['housing',783,743,360,300,1440,1200],
  ['north',475,383,720,360,1440,720],
  ['west',268,1073,360,300,1440,1200],
  ['south',532,1192,900,360,1800,720]
]
const before=process.argv.includes('--before')
let browser
try{
  await mkdir('preview',{recursive:true})
  await server.listen()
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'detached',timeout:45000})
  if(vegetation)await page.emulateMedia({reducedMotion:'reduce'})
  const stats=[]
  const group=vegetation?'vegetation':roads?'roads':lanes?'lanes':perimeter?'perimeter':wings?'wings':'layout'
  const prefix='preview/'+group+'-'+(before?'old-':'new-')
  for(const view of views){
    const output=await page.evaluate(([v,profile])=>v.length===3?window.groundView(v,profile):window.auditPlan(v),[view,vegetation])
    if(vegetation)stats.push(output.stats)
    const url=vegetation?output.jpeg:output
    await writeFile(prefix+view[0]+'.jpg',Buffer.from(url.split(',')[1],'base64'))
    console.log(view[0])
  }
  if(vegetation){
    console.table(stats)
    if(!before){
      assert.ok(stats.find(s=>s.name==='meadow').patches>0)
      assert.equal(stats.find(s=>s.name==='aerial').patches,0)
    }
    await writeFile(prefix+'profile.json',JSON.stringify(stats,null,2))
  }
  if(roads){
    console.log('Road audit',await page.evaluate(()=>window.roadAudit()))
  }
  const blocks=await page.evaluate(()=>window.planData())
  if(lanes&&!before)assert.deepEqual(await page.evaluate(()=>window.laneReport()),[],'East approach obstructed')
  if(!before){
    checkLayout(blocks)
    if(!vegetation&&!roads&&!lanes&&!wings&&!perimeter)for(const view of [['poolside',[176,3,619],[183,1.7,555]],['trackside',[865,2.12,1120],[881,4,1050]]]){
      const url=await page.evaluate(v=>window.groundView(v),view)
      await writeFile(prefix+view[0]+'.jpg',Buffer.from(url.split(',')[1],'base64'))
    }
    await page.context().setOffline(true)
    await page.goto(new URL('./preview/compare.html#'+group,import.meta.url).href)
    for(let i=1;i<=views.length;i++){
      await page.keyboard.press(String(i))
      await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
      assert.equal(await page.locator('button[aria-pressed=true]').count(),1)
    }
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
