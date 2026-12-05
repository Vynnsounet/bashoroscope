import { useState } from 'react'
import { useGlow } from '../store'
import { rotationPick, today, addDays } from '../game'
import { scan } from '../ingredients'

const ACTIVE = new Set(['retinoid', 'aha', 'bha', 'pha', 'bpo', 'azelaic'])

/** Rotation des actifs : un produit « fort » par soir, à tour de rôle, avec une soirée repos. */
export function RotationCard() {
  const { state, update } = useGlow()
  const r = state.rotation
  const [open, setOpen] = useState(false)
  const byId = (id: string) => state.products.find((p) => p.id === id)
  const order = r.order.filter((id) => byId(id))
  const candidates = state.products.filter((p) => !p.finished && !order.includes(p.id))
  const auto = state.products.filter((p) => !p.finished && !order.includes(p.id) && (p.step === 'exfoliant' || scan(p.ingredients).some((f) => ACTIVE.has(f.id))))
  const set = (patch: Partial<typeof r>) => update((s) => ({ ...s, rotation: { ...s.rotation, ...patch } }))
  const move = (i: number, d: -1 | 1) => {
    const o = [...order]
    ;[o[i], o[i + d]] = [o[i + d], o[i]]
    set({ order: o })
  }
  const label = (id: string) => (id === 'rest' ? '🌙 Repos' : byId(id)?.name ?? '?')
  const short = (id: string) => (id === 'rest' ? '🌙 Repos' : (byId(id)?.name ?? '?').split(' ')[0].slice(0, 7))
  const seq = r.rest ? [...order, 'rest'] : order
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i))
  const dayName = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short' })

  return (
    <section className="card rotcard">
      <button className="rot-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>🔄 <b>Rotation des actifs</b></span>
        <small>{r.on && seq.length ? `Active · ${seq.length} soirs` : 'Désactivée'} {open ? '▴' : '▾'}</small>
      </button>
      {open && (
        <>
          <p className="muted small">Rétinol, acides… : un seul actif par soir, à tour de rôle. Les autres produits de la liste disparaissent de « Aujourd’hui » les soirs où ce n’est pas leur tour.</p>
          <label className="check-row"><input type="checkbox" checked={r.on} onChange={(e) => set({ on: e.target.checked })} /><span>Activer la rotation</span></label>
          <label className="check-row"><input type="checkbox" checked={r.rest} onChange={(e) => set({ rest: e.target.checked })} /><span>Ajouter une soirée repos dans le cycle <small>(peau tranquille)</small></span></label>

          <p className="lbl">Ordre du cycle</p>
          {order.length === 0 && <p className="muted small">Aucun produit pour l’instant : ajoute tes actifs ci-dessous.</p>}
          <ul className="journal">
            {order.map((id, i) => (
              <li key={id}>
                <span className="grow"><b>{i + 1}. {label(id)}</b></span>
                <span className="mover h inl">
                  <button disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">▲</button>
                  <button disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">▼</button>
                </span>
                <button className="link danger" onClick={() => set({ order: order.filter((x) => x !== id) })} aria-label="Retirer">✕</button>
              </li>
            ))}
          </ul>

          {auto.length > 0 && (
            <>
              <p className="lbl">Actifs repérés dans tes produits</p>
              <div className="tagrow">{auto.map((p) => <button key={p.id} className="tag" onClick={() => set({ order: [...order, p.id] })}>＋ {p.name}</button>)}</div>
            </>
          )}
          {candidates.length > 0 && (
            <label>Ajouter un autre produit
              <select value="" onChange={(e) => e.target.value && set({ order: [...order, e.target.value] })}>
                <option value="">Choisir…</option>
                {candidates.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          )}

          {r.on && order.length > 0 && (
            <>
              <p className="lbl">Cette semaine</p>
              <div className="rotweek">
                {days.map((d) => { const k = rotationPick(state, d); return <div key={d} className={d === today() ? 'now' : ''}><small>{dayName(d)}</small><b title={k ? label(k) : ''}>{k ? short(k) : '—'}</b></div> })}
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}
