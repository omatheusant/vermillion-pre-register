import { register, send } from './register.js'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createReadStream, mkdirSync, statSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('./public/', import.meta.url))
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp',
  '.png':'image/png', '.mp3':'audio/mpeg', '.woff2':'font/woff2', '.txt':'text/plain'}

async function asset(req, res, path) {
  if (!['GET','HEAD'].includes(req.method)) return send(res,405,{})
  const type = types[extname(path)]
  if (!type || !/^\/[\w./-]+$/.test(path) || path.includes('..')) return send(res,404,{})
  const file = resolve(root,'.'+path)
  const info = statSync(file,{throwIfNoEntry:false})
  if (!info?.isFile()) return send(res,404,{})
  const size = info.size
  let start=0, end=size-1
  const range = req.headers.range
  if (range) {
    const m = /^bytes=(\d+)-(\d*)$/.exec(range)
    start = Number(m?.[1])
    if (m?.[2]) end=Math.min(end,Number(m[2]))
    if (!m || start>end || start>=size) {
      res.writeHead(416,{'content-range':'bytes */'+size})
      return res.end()
    }
    res.setHeader('content-range', 'bytes '+start+'-'+end+'/'+size)
  }
  res.writeHead(range?206:200,{'content-type':type,'content-length':end-start+1,'accept-ranges':'bytes',
    'cache-control':type.startsWith('text/')?'no-cache':'public, max-age=86400'})
  if(req.method==='HEAD') return res.end()
  await pipeline(createReadStream(file,{start,end}),res)
}

export function site(file) {
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS registrations(
    discord TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) STRICT`)
  const insert = db.prepare('INSERT INTO registrations(discord,name) VALUES (?,?) ON CONFLICT(discord) DO NOTHING')
  const server = createServer(async (req,res)=>{
    res.setHeader('content-security-policy',"default-src 'self'; img-src 'self' https://i.ytimg.com; script-src 'self' https://www.youtube.com; frame-src https://www.youtube.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
    res.setHeader('x-content-type-options','nosniff')
    res.setHeader('referrer-policy','no-referrer')
    try {
      const path = req.url.split('?')[0]
      if(path==='/api/pre-registro') await register(req,res,(user,name)=>insert.run(user,name))
      else await asset(req,res,path==='/'?'/index.html':path)
    } catch (error) {
      if(res.destroyed || error.code==='ERR_STREAM_PREMATURE_CLOSE') return
      console.error(error.code || 'Erro interno')
      if(!res.headersSent) send(res,500,{})
      else res.destroy()
    }
  })
  server.on('close',()=>db.close())
  return server
}

if(import.meta.main){
  const dir = process.env.DATA_DIR || fileURLToPath(new URL('./data/',import.meta.url))
  mkdirSync(dir,{recursive:true,mode:0o700})
  const server = site(resolve(dir,'pre-registro.sqlite'))
  server.listen(Number(process.env.PORT || 4173),process.env.HOST || '127.0.0.1',()=>{
    console.log('Vermillion · http://localhost:'+server.address().port)
  })
}
