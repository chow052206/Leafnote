import { toDraft } from '../shared/notes.js'

async function request(method, note, draft) {
  const path = note ? '/api/notes/' + note.id : '/api/notes'
  const headers = {}
  if (draft) headers['Content-Type'] = 'application/json'
  if (note) headers['X-Note-Revision'] = String(note.revision)
  let response
  try {
    response = await fetch(path, { method, headers, body: JSON.stringify(draft) })
  } catch {
    throw new Error('Connection lost. Check your network and try again.')
  }
  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const error = new Error(data?.error || 'Could not load your notes. Please try again.')
    error.status = response.status
    throw error
  }
  return data
}

export const api = {
  list: () => request('GET'),
  save: (original, draft) => request(original ? 'PUT' : 'POST', original, toDraft(draft)),
  remove: note => request('DELETE', note),
}
