import { settings as S } from './settings.js'
import { atmosphere } from './weather.js'

export function cinema(stage,audio,render){
  stage.style.setProperty('--shake',S.time.shake+'px')
  stage.style.setProperty('--internal',S.time.internal+'s')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const weather=atmosphere(stage,audio,reduced)
  const skip=document.querySelector('#skip-scene'),judgment=document.querySelector('#judgment')
  const main=stage.querySelector('main')
  let active='',timers=[],swapped=false
  const later=(seconds,fn)=>timers.push(setTimeout(fn,seconds*1000))
  const prepare=()=>{
    for(const name of ['julgamento','gravura','carta']){
      const img=new Image()
      img.src='art/'+name+'.webp'
      img.decode().catch(()=>{})
    }
  }
  main.querySelector('form').addEventListener('focusin',prepare,{once:true})
  function lock(name){
    const start=performance.now()
    active=name
    stage.dataset.sequence=name
    stage.inert=true
    skip.hidden=false
    skip.focus({preventScroll:true})
    weather.begin(name,start)
    audio.duck(true)
    return start
  }
  function clear(){
    timers.forEach(clearTimeout)
    timers=[]
    active=''
    delete stage.dataset.sequence
    stage.inert=false
    skip.hidden=true
    weather.end()
    audio.duck(false)
  }
  function swap(){
    swapped=true
    history.pushState(null,'','#cronica')
    render(false)
    window.scrollTo(0,0)
    main.scrollTop=0
  }
  function finish(skipped=false){
    if(skipped)audio.quiet()
    if(active==='passage'){
      if(!swapped)swap()
      stage.classList.add('arrived')
      clear()
      render(true)
    }else if(active==='judgment'){
      if(skipped){close();return}
      clear()
      judgment.querySelector('a').focus({preventScroll:true})
    }
  }
  function close(){
    clear()
    judgment.hidden=true
    render(true)
  }
  function pass(e){
    if(stage.dataset.scene!=='inicio')return
    if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches)return
    e.preventDefault()
    if(active)return
    swapped=false
    const start=lock('passage')
    const at=(seconds,fn)=>later(Math.max(0,seconds-(performance.now()-start)/1000),fn)
    audio.passage(start)
    at(S.time.swap,()=>{weather.cover();swap()})
    at(S.time.passage,finish)
  }
  function confirm(){
    if(active){audio.quiet();clear()}
    history.pushState(null,'','#convite')
    document.title='Sua petição foi recebida. — Vermillion'
    if(reduced.matches){
      stage.dataset.scene='julgamento'
      audio.scene('julgamento')
      judgment.hidden=false
      judgment.querySelector('a').focus()
      return
    }
    lock('judgment')
    later(.25,()=>audio.play('bruma'))
    later(.88,()=>{
      stage.dataset.scene='julgamento'
      judgment.hidden=false
      audio.scene('julgamento')

    })
    later(1.4,()=>{weather.seal();audio.play('impacto',.76,.96);audio.play('sino',1,.86)})
    later(2.5,()=>audio.play('eco'))
    later(4.15,()=>audio.duck(false))
    later(S.time.judgment,finish)
  }
  for(const link of stage.querySelectorAll('a[href="#cronica"]')){
    link.addEventListener('click',pass)
  }
  judgment.querySelector('a').onclick=e=>{e.preventDefault();close()}
  skip.onclick=()=>finish(true)
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(active)finish(true)
      else if(!judgment.hidden)close()
    }
  })
  reduced.addEventListener('change',()=>{if(active)finish(true)})
  window.addEventListener('hashchange',()=>{
    stage.classList.remove('arrived')
    if(active||!judgment.hidden){audio.quiet();clear();judgment.hidden=true}
    render(true)
  })
  return {confirm}
}
