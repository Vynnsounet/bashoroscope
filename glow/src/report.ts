import { CATEGORY_LABEL, MOODS, SLEEP, WATER, addDays, dueOccurrences, isOccDone, pauseOn, streak, today, describeFreq } from './game'
import { insights } from './analysis'
import { stepById } from './steps'
import { ASPECTS, ZONES, changeTotals, overview, zoneTotals } from './stats'
import { expiryOf } from './lifespan'
import { PAUSE_KIND } from './screens/Pause'
import type { State } from './types'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const fr = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const pct = (r: number) => `${Math.round(r * 100)} %`
const f1 = (n: number) => n.toFixed(1).replace('.', ',')
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)

export interface Period { id: string; label: string; from: string; to: string }

export function periods(): Period[] {
  const t = today()
  const d = new Date()
  const first = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}-01`
  const y = d.getFullYear(), m = d.getMonth()
  const prevLast = addDays(first(y, m), -1)
  const mn = (iso: string) => new Date(iso + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return [
    { id: 'month', label: mn(t), from: first(y, m), to: t },
    { id: 'prev', label: mn(prevLast), from: first(Number(prevLast.slice(0, 4)), Number(prevLast.slice(5, 7)) - 1), to: prevLast },
    { id: '30', label: '30 derniers jours', from: addDays(t, -29), to: t },
    { id: '90', label: '90 derniers jours', from: addDays(t, -89), to: t },
  ]
}

export interface Built { html: string; text: string }

/** Rapport lisible et partageable (HTML autonome + résumé texte). Les photos sont passées en data URL. */
export function buildReport(state: State, per: Period, shots: { first?: { date: string; src: string }; last?: { date: string; src: string } }): Built {
  const from = per.from < state.start ? state.start : per.from
  const days: string[] = []
  for (let d = from; d <= per.to; d = addDays(d, 1)) days.push(d)

  // observance par soin
  const rows = state.tasks.map((t) => {
    let due = 0, done = 0
    for (const d of days) for (const o of dueOccurrences(state, d)) if (o.task.id === t.id) { due++; if (isOccDone(state, d, o)) done++ }
    return { t, due, done }
  }).filter((r) => r.due > 0)

  const ov = overview({ ...state, start: from }, null)
  void ov
  const entries = Object.entries(state.skin).filter(([d]) => d >= from && d <= per.to).sort(([a], [b]) => (a < b ? -1 : 1))
  const scores = entries.map(([, e]) => e.score)
  const half = Math.floor(entries.length / 2)
  const early = avg(entries.slice(0, half).map(([, e]) => e.score))
  const late = avg(entries.slice(half).map(([, e]) => e.score))
  const sleepAvg = avg(entries.flatMap(([, e]) => (e.sleep ? [e.sleep] : [])))
  const waterAvg = avg(entries.flatMap(([, e]) => (e.water ? [e.water] : [])))
  const stressAvg = avg(entries.flatMap(([, e]) => (e.stress ? [e.stress] : [])))
  const tagCount = new Map<string, number>()
  for (const [, e] of entries) for (const t of e.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1)
  const tags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const offDays = days.filter((d) => pauseOn(state, d))
  const photosIn = state.photos.filter((p) => p.date >= from && p.date <= per.to)
  const chg = changeTotals(photosIn)
  const zt = zoneTotals(photosIn)
  const ins = insights(state).items
  let due = 0, done = 0, perfect = 0
  for (const d of days) {
    const occ = dueOccurrences(state, d)
    due += occ.length
    const n = occ.filter((o) => isOccDone(state, d, o)).length
    done += n
    if (occ.length && n === occ.length) perfect++
  }

  const products = state.products.filter((p) => !p.finished && state.tasks.some((t) => t.productId === p.id))
  const ratio = due ? done / due : 0
  const name = state.profile.name

  const h: string[] = []
  h.push(`<h1>Rapport Glow${name ? ` · ${esc(name)}` : ''}</h1><p class="sub">${esc(per.label)} — du ${fr(from)} au ${fr(per.to)} · généré le ${fr(today())}</p>`)
  h.push(`<div class="tiles"><div><b>${pct(ratio)}</b><span>des soins faits</span></div><div><b>${perfect}</b><span>journée(s) parfaite(s) / ${days.length}</span></div><div><b>${streak(state)}</b><span>jours de série</span></div><div><b>${scores.length ? f1(avg(scores)!) + '/5' : '–'}</b><span>état de peau moyen</span></div></div>`)
  if (offDays.length) h.push(`<p class="muted">🛌 ${offDays.length} jour(s) off non comptés (${[...new Set(offDays.map((d) => PAUSE_KIND[pauseOn(state, d)!.kind].label.toLowerCase()))].join(', ')}).</p>`)

  h.push('<h2>Routine et régularité</h2><table><tr><th>Soin</th><th>Rythme</th><th>Fait</th></tr>' + rows.map((r) => `<tr><td>${esc(r.t.emoji)} ${esc(r.t.label)}<br><small>${esc(stepById(r.t.step)?.label ?? CATEGORY_LABEL[r.t.category])}</small></td><td>${esc(describeFreq(r.t))}</td><td>${r.done}/${r.due} (${pct(r.done / r.due)})</td></tr>`).join('') + '</table>')

  if (products.length) {
    h.push('<h2>Produits utilisés</h2><table><tr><th>Produit</th><th>Étape</th><th>Limite</th></tr>' + products.map((p) => `<tr><td><b>${esc(p.name)}</b><br><small>${esc(p.brand)}</small></td><td>${esc(stepById(p.step)?.label ?? '')}</td><td>${expiryOf(p) ? fr(expiryOf(p)!) : '—'}</td></tr>`).join('') + '</table>')
  }

  h.push('<h2>État de la peau</h2>')
  if (entries.length) {
    h.push(`<p>${entries.length} check-in sur la période. ${early !== null && late !== null && entries.length >= 6 ? `Première moitié : ${f1(early)}/5 → seconde moitié : ${f1(late)}/5. ` : ''}${stressAvg ? `Stress moyen : ${f1(stressAvg)}/5. ` : ''}${sleepAvg ? `Sommeil : ${SLEEP[Math.round(sleepAvg) - 1]} en moyenne. ` : ''}${waterAvg ? `Eau : ${WATER[Math.round(waterAvg) - 1]} en moyenne.` : ''}</p>`)
    if (tags.length) h.push(`<p>Ce qui revient le plus : ${tags.map(([t, n]) => `${esc(t)} (${n} j)`).join(', ')}.</p>`)
    h.push(`<p class="muted">Échelle : ${MOODS.map((m, i) => `${i + 1} = ${esc(m)}`).join(' · ')}</p>`)
  } else h.push('<p class="muted">Aucun check-in sur la période.</p>')

  if (shots.first || shots.last) {
    h.push('<h2>Photos</h2><div class="shots">' + [shots.first, shots.last].filter((x, i, a) => x && (i === 0 || x.date !== a[0]!.date)).map((x) => `<figure><img src="${x!.src}" alt=""><figcaption>${fr(x!.date)}</figcaption></figure>`).join('') + '</div>')
  }
  if (chg.length) h.push('<h3>Changements notés d’une photo à l’autre</h3><ul>' + chg.map((c) => { const a = ASPECTS.find((x) => x.id === c.aspect); return `<li>${esc(a?.emoji ?? '')} ${esc(a?.label ?? c.aspect)} : ${c.better} mieux, ${c.worse} moins bien</li>` }).join('') + '</ul>')
  if (zt.length) h.push('<h3>Zones du visage décrites</h3><ul>' + zt.map((z) => `<li>${esc(ZONES.find((x) => x.id === z.zone)?.label ?? z.zone)} : ${z.problems.map(([p, n]) => `${esc(p)} (${n})`).join(', ')}</li>`).join('') + '</ul>')
  if (ins.length) h.push('<h2>Ce que ça t’apprend</h2><ul>' + ins.map((i) => `<li>${esc(i.emoji)} ${esc(i.text)}</li>`).join('') + '</ul>')
  h.push('<p class="muted foot">Document généré par l’application Glow à partir de données saisies par l’utilisateur·rice. Il ne constitue pas un avis médical.</p>')

  const text = [
    `Rapport Glow — ${per.label}`,
    `Soins faits : ${pct(ratio)} · ${perfect} journée(s) parfaite(s) sur ${days.length} · série : ${streak(state)} j`,
    scores.length ? `Peau : ${f1(avg(scores)!)}/5 en moyenne (${entries.length} check-in)` : '',
    tags.length ? `Revient le plus : ${tags.map(([t, n]) => `${t} (${n} j)`).join(', ')}` : '',
    products.length ? `Produits : ${products.map((p) => p.name).join(', ')}` : '',
    ...chg.map((c) => `${ASPECTS.find((x) => x.id === c.aspect)?.label ?? c.aspect} : ${c.better} mieux / ${c.worse} moins bien`),
  ].filter(Boolean).join('\n')

  const css = `body{font-family:system-ui,sans-serif;color:#4a3a2e;max-width:760px;margin:24px auto;padding:0 16px;line-height:1.45}h1{margin:0}h2{margin:24px 0 8px;border-bottom:2px solid #f3e3d4;padding-bottom:4px}.sub,.muted{color:#8f7a69}.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}.tiles div{background:#fff4ea;border-radius:14px;padding:10px;text-align:center}.tiles b{display:block;font-size:22px}.tiles span{font-size:12px;color:#8f7a69}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #f3e3d4;padding:6px 4px;text-align:left;font-size:14px;vertical-align:top}.shots{display:flex;gap:12px}.shots figure{margin:0;flex:1;text-align:center}.shots img{width:100%;max-height:320px;object-fit:cover;border-radius:12px}.foot{font-size:12px;margin-top:28px}@media(max-width:520px){.tiles{grid-template-columns:repeat(2,1fr)}}`
  return { html: h.join('\n'), text, ...{ css } } as Built & { css: string }
}

export const wrapHtml = (b: Built & { css?: string }, title: string) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${b.css ?? ''}</style></head><body>${b.html}</body></html>`
