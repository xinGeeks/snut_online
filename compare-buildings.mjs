import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const views=[
 ['bowen',[532,4,492],[532,6.7,463.5]],
 ['mingde',[507,4.5,958],[527,12,919]],
 ['zhixing',[934,4,558],[760,18,558]],
 ['library',[461,6,1080],[522,19,1150]],
 ['boxue',[332,52,919],[224,13,919]],
 ['boxue-entrance',[267,3.2,915],[228,10,919]],
 ['9a',[622,3.3,1017],[597,10,972]],
 ['mingde-full',[518,11,1083],[518,16,930]],
 ['zhixing-stairs',[831,3.3,584],[777,11,558]],
 ['library-entry',[522,3,1239],[520,13,1186]],
 ['towers',[572,8,1068],[671,23,1090]],['dorms',[707,4.5,1006],[736,9,956]],
 ['south',[520,4,1336],[520,11,1275]],
 ['stand',[305,4,653],[190,10,652]]
]
const root='preview/photo-models/'
views.push(
 ['mingde-square',[505,3.3,981],[529,13.44,923]],
 ['9a-end',[535,3.9,1011],[556,10.1,984]],
 ['lake-plan',[586,44,1100],[521,10,951]],
 ['tower-close',[633,4.3,1121],[701,29,1184]],
 ['library-door',[499,2.1,1211],[518,9,1190]],
 ['library-end',[398,13.4,1158],[463,30,1164]],
 ['axis',[979,3.6,558],[780,21.4,558]],
 ['stand-wide',[340,5.7,655],[257,9.8,634]],
 ['boxue-end',[328,6.3,884],[309,11,889]]
)
const server=await createServer({server:{host:'127.0.0.1',hmr:false},plugins:[{name:'photo-check',transform(src,id){
 if(id.endsWith('/src/main.js'))return src+`
 window.snap=([name,eye,target])=>{
  const cam=new T.PerspectiveCamera(51,1.6,.16,1800)
  cam.position.set(...eye);cam.lookAt(...target)
  eastVisibility(cam.position)
  planting?.update(cam.position,true)
  updateGrass(eastDetails,cam.position,true)
  updateShadow(renderer,eye[0],eye[2],true)
  renderer.setPixelRatio(1);renderer.setSize(1440,900,false)
  renderer.render(scene,cam)
  return canvas.toDataURL('image/jpeg',.96)
 }`
}}]})
let browser
try{
 await mkdir(root,{recursive:true})
 await server.listen()
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage({reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForSelector('#loading',{state:'detached',timeout:60000})
 for(const v of views){
  const jpeg=await page.evaluate(p=>window.snap(p),v)
  await writeFile(root+v[0]+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
 }
 assert.deepEqual(errors,[])
 console.log(views.length,'camera views saved')
}finally{await browser?.close();await server.close()}
