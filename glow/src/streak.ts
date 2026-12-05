import { addDays, pauseOn } from './game'
import type { State } from './types'

/** Chaque ouverture quotidienne est mémorisée dans `claimed` (clé « open:DATE » = points gagnés) : donc sauvegardée et comptée dans l'XP. */
const KEY = 'open:'
export const openKey = (date: string) => KEY + date
export const hasOpened = (s: State, date: string) => openKey(date) in s.claimed

/** Jours de suite d'ouverture, en finissant à `date` (un jour de pause ne casse pas la série). */
export function openStreak(s: State, date: string, lenient = false): number {
  let n = 0
  let d = date
  if (lenient && !hasOpened(s, d)) d = addDays(d, -1) // aujourd'hui pas encore ouvert : la série d'hier compte toujours
  for (let i = 0; i < 4000; i++, d = addDays(d, -1)) {
    if (hasOpened(s, d)) n++
    else if (!pauseOn(s, d)) break
  }
  return n
}

const gapPaused = (s: State, from: string, to: string) => {
  for (let d = addDays(from, 1); d < to; d = addDays(d, 1)) if (!pauseOn(s, d)) return false
  return true
}

export function bestOpenStreak(s: State): number {
  const days = Object.keys(s.claimed).filter((k) => k.startsWith(KEY)).map((k) => k.slice(KEY.length)).sort()
  let best = 0, run = 0, prev = ''
  for (const d of days) {
    run = prev && gapPaused(s, prev, d) ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Points du jour : 5 le premier jour, +2 par jour de suite, plafonné à 25. */
export const dailyPoints = (n: number) => Math.min(25, 5 + 2 * (n - 1))
export const MILESTONES: Record<number, number> = { 3: 10, 7: 25, 14: 40, 30: 80, 60: 120, 100: 200, 200: 300, 365: 500 }
export const nextMilestone = (n: number) => Object.keys(MILESTONES).map(Number).find((m) => m > n)

export interface OpenResult { n: number; base: number; bonus: number }

/** Enregistre l'ouverture du jour et renvoie le nouvel état + le détail des points (null si déjà fait). */
export function claimOpen(s: State, date: string): { state: State; result: OpenResult } | null {
  if (hasOpened(s, date)) return null
  const prev = openStreak(s, addDays(date, -1))
  const n = prev + 1
  const base = dailyPoints(n)
  const bonus = MILESTONES[n] ?? 0
  return { state: { ...s, claimed: { ...s.claimed, [openKey(date)]: base + bonus } }, result: { n, base, bonus } }
}

/** Les 7 derniers jours (le plus ancien d'abord) avec leur statut d'ouverture. */
export const weekStrip = (s: State, date: string) =>
  Array.from({ length: 7 }, (_, i) => { const d = addDays(date, i - 6); return { date: d, opened: hasOpened(s, d), paused: !!pauseOn(s, d) } })

export const STREAK_LINES = [
  'Chaque jour compte, même un tout petit soin 🌷',
  'Tu reviens, et ta peau te dit merci ✨',
  'Un geste doux et ta journée est lancée 🫧',
  'La régularité, c’est ton super-pouvoir 💪',
  'On y va tranquillement, un soin à la fois 🌿',
]
