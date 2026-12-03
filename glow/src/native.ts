import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { addDays, iso, parse } from './game'
import { expiryOf } from './lifespan'
import { skipReminder } from './reminderRules'
import type { State } from './types'

export const isNative = () => Capacitor.isNativePlatform()

export type NativePerm = 'granted' | 'denied' | 'prompt'

export async function nativePerm(): Promise<NativePerm> {
  const r = await LocalNotifications.checkPermissions()
  return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt'
}

export async function nativeRequest(): Promise<NativePerm> {
  const r = await LocalNotifications.requestPermissions()
  return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt'
}

const CHANNEL = 'glow-reminders'
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1000000, 7)
const HORIZON = 14

let listening = false
/** « Dans 1 h » depuis une notification Android. */
async function ensureActions() {
  await LocalNotifications.registerActionTypes({ types: [{ id: 'REMINDER', actions: [{ id: 'snooze', title: 'Dans 1 h' }] }] })
  if (listening) return
  listening = true
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    if (e.actionId !== 'snooze') return
    LocalNotifications.schedule({
      notifications: [{ id: 800000000 + (Date.now() % 100000000), title: e.notification.title ?? 'Glow', body: e.notification.body ?? '', channelId: CHANNEL, smallIcon: 'ic_stat_glow', actionTypeId: 'REMINDER', schedule: { at: new Date(Date.now() + 3600000), allowWhileIdle: true } }],
    }).catch(() => {})
  })
}

/**
 * Programme les rappels des 14 prochains jours, un par un : ceux dont le soin est déjà fait,
 * les jours off et les photos récentes sont ignorés. Resynchronisé à chaque changement.
 * Ajoute aussi un rappel 7 jours avant la péremption d'un produit.
 */
export async function syncNativeReminders(state: State) {
  if ((await nativePerm()) !== 'granted') return
  const mascot = state.profile.mascotName || 'Mochi'
  try {
    await LocalNotifications.createChannel({ id: CHANNEL, name: 'Rappels de routine', importance: 4, vibration: true })
  } catch { /* déjà créé */ }
  try { await ensureActions() } catch { /* ignore */ }
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  const now = new Date()
  const notifications: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = []
  for (let i = 0; i < HORIZON; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const date = iso(day)
    for (const r of state.reminders) {
      if (!r.enabled || !r.days.includes(day.getDay())) continue
      const [h, m] = r.time.split(':').map(Number)
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
      if (at.getTime() <= Date.now() + 5000) continue
      if (skipReminder(state, r, date)) continue
      notifications.push({ id: (hash(r.id) % 1000000) * 20 + i, title: `${mascot} 🌷`, body: r.label, channelId: CHANNEL, smallIcon: 'ic_stat_glow', actionTypeId: 'REMINDER', schedule: { at, allowWhileIdle: true } })
    }
  }
  for (const p of state.products) {
    const e = expiryOf(p)
    if (!e || p.finished) continue
    const at = new Date(parse(addDays(e, -7)).getTime() + 10 * 3600000)
    if (at.getTime() > Date.now() && at.getTime() < Date.now() + 120 * 86400000)
      notifications.push({ id: 700000000 + (hash(p.id) % 1000000), title: `${mascot} 🌷`, body: `${p.name} est à renouveler dans 7 jours`, channelId: CHANNEL, smallIcon: 'ic_stat_glow', schedule: { at } })
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications })
}

export async function nativeTest(mascot: string) {
  await LocalNotifications.schedule({
    notifications: [{ id: 1, title: `${mascot} 🌷`, body: 'Test : ça marche ! 💖', channelId: CHANNEL, smallIcon: 'ic_stat_glow', schedule: { at: new Date(Date.now() + 2000) } }],
  })
}

export async function exactAlarmsOk(): Promise<boolean> {
  try { return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted' } catch { return true }
}
export async function askExactAlarms() {
  try { await LocalNotifications.changeExactNotificationSetting() } catch { /* ignore */ }
}
