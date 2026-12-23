const $ = selector => document.querySelector(selector)
const steps = [...document.querySelectorAll('main section')]
const links = [...document.querySelectorAll('nav a')]
const form = $('form')
const sound = $('#sound')
const invite = $('#join')
const last = links.at(-1)
const shortcut = $('.shortcut')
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
try { unlock(sessionStorage.getItem('invitation')) } catch {}

function render(focus) {
  let id = location.hash.slice(1) || 'inicio'
  if (id === 'conteudo') return
  if (id === 'convite' && !registered) id='registro'
  if (id === 'registro' && registered) id='convite'
  if (!steps.some(section=>section.id===id)) id='inicio'
  if (location.hash && location.hash !== '#'+id) history.replaceState(null,'','#'+id)
  $('.stage').dataset.scene = id
  const nextArt = { inicio:'corte', cronica:'abraco', jogo:'dossie', registro:'convite' }[id]
  if(nextArt) {
    const preload=new Image()
    preload.fetchPriority='low'
    preload.src='art/'+nextArt+'.webp'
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
  }
}
render(false)
window.addEventListener('hashchange',()=>render(true))
$('.skip').onclick = event => {
  event.preventDefault()
  $('main').focus()
}
$('.reset').onclick = () => {
  try { sessionStorage.removeItem('invitation') } catch {}
  history.replaceState(null,'','#registro')
  location.reload()
}

// Prefer immediate playback. On restricted browsers retry only until the first play.
const track = '_6--0qHvhXw'
let player
let started = false
let wantsMusic = true
const frame = $('#track')
const label = $('.sound-label')
const url = new URL('https://www.youtube.com/embed/'+track)
url.search = new URLSearchParams({
  enablejsapi:1, origin:location.origin, playsinline:1, loop:1, playlist:track, rel:0
})
frame.src = url.href
function showPlayback(playing) {
  sound.setAttribute('aria-pressed',String(playing))
  label.textContent = playing?'Pausar som':'Ativar som'
}
function unavailable() {
  showPlayback(false)
  sound.disabled=true
  label.textContent='Som indisponível'
  frame.hidden=true
  $('#track-link').hidden=false
}
function tryPlayback(event) {
  if (!player || started || !wantsMusic || sound.contains(event.target)) return
  if (event.type==='keydown' && (event.repeat || event.key!=='Enter' && event.key!==' ')) return
  player.playVideo()
}
window.onYouTubeIframeAPIReady = () => {
  new YT.Player(frame,{
    events:{
      onReady({target}) {
        player=target
        sound.disabled=false
        player.setVolume(22)
        document.addEventListener('click',tryPlayback)
        document.addEventListener('keydown',tryPlayback)
        player.playVideo()
      },
      onStateChange({data}) {
        if (data===YT.PlayerState.PLAYING) {
          started=true
          document.removeEventListener('click',tryPlayback)
          document.removeEventListener('keydown',tryPlayback)
          showPlayback(true)
        } else if (data===YT.PlayerState.PAUSED || data===YT.PlayerState.ENDED) {
          showPlayback(false)
        }
      },
      onAutoplayBlocked:()=>showPlayback(false),
      onError:unavailable
    }
  })
}
sound.onclick = () => {
  wantsMusic=sound.getAttribute('aria-pressed')!=='true'
  if(wantsMusic) player.playVideo()
  else player.pauseVideo()
}
const api = document.createElement('script')
api.src='https://www.youtube.com/iframe_api'
api.onerror=unavailable
document.head.append(api)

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
      body:JSON.stringify({name,discord,consent}),signal:AbortSignal.timeout(12000)
    })
    const data=await response.json()
    if(response.status===422 && Object.hasOwn(messages,data.field)){
      error(data.field,true)
      form.elements.namedItem(data.field).focus()
      return
    }
    if(!response.ok || !data.invite) throw Error()
    unlock(data.invite)
    try { sessionStorage.setItem('invitation',data.invite) } catch {}
    form.reset()
    location.hash='convite'
  } catch {
    $('#problem').textContent='Não foi possível confirmar seu pré-registro. Verifique a conexão e tente novamente.'
  } finally {
    button.disabled=false
    button.querySelector('span').textContent='Confirmar pré-registro'
  }
}

