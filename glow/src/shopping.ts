import { lifeOf } from './lifespan'
import type { Product, State } from './types'

/** Produits marqués « à racheter », plus ceux qui vont bientôt être périmés. */
export function buyList(s: State): { marked: Product[]; suggested: Product[] } {
  const marked = s.products.filter((p) => p.toBuy)
  const suggested = s.products.filter((p) => !p.toBuy && !p.finished && ['soon', 'expired'].includes(lifeOf(p).state))
  return { marked, suggested }
}

/** Budget mensuel estimé : prix ÷ durée d'utilisation (3 mois par défaut), pour les produits en cours d'utilisation. */
export function monthlyCost(s: State): { total: number; counted: number; missing: number } {
  const used = s.products.filter((p) => !p.finished && s.tasks.some((t) => t.productId === p.id))
  const priced = used.filter((p) => p.price && p.price > 0)
  return { total: priced.reduce((a, p) => a + (p.price as number) / (p.lastsMonths || 3), 0), counted: priced.length, missing: used.length - priced.length }
}

export const euro = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: n < 10 ? 2 : 0 })

export const listText = (ps: Product[]) =>
  '🛒 À racheter (Glow)\n' + ps.map((p) => `• ${p.name}${p.brand ? ` — ${p.brand}` : ''}${p.price ? ` (~${euro(p.price)})` : ''}`).join('\n')

/** Racheté : on repart à zéro (nouveau flacon, pas encore ouvert). */
export const markBought = (s: State, id: string): State => ({
  ...s,
  products: s.products.map((p) => (p.id === id ? { ...p, toBuy: false, finished: false, openedOn: undefined, bestBefore: undefined, addedOn: p.addedOn } : p)),
})
