'use client'

import type { ContactSource } from '@/lib/contact-channels'
import type { CvDoc } from '@/lib/cv'
import { useT } from '@/components/locale-provider'
import { CvPicker } from '@/components/ui/cv-picker'
import { socialIcon } from '@/components/ui/icons'
import { buildContactChannels } from '@/lib/contact-channels'

function MailIcon({ size = 16 }: { size?: number }) {
  return (
<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="1.5"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"
>
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)
}

function PhoneIcon({ size = 16 }: { size?: number }) {
  return (
<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="1.5"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"
>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
)
}

function LocationIcon({ size = 16 }: { size?: number }) {
  return (
<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="1.5"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"
>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)
}

function LinkIcon({ size = 16 }: { size?: number }) {
  return (
<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="1.5"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"
>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.73" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.73" />
  </svg>
)
}

function IconFor(icon: string) {
  switch (icon) {
    case 'email':
      return <MailIcon />
    case 'phone':
      return <PhoneIcon />
    case 'location':
      return <LocationIcon />
    default:
      // Sosyal kanallar `mdi:github` vb. ile gelir — ortak `socialIcon`
      // eşlemesini kullan, yoksa düz link ikonuna düş (bozuk kare ikon YOK).
      return socialIcon(icon, 16) ?? <LinkIcon />
  }
}

/**
 * Now bölümünün en üstündeki İletişim Bilgileri kartı.
 * `content` (ContactSource) sunucudan gelir; kanal listesi
 * `buildContactChannels` ile üretilir, burası yalnızca çizim + tıklama yapar
 * (ağ çağrısı YOK).
 */
export function NowContactChannels({
  content,
  cvs,
}: {
  content: ContactSource
  cvs?: CvDoc[]
}) {
  const { t } = useT()
  const channels = buildContactChannels(content, key => t(key))

  const byKind = Object.groupBy(channels, c => c.kind)

  const renderChannel = (c: (typeof channels)[number]) => (
    <a
      key={c.id}
      href={c.href || '#'}
      target={c.href?.startsWith('http') ? '_blank' : undefined}
      rel={c.href?.startsWith('http') ? 'noopener noreferrer' : undefined}
      className="flex items-center gap-2 rounded-lg border border-foreground/10 px-3 py-2 text-sm text-foreground/80 hover:bg-foreground/5 hover:text-primary transition-colors no-underline"
    >
      {IconFor(c.icon)}
      {/* 2026-12-17 (Boss): etiket SOLDA, değer SAĞDA yaslanır. */}
      <span className="min-w-0 flex-1 truncate text-foreground">{c.label}</span>
      <span className="shrink-0 text-right text-[11px] text-foreground-500">{c.value}</span>
    </a>
  )

  return (
    <div className="w-full rounded-2xl border border-foreground/10 bg-card/40 p-4 sm:p-5">
      {/*
        CV butonu — İletişim Bilgileri kartının üstünde, tam yatay eksende
        (w + justify-center). `CvPicker` dil sayısına göre tek/split ya da
        aramalı combobox çizer; burada yalnızca konumu belirliyoruz.
      */}
      {/* 2026-12-17 (Boss): CV altındaki border-b (hr) kaldırıldı. */}
      {cvs && cvs.length > 0 && (
        <div className="mb-4 flex w-full justify-center">
          <CvPicker cvs={cvs} color="primary" wide />
        </div>
      )}
      <h2 className="text-lg font-semibold mb-2">
        <span className="text-foreground">{t('contact.quickMenu')}</span>
      </h2>
      {byKind.email?.map(renderChannel)}
      {byKind.phone?.map(renderChannel)}
      {byKind.location?.map(renderChannel)}
      {byKind.social?.map(renderChannel)}
    </div>
  )
}
