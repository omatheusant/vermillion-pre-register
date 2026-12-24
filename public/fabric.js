// Contornos em coordenadas da fotografia de 1914 × 822.
const outline = new Path2D('M1469 667 L1472 538 1466 532 1465 471 1476 413 1503 399 1496 379 1500 365 1516 355 1530 361 1538 376 1531 391 1543 403 1568 415 1582 477 1577 513 Q1598 548 1613 562 L1647 593 1673 628 1662 637 1658 629 1636 640 1639 653 1623 650 1606 662Z')
const make = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h})

export function portrait(photo,clean,scene) {
  // Reconstruir apenas as faixas que ficam expostas atrás da silhueta.
  // O navegador mantém a foto original em resolução integral. Só o tecido
  // livre e a pequena área por trás dele precisam de atualização por quadro.
  const ground=make(151,186), g=ground.getContext('2d')
  const strip=make(151,186),c=strip.getContext('2d')
  strip.className='coat'
  scene.prepend(strip)
  g.translate(-1540,-480)
  g.drawImage(photo,0,0)
  // A segunda exposição cobre somente a área antes oculta pelo personagem.
  const patch=make(1914,822),p=patch.getContext('2d')
  p.filter='blur(6px)'
  p.fill(outline)
  p.lineWidth=28
  p.stroke(outline)
  p.filter='none'
  p.globalCompositeOperation='source-in'
  p.drawImage(clean,0,0,1914,822)
  g.drawImage(patch,0,0)
  const man=make(220,320), m=man.getContext('2d')
  m.translate(-1460,-350)
  m.clip(outline)
  m.drawImage(photo,0,0)
  let clothTime=0,lift=0,velocity=0
  return function draw(dt,wind,ratio,left,top){
    strip.style.transform='translate('+(left+1540*ratio)+'px,'+(top+480*ratio)+'px) scale('+ratio+')'
    c.drawImage(ground,0,0)
    c.save()
    c.translate(-80,-130)
    c.drawImage(man,80,130,10,186,80,130,10,186)
    // Mola amortecida e ondas defasadas. A resistência cresce junto à costura.
    if(wind===0)dt=0
    clothTime+=dt
    velocity+=((wind*19-lift)*27-velocity*7)*dt
    lift+=velocity*dt
    for(let x=90;x<220;x+=2){
      const u=(x-90)/130
      const y=u*u*(-lift+Math.sin(5*clothTime-7*u)*5+Math.sin(8*clothTime-4*u)*2.5)
      c.drawImage(man,x,0,2,320,x,y,2,320)
    }
    c.restore()
  }
}

// Apenas a parte de veludo abaixo da haste. Colunas e alvenaria ficam na foto base.
export function banner(ctx,photo,w,h,t,wind){
  const aspect=photo.naturalWidth/photo.naturalHeight
  const width=Math.max(w,h*aspect),height=width/aspect
  ctx.save()
  ctx.translate((w-width)/2,(h-height)/2)
  ctx.scale(width/600,height/338)
  ctx.clip(new Path2D('M225 82H383V196L305 258 225 198Z'))
  for(let y=82;y<258;y+=3){
    const shift=(y-82)/176*wind*1.9*Math.sin(t*1.8-y*.035)
    ctx.drawImage(photo,0,y/338*photo.naturalHeight,photo.naturalWidth,3.2/338*photo.naturalHeight,shift,y,600,3.2)
  }
  ctx.restore()
}
