// Patch: @vercel/og Geist fallback fontu (Windows pnpm build kırığı).
//
// KÖK NEDEN: `next/dist/compiled/@vercel/og/index.node.js` modül yüklenirken
// `./Geist-Regular.ttf` dosyasını okur (`fs.readFileSync(fileURLToPath(...))`).
// Pakette dosya `Geist-Regular.ttf.bin` adıyla duruyor; Linux'ta build çalışıyordu
// (WSL yolu), Windows pnpm kurulumunda prerender `/opengraph-image` ENOENT ile
// düşüyor (2026-12-11 overhaul ölçümü: next build exit 1).
//
// ÇÖZÜM: `.ttf.bin` içeriğini `Geist-Regular.ttf` adıyla yanına kopyala.
// Idempotent: hedef zaten varsa atlanır. postinstall zincirinden çağrılır.
const fs = require('node:fs')
const path = require('node:path')

const ogDir = path.join(
  process.cwd(),
  'node_modules',
  'next',
  'dist',
  'compiled',
  '@vercel',
  'og',
)
const src = path.join(ogDir, 'Geist-Regular.ttf.bin')
const dst = path.join(ogDir, 'Geist-Regular.ttf')

if (!fs.existsSync(src)) {
  console.log('[patch-og-font] Geist-Regular.ttf.bin bulunamadı, atlanıyor.')
  process.exit(0)
}
if (fs.existsSync(dst)) {
  console.log('[patch-og-font] Geist-Regular.ttf zaten var, atlanıyor.')
  process.exit(0)
}

fs.copyFileSync(src, dst)
console.log(`[patch-og-font] PATCHED — Geist-Regular.ttf kopyalandı (${fs.statSync(dst).size} bytes).`)
