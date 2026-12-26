import { settings as S } from './settings.js'

const channels={
  music:[], ambience:['vento'], rain:['garoa'], ui:['clique','pact-accept','pact-confirm'],
  film:['airy','bruma','sino','impacto','eco'], environment:['trovao','revoada','pulso']
}
const channelOf=new Map(Object.entries(channels).flatMap(([bus,list])=>list.map(name=>[name,bus])))
const vary=()=>.94+Math.random()*.12

function seamless(buffer,ctx){
  const overlap=Math.floor(buffer.sampleRate*1.35)
  const joined=ctx.createBuffer(buffer.numberOfChannels,buffer.length-overlap,buffer.sampleRate)
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const src=buffer.getChannelData(ch),dst=joined.getChannelData(ch)
    dst.set(src.subarray(overlap))
    for(let i=0;i<overlap;i++){
      const a=i/overlap*Math.PI/2,j=dst.length-overlap+i
      dst[j]=dst[j]*Math.cos(a)+src[i]*Math.sin(a)
    }
  }
  return joined
}

// O trecho de maior energia está em 4,83 s no arquivo original. Usamos
// a mesma amostra, sem mudar o tom, e uma cauda obtida do próprio crescendo.
function passageBuffer(original,ctx){
  const rate=original.sampleRate
  const frames=Math.round(S.time.passage*rate)
  const peak=Math.round(4.83*rate)
  const swap=Math.round(S.time.swap*rate)
  const result=ctx.createBuffer(original.numberOfChannels,frames,rate)
  for(let channel=0;channel<original.numberOfChannels;channel++){
    const src=original.getChannelData(channel),dst=result.getChannelData(channel)
    for(let i=0;i<frames;i++){
      const after=(i-swap)/rate
      const blend=Math.min(1,Math.max(0,(after-.06)/.29))
      const fade=Math.min(1,i/(.3*rate),(frames-i)/(.65*rate))
      const tail=src[peak-(i-swap)]||0
      const front=src[peak+i-swap]||0
      dst[i]=fade*((1-blend)*front+blend*tail*.73)
    }
  }
  return result
}

export function soundtrack(music){
  let context,master,filter,level=0,scene='inicio',ducked=false,thunder,version=0
  const buses={},downloads=new Map(),buffers=new Map(),voices=new Map(),recent=new Map()
  const fetchClip=name=>{
    if(!downloads.has(name))downloads.set(name,fetch('/audio/'+(name==='airy'?'crescendo-airy':name)+'.mp3').then(r=>{
      if(!r.ok)throw Error()
      return r.arrayBuffer()
    }).catch(()=>null))
    return downloads.get(name)
  }
  // A decodificação antecipada não inicia reprodução nem desbloqueia a saída.
  function prime(){
    if(!level||!window.OfflineAudioContext||buffers.has('clique'))return
    const decoder=new OfflineAudioContext(2,1,48000)
    for(const name of ['clique','airy','pact-accept','pact-confirm']){
      const job=fetchClip(name).then(bytes=>decoder.decodeAudioData(bytes))
        .then(buffer=>name==='airy'?passageBuffer(buffer,decoder):buffer)
        .catch(()=>{downloads.delete(name);buffers.delete(name)})
      buffers.set(name,job)
    }
  }
  function fade(param,value,seconds){
    const now=context.currentTime
    param.cancelScheduledValues(now)
    param.setTargetAtTime(value,now,seconds/3)
  }
  function mix(){
    if(!context)return
    const outside=scene==='inicio'||scene==='julgamento'
    fade(buses.music.gain,ducked?.39:.67,ducked?.55:1.8)
    fade(buses.rain.gain,outside?1:scene==='convite'?.53:.33,1.65)
    fade(buses.ambience.gain,outside?.88:.24,1.9)
    fade(filter.frequency,outside?14500:scene==='convite'?2200:1150,1.4)
  }
  async function play(name,amount=1,rate=1,pan=0,origin=0){
    if(!context||!level||document.hidden)return
    const bus=channelOf.get(name),stamp=performance.now(),token=version
    if(stamp-(recent.get(name)??-Infinity)<60)return
    recent.set(name,stamp)
    const buffer=await buffers.get(name)
    if(!buffer||!level||document.hidden)return
    if(name!=='clique'&&version!==token)return
    if(!origin&&performance.now()-stamp>300)return
    const source=context.createBufferSource(),gain=context.createGain()
    source.buffer=buffer;source.playbackRate.value=rate
    gain.gain.value=S.mix[name]*amount
    source.connect(gain)
    if(pan&&context.createStereoPanner){
      const panner=context.createStereoPanner()
      panner.pan.value=-.74*pan
      panner.pan.linearRampToValueAtTime(.74*pan,context.currentTime+2.6)
      gain.connect(panner).connect(buses[bus])
    }else gain.connect(buses[bus])
    const old=voices.get(name)
    if(old){
      fade(old.gain.gain,0,.055)
      old.source.stop(context.currentTime+.08)
    }
    const voice={source,gain}
    voices.set(name,voice)
    source.onended=()=>{if(voices.get(name)===voice)voices.delete(name)}
    const offset=origin?Math.max(0,(performance.now()-origin)/1000):name==='clique'?.063:0
    if(offset>=buffer.duration){voices.delete(name);return}
    source.start(0,offset)
  }
  function start(){
    if(!level||!window.AudioContext||document.hidden)return
    if(!context){
      context=new AudioContext()
      master=context.createGain()
      master.gain.value=level
      const limiter=context.createDynamicsCompressor()
      limiter.threshold.value=-6;limiter.knee.value=4;limiter.ratio.value=18
      limiter.attack.value=.003;limiter.release.value=.23
      limiter.connect(master).connect(context.destination)
      filter=context.createBiquadFilter()
      filter.type='lowpass';filter.Q.value=-3;filter.connect(limiter)
      for(const bus of Object.keys(channels)){
        buses[bus]=context.createGain()
        buses[bus].connect(bus==='rain'||bus==='ambience'?filter:limiter)
      }
      context.createMediaElementSource(music).connect(buses.music)
      music.volume=1
      mix()
      for(const [name,bus] of channelOf){
        if(buffers.has(name))continue
        const job=fetchClip(name).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
          downloads.delete(name)
          if(name==='airy')return passageBuffer(buffer,context)
          if(bus!=='ambience'&&bus!=='rain')return buffer
          const source=context.createBufferSource(),gain=context.createGain()
          source.buffer=seamless(buffer,context)
          source.loop=true
          gain.gain.value=0
          source.connect(gain).connect(buses[bus])
          source.start()
          fade(gain.gain,S.mix[name],1.4)
        }).catch(()=>console.warn('Áudio indisponível',name))
        buffers.set(name,job)
      }
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  function quiet(){
    version++
    clearTimeout(thunder)
    for(const {source,gain} of voices.values()){
      fade(gain.gain,0,.06)
      source.stop(context.currentTime+.08)
    }
    voices.clear()
  }
  for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,start,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){quiet();context?.suspend().catch(()=>{})}
    else if(context&&level)start()
  })
  const controls='a[href],button:not(:disabled)'
  document.addEventListener('click',e=>{
    const el=e.target.closest(controls+',input[type="checkbox"]')
    if(!el||el.closest('#pacto .oath,#sign-pact')||el.id==='mute'||el.matches('[data-step="-5"]')&&level<=.05)return
    if(el.matches('.accept input:checked')) play('clique',.72,.84)
    else play('clique')
  },true)
  return {
    play,quiet,
    passage(origin){play('airy',1,1,0,origin)},
    volume(value){
      level=value/100
      if(level&&!context)prime()
      if(!level)quiet()
      if(master)fade(master.gain,level,.055)
      else music.volume=level
      if(level&&navigator.userActivation?.isActive)start()
    },
    scene(id){scene=id;mix()},
    duck(active){ducked=active;mix()},
    wings(direction){play('revoada',.36,vary(),direction)},
    thunder(){
      clearTimeout(thunder)
      if(level&&scene==='inicio')thunder=setTimeout(()=>{
        if(!ducked&&scene==='inicio')play('trovao')
      },1600+Math.random()*1800)
    }
  }
}
