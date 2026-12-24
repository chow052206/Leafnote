import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp } from '../server/app.js'
import { connect } from '../server/sqlite.js'
import { handle } from '../server/api.js'

async function fixture(t, seed = false) {
  const db = connect(':memory:')
  const server = createApp(db, { seed }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  return async (method, path = '', body, revision) => {
    const headers = { 'Content-Type': 'application/json' }
    if (revision) headers['X-Note-Revision'] = String(revision)
    const result = await fetch('http://127.0.0.1:' + server.address().port + '/api/notes' + path, {
      method, headers, body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    return { status: result.status, data: result.status === 204 ? null : await result.json() }
  }
}
const note = { title: '  一个 idea 🌿  ', content: "  First\n<script>alert('hi')</script>\n' OR 1=1; --" }

test('create, read, edit and delete with literal Unicode, HTML and SQL text', async t => {
  const api = await fixture(t)
  const created = await api('POST', '', note)
  assert.equal(created.status, 201)
  assert.equal(created.data.title, note.title.trim())
  const path = '/' + created.data.id
  assert.equal((await api('GET', path)).data.content, note.content)
  const edit = await api('PUT', path, { ...note, title: 'New', pinned: true, label: 'Work' })
  assert.equal(edit.data.pinned, true)
  assert.equal(edit.data.revision, 2)
  assert.deepEqual((await api('GET')).data, [edit.data])
  assert.equal((await api('DELETE', path)).status, 204)
  for (const method of ['GET', 'PUT', 'DELETE']) {
    assert.equal((await api(method, path, method === 'PUT' ? note : undefined)).status, 404)
  }
})

test('rejects blanks, invalid fields, malformed JSON and oversized input', async t => {
  const api = await fixture(t)
  for (const patch of [{ title: ' ' }, { content: '\n' }, { title: 5 }, { pinned: 1 },
    { archived: true, pinned: true }, { label: 'fake' }, { title: 'x'.repeat(121) }, { content: 'x'.repeat(20001) }]) {
    assert.equal((await api('POST', '', { ...note, ...patch })).status, 400)
  }
  assert.equal((await api('POST', '', '{bad')).status, 400)
  assert.equal((await api('POST', '', { ...note, content: 'x'.repeat(140000) })).status, 413)
  assert.deepEqual((await api('GET')).data, [])
})

test('stale edits and deletes cannot overwrite a newer revision', async t => {
  const api = await fixture(t)
  const path = '/' + (await api('POST', '', note)).data.id
  const results = await Promise.all(['A', 'B'].map(title => api('PUT', path, { ...note, title }, 1)))
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
  assert.equal((await api('DELETE', path, undefined, 1)).status, 409)
  assert.equal((await api('DELETE', path, undefined, 2)).status, 204)
})

test('notebook owners cannot access one another’s records', async t => {
  const db = connect(':memory:')
  t.after(() => db.close())
  const call = (owner, method, path = '/api/notes') => handle(db, owner, { method, path, body: note }, false)
  const { data } = await call('first', 'POST')
  assert.deepEqual((await call('second', 'GET')).data, [])
  for (const method of ['GET', 'PUT', 'DELETE']) {
    assert.equal((await call('second', method, '/api/notes/' + data.id)).status, 404)
  }
})

test('file survives restart and examples stay deleted', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'leafnote-'))
  const path = join(dir, 'test.sqlite')
  let db = connect(path)
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }) })
  const list = () => handle(db, 'demo', { method: 'GET', path: '/api/notes' })
  const first = await list()
  assert.ok(first.data.length)
  for (const row of first.data) await handle(db, 'demo', { method: 'DELETE', path: '/api/notes/' + row.id })
  db.close()
  db = connect(path)
  assert.deepEqual((await list()).data, [])
  await handle(db, 'demo', { method: 'POST', path: '/api/notes', body: note })
  db.close()
  db = connect(path)
  assert.equal((await list()).data[0].content, note.content)
})
