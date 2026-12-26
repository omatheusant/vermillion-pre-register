const version = document.querySelector('#pacto').dataset.version
const box = document.querySelector('#accept-pact')
const button = document.querySelector('#sign-pact')
const verdict = document.querySelector('#pact-verdict')
const stage = document.querySelector('.stage')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

async function request(action,values) {
  const response = await fetch('/api/pre-registro',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,version,...values}),signal:AbortSignal.timeout(12000)
  })
  if(!response.ok) throw Error()
  return response.json()
}

export function pact(audio) {
  let flow, timer, signing=false
  const problem = document.querySelector('#pact-error')
  function remember(value) {
    flow=value
    try {
      if(flow) sessionStorage.setItem('pact',flow)
      else sessionStorage.removeItem('pact')
    } catch {}
    clearTimeout(timer)
    box.checked=false
    button.disabled=true
    document.querySelector('#signature').hidden=!!flow
    document.querySelector('#signed-link').hidden=!flow
  }
  box.checked=false
  box.onchange=event=>{
    clearTimeout(timer)
    problem.textContent=''
    button.disabled=true
    if(!box.checked)return
    if(event.isTrusted)audio.play('pact-accept')
    if(reduced.matches)button.disabled=false
    else timer=setTimeout(()=>{button.disabled=!box.checked},900)
  }
  button.onclick=async()=>{
    if(signing||button.disabled||!box.checked)return
    signing=true
    problem.textContent=''
    stage.inert=true
    stage.classList.add('signing')
    audio.duck(true)
    audio.play('pact-confirm')
    const start=performance.now()
    try {
      const result=await request('sign',{accepted:true})
      if(!result.flow)throw Error()
      if(location.hash!=='#pacto')return
      verdict.textContent='O PACTO FOI FIRMADO.'
      if(!reduced.matches){
        const animation=verdict.getAnimations()[0]
        if(animation){
          animation.currentTime=Math.min(260,performance.now()-start)
          await animation.finished.catch(()=>{})
        }
      }
      if(location.hash!=='#pacto')return
      remember(result.flow)
      location.hash='registro'
    }catch{
      problem.textContent='Não foi possível firmar o pacto. Verifique a conexão e tente novamente.'
    }finally{
      signing=false
      stage.inert=false
      stage.classList.remove('signing')
      verdict.textContent=''
      audio.duck(false)
      if(problem.textContent)button.focus()
    }
  }
  return {
    get flow(){return flow},
    clear(){remember(null)},
    async restore(){
      let saved
      try { saved=sessionStorage.getItem('pact') } catch {}
      if(!saved)return
      try {
        const result=await request('check',{flow:saved})
        remember(result.signed?saved:null)
      } catch {
        problem.textContent='Não foi possível verificar o pacto. Recarregue a página para tentar novamente.'
      }
    }
  }
}
