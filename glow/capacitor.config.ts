import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.glow.skincare',
  appName: 'Glow',
  webDir: 'dist',
  backgroundColor: '#fff4ea',
  android: { allowMixedContent: false },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_glow', iconColor: '#ff8fab' },
  },
}

export default config
