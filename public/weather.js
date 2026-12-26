import { blood } from './blood.js'
import { invitation } from './invitation.js'
import { londonMist, wineMist } from './mist.js'
import { settings as S } from './settings.js'
import { portrait, banner } from './fabric.js'

const random=(a,b)=>a+(b-a)*Math.random()
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const tau=Math.PI*2
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})

// Somar oitavas de ruído interpolado uma única vez. A textura fecha nas bordas.
function mistTexture(){
  const tile=canvas(512,512), c=tile.getContext('2d')
  for(let size=4;size<=256;size*=2){
    const layer=canvas(size+1,size+1), g=layer.getContext('2d')
    for(let i=0;i<size;i++)for(let j=0;j<size;j++){
      g.fillStyle='rgb(255 255 255 / '+Math.random()+')'
      g.fillRect(i,j,1,1)
    }
    g.drawImage(layer,0,0,1,size,size,0,1,size)
    g.drawImage(layer,0,0,size+1,1,0,size,size+1,1)
    c.globalAlpha=.8/Math.sqrt(size)
    c.globalCompositeOperation='lighter'
    c.drawImage(layer,.5,.5,size,size,0,0,512,512)
  }
  const data=c.getImageData(0,0,512,512)
  for(let i=3;i<data.data.length;i+=4)data.data[i]=255*smooth((data.data[i]/255-.5)*3.1)
  c.putImageData(data,0,0)
  return {tile,alpha:data.data}
}

function fly(ctx,x,y,size,phase){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  ctx.rotate(.16*Math.sin(phase*.28))
  ctx.fillStyle='#050509'
  ctx.beginPath()
  ctx.ellipse(0,0,.13,.25,0,0,tau)
  ctx.fill()
  ctx.beginPath();ctx.moveTo(-.12,-.1);ctx.lineTo(-.14,-.32);ctx.lineTo(0,-.18)
  ctx.lineTo(.14,-.32);ctx.lineTo(.12,-.1);ctx.fill()
  for(let side of [-1,1]){
    ctx.scale(side,1)
    const elbow=.38*Math.sin(phase),tip=.68*Math.sin(phase-.85)
    ctx.beginPath()
    ctx.moveTo(0,-.08)
    ctx.quadraticCurveTo(.3,elbow-.26,.54,elbow-.13)
    ctx.quadraticCurveTo(.8,tip-.14,1,tip)
    ctx.quadraticCurveTo(.71,tip,.61,elbow+.16)
    ctx.quadraticCurveTo(.43,elbow+.06,.32,elbow+.23)
    ctx.quadraticCurveTo(.2,.03,0,.18)
    ctx.fill()
    ctx.scale(side,1)
  }
  ctx.restore()
}

export function atmosphere(stage, audio, reduce){
  const scene=stage.querySelector('.scene'), sky=document.createElement('canvas')
  const veil=document.createElement('canvas')
  sky.className='weather'
  veil.className='veil'
  veil.setAttribute('aria-hidden','true')
  scene.append(sky)
  document.body.append(veil)
  const ctx=sky.getContext('2d'), v=veil.getContext('2d')
  const {tile:noise,alpha}=mistTexture(), bank=canvas(512,288), fog=bank.getContext('2d')
  const art=new Image(),velvet=new Image()
  const dropsOnLogo=blood(stage.querySelector('h1'))
  const letter=invitation(scene,fly)
  const reveal=londonMist(alpha)
  let person
  const clean=new Image()
  clean.src='art/londres.webp'
  art.src='art/hero.webp'
  Promise.all([art.decode(),clean.decode()]).then(()=>{person=portrait(art,clean,scene);wake()})
    .catch(()=>console.warn('Cenário estático em uso'))
  velvet.src='art/corte.webp'
  let w,h,scale,previous=0,t=0,frame,slow=0
  let low=matchMedia('(max-width: 760px), (pointer: coarse)').matches
  let mouseX=0,mouseY=0,x=0,y=0,drift=0,gustAt=2,stormAt=32,flashAt=-10,batAt=2
  let flock=[],sequence='',start=0,beat=0,cycle=4,lastScene
  const drops=Array.from({length:S.rain.drops},(_,i)=>({
    depth:i%10<6?0:i%10<9?1:2, x:Math.random(),y:Math.random(),
    size:random(.6,1.45),speed:random(.76,1.26),angle:random(-.06,.06)
  }))
  function resize(){
    w=scene.clientWidth;h=scene.clientHeight
    scale=Math.min(devicePixelRatio,low?1:1.5,(low?1050:1920)/Math.max(w,h))
    sky.width=Math.round(w*scale);sky.height=Math.round(h*scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    veil.width=Math.min(innerWidth,960);veil.height=Math.round(veil.width*innerHeight/innerWidth)
    if(sequence==='passage')curtain((performance.now()-start)/1000)
    wake()
  }
  function wake(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  new ResizeObserver(resize).observe(scene)
  addEventListener('resize',resize)
  addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return
    mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0}else wake()
  })
  reduce.addEventListener('change',wake)
  new MutationObserver(wake).observe(stage,{attributes:true,attributeFilter:['data-scene']})

  function clouds(color,phase,strength=1){
    fog.clearRect(0,0,512,288)
    fog.globalCompositeOperation='source-over'
    for(let i=0;i<(low?2:3);i++){
      const shift=(phase*(i+1)*S.fog.speed)%512
      fog.globalAlpha=strength/(1+i*.7)
      for(let k=-1;k<=0;k++)fog.drawImage(noise,Math.round(shift)+512*k,-90+Math.sin(t*.18+i)*65,512,480)
    }
    fog.globalAlpha=1
    fog.globalCompositeOperation='source-in'
    fog.fillStyle=color;fog.fillRect(0,0,512,288)
  }
  function haze(yPos,height,alpha,offset){
    ctx.globalAlpha=clamp(alpha*S.fog.density*(stage.dataset.scene==='julgamento'?.46:1))
    ctx.drawImage(bank,-w*.24+offset,yPos,w*1.48,height)
    ctx.globalAlpha=1
  }
  function soften(){
    fog.globalCompositeOperation='destination-in'
    const edge=fog.createLinearGradient(0,0,0,288)
    edge.addColorStop(0,'transparent');edge.addColorStop(.48,'white');edge.addColorStop(1,'transparent')
    fog.fillStyle=edge;fog.fillRect(0,0,512,288)
  }
  const vapor=wineMist(scene,alpha)

  // Coordenadas da janela no PNG, sem incluir os montantes ou a mesa.
  const beads=Array.from({length:100},()=>({
    x:random(966,1525),y:random(-30,270),radius:random(.55,1.55),
    speed:random(9,48),phase:random(0,tau)
  }))
  function windowRain(left,ratio,dt,wind){
    ctx.save()
    ctx.translate(left,0);ctx.scale(ratio,ratio)
    ctx.beginPath()
    for(const [a,b] of [[979,1141],[1174,1354],[1375,1526]]){
      const bar=x=>74-(x-979)*.127
      ctx.moveTo(a,0);ctx.lineTo(b,0);ctx.lineTo(b,bar(b));ctx.lineTo(a,bar(a));ctx.closePath()
      ctx.moveTo(a,bar(a)+20);ctx.lineTo(b,bar(b)+20);ctx.lineTo(b,259);ctx.lineTo(a,259);ctx.closePath()
    }
    ctx.clip()
    ctx.setTransform(scale,0,0,scale,0,0)
    rain(dt*.68,wind,0,.52)
    ctx.translate(left,0);ctx.scale(ratio,ratio)
    for(const d of beads){
      const v=d.speed*(.04+smooth(Math.sin(t*1.7+d.phase)))
      d.y+=dt*v
      if(d.y>305){d.y=-8;d.x=random(970,1525)}
      const x=d.x+Math.sin(d.y*.08+d.phase)*.85
      const trail=3+v*.87
      const glow=ctx.createLinearGradient(x,d.y-trail,x,d.y)
      glow.addColorStop(0,'transparent');glow.addColorStop(1,'#d8e1ec59')
      ctx.fillStyle=glow;ctx.fillRect(x-.5,d.y-trail,d.radius,trail)
      ctx.fillStyle='#f1f4ff9c';ctx.beginPath()
      ctx.ellipse(x,d.y,d.radius*.67,d.radius,0,0,tau);ctx.fill()
    }
    ctx.restore()
  }
  function rain(dt,wind,light,intensity){
    const count=Math.min(drops.length,Math.round(w*h/1300*intensity*(low?.7:1)))
    ctx.lineCap='round'
    for(let z=0;z<3;z++){
      const length=[7,19,42][z],speed=[.61,1.08,1.63][z]
      ctx.lineWidth=[.65,.88,2.3][z]
      ctx.strokeStyle='rgba(204,219,240,'+([.13,.19,.105][z]+light*.25)+')'
      ctx.beginPath()
      for(let i=0;i<count;i++){
        const d=drops[i]
        if(d.depth!==z)continue
        const slope=S.rain.slope*wind+d.angle
        const dy=dt*speed*d.speed*S.rain.speed
        d.y=(d.y+dy)%1
        d.x=(d.x+1+dy*slope*h/w)%1
        const px=d.x*(w+70)-35+x*z*16,py=d.y*(h+90)-45
        const l=length*d.size
        ctx.moveTo(px,py);ctx.lineTo(px+slope*l,py+l)
      }
      ctx.stroke()
    }
  }
  function spawn(side,fast=false){
    const n=fast?S.bats.count:Math.random()<.25&&t>8?1:Math.floor(random(3,S.bats.count+1))
    const heading=Math.random()<.5?-1:1
    if(!side&&n>=5)audio.wings(heading)
    for(let i=0;i<n;i++)flock.push({born:t+i*.12,size:random(5,17),duration:fast?2.2:random(4,7),
      speed:random(19,32),height:random(.32,.55),phase:random(0,tau),side,heading})
  }
  function bats(wind){
    flock=flock.filter(b=>t<b.born+b.duration)
    for(const b of flock){
      const u=(t-b.born)/b.duration
      if(u<0)continue
      const a=b.phase+u*6
      if(!b.side){
        const progress=b.heading===1?u:1-u
        const mobile=w<=720
        const px=(mobile?.06:.585)+progress*(mobile?.86:.36)+.019*Math.sin(a*1.5)
        const py=.13+(b.height-.32)*.79+.08*Math.cos(progress*4.8)+.037*Math.sin(a*1.7)+wind*.009
        const size=b.size*Math.min(1.4,Math.max(.63,w/1110))*(.76+u*.53)
        ctx.globalAlpha=clamp(Math.sin(u*Math.PI)*3)*Math.min(1,size/9)
        fly(ctx,w*px,h*py,size,b.phase+(t-b.born)*b.speed)
        continue
      }
      const px=(b.side===0?.72+.19*Math.sin(u*4.2)+.04*Math.cos(a):b.side===1?.08+.09*u:.84+.12*u)
      const py=b.height*(1-u)-.07*Math.sin(u*3.14)+.034*Math.sin(a)+.05
      ctx.globalAlpha=clamp(Math.sin(u*Math.PI)*2)
      fly(ctx,w*(px+.015*wind+.024*Math.sin(b.phase)),h*py,b.size*Math.min(1,w/880)*(.55+u),b.phase+(t-b.born)*b.speed)
    }
    ctx.globalAlpha=1
  }
  function glow(cx,cy,r,color,alpha){
    const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,r)
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent')
    ctx.fillStyle=gradient;ctx.globalAlpha=clamp(alpha);ctx.fillRect(cx-r,cy-r,2*r,2*r);ctx.globalAlpha=1
  }
  const trigger=stage.querySelector('#inicio .cta')
  function effects(seconds){
    const box=trigger.getBoundingClientRect()
    const cx=box.left+box.width/2,cy=box.top+box.height/2
    const anticipation=clamp((seconds-.12)/.18)
    const impact=clamp((seconds-.3)/.48)
    const hover=trigger.matches(':hover,:focus-visible')
    if(hover&&seconds<0){
      const shade=ctx.createRadialGradient(cx,cy,box.width/2,cx,cy,w*.74)
      shade.addColorStop(0,'transparent');shade.addColorStop(1,'#0004')
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
    }
    if(impact>0&&impact<1){
      ctx.save()
      ctx.translate(cx,cy);ctx.scale(1,.69)
      const r=box.width*(.4+impact*1.3)
      const wave=ctx.createRadialGradient(0,0,r*.8,0,0,r)
      wave.addColorStop(0,'transparent');wave.addColorStop(.78,'#b20a2499');wave.addColorStop(1,'transparent')
      ctx.globalAlpha=1-impact;ctx.fillStyle=wave;ctx.fillRect(-r,-r,r*2,r*2)
      ctx.restore()
    }
    for(let i=0;i<25;i++){
      const u=(t*.32+i*.327)%1
      const distance=1-anticipation+impact*4
      ctx.fillStyle='rgba(255,59,79,'+Math.sin(u*Math.PI)*(.45+(hover?.38:0))*(1-impact)+')'
      ctx.beginPath()
      ctx.arc(cx+Math.cos(i*7.8+t*.17)*box.width*.52*distance,cy+(box.height*.7-u*box.height*1.8)*distance,1.25,0,tau)
      ctx.fill()
    }
  }
  function curtain(elapsed){
    if(sequence==='passage'){
      veil.hidden=elapsed<S.time.mistStart
      if(!veil.hidden)reveal(v,elapsed,S.time,low)
      return
    }
    const opacity=
      smooth((elapsed-.25)/.63)*(1-smooth((elapsed-1.34)/1.14))
    veil.hidden=opacity<=0
    if(!opacity)return
    const W=veil.width,H=veil.height
    clouds('#777d87',drift*6)
    v.fillStyle='#15161c';v.fillRect(0,0,W,H)
    const zoom=1+(elapsed%8)*.16
    v.drawImage(bank,(1-zoom)*W*.5,(1-zoom)*H*.5,W*zoom,H*zoom)
    v.globalCompositeOperation='destination-in'
    const edge=v.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2)
    edge.addColorStop(0,'rgba(0,0,0,'+clamp(opacity*1.65)+')')
    edge.addColorStop(1,'rgba(0,0,0,'+clamp(opacity*2-1)+')')
    v.fillStyle=edge;v.fillRect(0,0,W,H)
    v.globalCompositeOperation='source-over'
  }
  function draw(now){
    frame=0
    const rest=reduce.matches,delta=(now-previous)/1000
    if(previous&&delta<(low?.03:.014)&&!rest)return wake()
    if(previous&&delta>.038&&delta<.2&&!low&&++slow>55){low=true;resize()}
    const activeTime=previous?Math.min(delta,.2):0
    const dt=rest?0:Math.min(delta,.05)
    previous=now;t+=dt
    const id=stage.dataset.scene,judging=id==='julgamento',home=id==='inicio'
    const elapsed=(now-start)/1000,passing=sequence==='passage'
    if(t>gustAt+3)gustAt=t+random(...S.wind.interval)
    const gust=Math.sin(Math.PI*clamp((t-gustAt)/3))**2
    const wind=S.wind.base+.14*Math.sin(t*.71)+gust*S.wind.gust
    drift+=wind*dt*11
    x+=((rest?0:mouseX)-x)*dt*2;y+=((rest?0:mouseY)-y)*dt*2
    if(lastScene!==id){flock=[];lastScene=id;batAt=t+1.8}
    if(t>stormAt&&!passing&&!sequence){
      stormAt=t+random(...S.lightning.interval);flashAt=t
      audio.thunder()
    }
    const light=(rest?0:Math.exp(-Math.max(0,t-flashAt)*4))*S.lightning.reflection
    stage.style.setProperty('--lightning',light)
    ctx.clearRect(0,0,w,h)
    if(home&&(!passing||elapsed<1.65)) dropsOnLogo(activeTime,!rest)
    if(home&&person){
      const mobile=w<=720,area=h*(mobile?.69:.93)
      const ratio=Math.max(w/1914,area/822)
      const left=(w-1914*ratio)*(mobile?.96:w<=1000?.8:.83)
      const top=(area-822*ratio)*(mobile?.35:.5)
      if(!rest)person(dt,S.wind.coat*wind,ratio,left,top)
      ctx.save()
      ctx.translate(left,top)
      ctx.scale(ratio,ratio)
      for(const [a,b] of [[440,583],[704,591],[1221,666],[599,670],[1700,292]]){
        glow(a,b,a===1700?95:14,'#ffd6cd',.13+.07*Math.sin(t*2+a)+light*.25)
      }
      ctx.restore()
    }
    if(home||judging){
      clouds('#aebed2',drift);soften()
      haze(-h*.23,h*.75,.24+light*.3,x*3)
      haze(h*.36,h*.59,.18,x*8)
      haze(h*.47,h*.43,.14,x*12)
      if(t>batAt&&!rest&&!sequence){spawn(judging?(Math.random()<.5?1:2):0);batAt=t+random(...S.bats.interval)}
      bats(wind)
      if(judging){
        for(let i=0;i<24;i++){
          ctx.fillStyle='rgba(225,233,246,'+(.09+.065*Math.sin(i*15+t*3))+')'
          ctx.fillRect(w*(.95+.012*Math.cos(i+t)),h*(.75+i*.01),w*.015,1)
        }
        if(t-beat>cycle){beat=t;cycle=random(...S.judgment.pulse)}
        const pulse=delay=>Math.pow((1+Math.cos((t-beat-delay)*tau/cycle))*.5,4)*S.judgment.gem
        stage.style.setProperty('--pulse',pulse(0))
        stage.style.setProperty('--echo',pulse(S.judgment.echo))
        clouds('#96051d',drift*1.8);soften()
        fog.globalCompositeOperation='destination-in'
        const halo=fog.createRadialGradient(256,144,6,256,144,144)
        halo.addColorStop(0,'white');halo.addColorStop(.5,'#ffffffa0');halo.addColorStop(1,'transparent')
        fog.save();fog.translate(-256,0);fog.scale(2,1)
        fog.fillStyle=halo;fog.fillRect(0,0,512,288);fog.restore()
        const radius=Math.min(w*.39,h*.55)*(1+.06*pulse(0))
        ctx.save()
        ctx.translate(w/2,stage.querySelector('.seal i').getBoundingClientRect().top+6)
        ctx.rotate(.12*Math.sin(t*.43))
        ctx.globalAlpha=.73*S.judgment.aura
        ctx.drawImage(bank,-radius,-radius*.65,radius*2,radius*1.3)
        ctx.restore()
      }
      glow(w*.72,h*.14,w*.72,'#c5d9ff',light*.38)
      if(!rest)rain(dt,wind,light,1+.13*Math.sin(t*.8)+gust*.2)
      clouds('#9eacbd',drift*2.4);soften()
      haze(h*.56,h*.58,.16,x*17)
      haze(h*.72,h*.39,.34,x*21)
      haze(h*.8,h*.48,.49,x*29)
    }else if(id==='pacto'&&!rest){
      const ratio=Math.max(w/1807,h/870), left=w-ratio*1807
      windowRain(left,ratio,dt,wind)
      ctx.save()
      ctx.translate(left,0)
      ctx.scale(ratio,ratio)
      const flame=.14+.038*Math.sin(7*t)+.03*Math.sin(11.7*t)+.018*Math.sin(16*t)
      glow(1658,110,164,'#ff9442',flame)
      glow(1540,390,86,'#ffc398',flame*.46)
      glow(1110,631,98,'#f6c199',flame*.35)
      ctx.restore()
    }else if(id==='convite'){
      letter(ctx,w,h,t,dt,glow,rest)
    }else{
      if(id==='cronica'&&w>900&&velvet.naturalWidth&&!rest){
        ctx.save();ctx.translate(w*.32,0);banner(ctx,velvet,w*.68,h,t,wind);ctx.restore()
        clouds('#afbac6',drift);soften();haze(h*.8,h*.36,.1,0)
      }
      glow(w*.8,h*.34,w*.46,'#d2def6',.035+.025*Math.sin(.8*t)+light*.09)
      if(id==='registro'||id==='cronica'){
        for(let i=0;i<(low?26:65);i++){
          ctx.fillStyle='rgba(241,235,231,'+(.24+.2*Math.sin(t+i))+')'
          ctx.beginPath();ctx.arc((i*173+drift*(1+i%3))%w,(i*279+t*6+12*Math.sin(t*.56+i))%h,.5+i%3*.35,0,tau);ctx.fill()
        }
      }
    }
    if(!rest && ['cronica','pacto','registro','jogo','convite'].includes(id)){
      if(id==='cronica'){
        ctx.save()
        ctx.beginPath()
        const portraitView=matchMedia('(max-width:900px) and (orientation:portrait)').matches
        ctx.rect(0,0,w,portraitView?Math.min(540,Math.max(300,innerHeight*.48)):h)
        ctx.clip()
        ctx.globalAlpha=.58
        rain(dt*.84,wind,0,.66)
        ctx.restore()
      }
      vapor(id,t,low)
    }
    if(home&&!rest&&(!passing||elapsed<1.65))effects(passing?elapsed:-1)
    if(sequence&&!rest)curtain(elapsed)
    else veil.hidden=true
    if(!rest)wake()
  }
  resize()
  return {
    begin(name,origin){sequence=name;start=origin;wake()},
    cover(){curtain(S.time.swap)},
    seal(){beat=t;spawn(2,true)},
    end(){sequence='';veil.hidden=true;wake()}
  }
}
