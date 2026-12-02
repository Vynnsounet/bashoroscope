import { addDays, dueTasks } from './game'
import { PHASES, cycleInfo, type Phase } from './cycle'
import type { State } from './types'

export interface Insight { emoji: string; text: string }

const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const f = (n: number) => n.toFixed(1).replace('.', ',')

export function insights(state: State): { items: Insight[]; entries: number } {
  const all = Object.entries(state.skin).map(([date, e]) => ({
    date,
    score: e.score,
    stress: e.stress,
    tags: e.tags,
    phase: state.profile.cycleTracking ? cycleInfo(state.cycle, date)?.phase : undefined,
  }))
  const items: Insight[] = []
  if (all.length < 5) return { items, entries: all.length }

  // 1. Routine skincare complète vs non
  const withR: number[] = [], withoutR: number[] = []
  for (const e of all) {
    const due = dueTasks(state, e.date).filter((t) => t.category === 'skin')
    if (!due.length) continue
    const done = state.log[e.date] ?? []
    ;(due.every((t) => done.includes(t.id)) ? withR : withoutR).push(e.score)
  }
  if (withR.length >= 2 && withoutR.length >= 2)
    items.push({ emoji: '🧴', text: `Routine skincare complète : peau à ${f(avg(withR))}/5, sinon ${f(avg(withoutR))}/5.` })

  // 2. Stress élevé vs calme (même jour)
  const hi = all.filter((e) => (e.stress ?? 0) >= 4).map((e) => e.score)
  const lo = all.filter((e) => e.stress && e.stress <= 2).map((e) => e.score)
  if (hi.length >= 2 && lo.length >= 2)
    items.push({ emoji: '😫', text: `Jours de stress élevé : peau à ${f(avg(hi))}/5, contre ${f(avg(lo))}/5 les jours calmes.` })

  // 3. Effet décalé : lendemain d'un jour très stressant
  const next: number[] = [], other: number[] = []
  for (const e of all) {
    const prev = state.skin[addDays(e.date, -1)]
    if (!prev?.stress) continue
    ;(prev.stress >= 4 ? next : other).push(e.score)
  }
  if (next.length >= 2 && other.length >= 2 && avg(other) - avg(next) >= 0.4)
    items.push({ emoji: '⏳', text: `Le lendemain d’un jour très stressant, ta peau tombe à ${f(avg(next))}/5 (contre ${f(avg(other))}/5). Elle réagit avec un petit décalage.` })

  // 4. Phases du cycle
  if (state.profile.cycleTracking) {
    const by = new Map<Phase, number[]>()
    for (const e of all) if (e.phase) by.set(e.phase, [...(by.get(e.phase) ?? []), e.score])
    const ok = [...by.entries()].filter(([, v]) => v.length >= 2).map(([p, v]) => ({ p, a: avg(v) }))
    if (ok.length >= 2) {
      ok.sort((a, b) => a.a - b.a)
      const worst = ok[0], best = ok[ok.length - 1]
      if (best.a - worst.a >= 0.4)
        items.push({ emoji: PHASES[worst.p].emoji, text: `Ta peau est plus fragile en ${PHASES[worst.p].label.toLowerCase()} (${f(worst.a)}/5) et au mieux en ${PHASES[best.p].label.toLowerCase()} (${f(best.a)}/5).` })
    }
    // 5. Boutons en phase lutéale
    const lut = all.filter((e) => e.phase === 'luteale')
    const rest = all.filter((e) => e.phase && e.phase !== 'luteale')
    if (lut.length >= 3 && rest.length >= 3) {
      const r1 = lut.filter((e) => e.tags.includes('Boutons')).length / lut.length
      const r2 = rest.filter((e) => e.tags.includes('Boutons')).length / rest.length
      if (r1 - r2 >= 0.2)
        items.push({ emoji: '🍂', text: `Des boutons ${Math.round(r1 * 100)} % des jours en phase lutéale, contre ${Math.round(r2 * 100)} % le reste du cycle.` })
    }
  }
  return { items, entries: all.length }
}
