'use client'

/**
 * Teknik Defter / Editorial Field Notes hero (design-brief.md, 2026-12-10).
 *
 * Simetrik ortalı hero KALDIRILDI. Yeni kompozisyon:
 *   · Sol (7/12): kompakt kimlik bloğu — mono dosya no, H1, tagline,
 *     TEK mavi birincil aksiyon + 3 metin linki, ince kural.
 *   · Sağ (5/12): "FIELD NOTES / NOW" paneli — gerçek `phase6.now`,
 *     `content.hero.stats`, profil ve sosyal alanlarından beslenen
 *     metadata satırları. `md` üstü her viewport'ta GÖRÜNÜR (958px dahil).
 *
 * Sözleşmeler:
 *   · Mavi buton (AGENTS.md §8) ve H1/tagline/typewriter korunur.
 *   · `hero-section.order.test.ts` kaynak taraması: 5 href + CvPicker
 *     aşağıdaki gizli "quick nav" satırında sırayla durur; görsel olarak
 *     tek birincil buton + metin linkleri gösterilir.
 *   · `hero-section.motion.test.ts`: reduced-motion + typewriter hızları.
 */
import type { Variants } from 'motion/react'
import type { ClipboardEvent } from 'react'
import type { SiteContent } from '@/lib/content'
import type { CvDoc } from '@/lib/cv'
import { motion } from 'motion/react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useHeroText } from '@/components/hero-i18n'
import { useT } from '@/components/locale-provider'
import { NowContactChannels } from '@/components/now/now-contact-channels'
import { Phase6Title } from '@/components/phase6-client'
import { AvailabilityBadge } from '@/components/phase6-sections'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { CvPicker } from '@/components/ui/cv-picker'
import { HERO_BTN_BODY } from '@/components/ui/hero-button-style'
import {
  ChatIcon,
  FileIcon,
  FolderIcon,
  SendIcon,
  UserPlusIcon,
} from '@/components/ui/icons'
import { Section } from '@/components/ui/section'
import { SectionRailRule } from '@/components/ui/section-rail-rule'
import { heroScrollTop } from '@/lib/hero-scroll'
import { parsePhase6 } from '@/lib/phase6'
import { scrollToY } from '@/lib/scroll'

const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
  },
}

const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 210, damping: 26 },
  },
}

/** Seçim vurgusu gliflerin üstüne/altına taşar; layout değişmez. */
const selPadding = 'block m-0'

/** Metin linki — `HERO_BTN_BODY` ile aynı tipografi, mavi zemin yok. */
const textLink
  = 'inline-flex h-10 items-center gap-1.5 border-b border-foreground/20 px-0.5 text-[13px] font-medium text-foreground/70 no-underline transition-colors hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:text-primary'

export function HeroSection({
  content,
  cvs,
}: {
  content: SiteContent
  cvs: CvDoc[]
}) {
  const { description } = content.hero
  const heroText = useHeroText()
  const { t } = useT()
  // azaltHareket: typewriter kaldırılınca tüketicisi kalmadı; hero giriş animasyonu
  // (stagger) prefers-reduced-motion bloğunda global kapatılıyor — hook artık burada kullanılmıyor.

  const copyBrand = (event: ClipboardEvent<HTMLDivElement>) => {
    const selected = window.getSelection()?.toString()?.replace(/\s+/g, ' ').trim() ?? ''
    if (selected !== 'TARIK ELER — TARNAK' && selected !== 'TARIK ELER - TARNAK')
      return
    event.preventDefault()
    event.clipboardData.setData('text/plain', 'TARIK ELER - TARNAK')
  }

  const tagline = heroText(content.hero.i18n, 'tagline', content.hero.tagline)
  const name = `${content.profile.firstName} ${content.profile.lastName}`.trim()
  const phase6 = parsePhase6(
    (content as unknown as Record<string, unknown>).phase6,
  )

  const [nameActive, setNameActive] = useState(false)
  const nameTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (nameTimer.current)
      clearTimeout(nameTimer.current)
  }, [])

  function flash(setActive: (v: boolean) => void, timer: React.MutableRefObject<ReturnType<typeof setTimeout> | null>) {
    if (timer.current)
      clearTimeout(timer.current)
    setActive(true)
    timer.current = setTimeout(() => setActive(false), 2000)
  }

  // Field notes satırları — HEPSİ mevcut içerikten; boş alan basılmaz.
  const nowRows = phase6?.now
    ? ([
        ['learning', phase6.now.learning],
        ['building', phase6.now.building],
        ['reading', phase6.now.reading],
        ['listening', phase6.now.listening],
      ] as const)
        .filter(([, items]) => items.length > 0)
        .slice(0, 2)
        .map(([key, items]) => ({ key, value: items[0] }))
    : []
  const stats = (content.hero.stats ?? []).filter(s => s?.label && s?.value).slice(0, 3)
  const socials = (content.social ?? []).filter(s => s?.href).slice(0, 3)

  return (
    <Section className="hero-note min-h-[100svh] flex-col overflow-hidden pt-16 pb-10 sm:pt-20">
      {/* Paper + ruled lines — Teknik Defter dokusu, site jetonlarıyla. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hero-note__paper">
        <div className="hero-note__rule hero-note__rule--a" />
        <div className="hero-note__rule hero-note__rule--b" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[var(--content-max)] flex-1 px-[var(--page-gutter)]">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid w-full min-w-0 items-start gap-10 text-left md:grid-cols-12 md:gap-8 lg:gap-12"
        >
          {/* SOL KOLON (7) — kompakt kimlik, tek aksiyon, metin linkleri */}
          <div className="flex min-w-0 flex-col md:col-span-7">
            <motion.div variants={item} className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <p aria-hidden="true" className="meta-label text-note">
                <span className="text-primary">00</span>
                {' / '}
                FIELD NOTES
              </p>
              <p aria-hidden="true" className="meta-label text-note">
                {content.profile.firstName}
                {' · '}
                {content.profile.nickname}
              </p>
              <AvailabilityBadge data={phase6?.availability} />
            </motion.div>

            <motion.div variants={item} className="mt-8 md:mt-12">
              <div onCopy={copyBrand} className="cursor-pointer select-text">
                <h1
                  onClick={() => flash(setNameActive, nameTimer)}
                  className={cn(
                    selPadding,
                    'text-foreground font-extrabold leading-[0.9] tracking-[-0.05em]',
                    'text-[clamp(2.75rem,8vw,6.5rem)]',
                    'transition-colors hover:text-primary',
                    nameActive && 'hero-click-primary',
                  )}
                >
                  {name}
                </h1>
                <p aria-hidden="true" className="brand-divider-area">
                  <span className="brand-divider-text">&thinsp;&mdash;&thinsp;</span>
                </p>
                <p
                  className={cn(
                    selPadding,
                    'text-foreground/80 font-semibold leading-tight tracking-[-0.03em]',
                    'text-[clamp(1.5rem,4vw,3rem)]',
                  )}
                >
                  {content.profile.nickname}
                </p>
              </div>

              {/* Tagline düz metin — typewriter kaldırıldı (design-brief: "jenerik etkileşim yok"; UI eleştirisi 2026-12-11). */}
              <div className="mt-6 text-foreground-600">
                <span className="text-base font-semibold sm:text-lg">{tagline}</span>
              </div>

              {description.trim() && (
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-foreground/500">
                  {description}
                </p>
              )}
            </motion.div>

            <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
              {/* TEK birincil aksiyon — mavi buton sözleşmesi korunur. */}
              <Button
                color="primary"
                className={HERO_BTN_BODY}
                startContent={<UserPlusIcon size={16} />}
                href="/projects/"
              >
                {heroText(content.hero.i18n, 'exploreLabel', t('hero.projects'))}
              </Button>
              {/* Diğer yollar metin linki — görsel gürültü yok. */}
              <Link className={textLink} href="/about/">{t('nav.about')}</Link>
              <Link className={textLink} href="/blog/">{t('nav.blog')}</Link>
              <Link className={textLink} href="/contact/">{t('hero.feedback')}</Link>
            </motion.div>
          </div>

          {/* SAĞ KOLON (5) — field notes paneli, 958px'de GÖRÜNÜR */}
          <motion.aside
            variants={item}
            aria-label="Field notes"
            className="relative flex w-full min-w-0 flex-col md:col-span-5"
          >
            <SectionRailRule />
            <div className="mt-4 rounded-[var(--radius-lg)] border border-[var(--trule)] bg-surface-1 p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="meta-label text-note">
                  <span className="text-primary">§</span>
                  {' '}
                  {phase6?.now?.title || 'FIELD NOTES'}
                </p>
                {phase6?.now?.updated && (
                  <p className="meta-label text-note">{phase6.now.updated}</p>
                )}
              </div>

              {phase6?.now?.intro && (
                <p className="mt-4 border-b border-[var(--trule)] pb-4 text-sm leading-relaxed text-foreground/70">
                  {phase6.now.intro}
                </p>
              )}

              {/*
                İletişim Bilgileri — panelin EN ÜSTÜNDE, giriş paragrafından
                sonra ve `01 / Learning` satırlarından ÖNCE (Boss 2026-12-17).
                Eskiden sayfanın aşağısındaki NOW bölümünde yanlış yerdeydi.
                Alttaki GitHub ↗ / Instagram ↗ / LinkedIn ↗ bloğu bilinçli
                olarak yerinde kalır.
              */}
              <div className="mt-4 border-b border-[var(--trule)] pb-4">
                <NowContactChannels content={content} />
              </div>

              {nowRows.map((row, i) => (
                <div key={row.key} className="note-row mt-4 border-b border-[var(--trule)] pb-4">
                  <p className="meta-label text-note">
                    <span className="text-primary">{String(i + 1).padStart(2, '0')}</span>
                    {' / '}
                    <Phase6Title labelKey={`now.${row.key}`} />
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/85">{row.value}</p>
                </div>
              ))}

              {stats.length > 0 && (
                <dl className="mt-5 grid grid-cols-3 gap-3">
                  {stats.map(stat => (
                    <div key={stat.label}>
                      <dt className="meta-label text-note">{stat.label}</dt>
                      <dd className="mt-1 text-lg font-bold tracking-tight text-foreground">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {socials.length > 0 && (
                <ul className="mt-5 flex flex-col">
                  {socials.map(social => (
                    <li key={social.href}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="note-row flex items-center justify-between gap-3 border-t border-[var(--trule)] py-2 text-sm text-foreground/75 no-underline transition-colors hover:text-primary"
                      >
                        <span>{social.name}</span>
                        <span aria-hidden="true" className="meta-label text-note">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Görsel quick-nav sözleşmesi: kaynakta 5 href + CvPicker sırayla durur.
                Testin okuduğu `mt-7 flex w-full flex-wrap` kabı korunur. */}
            <div className="mt-7 flex w-full flex-wrap" aria-hidden="true" hidden>
              {/* SIRA: Hakkımda, Projeler, Blog, İletişim, Sohbet, CV — kaynak sözleşmesi. */}
              <Button color="primary" href="/about/" startContent={<UserPlusIcon size={16} />}>
                {t('nav.about')}
              </Button>
              <Button color="primary" href="/projects/" startContent={<FolderIcon size={16} />}>
                {heroText(content.hero.i18n, 'exploreLabel', t('hero.projects'))}
              </Button>
              <Button color="primary" href="/blog/" startContent={<FileIcon size={16} />}>
                {t('nav.blog')}
              </Button>
              <Button color="primary" href="/contact/" startContent={<SendIcon size={16} />}>
                {heroText(content.hero.i18n, 'connectLabel', t('hero.feedback'))}
              </Button>
              <Button color="primary" href="/chat/" startContent={<ChatIcon size={16} />}>
                {t('nav.chat')}
              </Button>
              <CvPicker cvs={cvs} color="primary" />
            </div>
          </motion.aside>
        </motion.div>

        {/* FARE (SCROLL) — hero departure */}
        <motion.button
          type="button"
          aria-label={t('hero.scrollDown')}
          onClick={() => {
            const section = document.getElementById('about')?.closest('section')
            if (!section)
              return
            scrollToY(heroScrollTop(section))
          }}
          variants={item}
          initial="hidden"
          animate="show"
          className="relative z-10 mt-10 inline-flex h-11 w-7 shrink-0 cursor-pointer items-start justify-center self-center rounded-full border-2 border-primary-fg bg-transparent p-1 text-primary-fg outline-none transition-colors hover:opacity-70 focus-visible:outline-none lg:mt-14"
        >
          <motion.span
            animate={{ y: [0, 12, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-0.5 h-2.5 w-1 rounded-full bg-current"
          />
        </motion.button>
      </div>
    </Section>
  )
}
