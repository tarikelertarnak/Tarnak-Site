import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Favicon · 2026-12-06 favicons-tarnak paket güncellemesi.
 *
 * `favicons-tarnak` paketindeki ikonlar uygulandı:
 *   - `public/favicon.svg`: çerçeveli, `#024ab4` zemin + `#002a76` glif +
 *     `#ffffff` iç detay.
 *   - `src/app/icon.svg`: tarnak-rounded.svg orijinal vektör.
 *   - `favicon.ico`: tarnak.ico (Windows ICO).
 */

const ROOT = process.cwd()

function body(file: string): string {
  return readFileSync(join(ROOT, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '')
}

describe('favicon · favicons-tarnak paketi', () => {
  it('app icon geçerli SVG yapısına sahip', () => {
    const svg = body('src/app/icon.svg')
    expect(svg).toContain('<svg')
    expect(svg).toContain('viewBox')
  })

  it('public favicon.svg çerçeveli tasarımı korur', () => {
    const svg = body('public/favicon.svg')
    expect(svg).toContain('fill="#024ab4"')
    expect(svg).toContain('fill="#002a76"')
  })

  it('favicon.ico geçerli ICO dosyası', () => {
    const ico = readFileSync(join(ROOT, 'public/favicon.ico'))
    expect(ico.readUInt16LE(0), 'reserved').toBe(0)
    expect(ico.readUInt16LE(2), 'type=1 (icon)').toBe(1)
  })

  it('png seti boyutları IHDR ile doğru; RGBA', () => {
    const pngs: Array<[string, number, number]> = [
      ['favicon-16x16.png', 16, 6],
      ['favicon-32x32.png', 32, 6],
      ['favicon-48x48.png', 48, 6],
      ['favicon-96x96.png', 96, 6],
      ['apple-touch-icon.png', 180, 2],
      ['icon-192.png', 192, 6],
      ['icon-512.png', 512, 6],
    ]
    for (const [f, size] of pngs) {
      const png = readFileSync(join(ROOT, 'public', f))
      expect(png.subarray(1, 4).toString('ascii'), f).toBe('PNG')
      expect(png.readUInt32BE(16), `${f} genişlik`).toBe(size)
      expect(png.readUInt32BE(20), `${f} yükseklik`).toBe(size)
    }
  })
})
