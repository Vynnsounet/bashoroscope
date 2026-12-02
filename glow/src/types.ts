export type Category = 'skin' | 'teeth' | 'shower' | 'hair'
export type Slot = 'morning' | 'noon' | 'evening' | 'any'

export interface Product {
  id: string
  name: string
  brand: string
  barcode?: string
  image?: string
  ingredients?: string
  /** problématiques de peau ciblées par ce produit */
  concerns?: string[]
  category?: Category
  /** étape de routine (voir steps.ts) */
  step?: string
}

export interface Task {
  id: string
  label: string
  emoji: string
  category: Category
  /** moments de la journée : plusieurs = plusieurs fois par jour */
  slots: Slot[]
  /** 1 = tous les jours, 2 = tous les 2 jours, 7 = chaque semaine... (ignoré si `weekdays` est défini) */
  everyDays: number
  /** jours précis de la semaine (0 = dimanche … 6 = samedi) */
  weekdays?: number[]
  productId?: string
  /** étape de routine : sert à détecter les doublons */
  step?: string
}

export interface SkinEntry {
  score: 1 | 2 | 3 | 4 | 5
  stress?: 1 | 2 | 3 | 4 | 5
  tags: string[]
  note: string
}

export interface Reminder {
  id: string
  label: string
  /** HH:MM */
  time: string
  /** 0 = dimanche … 6 = samedi */
  days: number[]
  enabled: boolean
  kind: 'morning' | 'evening' | 'photo' | 'custom'
}

export interface Profile {
  name: string
  mascotName: string
  skinType: string
  goals: string[]
  /** problématiques de peau (plusieurs possibles) */
  concerns: string[]
  cycleTracking: boolean
  onboarded: boolean
}

export interface Outfit { head: string; face: string; fx: string }

export interface Settings {
  theme: 'auto' | 'light' | 'dark'
  palette: string
  equipped: Outfit
}

export interface CycleData {
  /** dates ISO du premier jour des règles */
  starts: string[]
  length: number
  period: number
}

export interface State {
  start: string
  tasks: Task[]
  products: Product[]
  /** date ISO locale -> ids des tâches faites */
  log: Record<string, string[]>
  skin: Record<string, SkinEntry>
  scans: number
  profile: Profile
  settings: Settings
  reminders: Reminder[]
  cycle: CycleData
  /** métadonnées des photos (les images sont dans IndexedDB) */
  photos: { id: string; date: string }[]
  /** quêtes réclamées : id -> XP gagnés */
  claimed: Record<string, number>
}
