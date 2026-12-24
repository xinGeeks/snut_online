import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const server=await preview({preview:{host:'127.0.0.1',port:5296,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[],results=[]
const fullHD=process.argv.includes('--1080p')
const desktopOnly=fullHD||process.argv.includes('--desktop')
const frames=fullHD?300:60
try{
  await mkdir('preview',{recursive:true})
  for(const phone of desktopOnly?[false]:[false,true]){
    const width=phone?390:fullHD?1920:1440,height=phone?830:fullHD?1080:900
    const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto('http://127.0.0.1:5296/')
    await page.waitForSelector('#loading',{state:'detached'})
    assert.equal(await page.locator('#name').innerText(),'东门')
    const test=await page.evaluate(async frames=>{
      const canvas=document.querySelector('#world')
      const gl=canvas.getContext('webgl2')
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      const times=[]
      const next=()=>new Promise(r=>requestAnimationFrame(r))
      let prev=await next()
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
      for(let i=0;i<frames+5;i++){
        const t=await next()
        if(i>=5)times.push(t-prev)
        prev=t
      }
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
      const fps=frames*1000/times.reduce((a,b)=>a+b)
      times.sort((a,b)=>a-b)
      return {renderer,renderSize:[canvas.width,canvas.height],fps:Math.round(fps*10)/10,medianFrameMs:Math.round(times[frames/2]*10)/10,p95FrameMs:Math.round(times[Math.ceil(frames*.95)-1]*10)/10}
    },frames)
    const result={mode:phone?'mobile emulation':'desktop',viewport:[width,height],...test}
    console.log(result)
    results.push(result)
    if(!phone&&!fullHD){
      await page.setViewportSize({width:1967,height:1188})
      await page.keyboard.press('7')
      await page.keyboard.press('u')
      await page.mouse.move(1000,610)
      await page.mouse.down()
      await page.mouse.move(1000,587)
      await page.mouse.up()
      await page.waitForTimeout(400)
      await page.screenshot({path:'preview/east-reference.jpg',quality:95})
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  const report=fullHD?'benchmark-1080p':desktopOnly?'benchmark-desktop':'benchmark'
  await writeFile('preview/'+report+'.json',JSON.stringify({browser:browser.version(),frames,results},null,2))
} finally {
  await browser.close()
  await server.close()
}

