// Construit public/products.json à partir de l'export CSV d'Open Beauty Facts (ODbL).
// Usage : node scripts/build-products.mjs <export.csv> [sortie.json]
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const [input, output = join(here, '..', 'public', 'products.json')] = process.argv.slice(2)
if (!input) { console.error('Usage: node scripts/build-products.mjs export.csv [sortie.json]'); process.exit(1) }

// Réutilise exactement la logique d'inférence de l'app
const tmp = mkdtempSync(join(tmpdir(), 'glow-steps-'))
await build({ entryPoints: [join(here, '..', 'src', 'steps.ts')], bundle: true, format: 'esm', outfile: join(tmp, 'steps.mjs'), logLevel: 'error' })
const { inferCategory, inferStep } = await import(pathToFileURL(join(tmp, 'steps.mjs')).href)

const CAT = { skin: 0, teeth: 1, shower: 2, hair: 3 }
const lines = readFileSync(input, 'utf8').split('\n')
const head = lines[0].split('\t')
const ix = Object.fromEntries(head.map((c, i) => [c, i]))
const need = ['code', 'product_name', 'brands_tags', 'categories_tags', 'unique_scans_n', 'countries_tags']
for (const k of need) if (!(k in ix)) throw new Error('colonne absente : ' + k)

const pretty = (slug) => slug.replace(/^[a-z]{2}:/, '').split('-').map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w.toUpperCase() === w ? w : w)).join(' ')
const rows = []
for (let i = 1; i < lines.length; i++) {
  const c = lines[i].split('\t')
  const code = c[ix.code]
  const name = (c[ix.product_name] ?? '').trim().replace(/\s+/g, ' ')
  if (!/^\d{6,14}$/.test(code ?? '') || name.length < 3 || name.length > 90) continue
  const brand = pretty((c[ix.brands_tags] ?? '').split(',')[0] ?? '')
  const tags = c[ix.categories_tags] ?? ''
  const cat = inferCategory(name, brand, tags)
  const step = inferStep(cat, name, brand, tags) ?? ''
  const scans = Number(c[ix.unique_scans_n]) || 0
  const fr = /en:france|en:belgium|en:switzerland|en:canada/.test(c[ix.countries_tags] ?? '') ? 1 : 0
  rows.push({ r: [code, name, brand, CAT[cat], step], w: scans * 10 + fr * 5 + (brand ? 1 : 0) })
}
rows.sort((a, b) => b.w - a.w)
const out = rows.map((x) => x.r)
writeFileSync(output, JSON.stringify(out))
console.log(`${out.length} produits → ${output}`)
