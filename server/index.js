import { connect } from './sqlite.js'
import { createApp } from './app.js'

const db = connect(process.env.DATABASE_PATH || 'data/leafnote.sqlite')
const app = createApp(db, { seed: process.env.SEED_DEMO !== 'false' })
const port = Number(process.env.PORT || 3000)
const server = app.listen(port, process.env.HOST || '127.0.0.1', () => {
  console.log('Leafnote running at http://localhost:' + port)
})
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => db.close()))
}
