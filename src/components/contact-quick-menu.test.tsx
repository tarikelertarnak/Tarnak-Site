import type { SiteContent } from '@/lib/content'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ContactQuickMenu } from '@/components/contact-quick-menu'

// jsdom'da `window.scrollBy` uygulanmadı — panel yer yoksa sayfayı aşağı
// kaydırmak için çağrılıyor; testte sessiz bir kopya koy.
window.scrollBy = () => {}

/**
 * İletişim hızlı menü testleri.
 *
 * `useT` mock'lanır: gerçek LocaleProvider sağlayıcı gerektirir ve bu test
 * i18n altyapısını değil MENU davranışını doğruluyor.
 *
 * İLETİŞİM bölümünde e-posta, telefon, konum (Google/Yandex) ve sosyal medya
 * kanalları kaldırıldı — sadece "İletişim Bilgileri" comboboxu kalıyor.
 */
const TR: Record<string, string> = {
  'contact.quickMenu': 'İletişim Bilgileri',
  'contact.searchPlaceholder': 'Ara...',
  'contact.clearSearch': 'Aramayı temizle',
  'contact.copy': 'Kopyala',
  'contact.copied': 'Kopyalandı',
  'contact.copyFailed': 'Panoya kopyalanamadı. Değeri elle seçip kopyalayın.',
  'contact.noResults': 'Sonuç bulunamadı',
  'contact.empty': 'Kayıtlı iletişim bilgisi yok.',
  'contact.cardEmail': 'E-posta',
  'contact.cardPhone': 'Telefon',
  'contact.cardLocation': 'Konum',
  'contact.socials': 'Sosyal Medya',
}

vi.mock('@/components/locale-provider', () => ({
  useT: () => ({ t: (key: string) => TR[key] ?? key, locale: 'tr' }),
}))

const EMPTY_CONTENT = { contact: {}, social: [] } as unknown as SiteContent

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', {
    value,
    configurable: true,
    writable: true,
  })
}

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(
    navigator as unknown as Record<string, unknown>,
    'clipboard',
  )
  vi.restoreAllMocks()
})

function open() {
  fireEvent.click(screen.getByRole('button', { name: /İletişim Bilgileri/ }))
}

describe('contactQuickMenu', () => {
  it('kapalıyken yalnızca tetikleyici butonu gösterir', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    expect(
      screen.getByRole('button', { name: /İletişim Bilgileri/ }),
    ).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('tetikleyiciye ikinci kez basınca menü KAPANIR (gerçek mousedown+click)', () => {
    /*
      REGRESYON (2026-12-03): kök `div`e `ref={rootRef}` bağlı değildi.
      Gerçek tarayıcıda sıra mousedown → click'tir: mousedown "dışarı"
      sayılıp menüyü kapatıyor, click yeni render'daki `open=false` ile
      `openMenu()` çağırıp menüyü GERİ AÇIYORDU — "tekrar basınca kapanmıyor".
      Bu test o sırayı birebir oynatır.
    */
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    const trigger = screen.getByRole('button', { name: /İletişim Bilgileri/ })

    fireEvent.mouseDown(trigger)
    fireEvent.click(trigger)
    expect(screen.getByRole('menu')).toBeTruthy()

    fireEvent.mouseDown(trigger)
    fireEvent.click(trigger)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('iletişim bilgisi yoksa bilgilendirir', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    expect(
      within(screen.getByRole('menu')).getByText(
        'Kayıtlı iletişim bilgisi yok.',
      ),
    ).toBeTruthy()
  })

  it('escape ile kapanır', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    expect(screen.getByRole('menu')).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('dışarı tıklayınca kapanır', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    expect(screen.getByRole('menu')).toBeTruthy()

    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('panel içinde tıklayınca KAPANMAZ (kopyalamaya devam edilebilsin)', () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) })
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()

    fireEvent.mouseDown(screen.getByRole('menu'))
    expect(screen.getByRole('menu')).toBeTruthy()
  })

  // ------------------------------------------------------------ KONUM
  //
  // 2026-10-06 (kullanıcı): "butonun hemen altında çok az boşlukla
  // açılsın; altına açılamazsa üste, sağa, sola; garanti görünsün, yani
  // içi ve butonun üstüne gelmesin."

  it('panel tetikleyicinin ALTINDA, 6px boşlukla konumlanır', () => {
    stubRect(60, 100)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const menu = screen.getByRole('menu')
    const style = menu.getAttribute('style') ?? ''
    expect(style).toContain('position: fixed')
    // tetikleyici alt kenarı 100 + gap 6 = 106
    expect(style).toContain('top: 106px')
    expect(style).not.toContain('visibility: hidden')
  })

  it('panel portal ile body altına taşınır (tetikleyicinin içinde değil)', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    expect(screen.getByRole('menu').parentElement).toBe(document.body)
  })

  /*
    Ölçüm stub'ı — TETİKLEYİCİ ve PANEL ayrı boyutlarda.
  */
  function stubRect(top: number, bottom: number) {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const isTrigger = this.tagName === 'BUTTON'
        return {
          top: isTrigger ? top : 0,
          bottom: isTrigger ? bottom : 415,
          left: isTrigger ? 100 : 0,
          right: isTrigger ? 260 : 256,
          width: isTrigger ? 160 : 256,
          height: isTrigger ? bottom - top : 415,
          x: isTrigger ? 100 : 0,
          y: isTrigger ? top : 0,
          toJSON: () => ({}),
        } as DOMRect
      },
    )
  }

  it('altta yer YOKSA üstüne geçer (yeni kural: alt → üst → sağ → sol)', () => {
    // jsdom viewport 768; tetikleyici ekranın altına yakın (alt kenar 700)
    // -> altta 768-700-6-8 = 54px kaldı, panel 415px -> sığmaz
    // -> üstüne geçmeli; panelin üst kenarı tetikleyicinin 6px ÜSTUNDE
    stubRect(660, 700)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const style = screen.getByRole('menu').getAttribute('style') ?? ''
    // tetikleyici üst kenarı 660 - gap 6 - panel 415 = 239
    expect(style).toContain('top: 239px')
  })

  it('hiçbir dikey yön sığmazsa yana duser ve görünür kalır', () => {
    // tetikleyici tam orta: üst ~330px, alt ~330px; panel 415px
    // sağ: jsdom innerWidth 1024, tetikleyici sağ kenar 260 -> 750px yer var
    stubRect(344, 384)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const style = screen.getByRole('menu').getAttribute('style') ?? ''
    expect(style).not.toContain('visibility: hidden')
    // sağ: tetikleyici sağ kenarı 260 + gap 6 = 266
    expect(style).toContain('left: 266px')
  })

  // ---------------------------------------------------- KAYDIRMA REGRESYONU
  // `autoFocus` tarayıcının odaklanan elemanı görünur alana kaydırmasıyla
  // yol açıyordu → sayfa EN ÜSTE zipliyordu. Artık odak elle veriliyor.

  it('arama alanında autoFocus yok (sayfa üste kaymaz)', () => {
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const input = screen.getByLabelText('Ara...')
    expect(input.hasAttribute('autofocus')).toBe(false)
  })

  // ------------------------------------------------------------ BOYUT
  // 2026-10-06: maxHeight artık LISTEDE değil PANELDE (portalStyle).
  // Eski 'measureHeight()' + PANEL_CHROME(80) tahmini silindi; yükseklik
  // panelin kendi ölçümünden geliyor. Liste kendi maxHeight'ini taşımaz.

  it('maxHeight PANELDE uygulanır, listede değil (tek kaynak)', () => {
    stubRect(60, 100)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const menu = screen.getByRole('menu')
    expect(menu.getAttribute('style')).toMatch(/max-height: \d+px/)
    const list = menu.querySelector<HTMLElement>('[class*="overflow-y-auto"]')
    expect(list?.style.maxHeight).toBe('')
  })

  it('altta çok yer varsa panel ekrana sığacak kadar buyurur', () => {
    stubRect(60, 100)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const style = screen.getByRole('menu').getAttribute('style') ?? ''
    const m = style.match(/max-height: (\d+)px/)
    expect(m).not.toBeNull()
    // 768 - 2*8 (padding) = 752 tavan; asla ekranı aşamaz
    expect(Number(m?.[1])).toBeLessThanOrEqual(752)
  })

  it('panel TOPLAM yüksekliği ekranı aşmaz (arama kutusu dahil)', () => {
    // Regresyon: yükseklik yalnızca listeye uygulanıyordu, arama kutusu
    // hesaba katılmıyordu -> panel ekranın altından taşıyordu.
    // Artık maxHeight PANELDE olduğu için arama kutusu otomatik sayılır.
    stubRect(60, 100)
    render(<ContactQuickMenu content={EMPTY_CONTENT} />)
    open()
    const style = screen.getByRole('menu').getAttribute('style') ?? ''
    const h = Number(style.match(/max-height: (\d+)px/)?.[1] ?? '0')
    expect(100 + h).toBeLessThanOrEqual(768)
  })

  it('kanallar E-posta / Telefon / Sosyal Medya başlıkları altında görünür', () => {
    const content = {
      contact: {
        email: 'tarikelertarnak@gmail.com',
        phone: '+90 5518957215',
      },
      social: [
        { name: 'GitHub', href: 'https://github.com/tarikelertarnak', icon: 'mdi:github', label: 'GitHub', value: 'tarikelertarnak' },
      ],
    } as unknown as SiteContent
    render(<ContactQuickMenu content={content} />)
    open()
    const menu = screen.getByRole('menu')
    const headings = menu.querySelectorAll('[data-group-title]')
    expect(Array.from(headings, el => el.textContent)).toEqual([
      'E-posta',
      'Telefon',
      'Sosyal Medya',
    ])
    expect(within(menu).getByText('tarikelertarnak@gmail.com')).toBeTruthy()
    expect(within(menu).getByText('+90 5518957215')).toBeTruthy()
  })

  it('2026-12-07: sosyal medya kanalları da combobox\'ta görünür', () => {
    const content = {
      contact: { email: 'tarik@ornek.com' },
      social: [
        { name: 'GitHub', href: 'https://github.com/tarikelertarnak', icon: 'mdi:github', label: 'GitHub', value: 'tarikelertarnak' },
        { name: 'Discord Channel', href: 'https://discord.gg/UFzppNZxDw', icon: 'mdi:discord', label: 'Discord Grup', value: 'Tarnak' },
        { name: 'Discord User', href: 'https://discord.com/users/1565472290236268605', icon: 'mdi:discord', label: 'Discord User', value: 'tarikelertarnak' },
      ],
    } as unknown as SiteContent
    render(<ContactQuickMenu content={content} />)
    open()
    const menu = screen.getByRole('menu')
    // E-posta + 3 sosyal kanal = 4 kopyala butonu.
    expect(within(menu).getAllByRole('button', { name: /Kopyala/ })).toHaveLength(4)
    expect(within(menu).getByText('Discord Grup')).toBeTruthy()
    expect(within(menu).getByText('Discord User')).toBeTruthy()
    expect(within(menu).getByText('Tarnak')).toBeTruthy()
    // GitHub + Discord User alt satırı aynı kullanıcı adını taşır.
    expect(within(menu).getAllByText('tarikelertarnak')).toHaveLength(2)
  })
})
