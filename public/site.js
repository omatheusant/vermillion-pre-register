import { pact } from './pacto.js'
import { cinema } from './cinema.js'
import { soundtrack } from './sound.js'

const $ = selector => document.querySelector(selector)
const steps = [...document.querySelectorAll('main section')]
const links = [...document.querySelectorAll('nav a')]
const form = $('form')
const sound = $('#sound')
const invite = $('#join')
const last = links.at(-1)
const shortcut = $('.shortcut')
const audio = soundtrack($('#music'))
const terms = pact(audio)
let registered = false

function unlock(url) {
  if (!/^https:\/\/(discord\.gg\/|discord\.com\/invite\/)[\w-]+$/.test(url)) return
  registered = true
  invite.href = url
  last.href = '#convite'
  last.removeAttribute('aria-disabled')
  last.removeAttribute('aria-label')
  last.querySelector('use').setAttribute('href','#discord-icon')
  shortcut.href = '#convite'
  shortcut.querySelector('span').textContent = 'Meu convite'
  shortcut.querySelector('use').setAttribute('href','#discord-icon')
}
async function restoreInvitation() {
  // Uma URL salva por versões anteriores não comprova a inscrição.
  let flow
  try {
    sessionStorage.removeItem('invitation')
    flow = sessionStorage.getItem('invitationFlow')
  } catch { return }
  if (!flow) return
  try {
    const response = await fetch('/api/pre-registro',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'invite',flow}),signal:AbortSignal.timeout(8000)
    })
    if (response.ok) unlock((await response.json()).invite)
    else if (response.status===403) sessionStorage.removeItem('invitationFlow')
  } catch { /* Uma falha temporária permite nova tentativa ao recarregar. */ }
}
await restoreInvitation()

function render(focus) {
  let id = location.hash.slice(1) || 'inicio'
  if (id === 'conteudo') return
  if (id === 'convite' && !registered) id='registro'
  if (id === 'registro' && registered) id='convite'
  if (id === 'registro' && !terms.flow) id='pacto'
  if (!steps.some(section=>section.id===id)) id='inicio'
  if (location.hash && location.hash !== '#'+id) history.replaceState(null,'','#'+id)
  const stage = $('.stage')
  if(stage.dataset.scene!==id) stage.dataset.scene = id
  audio.scene(id)
  const nextArt = { inicio:'corte', cronica:'abraco', pacto:'dossie', registro:'carta' }[id]
  if(nextArt || id==='jogo') {
    const preload=new Image()
    preload.fetchPriority='low'
    preload.src=id==='jogo'?'art/pacto.png':'art/'+nextArt+'.webp'
  }
  steps.forEach((section,index)=>{
    section.hidden = section.id !== id
    const link=links[index]
    if (section.hidden) link.removeAttribute('aria-current')
    else link.setAttribute('aria-current','step')
  })
  const title = $('#'+id+' :is(h1,h2)')
  document.title = id==='inicio'?'Vermillion — Pré-registro | Vampiro: A Máscara':title.textContent+' — Vermillion'
  if(focus) {
    title.tabIndex=-1
    title.focus({preventScroll:true})
    $('main').scrollTop=0
    if(id==='pacto') $('.reading').scrollTop=0
  }
}
if(!registered) await terms.restore()
render(false)
const film = cinema($('.stage'),audio,render)
$('.skip').onclick = event => {
  event.preventDefault()
  $('main').focus()
}
$('.reset').onclick = () => {
  terms.clear()
  try { sessionStorage.removeItem('invitationFlow') } catch {}
  history.replaceState(null,'','#registro')
  location.reload()
}

const music = $('#music')
let volume = 22
try {
  const saved = localStorage.getItem('music-volume')
  if (saved !== null && /^([0-9]{1,2}|100)$/.test(saved)) volume = Number(saved)
} catch {}

let audible=volume||22
function updateVolume() {
  if(volume)audible=volume
  $('#mute').setAttribute('aria-label',volume?'Silenciar áudio':'Restaurar áudio')
  music.muted = volume === 0
  audio.volume(volume)
  sound.querySelector('output').value = volume + '%'
  sound.querySelector('[data-step="-5"]').disabled = volume === 0
  sound.querySelector('[data-step="5"]').disabled = volume === 100
}
function startMusic() {
  if (volume && music.paused) music.play().catch(() => {
    // Browsers may require a user gesture before audible playback.
  })
}
sound.addEventListener('click', event => {
  const step = Number(event.target.dataset.step)
  if(event.target.closest('#mute'))volume=volume?0:audible
  else if(step)volume = Math.min(100, Math.max(0, volume + step))
  else return
  updateVolume()
  try { localStorage.setItem('music-volume',String(volume)) } catch {}
  startMusic()
})
updateVolume()
const gestures = new AbortController()
for (const type of ['click','keydown','pointerup']) {
  document.addEventListener(type, startMusic, {signal:gestures.signal})
}
music.addEventListener('playing',()=>gestures.abort(),{once:true})
startMusic()

const messages = {
  name:'Use um apelido com 2 a 50 caracteres, sem sinais de maior ou menor.',
  discord:'Confira seu usuário. Use de 2 a 32 letras, números, pontos ou sublinhados, sem pontos seguidos.',
  consent:'Autorize o uso dos dados para entrar na lista.'
}
function error(field, show) {
  const input = form.elements.namedItem(field)
  $('#'+field+'-error').textContent = show?messages[field]:''
  if (show) input.setAttribute('aria-invalid','true')
  else input.removeAttribute('aria-invalid')
}
form.oninput = e => error(e.target.name,false)
form.onsubmit = async event => {
  event.preventDefault()
  const button = form.querySelector('button')
  if (button.disabled) return
  $('#problem').textContent=''
  const values = new FormData(form)
  const name = values.get('name').trim()
  const discord = values.get('discord').trim().replace(/^@/,'').toLowerCase()
  const consent = values.has('consent')
  error('name', !/^[^\p{Cc}\p{Cf}<>]{2,50}$/u.test(name))
  error('discord', !/^[a-z0-9_.]{2,32}$/.test(discord)||discord.includes('..'))
  error('consent',!consent)
  const invalid = form.querySelector('[aria-invalid=true]')
  if (invalid) return invalid.focus()
  button.disabled=true
  button.querySelector('span').textContent='Registrando…'
  try {
    const response=await fetch('/api/pre-registro',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,discord,consent,flow:terms.flow}),signal:AbortSignal.timeout(12000)
    })
    const data=await response.json()
    if(response.status===403 && data.field==='pact'){
      terms.clear()
      location.hash='pacto'
      return
    }
    if(response.status===422 && Object.hasOwn(messages,data.field)){
      error(data.field,true)
      form.elements.namedItem(data.field).focus()
      return
    }
    if(!response.ok || !data.invite) throw Error()
    unlock(data.invite)
    if(!registered) throw Error()
    try { sessionStorage.setItem('invitationFlow',terms.flow) } catch {}
    terms.clear()
    form.reset()
    film.confirm()
  } catch {
    $('#problem').textContent='Não foi possível confirmar seu pré-registro. Verifique a conexão e tente novamente.'
  } finally {
    button.disabled=false
    button.querySelector('span').textContent='Confirmar pré-registro'
  }
}
