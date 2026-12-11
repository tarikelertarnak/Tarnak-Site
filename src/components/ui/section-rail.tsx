import type { ReactNode } from 'react'
import { cn } from '@/components/ui/cn'
import { SectionRailRule } from '@/components/ui/section-rail-rule'

/**
 * Teknik Defter bölüm rayı (design-brief.md, 2026-12-10).
 *
 * Dizilim: tam genişlik kural çizgisi → sol meta etiket
 * (`{index} / {label}`) → içerik kolonu. Ana sayfa bölümleri
 * (Hakkımda / Projeler / Blog / İletişim) bu deseni paylaşır; desen
 * `Section` kabuğunun içinde durur, böylece mevcut framed kart,
 * `id` çapası ve boşluk sözleşmesi değişmez.
 *
 * Etiket görseldir (`aria-hidden`): bölümün gerçek başlığı içerik
 * bileşeninin içinde `h2` olarak zaten basılır — tekrar okutulmaz.
 */
export function SectionRail({
  index,
  label,
  children,
  className,
}: {
  /** Mono sıra numarası — örn. "01". */
  index: string
  /** Mono bölüm etiketi — örn. "Hakkımda". */
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div data-section-rail className="w-full">
      <SectionRailRule />
      <div className="mt-4 flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:gap-8">
        <p aria-hidden="true" className="meta-label text-note lg:col-span-3">
          <span className="text-signature">{index}</span>
          {' / '}
          {label}
        </p>
        <div className={cn('min-w-0 lg:col-span-9', className)}>{children}</div>
      </div>
    </div>
  )
}
