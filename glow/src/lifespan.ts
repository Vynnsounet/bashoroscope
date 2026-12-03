import { addDays, baseId, diffDays, parse, iso, today } from './game'
import type { Product, State } from './types'

export const PAO_OPTIONS = [3, 6, 9, 12, 18, 24, 36]
/** Durée d'utilisation après ouverture par défaut, selon le type de produit. */
export const defaultPao = (step?: string): number =>
  step === 'serum' || step === 'eyes' ? 6 : step === 'spf' ? 6 : step === 'makeup' || step === 'cleanser' ? 12 : step === 'toothpaste' || step === 'showergel' || step === 'shampoo' || step === 'conditioner' ? 24 : 12

export function addMonths(date: string, n: number): string {
  const d = parse(date)
  const day = d.getDate()
  d.setMonth(d.getMonth() + n)
  if (d.getDate() !== day) d.setDate(0) // 31 jan + 1 mois → fin février
  return iso(d)
}

/** Date limite : la plus proche entre « ouverture + PAO » et la date imprimée. */
export function expiryOf(p: Product): string | undefined {
  const a = p.openedOn ? addMonths(p.openedOn, p.paoMonths ?? defaultPao(p.step)) : undefined
  const b = p.bestBefore
  return a && b ? (a < b ? a : b) : a ?? b
}

export type Life = { state: 'none' | 'ok' | 'soon' | 'expired'; expires?: string; days?: number }

export function lifeOf(p: Product, date = today()): Life {
  if (p.finished) return { state: 'none' }
  const e = expiryOf(p)
  if (!e) return { state: 'none' }
  const days = diffDays(e, date)
  return { state: days < 0 ? 'expired' : days <= 30 ? 'soon' : 'ok', expires: e, days }
}

/** Produits à renouveler bientôt ou périmés. */
export const expiring = (s: State, within = 14) =>
  s.products.map((p) => ({ p, life: lifeOf(p) })).filter((x) => x.life.state === 'expired' || (x.life.days ?? 99) <= within)

/** Nombre de jours où un produit a été utilisé (case cochée) et première date. */
export function usage(state: State, p: Product): { times: number; first?: string } {
  const ids = new Set(state.tasks.filter((t) => t.productId === p.id).map((t) => t.id))
  let times = 0
  let first: string | undefined
  for (const [d, keys] of Object.entries(state.log)) {
    if (keys.some((k) => ids.has(baseId(k)))) {
      times++
      if (!first || d < first) first = d
    }
  }
  return { times, first }
}

export { addDays }
