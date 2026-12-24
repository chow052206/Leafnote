import { once } from 'node:events'
import { createApp } from '../server/app.js'
import { connect } from '../server/sqlite.js'

export default async function setup() {
  const db = connect(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.LEAFNOTE_TEST_URL = 'http://127.0.0.1:' + server.address().port
  return () => {
    server.close()
    db.close()
  }
}
