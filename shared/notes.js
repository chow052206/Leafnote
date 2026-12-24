export const labels = ['Work', 'Personal', 'Ideas', 'Travel', 'Learning']
export const titleLimit = 120
export const textLimit = 20000
export const blank = () => ({ title: '', content: '', label: '', pinned: false, archived: false })

export function validate(note) {
  if (!note || typeof note.title !== 'string' || !note.title.trim()) return 'Enter a title.'
  if (note.title.length > titleLimit) return 'Use up to 120 characters for the title.'
  if (typeof note.content !== 'string' || !note.content.trim()) return 'Write something in your note.'
  if (note.content.length > textLimit) return 'Use up to 20,000 characters for the note.'
  if (note.label !== '' && !labels.includes(note.label)) return 'Choose a valid label.'
  if (typeof note.pinned !== 'boolean' || typeof note.archived !== 'boolean') return 'Invalid note flags.'
  if (note.pinned && note.archived) return 'Archived notes cannot be pinned.'
}

export function toDraft(note) {
  const { title, content, label, pinned, archived } = note
  return { title, content, label, pinned, archived }
}
