import { useCallback, useRef, useState } from 'react'
import { uid, useGlow } from '../store'
import { Scanner } from '../Scanner'
import type { Product, Slot, Task } from '../types'

async function lookup(code: string): Promise<Partial<Product> | null> {
  try {
    const r = await fetch(`https://world.openbeautyfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,image_front_small_url,ingredients_text`)
    const j = await r.json()
    if (j.status !== 1) return null
    const p = j.product
    return { name: p.product_name || '', brand: p.brands || '', image: p.image_front_small_url, ingredients: p.ingredients_text }
  } catch {
    return null
  }
}

interface Hit { code: string; name: string; brand: string; image?: string; ingredients?: string }

async function search(q: string, signal: AbortSignal): Promise<Hit[]> {
  const url = 'https://world.openbeautyfacts.org/cgi/search.pl?' + new URLSearchParams({
    search_terms: q, search_simple: '1', action: 'process', json: '1', page_size: '20',
    fields: 'code,product_name,brands,image_front_small_url,ingredients_text',
  })
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('http')
  const j = await r.json()
  const seen = new Set<string>()
  return ((j.products ?? []) as Record<string, string>[])
    .filter((p) => p.product_name?.trim() && p.code && !seen.has(p.code) && seen.add(p.code))
    .map((p) => ({ code: p.code, name: p.product_name.trim(), brand: (p.brands ?? '').split(',')[0].trim(), image: p.image_front_small_url, ingredients: p.ingredients_text }))
}

export function Products() {
  const { state, update } = useGlow()
  const [scanning, setScanning] = useState(false)
  const [draft, setDraft] = useState<Partial<Product> | null>(null)
  const [msg, setMsg] = useState('')
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchErr, setSearchErr] = useState('')
  const ctl = useRef<AbortController>()

  const runSearch = async () => {
    const term = q.trim()
    if (term.length < 2) return
    ctl.current?.abort()
    const c = new AbortController()
    ctl.current = c
    const timer = setTimeout(() => c.abort(), 12000)
    setSearching(true)
    setSearchErr('')
    setHits(null)
    try {
      const res = await search(term, c.signal)
      if (ctl.current === c) setHits(res)
    } catch {
      if (ctl.current === c) setSearchErr('Impossible de joindre la base de produits. Vérifie ta connexion et réessaie.')
    } finally {
      clearTimeout(timer)
      if (ctl.current === c) setSearching(false)
    }
  }

  const pick = (h: Hit) => {
    setDraft({ name: h.name, brand: h.brand, barcode: h.code, image: h.image, ingredients: h.ingredients })
    setMsg('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCode = useCallback(async (code: string) => {
    setScanning(false)
    setBusy(true)
    setMsg('')
    const found = await lookup(code)
    setBusy(false)
    if (found) setDraft({ ...found, barcode: code })
    else {
      setMsg(`Code ${code} introuvable dans Open Beauty Facts : ajoute-le à la main 🌷`)
      setDraft({ barcode: code, name: '', brand: '' })
    }
  }, [])

  const saveDraft = () => {
    if (!draft?.name?.trim()) return
    const p: Product = { id: uid(), name: draft.name.trim(), brand: draft.brand?.trim() ?? '', barcode: draft.barcode, image: draft.image, ingredients: draft.ingredients }
    update((s) => ({ ...s, products: [p, ...s.products], scans: draft.barcode ? s.scans + 1 : s.scans }))
    setDraft(null)
    setMsg('')
  }

  const addToRoutine = (p: Product, slot: Slot) =>
    update((s) => {
      const t: Task = { id: uid(), label: p.name, emoji: '🧴', category: 'skin', slot, everyDays: 1, productId: p.id }
      return { ...s, tasks: [...s.tasks, t] }
    })

  return (
    <>
      <h1 className="title">Mes produits 🧴</h1>
      <section className="card">
        <button className="primary big-btn" onClick={() => { setScanning(true); setMsg('') }}>📷 Scanner un code-barres</button>
        <div className="row">
          <input inputMode="numeric" placeholder="ou saisir le code-barres" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} />
          <button className="ghost" disabled={manual.length < 8} onClick={() => { handleCode(manual); setManual('') }}>OK</button>
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); runSearch() }}>
          <input type="search" placeholder="🔎 Chercher par nom ou marque" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="ghost" type="submit" disabled={q.trim().length < 2 || searching}>{searching ? '…' : 'Chercher'}</button>
        </form>
        <button className="link" onClick={() => setDraft({ name: '', brand: '' })}>+ Ajouter à la main</button>
        {busy && <p className="muted">Recherche du produit… 🔎</p>}
        {msg && <p className="muted">{msg}</p>}
      </section>

      {draft && (
        <section className="card">
          <h2>Nouveau produit</h2>
          {draft.image && <img className="thumb" src={draft.image} alt="" />}
          <input placeholder="Nom du produit" value={draft.name ?? ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input placeholder="Marque" value={draft.brand ?? ''} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} />
          <div className="row">
            <button className="primary" disabled={!draft.name?.trim()} onClick={saveDraft}>Ajouter{draft.barcode ? ' (+15 XP)' : ''}</button>
            <button className="ghost" onClick={() => setDraft(null)}>Annuler</button>
          </div>
        </section>
      )}

      {(searching || searchErr || hits) && (
        <section className="card">
          <h2>Résultats</h2>
          {searching && <p className="muted">Recherche en cours… 🔎</p>}
          {searchErr && <p className="muted">{searchErr}</p>}
          {hits && hits.length === 0 && <p className="muted">Aucun résultat pour « {q.trim()} ». Essaie un autre mot, ou ajoute le produit à la main 🌷</p>}
          {hits && hits.length > 0 && (
            <ul className="journal">
              {hits.map((h) => {
                const have = state.products.some((p) => p.barcode === h.code)
                return (
                  <li key={h.code}>
                    {h.image ? <img className="thumb sm" src={h.image} alt="" loading="lazy" /> : <div className="thumb sm ph">🧴</div>}
                    <span className="grow"><b>{h.name}</b><small>{h.brand || 'Marque inconnue'}</small></span>
                    {have ? <span className="ok">✓</span> : <button className="ghost sm" onClick={() => pick(h)}>Ajouter</button>}
                  </li>
                )
              })}
            </ul>
          )}
          {hits && <p className="muted small">Base collaborative Open Beauty Facts : certains produits peuvent manquer.</p>}
        </section>
      )}

      {state.products.length === 0 && !draft && <p className="center muted">Aucun produit pour l’instant. Scanne ton premier ✨</p>}
      {state.products.map((p) => {
        const linked = state.tasks.filter((t) => t.productId === p.id)
        return (
          <section key={p.id} className="card product">
            {p.image ? <img className="thumb" src={p.image} alt="" /> : <div className="thumb ph">🧴</div>}
            <div className="grow">
              <b>{p.name}</b>
              <small>{p.brand || 'Marque inconnue'}</small>
              {linked.length > 0
                ? <small className="ok">Dans ta routine ({linked.map((t) => (t.slot === 'morning' ? 'matin' : 'soir')).join(', ')})</small>
                : (
                  <div className="row tight">
                    <button className="ghost sm" onClick={() => addToRoutine(p, 'morning')}>+ matin</button>
                    <button className="ghost sm" onClick={() => addToRoutine(p, 'evening')}>+ soir</button>
                  </div>
                )}
            </div>
            <button className="x" aria-label="Supprimer" onClick={() => update((s) => ({ ...s, products: s.products.filter((x) => x.id !== p.id), tasks: s.tasks.filter((t) => t.productId !== p.id) }))}>×</button>
          </section>
        )
      })}

      {scanning && <Scanner onCode={handleCode} onClose={() => setScanning(false)} />}
    </>
  )
}
