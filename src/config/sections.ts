export const REFLECTION_PROMPTS = {
  favourite_memory: 'My favourite memory this month',
  accomplished: 'Something I accomplished',
  learned: 'Something new I learned',
  happy: 'Something that made me happy',
  challenge: 'A challenge I faced',
  grateful: 'Something I am grateful for',
  improve: 'What I want to improve next month',
}

/** Parts of a page the owner may leave out. The rest of the page stays as it is. */
export const SECTIONS: { title: string; items: Record<string, string> }[] = [
  { title: 'In every week', items: {
    day_notes: 'Notes beside each day',
    week_reminders: 'Reminders',
    week_notes: 'Weekly notes',
    week_remember: 'Things to remember',
    week_reflection: 'Looking back on the week',
  } },
  { title: 'In every month', items: {
    month_reminders: 'Important reminders',
    month_notes: 'Notes for the month',
  } },
  { title: 'Monthly reflection', items: Object.fromEntries(Object.entries(REFLECTION_PROMPTS).map(([k, v]) => [`ask_${k}`, v])) },
]
