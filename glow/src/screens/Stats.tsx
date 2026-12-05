import { useMemo, useState } from 'react'
import { useGlow } from '../store'
import { CATEGORY_LABEL, addDays, completeDays, streak, today } from '../game'
import { insights } from '../analysis'
import { PhotoImg } from './Photos'
import { Report } from './Report'
import { drawRecap, shareImage, weekRecap } from '../recap'
import { bestOpenStreak, openStreak } from '../streak'
import { toast } from '../reminders'
import { ASPECTS, aspectById, byDate, changeTotals, overview, previousPhoto, verdict, zoneById, zoneTotals } from '../stats'

const RANGES = [['7 j', 7], ['30 j', 30], ['90 j', 90], ['Tout', null]] as const
const pct = (r: number) => `${Math.round(r * 100)} %`

export function Stats() {
  const { state } = useGlow()
  const [range, setRange] = useState<number | null>(30)
  const [report, setReport] = useState(false)
  const [recap, setRecap] = useState<string | null>(null)
  const o = useMemo(() => overview(state, range), [state, range])
  const since = range ? addDays(today(), -(range - 1)) : ''
  const totals = changeTotals(state.photos, since)
  const photosAsc = [...state.photos].sort(byDate)
  const compared = photosAsc.filter((p) => verdict(p) && previousPhoto(state.photos, p.id) && p.date >= since)
  const zt = zoneTotals(state.photos, since)
  const ins = insights(state)
  const maxScore = 5
  const pts = o.skinSeries
  const line = pts.length > 1
    ? pts.map((p, i) => `${(i / (pts.length - 1)) * 300},${60 - ((p.score - 1) / (maxScore - 1)) * 54}`).join(' ')
    : ''
  const label = (iso: string) => new Date(iso + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  return (
    <>
      <h1 className="title">Statistiques 📊</h1>
      <div className="seg" role="tablist">
        {RANGES.map(([l, n]) => <button key={l} role="tab" aria-selected={range === n} className={range === n ? 'on' : ''} onClick={() => setRange(n)}>{l}</button>)}
      </div>

      <button className="ghost" onClick={() => setReport(true)}>📄 Rapport à partager (dermato, mois…)</button>
      {report && <Report onClose={() => setReport(false)} />}
      <button className="ghost" onClick={() => setRecap(drawRecap(state, weekRecap(state)))}>🌸 Récap de ma semaine (image à partager)</button>
      {recap && (
        <div className="viewer recapview" role="dialog" aria-label="Récap de la semaine">
          <div className="viewer-bar"><b>Ma semaine</b><button className="vbtn close" onClick={() => setRecap(null)} aria-label="Fermer">×</button></div>
          <div className="recap-body">
            <img src={recap} alt="Récap de la semaine" />
            <button className="primary" onClick={() => shareImage(`glow-semaine-${today()}.png`, recap).then((r) => r === 'downloaded' && toast('Image enregistrée 📥')).catch(() => toast('Partage impossible'))}>📤 Partager / enregistrer</button>
          </div>
        </div>
      )}

      <div className="tiles">
        <div className="tile"><b>{pct(o.ratio)}</b><small>soins faits</small></div>
        <div className="tile"><b>{o.perfect}</b><small>journée{o.perfect > 1 ? 's' : ''} parfaite{o.perfect > 1 ? 's' : ''} / {o.days}{o.offDays ? ` (dont ${o.offDays} off)` : ''}</small></div>
        <div className="tile"><b>🔥 {streak(state)}</b><small>série en cours · {completeDays(state)} parfaites au total</small></div>
        <div className="tile"><b>{o.skinAvg ? o.skinAvg.toFixed(1).replace('.', ',') : '–'}<small> /5</small></b><small>état de peau moyen{o.stressAvg ? ` · stress ${o.stressAvg.toFixed(1).replace('.', ',')}/5` : ''}</small></div>
      </div>

      {o.weeks.length > 0 && (
        <section className="card">
          <h2>Régularité par semaine</h2>
          <div className="wbars" role="img" aria-label="Pourcentage de soins faits par semaine">
            {o.weeks.map((w) => (
              <div key={w.start} title={`${label(w.start)} : ${pct(w.ratio)}`}>
                <span>{Math.round(w.ratio * 100)}</span>
                <i style={{ height: `${Math.max(3, w.ratio * 80)}%` }} />
                <span>{w.start.slice(8)}/{w.start.slice(5, 7)}</span>
              </div>
            ))}
          </div>
          <p className="muted small">Semaines (lundi) · % des soins prévus qui ont été faits.</p>
        </section>
      )}

      {o.byCategory.length > 0 && (
        <section className="card">
          <h2>Par domaine</h2>
          {o.byCategory.map((c) => (
            <div key={c.category} className="hbar">
              <span>{CATEGORY_LABEL[c.category]}</span>
              <div className="bar sm"><i style={{ width: pct(c.ratio) }} /></div>
              <span>{pct(c.ratio)}</span>
            </div>
          ))}
        </section>
      )}

      <section className="card">
        <h2>Évolution de ta peau</h2>
        {pts.length > 1 ? (
          <>
            <svg viewBox="0 0 300 66" width="100%" role="img" aria-label="État de la peau dans le temps">
              <polyline points={line} fill="none" stroke="var(--accent-d)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {pts.map((p, i) => <circle key={p.date} cx={(i / (pts.length - 1)) * 300} cy={60 - ((p.score - 1) / (maxScore - 1)) * 54} r="3" fill="var(--accent)" />)}
            </svg>
            <p className="muted small">Check-in quotidien : {pts.length} jours renseignés (1 = difficile, 5 = au top).</p>
          </>
        ) : <p className="muted">Fais ton check-in quelques jours pour voir la courbe 🌱</p>}
        {o.topTags.length > 0 && <p className="small">Ce que tu notes le plus : {o.topTags.map((t) => `${t.tag} (${t.n})`).join(' · ')}</p>}
      </section>

      <section className="card">
        <h2>Changements vus sur les photos 📸</h2>
        {totals.length === 0 ? (
          <p className="muted">Compare deux photos dans Peau › Photos et coche ce qui a changé : tu verras ici ce qui s’améliore au fil du temps.</p>
        ) : (
          <>
            {totals.map((t) => {
              const a = aspectById(t.aspect) ?? ASPECTS[0]
              const n = t.better + t.worse
              return (
                <div key={t.aspect} className="hbar" style={{ gridTemplateColumns: '110px 1fr 52px' }}>
                  <span>{a.emoji} {a.label}</span>
                  <div className="dual" aria-label={`${t.better} mieux, ${t.worse} moins bien`}><i className="g" style={{ width: `${(t.better / n) * 100}%` }} /><i className="r" style={{ width: `${(t.worse / n) * 100}%` }} /></div>
                  <span>👍{t.better} 👎{t.worse}</span>
                </div>
              )
            })}
            <p className="muted small">Vert : mieux · rose : moins bien, d’une photo à la suivante.</p>
          </>
        )}
        {compared.length > 0 && (
          <>
            <h3>Comparaisons</h3>
            <ul className="journal">
              {[...compared].reverse().map((p) => {
                const prev = previousPhoto(state.photos, p.id)!
                const v = verdict(p)
                const ch = Object.entries(p.changes ?? {})
                return (
                  <li key={p.id}>
                    <PhotoImg id={prev.id} className="cthumb" /><PhotoImg id={p.id} className="cthumb" />
                    <span className="grow">
                      <b>{label(prev.date)} → {label(p.date)}</b>
                      <small>{ch.length ? ch.map(([a, d]) => `${d === 1 ? '👍' : '👎'} ${aspectById(a)?.label ?? a}`).join(' · ') : 'Rien de particulier'}</small>
                    </span>
                    <span>{v === 'better' ? '🌱' : v === 'worse' ? '🤍' : '☁️'}</span>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <section className="card">
        <h2>Série d’ouvertures 🔥</h2>
        <p><b>{openStreak(state, today(), true)}</b> jour{openStreak(state, today(), true) > 1 ? 's' : ''} de suite · record : <b>{bestOpenStreak(state)}</b></p>
        <p className="muted small">Points gagnés en ouvrant l’appli chaque matin : {Object.entries(state.claimed).filter(([k]) => k.startsWith('open:')).reduce((a, [, v]) => a + v, 0)} ✨</p>
      </section>

      {Object.keys(state.notes).length > 0 && (
        <section className="card">
          <h2>Journal 📝</h2>
          <ul className="journal">
            {Object.entries(state.notes).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10).map(([d, n]) => (
              <li key={d}>
                <span className="big">{n.mood ? ['😞', '😕', '😐', '🙂', '😄'][n.mood - 1] : '📝'}</span>
                <span className="grow"><b>{label(d)}</b><small>{n.text || 'Humeur seulement'}</small></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {zt.length > 0 && (
        <section className="card">
          <h2>Zones du visage 🧑</h2>
          <p className="muted small">D’après les descriptions de tes photos : où et quoi, sur la période.</p>
          {zt.map((z) => (
            <div key={z.zone} className="hbar" style={{ gridTemplateColumns: '120px 1fr' }}>
              <span>{zoneById(z.zone)?.emoji} {zoneById(z.zone)?.label ?? z.zone}</span>
              <span><small className="muted">{z.photos} photo{z.photos > 1 ? 's' : ''} · </small>{z.problems.map(([pr, n]) => `${pr} (${n})`).join(', ')}</span>
            </div>
          ))}
        </section>
      )}

      {ins.items.length > 0 && (
        <section className="card">
          <h2>Ce que ça t’apprend 💡</h2>
          <ul className="journal">{ins.items.map((i, k) => <li key={k}><span className="big">{i.emoji}</span><span className="grow">{i.text}</span></li>)}</ul>
        </section>
      )}
    </>
  )
}
