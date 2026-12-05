import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { addDays, dayStats, streak, today } from './game'
import { openStreak } from './streak'
import { isNative } from './native'
import type { State } from './types'

export interface Recap { from: string; to: string; done: number; due: number; perfect: number; xp: number; skinAvg: number | null; streak: number; open: number; notes: number }

export function weekRecap(s: State, to = today()): Recap {
  const from = addDays(to, -6)
  let done = 0, due = 0, perfect = 0, xp = 0, n = 0, sum = 0, notes = 0
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (d < s.start) continue
    const st = dayStats(s, d)
    done += st.done; due += st.due
    if (st.complete) perfect++
    xp += st.done * 10 + (st.complete ? 20 : 0) + (s.skin[d] ? 5 : 0) + (s.claimed['open:' + d] ?? 0)
    if (s.skin[d]) { sum += s.skin[d].score; n++ }
    if (s.notes[d]) notes++
  }
  return { from, to, done, due, perfect, xp, skinAvg: n ? sum / n : null, streak: streak(s), open: openStreak(s, to, true), notes }
}

const css = (n: string, f: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.closePath() }

/** Dessine la carte « Ma semaine » (1080×1350) et renvoie une image PNG (data URL). */
export function drawRecap(s: State, r: Recap): string {
  const W = 1080, H = 1350
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  const accent = css('--accent', '#ff8fab'), accentD = css('--accent-d', '#e8718d'), hero2 = css('--hero2', '#ffd9c4')
  const g = c.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, '#fff4ea'); g.addColorStop(1, hero2)
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  c.globalAlpha = 0.25; c.fillStyle = accent
  for (const [x, y, rad] of [[960, 140, 220], [90, 1230, 260], [980, 1180, 120]]) { c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill() }
  c.globalAlpha = 1
  const ink = '#5b4636', muted = '#8f7a69'
  c.textAlign = 'center'
  c.fillStyle = ink; c.font = '900 76px Nunito, system-ui, sans-serif'
  c.fillText('Ma semaine Glow 🌸', W / 2, 150)
  const fr = (d: string) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  c.fillStyle = muted; c.font = '700 38px Nunito, system-ui, sans-serif'
  c.fillText(`du ${fr(r.from)} au ${fr(r.to)}`, W / 2, 212)

  // grande carte
  c.fillStyle = '#fffdf9'; rr(c, 70, 260, 940, 620, 56); c.fill()
  const pct = r.due ? Math.round((r.done / r.due) * 100) : 0
  c.fillStyle = accentD; c.font = '900 210px Nunito, system-ui, sans-serif'
  c.fillText(`${pct}%`, W / 2, 500)
  c.fillStyle = ink; c.font = '800 44px Nunito, system-ui, sans-serif'
  c.fillText(`${r.done} soins faits sur ${r.due}`, W / 2, 580)
  // barre
  c.fillStyle = '#f3e3d4'; rr(c, 150, 630, 780, 34, 17); c.fill()
  c.fillStyle = accent; if (pct > 0) { rr(c, 150, 630, Math.max(34, (780 * pct) / 100), 34, 17); c.fill() }
  const stat = (x: number, big: string, small: string) => {
    c.fillStyle = ink; c.font = '900 72px Nunito, system-ui, sans-serif'; c.fillText(big, x, 770)
    c.fillStyle = muted; c.font = '700 32px Nunito, system-ui, sans-serif'; c.fillText(small, x, 820)
  }
  stat(260, `${r.perfect}`, 'jour' + (r.perfect > 1 ? 's' : '') + ' parfait' + (r.perfect > 1 ? 's' : ''))
  stat(540, `+${r.xp}`, 'points')
  stat(820, r.skinAvg ? `${r.skinAvg.toFixed(1)}/5` : '–', 'peau (moy.)')

  // séries
  const tile = (x: number, emoji: string, big: string, small: string) => {
    c.fillStyle = '#fffdf9'; rr(c, x, 930, 450, 230, 48); c.fill()
    c.font = '84px sans-serif'; c.fillText(emoji, x + 225, 1020)
    c.fillStyle = ink; c.font = '900 54px Nunito, system-ui, sans-serif'; c.fillText(big, x + 225, 1100)
    c.fillStyle = muted; c.font = '700 30px Nunito, system-ui, sans-serif'; c.fillText(small, x + 225, 1142)
  }
  tile(70, '🔥', `${r.open} j`, 'ouvertures de suite')
  tile(560, '🌷', `${r.streak} j`, 'série de soins')

  c.fillStyle = muted; c.font = '800 36px Nunito, system-ui, sans-serif'
  c.fillText(`${s.profile.mascotName || 'Mochi'} est fier·e de toi 🤍`, W / 2, 1270)
  return cv.toDataURL('image/png')
}

/** Partage (feuille Android / partage web) ou télécharge l'image. */
export async function shareImage(name: string, dataUrl: string): Promise<'shared' | 'downloaded'> {
  const b64 = dataUrl.split(',')[1]
  if (isNative()) {
    const w = await Filesystem.writeFile({ path: name, data: b64, directory: Directory.Cache })
    await Share.share({ title: 'Ma semaine Glow', url: w.uri, dialogTitle: 'Partager mon récap' })
    return 'shared'
  }
  const blob = await (await fetch(dataUrl)).blob()
  const file = new File([blob], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Ma semaine Glow' }); return 'shared' } catch { /* annulé */ }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return 'downloaded'
}
