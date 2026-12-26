import { createHash } from 'node:crypto'
import { put, head, list, get } from '@vercel/blob'

const privateJSON = {access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false}

export async function sign(id,pact) {
  await put('pactos/'+id+'.json',JSON.stringify(pact),privateJSON)
}

async function readJSON(path) {
  const data = await get(path,{access:'private'})
  if(data?.stream) return new Response(data.stream).json()
}

export function read(id) {
  return readJSON('pactos/'+id+'.json')
}

export async function confirmed(id) {
  // A reserva por si só não comprova que a gravação do cadastro terminou.
  const claim = await readJSON('firmados/'+id+'.json')
  return !!(claim?.file && await head(claim.file))
}

export async function save(user,name,id,pact) {
  const file = 'lista/' + createHash('sha256').update(user).digest('hex') + '.json'
  // Reserva exclusiva antes de salvar. Uma repetição só pode concluir o mesmo cadastro.
  const claim = 'firmados/'+id+'.json'
  try {
    await put(claim,JSON.stringify({file}),privateJSON)
  } catch(error) {
    const previous = await readJSON(claim)
    if(!previous) throw error
    if(previous.file!==file) return false
  }
  const data = JSON.stringify({discord:user,name,registered_at:new Date().toISOString(),
    pact_accepted:true,pact_accepted_at:pact.accepted_at,pact_version:pact.version})
  try {
    await put(file,data,privateJSON)
  } catch (error) {
    // A retry must not replace the first registration or disclose whether it exists.
    if (!(await head(file).catch(()=>null))) throw error
  }
  return true
}

export async function registrations() {
  const rows = []
  let cursor
  do {
    const page = await list({prefix:'lista/',cursor})
    for(const { pathname } of page.blobs) {
      const data = await get(pathname,{access:'private'})
      if(!data?.stream) throw Error('Falha ao ler cadastro')
      rows.push(await new Response(data.stream).json())
    }
    cursor = page.cursor
  } while(cursor)
  return rows.sort((a,b)=>a.registered_at.localeCompare(b.registered_at))
}
