import { createServer } from 'vite'
import { connect } from '../server/sqlite.js'
import { createApp } from '../server/app.js'

const app = createApp(connect(process.env.DATABASE_PATH || 'data/leafnote.sqlite'), {
  seed: process.env.SEED_DEMO !== 'false', serveClient: false,
})
const vite = await createServer({ server: { middlewareMode: true } })
app.use(vite.middlewares)
app.listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
