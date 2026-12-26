function sampler(map){
  return function sample(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const l=(a&511)*4+3,r=((a+1)&511)*4+3
    const top=(b&511)*2048,bottom=((b+1)&511)*2048
    return ((map[top+l]*(1-u)+map[top+r]*u)*(1-v)+(map[bottom+l]*(1-u)+map[bottom+r]*u)*v)/255
  }
}

// Duas correntes em sentidos opostos deformam só a densidade do vapor.
// A resolução é independente da tela e o miolo do quadro não é recalculado.
export function wineMist(scene,alpha){
  const sample=sampler(alpha), canvas=document.createElement('canvas')
  canvas.className='wine-mist'
  scene.append(canvas)
  const ctx=canvas.getContext('2d')
  let image,previous=-1
  return (id,time,low)=>{
    if(time-previous<(low?.058:.036))return
    previous=time
    const w=low?240:448,h=Math.round(w*9/16)
    if(!image||canvas.width!==w){
      canvas.width=w;canvas.height=h
      image=ctx.createImageData(w,h)
    }
    const pixels=image.data, base=id==='jogo'||id==='convite'?.89:.82
    for(let y=0;y<h;y++){
      const v=y/h
      if(v>.28&&v<.56)continue
      const dist=v<.28?(v-.083)*5:(v-base)*4
      const edge=Math.max(0,1-dist*dist)
      const opacity=edge*edge*(v<.28?74:125)
      for(let x=0;x<w;x++){
        const k=(x+y*w)*4, u=x*450/w
        const swirl=sample(u*.61-4*time,v*320+6*time)-.5
        const warp=sample(u*.9+time*7,v*640+swirl*36-4*time)-.5
        const fold=v*950+swirl*87+warp*37
        const a=sample(u+8*time,fold+time*5)
        const b=sample(u*1.42-6*time,fold*1.8-11*time)
        const density=(.53*a+.32*b+.15*(warp+.5))
        pixels[k]=159;pixels[k+1]=32;pixels[k+2]=53
        pixels[k+3]=opacity*density*density
      }
    }
    ctx.putImageData(image,0,0)
  }
}

// A frente da neblina vem de baixo e das laterais. A densidade varia no espaço
// e no tempo. No intervalo da troca todo pixel é opaco, inclusive nos cantos.
export function londonMist(noise){
  const sample=sampler(noise)
  const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
  let image
  function ease(x){
    x=Math.max(0,Math.min(1,x))
    return x*x*(3-2*x)
  }
  return (target,time,{mistStart,swap,reveal,passage},low)=>{
    const aspect=target.canvas.width/target.canvas.height
    const w=Math.round(Math.min(1,aspect)*(low?244:408)),h=Math.round(w/aspect)
    if(layer.width!==w||layer.height!==h){
      layer.width=w;layer.height=h
      image=ctx.createImageData(w,h)
    }
    const pixels=image.data
    // Um véu fino acompanha a frente. A última camada fecha brevemente a troca.
    const entering=time<=swap
    const progress=entering?(time-mistStart)/(swap-mistStart):Math.min(1,(passage-time)/(passage-reveal))
    const veil=ease(progress)
    const cover=ease((progress-.66)/.31)
    for(let j=0,k=0;j<h;j++){
      const y=j/h,py=y*320
      for(let i=0;i<w;i++,k+=4){
        const x=i/w,px=x*320*aspect
        const warp=sample(px*.39-9*time,py*.45+12*time)
        const a=sample(px*.78+warp*24+10*time,py*.93+warp*17+time*25)
        const b=sample(px*1.47-17*time+a*14,py*1.27+time*19+warp*15)
        const detail=sample(px*3.4+b*11+time*17,py*3.1+time*34)
        const f=.25*warp+.32*a+.27*b+.16*detail
        const sides=Math.abs(x-.5)*2
        const edge=entering?.5*y+.33*sides+.17*a:.48*(1-sides)+.31*y+.21*b
        const wisps=ease(veil*1.08+.55*(edge-.55)+.36*(f-.5))
        const film=veil*(.12+wisps*(.3+.38*f))
        const alpha=film+(1-film)*cover
        const light=54+46*f+8*(1-y)+detail*4
        pixels[k]=light;pixels[k+1]=light+7;pixels[k+2]=light+15;pixels[k+3]=alpha*255
      }
    }
    ctx.putImageData(image,0,0)
    target.clearRect(0,0,target.canvas.width,target.canvas.height)
    target.drawImage(layer,0,0,target.canvas.width,target.canvas.height)
  }
}
