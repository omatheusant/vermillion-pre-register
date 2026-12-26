// Coordenadas da carta 1821 × 864. A mesma transformação é aplicada à
// fotografia e aos reflexos para manter a chama no pavio em cada formato.
// Recortes separados para não molhar a madeira, o tecido, a carta ou a fita.
const panes=[
  'M1234 201L1318 102V188Z M1234 219L1318 208V315L1234 326Z',
  'M1336 186V87Q1364 32 1388 21Q1427 53 1434 108L1436 171Z',
  'M1336 205L1437 191V298L1336 312Z',
  'M1465 168L1488 129L1525 160Z M1466 188L1527 179Q1546 202 1542 239V479L1497 468L1466 367Z',
  'M1627 345V208Q1627 178 1640 178Q1634 135 1659 120Q1658 98 1670 82Q1684 102 1682 126Q1696 129 1696 154V344Z',
  'M1626 364L1697 358V544L1649 538L1626 502Z',
  'M1722 340V159Q1720 141 1733 130Q1727 109 1755 103Q1760 76 1779 60Q1795 80 1797 109L1821 122V337Z',
  'M1722 356L1821 348V555L1722 545Z'
]
const glass=new Path2D(panes.join(' '))
const velvet=new Path2D('M958 0H1349Q1203 250 881 348L825 355Q928 242 958 0')
const rand=(a,b)=>a+Math.random()*(b-a)
// Chuva além do vidro, em três planos de distância. Cada plano usa
// um só traçado e acompanha o mesmo vento, com velocidades diferentes.
function rainfall(){
  const layers=[
    {count:340,speed:310,width:.9,alpha:.27},
    {count:190,speed:545,width:1.15,alpha:.37},
    {count:66,speed:850,width:1.55,alpha:.33}
  ]
  for(const layer of layers){
    layer.drops=Array.from({length:layer.count},()=>{
      const speed=layer.speed*rand(.78,1.24)
      return {x:rand(1190,1870),y:rand(-50,570),speed,length:speed*rand(.026,.052),lean:rand(-.035,.035)}
    })
  }
  return (c,t,dt,ratio)=>{
    const wind=-.19+.055*Math.sin(t*.58)+.024*Math.sin(t*1.27)
    const intensity=.93+.1*Math.sin(t*.72)+.06*Math.sin(t*.31)
    const compact=ratio<.55
    c.save()
    c.lineCap='round'
    c.strokeStyle='#d2e1fa'
    for(const layer of layers){
      c.globalAlpha=layer.alpha*intensity*(compact?1.22:1)
      c.lineWidth=layer.width*(compact?1.65:1)
      c.beginPath()
      const count=compact?Math.ceil(layer.count*.7):layer.count
      for(let i=0;i<count;i++){
        const d=layer.drops[i], slope=wind+d.lean
        d.y+=dt*d.speed
        d.x+=dt*d.speed*slope
        if(d.x<1190)d.x+=680
        if(d.y>610){d.y-=660;d.x=rand(1190,1870)}
        c.moveTo(d.x-d.length*slope,d.y-d.length)
        c.lineTo(d.x,d.y)
      }
      c.stroke()
    }
    c.restore()
  }
}

export function invitation(scene,fly){
  const outsideRain=rainfall()
  const plate=new Image()
  plate.className='letter'
  plate.alt=''
  const trails=Array.from({length:172},()=>({x:rand(1200,1820),y:rand(-45,600),speed:rand(13,88),phase:rand(0,6),radius:rand(.48,1.6)}))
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
      glow(x,y+115,238,'#ed914f',.046+flicker*.023)
      glow(x,y+184,36,'#ffdbc0',.095+flicker*.045)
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
    outsideRain(c,t,dt,ratio)
    for(const d of trails){
      const flow=Math.max(0,Math.sin(d.phase+t*.94)+.25*Math.cos(t*2.4+d.phase))
      d.y+=dt*d.speed*(.045+flow*flow)
      if(d.y>625){d.y=-5;d.x=rand(1215,1821)}
      const x=d.x+Math.sin(d.y*.064+d.phase)*1.18
      const length=5+flow*d.speed*.77
      const line=c.createLinearGradient(x,d.y-length,x,d.y)
      line.addColorStop(0,'transparent');line.addColorStop(1,'#d2deff66')
      c.strokeStyle=line;c.lineWidth=d.radius;c.beginPath();c.moveTo(d.x,d.y-length)
      c.quadraticCurveTo(x+1,d.y-length*.4,x,d.y);c.stroke()
      c.fillStyle='#18212b88';c.beginPath();c.ellipse(x,d.y,d.radius,d.radius*(1.3+flow),0,0,7);c.fill()
      c.fillStyle='#e8f2ffd0';c.beginPath();c.arc(x-.3,d.y+.45,d.radius*.69,0,7);c.fill()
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
    const gleam=.5+.31*Math.sin(t*2.1)+.19*Math.sin(t*4.33)
    glow(1155+49*Math.sin(t*.62),442,56,'#eb364e',.09+gleam*.09)
    // Os pontos de luz seguem o relevo da cera e as quatro cantoneiras.
    const angle=t*.46+4
    glow(1175+82*Math.cos(angle),494+73*Math.sin(angle),17,'#ffd7cf',.1+.14*gleam)
    glow(1173,469+7*Math.sin(t*.81),26,'#e5e5fa',.07+.1*gleam)
    for(const [x,y] of [[895,397],[1379,335],[953,630],[1460,564]]){
      const sway=Math.sin(t*.71+x)
      glow(x+sway*22,y-sway*5,35,'#e9e4de',.06+gleam*.065)
      glow(x+sway*22,y-sway*5,8,'#fff6ed',.13*Math.max(0,Math.cos(t*1.2+y)))
    }
    c.restore()
  }
}
function wingSize(b){return 5+b.phase*.7}
