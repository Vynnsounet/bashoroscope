import { useEffect, useRef } from 'react'
import { dueTasks, today } from './game'
import type { Reminder, State } from './types'
import { isNative } from './native'

export const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const FIRED = 'glow-fired'

export const toast = (msg: string) => window.dispatchEvent(new CustomEvent('glow-toast', { detail: msg }))

export const notifSupported = () => typeof window !== 'undefined' && 'Notification' in window

export async function showNotif(title: string, body: string) {
  if (!notifSupported() || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: './icon-192.png', badge: './icon-192.png', tag: 'glow' })
    else new Notification(title, { body, icon: './icon-192.png' })
    return true
  } catch {
    return false
  }
}

function skip(state: State, r: Reminder, date: string): boolean {
  if (r.kind === 'morning' || r.kind === 'evening') {
    const due = dueTasks(state, date).filter((t) => t.slot === r.kind)
    return due.length > 0 && due.every((t) => state.log[date]?.includes(t.id))
  }
  if (r.kind === 'photo') {
    const d = new Date(date + 'T12:00')
    return state.photos.some((p) => (d.getTime() - new Date(p.date + 'T12:00').getTime()) / 86400000 < 6)
  }
  return false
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
    if (skip(state, r, date)) continue
    const title = `${state.profile.mascotName || 'Mochi'} 🌷`
    if (document.visibilityState === 'visible') toast(`${title} ${r.label}`)
    else showNotif(title, r.label)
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
