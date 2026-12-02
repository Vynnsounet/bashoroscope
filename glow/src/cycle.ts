import { diffDays } from './game'
import type { CycleData } from './types'

export type Phase = 'regles' | 'folliculaire' | 'ovulation' | 'luteale'

export const PHASES: Record<Phase, { label: string; emoji: string; tip: string }> = {
  regles: { label: 'Règles', emoji: '🌹', tip: 'Peau souvent plus sensible et sèche. Privilégie les soins doux et hydratants.' },
  folliculaire: { label: 'Phase folliculaire', emoji: '🌱', tip: 'La peau est souvent au mieux : éclat, moins de sébum.' },
  ovulation: { label: 'Ovulation', emoji: '🌼', tip: 'Peau lumineuse pour beaucoup de personnes, un peu plus de sébum possible.' },
  luteale: { label: 'Phase lutéale', emoji: '🍂', tip: 'Plus de sébum et risque de boutons, surtout avant les règles. Nettoie bien le soir.' },
}

export function avgCycleLength(c: CycleData): number {
  const s = [...c.starts].sort()
  const gaps: number[] = []
  for (let i = 1; i < s.length; i++) {
    const g = diffDays(s[i], s[i - 1])
    if (g >= 18 && g <= 45) gaps.push(g)
  }
  const last = gaps.slice(-3)
  return last.length ? Math.round(last.reduce((a, b) => a + b, 0) / last.length) : c.length
}

export function cycleInfo(c: CycleData, date: string): { day: number; phase: Phase } | null {
  const starts = [...c.starts].sort().filter((d) => d <= date)
  if (!starts.length) return null
  const day = diffDays(date, starts[starts.length - 1]) + 1
  const len = avgCycleLength(c)
  if (day > len + 7) return null
  const ov = len - 14
  let phase: Phase
  if (day <= c.period) phase = 'regles'
  else if (day < ov - 1) phase = 'folliculaire'
  else if (day <= ov + 1) phase = 'ovulation'
  else phase = 'luteale'
  return { day, phase }
}
