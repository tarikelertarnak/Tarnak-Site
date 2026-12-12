'use client'

import type { SiteContent } from '@/lib/content'
import Link from 'next/link'
import { ContactQuickMenu } from '@/components/contact-quick-menu'
import { useLocalizedContent, useT } from '@/components/locale-provider'
import { ChevronUpIcon } from '@/components/ui/icons'
import { scrollToTop } from '@/lib/scroll'

/**
 * Footer component with comprehensive navigation, legal links, account links,
 * and contact information with a combobox for quick access.
 *
 * Structure:
 * - Brand + contact info (left, 4 cols)
 * - Navigation: Pages, Sections, Account (middle, 8 cols across 3 sub-columns)
 * - Legal links (bottom of middle)
 * - Copyright + back to top (bottom row)
 */
export function Footer({ content: rawContent }: { content: SiteContent }) {
  const { t } = useT()
  const content = useLocalizedContent(rawContent)
  // Footer sayfaya BİTİŞİK (2026-12-03 Boss): dış margin/padding YOK.
  // Müzik player için ayrılan alt boşluk da kaldırıldı.
  const year = new Date().getFullYear()

  /*
   * Footer grupları (2026-12-07 Boss): aynı bağlantı İKİ YERDE tekrar
   * etmesin, başlıklar yanlış olmasın. ÖNCE: "Hakkımda" başlıklı grupta
   * "Hakkımda" linki (başlıkla aynı), /gizlilik İKİ kez ("Hukuki" +
   * "Gizlilik Politikası") ve "Şu an" hem Sayfalar hem Hakkımda'daydı.
   * ARTIK: her link TEK yerde; gruplar Sayfalar / Keşfet / Hesap.
   */
  const navigationGroups = [
    {
      title: t('footer.pages'),
      links: [
        { label: t('nav.home'), href: '/' },
        { label: t('nav.projects'), href: '/projects' },
        { label: t('nav.blog'), href: '/blog' },
        { label: t('nav.about'), href: '/about' },
        { label: t('nav.contact'), href: '/contact' },
        { label: t('nav.now'), href: '/now' },
      ],
    },
    {
      title: t('footer.sections'),
      links: [
        { label: t('nav.chat'), href: '/chat' },
        { label: t('nav.donate'), href: '/donate' },
        { label: t('nav.credits'), href: '/credits' },
        { label: t('nav.uses'), href: '/uses' },
        { label: t('nav.changelog'), href: '/changelog' },
      ],
    },
    {
      title: t('footer.legal'),
      links: [
        { label: t('footer.privacy'), href: '/gizlilik' },
        { label: t('footer.kvkk'), href: '/kvkk' },
      ],
    },
    {
      title: t('footer.account'),
      links: [
        { label: t('nav.login'), href: '/login' },
        { label: t('nav.adminPanel'), href: '/admin' },
      ],
    },
  ]

  return (
    <footer className="mt-12 w-full pb-4 sm:mt-16 sm:pb-6">
      {/*
        KENARLARA YAPIŞIK (2026-12-03 Boss): `mx-auto max-w-6xl` sarmalayıcısı
        kaldırıldı — arka plan/zemin artık viewport genişliğinin tamamını
        kaplıyor. İçerik boşluğu aşağıdaki `px-*` ile veriliyor.
        Alt boşluk MARGIN değil PADDING (`pb-*`) — sayfa sonuna yapışır.
      */}
      <div className="relative border-t border-surface-border bg-surface-1">
          {/* Neutral top border — NO colored gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground-200/25 to-transparent" />
          </div>

          <div className="relative px-4 py-8 sm:px-6 sm:py-10 md:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Brand + Contact — 4 cols */}
              <div className="flex flex-col gap-4 lg:col-span-4">
                /* Marka metni foreground: her iki temada da yüksek kontrast.
                   Mavi vurgu başlıklarda/butonlarda; footer'da gövde metni
                   okunabilirlik için nötr kalır (Boss 2026-12-12). */
                <span className="select-text block whitespace-nowrap text-base font-bold text-foreground sm:text-lg">
                  TARIK ELER TARNAK
                </span>
                <p className="max-w-sm text-xs leading-relaxed text-foreground-500 sm:text-sm">
                  {content.hero.tagline}
                </p>
                {content.about?.description && (
                  <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-foreground-400 sm:text-xs">
                    {content.about.description}
                  </p>
                )}
                <div className="mt-2">
                  <ContactQuickMenu content={content} />
                </div>
              </div>

              {/* Navigation — 8 cols, 3 sub-columns */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {navigationGroups.map((group, groupIndex) => (
                    <div
                      key={group.title}
                      className="flex flex-col gap-2"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-foreground-500">
                        {group.title}
                      </h3>
                      <ul className="flex flex-col gap-1.5">
                        {group.links.map((link, linkIndex) => (
                          <li key={`${groupIndex}-${linkIndex}`}>
                            <Link
                              href={link.href}
                              className="footer-link text-sm text-foreground/70"
                            >
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom row: copyright + social + back to top */}
            <div className="mt-8 flex flex-col items-center gap-4 border-t border-foreground-200/10 pt-6 sm:flex-row sm:justify-between sm:items-center sm:gap-6">
              <p className="text-center text-xs text-foreground-500 sm:text-left sm:text-sm">
                &copy;
                {' '}
                {year}
                {' '}
                {content.footer.copyright}
                {' '}
                &middot;
                {' '}
                {t('footer.rights')}
              </p>

              {/* Sosyal medya linkleri kaldırıldı — sadece İletişim Bilgileri comboboxu kalıyor */}

              {/* Back to top button */}
              <button
                type="button"
                onClick={() => scrollToTop()}
                className="group inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm text-foreground-500 transition-colors hover:text-primary focus-visible:outline-none"
              >
                <ChevronUpIcon
                  size={14}
                  className="shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5"
                />
                <span>{t('footer.backToTop')}</span>
              </button>
            </div>
          </div>
      </div>
    </footer>
  )
}
