import { addDays, baseId, dayStats, diffDays, slotComplete, today, weekStart } from './game'
import type { State } from './types'

export interface Quest {
  id: string
  emoji: string
  title: string
  target: number
  reward: number
  progress: number
  claimed: boolean
}

interface Def { key: string; emoji: string; title: string; target: number; reward: number; calc: (s: State, days: string[]) => number }

const countCat = (s: State, days: string[], cat: string) =>
  days.reduce((n, d) => n + (s.log[d] ?? []).filter((k) => s.tasks.find((t) => t.id === baseId(k))?.category === cat).length, 0)

const POOL: Def[] = [
  { key: 'evenings', emoji: '🌙', title: 'Routine du soir complète', target: 5, reward: 50, calc: (s, d) => d.filter((x) => slotComplete(s, x, 'evening')).length },
  { key: 'mornings', emoji: '☀️', title: 'Routine du matin complète', target: 5, reward: 50, calc: (s, d) => d.filter((x) => slotComplete(s, x, 'morning')).length },
  { key: 'perfect', emoji: '🌸', title: 'Journées parfaites', target: 3, reward: 60, calc: (s, d) => d.filter((x) => dayStats(s, x).complete).length },
  { key: 'checkins', emoji: '📓', title: 'Check-ins de peau', target: 4, reward: 40, calc: (s, d) => d.filter((x) => s.skin[x]).length },
  { key: 'teeth', emoji: '🪥', title: 'Brossages de dents', target: 12, reward: 40, calc: (s, d) => countCat(s, d, 'teeth') },
  { key: 'shower', emoji: '🚿', title: 'Douches', target: 5, reward: 30, calc: (s, d) => countCat(s, d, 'shower') },
  { key: 'photo', emoji: '📸', title: 'Photo de suivi de la semaine', target: 1, reward: 30, calc: (s, d) => s.photos.filter((p) => d.includes(p.date)).length },
  { key: 'stress', emoji: '🧘', title: 'Suivis de stress', target: 4, reward: 30, calc: (s, d) => d.filter((x) => s.skin[x]?.stress).length },
]

/** 3 quêtes par semaine, qui tournent. */
export function weeklyQuests(state: State): Quest[] {
  const ws = weekStart(today())
  const w = Math.floor(diffDays(ws, '2024-01-01') / 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((d) => d <= today())
  return [0, 1, 2].map((k) => {
    const def = POOL[(w + k * 3) % POOL.length]
    const id = `${ws}:${def.key}`
    return {
      id,
      emoji: def.emoji,
      title: def.title,
      target: def.target,
      reward: def.reward,
      progress: Math.min(def.target, def.calc(state, days)),
      claimed: id in state.claimed,
    }
  })
}
