import { CreditsContent } from '@/components/credits/credits-content'
import { t } from '@/lib/i18n'
import { assetSiteUrl, canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'

// 2026-10-03: ISR KALDIRILDI. revalidate=300 incremental cache (KV) her render'da bir OKUMA+YAZMA yapiyordu; Workers Free 10 ms CPU limitinde bu I/O worker'i asiliyordu (/donate 20 sn+ sonsuz timeout, bazen 200). Sayfa artik tam statik: KV yok, render yok. Admin icerik degisikligi deploy ile yayinlanir.
export const dynamic = 'force-static'

// Sunucuda kalan metadata sabit TR'dir (getStaticLocale 'tr' → SEO sinyali Turkce).
export function generateMetadata() {
  const locale = 'tr' as const
  // <title> TR (SEO dil tutarlılığı, 2026-12-11 güvenlik/SEO denetimi).
  const title = 'Katkıda Bulunanlar — Tarık Eler'
  return {
    title,
    description: t(locale, 'credits.metaDescription'),
    alternates: { canonical: canonicalUrl('/credits') },
    openGraph: {
      title,
      description: t(locale, 'credits.metaOgDescription'),
      url: canonicalSiteUrl('/credits'),
      type: 'website',
      siteName: 'Tarık Eler (Tarnak)',
      images: [{ url: assetSiteUrl('/opengraph-image'), width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, images: [assetSiteUrl('/opengraph-image')] },
  }
}

export default function CreditsPage() {
  return <CreditsContent />
}
