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
  const columns = db.prepare('PRAGMA table_info(registrations)').all()
  for(const column of ['pact_accepted INTEGER','pact_accepted_at TEXT','pact_version TEXT']){
    if(!columns.some(c=>c.name===column.split(' ')[0])) db.exec('ALTER TABLE registrations ADD COLUMN '+column)
  }
  db.exec(`CREATE TABLE IF NOT EXISTS pacts(
    id TEXT PRIMARY KEY, version TEXT NOT NULL, accepted_at TEXT NOT NULL, discord TEXT
  ) STRICT`)
  const sign = db.prepare('INSERT INTO pacts(id,version,accepted_at) VALUES (?,?,?)')
  const read = db.prepare('SELECT version,accepted_at FROM pacts WHERE id=?')
  const claim = db.prepare('UPDATE pacts SET discord=? WHERE id=? AND (discord IS NULL OR discord=?)')
  const insert = db.prepare(`INSERT INTO registrations(discord,name,pact_accepted,pact_accepted_at,pact_version)
    VALUES (?,?,1,?,?) ON CONFLICT(discord) DO NOTHING`)
  const confirmed = db.prepare('SELECT 1 FROM pacts JOIN registrations USING(discord) WHERE pacts.id=?')
  const store = {
    sign(id,pact){ sign.run(id,pact.version,pact.accepted_at) },
    read(id){ return read.get(id) },
    confirmed(id){ return !!confirmed.get(id) },
    save(user,name,id,pact){
      db.exec('BEGIN IMMEDIATE')
      try {
        const claimed = claim.run(user,id,user).changes===1
        if(claimed) insert.run(user,name,pact.accepted_at,pact.version)
        db.exec('COMMIT')
        return claimed
      } catch(error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }
  const server = createServer(async (req,res)=>{
    res.setHeader('content-security-policy',"default-src 'self'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
    res.setHeader('x-content-type-options','nosniff')
    res.setHeader('referrer-policy','no-referrer')
    try {
      const path = req.url.split('?')[0]
      if(path==='/api/pre-registro') await register(req,res,store)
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
