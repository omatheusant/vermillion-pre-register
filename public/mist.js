// A frente da neblina vem de baixo e das laterais. A densidade varia no espaço
// e no tempo. No intervalo da troca todo pixel é opaco, inclusive nos cantos.
export function londonMist(noise){
  const map=noise
  const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
  let image
  function sample(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const l=(a&511)*4+3,r=((a+1)&511)*4+3
    const top=(b&511)*2048,bottom=((b+1)&511)*2048
    return ((map[top+l]*(1-u)+map[top+r]*u)*(1-v)+(map[bottom+l]*(1-u)+map[bottom+r]*u)*v)/255
  }
  function ease(x){
    x=Math.max(0,Math.min(1,x))
    return x*x*(3-2*x)
  }
  return (target,time,{mistStart,swap,passage},low)=>{
    const aspect=target.canvas.width/target.canvas.height
    const w=Math.round(Math.min(1,aspect)*(low?244:408)),h=Math.round(w/aspect)
    if(layer.width!==w||layer.height!==h){
      layer.width=w;layer.height=h
      image=ctx.createImageData(w,h)
    }
    const pixels=image.data
    // Um véu fino acompanha a frente. A última camada fecha brevemente a troca.
    const entering=time<=swap
    const progress=entering?(time-mistStart)/(swap-mistStart):(passage-time)/(passage-swap)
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
