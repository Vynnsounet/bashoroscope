import type { Category, Slot, State, Task } from './types'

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

export const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
export const SLOT_ORDER: Slot[] = ['morning', 'noon', 'evening', 'any']
export const SLOT_LABEL: Record<Slot, string> = { morning: 'Matin', noon: 'Midi', evening: 'Soir', any: 'Dans la journée' }
export const SLOT_TITLE: Record<Slot, string> = { morning: '☀️ Matin', noon: '🌤️ Midi', evening: '🌙 Soir', any: '🫧 Dans la journée' }

/** Clé d'une occurrence dans le journal. Un soin à un seul moment garde son id (compatible avec les anciennes données). */
export const occKey = (t: Task, slot: Slot) => (t.slots.length > 1 ? `${t.id}@${slot}` : t.id)
export const baseId = (k: string) => k.split('@')[0]

export interface Occ { task: Task; slot: Slot; key: string }

/** Vrai si l'occurrence est cochée ce jour-là (l'ancien id seul compte pour le premier moment). */
export function isOccDone(state: State, date: string, o: Occ): boolean {
  const l = state.log[date]
  return !!l && (l.includes(o.key) || (o.slot === o.task.slots[0] && l.includes(o.task.id)))
}

const anyDone = (state: State, t: Task, date: string) => !!state.log[date]?.some((k) => baseId(k) === t.id)

/** Jour off (repos, maladie, voyage) : rien n'est dû, la série n'est pas cassée. */
export const pauseOn = (state: State, date: string) => state.pauses?.find((p) => date >= p.from && date <= p.to)

export function isDue(state: State, t: Task, date: string): boolean {
  if (date < state.start) return false
  if (t.weekdays?.length) return t.weekdays.includes(parse(date).getDay())
  if (anyDone(state, t, date)) return true
  if (t.timesPerWeek) {
    let n = 0
    for (let d = weekStart(date); d < date; d = addDays(d, 1)) if (d >= state.start && anyDone(state, t, d)) n++
    return n < t.timesPerWeek
  }
  if (t.everyDays <= 1) return true
  for (let i = 1; i < 60; i++) {
    const d = addDays(date, -i)
    if (d < state.start) return true
    if (anyDone(state, t, d)) return i >= t.everyDays
  }
  return true
}

/** Étapes gardées en mode simplifié : l'essentiel (démaquiller/nettoyer, hydrater, SPF, dents, douche). */
const ESSENTIAL = new Set(['makeup', 'cleanser', 'moisturizer', 'spf', 'toothpaste', 'showergel'])
export const isEssential = (t: Task) => (t.step ? ESSENTIAL.has(t.step) : t.category === 'teeth' || t.category === 'shower')
export const liteOn = (state: State, date: string) => state.lite.includes(date)

/**
 * Rotation des actifs : id du produit du jour, 'rest' pour une soirée de repos, null si la rotation est coupée.
 * Se calcule depuis la date de début, donc un jour passé garde toujours la même réponse.
 */
export function rotationPick(state: State, date: string): string | 'rest' | null {
  const r = state.rotation
  const ids = r.order.filter((id) => state.products.some((p) => p.id === id && !p.finished))
  if (!r.on || !ids.length) return null
  const seq = r.rest ? [...ids, 'rest'] : ids
  const n = diffDays(date, state.start)
  return seq[((n % seq.length) + seq.length) % seq.length]
}

/** Occurrences du jour. Un soin non prévu ce jour-là n'apparaît que pour ce qui a déjà été coché. */
export const dueOccurrences = (state: State, date: string): Occ[] => {
  const pick = rotationPick(state, date)
  const lite = liteOn(state, date)
  return state.tasks.flatMap((t) => {
    const occs = t.slots.map((slot) => ({ task: t, slot, key: occKey(t, slot) }))
    const skipped = (pick && t.productId && state.rotation.order.includes(t.productId) && t.productId !== pick) || (lite && !isEssential(t))
    return !pauseOn(state, date) && !skipped && isDue(state, t, date) ? occs : date < state.start ? [] : occs.filter((o) => isOccDone(state, date, o))
  })
}

export function dayStats(state: State, date: string) {
  const due = dueOccurrences(state, date)
  const done = due.filter((o) => isOccDone(state, date, o)).length
  return { due: due.length, done, ratio: due.length ? done / due.length : 0, complete: due.length > 0 && done === due.length }
}

/** Rythme lisible : « Matin + soir · tous les jours ». */
export function describeFreq(t: Pick<Task, 'slots' | 'everyDays' | 'weekdays' | 'timesPerWeek'>): string {
  const moments = t.slots[0] === 'any' ? '' : t.slots.map((s) => SLOT_LABEL[s].toLowerCase()).join(' + ')
  const days = t.timesPerWeek ? `${t.timesPerWeek} fois par semaine`
    : t.weekdays?.length
    ? [...t.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAYS_SHORT[d].toLowerCase()).join(', ')
    : t.everyDays <= 1 ? 'tous les jours'
    : t.everyDays === 7 ? 'chaque semaine'
    : t.everyDays === 14 ? 'toutes les 2 semaines'
    : `tous les ${t.everyDays} jours`
  return [moments && moments[0].toUpperCase() + moments.slice(1), days].filter(Boolean).join(' · ')
}

/** Nombre moyen d'occurrences par semaine. */
export const perWeek = (t: Pick<Task, 'slots' | 'everyDays' | 'weekdays' | 'timesPerWeek'>) =>
  t.slots.length * (t.timesPerWeek ? t.timesPerWeek : t.weekdays?.length ? t.weekdays.length : 7 / Math.max(1, t.everyDays))

/** Lundi de la semaine contenant `date`. */
export function weekStart(date: string): string {
  const dow = (parse(date).getDay() + 6) % 7
  return addDays(date, -dow)
}

export function slotComplete(state: State, date: string, slot: Slot): boolean {
  const due = dueOccurrences(state, date).filter((o) => o.slot === slot)
  return due.length > 0 && due.every((o) => isOccDone(state, date, o))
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
    else if (pauseOn(state, d)) { /* jour off : ne casse pas la série */ }
    else if (pardon > 0 && d > state.start && kept(state, addDays(d, -1))) pardon--
    else break
    d = addDays(d, -1)
  }
  return n
}

export function countDone(state: State, category?: Category): number {
  let n = 0
  for (const [, ids] of Object.entries(state.log))
    for (const key of ids) {
      const t = state.tasks.find((x) => x.id === baseId(key))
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
    { id: 'quest', emoji: '🎯', name: 'Chasseuse de quêtes', desc: '3 quêtes réclamées', got: Object.keys(state.claimed).filter((k) => !k.startsWith('open:')).length >= 3 },
    { id: 'check', emoji: '📓', name: 'Journal de peau', desc: '7 check-ins', got: skinChecks >= 7 },
    { id: 'scan', emoji: '📷', name: 'Détective produits', desc: 'Scanner 3 produits', got: state.scans >= 3 },
  ]
}

export const MOODS = ['😣', '😕', '😐', '🙂', '🤩']
export const STRESS = ['😌', '🙂', '😐', '😟', '😫']
export const SKIN_TAGS = ['Boutons', 'Rougeurs', 'Sécheresse', 'Brillance', 'Irritation', 'Éclat', 'Douce', 'Tiraillements']

export const SLEEP = ['< 6 h', '6–7 h', '7–8 h', '8 h +']
export const WATER = ['< 1 L', '1–1,5 L', '1,5–2 L', '2 L +']
export const HABITS = ['Sucre', 'Laitages', 'Alcool', 'Fast-food', 'Café', 'Peu de légumes', 'Soleil', 'Écrans tard', 'Sport']
