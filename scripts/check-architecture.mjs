// Architecture guard: keeps the dependency arrows pointing one way.
//   data  <-  logic  <-  ui  <-  app/main
// Render/scene-building modules are a peer presentation layer: they may read
// data/logic but must not reach back into ui/, app/ or main.js.
import {readdir,readFile} from 'node:fs/promises'
import {dirname,join,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=join(dirname(fileURLToPath(import.meta.url)),'..')
const files=[]
async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const full=join(dir,entry.name)
    if(entry.isDirectory())await walk(full)
    else if(entry.name.endsWith('.js'))files.push(full)
  }
}
await walk(join(root,'src'))

const relOf=file=>relative(root,file).split(sep).join('/')
const layerOf=rel=>{
  if(rel==='src/main.js')return 'main'
  if(rel.startsWith('src/data/'))return 'data'
  if(rel.startsWith('src/logic/'))return 'logic'
  if(rel.startsWith('src/ui/'))return 'ui'
  if(rel.startsWith('src/app/'))return 'app'
  return 'render'
}
const allowed={
  data:[],
  logic:['data','logic'],
  ui:['data','logic','ui'],
  app:['data','logic','ui','app','render'],
  render:['data','logic','render'],
  main:['data','logic','ui','app','render','main']
}
const errors=[]
const graph=new Map()
for(const file of files){
  const rel=relOf(file)
  const source=await readFile(file,'utf8')
  const deps=new Set()
  for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)){
    const spec=match[1]
    if(!spec.startsWith('.'))continue
    const target=relOf(join(dirname(file),spec.split('?')[0].split('#')[0]))
    deps.add(target)
    if(!target.startsWith('src/'))continue // assets such as models/ and maps/
    const from=layerOf(rel),to=layerOf(target)
    if(!allowed[from].includes(to))errors.push(`${rel} (${from}) -> ${target} (${to})`)
  }
  graph.set(rel,[...deps].filter(d=>d.startsWith('src/')))
}
// Depth-first cycle check over every source module.
const colour=new Map()
function visit(node,stack){
  if(colour.get(node)===1){
    errors.push('dependency cycle: '+[...stack,node].join(' -> '))
    return
  }
  if(colour.get(node)===2)return
  colour.set(node,1)
  for(const next of graph.get(node)||[])if(graph.has(next))visit(next,[...stack,node])
  colour.set(node,2)
}
for(const node of graph.keys())visit(node,[])
if(errors.length){
  console.error('Architecture boundary violations:\n'+errors.join('\n'))
  process.exit(1)
}
console.log(`Architecture OK: ${files.length} modules, no dependency cycles, layer imports follow data <- logic <- ui <- app/main.`)
