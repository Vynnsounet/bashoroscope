import type { Category, State, Task } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => iso(new Date())
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const diffDays = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000)

export const CATEGORY_LABEL: Record<Category, string> = {
  skin: 'Skincare',
  teeth: 'Dents',
  shower: 'Douche',
  hair: 'Cheveux',
}

export function isDue(state: State, t: Task, date: string): boolean {
  if (date < state.start) return false
  if (state.log[date]?.includes(t.id)) return true
  if (t.everyDays <= 1) return true
  for (let i = 1; i < 60; i++) {
    const d = addDays(date, -i)
    if (d < state.start) return true
    if (state.log[d]?.includes(t.id)) return i >= t.everyDays
  }
  return true
}

export const dueTasks = (state: State, date: string) => state.tasks.filter((t) => isDue(state, t, date))

export function dayStats(state: State, date: string) {
  const due = dueTasks(state, date)
  const done = due.filter((t) => state.log[date]?.includes(t.id)).length
  return { due: due.length, done, ratio: due.length ? done / due.length : 0, complete: due.length > 0 && done === due.length }
}

/** Lundi de la semaine contenant `date`. */
export function weekStart(date: string): string {
  const dow = (parse(date).getDay() + 6) % 7
  return addDays(date, -dow)
}

export function slotComplete(state: State, date: string, slot: 'morning' | 'evening'): boolean {
  const due = dueTasks(state, date).filter((t) => t.slot === slot)
  return due.length > 0 && due.every((t) => state.log[date]?.includes(t.id))
}

const dayXp = (state: State, date: string) => {
  const s = dayStats(state, date)
  return s.done * 10 + (s.complete ? 20 : 0) + (state.skin[date] ? 5 : 0)
}

export function totalXp(state: State): number {
  let xp = 0
  for (let d = state.start; d <= today(); d = addDays(d, 1)) xp += dayXp(state, d)
  const photoWeeks = new Set(state.photos.map((p) => weekStart(p.date)))
  const quests = Object.values(state.claimed).reduce((a, b) => a + b, 0)
  return xp + state.scans * 15 + photoWeeks.size * 20 + quests
}

/** Niveau n atteint à 60·(n−1)² xp */
export const levelFor = (xp: number) => Math.floor(Math.sqrt(xp / 60)) + 1
export const levelFloor = (lvl: number) => 60 * (lvl - 1) ** 2

const kept = (state: State, d: string) => {
  const s = dayStats(state, d)
  return s.done > 0 && s.ratio >= 0.5
}

/** Série de jours « tenus » (≥ 50 % des soins). Un seul jour de grâce pardonné. */
export function streak(state: State): number {
  let d = today()
  let n = 0
  let pardon = 1
  if (!kept(state, d)) d = addDays(d, -1)
  while (d >= state.start) {
    if (kept(state, d)) n++
    else if (pardon > 0 && d > state.start && kept(state, addDays(d, -1))) pardon--
    else break
    d = addDays(d, -1)
  }
  return n
}

export function countDone(state: State, category?: Category): number {
  let n = 0
  for (const [, ids] of Object.entries(state.log))
    for (const id of ids) {
      const t = state.tasks.find((x) => x.id === id)
      if (t && (!category || t.category === category)) n++
    }
  return n
}

export function completeDays(state: State): number {
  let n = 0
  for (let d = state.start; d <= today(); d = addDays(d, 1)) if (dayStats(state, d).complete) n++
  return n
}

export interface Badge { id: string; emoji: string; name: string; desc: string; got: boolean }

export function badges(state: State): Badge[] {
  const st = streak(state)
  const skinChecks = Object.keys(state.skin).length
  return [
    { id: 'first', emoji: '🌱', name: 'Première graine', desc: 'Cocher un premier soin', got: countDone(state) >= 1 },
    { id: 'full', emoji: '🌸', name: 'Journée parfaite', desc: 'Tout faire en un jour', got: completeDays(state) >= 1 },
    { id: 's3', emoji: '🔥', name: '3 jours de suite', desc: 'Série de 3', got: st >= 3 },
    { id: 's7', emoji: '🌟', name: 'Une semaine douce', desc: 'Série de 7', got: st >= 7 },
    { id: 's30', emoji: '👑', name: 'Reine du mois', desc: 'Série de 30', got: st >= 30 },
    { id: 'teeth', emoji: '🦷', name: 'Sourire éclatant', desc: '30 brossages', got: countDone(state, 'teeth') >= 30 },
    { id: 'skin', emoji: '🧴', name: 'Peau chouchoutée', desc: '30 soins skincare', got: countDone(state, 'skin') >= 30 },
    { id: 'shower', emoji: '🫧', name: 'Bulle de fraîcheur', desc: '15 douches', got: countDone(state, 'shower') >= 15 },
    { id: 'photo', emoji: '📸', name: 'Souvenirs de peau', desc: '3 photos de suivi', got: state.photos.length >= 3 },
    { id: 'stress', emoji: '🧘', name: 'À l’écoute de moi', desc: '7 suivis de stress', got: Object.values(state.skin).filter((e) => e.stress).length >= 7 },
    { id: 'quest', emoji: '🎯', name: 'Chasseuse de quêtes', desc: '3 quêtes réclamées', got: Object.keys(state.claimed).length >= 3 },
    { id: 'check', emoji: '📓', name: 'Journal de peau', desc: '7 check-ins', got: skinChecks >= 7 },
    { id: 'scan', emoji: '📷', name: 'Détective produits', desc: 'Scanner 3 produits', got: state.scans >= 3 },
  ]
}

export const MOODS = ['😣', '😕', '😐', '🙂', '🤩']
export const STRESS = ['😌', '🙂', '😐', '😟', '😫']
export const SKIN_TAGS = ['Boutons', 'Rougeurs', 'Sécheresse', 'Brillance', 'Irritation', 'Éclat', 'Douce', 'Tiraillements']
