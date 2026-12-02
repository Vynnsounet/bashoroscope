import { useEffect, useState } from 'react'
import type { Category } from './types'

/**
 * Banque de produits hors ligne (~50 000 références) issue d'Open Beauty Facts (licence ODbL).
 * Générée par scripts/build-products.mjs ; chargée à la demande, une seule fois.
 */
export interface BankItem { id: string; barcode: string; name: string; brand: string; category: Category; step?: string }

const CATS: Category[] = ['skin', 'teeth', 'shower', 'hair']
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`]/g, ' ')

interface Bank { items: BankItem[]; hay: string[]; byCode: Map<string, BankItem> }
let bank: Bank | null = null
let loading: Promise<Bank | null> | null = null

export function loadBank(): Promise<Bank | null> {
  if (bank) return Promise.resolve(bank)
  loading ??= fetch(`${import.meta.env.BASE_URL}products.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http'))))
    .then((rows: [string, string, string, number, string][]) => {
      const items = rows.map(([barcode, name, brand, c, step]): BankItem => ({
        id: `bk${barcode}`, barcode, name, brand, category: CATS[c] ?? 'skin', step: step || undefined,
      }))
      bank = { items, hay: items.map((it) => norm(`${it.brand} ${it.name}`)), byCode: new Map(items.map((it) => [it.barcode, it])) }
      return bank
    })
    .catch(() => { loading = null; return null })
  return loading
}

/** Charge la banque dès qu'un composant en a besoin. */
export function useBank(): boolean {
  const [ready, setReady] = useState(!!bank)
  useEffect(() => { if (!bank) loadBank().then((b) => setReady(!!b)) }, [])
  return ready
}

export function searchBank(q: string, limit = 40): BankItem[] {
  if (!bank) return []
  const tokens = norm(q).split(/[\s\-,+]+/).filter(Boolean)
  if (!tokens.length || norm(q).trim().length < 2) return []
  const seen = new Set<string>()
  const out: BankItem[] = []
  for (let i = 0; i < bank.items.length && out.length < limit; i++) {
    const h = bank.hay[i]
    if (!tokens.every((t) => h.includes(t))) continue
    const it = bank.items[i]
    const key = h.replace(/\s+/g, ' ')
    if (seen.has(key)) continue
    seen.add(key)
    out.push(it) // déjà trié par popularité
  }
  return out
}

export async function bankLookup(code: string): Promise<BankItem | null> {
  const b = await loadBank()
  return b?.byCode.get(code) ?? null
}
