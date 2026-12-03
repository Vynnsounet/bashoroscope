import { dueOccurrences, isOccDone, pauseOn } from './game'
import type { Reminder, State } from './types'

/** Un rappel est inutile si le soin est déjà fait, si une photo récente existe, ou en jour off. */
export function skipReminder(state: State, r: Reminder, date: string): boolean {
  if (pauseOn(state, date)) return true
  if (r.kind === 'morning' || r.kind === 'evening') {
    const due = dueOccurrences(state, date).filter((o) => o.slot === r.kind)
    return due.length > 0 && due.every((o) => isOccDone(state, date, o))
  }
  if (r.kind === 'photo') {
    const d = new Date(date + 'T12:00')
    return state.photos.some((p) => (d.getTime() - new Date(p.date + 'T12:00').getTime()) / 86400000 < 6)
  }
  return false
}
