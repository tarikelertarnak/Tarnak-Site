import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Motion kalitesi sözleşmesi (2026-12-03 — motion-design + genjutsu skill'leri;
 * typewriter kaldırma 2026-12-11 UI eleştirisi).
 *
 * Kurallar kaynakta sabitlenir:
 *   1) Tagline düz metindir — typewriter YOK (design-brief "jenerik etkileşim
 *      yok"). Reduced-motion'da zaten düz metin vardı; artık tek yol bu.
 *   2) fade-up giriş easing'i "snappy with soft landing" eğrisidir.
 *
 * jsdom'da gerçek animasyon ölçülemediği için kaynak sözleşmesi kullanılır
 * (aynı desen: hero-section.order.test.ts).
 */

const HERO = readFileSync(
  join(process.cwd(), 'src/components/sections/hero-section.tsx'),
  'utf8',
)
const FADE = readFileSync(
  join(process.cwd(), 'src/components/fade-up-section.tsx'),
  'utf8',
)

describe('hero tagline · düz metin', () => {
  it('typewriterEffect hiç import/render edilmiyor', () => {
    expect(HERO).not.toContain('TypewriterEffect')
    expect(HERO).not.toContain('@lobehub/ui/awesome')
  })

  it('tagline düz span içinde basılıyor', () => {
    expect(HERO).toContain('{tagline}')
  })
})

describe('fade-up · giriş eğrisi', () => {
  it('soft-landing cubic-bezier(0.16, 1, 0.3, 1) hem kapsayıcı hem çocukta', () => {
    expect(FADE).toContain('ease: [0.16, 1, 0.3, 1]')
    expect(FADE).toContain('ease: [0.16, 1, 0.3, 1] as const')
  })
})
