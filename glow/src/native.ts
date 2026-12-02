import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Reminder } from './types'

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

/** Programme les rappels en natif : ils sonnent même appli fermée ou téléphone redémarré. */
export async function syncNativeReminders(reminders: Reminder[], mascot: string) {
  if ((await nativePerm()) !== 'granted') return
  try {
    await LocalNotifications.createChannel({ id: CHANNEL, name: 'Rappels de routine', importance: 4, vibration: true })
  } catch { /* déjà créé */ }
  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  const notifications = reminders
    .filter((r) => r.enabled)
    .flatMap((r) => {
      const [hour, minute] = r.time.split(':').map(Number)
      return r.days.map((d) => ({
        id: hash(r.id) * 10 + d + 1,
        title: `${mascot} 🌷`,
        body: r.label,
        channelId: CHANNEL,
        smallIcon: 'ic_stat_glow',
        schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
      }))
    })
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
