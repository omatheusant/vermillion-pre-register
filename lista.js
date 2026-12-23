if (process.argv.includes('--producao')) {
  const {registrations} = await import('./blob.js')
  console.table(await registrations())
} else {
  const { DatabaseSync } = await import('node:sqlite')
  const { resolve } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const dir = process.env.DATA_DIR || fileURLToPath(new URL('./data/',import.meta.url))
  const db = new DatabaseSync(resolve(dir,'pre-registro.sqlite'),{readOnly:true})
  console.table(db.prepare('SELECT name as apelido, discord, registered_at as data_utc FROM registrations ORDER BY registered_at').all())
  db.close()
}
