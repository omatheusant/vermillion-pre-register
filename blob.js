import { createHash } from 'node:crypto'
import { put, head, list, get } from '@vercel/blob'

export async function save(user, name) {
  const file = 'lista/' + createHash('sha256').update(user).digest('hex') + '.json'
  const data = JSON.stringify({discord:user,name,registered_at:new Date().toISOString()})
  try {
    await put(file, data, {
      access:'private', contentType:'application/json', addRandomSuffix:false, allowOverwrite:false
    })
  } catch (error) {
    // A retry must not replace the first registration or disclose whether it exists.
    if (!(await head(file).catch(()=>null))) throw error
  }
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
