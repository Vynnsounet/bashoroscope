import { useState } from 'react'
import { useGlow } from '../store'
import { today } from '../game'
import { PAO_OPTIONS, defaultPao, expiryOf, lifeOf, usage } from '../lifespan'
import { FAMILIES, avoidHits, conflicts, scan } from '../ingredients'
import type { Product } from '../types'

const fr = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Pastilles d'état affichées sur la carte produit. */
export function ProductBadges({ p }: { p: Product }) {
  const { state } = useGlow()
  const life = lifeOf(p)
  const hits = avoidHits(p.ingredients, state.profile.avoid)
  return (
    <>
      {life.state === 'expired' && <small className="warn">⛔ Périmé depuis le {fr(life.expires!)}</small>}
      {life.state === 'soon' && <small className="warn">⏳ À finir avant le {fr(life.expires!)} ({life.days} j)</small>}
      {hits.length > 0 && <small className="warn">🚫 Contient : {hits.join(', ')}</small>}
    </>
  )
}

export function ProductLife({ p }: { p: Product }) {
  const { state, update } = useGlow()
  const set = (patch: Partial<Product>) => update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) }))
  const u = usage(state, p)
  const life = lifeOf(p)
  const e = expiryOf(p)
  return (
    <div className="life">
      <p className="lbl">⏳ Vie du produit</p>
      <p className="muted small">
        {p.addedOn ? `Ajouté le ${fr(p.addedOn)}` : 'Date d’ajout inconnue'}
        {u.times > 0 ? ` · utilisé ${u.times} jour${u.times > 1 ? 's' : ''}${u.first ? ` depuis le ${fr(u.first)}` : ''}` : ' · pas encore utilisé'}
      </p>
      {p.finished ? (
        <button className="ghost sm" onClick={() => set({ finished: false })}>↩️ Je l’utilise encore</button>
      ) : (
        <>
          <div className="row">
            <label className="grow">Ouvert le<input type="date" max={today()} value={p.openedOn ?? ''} onChange={(ev) => set({ openedOn: ev.target.value || undefined, paoMonths: p.paoMonths ?? defaultPao(p.step) })} /></label>
            <button className="ghost sm" onClick={() => set({ openedOn: today(), paoMonths: p.paoMonths ?? defaultPao(p.step) })}>Ouvert aujourd’hui</button>
          </div>
          <label>Se garde après ouverture
            <select value={p.paoMonths ?? defaultPao(p.step)} onChange={(ev) => set({ paoMonths: Number(ev.target.value) })}>
              {PAO_OPTIONS.map((m) => <option key={m} value={m}>{m} mois{m === 12 ? ' (le plus courant)' : ''}</option>)}
            </select>
          </label>
          <label>Date limite sur l’emballage <small>(facultatif)</small><input type="date" value={p.bestBefore ?? ''} onChange={(ev) => set({ bestBefore: ev.target.value || undefined })} /></label>
          {e && <p className={life.state === 'expired' ? 'warn' : 'ok'}>{life.state === 'expired' ? '⛔ Périmé' : life.state === 'soon' ? '⏳ Bientôt à renouveler' : '✅ Encore bon'} · limite : {fr(e)}</p>}
          <button className="link danger" onClick={() => { if (confirm('Marquer ce produit comme terminé (il sort de ta routine) ?')) { set({ finished: true }); update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.productId !== p.id) })) } }}>✔️ Produit terminé / jeté</button>
        </>
      )}
    </div>
  )
}

export function ProductIngredients({ p }: { p: Product }) {
  const { state, update } = useGlow()
  const [edit, setEdit] = useState(false)
  const [txt, setTxt] = useState(p.ingredients ?? '')
  const fam = scan(p.ingredients)
  const hits = avoidHits(p.ingredients, state.profile.avoid)
  const save = () => { update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, ingredients: txt.trim() || undefined } : x)) })); setEdit(false) }
  return (
    <div className="ingr">
      <p className="lbl">🧪 Ingrédients</p>
      {p.ingredients && !edit ? (
        <>
          {fam.length === 0 && <p className="muted small">Rien de particulier repéré (actifs ou irritants fréquents).</p>}
          <div className="tagrow">
            {fam.map((f) => <span key={f.id} className={`mini ${f.kind === 'irritant' ? 'irr' : 'act'}`} title={f.note}>{f.emoji} {f.label}</span>)}
          </div>
          {fam.map((f) => <p key={f.id} className="muted small">{f.emoji} <b>{f.label}</b> : {f.note}</p>)}
          {hits.length > 0 && <p className="warn">🚫 Contient ce que tu veux éviter : {hits.join(', ')}</p>}
          <details><summary className="muted small">Voir la liste complète</summary><p className="small ingr-list">{p.ingredients}</p></details>
          <button className="link" onClick={() => { setTxt(p.ingredients ?? ''); setEdit(true) }}>Modifier la liste</button>
        </>
      ) : (
        <>
          <p className="muted small">Colle la liste d’ingrédients (INCI) du dos de l’emballage pour repérer actifs, irritants et associations à éviter.</p>
          <textarea rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Aqua, Glycerin, Niacinamide, Parfum…" />
          <button className="ghost sm" disabled={!txt.trim() && !p.ingredients} onClick={save}>Enregistrer</button>
        </>
      )}
      <p className="muted small">Repères indicatifs, pas un avis médical : en cas de doute, demande à un·e pharmacien·ne ou dermato.</p>
    </div>
  )
}

/** Associations d'actifs à surveiller dans la routine. */
export function ConflictsCard() {
  const { state } = useGlow()
  const list = conflicts(state)
  if (!list.length) return null
  return (
    <section className="card dupe">
      <h2>⚠️ Associations à surveiller</h2>
      <ul className="journal">
        {list.map((c, i) => (
          <li key={i}><span className="grow"><b>{c.products[0].name} + {c.products[1].name}</b><small>{c.msg}</small></span></li>
        ))}
      </ul>
      <p className="muted small">Ils tombent le même moment de la journée dans ta routine. Règle un rythme différent (jours ou moments) dans chaque produit.</p>
    </section>
  )
}

export const FAMILY_NAMES = FAMILIES.map((f) => f.label)
