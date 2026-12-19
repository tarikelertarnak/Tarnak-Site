import type { Metadata } from 'next'

import { FadeUpSection } from '@/components/fade-up-section'
import { GithubProfileIframe } from '@/components/github-profile-iframe'
import { NowGithub } from '@/components/now/now-github'
import { Phase6Title } from '@/components/phase6-client'
import { ClockIcon } from '@/components/ui/icons'
import { Section, SectionTitle } from '@/components/ui/section'
import { getContributionCalendar, getGithubStats } from '@/lib/github-snapshot'
import { getPhase6 } from '@/lib/phase6-server'
import { assetSiteUrl, canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'

export const dynamic = 'force-static'

// Metadata sunucuda sabit TR kalir (getStaticLocale 'tr'); eskiden burada
// `isEn` kosulu hep false oldugu icin EN dalina hic girilmiyordu — olu kod.
export async function generateMetadata(): Promise<Metadata> {
  const title = 'Now — Tarık Eler'
  const desc = 'What I am learning, building, reading and listening to right now.'
  return {
    title,
    description: desc,
    alternates: { canonical: canonicalUrl('/now') },
    openGraph: {
      title,
      description: desc,
      url: canonicalSiteUrl('/now'),
      type: 'website',
      siteName: 'Tarık Eler (Tarnak)',
      images: [{ url: assetSiteUrl('/opengraph-image.png'), width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, images: [assetSiteUrl('/opengraph-image.png')] },
  }
}

export default async function NowPage() {
  const p6 = await getPhase6()
  const now = p6?.now

  /*
    GitHub bloğu build anındaki snapshot'tan gelir (ağ yok, fs yok):
    katkı ısı haritası + depo/yıldız/takipçi sayıları.
  */
  const calendar = getContributionCalendar()
  const stats = getGithubStats()

  return (
    <div className="min-h-screen w-full relative">
      <main id="main" className="w-full">
        {/*
          BAŞLIK AYRI KARTTA (2026-10-30, kullanıcı: "Şu an … yazılar bozuk ve
          ayrı grupta değil, aynı BLOG gibi olmalı"). Eskiden başlık elle
          yazılmış `<h1>` + aynı kartta içerikti. Artık `/blog` düzeni:
          başlık kendi `framed` kartında (`SectionTitle big`, h1), 24 px
          boşluk, içerik ikinci kartta.
        */}
        <Section
          className="flex-col pt-[var(--section-space)]"
          id="now"
          framed
        >
          <FadeUpSection className="mx-auto flex w-full max-w-[var(--content-max)] flex-col items-center text-center">
            <SectionTitle
              title=""
              subTitle=""
              subTitleNode={<Phase6Title value={now?.title} kind="now" />}
              description=""
              icon={<ClockIcon size={36} className="inline-block" />}
              headingLevel="h1"
              big
              tightGap
            />
            {now?.updated
              ? (
                  <p className="mt-3 text-sm text-foreground/60">
                    <Phase6Title labelKey="now.updated" />
                    {' '}
                    {now.updated}
                  </p>
                )
              : null}
          </FadeUpSection>
        </Section>
        <div aria-hidden className="h-[var(--section-gap)]" />
        <Section className="flex-col pb-16 sm:pb-20 lg:pb-24" framed>
          {/*
            2026-12-17 (Boss): giriş paragrafı ve Learning/Building/Reading/
            Listening grupları HERYERDEN kaldırıldı — yalnızca GitHub katkı
            ısı haritası kalır.
          */}
          <FadeUpSection className="mx-auto flex w-full max-w-[var(--content-max)] flex-col gap-6 text-center">
            {/*
              Profil kartı (2026-12-19 Boss onayı): NOW bölümünde, aktivite
              grafiğinin üstünde. Ana sayfadan taşındı. Silmek için bu bloğu
              ve src/components/github-profile-iframe.tsx dosyasını sil.
            */}
            <GithubProfileIframe />
            <div className="w-full rounded-2xl border border-foreground/10 bg-card/40 p-4 sm:p-5">
              <NowGithub calendar={calendar} stats={stats} />
            </div>
          </FadeUpSection>
        </Section>
      </main>
    </div>
  )
}
