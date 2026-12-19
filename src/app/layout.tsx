import type { Metadata, Viewport } from 'next'
import { AntdRegistry } from '@ant-design/nextjs-registry'
import { headers } from 'next/headers'
import Script from 'next/script'
import { DesignRuntime } from '@/components/design-runtime'
import { EmotionStyleRegistry } from '@/components/emotion-style-registry'
import { IntroOverlay } from '@/components/intro-overlay'
import { LocaleProvider } from '@/components/locale-provider'
import { MusicPlayer } from '@/components/music-player'
import { Navigation } from '@/components/navigation'
import { Providers } from '@/components/providers'
import { RouteScrollReset } from '@/components/route-scroll-reset'
import { ScrollSpy } from '@/components/scroll-spy'
import { ScrollToTop } from '@/components/scroll-to-top'
import { SearchDialog } from '@/components/search-dialog'

import { ShortcutHelp } from '@/components/shortcut-help'
import { GLOBAL_SHORTCUTS, Shortcuts } from '@/components/shortcuts'
import { Sidebar } from '@/components/sidebar'
import { SkipLink } from '@/components/skip-link'
import { themeInitScriptSrc } from '@/components/theme-init-script'
import { TopBar } from '@/components/top-bar'
import { VisitTracker } from '@/components/visit-tracker'
import { VisualEditor } from '@/components/visual-editor'
import { getContent } from '@/lib/content'
import { generateCspNonce } from '@/lib/csp-nonce'
import { jetbrainsMono, montserrat } from '@/lib/fonts'
import { getLocaleDirection, getStaticLocale } from '@/lib/i18n-server'
import {
  BING_VERIFICATION,
  GOOGLE_SITE_VERIFICATION,
  YANDEX_VERIFICATION,
} from '@/lib/search-verification'
import { assetSiteUrl, SITE_URL } from '@/lib/site-url'
import './globals.css'
import './tokens.css'
/*
 * 2026-12-19: `next/dynamic` KALDIRILDI (kök neden).
 * Next 16.5 + Turbopack'te `dynamic(() => import('x').then(m => m.X))`
 * loader'ı bir client-reference proxy objesi döndürüyor; React `<Lazy>`
 * "Received a promise that resolves to: [object Object]. Lazy element type
 * must resolve to a class or function" hatasıyla client navigation'da
 * patlıyordu. Bu iki bileşen zaten `'use client'` — Next otomatik code-split
 * yapıyor, doğrudan import ne SSR ne de bundle açısından zararlı.
 */

// 2026-10-03: `revalidate = 300` BURADAN KALDIRILDI — KOK NEDEN.
// Layout segment'i tum child rotalara gecerlidir; buradaki revalidate yuzünden
// /credits ve /donate'nin cache kaydi "stale" oluyordu. Worker stale gorunce
// revalidate kuyrugunu tetikliyor, kuyruk Cloudflare Pages'te dummy
// ("FatalError: Dummy queue is not implemented") ve istek ASILI KALIYORDU
// (ttfb=0, 60 sn+ sonsuz). Sayfa dosyalarindan revalidate kaldirmak YETMIYORDI,
// layout her zaman yeniden kaziyordu.
export const dynamic = 'force-static'

// Kanonik origin tek kaynaktan gelir — bkz. src/lib/site-url.ts
// (Vercel/Cloudflare ortam degiskenlerini otomatik okur; eskiden burada
//  github.io'ya dusen bir varsayilan vardi ve canli sitede canonical/og
//  URL'lerini bozuyordu.)

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#024ab4',
}

export async function generateMetadata(): Promise<Metadata> {
  // Kullanıcı isteği (2026-10-04): paylaşım başlığı sabit ve kısa —
  // link açıklarken görünen metin "Tarık Eler (Tarnak) - Portfolio".
  // SEO 2026-12-02: ana sayfadaki JSON-LD `name: "Tarık Eler"` ile tutarlı
  // paylaşım başlığı. Kullanıcı isteği: "<title> Tarık Eler (Tarnak) - Portfolio
  // gibi kalabilir".
  const title = 'Tarık Eler (Tarnak) - Portfolio'
  // Uzun isim/anahtar kelime yığını KALDIRILDI. Google zaten sayfayı
  // indeksleyip "site:" aramasıyla buluyor; spam görünen meta etiketler
  // SEO'yu degil paylaşım kartını bozuyordu. `keywords` alani tamamen
  // silindi (aşağıda metadata'ya da girdi).
  const description
    = 'Tarık Eler (Tarnak) — web developer and content creator. I build modern web projects with Next.js, TypeScript and AI.'

  return {
    metadataBase: new URL(SITE_URL),
    title,
    applicationName: 'Tarık Eler (Tarnak)',
    description,
    authors: [{ name: 'Tarık Eler (Tarnak)', url: SITE_URL }],
    creator: 'Tarık Eler (Tarnak)',
    publisher: 'Tarık Eler (Tarnak)',
    robots: {
      'index': true,
      'follow': true,
      'max-image-preview': 'large',
      // max-snippet:-1 = Google istediği kadar uzun metin gösterebilir
      // (yazı seçiminde "tarik eler" görünsün diye önemli).
      'max-snippet': -1,
      'max-video-preview': -1,
    },
    openGraph: {
      siteName: 'Tarık Eler (Tarnak)',
      type: 'website',
      locale: 'tr_TR',
      url: SITE_URL,
      title,
      description,
      images: [
        {
          url: assetSiteUrl('/opengraph-image.png'),
          width: 1200,
          height: 630,
          alt: 'Tarık Eler — Portfolio',
        },
      ],
    },
    alternates: {
      canonical: '/',
      // RSS ucunu HTML'de ilan et: tarayici/okuyucu otomatik bulur, ucuzlar
      // yeni yazilari ucuz bir GET ile ogrenir (bkz. src/app/feed.xml).
      types: {
        'application/rss+xml': [
          { url: '/feed.xml', title: 'Tarık Eler (Tarnak) — Blog' },
          { url: '/llms.txt', title: 'Tarık Eler (Tarnak) — LLM gezine' },
        ],
      },
      /*
        hreflang — 2026-10-05 eklendi, 2026-10-06 KALDIRILDI.

        Neden geri alindi: Sitede yol bazli dil yonlendirmesi YOK.
        Dil, `site-locale` cookie'si + Accept-Language ile cozuluyor
        (bkz. src/lib/i18n.ts: detectLocale/resolveLocale) — yani her sayfa
        icin TEK bir URL var. `TRANSLATED_LOCALES.map(...)` ile uretilen
        `/en/`, `/de/` ... adresleri canlida 404 donuyordu.

        Canli olcum (2026-10-06): /en/ /de/ /es/ /fr/ /ja/ /pt/ /ru/ -> hepsi 404.
        Google'a 404'e giden hreflang vermek "bu sayfa bu dilde de var"
        yalanidir: linkleri bos cikarir, crawl butcesi harcanir ve
        dogrulanamayan alternatifler sinyal kalitesini dusurur.

        Dogru cozum yol bazli i18n routing'i (orn. app/[locale]/...) +
        o sayfalarin sitemap'e eklenmesi — ayri bir is. Bu kadar kazanmak
        icin kirilmis hreflang bildirmektense hic bildirmemek daha iyi.
      */
      // languages: ...  // 2026-10-06: yol bazli locale route yok, bildirim kaldirildi.
    },
    other: {
      // 2026-10-02: pages.dev subdomain'inde DNS TXT dogrulamasi YAPILAMAZ (zone
      // Cloudflare'e ait). Bu yuzden GSC URL onizleme mulku bu meta etiketiyle
      // dogrulanir. Token src/lib/search-verification.ts'de TEK KAYNAK olarak
      // tutulur; ayni deger /google-verification route handler'i tarafindan da
      // kullanilir.
      'google-site-verification': GOOGLE_SITE_VERIFICATION,
      // Yandex Webmaster (2026-09-25) — jeton gomuluydu, tek kaynaga tasindi.
      'yandex-verification': YANDEX_VERIFICATION,
      // Bing Webmaster — BING_SITE_VERIFICATION tanimliysa basilir. Anahtari
      // kosul spreading ile ekliyoruz: Next'in `other` tipi `undefined` kabul
      // etmiyor (TS2322), dogrudan yazmak build'i kirardi.
      ...(BING_VERIFICATION ? { 'msvalidate.01': BING_VERIFICATION } : {}),
    },
    formatDetection: { email: false, address: false, telephone: false },
    // Favicon/PWA seti 2026-12-19 itibarıyla `favicons-tarnak` paketinden
    // geliyor: #024ab4 zemin, #002a76 kontur, #ffffff glif. `?v=7` ile eski
    // ikonların 30 günlük SWR cache'ini kırıyoruz.
    icons: {
      icon: [
        { url: '/favicon.ico?v=7', sizes: 'any', type: 'image/x-icon' },
        { url: '/favicon.svg?v=7', type: 'image/svg+xml' },
        { url: '/favicon-16x16.png?v=7', sizes: '16x16', type: 'image/png' },
        { url: '/favicon-32x32.png?v=7', sizes: '32x32', type: 'image/png' },
        { url: '/favicon-48x48.png?v=7', sizes: '48x48', type: 'image/png' },
        { url: '/favicon-64x64.png?v=7', sizes: '64x64', type: 'image/png' },
        { url: '/favicon-96x96.png?v=7', sizes: '96x96', type: 'image/png' },
        { url: '/favicon-128x128.png?v=7', sizes: '128x128', type: 'image/png' },
        { url: '/favicon-180x180.png?v=7', sizes: '180x180', type: 'image/png' },
        { url: '/favicon-196x196.png?v=7', sizes: '196x196', type: 'image/png' },
        { url: '/icon-192.png?v=7', sizes: '192x192', type: 'image/png' },
        { url: '/icon-192x192.png?v=7', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png?v=7', sizes: '512x512', type: 'image/png' },
        { url: '/icon-512x512.png?v=7', sizes: '512x512', type: 'image/png' },
        { url: '/tarnak-128.png?v=7', sizes: '128x128', type: 'image/png' },
        { url: '/tarnak-192.png?v=7', sizes: '192x192', type: 'image/png' },
        { url: '/tarnak-512.png?v=7', sizes: '512x512', type: 'image/png' },
      ],
      apple: [
        {
          url: '/apple-touch-icon.png?v=7',
          sizes: '180x180',
          type: 'image/png',
        },
        {
          url: '/apple-touch-icon-precomposed.png?v=7',
          sizes: '180x180',
          type: 'image/png',
        },
        {
          url: '/favicon-180.webp?v=7',
          sizes: '180x180',
          type: 'image/webp',
        },
      ],
    },
    manifest: '/site.webmanifest',
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [assetSiteUrl('/opengraph-image.png')],
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getStaticLocale()
  const content = await getContent()
  /*
   * CSP nonce (2026-10-07). `src/proxy.ts` her istekte nonce üretip `x-nonce`
   * istek header'ı olarak taşıyor; tema init script'i buradan alıyor.
   *
   * ⚠️ `export const dynamic = 'force-static'` yüzünden Next `headers()`'ı
   * BOŞ döndürür (bkz. next/dist/server/request/headers.js — forceStatic
   * durumunda boş Headers döner, dinamik bailout da olmaz). Yani statik
   * üretilen bu layout'ta nonce `undefined` kalır ve tema script'i nonce'suz
   * basılır. Şu an CSP REPORT-ONLY olduğu için bu bir ihlal değil, sadece
   * raporlanan bir eksik. Enforcing'e geçmeden önce ya `force-static`
   * kaldırılmalı ya da tema script'i build-time hash ile CSP'ye eklenmeli
   * (bkz. next.config.mjs "ENFORCING MODA GEÇİŞ" bloğu).
   *
   * `x-nonce` yoksa (statik export / build) yeni nonce üretiyoruz: yine de
   * geçerli bir nonce, sadece header ile eşleşmeyebilir.
   */
  const nonce = (await headers()).get('x-nonce') ?? generateCspNonce()
  const musicSrc = content.settings?.musicSrc
  const defaultTheme
    = (content.settings?.defaultTheme as
      'light' | 'dark' | 'system' | 'auto' | undefined) || 'auto'
  // Value interpolated into an inline script — pinned to the enum for XSS safety.
  const safeDefaultTheme = ['light', 'dark', 'system', 'auto'].includes(
    defaultTheme,
  )
    ? defaultTheme
    : 'auto'
  // SSR first paint: .dark/.light class is baked on <html> → no white FOUC.
  // auto/system → dark (site design is dark); ThemeInitScript sets the real preference at parse time.
  const initialThemeClass = defaultTheme === 'light' ? 'light' : 'dark'
  const initialThemeData = initialThemeClass

  return (
    // `data-scroll-behavior="smooth"` Next'in uyarisini keser: global
    // `scroll-behavior: smooth` (globals.css) aktifken rota gecislerinde
    // kaydirma animasyonunu Next'in devralabilmesini saglar.
    <html
      lang={locale}
      dir={getLocaleDirection(locale)}
      suppressHydrationWarning
      className={`${initialThemeClass} ${montserrat.variable} ${jetbrainsMono.variable}`}
      data-theme={initialThemeData}
      data-scroll-behavior="smooth"
    >
      {/*
        2026-12-19: raw <script> `<head>` içinden KALDIRILDI (kök neden).
        Next 16.5 + Turbopack'te client-side navigation sırasında React `<head>`'i
        yeniden hydrate ediyor ve "Encountered a script tag while rendering React
        component" uyarısını basıyordu. `next/script beforeInteractive` resmi
        yöntem: Next script'i HER ZAMAN HTML <head>'ine enjekte eder, client
        navigation'da TEKRAR çalışmaz (Next 16.5 docs: "Scripts with
        beforeInteractive ... A client-side navigation does not run them again").
        Script aşağıda `<body>` içinde — Next yine de <head>'e koyar. FOUC koruması
        (parse-time çalışma) ve CSP nonce korunur.
      */}
      {/* `suppressHydrationWarning` (2026-10-06):
          React konsoluna düşen "A tree hydrated but some attributes of the
          server rendered HTML didn't match" hatasının KESİN kaynağı ölçüldü:

            sunucu <html class="dark">                 (style yok)
            istemci <html class="dark" style="color-scheme: dark;">
            sunucu <body class="min-h-screen …">       (style yok)
            istemci <body class="min-h-screen …" style="visibility: visible;">

          `ThemeInitScript` (aşağıda) tema tercihini `localStorage`'dan
          okuyup bu iki `style`'ı parse anında — yani React hydration'ından
          ÖNCE — yazıyor. Amaç FOUC'u (beyaz flaş) önlemek ve doğru çalışıyor.

          React bu kasıtlı farkı "sunucu HTML'i değişmiş" sanıyor. Buradaki
          `suppressHydrationWarning`, tam olarak bu senaryo için vardır:
          hydration'dan önce script'in yazdığı nitelikler. `<html>`'de zaten
          vardı ama `<body>`'de yoktu — bu yüzden uyarı sürüyordu. */}
      <body
        suppressHydrationWarning
        className="min-h-screen bg-white text-black antialiased dark:bg-black dark:text-white"
      >
        {/* Tema/cihaz/azaltılmış-hareket script'i. beforeInteractive Next tarafından
            HER ZAMAN HTML <head>'ine enjekte edilir; client navigation'da tekrar
            çalışmaz. FOUC koruması + CSP nonce korunur. */}
        <Script
          id="theme-init"
          nonce={nonce}
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScriptSrc(safeDefaultTheme) }}
        />
        {/* SEO — Person + WebSite structured data (Google / Yandex rich snippets) */}
        <script
          type="application/ld+json"
          // nonce: JSON-LD `type="application/ld+json"` tarayıcıda ÇALIŞMAZ
          // (veri bloğu), ama nonce eklemek zararı yok ve politika ile tutarlı.
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                '@context': 'https://schema.org',
                '@type': 'Person',
                // 2026-10-05 (kullanıcı): isim sırası netleştirildi —
                // Tarık (ad) / Eler (soyad) / Tarnak (takma ad, marka).
                // `name` resmî tam ad; `alternateName` içinde takma ad ve
                // yaygın yazım varyantları.
                'name': 'Tarık Eler (Tarnak)',
                'alternateName': [
                  'Tarnak',
                  'Tarık Eler',
                  'Tarik Eler',
                  'Tarık Eler Tarnak',
                ],
                'url': SITE_URL,
                'image': `${SITE_URL}/opengraph-image.png`,
                // Profil "Meslek / Rol" ile TEK değer (2026-10-12 kullanıcı isteği):
                // ana sayfa alt başlığı, `profile.title` ve yapısal veri aynı metni söyler.
                'jobTitle': 'Programmer & Vibe Coder',
                /*
                 * sameAs (kullanıcı isteği): "sosyal linkleri
                 * content dosyasından oku, bilmediğin linki uydurma".
                 *
                 * ÖNCE HATA: `tarikelertarnak.pages.dev` (sitenin KENDİ adresi)
                 * sameAs içindeydi. `sameAs` = "bu kişinin başka yerlerdeki
                 * profilleri"; sitenin kendi adresi orada olmaz, `url`
                 * alanında durur. Google'a yanlış sinyal veriyordu.
                 *
                 * Şimdi: `content.nav.social` içindeki GERÇEK, boş olmayan
                 * http(s) bağlantıları. Admin panelinden sosyal eklenip
                 * çıkarılınca JSON-LD otomatik güncellenir; uydurma link yok.
                 */
                'sameAs': (content.social ?? [])
                  .map((s: { href?: string }) => s?.href?.trim())
                  .filter(
                    (h: string | undefined): h is string =>
                      !!h && /^https?:\/\//i.test(h),
                  ),
                'knowsAbout': [
                  'Web Development',
                  'React',
                  'Artificial Intelligence',
                ],
              },
              // WebSite JSON-LD 2026-12-02: ARTIK SADECE ANA SAYFADA
              // (`src/app/(public)/page.tsx`) — burada ikinci bir WebSite
              // düğümü farklı `name` ile Google'a çelişkili sinyal veriyordu.
              // Kişi (Person) düğümü tüm sitede kalsın.
            ])
              // JSON-LD veri bloğu; admin kaynaklı `<` kaçırılır.
              .replace(/</g, '\\u003c'),
          }}
        />
        {/*
          SIRA (2026-10-30, kullanıcı konsol hatası: "Hydration failed …
          server rendered <div class="ant-app"> / client rendered <style
          data-emotion>"). Kök neden: `Providers` (içinde lobehub
          `ThemeProvider` → `<Global>`/`<App>`) registry'lerin DIŞINDAYDI.
          `EmotionStyleRegistry`'nin `CacheProvider`'ı `Global`'i kapsamazsa
          stil `useServerInsertedHTML` yerine SSR'da gövdeye `<style>` olarak
          basılıyor, istemci aynı stili `head`e enjekte ediyor → iki ağaç
          uyuşmuyor. Artık Sağlayıcılar her iki registry'nin İÇİNDE.
        */}
        <AntdRegistry>
          <EmotionStyleRegistry>
            <Providers
              backgroundImage={content.settings?.backgroundImage || ''}
              defaultTheme={defaultTheme}
            >
              <LocaleProvider
                detectedLocale={locale}
                textOverrides={content.textOverrides}
              >
                <SkipLink />
                {/*
                  Klavye kısayolları — TEK kayıt noktası, tüm rotalarda
                  (2026-10-05, kullanıcı). Bileşen `null` render eder, sadece
                  `keydown` dinler.

                    Ctrl/⌘+K  arama          (zaten vardı: search-dialog.tsx)
                    Ctrl/⌘+B  sol yan panel   (yeni)
                    Ctrl/⌘+/  ayarlar paneli  (yeni)
                    Escape     panel/menü kapat (bileşenlerin kendi handler'ı)
                    Ctrl/⌘+↑↓ sayfa kaydırma  (yeni)

                  `Shortcuts` yazarken (input/textarea/contenteditable) hiçbir
                  kısayol çalışmaz — Ctrl+B yazıyı kalınlaştırmak için basılır,
                  yanlışlıkla panel açılırsa odak kaybolur ve kullanıcının
                  yazdığı metin kaybolur. Modal/drawer açıkken de yeni kısayol
                  tetiklenmez.
                */}
                <Shortcuts shortcuts={GLOBAL_SHORTCUTS} />
                {/* Kısayol yardım penceresi — `?` */}
                <ShortcutHelp shortcuts={GLOBAL_SHORTCUTS} />
                {/* Aktif bölüm göstergesi */}
                <RouteScrollReset />
                <ScrollSpy />
                <TopBar />
                <IntroOverlay />
                <Sidebar />
                {/*
                  Ayarlar penceresi — `settings:open` event'ini dinler.
                  KÖK LAYOUTTA (2026-10-21): Sidebar her sayfada var ama bu
                  bileşen eskiden yalnızca birkaç sayfada render ediliyordu,
                  bu yüzden "Ayarlar" butonu o sayfalarda hiçbir şey açmıyordu.
                  Burada TEK kez durur; sayfa başına kopya ARTIK YOK.
                */}
                <Navigation />
                <SearchDialog />
                <ScrollToTop />
                <VisitTracker />
                {/*
                  ORTA ANA ALAN (2026-10-16, kullanıcı isteği). Üç bölgeli kabuk:
                  [sol yan panel] --gap-- [ORTA ANA ALAN] --gap-- [sağ yan panel].

                  - `#layout-main`   : konumlandırma kabı (`relative`). Ayarlar
                                       buraya portal edilir, `absolute`/`fixed`
                                       ile bu alanın üstüne oturur.
                  - `#layout-main-content` : sayfa içeriği. Ayarlar açıkken
                                       `inert` yapılır (arka planla etkileşim yok);
                                       sol/sağ paneller inert OLMAZ.
                  Sol yan panel (Sidebar) `fixed` bir katman olduğu için akışta
                  yer kaplamaz — sayfa genişlikleri DEĞİŞMEZ.
                */}
                <div id="layout-main" className="relative">
                  <div id="layout-main-content">{children}</div>
                </div>
                {/* Görsel düzenleme: kayıtları uygulayan runtime + yan panel.
                    İkisi de yalnız admin oturumunda anlamlı; runtime kayıt
                    yoksa hiçbir şey yapmaz. */}
                <DesignRuntime design={content.design} />
                <VisualEditor />
                <MusicPlayer src={musicSrc} />
              </LocaleProvider>
            </Providers>
          </EmotionStyleRegistry>
        </AntdRegistry>
      </body>
    </html>
  )
}
