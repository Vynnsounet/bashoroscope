import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { photoGet, photoPut } from './idb'
import { isNative } from './native'
import { normalize } from './store'
import { today } from './game'
import type { State } from './types'

export interface BackupFile { glow: 2; exportedAt: string; state: State; photos: Record<string, string> }

export async function buildBackup(state: State, includePhotos: boolean): Promise<BackupFile> {
  const photos: Record<string, string> = {}
  if (includePhotos) for (const p of state.photos) { const v = await photoGet(p.id); if (v) photos[p.id] = v }
  return { glow: 2, exportedAt: new Date().toISOString(), state, photos }
}

/** Lit une sauvegarde (nouvelle ou ancienne) et remet les photos dans IndexedDB. */
export async function readBackup(text: string): Promise<State> {
  const j = JSON.parse(text)
  if (j && j.glow === 2 && j.state) {
    for (const [id, data] of Object.entries(j.photos ?? {})) await photoPut(id, data as string)
    return normalize(j.state)
  }
  return normalize(j)
}

/** Télécharge (web) ou ouvre la feuille de partage (Android) : Drive, mail, Fichiers… */
export async function saveFile(name: string, content: string, mime: string): Promise<'shared' | 'downloaded'> {
  if (isNative()) {
    const w = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: name, url: w.uri, dialogTitle: 'Enregistrer ou envoyer' })
    return 'shared'
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: mime }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return 'downloaded'
}

export async function manualBackup(state: State): Promise<void> {
  const b = await buildBackup(state, state.backup.includePhotos)
  await saveFile(`glow-sauvegarde-${today()}.json`, JSON.stringify(b), 'application/json')
}

/** Sauvegarde automatique sur le téléphone (Documents/Glow, sinon dossier de l'appli). Garde les 4 dernières. */
export async function autoBackupNative(state: State): Promise<string> {
  const b = await buildBackup(state, state.backup.includePhotos)
  const data = JSON.stringify(b)
  const name = `glow-${today()}.json`
  let dir: Directory = Directory.Documents
  let where = 'Documents/Glow'
  try { await Filesystem.requestPermissions() } catch { /* ignore */ }
  try {
    await Filesystem.writeFile({ path: `Glow/${name}`, data, directory: dir, encoding: Encoding.UTF8, recursive: true })
  } catch {
    dir = Directory.External
    where = 'dossier de l’appli (Android/data)'
    await Filesystem.writeFile({ path: `Glow/${name}`, data, directory: dir, encoding: Encoding.UTF8, recursive: true })
  }
  try {
    const l = await Filesystem.readdir({ path: 'Glow', directory: dir })
    const old = l.files.map((f) => f.name).filter((n) => /^glow-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().slice(0, -4)
    for (const n of old) await Filesystem.deleteFile({ path: `Glow/${n}`, directory: dir })
  } catch { /* ignore */ }
  return where
}

export const daysSince = (iso: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 9999)
