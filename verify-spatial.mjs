import {worldToChart,inBounds} from './src/logic/spatial.js'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

// Probe the actual assembled scene, without publishing debugging globals.
const server=await createServer({server:{host:'127.0.0.1',hmr:false},plugins:[{
  name:'campus-spatial-check',
  transform(source,id){
    if(id.endsWith('/src/main.js'))return source+`
      window.routePreview=()=>roadNetwork().findRoute([951,558],[520,1320])
      window.inspectCampus=()=>{
        const net=roadNetwork()
        const routes=[
          [[951,558],[520,1320]],
          [[951,558],[951,770]],
          [[850,520.91],[810,520.91]],
          [[925.7,1062.9],[927.3,1152.9]],
          [[925,727],[764,746]],
          [[925,858.5],[927.3,1152.9]],
          [[182,621],[244,731]],
          [[925,727],[764,1032]],
          [[274,1015.5],[303,1132]],
          [[244,837],[334.5,977.7]],
          [[282,376],[613.2,477.2]],
          [[107,652],[244,731]],
          [[574,220],[685.5,529.3]],
          [[686,262],[650,408]],
          // Cross both former dead ends and turn behind Zhixing.
          [[926.5,499],[685.5,529.3]],
          [[925,615],[699.45,603]],
          [[850,595.09],[850,520.91]],
          [[520,1320],[582.6,1224]],
          [[610.1,1271.3],[625.8,1202.6]],
          [[709,654],[708.2,711.6]],
          [[563,586.9],[556.7,547.4]],
          [[405.1,1120.5],[401.2,1182.1]],
          [[130,505],[148,1320]],
          [[514.3,762.9],[590.5,746.4]],
          [[288.2,1062.9],[274,1015.5]]
        ].map(([a,b])=>{
          const path=net.findRoute(a,b)
          if(!path)return null
          for(let i=1;i<path.length;i++){
            if(!net.clear(path[i-1],path[i]))throw Error('Route crosses obstruction')
          }
          const length=path.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-path[i][0],z-path[i][1]),0)
          return {from:path[0],to:path.at(-1),points:path.length,length:Math.round(length)}
        })
        const blocks=spatial.objects
        const reached=new Set([net.edges[0].from])
        for(const v of reached)for(const [n] of v.next)reached.add(n)
        const kerbHits=net.edges.filter(({a,b})=>walks.index.obstacleBetween(...a,...b,net.clearance))
        const blockedWalks=walks.runs.filter(({road,side,start,end})=>{
          const p=t=>road.point(t,side*(road.r+1.53))
          return spatial.obstacleBetween(...p(start),...p(end),.51)||walks.floor(...p((start+end)/2))<.17
        })
        const blockedZebra=walks.crossings.filter(({road,u})=>{
          const d=road.r+1
          return spatial.obstacleBetween(...road.point(u,-d),...road.point(u,d),.51)
        })
        const {trees,shrubs}=planting
        return {
          newTrees:trees.length,newShrubs:shrubs.length,
          plantingConflicts:[...trees,...shrubs].filter(([x,z,r=.31])=>inLake(x,z)||walks.index.obstacleAt(x,z,r)),
          missingTrunks:trees.filter(([x,z])=>free(x,z)||spatial.obstacleAt(x,z)?.name!=='校园乔木'),
          blockedSegments:net.blocked.map(({a,b})=>[a,b]),
          sidewalks:walks.runs.length,walkLength:Math.round(walks.runs.reduce((s,r)=>s+r.end-r.start,0)),
          crossings:walks.crossings.length,humps:walks.humps.length,
          kerbHits:kerbHits.map(({a})=>a),blockedWalks:blockedWalks.map(({road,side,start})=>road.point(start,side*(road.r+1.53))),
          blockedZebra:blockedZebra.map(({road,u})=>road.point(u)),
          disconnected:net.edges.filter(e=>!reached.has(e.from)).length,
          obstacles:blocks.length,drawn:blocks.filter(b=>b.draw).length,
          edges:net.edges.length,blocked:net.blocked.length,routes,
          invalid:net.edges.filter(({a,b})=>!net.clear(a,b)||!free(...a)||!free(...b)).length,
          halls:[[205,919],[229,919],[208,1064],[232,1226],[206,1250],[332,1250]].map(p=>spatial.obstacleAt(...p)?.name),
          perimeter:[[139,550],[931.5,814],[241,480],[508,420]].map(p=>spatial.obstacleAt(...p,.5)?.name),
          passages:[
            [[898,499],[898,520.91],[795,520.91],[779,518.91],[733,516.81],[685.5,529.3]],
            [[898,606],[898,595.09],[795,595.09],[779,597.09],[737,599.19],[699.45,603]],
            [[527.4,380],[536,413],[543.3,424.3],[574.8,418]],
            [[526.2,403.1],[531.7,424.4]],
            [[117,652],[148,652],[236,656]],
            [[235,919],[290,919],[290,913],[304,913],[304,977]],
            [[222,1064],[282,1064]],
            [[237,1220],[247,1209]],
            [[488,1101],[492,1101],[495,1101]],
            [[541,1101],[544,1101],[548,1101]],
            [[707,913],[707,933]],[[707,961],[707,1039]],
            [[707,1068],[707,1084]],[[857,1026],[857,1032]]
          ].map(points=>points.slice(1).every(([X,Z],i)=>{
            const [x,z]=points[i]
            const steps=Math.ceil(Math.hypot(X-x,Z-z)*3)
            for(let j=0;j<=steps;j++){
              const u=x+(X-x)*j/steps,v=z+(Z-z)*j/steps
              if(!free(u,v))throw Error('Courtyard blocked at '+u+','+v+' by '+JSON.stringify(spatial.obstacleAt(u,v,.51)))
            }
            return true
          })),
          poolDeck:[151,183,215].map(x=>Array.from({length:88},(_,i)=>free(x,530+i)).every(Boolean)),
          parkingClear:net.clear([285.8,1062.1],[288.2,1088.2]),
          runningTrack:Array.from({length:106},(_,i)=>free(889,1039+i)).every(Boolean),
          pools:[167,199].map(x=>spatial.obstacleAt(x,574)?.name),
          residences:[[866,706],[844,770],[866,1013]].map(p=>spatial.obstacleAt(...p)?.name),
          sport:[free(360,810),net.clear([360,810],[361,810]),free(167,606)],
          steps:[free(792,536),free(792,580),free(792,558)],
          lake:[free(545,1060),free(596,1035),free(611,1051)],
          fronts:[free(790,558),free(841,503),free(852,609)],
          centers:[[760,558],[826,490],[835,625.5]].map(p=>spatial.obstacleAt(...p)?.name)
        }
      }`
  }
}]})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'detached'})
  const radar=()=>page.locator('#map').evaluate(canvas=>canvas.toDataURL())
  const before=await radar()
  // Read the live radar layer before the HUD crops it to the camera.
  await page.evaluate(()=>{
    const ctx=document.querySelector('#map').getContext('2d'),draw=ctx.drawImage
    ctx.drawImage=function(layer,...args){
      ctx.drawImage=draw
      window.roadLayer=layer
      return draw.call(this,layer,...args)
    }
  })
  await page.keyboard.press('n')
  await page.waitForFunction(v=>document.querySelector('#map').toDataURL()!==v,before)
  await page.screenshot({path:'preview/spatial-east.jpg',quality:94})
  const result=await page.evaluate(()=>window.inspectCampus())
  const {blockedSegments,...summary}=result
  console.log(JSON.stringify(summary))
  assert.ok(result.newTrees>0&&result.newShrubs>0)
  assert.deepEqual(result.plantingConflicts,[])
  assert.deepEqual(result.missingTrunks,[])
  assert.deepEqual(blockedSegments.filter(([a,b])=>inBounds(...a)&&inBounds(...b)),[])
  await page.keyboard.press('n')
  await page.waitForFunction(v=>document.querySelector('#map').toDataURL()===v,before)
  assert.deepEqual(errors,[])
  assert.equal(result.invalid,0)
  assert.equal(result.disconnected,0)
  assert.deepEqual(result.kerbHits,[])
  assert.deepEqual(result.blockedWalks,[])
  assert.deepEqual(result.blockedZebra,[])
  assert.deepEqual(result.sport,[true,false,false])
  assert.deepEqual(result.steps,[false,false,true])
  assert.deepEqual(result.lake,[false,true,true])
  assert.ok(result.fronts.every(Boolean))
  assert.deepEqual(result.centers,['知行楼','艺术楼','致远楼'])
  assert.deepEqual(result.pools,['游泳池','游泳池'])
  assert.deepEqual(result.residences,['5号楼','6号楼','12号学生公寓'])
  assert.deepEqual(result.halls,['博学楼','博学楼','博思楼','博远楼','博远楼','博远楼'])
  assert.ok(result.perimeter.every(n=>n==='校园围栏'))
  assert.ok(result.passages.every(Boolean),'A courtyard passage is blocked')
  assert.ok(result.parkingClear)
  assert.ok(result.poolDeck.every(Boolean)&&result.runningTrack)
  const path=await page.evaluate(()=>window.routePreview())
  assert.ok(path)
  await page.setViewportSize({width:1100,height:1350})
  await page.evaluate(points=>{
    const map=document.createElement('canvas')
    map.width=1000;map.height=1310
    map.style='position:fixed;inset:0;z-index:1000'
    const c=map.getContext('2d')
    c.fillStyle='#102b33';c.fillRect(0,0,1000,1310)
    c.fillStyle='white';c.font='bold 24px Microsoft YaHei'
    c.fillText('南校区  /  车辆路网检查',26,42)
    c.font='16px Microsoft YaHei'
    for(const [x,color,text] of [[473,'#34f1e0','通过静态检查'],[641,'#ff6755','受阻或越界'],[785,'#ffda68','东门外至南门外']]){
      c.fillStyle=color;c.fillRect(x,30,26,5);c.fillText(text,x+34,39)
    }
    c.translate(-135,3)
    c.drawImage(window.roadLayer,0,70)
    c.translate(0,70)
    c.lineWidth=5;c.strokeStyle='#ffda68';c.lineJoin='round'
    c.beginPath();for(const p of points)c.lineTo(...p);c.stroke()
    for(const [[x,y],name] of [[points[0],'东门外'],[points.at(-1),'南门外']]){
      c.fillStyle='#102b33';c.fillRect(x-82,y-16,66,32)
      c.fillStyle='#ffda68';c.fillText(name,x-73,y+6)
      c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    }
    document.body.append(map)
    map.id='roadPreview'
  },path.map(p=>worldToChart(...p)))
  await page.locator('#roadPreview').screenshot({path:'preview/spatial-roads.png'})
  assert.ok(result.routes.every(Boolean))
  assert.ok(result.routes[12].length<500,'Northern approach takes a long detour')
  for(const [route,limit] of [[14,280],[15,260],[16,330]]){
    assert.ok(result.routes[route].length<limit,'Detour at Zhixing on route '+(route+1))
  }
}finally{
  await browser?.close()
  await server.close()
}
