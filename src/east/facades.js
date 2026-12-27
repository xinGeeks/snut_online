import * as T from 'three'
import {box,cyl,paint,panel,pick,rnd,pi,label,rod,V} from '../world.js'
import {eastDetails} from './materials.js'
import {glaze} from './glass.js'

// Independent panes with recessed frames, blinds and dark sills. The same atlas
// is instanced across the front, rear and side elevations.
const panes=glaze(new T.MeshLambertMaterial({map:paint(256,256,c=>{
  c.fillStyle='#524f51';c.fillRect(0,0,256,256)
  c.fillStyle='#1e2834';c.fillRect(4,6,248,244)
  c.clearRect(9,11,238,232)
  c.fillStyle='#34465850';c.fillRect(9,11,238,232)
  c.fillStyle='#150f1f61';c.fillRect(4,6,242,18);c.fillRect(4,6,14,237)
  c.fillStyle='#b4b5ac';c.fillRect(0,249,256,7)
})}),'window')
const curtain=glaze(new T.MeshLambertMaterial({color:0x435261}),'curtain')
const lobby=glaze(new T.MeshLambertMaterial(),'lobby')
// A translucent stain attached to each sill follows irregular window widths.
// The opacity tapers into the wall, with stronger runoff below the end caps.
const runoff=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(512,256,c=>{
  const gradient=c.createLinearGradient(0,0,0,230)
  gradient.addColorStop(0,'#281f1a5c');gradient.addColorStop(.13,'#382c2219');gradient.addColorStop(1,'#44332a00')
  c.fillStyle=gradient;c.fillRect(32,0,448,232)
  for(let i=0;i<360;i++){
    const a=Math.sin(i*178.31)*.5+.5
    const x=35+a*440,w=1.2+2.1*Math.cos(i*21.6)**2
    const length=(.62+.37*Math.sin(i*12.74))*(35+170*Math.pow(2*a-1,8))
    const streak=c.createLinearGradient(0,0,0,length)
    streak.addColorStop(0,'#54342111');streak.addColorStop(1,'#4e392900')
    c.fillStyle=streak;c.fillRect(x,0,w,length)
  }
})})
const ac=new T.MeshLambertMaterial({map:paint(128,96,c=>{
  c.fillStyle='#ded8ce';c.fillRect(0,0,128,96)
  c.fillStyle='#474f4f';c.beginPath();c.arc(48,46,39,0,2*pi);c.fill()
  c.strokeStyle='#b3b6b4';c.lineWidth=2
  for(let i=8;i<40;i+=5){c.beginPath();c.arc(48,46,i,0,pi*2);c.stroke()}
  c.fillStyle='#b7b7af';c.fillRect(92,2,2,93);c.fillStyle='#72564a';c.fillRect(99,15,21,7)
})})
function windowBay(x,y,z,w,h,a,n=1,detail=false){
  const dx=Math.sin(a),dz=Math.cos(a),u=Math.cos(a),v=-Math.sin(a)
  const tint=pick([0xf8ffff,0xf0e4d5,0xe8edf3,0xbac7dc,0xc3c9ce,0x939ea8])
  for(let i=0;i<n;i++){
    const k=(i-(n-1)/2)*w/n
    panel(panes,x+dx*.11+u*k,y,z+dz*.11+v*k,w/n-.03,h,a,0,tint)
  }
  if(!detail)return
  const sill=y-h*.5
  const trail=.95+.46*Math.sin(x*5+z*.39+y)
  panel(runoff,x+dx*.018,sill-.13-trail*.5,z+dz*.018,(w+.23)/.86,trail,a)
  // Projecting sash profiles and a thin drip edge below each sill.
  for(let i=0;i<n;i++){
    const k=(i-(n-1)/2)*w/n
    box(x+dx*.145+u*k,y,z+dz*.145+v*k,.045,h,.065,0xb1b1a8,a)
  }
  box(x+dx*.146,y+h*.23,z+dz*.146,w,.052,.066,0xb1b1a8,a)
  box(x+dx*.205,sill-.158,z+dz*.205,w+.17,.028,.21,0x746b60,a)
  for(const side of [-1,1]){
    box(x+dx*.14+side*u*w*.5,y,z+dz*.14+side*v*w*.5,.095,h+.1,.28,0xaca99e,a)
  }
  box(x+dx*.12,sill-.08,z+dz*.12,w+.28,.14,.49,0xb8afa3,a)
  box(x+dx*.09,y+h*.5+.045,z+dz*.09,w+.23,.1,.38,0xeee7db,a)
  if(rnd()<.21&&y>6){
    const px=x+u*(w/2-.34),pz=z+v*(w/2-.34)
    box(px+dx*.34,y-h/2-.63,pz+dz*.34,1.03,.79,.65,0xbdb8b2,a)
    panel(ac,px+dx*.7,y-h/2-.63,pz+dz*.7,1.02,.76,a)
    for(const side of [-.36,.36]){
      const sx=px+u*side,sz=pz+v*side
      box(sx+dx*.346,sill-1.056,sz+dz*.346,.065,.057,.7,0x696866,a)
      rod(V(sx,sill-1.43,sz),V(sx+dx*.55,sill-1.08,sz+dz*.55),.028,0x707171,true)
    }
    const pipe=(k,drop,out)=>V(px+k*u+dx*out,sill-drop,pz+k*v+dz*out)
    rod(pipe(.48,.69,.34),pipe(.72,.69,.34),.041,0xc7bfae)
    rod(pipe(.72,.69,.34),pipe(.79,.41,.1),.043,0xc7bfae)
    rod(pipe(.79,.41,.1),pipe(.79,.19,-.02),.043,0xc7bfae)
  }
}
function downpipe(x,z,side,height){
  const zinc=0xb6b4ac
  cyl(x,height/2+.12,z+side*.13,.083,height,zinc)
  for(let y=1.17;y<height;y+=3.94){
    cyl(x,y,z+side*.13,.104,.075,0x85847e)
    box(x,y,z+side*.06,.24,.07,.123,0x767876)
  }
  rod(V(x,.37,z+side*.13),V(x,.17,z+side*.36),.09,0x8a8983)
  box(x,.044,z+side*.46,.47,.043,.69,0x595752)
}
export function facadeDetails(){
  const z=558
  for(let j=0;j<10;j++){
    const y=7.46+j*3.89
    for(const s of [-1,1]){
      for(let n=0;n<4;n++){
        windowBay(778,y,z+s*(23.42+n*3.57),1.68,2.18,pi/2,1,true)
        if(j<9)windowBay(764-3.98*n,y,z+s*35.58,2.45,2.23,s*pi/2-pi/2)
      }
      for(let n=0;n<2;n++)windowBay(775.96,y,z+s*(10.99+6.89*n),4.45,2.16,pi/2,2,true)
    }
    for(let n=-7;n<=7;n++)windowBay(743.92,y,z+n*4.4,2.5,2.12,-pi/2)
  }
  for(let j=0;j<13;j++)for(let k=-3;k<=3;k++){
    const x=776.89,pz=z+2.02*k
    panel(curtain,x+.09,11.5+j*2.68,pz,1.986,2.637,pi/2,0,pick([0x939b96,0x87918c,0x9fa9a3]))
  }
  for(let k=-3.5;k<=3.5;k++)box(777.04,27.59,z+2.02*k,.13,34.13,.052,0x435868)
  for(let k=0;k<=13;k++)box(777.04,10.16+2.68*k,z,.13,.061,14.16,0x394a56)
  for(const side of [-1,1]){
    // Glazing in the shaded gallery, and paired entry doors under the canopy.
    for(let j=0;j<12;j++){
      const u=side*(9.25+j*2)
      panel(curtain,778.18,2.35,z+u,1.93,4.3,pi/2)
      box(778.23,2.35,z+u+side,.1,4.4,.084,0x697076)
    }
    box(778.24,3.33,z+side*20.25,.09,.095,24,0x70787d)
  }
  doors(781.49,z,pi/2,14.46,5.4,9.62,6,3.08)
  label('知 行 楼',777.5,15.6,z,14.13,3.21,'#ba1631',pi/2)
  // A03/A10: spaced lettering, pale vertical jambs and continuous terrace fascia.
  for(const side of [-1,1]){
    box(777.26,27.53,z+side*7.23,.49,34.6,.37,0xe4e2d9)
    box(783.15,5.27,z+side*20.31,.66,.29,24.25,0xdad7c9)
    for(let i=0;i<5;i++)box(781.57,2.54,z+side*(9.3+i*5.5),.65,5.08,.65,0xc9c3b7)
  }
  // The illuminated ribbon is attached to the front of the deep canopy.
  panel(new T.MeshBasicMaterial({color:0xd61138}),784.53,9.84,z,43.2,1.1,pi/2)
  label('扎根秦巴  服务区域  内涵建设  特色发展  全面推进陕西理工大学事业发展',784.56,9.86,z,40.7,1.04,'#fff8ee',pi/2,'Microsoft YaHei')
  for(const s of [-1,1]){
    for(let i=0;i<=48;i++){
      const u=s*(8.25+i*.5)
      box(783.04,5.93,z+u,.048,1.1,.046,0x8d9293)
    }
    for(const h of [5.57,6.49])box(783.04,h,z+20.25*s,.084,.074,24.1,0x9fa4a7)
    for(let j=0;j<2;j++)box(779.5,11.62,z+s*(2.88+j*2.66),.75,3.13,.46,0xa59e97)
    for(let j=0;j<2;j++)box(778.3,53.92,z+s*(7+j*.36),.43,4.38,.31,0xefe9e6)
  }
  box(778.18,53.73,z,.37,3.21,13.83,0x3c4550)
  for(let i=-18;i<=18;i++)box(778.42,53.73,z+i*.37,.14,3.16,.064,0x62666b)
  artBuilding()
  zhiyuanBuilding()
}

// All coordinates here are in map space. Looking west the art entrance faces
// +Z, while the lettering on Zhiyuan faces -Z.
function doors(x,z,a,width,floor,top,count=4,transom=2.93){
  const dx=Math.sin(a),dz=Math.cos(a),step=width/count
  const metal=0xa0a4a3,dark=0x353d45
  const at=(u,y,out)=>V(x+u*dz+dx*out,floor+y,z-u*dx+dz*out)
  function trim(u,y,out,w,h,d,c){
    const p=at(u,y,out)
    box(p.x,p.y,p.z,w,h,d,c,a)
  }
  panel(lobby,x,(top+floor)/2,z,width,top-floor,a)
  for(let i=0;i<=count;i++){
    const u=i*step-width/2
    trim(u,(top-floor)/2,.034,.122,top-floor,.074,dark)
    trim(u,(top-floor)/2,.091,.083,top-floor,.055,metal)
  }
  trim(0,transom,.073,width,.144,.11,dark)
  trim(0,transom,.134,width,.096,.025,metal)
  trim(0,top-floor-.069,.07,width,.14,.14,metal)
  trim(0,.036,.105,width,.072,.22,dark)
  for(let i=0;i<count;i++){
    const mid=(i+.5)*step-width/2
    trim(mid,.16,.064,step-.12,.199,.071,metal)
    trim(mid,transom-.127,.094,step-.12,.085,.056,metal)
    const handle=mid+(i%2?-1:1)*(step/2-.213)
    rod(at(handle,.86,.195),at(handle,1.97,.195),.035,0xd7c69c)
    for(const h of [1.01,1.82]){
      rod(at(handle,h,.008),at(handle,h,.194),.03,0x96825c)
      rod(at(handle,h,.006),at(handle,h,.051),.059,0xc8bfaa)
    }
    trim(mid,transom-.255,.116,.46,.102,.098,0x535d61)
    trim(mid,transom-.249,.171,.43,.068,.011,metal)
  }
}

function artBuilding(){
  for(const x of [811.63,836.41,844.36])downpipe(x,499,1,19.46)
  for(let row=0;row<6;row++){
    const h=2.18+row*3.96
    for(let j=0;j<8;j++){
      const x=813.52+j*4.05
      if(row||j<6)windowBay(x,h,499,2.26,row===5?2.16:2.04,0,row===5?2:1,row<5)
      windowBay(x,h,481,2.44,2.16,pi)
    }
    for(let j=0;j<4;j++)windowBay(807,h,483.4+j*4.24,2.11,2.13,-pi/2)
    windowBay(809.85,h,499,1.36,2.07,0)
    box(849.4,h+1.49,502.25,1.08,.082,.085,0x374352)
  }
  for(let i=0;i<3;i++)label('艺术楼'[i],847.16,18.3-i*2.38,502.09,1.68,2.04,'#ac1438',0,'KaiTi')
  doors(841,499.39,0,7.14,.4,4.09)
  for(const s of [-1,1]){
    box(841+s*3.73,2.26,500.7,.41,3.95,.49,0xeeeae3)
    box(849.4+s*1.22,26.92,493,.32,3.4,1.03,0x85878c)
  }
  // Shallow concave crown above the stair shaft.
  for(let i=-12;i<=12;i++){
    const u=.46*i
    box(849.4+u,28.09+.043*u*u,493,.48,.2,5.3,0xf1eee2,0,0,Math.atan(.086*u))
  }
  for(let i=0;i<20;i++){
    const a=i*pi/10,dx=Math.sin(a),dz=Math.cos(a)
    const x=865+11.16*dx,z=489+11.16*dz
    if(z<483&&x<872)continue
    for(let j=0;j<3;j++)windowBay(x,4.54+3.61*j,z,1.5,1.16,a)
    cyl(x-dx*.87,1.38,z-dz*.87,.223,2.76,0xd8d5ca)
    for(const h of [14.44,15.16]){
      const angle=a+pi/20
      box(865+10.85*Math.sin(angle),h,489+10.85*Math.cos(angle),3.49,.074,.088,0x978675,angle)
    }
    cyl(x-dx*.18,14.68,z-dz*.18,.046,1.06,0x756e68)
  }
  for(let j=0;j<2;j++)for(let i=-4;i<=4;i++)windowBay(862+1.65*i,15.32+2.38*j,483.5,1.61,1.39,0)
  const skylight=new T.Mesh(new T.ConeGeometry(4.2,1.87,20),new T.MeshStandardMaterial({color:0x7a909c,metalness:.45,roughness:.35}))
  skylight.position.set(865,15.53,489)
  skylight.castShadow=skylight.receiveShadow=true
  eastDetails.add(skylight)
}

function zhiyuanBuilding(){
  const face=pi
  downpipe(833.51,618,-1,24.98)
  downpipe(861.89,612.1,-1,11.48)
  for(let row=0;row<6;row++){
    const h=2.41+4.04*row
    for(let j=0;j<14;j++){
      const x=806.3+j*4.42
      if((x<835||row>=3)&&Math.abs(x-852)>5.8&&!(row===5&&Math.abs(x-818.7)<4.7)){
        if(row>=2||x<808)windowBay(x,h,618,2.12,1.98,face,1,true)
      }
      windowBay(x,h,633,2.36,2.02,0)
    }
    for(let j=0;j<3;j++){
      windowBay(804,h,620.7+4.7*j,2.55,2.04,-pi/2)
      if(row>=3)windowBay(866,h,620.7+4.7*j,2.55,2.04,pi/2)
    }
  }
  for(let i=0;i<3;i++)for(let row=0;row<2;row++){
    windowBay(812.9+i*8.69,2.46+4.05*row,618,7.85,2.91,face,4)
  }
  for(let i=-2;i<=2;i++)box(818.7+i*1.91,24.45,616.25,.069,2.27,.14,0xbcbdb9)
  for(let i=0;i<5;i++){
    const y=13.44+i*2.5
    for(let j=-2;j<=2;j++)panel(curtain,852+j*1.67,y,614.23,1.644,2.465,face)
    box(852,y-1.25,614.18,8.42,.046,.056,0x304259)
  }
  for(let i=-2;i<=2;i++)panel(curtain,852+i*1.67,28.33,614.24,1.635,4.02,face)
  for(let i=0;i<5;i++){
    const x=867.33+i*2.67
    panel(curtain,x,5.08,611.99,1.27,8.57,face)
    for(let k=0;k<8;k++)box(x,1.39+1.07*k,611.94,1.3,.047,.057,0xa8a8a3)
    for(const d of [-.24,.24])box(x+d,5.08,611.94,.046,8.61,.054,0x999692)
  }
  for(let i=0;i<3;i++){
    windowBay(880,2.18+i*3.54,621.2,8.7,2.01,pi/2,4)
    for(const side of [-1,1])windowBay(852+side*10.34,3.08+i*2.67,612.1,4.7,i?1.08:1.9,face,2)
  }
  windowBay(852,8.91,612.1,7.81,.91,face,4)
  label('致远楼',852,10.72,611.93,7.98,1.91,'#a91435',face,'KaiTi')
  doors(852,611.72,pi,5.98,.6,5.54)
  for(const s of [-1,1]){
    box(852+s*3.55,3.03,611.65,.81,1.21,.11,0x996932)
    label('致远楼',852+s*3.55,3.16,611.58,.64,.22,'#fff4ba',face,'Microsoft YaHei')
  }
}

