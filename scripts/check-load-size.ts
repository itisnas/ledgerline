import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'

/** What a first visit may wait for before anything shows (spec: Performance and test audit). */
const BUDGET_KB = 420

/** The scripts and styles the built page names, which it loads before it draws. Fonts are left out: text shows without them. */
const files = [...readFileSync('dist/index.html', 'utf8').matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(
  ([, url]) => basename(url),
)
const bytes = files.map((file) => gzipSync(readFileSync(`dist/assets/${file}`)).length)
const total = Math.round(bytes.reduce((sum, size) => sum + size, 0) / 1000)

console.log(`First load: ${total} kB of JavaScript and CSS (gzip) in ${files.length} files. Budget: ${BUDGET_KB} kB.`)

if (files.length === 0) throw new Error('dist/index.html names no scripts or styles, so nothing was measured.')

if (total > BUDGET_KB) {
  console.error('Over budget. Look for a new static import that belongs behind a route or a dialog.')
  process.exit(1)
}
