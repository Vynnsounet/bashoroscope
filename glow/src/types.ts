export type Category = 'skin' | 'teeth' | 'shower' | 'hair'
export type Slot = 'morning' | 'evening' | 'any'

export interface Product {
  id: string
  name: string
  brand: string
  barcode?: string
  image?: string
  ingredients?: string
}

export interface Task {
  id: string
  label: string
  emoji: string
  category: Category
  slot: Slot
  /** 1 = tous les jours, 2 = tous les 2 jours, 7 = chaque semaine... */
  everyDays: number
  productId?: string
}

export interface SkinEntry {
  score: 1 | 2 | 3 | 4 | 5
  tags: string[]
  note: string
}

export interface State {
  start: string
  tasks: Task[]
  products: Product[]
  /** date ISO locale -> ids des tâches faites */
  log: Record<string, string[]>
  skin: Record<string, SkinEntry>
  scans: number
}
