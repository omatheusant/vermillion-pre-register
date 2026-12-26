import { randomBytes, createHash } from 'node:crypto'

export const pactVersion = '1'
const lifetime = 24 * 60 * 60 * 1000
const token = () => randomBytes(32).toString('hex')
const valid = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

const discord = process.env.DISCORD_INVITE || 'https://discord.gg/yFAhVJZHt3'
if (!/^https:\/\/(?:discord\.gg\/|discord\.com\/invite\/)[\w-]+$/.test(discord)) throw Error('DISCORD_INVITE inválido')

export function send(res, status, data) {
  res.writeHead(status, { 'content-type':'application/json; charset=utf-8','cache-control':'no-store' })
  res.end(JSON.stringify(data))
}

export async function register(req, res, store) {
  if (req.method !== 'POST') return send(res,405,{})
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return send(res,403,{})
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(res,415,{})
  let body = ''
  req.setEncoding('utf8')
  for await (const part of req) {
    body += part
    if (body.length > 2048) return send(res,413,{})
  }
  let input
  try { input = JSON.parse(body) } catch { return send(res,400,{}) }
  // A sessão é privada do navegador e cada assinatura tem seu próprio fluxo.
  const cookie = req.headers.cookie?.match(/(?:^|; *)vm_session=([0-9a-f]{64})(?:;|$)/)?.[1]
  const key = (session,flow) => createHash('sha256').update(session+flow).digest('hex')
  if (input?.action === 'sign') {
    if (input.accepted !== true || input.version !== pactVersion) return send(res,422,{field:'pact'})
    const session = cookie || token(), flow = token()
    await store.sign(key(session,flow),{version:pactVersion,accepted_at:new Date().toISOString()})
    if (!cookie) res.setHeader('Set-Cookie','vm_session='+session+'; HttpOnly; SameSite=Strict; Path=/api'+(process.env.VERCEL ? '; Secure' : ''))
    return send(res,200,{flow})
  }
  const id = cookie && valid(input?.flow) ? key(cookie,input.flow) : null
  async function acceptance() {
    const pact = id && await store.read(id)
    if (pact?.version === pactVersion && Date.now()-Date.parse(pact.accepted_at)<lifetime) return pact
  }
  if (input?.action === 'check') {
    return send(res,200,{signed:input.version===pactVersion && !!await acceptance()})
  }
  const name = typeof input?.name === 'string' ? input.name.trim().normalize('NFC') : ''
  const user = typeof input?.discord === 'string' ? input.discord.trim().replace(/^@/,'').toLowerCase() : ''
  if (!/^[^\p{Cc}\p{Cf}<>]{2,50}$/u.test(name)) return send(res,422,{field:'name'})
  if (!/^[a-z0-9_.]{2,32}$/.test(user) || user.includes('..')) return send(res,422,{field:'discord'})
  if (input.consent !== true) return send(res,422,{field:'consent'})
  const pact = await acceptance()
  if (!pact || !await store.save(user,name,id,pact)) return send(res,403,{field:'pact'})
  send(res,200,{invite:discord})
}
