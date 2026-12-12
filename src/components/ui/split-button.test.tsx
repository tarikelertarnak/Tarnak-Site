import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SplitButton } from '@/components/ui/split-button'

/**
 * Split buton geometri regresyonu.
 *
 * KOK NEDEN (2026-10-05): iki kullanım yeri (CV: goz+indir, Proje: indir+menu)
 * elle `<div>` + iki `<Button>` ile yazilmis, geometri uc ayri yerde
 * sabitlenmis. Sonuc: parcalar arasinda catlak, ic koseler yuvarlak, yukseklik
 * ve padding uyumsuz. Artik geometrinin TEK sahibi `SplitButton`.
 *
 * Bu test bir DOM render'i alip kurallari dogrular:
 *  - dis sarmalayici: tek `overflow-hidden` + `rounded-xl`
 *  - parcalar: `rounded-none` (kendi radius'u YOK)
 *  - ayirici: 1px `border-l`
 *  - yukseklik: hepsi `h-10`
 *  - esneme: `shrink-0`, sarmalayici `flex-nowrap`
 *  - odak halkasi: sarmalayicida (grup), parcalarin kendisinde degil
 */
function render(parts: Parameters<typeof SplitButton>[0]['parts']) {
  return renderToStaticMarkup(<SplitButton parts={parts} />)
}

describe('splitButton', () => {
  it('iki parcayi tek yuvarlak kutu icinde birlestirir', () => {
    const html = render([
      { href: '/cv.pdf', children: 'CV' },
      { href: '/cv.pdf', download: true, children: <span>D</span> },
    ])

    // Tek sarmalayici: overflow-hidden + 1px cerceve + token radius (8px)
    // 2026-12-06: tasarim jetonu --radius-md = 8px referans; Tailwind
    // `rounded-md` (6px) ile karismamak icin token sinifi acikca yazilir.
    expect(html).toContain('overflow-hidden')
    expect(html).toContain('rounded-[var(--radius-md)]')
    expect(html).toContain('border border-primary-fg')
    expect(html).not.toContain('border-2')

    // Parcalar kendi radius'unu almaz — sarmalayici kirpar.
    // Kural: radius sarmalayicida VAR, parcalarda YOK.
    const partMatches = html.match(/rounded-none/g) ?? []
    expect(partMatches.length).toBe(2)
    // Her parcenin class'inda `rounded-none` ve baska radius YOK.
    for (const cls of html.match(/class="([^"]*rounded-none[^"]*)"/g) ?? []) {
      expect(cls).toMatch(/rounded-none/)
      expect(cls).not.toMatch(/rounded-(?:lg|md|full|sm|xl)/)
    }
  })

  it('iki parca arasinda 1px ayirici vardir', () => {
    const html = render([
      { href: '/x', children: 'A' },
      { onClick: () => {}, iconOnly: true, children: <span>B</span> },
    ])

    expect(html).toContain('border-l')
    // 2026-10-05: ayırıcı artık dış ÇERÇEVEYLE AYNI renk
    // (`--tprimary-fg`: light siyah, dark beyaz). Önceden bağımsız
    // `--tsplit-divider` değişkeni vardı ve çerçeve maviyken
    // "bağımsız" görünüyordu — kullanıcı "ayırıcı dış çerçeveyle uyumlu
    // renkte olsun" dedi.
    expect(html).toContain('border-l border-primary-fg')
    // 2026-12-07: ayırıcı YALNIZ ikinci parçada. İlk parçaya da `border-l`
    // verilince sol kenarda çift çizgi oluşuyordu (indirme butonu "bozuk").
    expect(html.match(/border-l border-primary-fg/g)?.length).toBe(1)
    expect(html).not.toContain('--tsplit-divider')
  })

  it('her parca ayni yukseklikte ve esnemez', () => {
    const html = render([
      { href: '/x', children: 'A' },
      { onClick: () => {}, iconOnly: true, children: <span>B</span> },
    ])

    // Sarmalayici h-10 (40px); parcalar `h-full` ile 38px iç kutuyu doldurur.
    // 2026-12-07: parcalar `h-10` iken 2px taşıp kırpılıyordu.
    expect(html.match(/\bh-10\b/g)?.length).toBe(1)
    expect(html.match(/\bh-full\b/g)?.length).toBe(2)
    // Sarmalayici flex-nowrap (mobilde kirilmaz), parcalar shrink-0
    expect(html).toContain('flex-nowrap')
    expect(html.match(/shrink-0/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('odak halkasi butun grubu cevreler, parcaya degil', () => {
    const html = render([
      { href: '/x', children: 'A' },
      { onClick: () => {}, iconOnly: true, children: <span>B</span> },
    ])

    // :has(:focus-visible) -> tek parcada grup halkasi (2026-10-12: eski
    // `focus-within:ring-2` kalibi Taiwlind'de `group-focus-within` TORUN
    // seçtiği için hiç çalışmıyordu; artık kabuğun KENDİSİNDE).
    expect(html).toContain('has-[:focus-visible]:ring-2')
    // Parcalarda kendi halkasi YOK (iki parcaya iki cizgi olmasin)
    expect(html).not.toContain('focus-visible:ring-2')
  })

  it('indirme yarisi <a download> olarak basilir (indirme calisir)', () => {
    const html = render([
      {
        href: '/cv.pdf',
        target: '_blank',
        rel: 'noopener noreferrer',
        children: 'CV',
      },
      {
        'href': '/cv.pdf',
        'download': true,
        'aria-label': 'CV Indir',
        'children': <span>D</span>,
      },
    ])

    expect(html).toContain('href="/cv.pdf"')
    // Ikinci parca download="true" tasiyor
    expect(html).toMatch(/<a[^>]*download[^>]*>/)
    expect(html).toContain('aria-label="CV Indir"')
    // Ilk parca yeni sekmede
    expect(html).toContain('target="_blank"')
  })

  it('menu yarisi <button> olarak basilir ve aria ile baglanir', () => {
    const html = render([
      {
        href: '/z.zip',
        onClick: () => {},
        iconOnly: true,
        children: <span>D</span>,
      },
      {
        'onClick': () => {},
        'iconOnly': true,
        'aria-label': 'Surum sec',
        'aria-expanded': true,
        'aria-haspopup': true,
        'children': <span>V</span>,
      },
    ])

    expect(html).toContain('<button')
    expect(html).toContain('aria-label="Surum sec"')
    expect(html).toContain('aria-expanded="true"')
    expect(html).toMatch(/aria-haspopup="(true|menu|listbox)"/)
  })

  it('ikon yarisi sabit kare genislikte olur', () => {
    const html = render([
      { href: '/x', children: 'CV' },
      { href: '/x', download: true, iconOnly: true, children: <span>D</span> },
    ])

    // Sabit genislik inline style ile veriliyor (w-40 px utility yerine,
    // cunku deger JSX prop'undan geliyor ve Tailwind sinif adinda gomulu)
    expect(html).toContain('width:40px')
  })

  it('yazi parcasi esnek, ikon parcasi sabittir', () => {
    const html = render([
      { href: '/x', children: 'CV' },
      { href: '/x', download: true, iconOnly: true, children: <span>D</span> },
    ])

    // Sadece ikinci parca sabit genislik alir
    expect(html.match(/width:40px/g)?.length).toBe(1)
  })

  it('bosis parca dizisi hicbir sey basmaz', () => {
    expect(render([])).toBe('')
  })
})

describe('splitButton · odak halkası (2026-10-12 "CV seçilmiyor" regresyonu)', () => {
  // Sözleşme, gerçeğe karşı (derlenmiş CSS + SSR HTML ölçüldü):
  //   · `group-focus-within:` kuralı `.group:focus-within *` — TORUN seçer;
  //     sınıf grubun KENDİSİNDE olunca hiç eşleşmez → CV'ye Tab'la gelinince
  //     halka yoktu, kullanıcı "CV seçilmiyor" diyordu.
  //   · `ring-primary-fg`: `--color-primary-fg` köprü jetonu YOK → sınıf
  //     derlenmiş CSS'te hiç yoktu; halka rengi `ring-primary` olmalı.
  const HBS = readFileSync(join(process.cwd(), 'src/components/ui/hero-button-style.ts'), 'utf8')
  const CSS = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
  // Sabitin DEĞERİ (yorumlarda eski varyant anılabilir; test koda bakar).
  const FOCUS = HBS.match(/HERO_BTN_FOCUS[\s\S]*?= '([^']+)'/)?.[1] ?? ''

  it('halka GROUP-UN KENDİSİNE uygulanır (group-focus-within torun ister)', () => {
    expect(FOCUS, 'kalıcı eski varyant').not.toContain('group-focus-within')
    expect(FOCUS).toContain('has-[:focus-visible]:ring-2')
  })

  it('halka rengi DERLENEN bir sınıftan gelir (ring-primary-fg üretilmiyordu)', () => {
    expect(FOCUS).toContain('has-[:focus-visible]:ring-primary')
    expect(FOCUS, 'jetonu olmayan renk sınıfı').not.toContain('ring-primary-fg')
    // `ring-primary` → `--color-primary` → `--tprimary`; köprü var olmalı.
    expect(CSS).toContain('--color-primary:')
  })

  it('render edilen kabuk halka sınıflarını taşır (statik çıktı)', () => {
    const html = render([
      { href: '/cv.pdf', children: 'CV' },
      { href: '/cv.pdf', download: true, children: <span>D</span> },
    ])
    expect(html).toMatch(/class="[^"]*has-\[:focus-visible\]:ring-2/)
    expect(html).not.toContain('group-focus-within:ring-2')
  })
})

describe('splitButton · metin seçimi (2026-10-12 "CV yazısı seçilmiyor" regresyonu)', () => {
  /*
    KÖK NEDEN (ölçüldü): kabukta `select-none` vardı. `user-select` MİRAS
    alınan bir özellik olduğu için iki parçanın yazısı da seçilemiyordu —
    tarayıcı sürükleme (drag) seçiminde bu alt ağacı TAMAMEN atlıyor, kullanıcı
    "Projeler'den CV'ye sürüklüyorum ama CV atlanıyor" diyordu. Kardeş hero
    butonları (`HERO_BTN_BODY`) `select-text` taşıyor; split de aynı olmalı.
  */
  const html = render([
    { href: '/cv.pdf', children: 'CV' },
    { href: '/cv.pdf', download: true, iconOnly: true, children: <span>D</span> },
  ])

  it('kabuk `select-none` taşımaz (drag seçiminde atlanmaz)', () => {
    expect(html).not.toContain('select-none')
  })

  it('kabuk ve iki parça da seçimi açar (3 kez select-text)', () => {
    expect(html.match(/select-text/g)?.length).toBe(3)
  })
})
