// Only inserted when a notebook is first created.
const examples = [
  ['Work', 'Product launch plan', 'Finalize the landing page copy, review the onboarding flow, and schedule a launch day check-in.', 1, 0],
  ['Personal', 'Weekend reset', '• Pick up fresh flowers\n• Bake a loaf of sourdough\n• Take a long walk by the lake', 1, 1],
  ['Ideas', 'Little app ideas', 'A mood tracker that grows a tiny garden. Each daily entry adds a new leaf or a flower.', 1, 2],
  ['Travel', 'Kyoto in spring', 'Stay near the Kamo River. Walk the Philosopher’s Path early, then find a quiet spot for matcha.', 0, 3],
  ['Learning', 'Reading list', '1. The Design of Everyday Things\n2. Creative Confidence\n3. The Art of Noticing', 0, 4],
  ['Work', 'Design review', 'Give the search bar more space. Try a softer shadow on cards and check contrast in dark mode.', 0, 6],
  ['Personal', 'Sunday pancakes', 'One cup of flour, one egg, one cup of milk. Fold in blueberries and a little lemon zest.', 0, 8],
  ['Ideas', 'Photo journal', 'One photo at the same bus stop every Friday, for a year. Make a small book of the changing seasons.', 0, 11],
  ['', 'Moving checklist', 'Return the spare key, update the mailing address and book a van for Saturday morning.', 0, 14],
]
export function exampleRows(owner) {
  return examples.map(([label, title, content, pin, days]) =>
    [crypto.randomUUID(), owner, title, content, label, pin, 0, Date.now() - days * 86400000])
}
