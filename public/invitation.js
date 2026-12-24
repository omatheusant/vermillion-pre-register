// Coordenadas da carta 1821 × 864. A mesma transformação é aplicada à
// fotografia e aos reflexos para manter a chama no pavio em cada formato.
const glass=new Path2D('M1215 308V201L1373 25 1540 185V317Z M1620 347V129L1671 52 1700 130V341Z M1722 330V98L1774 38 1821 108V329Z')
const velvet=new Path2D('M958 0H1349Q1203 250 881 348L825 355Q928 242 958 0')
const rand=(a,b)=>a+Math.random()*(b-a)
export function invitation(scene,fly){
  const plate=new Image()
  plate.className='letter'
  plate.alt=''
  const trails=Array.from({length:74},()=>({x:rand(1200,1820),y:rand(0,385),speed:rand(6,44),phase:rand(0,6)}))
  let next=2,flock=[],last
  return (c,w,h,t,dt,glow,rest)=>{
    if(!plate.src){
      plate.src='art/carta.webp'
      scene.prepend(plate)
    }
    const portrait=w/h<1.14
    const ratio=portrait?Math.max(w/1821,h*.36/864):Math.min(w/1821,h/864)
    const left=w-1821*ratio,top=0
    const transform='translate('+left+'px,'+top+'px) scale('+ratio+')'
    if(last!==transform){plate.style.transform=transform;last=transform}
    if(rest||!plate.naturalWidth)return
    c.save()
    c.translate(left,top);c.scale(ratio,ratio)
    c.save()
    c.clip(velvet)
    for(let y=0;y<356;y+=5){
      const dx=2.3*y/356*Math.sin(y*.013-t*.83)
      c.drawImage(plate,800,y,560,5.1,800+dx,y,560,5.1)
    }
    c.restore()
    for(const [x,y,height] of [[733,121,53],[830,199,48]]){
      const a=t*4.3+x,flicker=.58*Math.sin(a)+.31*Math.sin(2.46*a)+.11*Math.sin(4.72*a)
      c.save()
      c.translate(x,y)
      c.transform(1,0,.082*flicker,1+.045*Math.cos(a),0,0)
      c.drawImage(plate,x-16,y-height-4,32,height+5,-16,-height-4,32,height+5)
      c.restore()
      glow(x,y-20,96,'#ff8d40',.14+flicker*.09)
      c.beginPath()
      for(let i=0;i<44;i++){
        const phase=a*.36-i*.08
        c.lineTo(x+Math.sin(phase)*i*.25+Math.sin(phase*2)*3,y-height-i*2)
      }
      c.strokeStyle='rgba(217,209,203,.085)';c.lineWidth=1.45;c.stroke()
      glow(x-100,645,115,'#ffa362',.05+flicker*.028)
    }
    c.save()
    c.clip(glass)
    for(const d of trails){
      const speed=Math.max(0,Math.sin(d.phase+t*.85))
      d.y=(d.y+dt*d.speed*speed)%380
      const x=d.x+Math.sin(d.y*.08+d.phase)*1.3
      const line=c.createLinearGradient(x,d.y-37,x,d.y)
      line.addColorStop(0,'transparent');line.addColorStop(1,'#cfdef64a')
      c.strokeStyle=line;c.lineWidth=1;c.beginPath();c.moveTo(d.x,d.y-37)
      c.quadraticCurveTo(x+1,d.y-14,x,d.y);c.stroke()
      c.fillStyle='#d9e4ff80';c.beginPath();c.ellipse(x,d.y,1.1,2.1,0,0,7);c.fill()
    }
    if(t>next){
      next=t+rand(13,26)
      flock=Array.from({length:4},(_,i)=>({birth:t+i*.33,phase:rand(0,6),speed:rand(85,123)}))
    }
    for(const b of flock){
      const age=t-b.birth
      if(age>0&&age<7)fly(c,1200+age*b.speed,194+Math.sin(age*2+b.phase)*23,wingSize(b),age*21+b.phase)
    }
    c.restore()
    c.globalCompositeOperation='screen'
    glow(1155+70*Math.sin(t*.62),448,58,'#ed3345',.15)
    glow(1460,564+12*Math.sin(t*.7),42,'#e9ebff',.09+.07*Math.sin(t))
    glow(914,604,38,'#ffe3d2',.08+.05*Math.sin(t*1.72))
    c.restore()
  }
}
function wingSize(b){return 5+b.phase*.7}
