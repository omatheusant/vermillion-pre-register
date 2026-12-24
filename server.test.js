import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { site } from './local.js'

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
  const first=await send(input)
  assert.equal(first.status,200)
  assert.match((await first.json()).invite,/^https:\/\/discord/)
  const again=await send({...input,name:'Outra',discord:'lua.teste'})
  assert.equal(again.status,200)
  const db=new DatabaseSync(file,{readOnly:true})
  const rows=db.prepare('SELECT * FROM registrations').all()
  assert.equal(rows.length,1)
  assert.equal(rows[0].name,'Lua')
  assert.equal(rows[0].discord,'lua.teste')
  db.close()
})
