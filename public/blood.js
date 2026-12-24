// Pontos medidos no canal alfa da arte original (1915 × 821).
const outlets = [[193,566],[1804,582]]
const rand=(a,b)=>a+Math.random()*(b-a)
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

function paint(ctx,length,r,neck,fall,age){
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
  ctx.save()
  ctx.scale(2,2)
  ctx.translate(28,6)
  const wet=ctx.createLinearGradient(-r,0,r,0)
  for(const [pos,color] of [[0,'#260001'],[.18,'#880006'],[.38,'#370001'],[.65,'#600004'],[.84,'#ab0710'],[1,'#240000']])
    wet.addColorStop(pos,color)
  const detached=age>=0
  const tail=detached?12+38*Math.exp(-age*23):length
  const width=detached?4:neck
  ctx.fillStyle=wet
  ctx.beginPath()
  ctx.moveTo(-6,-4)
  ctx.bezierCurveTo(-6,tail*.28,-width,tail*.48,-width,tail*.76)
  ctx.quadraticCurveTo(-width,tail+5,0,tail+5)
  ctx.quadraticCurveTo(width,tail+5,width,tail*.76)
  ctx.bezierCurveTo(width,tail*.48,6,tail*.28,6,-4)
  ctx.fill()
  ctx.fillStyle='#ff827d99'
  ctx.beginPath();ctx.ellipse(3,tail*.23,.78,tail*.19,0,0,7);ctx.fill()
  if(detached&&age>.69){ctx.restore();return}
  const tip=detached?Math.max(0,1-age*8):1
  const ry=r*(1.17+(1-tip)*.13+Math.sin(age*34)*.035)
  const cy=length+fall
  ctx.translate(0,cy)
  ctx.globalAlpha=1-ease((age-.36)/.33)
  const shade=ctx.createRadialGradient(-r*.22,-ry*.17,0,0,0,ry)
  shade.addColorStop(0,'#5c0003');shade.addColorStop(.53,'#8c0005')
  shade.addColorStop(.77,'#b5090c');shade.addColorStop(.92,'#410000');shade.addColorStop(1,'#180001')
  ctx.fillStyle=shade
  ctx.beginPath()
  const stem=tip*Math.min(length*.41,42)
  ctx.moveTo(0,-ry-stem)
  ctx.bezierCurveTo(neck*tip,-ry-stem,r,-ry*.68,r,0)
  ctx.bezierCurveTo(r,ry*.53,r*.62,ry,0,ry)
  ctx.bezierCurveTo(-r*.62,ry,-r,ry*.53,-r,0)
  ctx.bezierCurveTo(-r,-ry*.68,-neck*tip,-ry-stem,0,-ry-stem)
  ctx.fill()
  ctx.fillStyle='#ffdcd5'
  ctx.beginPath();ctx.ellipse(r*.52,-ry*.34,r*.105,ry*.23,-.27,0,7);ctx.fill()
  ctx.strokeStyle='#fa5046';ctx.lineWidth=1.4
  ctx.beginPath();ctx.ellipse(0,0,r*.79,ry*.84,0,.86,2.29);ctx.stroke()
  ctx.restore()
}

export function blood(logo){
  const drops=outlets.map(([x,y],i)=>{
    const el=document.createElement('canvas')
    el.width=112;el.height=2160
    el.className='blood'
    el.setAttribute('aria-hidden','true')
    el.style.left=(x-28)/1915*100+'%'
    el.style.top=(y-6)/821*100+'%'
    logo.append(el)
    return {ctx:el.getContext('2d'),begin:0,end:i?7.6:4.6,size:1,speed:1}
  })
  let time=0
  return (dt,enabled)=>{
    logo.classList.toggle('flowing',enabled)
    if(!enabled)return
    time+=dt
    drops.forEach((d,i)=>{
      if(time>d.end+.72){
        d.begin=time
        let next=time+rand(3.4,11.2)
        const other=drops[1-i].end
        if(Math.abs(next-other)<1.45)next=other+(other-time>7?-1.6:1.6)
        d.end=next;d.size=rand(.86,1.06);d.speed=rand(.91,1.08)
      }
      const age=time-d.end,phase=(time-d.begin)/(d.end-d.begin)
      const swell=ease(phase/.76),stretch=ease((phase-.51)/.38)
      const radius=5+11*d.size*swell
      const length=12+40*swell+35*stretch+12*ease((age+.2)/.2)
      const neck=5.3-4.8*ease((phase-.81)/.19)
      const fall=age>0?d.speed*(100*age+2300*age*age):0
      paint(d.ctx,length,radius,neck,fall,age)
    })
  }
}
