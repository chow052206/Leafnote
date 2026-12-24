import { handle } from './api.js'
import assets from 'virtual:assets'

function connect(db) {
  const statement = (sql, args) => args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)
  return {
    get: (sql, ...args) => statement(sql, args).first(),
    all: async (sql, ...args) => (await statement(sql, args).all()).results,
    batch: (sql, rows) => db.batch(rows.map(args => statement(sql, args))),
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (!path.startsWith('/api/')) {
      const file = assets[path === '/' ? '/index.html' : path]
      if (!file) return new Response('Not found', { status: 404 })
      const bytes = Uint8Array.from(atob(file.data), c => c.charCodeAt(0))
      return new Response(bytes, { headers: { 'Content-Type': file.type } })
    }

    // Private Sites provide a verified user ID. A browser token separates notebooks
    // if this same build is later deployed for anonymous visitors.
    const user = request.headers.get('oai-authenticated-user-id')
    const token = request.headers.get('cookie')?.match(/(?:^|;\s*)leafnote=([a-f0-9-]{36})(?:;|$)/)?.[1]
    const owner = user ? 'user-' + user : token || crypto.randomUUID()
    const headers = new Headers({ 'Cache-Control': 'no-store' })
    if (!user && !token) headers.set('Set-Cookie', 'leafnote=' + owner + '; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax')
    if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 })
    let body
    if (['POST', 'PUT'].includes(request.method)) {
      if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 })
      try {
        const text = await request.text()
        if (text.length > 131072) return Response.json({ error: 'Note is too large.' }, { status: 413 })
        body = JSON.parse(text)
      } catch {
        return Response.json({ error: 'Invalid JSON.' }, { status: 400 })
      }
    }
    try {
      const result = await handle(connect(env.DB), owner, {
        path, method: request.method, body, version: request.headers.get('X-Note-Revision'),
      })
      const options = { status: result.status, headers }
      return result.status === 204 ? new Response(null, options) : Response.json(result.data, options)
    } catch (err) {
      console.error(err)
      return Response.json({ error: 'Could not access your notes. Please try again.' }, { status: 500 })
    }
  },
}
