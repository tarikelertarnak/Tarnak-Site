import { ImageResponse } from 'next/og'
import { SITE_URL } from '@/lib/site-url'

/**
 * Open Graph görseli)
 *
 * EDGE UYUMU: `next/og` (satori) Workers'ta çalışır; `fs`, `sharp` gibi
 * Node'e özgü bir şey kullanmıyor. Görsel tamamen JSX ile çiziliyor.
 *
 * TASARIM KURALLARI (kullanıcı şartı):
 *  · Sade, mavi vurgulu, **GLOW YOK**.
 *  · Kurumsal marka jetonu `--tbrand` = #1d4ed8; ince metin vurgusu ise
 *    koyu zeminde AA için #60a5fa. İkisi de tek kaynaktan beslenir.
 *  · Ölçüler 1200×630 (Open Graph standardı).
 */

export const alt = 'Tarık Eler (Tarnak) — Yazılımcı & Sistem Mimarisi'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const BRAND_BLUE = '#1d4ed8'
const ACCENT_BLUE = '#60a5fa'

/*
 * `force-static` ZORUNLU (2026-10-18 kök neden düzeltmesi).
 *
 * Bu route `dynamic` export ETMİYORDU → Next onu istek-zamanlı (dinamik) sayıp
 * worker bundle'ına dahil ediyordu. Dinamik OG, `next/og` içindeki
 * `getFallbackFont()`'u çağırıyor ve Next 16.4 bunu MUTLAK DOSYA YOLU ile
 * import ediyor:
 *   await import("/home/tarkeler/tarnak-build/.open-next/server-functions/.../Geist-Regular.ttf.bin")
 * workerd'de dosya sistemi ve mutlak path import YOK → import hiç çözülemiyor,
 * istek askıda kalıyor ve Workers "code had hung" deyip isteği iptal ediyor
 * (canlıda /admin ve /api/* için 1101 — ölçülerek doğrulandı).
 *
 * `force-static` ile görsel BUILD zamanında tek sefer üretiliyor; @vercel/og
 * ve font/wasm dosyaları worker bundle'a hiç girmiyor. Görsel zaten istek
 * başına değişmiyor (JSX + sabit renkler), dolayısıyla davranış aynı kalır.
 */
export const dynamic = 'force-static'

/*
 * Geist fallback yolu (2026-12-11 overhaul ölçümü): pakette dosya
 * `Geist-Regular.ttf.bin`; Windows pnpm kurulumunda prerender ENOENT veriyordu.
 * `scripts/patch-og-font.cjs` (postinstall) `.ttf` kopyası üretiyor.
 * Custom `fonts` VERİLMİYOR: satori woff2 kabul etmiyor ("Unsupported OpenType wOF2").
 */

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        padding: '80px',
        background: '#0a0a0b',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Mavi vurgu çubuğu — glow değil, düz çizgi */}
      <div
        style={{
          display: 'flex',
          width: 96,
          height: 8,
          background: BRAND_BLUE,
          marginBottom: 40,
        }}
      />

      <div
        style={{
          display: 'flex',
          fontSize: 76,
          fontWeight: 800,
          color: '#ffffff',
          letterSpacing: -2,
          lineHeight: 1.05,
        }}
      >
        TARIK ELER
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: 76,
          fontWeight: 800,
          color: ACCENT_BLUE,
          letterSpacing: -2,
          lineHeight: 1.05,
        }}
      >
        TARNAK
      </div>

      <div
        style={{
          display: 'flex',
          marginTop: 28,
          fontSize: 32,
          color: '#a1a1aa',
        }}
      >
        Yazılımcı &amp; Sistem Mimarisi
      </div>

      {/* Alt bilgi — site adı, ince ayraçla */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          marginTop: 'auto',
          fontSize: 24,
          color: '#71717a',
        }}
      >
        {SITE_URL.replace(/^https?:\/\//, '')}
      </div>
    </div>,
    { ...size },
  )
}
