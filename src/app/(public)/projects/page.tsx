import type { Metadata } from 'next'
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld'
import { FadeUpSection } from '@/components/fade-up-section'
import { ProjectsGrid } from '@/components/projects/projects-grid'
import { RememberListPath } from '@/components/remember-list-path'
import { FolderIcon, GithubIcon } from '@/components/ui/icons'
import { Section, SectionTitle } from '@/components/ui/section'
import { CRUMBS, resolveCrumbs } from '@/lib/breadcrumb'
import { t } from '@/lib/i18n'
import { getStaticLocalizedContent } from '@/lib/i18n-server'
import { assetSiteUrl, canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'

// 2026-10-03: ISR KALDIRILDI. revalidate=300 incremental cache (KV) her render'da bir OKUMA+YAZMA yapiyordu; Workers Free 10 ms CPU limitinde bu I/O worker'i asiliyordu (/donate 20 sn+ sonsuz timeout, bazen 200). Sayfa artik tam statik: KV yok, render yok. Admin icerik degisikligi deploy ile yayinlanir.
export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'Projects — Tarık Eler (Tarnak)',
  description:
    'Tarık Eler (Tarnak) açık kaynak projeleri: masaüstü uygulamaları, web araçları, tarayıcı eklentileri ve yapay zeka projeleri. Windows, macOS ve Linux için indirilebilir derlemeler.',
  alternates: { canonical: canonicalUrl('/projects') },
  openGraph: {
    title: 'Projects — Tarık Eler (Tarnak)',
    description:
      'Açık kaynak projeler: masaüstü uygulamaları, web araçları, tarayıcı eklentileri ve yapay zeka projeleri.',
    url: canonicalSiteUrl('/projects'),
    type: 'website',
    siteName: 'Tarık Eler (Tarnak)',
    images: [
      {
        url: assetSiteUrl('/opengraph-image.png'),
        width: 1200,
        height: 630,
        alt: 'TARIK ELER',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Projects — Tarık Eler (Tarnak)',
    images: [assetSiteUrl('/opengraph-image.png')],
  },
}

export default async function ProjectsPage() {
  const content = await getStaticLocalizedContent()

  return (
    <div className="min-h-screen w-full relative">
      <RememberListPath path="/projects" />
      <main id="main" className="w-full">
        <BreadcrumbJsonLd items={resolveCrumbs(CRUMBS['/projects'], k => t('tr', k))} />
        {/*
          BAŞLIK AYRI GURUPTA (2026-10-30, kullanıcı: "/projects, /blog,
          /about da /donate gibi SUPPORT gibi ayrı bir grup olsun").
          `/donate` düzeni referans: başlık KENDİ `framed` kartında, içerik
          BAŞKA bir `framed` kartta; aralarındaki boşluk `--section-gap`.
          Önce başlık içerikle aynı karttaydı (kullanıcı "ayrı grup" istedi).
        */}
        <Section className="flex-col pt-28 sm:pt-32" framed>
          <SectionTitle
            title=""
            subTitle={content.projects.subtitle}
            description={content.projects.description}
            icon={<FolderIcon size={36} className="inline-block" />}
            headingLevel="h1"
            big
            tightGap
          />
        </Section>

        <div aria-hidden className="h-[var(--section-gap)]" />

        <Section className="flex-col pb-16 sm:pb-20 lg:pb-24" framed>
          {/* GitHub Projects button */}
          <FadeUpSection className="w-full">
            <div className="mx-auto flex w-full max-w-6xl flex-row flex-wrap items-center justify-center gap-3">
              <a
                href="https://github.com/tarikelertarnak?tab=repositories"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-primary-fg bg-primary px-4 py-2 text-sm font-medium text-primary-fg no-underline transition-colors hover:bg-primary/90"
              >
                {/* GitHub logosu: `text-white` ACIK temada beyaz kalıyordu ve mavi
                zemin üstünde zor okunuyordu. `text-primary-fg` tema ile birlikte
                çözülüyor: açık temada siyah, koyu temada beyaz — buton yazısıyla
                birebir aynı renk. */}
                <GithubIcon size={14} className="shrink-0 text-primary-fg" />
                {content.github.title}
              </a>
            </div>
          </FadeUpSection>
          {/* BOLUM BOSLUGU (2026-10-06): GitHub butonu ile arama kutusu
              arasinda mb-8 (32px) vardi; --section-gap ile esitlendi. */}
          <div aria-hidden className="h-[var(--section-gap)]" />

          <FadeUpSection className="w-full" stagger={0.08}>
            <ProjectsGrid
              projects={content.projects.items}
              githubUsername={content.settings.githubUsername}
              /* 2026-10-07 (kullanıcı): "Projeler sayfasında daha fazlasını
                   göster olmasın, direkt hepsi gözüksün; o olay ana sayfada
                   olsun." → Bu sayfada sayfalama KAPALI, tüm kartlar baştan. */
              paginate={false}
            />
          </FadeUpSection>
        </Section>
      </main>
    </div>
  )
}
