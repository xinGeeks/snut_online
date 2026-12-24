// Presentation layer: paints the minimap from a read-only state snapshot.
// It never changes position, mode or any other game state.
import {isOverview} from '../logic/state.js'

export function createRadar(canvas,chart){
  const c=canvas.getContext('2d'),w=320
  function draw(state){
    const atOverview=isOverview(state)
    const at=atOverview?state.person:state.eye
    const heading=atOverview?state.person.yaw:state.yaw
    const l=Math.max(236,at.y*2.6)
    c.fillStyle='#5b724a';c.fillRect(0,0,w,w)
    c.drawImage(chart,at.x+105-l/2,at.z-133-l/2,l,l,0,0,w,w)
    c.save();c.translate(160,160);c.rotate(-heading)
    const g=c.createLinearGradient(0,0,0,-130)
    g.addColorStop(0,'#ffffffb8');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,130,-2.28,-.86);c.fill()
    c.lineWidth=5;c.strokeStyle='#fff';c.fillStyle='#187bf4';c.lineJoin='round'
    c.shadowBlur=8;c.shadowColor='#000'
    c.beginPath();c.moveTo(0,-27);c.lineTo(19,20);c.lineTo(0,11);c.lineTo(-19,20);c.closePath();c.fill();c.stroke()
    c.restore()
    c.fillStyle='#152933c9';c.beginPath();c.arc(223,50,22,0,Math.PI*2);c.fill()
    c.fillStyle='#fff';c.font='bold 24px Arial';c.textAlign='center';c.fillText('N',223,58)
    c.font='bold 22px "Microsoft YaHei",Arial,sans-serif';c.lineJoin='round'
    c.lineWidth=6;c.strokeStyle='#0d1f28d9';c.strokeText('我',160,230)
    c.fillStyle='#ffe293';c.fillText('我',160,230)
  }
  return {draw}
}
