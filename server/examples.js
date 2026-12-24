// Only inserted when a notebook is first created.
const examples = [
  ['Learning', 'Assignment checklist', '• Finish cybersecurity reflection\n• Review Capstone documentation', 1, 0],
  ['Work', 'Internship preparation', '• Update portfolio\n• Prepare for interviews', 0, 1],
  ['Personal', 'Things to do', '• Clear phone storage\n• Organise project files', 0, 2],
  ['Travel', 'Thailand trip', '• Prepare travel essentials\n• Check itinerary', 0, 3],
]
export function exampleRows(owner) {
  return examples.map(([label, title, content, pin, days]) =>
    [crypto.randomUUID(), owner, title, content, label, pin, 0, Date.now() - days * 86400000])
}
