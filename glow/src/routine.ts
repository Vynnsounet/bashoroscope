import { baseId, occKey, SLOT_ORDER } from './game'
import { stepById, CATEGORY_EMOJI } from './steps'
import type { Category, Product, Slot, State, Task } from './types'

export type Freq = Pick<Task, 'slots' | 'everyDays' | 'weekdays' | 'timesPerWeek'>
export const uid = () => Math.random().toString(36).slice(2, 9)

const sortSlots = (s: Slot[]) => [...new Set(s)].sort((a, b) => SLOT_ORDER.indexOf(a) - SLOT_ORDER.indexOf(b))

/**
 * Réécrit le journal pour que les anciennes cases cochées de `olds` pointent vers `target`.
 * Chaque case garde son moment (matin/soir…) ; sans équivalent, elle va sur le premier moment de `target`.
 */
export function rekeyLog(log: State['log'], olds: Task[], target: Task): State['log'] {
  const byId = new Map(olds.map((t) => [t.id, t]))
  const out: State['log'] = {}
  for (const [date, keys] of Object.entries(log)) {
    const next = new Set<string>()
    for (const k of keys) {
      const old = byId.get(baseId(k))
      if (!old) { next.add(k); continue }
      const slot = (k.includes('@') ? k.split('@')[1] : old.slots[0]) as Slot
      next.add(occKey(target, target.slots.includes(slot) ? slot : target.slots[0]))
    }
    out[date] = [...next]
  }
  return out
}

/** Modifie un soin ; si ses moments changent, le journal est réécrit pour ne rien perdre. */
export function patchTask(s: State, id: string, patch: Partial<Task>): State {
  const old = s.tasks.find((t) => t.id === id)
  if (!old) return s
  const next = { ...old, ...patch }
  if (patch.slots) next.slots = sortSlots(patch.slots)
  const slotsChanged = old.slots.join() !== next.slots.join()
  return {
    ...s,
    tasks: s.tasks.map((t) => (t.id === id ? next : t)),
    log: slotsChanged ? rekeyLog(s.log, [old], next) : s.log,
  }
}

/** Soins « génériques » (sans produit) de la même étape : candidats au remplacement par un produit. */
export function genericDuplicates(s: State, step: string | undefined, slots: Slot[], exceptIds: string[] = []): Task[] {
  if (!step) return []
  return s.tasks.filter((t) => t.step === step && !t.productId && !exceptIds.includes(t.id) && t.slots.some((x) => slots.includes(x)))
}

/** Autres soins du même produit (créés avec les anciens boutons « + matin / + soir »). */
export const siblingTasks = (s: State, productId: string, hostId: string) => s.tasks.filter((t) => t.productId === productId && t.id !== hostId)

/** Fusionne `absorbIds` dans le soin `hostId` : moments réunis, historique conservé. */
export function mergeInto(s: State, hostId: string, absorbIds: string[]): State {
  const host = s.tasks.find((t) => t.id === hostId)
  if (!host) return s
  const absorbed = s.tasks.filter((t) => absorbIds.includes(t.id))
  const merged: Task = { ...host, slots: sortSlots([...host.slots, ...absorbed.flatMap((t) => t.slots)]) }
  return {
    ...s,
    tasks: s.tasks.filter((t) => !absorbIds.includes(t.id)).map((t) => (t.id === hostId ? merged : t)),
    log: rekeyLog(s.log, [host, ...absorbed], merged),
  }
}

/** Ajoute un produit à la routine. Les soins génériques listés dans `replaceIds` sont remplacés (historique repris). */
export function addProductToRoutine(s: State, p: Product, freq: Freq, replaceIds: string[], use?: { category: Category; step?: string }): State {
  const stepId = use ? use.step : p.step
  const step = stepById(stepId)
  const category = step?.category ?? use?.category ?? p.category ?? 'skin'
  const extra = s.tasks.some((t) => t.productId === p.id) && step
  const task: Task = {
    id: uid(), label: extra ? `${p.name} · ${step.label}` : p.name, emoji: step?.emoji ?? CATEGORY_EMOJI[category], category, step: stepId,
    productId: p.id, ...freq, slots: sortSlots(freq.slots),
  }
  const replaced = s.tasks.filter((t) => replaceIds.includes(t.id))
  const at = replaced.length ? s.tasks.findIndex((t) => t.id === replaced[0].id) : s.tasks.length
  const rest = s.tasks.filter((t) => !replaceIds.includes(t.id))
  const tasks = [...rest.slice(0, Math.min(at, rest.length)), task, ...rest.slice(Math.min(at, rest.length))]
  return { ...s, tasks, log: replaced.length ? rekeyLog(s.log, replaced, task) : s.log }
}

/** Monte/descend un produit dans la liste visible (`scope` = ids dans l'ordre affiché). Ses soins suivent, donc l'ordre du jour aussi. */
export function moveProduct(s: State, id: string, dir: -1 | 1, scope: string[]): State {
  const i = scope.indexOf(id)
  const other = scope[i + dir]
  if (i < 0 || !other) return s
  const products = [...s.products]
  const ia = products.findIndex((p) => p.id === id), ib = products.findIndex((p) => p.id === other)
  ;[products[ia], products[ib]] = [products[ib], products[ia]]
  const tasks = [...s.tasks]
  const ta = tasks.findIndex((t) => t.productId === id), tb = tasks.findIndex((t) => t.productId === other)
  if (ta >= 0 && tb >= 0) [tasks[ta], tasks[tb]] = [tasks[tb], tasks[ta]]
  return { ...s, products, tasks }
}

/** Déplace un soin avant/après le soin voisin qui partage un de ses moments de la journée. */
export function moveTask(s: State, id: string, dir: -1 | 1): State {
  const i = s.tasks.findIndex((t) => t.id === id)
  if (i < 0) return s
  const me = s.tasks[i]
  for (let j = i + dir; j >= 0 && j < s.tasks.length; j += dir) {
    const o = s.tasks[j]
    if (o.slots.some((x) => me.slots.includes(x)) || o.slots.includes('any') || me.slots.includes('any')) {
      const tasks = [...s.tasks]
      ;[tasks[i], tasks[j]] = [tasks[j], tasks[i]]
      return { ...s, tasks }
    }
  }
  return s
}

/** Échange deux soins dans l'ordre de la routine (l'ordre d'affichage de chaque moment de la journée en découle). */
export function swapTasks(s: State, a: string, b: string): State {
  const ia = s.tasks.findIndex((t) => t.id === a), ib = s.tasks.findIndex((t) => t.id === b)
  if (ia < 0 || ib < 0 || ia === ib) return s
  const tasks = [...s.tasks]
  ;[tasks[ia], tasks[ib]] = [tasks[ib], tasks[ia]]
  return { ...s, tasks }
}
