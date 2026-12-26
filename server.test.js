import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { site } from './local.js'
import { pactVersion } from './register.js'

test('pré-registro privado, persistente e sem duplicatas', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'vm-list-'))
  const file=join(dir,'data.sqlite')
  const server=site(file)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve))
    rmSync(dir,{recursive:true})
  })
  const url='http://127.0.0.1:'+server.address().port
  const send=(body,headers={})=>fetch(url+'/api/pre-registro',{method:'POST',
    headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)})
  const input={name:'Lua',discord:'@Lua.Teste',consent:true}
  for(const patch of [{name:' '},{discord:'user#1122'},{discord:'x..y'},{consent:false}])
    assert.equal((await send({...input,...patch})).status,422)
  assert.equal((await send(input,{'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await fetch(url+'/api/pre-registro')).status,405)
  assert.equal((await fetch(url+'/data/pre-registro.sqlite')).status,404)
  const home=await fetch(url)
  const html=await home.text()
  assert.doesNotMatch(html, /iframe|youtube|Ativar som/i)
  assert.match(html, /<audio .*loop .*bloodlines-main-theme\.mp3/)
  const music=await fetch(url+'/audio/bloodlines-main-theme.mp3',{headers:{range:'bytes=0-31'}})
  assert.equal(music.status,206)
  assert.equal(music.headers.get('content-type'),'audio/mpeg')
  assert(html.includes('id="pacto" data-version="'+pactVersion+'"'))
  const sign={action:'sign',accepted:true,version:pactVersion}
  assert.equal((await send({...input,accepted:true})).status,403)
  assert.equal((await send({...sign,accepted:false})).status,422)
  assert.equal((await send({...sign,version:'0'})).status,422)
  const before=Date.now()
  const response=await send({...sign,accepted_at:'2000-01-01'})
  assert.equal(response.status,200)
  const {flow}=await response.json()
  const cookie=response.headers.get('set-cookie')
  assert.match(cookie,/HttpOnly; SameSite=Strict/)
  const headers={cookie:cookie.split(';')[0]}
  const signed={...input,flow}
  assert.equal((await send(signed)).status,403)
  assert.equal((await send({...signed,flow:'0'.repeat(64)},headers)).status,403)
  const other=await send(sign)
  assert.equal((await send(signed,{cookie:other.headers.get('set-cookie').split(';')[0]})).status,403)
  const check=await send({action:'check',flow,version:pactVersion},headers)
  assert.deepEqual(await check.json(),{signed:true})
  const invite={action:'invite',flow}
  assert.equal((await send(invite,headers)).status,403)
  const first=await send(signed,headers)
  assert.equal(first.status,200)
  const target='https://discord.gg/Gfn65VGQm'
  assert.equal((await first.json()).invite,target)
  assert(!html.includes(target))
  assert.equal((await send(invite)).status,403)
  assert.equal((await send(invite,{cookie:other.headers.get('set-cookie').split(';')[0]})).status,403)
  assert.equal((await (await send(invite,headers)).json()).invite,target)
  const again=await send({...signed,name:'Outra',discord:'lua.teste'},headers)
  assert.equal(again.status,200)
  assert.equal((await send({...signed,discord:'outra'},headers)).status,403)
  const db=new DatabaseSync(file)
  db.exec("UPDATE pacts SET version='0'")
  assert.equal((await send(signed,headers)).status,403)
  db.prepare("UPDATE pacts SET version=?,accepted_at='2000-01-01'").run(pactVersion)
  assert.equal((await send(signed,headers)).status,403)
  const rows=db.prepare('SELECT * FROM registrations').all()
  assert.equal(rows.length,1)
  assert.equal(rows[0].name,'Lua')
  assert.equal(rows[0].discord,'lua.teste')
  assert.equal(rows[0].pact_accepted,1)
  assert.equal(rows[0].pact_version,pactVersion)
  assert(Date.parse(rows[0].pact_accepted_at)>=before)
  db.close()
})

test('migração mantém cadastros anteriores sem atribuir aceite retroativo', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'vm-legacy-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  const file=join(dir,'legacy.sqlite')
  const legacy=new DatabaseSync(file)
  legacy.exec(`CREATE TABLE registrations(discord TEXT PRIMARY KEY,name TEXT,registered_at TEXT);
    INSERT INTO registrations VALUES ('lua','Lua','2026-12-01')`)
  legacy.close()
  for(let i=0;i<2;i++){
    const server=site(file)
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    await new Promise(resolve=>server.close(resolve))
  }
  const db=new DatabaseSync(file,{readOnly:true})
  try {
    const row=db.prepare('SELECT * FROM registrations').get()
    assert.equal(row.name,'Lua')
    assert.equal(row.registered_at,'2026-12-01')
    assert.equal(row.pact_accepted,null)
    assert.equal(row.pact_version,null)
    assert.equal(row.pact_accepted_at,null)
  } finally { db.close() }
})
