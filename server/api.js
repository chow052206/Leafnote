import { blank, validate } from '../shared/notes.js'
import { exampleRows } from './examples.js'

const columns = 'id, title, content, label, pinned, archived, updated, revision'
const insert = 'INSERT INTO notes (id, owner, title, content, label, pinned, archived, updated) VALUES (?,?,?,?,?,?,?,?)'
const ok = (data, status = 200) => ({ status, data })
const fail = (status, error) => ok({ error }, status)
const missing = fail(404, 'Note not found. It may have been deleted.')
const conflict = fail(409, 'This note changed elsewhere. Reopen it to see the latest version.')
const serialize = row => ({ ...row, pinned: !!row.pinned, archived: !!row.archived })

// The database adapters implement the same prepared-statement API.
export async function handle(db, owner, { method, path, body, version }, seed = true) {
  if (path === '/api/health' && method === 'GET') return ok(await db.get('SELECT 1 AS healthy'))
  const match = /^\/api\/notes(?:\/([a-f0-9-]{36}))?\/?$/.exec(path)
  if (!match) return fail(404, 'Unknown endpoint.')
  const id = match[1]
  if (!(id ? ['GET', 'PUT', 'DELETE'] : ['GET', 'POST']).includes(method)) {
    return fail(405, 'Method not allowed.')
  }

  if (!id) {
    const created = await db.get('INSERT OR IGNORE INTO notebooks(owner) VALUES (?) RETURNING owner', owner)
    if (created && seed) await db.batch(insert, exampleRows(owner))
  }
  const find = () => db.get('SELECT ' + columns + ' FROM notes WHERE id=? AND owner=?', id, owner)
  if (method === 'GET') {
    if (!id) {
      const rows = await db.all('SELECT ' + columns + ' FROM notes WHERE owner=? ORDER BY updated DESC, id', owner)
      return ok(rows.map(serialize))
    }
    const row = await find()
    return row ? ok(serialize(row)) : missing
  }

  // Compare the revision inside the mutation so two tabs cannot both win a stale write.
  if (id && version != null && !/^[1-9]\d*$/.test(version)) return fail(400, 'Invalid revision.')
  const condition = ' WHERE id=? AND owner=?' + (version == null ? '' : ' AND revision=?')
  const args = version == null ? [id, owner] : [id, owner, Number(version)]
  const staleOrMissing = async () => (await find()) ? conflict : missing
  if (method === 'DELETE') {
    const row = await db.get('DELETE FROM notes' + condition + ' RETURNING id', ...args)
    return row ? ok(null, 204) : staleOrMissing()
  }
  const draft = { ...blank(), ...body }
  const error = validate(draft)
  if (error) return fail(400, error)
  const fields = [draft.title.trim(), draft.content, draft.label, +draft.pinned, +draft.archived, Date.now()]
  if (method === 'POST') {
    const row = await db.get(insert + ' RETURNING ' + columns, crypto.randomUUID(), owner, ...fields)
    return ok(serialize(row), 201)
  }
  const update = 'UPDATE notes SET title=?, content=?, label=?, pinned=?, archived=?, updated=?, revision=revision+1'
  const row = await db.get(update + condition + ' RETURNING ' + columns, ...fields, ...args)
  return row ? ok(serialize(row)) : staleOrMissing()
}
