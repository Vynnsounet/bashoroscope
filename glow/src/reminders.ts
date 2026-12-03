import { useEffect, useRef } from 'react'
import { DAYS_SHORT, today } from './game'
import { skipReminder } from './reminderRules'
import type { Reminder, State } from './types'
import { isNative } from './native'

export const DAYS_FR = DAYS_SHORT
const FIRED = 'glow-fired'

export interface ToastAction { label: string; run: () => void }
export const toast = (msg: string, action?: ToastAction) => window.dispatchEvent(new CustomEvent('glow-toast', { detail: { msg, action } }))

const SNOOZE = 'glow-snoozed'
interface Snoozed { label: string; at: number }
const readSnoozes = (): Snoozed[] => { try { return JSON.parse(localStorage.getItem(SNOOZE) || '[]') } catch { return [] } }
/** Reporte un rappel dans `min` minutes (appli ouverte). */
export function snooze(label: string, min = 60) {
  try { localStorage.setItem(SNOOZE, JSON.stringify([...readSnoozes(), { label, at: Date.now() + min * 60000 }])) } catch { /* ignore */ }
  toast(`D’accord, je te le rappelle dans ${min === 60 ? '1 h' : `${min} min`} ⏰`)
}

export const notifSupported = () => typeof window !== 'undefined' && 'Notification' in window

export async function showNotif(title: string, body: string, snoozable = true) {
  if (!notifSupported() || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: './icon-192.png', badge: './icon-192.png', tag: 'glow', data: { label: body }, ...(snoozable ? { actions: [{ action: 'snooze', title: 'Dans 1 h' }] } : {}) } as NotificationOptions)
    else new Notification(title, { body, icon: './icon-192.png' })
    return true
  } catch {
    return false
  }
}

function check(state: State) {
  const now = new Date()
  const date = today()
  const mins = now.getHours() * 60 + now.getMinutes()
  let fired: Record<string, string> = {}
  try { fired = JSON.parse(localStorage.getItem(FIRED) || '{}') } catch { /* ignore */ }
  let changed = false
  for (const r of state.reminders) {
    if (!r.enabled || !r.days.includes(now.getDay())) continue
    const [h, m] = r.time.split(':').map(Number)
    const t = h * 60 + m
    if (mins < t || mins - t > 180 || fired[r.id] === date) continue
    fired[r.id] = date
    changed = true
    if (skipReminder(state, r, date)) continue
    const title = `${state.profile.mascotName || 'Mochi'} 🌷`
    if (document.visibilityState === 'visible') toast(`${title} ${r.label}`, { label: 'Dans 1 h', run: () => snooze(r.label) })
    else showNotif(title, r.label)
  }
  // rappels reportés
  const snoozes = readSnoozes()
  if (snoozes.some((x) => x.at <= Date.now())) {
    const due = snoozes.filter((x) => x.at <= Date.now())
    try { localStorage.setItem(SNOOZE, JSON.stringify(snoozes.filter((x) => x.at > Date.now()))) } catch { /* ignore */ }
    for (const x of due) {
      const title = `${state.profile.mascotName || 'Mochi'} 🌷`
      if (document.visibilityState === 'visible') toast(`${title} ${x.label}`, { label: 'Encore 1 h', run: () => snooze(x.label) })
      else showNotif(title, x.label)
    }
  }
  if (changed) try { localStorage.setItem(FIRED, JSON.stringify(fired)) } catch { /* ignore */ }
}

/** Vérifie régulièrement les rappels tant que l'appli est ouverte (même en arrière-plan). */
export function useReminderScheduler(state: State) {
  const ref = useRef(state)
  ref.current = state
  useEffect(() => {
    if (isNative()) return // en natif, les rappels sont programmés côté Android
    const tick = () => check(ref.current)
    // ouverture depuis une notification web (« Dans 1 h »)
    const q = new URLSearchParams(location.search).get('snooze')
    if (q) { snooze(q); history.replaceState(null, '', location.pathname) }
    const first = setTimeout(tick, 800) // laisse le temps à l'interface d'écouter les toasts
    const i = setInterval(tick, 20000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearTimeout(first); clearInterval(i); document.removeEventListener('visibilitychange', tick) }
  }, [])
}

/** Fichier calendrier (.ics) avec alarmes récurrentes : fiable même appli fermée. */
export function buildIcs(reminders: Reminder[]): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Glow//FR', 'CALSCALE:GREGORIAN']
  for (const r of reminders.filter((x) => x.enabled && x.days.length)) {
    const d = new Date()
    for (let i = 0; i < 7 && !r.days.includes(d.getDay()); i++) d.setDate(d.getDate() + 1)
    const [h, m] = r.time.split(':').map(Number)
    const end = new Date(2000, 0, 1, h, m + 10)
    const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
    lines.push(
      'BEGIN:VEVENT',
      `UID:glow-${r.id}@glow`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${pad(h)}${pad(m)}00`,
      `DTEND:${day}T${pad(end.getHours())}${pad(end.getMinutes())}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${r.days.map((x) => BY[x]).join(',')}`,
      `SUMMARY:${r.label.replace(/[,;\n]/g, ' ')}`,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${r.label.replace(/[,;\n]/g, ' ')}`, 'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function download(name: string, content: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
