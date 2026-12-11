import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Motion kalitesi sözleşmesi (2026-12-03 — motion-design + genjutsu skill'leri).
 *
 * İki kural kaynakta sabitlenir:
 *   1) reduced-motion açıksa TypewriterEffect hiç render edilmez; tagline
 *      düz metin olarak kalır. (WCAG 2.3.3 — skill'ler MANDATORY diyor.)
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

describe('hero typewriter · reduced-motion', () => {
  const start = HERO.indexOf('REDUCED MOTION (motion-design')
  const block = HERO.slice(start, start + 900)

  it('azaltılmış hareket tercihi hook ile okunuyor', () => {
    expect(HERO).toContain('useReducedMotionSafe()')
  })

  it('azaltılmış hareket yolunda TypewriterEffect YOK, düz tagline VAR', () => {
    // `azaltHareket ? <span>{tagline}</span> : <TypewriterEffect .../>` bloğu
    expect(block).toContain('azaltHareket')
    expect(block).toContain('{tagline}')
    const ternary = HERO.indexOf('{azaltHareket', start)
    const typewriter = HERO.indexOf('<TypewriterEffect', ternary)
    const span = HERO.indexOf('<span', ternary)
    expect(span).toBeGreaterThan(ternary)
    expect(span).toBeLessThan(typewriter)
  })

  it('okunabilir kalite süreleri korunuyor (yaz 90 / sil 55 / bekle 7000 / sil-sonrası 1800)', () => {
    expect(HERO).toContain('typingSpeed={90}')
    expect(HERO).toContain('deletingSpeed={55}')
    expect(HERO).toContain('pauseDuration={7000}')
    expect(HERO).toContain('deletePauseDuration={1800}')
  })
})

describe('fade-up · giriş eğrisi', () => {
  it('soft-landing cubic-bezier(0.16, 1, 0.3, 1) hem kapsayıcı hem çocukta', () => {
    expect(FADE).toContain('ease: [0.16, 1, 0.3, 1]')
    expect(FADE).toContain('ease: [0.16, 1, 0.3, 1] as const')
  })
})
