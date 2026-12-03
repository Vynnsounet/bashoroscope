import { useCallback, useMemo, useRef, useState } from 'react'
import { uid, useGlow } from '../store'
import { Scanner } from '../Scanner'
import { CONCERNS } from '../rewards'
import { CATEGORY_LABEL, SLOT_LABEL, describeFreq, today } from '../game'
import { ChipSelect, FrequencyPicker, type Freq } from '../ui'
import { searchCatalog } from '../catalog'
import { bankLookup, searchBank, useBank } from '../bank'
import { inferCategory, inferStep, stepById, stepsFor } from '../steps'
import { ConflictsCard, ProductBadges, ProductIngredients, ProductLife } from './ProductExtras'
import { addProductToRoutine, genericDuplicates, mergeInto, patchTask, siblingTasks } from '../routine'
import type { Category, Product, Slot, Task } from '../types'

/* ---------- Base de produits en ligne (Open Beauty Facts) ---------- */

const FIELDS = 'code,product_name,brands,image_front_small_url,ingredients_text,categories_tags'
const BARCODE_HOSTS = ['world.openbeautyfacts.org', 'world.openproductsfacts.org', 'world.openfoodfacts.org']

interface Hit extends Partial<Product> { key: string; name: string; source: 'catalog' | 'obf' }

function fromRaw(p: Record<string, unknown>): Partial<Product> & { name: string } {
  const name = String(p.product_name ?? '').trim()
  const tags = Array.isArray(p.categories_tags) ? (p.categories_tags as string[]).join(' ') : ''
  const brand = String(p.brands ?? '').split(',')[0].trim()
  const category = inferCategory(name, brand, tags)
  return {
    name,
    brand,
    image: (p.image_front_small_url as string) || undefined,
    ingredients: (p.ingredients_text as string) || undefined,
    category,
    step: inferStep(category, name, brand, tags),
  }
}

/** Cherche un code-barres dans Open Beauty Facts, puis Open Products Facts, puis Open Food Facts. */
async function lookup(code: string): Promise<Partial<Product> | null> {
  for (const host of BARCODE_HOSTS) {
    try {
      const r = await fetch(`https://${host}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`)
      const j = await r.json()
      if (j.status === 1 && String(j.product?.product_name ?? '').trim()) return fromRaw(j.product)
    } catch { /* source suivante */ }
  }
  return null
}

const PAGE = 20
async function searchOnline(q: string, page: number, signal: AbortSignal): Promise<{ hits: Hit[]; total: number }> {
  const url = 'https://world.openbeautyfacts.org/cgi/search.pl?' + new URLSearchParams({
    search_terms: q, search_simple: '1', action: 'process', json: '1', page_size: String(PAGE), page: String(page),
    sort_by: 'unique_scans_n', fields: FIELDS,
  })
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error('http')
  const j = await r.json()
  const hits = ((j.products ?? []) as Record<string, unknown>[])
    .map((p) => ({ ...fromRaw(p), key: `obf${p.code}`, barcode: String(p.code ?? ''), source: 'obf' as const }))
    .filter((h) => h.name && h.barcode)
  return { hits, total: Number(j.count ?? hits.length) }
}

/* ---------- Catégorie et étape ---------- */

function CategoryStep({ category, step, onChange }: { category: Category; step?: string; onChange: (c: Category, s?: string) => void }) {
  return (
    <>
      <p className="lbl">Catégorie</p>
      <div className="tagrow">
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
          <button key={c} type="button" className={`tag ${category === c ? 'on' : ''}`} onClick={() => c !== category && onChange(c, undefined)}>{c === 'skin' ? 'Visage & corps' : CATEGORY_LABEL[c]}</button>
        ))}
      </div>
      <label>Étape de la routine
        <select value={step ?? ''} onChange={(e) => onChange(category, e.target.value || undefined)}>
          <option value="">Non précisée</option>
          {stepsFor(category).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
    </>
  )
}

const describeTask = (t: Task) => `« ${t.label} » (${t.slots.map((s: Slot) => SLOT_LABEL[s].toLowerCase()).join(' + ')})`

/* ---------- Fiche produit ---------- */

function ProductCard({ p, open, onToggle }: { p: Product; open: boolean; onToggle: () => void }) {
  const { state, update } = useGlow()
  const linked = state.tasks.filter((t) => t.productId === p.id)
  const host = linked[0]
  const [freq, setFreq] = useState<Freq>({ slots: ['morning'], everyDays: 1 })
  const [replace, setReplace] = useState(true)
  const category = p.category ?? 'skin'
  const concernOptions = [...new Set([...CONCERNS, ...state.profile.concerns])]

  // doublons : soins génériques de la même étape + autres soins du même produit
  const dupes = host ? [...genericDuplicates(state, p.step, host.slots, [host.id]), ...siblingTasks(state, p.id, host.id)] : []
  const newDupes = !host ? genericDuplicates(state, p.step, freq.slots) : []

  const setMeta = (c: Category, step?: string) => {
    const st = stepById(step)
    update((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, category: c, step } : x)),
      tasks: s.tasks.map((t) => (t.productId === p.id ? { ...t, category: c, step, emoji: st?.emoji ?? t.emoji } : t)),
    }))
  }
  const setConcerns = (concerns: string[]) => update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, concerns } : x)) }))

  return (
    <section className="card productcard">
      <div className="product">
        {p.image ? <img className="thumb" src={p.image} alt="" /> : <div className="thumb ph">{stepById(p.step)?.emoji ?? '🧴'}</div>}
        <div className="grow">
          <b>{p.name}</b>
          <small>{[p.brand || 'Marque inconnue', stepById(p.step)?.label ?? CATEGORY_LABEL[category]].join(' · ')}</small>
          {linked.length > 0
            ? linked.map((t) => <small key={t.id} className="ok">🗓 {describeFreq(t)}</small>)
            : <small>Pas encore dans ta routine</small>}
          <ProductBadges p={p} />
          {!!p.concerns?.length && <div className="concern-row">{p.concerns.map((c) => <span key={c} className="mini">{c}</span>)}</div>}
        </div>
        <button className="x" aria-label="Supprimer" onClick={() => update((s) => ({ ...s, products: s.products.filter((x) => x.id !== p.id), tasks: s.tasks.filter((t) => t.productId !== p.id) }))}>×</button>
      </div>
      {dupes.length > 0 && (
        <div className="dupe">
          <b>⚠️ Doublon dans ta routine</b>
          <p>Même étape : {dupes.map(describeTask).join(', ')}.</p>
          <button className="primary" onClick={() => update((s) => mergeInto(s, host.id, dupes.map((t) => t.id)))}>Fusionner dans ce produit</button>
          <small>Le produit prend leur place et ton historique est conservé.</small>
        </div>
      )}
      <button className="ghost sm" onClick={onToggle}>{open ? 'Fermer' : linked.length ? '⚙️ Régler' : '➕ Ajouter à ma routine'}</button>
      {open && (
        <div className="editpanel">
          <CategoryStep category={category} step={p.step} onChange={setMeta} />
          <p className="lbl">Problématiques ciblées</p>
          <ChipSelect options={concernOptions} value={p.concerns ?? []} onChange={setConcerns} />
          <ProductLife p={p} />
          <ProductIngredients p={p} />
          {host ? (
            <>
              <FrequencyPicker value={host} onChange={(f) => update((s) => patchTask(s, host.id, f))} />
              <button className="link danger" onClick={() => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.productId !== p.id) }))}>Retirer de ma routine</button>
            </>
          ) : (
            <>
              <FrequencyPicker value={freq} onChange={setFreq} />
              {newDupes.length > 0 && (
                <label className="check-row">
                  <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
                  <span>Remplacer {newDupes.map(describeTask).join(', ')} <small>(même étape, historique conservé)</small></span>
                </label>
              )}
              <button className="primary" onClick={() => update((s) => addProductToRoutine(s, p, freq, replace ? newDupes.map((t) => t.id) : []))}>Ajouter à ma routine</button>
            </>
          )}
        </div>
      )}
    </section>
  )
}

/* ---------- Écran ---------- */

const USE: { label: string; slots: Slot[] | null }[] = [
  { label: 'Pas pour l’instant', slots: null },
  { label: '☀️ Matin', slots: ['morning'] },
  { label: '🌙 Soir', slots: ['evening'] },
  { label: '☀️🌙 Matin et soir', slots: ['morning', 'evening'] },
]

export function Products() {
  const { state, update } = useGlow()
  const [scanning, setScanning] = useState(false)
  const [draft, setDraft] = useState<Partial<Product> | null>(null)
  const [manualStep, setManualStep] = useState(false)
  const [use, setUse] = useState<Slot[] | null>(null)
  const [replace, setReplace] = useState(true)
  const [msg, setMsg] = useState('')
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [online, setOnline] = useState<{ hits: Hit[]; total: number; page: number; term: string } | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchErr, setSearchErr] = useState('')
  const ctl = useRef<AbortController>()

  const bankReady = useBank()
  const local: Hit[] = useMemo(() => {
    const cat: Hit[] = searchCatalog(q).map((c) => ({ key: c.id, name: c.name, brand: c.brand, category: c.category, step: c.step, concerns: c.concerns, source: 'catalog' as const }))
    const seen = new Set(cat.map((h) => `${h.brand} ${h.name}`.toLowerCase()))
    const bk: Hit[] = searchBank(q, 40)
      .filter((b) => !seen.has(`${b.brand} ${b.name}`.toLowerCase()))
      .map((b) => ({ key: b.id, name: b.name, brand: b.brand, barcode: b.barcode, category: b.category, step: b.step, source: 'catalog' as const }))
    return [...cat, ...bk]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, bankReady])

  const runSearch = async (more = false) => {
    const term = more && online ? online.term : q.trim()
    if (term.length < 2) return
    ctl.current?.abort()
    const c = new AbortController()
    ctl.current = c
    const timer = setTimeout(() => c.abort(), 12000)
    const page = more && online ? online.page + 1 : 1
    setSearching(true)
    setSearchErr('')
    if (!more) setOnline(null)
    try {
      const res = await searchOnline(term, page, c.signal)
      if (ctl.current !== c) return
      setOnline((prev) => {
        const old = more && prev ? prev.hits : []
        const seen = new Set(old.map((h) => h.key))
        return { hits: [...old, ...res.hits.filter((h) => !seen.has(h.key))], total: res.total, page, term }
      })
    } catch {
      if (ctl.current === c) setSearchErr('Impossible de joindre la base en ligne. Vérifie ta connexion et réessaie.')
    } finally {
      clearTimeout(timer)
      if (ctl.current === c) setSearching(false)
    }
  }

  const openDraft = (d: Partial<Product>) => {
    setDraft(d)
    setManualStep(false)
    setUse(null)
    setReplace(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pick = (h: Hit) =>
    openDraft({ name: h.name, brand: h.brand, barcode: h.barcode, image: h.image, ingredients: h.ingredients, category: h.category ?? 'skin', step: h.step, concerns: h.concerns ?? [] })

  const handleCode = useCallback(async (code: string) => {
    setScanning(false)
    setBusy(true)
    setMsg('')
    const off = await bankLookup(code)
    const found = off ? { name: off.name, brand: off.brand, category: off.category, step: off.step } : await lookup(code)
    setBusy(false)
    if (found) openDraft({ ...found, barcode: code, concerns: [] })
    else {
      setMsg(`Code ${code} introuvable : ajoute-le à la main 🌷 (tu peux aussi le référencer sur openbeautyfacts.org pour aider tout le monde)`)
      openDraft({ barcode: code, name: '', brand: '', category: 'skin' })
    }
  }, [])

  const changeName = (name: string) => {
    if (!draft) return
    if (manualStep) return setDraft({ ...draft, name })
    const category = inferCategory(name)
    setDraft({ ...draft, name, category, step: inferStep(category, name) })
  }

  const draftCategory = draft?.category ?? 'skin'
  const draftDupes = draft && use ? genericDuplicates(state, draft.step, use) : []

  const saveDraft = () => {
    if (!draft?.name?.trim()) return
    const p: Product = {
      id: uid(), name: draft.name.trim(), brand: draft.brand?.trim() ?? '', barcode: draft.barcode, image: draft.image,
      ingredients: draft.ingredients, concerns: draft.concerns ?? [], category: draftCategory, step: draft.step, addedOn: today(),
    }
    update((s) => {
      const next = { ...s, products: [p, ...s.products], scans: draft.barcode ? s.scans + 1 : s.scans }
      return use ? addProductToRoutine(next, p, { slots: use, everyDays: 1 }, replace ? draftDupes.map((t) => t.id) : []) : next
    })
    setDraft(null)
    setMsg('')
    setOpenId(use ? null : p.id) // sans routine choisie, on ouvre directement le réglage
  }

  const haveHit = (h: Hit) => state.products.some((p) => (h.barcode && p.barcode === h.barcode) || (p.name === h.name && p.brand === (h.brand ?? '')))

  const row = (h: Hit) => (
    <li key={h.key}>
      {h.image ? <img className="thumb sm" src={h.image} alt="" loading="lazy" /> : <div className="thumb sm ph">{stepById(h.step)?.emoji ?? '🧴'}</div>}
      <span className="grow"><b>{h.name}</b><small>{[h.brand || 'Marque inconnue', stepById(h.step)?.label].filter(Boolean).join(' · ')}</small></span>
      {haveHit(h) ? <span className="ok">✓</span> : <button className="ghost sm" onClick={() => pick(h)}>Ajouter</button>}
    </li>
  )

  const showResults = local.length > 0 || searching || searchErr || online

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
          <input type="search" placeholder="🔎 Nom ou marque" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="ghost" type="submit" disabled={q.trim().length < 2 || searching}>{searching ? '…' : 'Chercher'}</button>
        </form>
        <button className="link" onClick={() => openDraft({ name: '', brand: '', category: 'skin' })}>+ Ajouter à la main</button>
        {busy && <p className="muted">Recherche du produit… 🔎</p>}
        {msg && <p className="muted">{msg}</p>}
      </section>

      {draft && (
        <section className="card">
          <h2>Nouveau produit</h2>
          {draft.image && <img className="thumb" src={draft.image} alt="" />}
          <input placeholder="Nom du produit" value={draft.name ?? ''} onChange={(e) => changeName(e.target.value)} />
          <input placeholder="Marque" value={draft.brand ?? ''} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} />
          <CategoryStep category={draftCategory} step={draft.step} onChange={(c, st) => { setManualStep(true); setDraft({ ...draft, category: c, step: st }) }} />
          <p className="lbl">Problématiques ciblées <small>(optionnel)</small></p>
          <ChipSelect options={[...new Set([...CONCERNS, ...state.profile.concerns])]} value={draft.concerns ?? []} onChange={(c) => setDraft({ ...draft, concerns: c })} />
          <p className="lbl">Je l’utilise</p>
          <div className="tagrow">
            {USE.map((u) => <button key={u.label} type="button" className={`tag ${(u.slots ?? []).join() === (use ?? []).join() ? 'on' : ''}`} onClick={() => setUse(u.slots)}>{u.label}</button>)}
          </div>
          {use && draftDupes.length > 0 && (
            <label className="check-row">
              <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
              <span>Remplacer {draftDupes.map(describeTask).join(', ')} <small>(même étape, historique conservé)</small></span>
            </label>
          )}
          <div className="row">
            <button className="primary" disabled={!draft.name?.trim()} onClick={saveDraft}>Ajouter{draft.barcode ? ' (+15 XP)' : ''}</button>
            <button className="ghost" onClick={() => setDraft(null)}>Annuler</button>
          </div>
        </section>
      )}

      {showResults && (
        <section className="card">
          <h2>Résultats</h2>
          {local.length > 0 && (
            <>
              <h3>Produits courants</h3>
              <ul className="journal">{local.map(row)}</ul>
            </>
          )}
          {(searching || searchErr || online) && <h3>Base en ligne (Open Beauty Facts)</h3>}
          {searching && !online && <p className="muted">Recherche en cours… 🔎</p>}
          {searchErr && <p className="muted">{searchErr}</p>}
          {online && online.hits.length === 0 && <p className="muted">Aucun résultat en ligne pour « {online.term} ». Essaie un autre mot, ou ajoute le produit à la main 🌷</p>}
          {online && online.hits.length > 0 && (
            <>
              <ul className="journal">{online.hits.map(row)}</ul>
              {online.hits.length < online.total && (
                <button className="ghost" disabled={searching} onClick={() => runSearch(true)}>{searching ? '…' : `Voir plus (${online.total - online.hits.length} autres)`}</button>
              )}
            </>
          )}
          {local.length > 0 && !online && !searching && <p className="muted small">Appuie sur « Chercher » pour interroger aussi la base en ligne (Open Beauty Facts).</p>}
          <p className="muted small">Base collaborative : certains produits peuvent manquer ou être mal classés. Données © contributeurs d'<a href="https://openbeautyfacts.org" target="_blank" rel="noreferrer">Open Beauty Facts</a> (licence ODbL).</p>
        </section>
      )}

      {state.products.length === 0 && !draft && <p className="center muted">Aucun produit pour l’instant. Cherche-en un ou scanne ton premier ✨</p>}
      <ConflictsCard />
      {state.products.map((p) => <ProductCard key={p.id} p={p} open={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)} />)}

      {scanning && <Scanner onCode={handleCode} onClose={() => setScanning(false)} />}
    </>
  )
}
