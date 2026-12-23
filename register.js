const discord = process.env.DISCORD_INVITE || 'https://discord.gg/yFAhVJZHt3'
if (!/^https:\/\/(?:discord\.gg\/|discord\.com\/invite\/)[\w-]+$/.test(discord)) throw Error('DISCORD_INVITE inválido')

export function send(res, status, data) {
  res.writeHead(status, { 'content-type':'application/json; charset=utf-8','cache-control':'no-store' })
  res.end(JSON.stringify(data))
}

export async function register(req, res, insert) {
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
  const name = typeof input?.name === 'string' ? input.name.trim().normalize('NFC') : ''
  const user = typeof input?.discord === 'string' ? input.discord.trim().replace(/^@/,'').toLowerCase() : ''
  if (!/^[^\p{Cc}\p{Cf}<>]{2,50}$/u.test(name)) return send(res,422,{field:'name'})
  if (!/^[a-z0-9_.]{2,32}$/.test(user) || user.includes('..')) return send(res,422,{field:'discord'})
  if (input.consent !== true) return send(res,422,{field:'consent'})
  await insert(user, name)
  send(res,200,{invite:discord})
}
