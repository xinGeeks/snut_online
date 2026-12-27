import {defineConfig} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {basename,join,extname} from 'node:path'

// Keep a regular deployable build and an offline copy with no fetches or module imports.
export default defineConfig({
  base:'./',
  build:{modulePreload:false,chunkSizeWarningLimit:600},
  plugins:[{
    name:'portable-campus',
    async writeBundle(options,bundle){
      const files=Object.values(bundle)
      let script=files.find(f=>f.type==='chunk'&&f.isEntry).code
      // Web builds use cacheable asset URLs. Only the offline copy embeds them.
      const mime={'.glb':'model/gltf-binary','.hdr':'application/octet-stream','.bin':'application/octet-stream','.jpg':'image/jpeg','.png':'image/png'}
      for(const f of files){
        const type=mime[extname(f.fileName)]
        if(!type)continue
        const ref='new URL("'+basename(f.fileName)+'",import.meta.url).href'
        if(!script.includes(ref))throw Error('Missing offline reference to '+f.fileName)
        const data='data:'+type+';base64,'+Buffer.from(f.source).toString('base64')
        script=script.replaceAll(ref,()=>JSON.stringify(data))
      }
      const style=files.find(f=>f.fileName.endsWith('.css')).source
      const license=await readFile('node_modules/three/LICENSE','utf8')
      const html=files.find(f=>f.fileName==='index.html').source
        .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+style+'</style>')
        .replace(/<script type="module"[^>]*><\/script>/,()=>'<!-- '+license+' -->\n<script type="module">'+script.replaceAll('</script','<\\/script')+'</script>')
      await writeFile(join(options.dir,'campus.html'),html)
    }
  }]
})

