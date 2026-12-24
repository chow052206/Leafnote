import express from 'express'
import { handle } from './api.js'

export function createApp(db, { seed = true, serveClient = true } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', express.json({ limit: '128kb' }))
  app.use('/api', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    if (req.get('sec-fetch-site') === 'cross-site') return res.sendStatus(403)
    const { status, data } = await handle(db, 'local', {
      method: req.method, path: req.baseUrl + req.path, body: req.body,
      version: req.get('X-Note-Revision'),
    }, seed)
    res.status(status).json(data)
  })
  if (serveClient) app.use(express.static('dist/client'))
  app.use((err, req, res, next) => {
    if (err.status === 413) return res.status(413).json({ error: 'Note is too large.' })
    if (err.status === 400) return res.status(400).json({ error: 'Invalid JSON.' })
    console.error(err)
    res.status(500).json({ error: 'Could not access your notes. Please try again.' })
  })
  return app
}
