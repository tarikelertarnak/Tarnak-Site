import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Düzen sözleşmesi (2026-12-03 Boss):
 *  · Footer kenarlara ve alta yapışık — `max-w-*` sarmalayıcı YOK, alt boşluk
 *    margin değil padding.
 *  · Kaydırma çubuğu TEK kaynak (`tokens.css`); globals.css'te ikinci tanım
 *    olmayacak (iki tanım birbirini eziyordu → çubuk görünmüyordu).
 *  · "Tüm Yazıları Gör" ok karakteri yerine İKON kullanır (seçilemez).
 *  · Nav, kaydırma sırasında aktif bölümü mavi düğme olarak işaretler.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

describe('footer yerleşimi', () => {
  it('footer navigasyon linkleri hover ve focus durumunda alt çizgi alır', () => {
    const css = read('src/app/globals.css')
    expect(css).toContain('footer nav a:hover')
    expect(css).toContain('footer nav a:focus-visible')
    expect(css).toContain('text-decoration-line: underline')
  })
  const src = read('src/components/footer.tsx')

  it('max-w sarmalayıcısı yok — zemin kenarlara yapışır', () => {
    expect(src).not.toContain('mx-auto w-full max-w-6xl')
  })

  it('alt boşluk padding ile verilir', () => {
    expect(src).toMatch(/<footer className="[^"]*pb-4[^"]*sm:pb-6[^"]*"/)
  })
})

describe('route scroll reset', () => {
  it('kök layout route scroll bileşenini içerir', () => {
    const layout = read('src/app/layout.tsx')
    expect(layout).toContain('import { RouteScrollReset } from \'@/components/route-scroll-reset\'')
    expect(layout).toContain('<RouteScrollReset />')
  })
})

describe('kaydırma çubuğu tek kaynak', () => {
  const tokens = read('src/app/tokens.css')
  const globals = read('src/app/globals.css')

  it('tokens.css marka mavisini kullanır', () => {
    expect(tokens).toContain('scrollbar-color: var(--tprimary) var(--tsurface-1)')
    expect(tokens).toContain('::-webkit-scrollbar-thumb')
  })

  it('globals.css ikinci bir scrollbar tanımı içermez', () => {
    expect(globals).not.toContain('::-webkit-scrollbar-thumb')
  })
})

describe('blog "Tüm Yazıları Gör" oku', () => {
  const src = read('src/components/sections/blog-section.tsx')

  it('ok karakteri yerine ikon kullanılır', () => {
    expect(src).not.toContain('<span aria-hidden="true">→</span>')
    expect(src).toContain('ArrowUpRightIcon')
  })
})

describe('projeler "Tüm Projeler" oku', () => {
  const src = read('src/components/sections/projects-section.tsx')

  it('ok karakteri yerine blog ile aynı ikon kullanılır', () => {
    expect(src).not.toContain('<span aria-hidden="true">→</span>')
    expect(src).toContain('ArrowUpRightIcon')
  })
})

describe('üst nav dar ekran', () => {
  const src = read('src/components/top-bar.tsx')

  it('yazılı, yazısız ve gizli olmak üzere ölçümle kırılır', () => {
    expect(src).toContain('data-site-nav')
    expect(src).toContain('navTextVisible')
    expect(src).toContain('navVisible')
    expect(src).toContain('available >= textWidth')
    expect(src).toContain('available >= iconWidth')
    expect(src).toContain('getPageNav(t).reduce')
    expect(src).not.toContain('window.innerWidth <= 820')
    expect(src).not.toContain('window.addEventListener(\'scroll\', check')
  })
})

describe('konsolu kirleten istekler', () => {
  it('manifest ikonları diskte VAR OLAN dosyaları gösterir', () => {
    const manifest = JSON.parse(read('public/site.webmanifest')) as {
      icons: Array<{ src: string }>
    }
    for (const icon of manifest.icons) {
      expect(() => read(`public${icon.src}`)).not.toThrow()
    }
  })

  it('varsayılan profil fotoğrafı olmayan dosyayı istemez', () => {
    expect(read('src/lib/content.ts')).not.toContain('/uploads/profile.png')
    expect(read('data/content.json')).not.toContain('/uploads/profile.png')
  })
})

describe('nav aktif bölüm', () => {
  const src = read('src/components/top-bar.tsx')

  it('aktif bölüm durumu ve mavi sınıfı bağlı', () => {
    expect(src).toContain('aktifBolum')
    /* 2026-12-10: mobil dokunma alanı için py-2.5 (36px) — Lighthouse
       target-size gereği. Eskyazy py-1.5 (28px) sözleşmesi bayattı. */
    expect(src).toContain('border px-3 py-2.5')
    expect(src).toContain('aria-current')
  })
})

describe('üst nav zemini', () => {
  const src = read('src/components/top-bar.tsx')

  it('opak sayfa zeminini kullanır — yarı saydam siyah DEĞİL', () => {
    expect(src).toContain('bg-[var(--tsurface-0)]')
    expect(src).not.toContain('bg-black/60')
    expect(src).not.toContain('bg-black/90')
  })
})

describe('sohbet giriş kapısı', () => {
  it('kart görünür alanın ortasında durur (h-full)', () => {
    const chat = read('src/components/chat/chat.tsx')
    expect(chat).toContain('grid h-full w-full place-items-center p-4')
    expect(chat).not.toContain('grid w-full flex-1 place-items-center')
  })

  it('sayfa zemini kart yüzeyi değil — --tsurface-0', () => {
    const page = read('src/app/chat/chat-page-client.tsx')
    expect(page).toContain('bg-[var(--tsurface-0)]')
    expect(page).not.toContain('min-h-0 bg-background')
  })
})

describe('ayarlar paneli boyutu (orta panel)', () => {
  const src = read('src/components/ui/drawer.tsx')

  it('dikeyde içeriğe göre boy alır — alanın tamamına yayılmaz', () => {
    expect(src).not.toContain('inset-[var(--layout-gap)] mx-auto max-w-2xl')
    expect(src).toContain('max-h-full')
  })

  it('üstten/alttan küçük boşluk bırakır (ortalı)', () => {
    expect(src).toContain('items-center justify-center')
    expect(src).toContain('pb-4 pt-[4.5rem]')
  })
})
