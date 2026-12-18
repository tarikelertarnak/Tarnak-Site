import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld'
import { AboutSection } from '@/components/sections/about-section'
import { CRUMBS, resolveCrumbs } from '@/lib/breadcrumb'
import { getCvs } from '@/lib/cv'
import { t } from '@/lib/i18n'
import { getStaticLocalizedContent } from '@/lib/i18n-server'
import { parsePhase6 } from '@/lib/phase6'
import { assetSiteUrl, canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'

/**
 * `/about` sayfası (2026-10-18).
 *
 * Kullanıcı talebi: "/about içi ana menüdeki ile aynı olsun, sadece 'Daha
 * Fazlası' butonu olmasın." → Sayfa artık HİÇ farklı içerik üretmiyor;
 * ana sayfadaki Hakkımda bölümünü (`AboutSection`) aynen render ediyor.
 * `hideMoreButton` ile yalnızca "/about'a git" butonu gizleniyor.
 *
 * Eskiden burada `AboutPageView` (Supabase `content->'aboutPage'` biyografi)
 * + phase6 zaman çizelgesi/sertifikalar vardı. Zaman çizelgesi ve sertifika
 * içerikleri BOŞ olduğu için (0 madde) kayıp yok; `aboutPage` verisi
 * Supabase'de duruyor ve admin panelinden düzenlenebilir.
 *
 * 2026-10-03: ISR kaldırıldı — `force-static` kalır (Workers Free 10 ms CPU).
 * Dil istemcide çözülür (`AboutSection` → `useLocale()`), bu yüzden sayfayı
 * dinamik yapmaya gerek yok.
 */
export const dynamic = 'force-static'

export async function generateMetadata() {
  /*
   * Başlık ve açıklama SAYFADA GÖSTERİLEN içerikten türetilir (uydurma unvan
   * yazılmaz): `content.about` — ana sayfa Hakkımda bölümüyle aynı kaynak.
   */
  const content = await getStaticLocalizedContent()
  const about = content.about
  const aciklama
    = about?.description?.trim().slice(0, 180)
      || 'Tarık Eler — personal site: projects, posts and contact.'
  // <title> sabit Ingilizce (2026-10-30, kullanici listesi).
  const baslik = 'About Me'

  return {
    title: `${baslik} — Tarık Eler (Tarnak)`,
    description: aciklama,
    alternates: { canonical: canonicalUrl('/about') },
    openGraph: {
      title: `${baslik} — Tarık Eler (Tarnak)`,
      description: aciklama,
      url: canonicalSiteUrl('/about'),
      type: 'profile',
      siteName: 'Tarık Eler (Tarnak)',
      images: [
        {
          url: assetSiteUrl('/opengraph-image.png'),
          width: 1200,
          height: 630,
          alt: 'Tarık Eler (Tarnak)',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${baslik} — Tarık Eler (Tarnak)`,
      images: [assetSiteUrl('/opengraph-image.png')],
    },
  }
}

export default async function AboutPage() {
  const content = await getStaticLocalizedContent()
  const cvs = await getCvs()
  // Ek bölüm verileri — hâlâ başka sayfalarda kullanılıyor, phase6 korunur.
  const phase6 = parsePhase6(
    (content as unknown as Record<string, unknown>).phase6,
  )
  const aboutDescription = content.about?.description?.trim()

  return (
    <div className="relative min-h-screen w-full">
      <main id="main" className="w-full">
        <BreadcrumbJsonLd items={resolveCrumbs(CRUMBS['/about'], k => t('en', k))} />
        {/* AEO: tanım ilk cümlede, görünür metin ve meta aynı kaynaktan. */}
        {aboutDescription && (
          <p className="mx-auto max-w-3xl px-4 pt-20 text-center text-sm text-foreground-600 sm:text-base">
            {aboutDescription}
          </p>
        )}
        <AboutSection
          content={content}
          cvs={cvs}
          vcard={phase6?.vcard}
          hideMoreButton
        />
      </main>
    </div>
  )
}
