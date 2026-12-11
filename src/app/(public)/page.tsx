import type { Metadata } from 'next'

import { Footer } from '@/components/footer'
import { NowGithub } from '@/components/now/now-github'
import { Phase6EmptyI18n, Phase6Title } from '@/components/phase6-client'
import {
  ServicesSection,
  TestimonialsSection,
} from '@/components/phase6-sections'
import { AboutSection } from '@/components/sections/about-section'
import { BlogSection } from '@/components/sections/blog-section'
import { ContactSection } from '@/components/sections/contact-section'
import { HeroSection } from '@/components/sections/hero-section'
import { ProjectsSection } from '@/components/sections/projects-section'
import { ChevronRightIcon, ClockIcon } from '@/components/ui/icons'
import { Section, SectionTitle } from '@/components/ui/section'
import { SectionRail } from '@/components/ui/section-rail'
import { VideosSection } from '@/components/videos-section'
import { getPosts } from '@/lib/blog'
import { getCvs } from '@/lib/cv'
import { getContributionCalendar, getGithubStats } from '@/lib/github-snapshot'
import { getStaticLocale, getStaticLocalizedContent } from '@/lib/i18n-server'
import { parsePhase6 } from '@/lib/phase6'
import { canonicalSiteUrl } from '@/lib/site-url'
import { kanalVideolari } from '@/lib/youtube'

/**
 * 2026-10-02 Cloudflare 1102 fix: prerender at build time and serve from the
 * Pages CDN. Without this the route stays dynamic (cookies()/headers() via
 * getLocale), every request full-SSRs a 13 MB handler, and the 10 ms Workers
 * Free CPU budget is blown -> intermittent 503.
 */
export const dynamic = 'force-static'

export const metadata: Metadata = {
  description: 'Tarık Eler (Tarnak) — web developer ve içerik üretici. Next.js, TypeScript ve yapay zeka ile modern web projeleri geliştiriyorum.',
}

export default async function Page() {
  const locale = await getStaticLocale()
  const content = await getStaticLocalizedContent()
  const posts = await getPosts(locale)
  const cvs = await getCvs()
  // NOW GitHub bloğu — /now ile aynı build-time snapshot (ağ çağrısı YOK).
  const calendar = getContributionCalendar()
  const stats = getGithubStats()
  // Ek bölümler — hizmetler + referanslar (içerik boşsa render edilmez)
  const phase6 = parsePhase6(
    (content as unknown as Record<string, unknown>).phase6,
  )
  const hizmetler = phase6?.services?.items.filter(i => i.title) ?? []
  const referanslar = phase6?.testimonials?.items.filter(i => i.quote) ?? []
  // YouTube videoları. Kanal ID boşsa veya besleme hata
  // verirse boş dizi döner ve bölüm render edilmez (kullanıcı kuralı).
  const videolar = await kanalVideolari(
    phase6?.videos?.channelId,
    phase6?.videos?.maxItems ?? 4,
  )

  // JSON-LD WebSite — origin TEK kaynaktan (site-url.ts); kendi domain sameAs
  // veya alternateName olarak tekrar edilmez.
  const siteName = 'Tarık Eler (Tarnak)'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    'name': siteName,
    'alternateName': [
      'Tarnak',
      'Tarık Eler',
      'Tarik Eler',
      'Tarık Eler Tarnak',
    ],
    'url': canonicalSiteUrl('/'),
    'inLanguage': 'tr',
    'publisher': {
      '@type': 'Person',
      'name': 'Tarık Eler (Tarnak)',
      'url': canonicalSiteUrl('/'),
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <div className="min-h-screen w-full relative">
        <main id="main" className="w-full">
          <HeroSection content={content} cvs={cvs} />
          <AboutSection content={content} cvs={cvs} vcard={phase6?.vcard} />

          {/*
            NOW — HAKKIMDA'dan hemen sonra (2026-12-07 Boss).
            Başlık HAKKIMDA/PROJELER/BLOG/İLETİŞİM ile aynı dil: SectionTitle
            big (mavi, altı çizili, ikonlu). İçerik /now sayfasıyla BİREBİR:
            giriş + öğrenilen/üstünde çalışılan/takip edilen grupları + /now
            bağlantısı. Veri boşsa render edilmez (içerik uydurma YOK).
          */}
          {phase6?.now?.title && (
            <>
              <div aria-hidden className="h-[var(--section-gap)]" />
              {/*
                TEK GRUP (2026-12-08 Boss): NOW iki ayrı framed karttı; HAKKIMDA
                gibi başlık + buton + içerik TEK kartın içinde, aralarında
                `--section-gap` boşluk var. "Daha Fazlası" başlığın ALTINDA,
                içerikten ÖNCE; "Son güncelleme" butonun yanında durur.
              */}
              <Section
                id="now"
                className="flex-col pt-[var(--section-space)]"
                framed
                aria-label="Şu an"
              >
                <SectionRail index="01·5" label={phase6.now.title}>
                  <div className="flex w-full flex-col items-start">
                    <SectionTitle
                      title=""
                      subTitle=""
                      subTitleNode={<Phase6Title value={phase6.now.title} kind="now" />}
                      description=""
                      icon={<ClockIcon size={36} className="inline-block" />}
                      headingLevel="h2"
                      big
                      tightGap
                    />
                    <div aria-hidden className="h-[var(--section-gap)]" />
                    <div className="flex w-full flex-wrap items-center justify-start gap-3">
                      <a
                        href="/now"
                        className="inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-primary-fg bg-primary px-4 text-[13px] font-medium text-primary-fg no-underline transition-colors hover:bg-primary/90"
                      >
                        Daha Fazlası
                        <ChevronRightIcon size={15} className="shrink-0" />
                      </a>
                      {phase6.now.updated
                        ? (
                            <p className="text-sm text-foreground/60">
                              <Phase6Title labelKey="now.updated" />
                              {' '}
                              {phase6.now.updated}
                            </p>
                          )
                        : null}
                    </div>
                    <div aria-hidden className="h-[var(--section-gap)]" />
                    <div className="flex w-full flex-col gap-5">
                      {phase6.now.intro
                        ? <p className="text-sm text-foreground/80 sm:text-base">{phase6.now.intro}</p>
                        : null}
                      {/* GitHub bloğu — /now sayfasıyla BİREBİR (build snapshot). */}
                      <div className="w-full rounded-2xl border border-foreground/10 bg-card/40 p-4 sm:p-5">
                        <NowGithub calendar={calendar} stats={stats} />
                      </div>
                      {([
                        ['learning', phase6.now.learning],
                        ['building', phase6.now.building],
                        ['reading', phase6.now.reading],
                        ['listening', phase6.now.listening],
                      ] as const).filter(([, items]) => items.length > 0).length === 0
                        ? <Phase6EmptyI18n kind="now" />
                        : (
                            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                              {([
                                ['learning', phase6.now.learning],
                                ['building', phase6.now.building],
                                ['reading', phase6.now.reading],
                                ['listening', phase6.now.listening],
                              ] as const).filter(([, items]) => items.length > 0).map(([key, items]) => (
                                <div key={key} className="flex flex-col gap-3">
                                  <h3 className="text-lg font-semibold">
                                    <Phase6Title labelKey={`now.${key}`} />
                                  </h3>
                                  <ul className="flex flex-col gap-2">
                                    {items.map((item, i) => (
                                      <li key={i} className="rounded-xl border border-foreground/10 bg-card/40 p-3 text-sm text-foreground/80">
                                        {item}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                    </div>
                  </div>
                </SectionRail>
              </Section>
            </>
          )}

          <ProjectsSection
            content={content}
            githubUsername={content.settings.githubUsername}
          />
          <BlogSection posts={posts} />

          {/* Ek bölümler — hizmetler + referanslar. Boşsa HİÇ render edilmez. */}
          {hizmetler.length > 0 && (
            <>
              <div aria-hidden className="h-[var(--section-gap)]" />
              <Section className="flex-col pb-0">
                <ServicesSection
                  title={phase6?.services?.title}
                  description={phase6?.services?.description}
                  items={hizmetler}
                  ctaLabel="Teklif al"
                  ctaHref="/contact/"
                />
              </Section>
            </>
          )}

          {referanslar.length > 0 && (
            <>
              <div aria-hidden className="h-[var(--section-gap)]" />
              <Section className="flex-col pb-0">
                <TestimonialsSection
                  title={phase6?.testimonials?.title}
                  items={referanslar}
                />
              </Section>
            </>
          )}
          {videolar.length > 0 && (
            <>
              <div aria-hidden className="h-[var(--section-gap)]" />
              <Section className="flex-col pb-0">
                <VideosSection
                  videolar={videolar}
                  baslik={phase6?.videos?.title}
                />
              </Section>
            </>
          )}
          <ContactSection content={content} />
        </main>
        <Footer content={content} />
      </div>
    </>
  )
}
