import { addDays, dayStats, dueOccurrences, isOccDone, pauseOn, today, weekStart } from './game'
import type { Category, PhotoMeta, State } from './types'

/** Aspects de la peau comparables d'une photo à l'autre (mêmes noms que les problématiques). */
export const ASPECTS: { id: string; label: string; emoji: string; better: string; worse: string }[] = [
  { id: 'Boutons', label: 'Boutons', emoji: '🔴', better: 'Moins de boutons', worse: 'Plus de boutons' },
  { id: 'Points noirs', label: 'Points noirs', emoji: '⚫', better: 'Moins de points noirs', worse: 'Plus de points noirs' },
  { id: 'Rougeurs', label: 'Rougeurs', emoji: '🌹', better: 'Moins de rougeurs', worse: 'Plus de rougeurs' },
  { id: 'Sécheresse', label: 'Hydratation', emoji: '💧', better: 'Plus hydratée', worse: 'Plus sèche' },
  { id: 'Brillance', label: 'Brillance', emoji: '✨', better: 'Moins de brillance', worse: 'Plus de brillance' },
  { id: 'Taches', label: 'Taches', emoji: '🟤', better: 'Taches atténuées', worse: 'Plus de taches' },
  { id: 'Teint terne', label: 'Éclat', emoji: '🌟', better: 'Teint plus lumineux', worse: 'Teint plus terne' },
  { id: 'Pores dilatés', label: 'Pores', emoji: '🔍', better: 'Pores resserrés', worse: 'Pores plus visibles' },
  { id: 'Cernes', label: 'Cernes', emoji: '🌙', better: 'Cernes atténués', worse: 'Cernes plus marqués' },
  { id: 'Irritation', label: 'Irritations', emoji: '🔥', better: 'Moins d’irritations', worse: 'Plus d’irritations' },
  { id: 'Cicatrices', label: 'Marques', emoji: '🩹', better: 'Marques qui s’estompent', worse: 'Nouvelles marques' },
  { id: 'Texture', label: 'Texture', emoji: '🧈', better: 'Peau plus lisse', worse: 'Peau plus irrégulière' },
]
export const aspectById = (id: string) => ASPECTS.find((a) => a.id === id)

export const byDate = (a: PhotoMeta, b: PhotoMeta) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)

/** Photo qui précède `id` dans le temps. */
export function previousPhoto(photos: PhotoMeta[], id: string): PhotoMeta | undefined {
  const s = [...photos].sort(byDate)
  const i = s.findIndex((p) => p.id === id)
  return i > 0 ? s[i - 1] : undefined
}

export interface ChangeSummary { aspect: string; better: number; worse: number }

/** Bilan des changements notés sur les photos (sur les `since` dernières dates). */
export function changeTotals(photos: PhotoMeta[], since = ''): ChangeSummary[] {
  const map = new Map<string, ChangeSummary>()
  for (const p of photos) {
    if (p.date < since) continue
    for (const [aspect, v] of Object.entries(p.changes ?? {})) {
      const c = map.get(aspect) ?? { aspect, better: 0, worse: 0 }
      if (v === 1) c.better++
      else c.worse++
      map.set(aspect, c)
    }
  }
  return [...map.values()].sort((a, b) => b.better + b.worse - (a.better + a.worse))
}

/** Une comparaison est « globalement mieux » si elle compte plus de mieux que de moins bien. */
export function verdict(p: PhotoMeta): 'better' | 'worse' | 'same' | null {
  if (!p.checked && !p.changes) return null
  const v = Object.values(p.changes ?? {})
  const net = v.reduce<number>((a, b) => a + b, 0)
  return net > 0 ? 'better' : net < 0 ? 'worse' : 'same'
}

/* ---------- Statistiques de routine ---------- */

export interface Overview {
  days: number
  offDays: number
  perfect: number
  ratio: number
  byCategory: { category: Category; ratio: number; done: number; due: number }[]
  weeks: { start: string; ratio: number; due: number }[]
  skinAvg: number | null
  stressAvg: number | null
  skinSeries: { date: string; score: number }[]
  topTags: { tag: string; n: number }[]
}

export function overview(state: State, nDays: number | null): Overview {
  const end = today()
  const first = nDays ? addDays(end, -(nDays - 1)) : state.start
  const from = first < state.start ? state.start : first
  let due = 0, done = 0, perfect = 0, days = 0, offDays = 0
  const cat: Record<string, { due: number; done: number }> = { skin: { due: 0, done: 0 }, teeth: { due: 0, done: 0 }, shower: { due: 0, done: 0 }, hair: { due: 0, done: 0 } }
  const wk = new Map<string, { due: number; done: number }>()
  for (let d = from; d <= end; d = addDays(d, 1)) {
    days++
    if (pauseOn(state, d)) offDays++
    const occ = dueOccurrences(state, d)
    const dn = occ.filter((o) => isOccDone(state, d, o))
    due += occ.length; done += dn.length
    if (dayStats(state, d).complete) perfect++
    for (const o of occ) { cat[o.task.category].due++; if (isOccDone(state, d, o)) cat[o.task.category].done++ }
    const w = weekStart(d)
    const cur = wk.get(w) ?? { due: 0, done: 0 }
    cur.due += occ.length; cur.done += dn.length
    wk.set(w, cur)
  }
  const entries = Object.entries(state.skin).filter(([d]) => d >= from && d <= end).sort(([a], [b]) => (a < b ? -1 : 1))
  const scores = entries.map(([, e]) => e.score)
  const stress = entries.map(([, e]) => e.stress).flatMap((x) => (typeof x === "number" ? [x as number] : []))
  const tagCount = new Map<string, number>()
  for (const [, e] of entries) for (const t of e.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1)
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
  return {
    days, offDays, perfect, ratio: due ? done / due : 0,
    byCategory: (Object.keys(cat) as Category[]).map((c) => ({ category: c, ratio: cat[c].due ? cat[c].done / cat[c].due : 0, done: cat[c].done, due: cat[c].due })).filter((c) => c.due > 0),
    weeks: [...wk.entries()].slice(-12).map(([start, v]) => ({ start, ratio: v.due ? v.done / v.due : 0, due: v.due })),
    skinAvg: avg(scores), stressAvg: avg(stress),
    skinSeries: entries.map(([date, e]) => ({ date, score: e.score })),
    topTags: [...tagCount.entries()].map(([tag, n]) => ({ tag, n })).sort((a, b) => b.n - a.n).slice(0, 5),
  }
}

/** Zones du visage décrites sur les photos. */
export const ZONES: { id: string; label: string; emoji: string }[] = [
  { id: 'front', label: 'Front', emoji: '🙂' },
  { id: 'temples', label: 'Tempes', emoji: '👂' },
  { id: 'eyes', label: 'Contour des yeux', emoji: '👁️' },
  { id: 'nose', label: 'Nez', emoji: '👃' },
  { id: 'cheekL', label: 'Joue gauche', emoji: '◀️' },
  { id: 'cheekR', label: 'Joue droite', emoji: '▶️' },
  { id: 'mouth', label: 'Contour de la bouche', emoji: '👄' },
  { id: 'chin', label: 'Menton', emoji: '🔻' },
  { id: 'jaw', label: 'Mâchoire', emoji: '🦴' },
  { id: 'neck', label: 'Cou', emoji: '🧣' },
]
export const zoneById = (id: string) => ZONES.find((z) => z.id === id)
export const ZONE_PROBLEMS = ['Boutons', 'Points noirs', 'Rougeurs', 'Sécheresse', 'Brillance', 'Taches', 'Pores dilatés', 'Irritation', 'Cicatrices', 'Cernes', 'Rides', 'Texture irrégulière']

/** Nombre de photos où chaque zone présente un problème, et lesquels. */
export function zoneTotals(photos: PhotoMeta[], since = ''): { zone: string; photos: number; problems: [string, number][] }[] {
  const out = new Map<string, { zone: string; photos: number; problems: Map<string, number> }>()
  for (const p of photos) {
    if (p.date < since) continue
    for (const [zone, list] of Object.entries(p.zones ?? {})) {
      if (!list.length) continue
      const e = out.get(zone) ?? { zone, photos: 0, problems: new Map() }
      e.photos++
      for (const pr of list) e.problems.set(pr, (e.problems.get(pr) ?? 0) + 1)
      out.set(zone, e)
    }
  }
  return [...out.values()].map((e) => ({ zone: e.zone, photos: e.photos, problems: [...e.problems.entries()].sort((a, b) => b[1] - a[1]) })).sort((a, b) => b.photos - a.photos)
}
