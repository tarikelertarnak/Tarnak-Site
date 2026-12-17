import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Boss 2026-12-12 UI düzeltmeleri — kaynak sözleşmesi.
 * Bileşenler istemci/Next bağımlılıklı olduğu için jsdom'da tek başına
 * render edilemiyor; davranışı metin düzeyinde sabitliyoruz (negatif kontrol
 * dahil: eski turuncu sınıf geri gelirse test kırmızı olur).
 */
// ponytail: kaldırılan dosyalar boş içerik sayılır (negatif sözleşleşmeler yine geçerli).
const read = (p: string) => existsSync(join(process.cwd(), p)) ? readFileSync(join(process.cwd(), p), 'utf8') : ''

describe('açılış ekranı (intro-overlay)', () => {
  const src = read('src/components/intro-overlay.tsx')

  it('prefix ile marka arasında görünür boşluk payı var (3 NBSP)', () => {
    expect(src).toContain('const PREFIX = \'Hi, I\\\'m \\u00A0\\u00A0\\u00A0\'')
    expect(src).not.toContain('const PREFIX = \'Hi, I\\\'m \'')
  })

  it('kapanıştan sonra kısa bir bekleme fazı (cool) kilit altında', () => {
    // Boss: "bitip biraz geçene kadar hiçbir şeye basılmasın".
    expect(src).toContain('type Phase = \'idle\' | \'in\' | \'dock\' | \'out\' | \'cool\' | \'gone\'')
    expect(src).toContain('if (phase !== \'cool\')\n      return')
    expect(src).toContain('setTimeout(() => setPhase(\'gone\'), 600)')
  })

  it('overlay tıklamayı engelliyor (pointer-events-none değil)', () => {
    expect(src).not.toContain('pointer-events-none fixed inset-0')
    expect(src).toContain('e.preventDefault()')
    expect(src).toContain('e.stopPropagation()')
    for (const type of ['pointerdown', 'click', 'keydown'])
      expect(src).toContain(`'${type}'`)
  })

  it('çerezi yazıyor ve Ayarlar replay eventini dinliyor', () => {
    expect(src).toContain('site-intro-seen')
    expect(src).toContain('INTRO_REPLAY_EVENT')
    expect(src).toContain('markIntroSeen()')
  })

  it('normal (reduced-motion dışı) yol da bitince çerezi yazıyor', () => {
    // 2026-12-12 canlı ölçüm: markIntroSeen() yalnızca reduced-motion
    // dalında çağrılıyordu -> çerez hiç yazılmıyor, animasyon her
    // ziyarette tekrar oynuyordu. `out -> gone` geçişi de yazmak zorunda.
    expect(src).toContain('setTimeout(() => {\n      played.current = true\n      markIntroSeen()')
  })
})

describe('pROJELER ve signature rengi mavi', () => {
  const projects = read('src/components/sections/projects-section.tsx')
  const section = read('src/components/ui/section.tsx')
  const globals = read('src/app/globals.css')

  it('pROJELER başlığı HAKKIMDA ile aynı primary rengi kullanıyor', () => {
    expect(projects).toContain('border-primary pb-3')
    expect(projects).toContain('text-primary sm:text-4xl')
    expect(projects).not.toContain('text-signature')
    expect(projects).not.toContain('border-signature')
  })

  it('sectionRail artık mono etiket/çizgi taşımıyor (Boss 2026-12-17)', () => {
    const rail = read('src/components/ui/section-rail.tsx')
    // 01-04 / HAKKIMDA vb. etiket ve üst kural çizgisi her yerden kaldırıldı.
    expect(rail).not.toContain('text-primary')
    expect(rail).not.toContain('text-signature')
    expect(rail).not.toContain('SectionRailRule')
    expect(section).toContain('text-primary')
  })

  it('hero vurguları turuncu signature değil mavi primary', () => {
    const hero = read('src/components/sections/hero-section.tsx')
    expect(hero).not.toContain('text-signature')
    expect(hero).not.toContain('border-signature')
  })

  it('signature jetonları turuncu değil mavi', () => {
    expect(globals).toContain('--tsignature: #3b82f6')
    expect(globals).toContain('--tsignature: #60a5fa')
    expect(globals).not.toContain('--tsignature: #b8462b')
    expect(globals).not.toContain('--tsignature: #ff6a45')
  })
})

describe('now sayfası ortalanıyor', () => {
  const src = read('src/app/(public)/now/page.tsx')

  it('başlık ve içerik kartı mx-auto ile ortalanıyor', () => {
    expect(src).toContain('mx-auto flex w-full max-w-[var(--content-max)] flex-col items-center text-center')
    expect(src).toContain('mx-auto flex w-full max-w-[var(--content-max)] flex-col gap-6 text-center')
  })
})

describe('footer yorumu', () => {
  const src = read('src/components/footer.tsx')

  it('artık geçersiz rust/3.61:1 yorumu yok', () => {
    expect(src).not.toContain('rust aksanda')
    expect(src).not.toContain('3.61:1')
  })
})

describe('build-time SEO/güvenlik sözleşmesi', () => {
  const worker = read('scripts/pages-copy-worker.cjs')
  const headers = read('public/_headers')

  it('prerender HTML hashed OG URLİNİ .png ile değiştiriyor', () => {
    expect(worker).toContain('opengraph-image\\?[a-f0-9]+/g')
    expect(worker).toContain('\'opengraph-image.png\'')
  })

  it('_headers global headerları /* path bloğunun altında', () => {
    expect(headers).toContain('/*\n  Strict-Transport-Security:')
    expect(headers).toContain('  Content-Security-Policy-Report-Only:')
    expect(headers).toContain('  X-Frame-Options: DENY')
    expect(headers).toContain('  Permissions-Policy:')
  })
})
