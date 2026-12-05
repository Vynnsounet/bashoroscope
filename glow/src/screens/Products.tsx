import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { uid, useGlow } from '../store'
import { Scanner } from '../Scanner'
import { CONCERNS } from '../rewards'
import { CATEGORY_LABEL, SLOT_LABEL, describeFreq, today } from '../game'
import { ChipSelect, FrequencyPicker, type Freq } from '../ui'
import { searchCatalog } from '../catalog'
import { bankLookup, searchBank, useBank } from '../bank'
import { inferCategory, inferStep, stepById, stepsFor } from '../steps'
import { ConflictsCard, ProductBadges, ProductIngredients, ProductLife } from './ProductExtras'
import { lifeOf } from '../lifespan'
import { resizeImage } from '../idb'
import { buyList, euro, listText, markBought, monthlyCost } from '../shopping'
import { RotationCard } from './RotationCard'
import { StepIcon } from '../ui'
import { toast } from '../reminders'
import { addProductToRoutine, genericDuplicates, mergeInto, moveProduct, patchTask } from '../routine'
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

/* ---------- Catégories ---------- */

type Tab = 'all' | Category
const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'all', label: 'Tout', emoji: '✨' },
  { id: 'skin', label: 'Skincare', emoji: '🧴' },
  { id: 'shower', label: 'Douche', emoji: '🚿' },
  { id: 'hair', label: 'Cheveux', emoji: '💆' },
  { id: 'teeth', label: 'Hygiène', emoji: '🪥' },
]
const CAT_NAME: Record<Category, string> = { skin: 'Skincare', shower: 'Douche', hair: 'Cheveux', teeth: 'Hygiène' }

/* ---------- Fiche produit (feuille plein écran) ---------- */

function ProductDetail({ p, onClose }: { p: Product; onClose: () => void }) {
  const { state, update } = useGlow()
  const linked = state.tasks.filter((t) => t.productId === p.id)
  const [freq, setFreq] = useState<Freq>({ slots: ['morning'], everyDays: 1 })
  const [adding, setAdding] = useState(false)
  const [replace, setReplace] = useState(true)
  const category = p.category ?? 'skin'
  const [use, setUse] = useState<{ category: Category; step?: string }>({ category, step: p.step })
  const concernOptions = [...new Set([...CONCERNS, ...state.profile.concerns])]
  const patchP = (patch: Partial<Product>) => update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) }))

  const newDupes = genericDuplicates(state, use.step, freq.slots)
  const showForm = adding || linked.length === 0

  const startAdding = () => {
    const other = (Object.keys(CATEGORY_LABEL) as Category[]).find((c) => c !== category && !linked.some((t) => t.category === c))
    setUse(other ? { category: other, step: undefined } : { category, step: undefined })
    setFreq({ slots: ['morning'], everyDays: 1 })
    setAdding(true)
  }
  const setMeta = (c: Category, step?: string) => {
    const st = stepById(step)
    update((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, category: c, step } : x)),
      // seuls les soins qui suivaient l'usage principal sont mis à jour
      tasks: s.tasks.map((t) => (t.productId === p.id && t.category === category && t.step === p.step ? { ...t, category: c, step, emoji: st?.emoji ?? t.emoji } : t)),
    }))
  }
  const setTaskUse = (id: string, c: Category, step?: string) => {
    const st = stepById(step)
    update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, category: c, step, emoji: st?.emoji ?? t.emoji } : t)) }))
  }
  const rename = (patch: { name?: string; brand?: string }) =>
    update((s) => ({
      ...s,
      products: s.products.map((x) => (x.id === p.id ? { ...x, ...patch } : x)),
      tasks: patch.name !== undefined ? s.tasks.map((t) => (t.productId === p.id ? { ...t, label: t.label.startsWith(p.name) ? patch.name! + t.label.slice(p.name.length) : t.label } : t)) : s.tasks,
    }))
  const remove = () => {
    if (!confirm('Supprimer ce produit (et ses soins dans ta routine) ?')) return
    update((s) => ({ ...s, products: s.products.filter((x) => x.id !== p.id), tasks: s.tasks.filter((t) => t.productId !== p.id) }))
    onClose()
  }

  return (
    <div className="viewer pdetail" role="dialog" aria-label={p.name}>
      <div className="viewer-bar">
        <b>{CAT_NAME[category]}</b>
        <button className="vbtn close" onClick={onClose} aria-label="Fermer">×</button>
      </div>
      <div className="pd-body">
        <div className={`pd-hero cat-${category}`}>
          <label className="photo-pick" aria-label="Changer la photo du produit">
            {p.image ? <img className="pimg lg" src={p.image} alt="" /> : <div className="pimg lg ph">{stepById(p.step)?.emoji ?? '🧴'}</div>}
            <span className="cam">📷</span>
            <input type="file" accept="image/*" capture="environment" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) patchP({ image: await resizeImage(f, 400) }); e.target.value = '' }} />
          </label>
          <div className="grow">
            <input className="pd-name" value={p.name} onChange={(e) => rename({ name: e.target.value })} aria-label="Nom du produit" />
            <input className="pd-brand" value={p.brand} placeholder="Marque" onChange={(e) => rename({ brand: e.target.value })} aria-label="Marque" />
            <div className="chiprow">
              {stepById(p.step) && <span className="chip2">{stepById(p.step)!.emoji} {stepById(p.step)!.label}</span>}
              <ProductBadges p={p} />
            </div>
          </div>
        </div>

        <section className="card">
          <h2>🗓 Utilisations dans ma routine</h2>
          {linked.length === 0 && <p className="muted small">Ce produit n’est pas encore dans ta routine.</p>}
          {linked.map((t) => {
            const dupes = genericDuplicates(state, t.step, t.slots, [t.id])
            return (
              <div key={t.id} className="usage">
                <div className="usage-head">
                  <b><StepIcon emoji={t.emoji} category={t.category} size="sm" /> {stepById(t.step)?.label ?? CATEGORY_LABEL[t.category]}</b>
                  <span className="chip2">{t.category === 'skin' ? 'Visage & corps' : CATEGORY_LABEL[t.category]}</span>
                </div>
                <CategoryStep category={t.category} step={t.step} onChange={(c, st) => setTaskUse(t.id, c, st)} />
                <FrequencyPicker value={t} onChange={(f) => update((s) => patchTask(s, t.id, f))} />
                {dupes.length > 0 && (
                  <div className="dupe">
                    <b>⚠️ Doublon dans ta routine</b>
                    <p>Même étape : {dupes.map(describeTask).join(', ')}.</p>
                    <button className="primary" onClick={() => update((s) => mergeInto(s, t.id, dupes.map((d) => d.id)))}>Fusionner dans cette utilisation</button>
                  </div>
                )}
                <button className="link danger" onClick={() => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }))}>Retirer cette utilisation</button>
              </div>
            )
          })}

          {showForm ? (
            <div className="usage new">
              <b>{linked.length ? '＋ Nouvelle utilisation' : 'Ajouter à ma routine'}</b>
              {linked.length > 0 && <p className="muted small">Ex. un sérum à la fois pour le visage et pour les cheveux.</p>}
              <CategoryStep category={use.category} step={use.step} onChange={(c, st) => setUse({ category: c, step: st })} />
              <FrequencyPicker value={freq} onChange={setFreq} />
              {newDupes.length > 0 && (
                <label className="check-row">
                  <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
                  <span>Remplacer {newDupes.map(describeTask).join(', ')} <small>(même étape, historique conservé)</small></span>
                </label>
              )}
              <div className="row">
                <button className="primary" onClick={() => { update((s) => addProductToRoutine(s, p, freq, replace ? newDupes.map((t) => t.id) : [], use)); setAdding(false) }}>Ajouter</button>
                {linked.length > 0 && <button className="ghost" onClick={() => setAdding(false)}>Annuler</button>}
              </div>
            </div>
          ) : (
            <button className="ghost" onClick={startAdding}>＋ Ajouter une utilisation</button>
          )}
        </section>

        <section className="card">
          <h2>🏷️ Classement du produit</h2>
          <CategoryStep category={category} step={p.step} onChange={setMeta} />
          <p className="lbl">Problématiques ciblées</p>
          <ChipSelect options={concernOptions} value={p.concerns ?? []} onChange={(concerns) => patchP({ concerns })} />
        </section>

        <section className="card">
          <h2>🛒 Achat</h2>
          <div className="row">
            <label className="grow">Prix payé (€)<input type="number" inputMode="decimal" min="0" step="0.01" value={p.price ?? ''} onChange={(e) => patchP({ price: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })} placeholder="0,00" /></label>
            <label className="grow">Dure environ
              <select value={p.lastsMonths ?? 3} onChange={(e) => patchP({ lastsMonths: Number(e.target.value) })}>
                {[1, 2, 3, 4, 6, 9, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}
              </select>
            </label>
          </div>
          <label className="check-row"><input type="checkbox" checked={!!p.toBuy} onChange={(e) => patchP({ toBuy: e.target.checked })} /><span>À racheter (l’ajoute à ma liste de courses)</span></label>
        </section>

        <section className="card"><ProductLife p={p} /></section>
        <section className="card"><ProductIngredients p={p} /></section>

        <button className="link danger" onClick={remove}>🗑 Supprimer ce produit</button>
      </div>
    </div>
  )
}

/* ---------- Ajout d'un produit (scan, recherche, saisie) ---------- */

const USE: { label: string; slots: Slot[] | null }[] = [
  { label: 'Pas pour l’instant', slots: null },
  { label: '☀️ Matin', slots: ['morning'] },
  { label: '🌙 Soir', slots: ['evening'] },
  { label: '☀️🌙 Matin et soir', slots: ['morning', 'evening'] },
]

function AddSheet({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string | null) => void }) {
  const { state, update } = useGlow()
  const [scanning, setScanning] = useState(false)
  const [draft, setDraft] = useState<Partial<Product> | null>(null)
  const [manualStep, setManualStep] = useState(false)
  const [use, setUse] = useState<Slot[] | null>(null)
  const [replace, setReplace] = useState(true)
  const [msg, setMsg] = useState('')
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [online, setOnline] = useState<{ hits: Hit[]; total: number; page: number; term: string } | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchErr, setSearchErr] = useState('')
  const ctl = useRef<AbortController>()
  const top = useRef<HTMLDivElement>(null)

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
    top.current?.scrollIntoView({ behavior: 'smooth' })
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
      const next = { ...s, products: [...s.products, p], scans: draft.barcode ? s.scans + 1 : s.scans }
      return use ? addProductToRoutine(next, p, { slots: use, everyDays: 1 }, replace ? draftDupes.map((t) => t.id) : []) : next
    })
    onAdded(use ? null : p.id) // sans routine choisie, on ouvre directement la fiche
  }

  const haveHit = (h: Hit) => state.products.some((p) => (h.barcode && p.barcode === h.barcode) || (p.name === h.name && p.brand === (h.brand ?? '')))

  const row = (h: Hit) => (
    <li key={h.key}>
      {h.image ? <img className="pimg sm" src={h.image} alt="" loading="lazy" /> : <div className={`pimg sm ph cat-${h.category ?? 'skin'}`}>{stepById(h.step)?.emoji ?? '🧴'}</div>}
      <span className="grow"><b>{h.name}</b><small>{[h.brand || 'Marque inconnue', stepById(h.step)?.label].filter(Boolean).join(' · ')}</small></span>
      {haveHit(h) ? <span className="ok">✓</span> : <button className="ghost sm" onClick={() => pick(h)}>Ajouter</button>}
    </li>
  )

  const showResults = local.length > 0 || searching || searchErr || online

  return (
    <div className="viewer addsheet" role="dialog" aria-label="Ajouter un produit">
      <div className="viewer-bar">
        <b>＋ Nouveau produit</b>
        <button className="vbtn close" onClick={onClose} aria-label="Fermer">×</button>
      </div>
      <div className="pd-body">
        <div ref={top} />
        {!draft && (
          <section className="card addhow">
            <button className="primary big-btn" onClick={() => { setScanning(true); setMsg('') }}>📷 Scanner le code-barres</button>
            <div className="or"><span>ou</span></div>
            <form className="row" onSubmit={(e) => { e.preventDefault(); runSearch() }}>
              <input type="search" placeholder="🔎 Chercher par nom ou marque" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              <button className="ghost" type="submit" disabled={q.trim().length < 2 || searching}>{searching ? '…' : 'Base en ligne'}</button>
            </form>
            <div className="row">
              <input inputMode="numeric" placeholder="Saisir un code-barres" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} />
              <button className="ghost" disabled={manual.length < 8} onClick={() => { handleCode(manual); setManual('') }}>OK</button>
            </div>
            <button className="link" onClick={() => openDraft({ name: '', brand: '', category: 'skin' })}>✏️ Je ne trouve pas : le créer à la main</button>
            {busy && <p className="muted">Recherche du produit… 🔎</p>}
            {msg && <p className="muted">{msg}</p>}
          </section>
        )}

        {draft && (
          <section className="card">
            <h2>Nouveau produit</h2>
            {msg && <p className="muted small">{msg}</p>}
            {draft.image && <img className="pimg lg" src={draft.image} alt="" />}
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
              <button className="ghost" onClick={() => setDraft(null)}>Retour</button>
            </div>
          </section>
        )}

        {!draft && showResults && (
          <section className="card">
            <h2>Résultats</h2>
            {local.length > 0 && (<><h3>Produits courants</h3><ul className="journal">{local.map(row)}</ul></>)}
            {(searching || searchErr || online) && <h3>Base en ligne (Open Beauty Facts)</h3>}
            {searching && !online && <p className="muted">Recherche en cours… 🔎</p>}
            {searchErr && <p className="muted">{searchErr}</p>}
            {online && online.hits.length === 0 && <p className="muted">Aucun résultat en ligne pour « {online.term} ». Essaie un autre mot, ou ajoute le produit à la main 🌷</p>}
            {online && online.hits.length > 0 && (
              <>
                <ul className="journal">{online.hits.map(row)}</ul>
                {online.hits.length < online.total && <button className="ghost" disabled={searching} onClick={() => runSearch(true)}>{searching ? '…' : `Voir plus (${online.total - online.hits.length} autres)`}</button>}
              </>
            )}
            {local.length > 0 && !online && !searching && <p className="muted small">Appuie sur « Base en ligne » pour interroger aussi Open Beauty Facts.</p>}
          </section>
        )}
        <p className="muted small">Base collaborative : certains produits peuvent manquer ou être mal classés. Données © contributeurs d'<a href="https://openbeautyfacts.org" target="_blank" rel="noreferrer">Open Beauty Facts</a> (licence ODbL).</p>
      </div>
      {scanning && <Scanner onCode={handleCode} onClose={() => setScanning(false)} />}
    </div>
  )
}

/* ---------- Écran ---------- */

function ProductRow({ p, onOpen, reorder, first, last, onMove }: { p: Product; onOpen: () => void; reorder: boolean; first: boolean; last: boolean; onMove: (d: -1 | 1) => void }) {
  const { state } = useGlow()
  const cat = p.category ?? 'skin'
  const linked = state.tasks.filter((t) => t.productId === p.id)
  const life = lifeOf(p)
  const alert = life.state === 'expired' ? '⛔' : life.state === 'soon' ? '⏳' : ''
  return (
    <li className={`prow cat-${cat} ${p.finished ? 'done' : ''}`}>
      <button className="prow-main" onClick={onOpen} aria-label={`Ouvrir ${p.name}`}>
        {p.image ? <img className="pimg" src={p.image} alt="" loading="lazy" /> : <div className="pimg ph">{stepById(p.step)?.emoji ?? '🧴'}</div>}
        <span className="grow">
          <b>{alert} {p.name}{p.toBuy ? ' 🛒' : ''}</b>
          <small>{p.brand || 'Marque inconnue'}</small>
          <span className="chiprow">
            {stepById(p.step) && <span className="chip2">{stepById(p.step)!.label}</span>}
            {linked.length > 0 ? linked.map((t) => <span key={t.id} className="chip2 on">{linked.length > 1 ? `${t.emoji} ` : '🗓 '}{describeFreq(t)}</span>) : <span className="chip2 off">Hors routine</span>}
          </span>
        </span>
        {!reorder && <span className="chev">›</span>}
      </button>
      {reorder && (
        <span className="mover">
          <button disabled={first} onClick={() => onMove(-1)} aria-label="Monter">▲</button>
          <button disabled={last} onClick={() => onMove(1)} aria-label="Descendre">▼</button>
        </span>
      )}
    </li>
  )
}

export function Products() {
  const { state, update } = useGlow()
  const [tab, setTab] = useState<Tab>('all')
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [reorder, setReorder] = useState(false)
  const [q, setQ] = useState('')
  const [flt, setFlt] = useState<'all' | 'out' | 'soon' | 'buy'>('all')
  const [shop, setShop] = useState(false)

  const inTab = (p: Product, t: Tab) => t === 'all' || (p.category ?? 'skin') === t || state.tasks.some((k) => k.productId === p.id && k.category === t)
  const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const hit = (p: Product) =>
    (!q.trim() || norm(`${p.name} ${p.brand}`).includes(norm(q.trim()))) &&
    (flt === 'all' || (flt === 'out' && !p.finished && !state.tasks.some((t) => t.productId === p.id)) || (flt === 'soon' && ['soon', 'expired'].includes(lifeOf(p).state)) || (flt === 'buy' && !!p.toBuy))
  const list = state.products.filter((p) => inTab(p, tab) && hit(p))
  const { marked, suggested } = buyList(state)
  const cost = monthlyCost(state)
  const share = async (text: string) => {
    try { if (navigator.share) { await navigator.share({ text }); return } } catch { return }
    try { await navigator.clipboard.writeText(text); toast('Liste copiée 📋') } catch { toast('Impossible de copier la liste') }
  }
  const ids = list.map((p) => p.id)
  const count = (t: Tab) => state.products.filter((p) => inTab(p, t)).length
  const inRoutine = state.products.filter((p) => state.tasks.some((t) => t.productId === p.id)).length
  const open = state.products.find((p) => p.id === openId)

  useEffect(() => { if (openId && !open) setOpenId(null) }, [openId, open])

  return (
    <>
      <div className="phead">
        <div>
          <h1 className="title">Mes produits</h1>
          <p className="muted small">{state.products.length} produit{state.products.length > 1 ? 's' : ''} · {inRoutine} dans ta routine</p>
        </div>
        <button className="addbtn" onClick={() => setAdding(true)}>＋ Ajouter</button>
      </div>

      <div className="ptabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`ptab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            <span>{t.emoji}</span>{t.label}<i>{count(t.id)}</i>
          </button>
        ))}
      </div>

      <div className="searchrow">
        <input type="search" placeholder="🔎 Chercher…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={flt} onChange={(e) => setFlt(e.target.value as typeof flt)} aria-label="Filtrer">
          <option value="all">Tous</option>
          <option value="out">Hors routine</option>
          <option value="soon">Bientôt périmés</option>
          <option value="buy">À racheter</option>
        </select>
      </div>

      <ConflictsCard />
      <RotationCard />

      {(marked.length > 0 || suggested.length > 0 || cost.counted > 0) && (
        <section className="card shopcard">
          <button className="rot-head" onClick={() => setShop(!shop)} aria-expanded={shop}>
            <span>🛒 <b>Courses &amp; budget</b></span>
            <small>{marked.length > 0 ? `${marked.length} à racheter` : cost.counted ? `~${euro(cost.total)}/mois` : ''} {shop ? '▴' : '▾'}</small>
          </button>
          {shop && (
            <>
              {cost.counted > 0 && <p className="budget">Ta routine coûte environ <b>{euro(cost.total)}</b> par mois <small>({cost.counted} produit{cost.counted > 1 ? 's' : ''} chiffré{cost.counted > 1 ? 's' : ''}{cost.missing > 0 ? `, ${cost.missing} sans prix` : ''})</small></p>}
              {cost.counted === 0 && <p className="muted small">Ajoute un prix dans la fiche d’un produit pour voir le budget mensuel de ta routine.</p>}
              {marked.length > 0 && (
                <>
                  <p className="lbl">À racheter</p>
                  <ul className="journal">
                    {marked.map((p) => (
                      <li key={p.id}>
                        <span className="grow"><b>{p.name}</b><small>{p.brand || 'Marque inconnue'}{p.price ? ` · ~${euro(p.price)}` : ''}</small></span>
                        <button className="ghost sm" onClick={() => update((s) => markBought(s, p.id))}>✓ Racheté</button>
                      </li>
                    ))}
                  </ul>
                  <button className="ghost" onClick={() => share(listText(marked))}>📤 Partager la liste</button>
                </>
              )}
              {suggested.length > 0 && (
                <>
                  <p className="lbl">Bientôt à renouveler</p>
                  <ul className="journal">
                    {suggested.map((p) => (
                      <li key={p.id}>
                        <span className="grow"><b>{p.name}</b><small>{lifeOf(p).state === 'expired' ? '⛔ Périmé' : `⏳ dans ${lifeOf(p).days} j`}</small></span>
                        <button className="ghost sm" onClick={() => update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, toBuy: true } : x)) }))}>＋ À racheter</button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </section>
      )}

      {list.length > 1 && !q && flt === 'all' && (
        <div className="orderbar">
          <small className="muted">{reorder ? 'Utilise ▲ ▼ : l’ordre de ta routine suit.' : 'Ton ordre = l’ordre dans la routine (réglable aussi dans Aujourd’hui)'}</small>
          <button className={`ghost sm ${reorder ? 'on' : ''}`} onClick={() => setReorder(!reorder)}>{reorder ? '✓ Terminé' : '↕️ Réorganiser'}</button>
        </div>
      )}

      {list.length > 0 ? (
        <ul className="plist">
          {list.map((p, i) => (
            <ProductRow key={p.id} p={p} onOpen={() => setOpenId(p.id)} reorder={reorder} first={i === 0} last={i === list.length - 1} onMove={(d) => update((s) => moveProduct(s, p.id, d, ids))} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <div className="empty-emoji">{TABS.find((t) => t.id === tab)?.emoji}</div>
          <p><b>{q || flt !== 'all' ? 'Aucun résultat' : tab === 'all' ? 'Aucun produit pour l’instant' : `Rien dans « ${TABS.find((t) => t.id === tab)!.label} »`}</b></p>
          <p className="muted small">Scanne un code-barres, cherche par nom ou crée le tien.</p>
          <button className="primary" onClick={() => setAdding(true)}>＋ Ajouter un produit</button>
        </div>
      )}

      <button className="fab" onClick={() => setAdding(true)} aria-label="Ajouter un produit">＋</button>
      {adding && <AddSheet onClose={() => setAdding(false)} onAdded={(id) => { setAdding(false); setOpenId(id) }} />}
      {open && <ProductDetail p={open} onClose={() => setOpenId(null)} />}
    </>
  )
}
