import React from 'react'
import { cn } from '@/components/ui/cn'

interface SectionProps {
  'children': React.ReactNode
  'className'?: string
  'id'?: string
  /** Group content into a single rounded wrapping box (Blog/Projects style). */
  'framed'?: boolean
  /** Erişilebilir bölüm adı; verilirse <section aria-label> basılır. */
  'aria-label'?: string
}

export const Section = React.forwardRef<HTMLDivElement, SectionProps>(
  ({ children, className, id, framed, 'aria-label': ariaLabel }: SectionProps, ref) => {
    return (
      <section
        ref={ref}
        aria-label={ariaLabel}
        className={cn(
          'relative flex w-full items-center justify-center px-4 sm:px-6 md:px-8 lg:px-12 xl:px-0',
          className,
        )}
      >
        <div id={id} className="absolute -top-20 sm:-top-24" />
        {framed
          ? (
              // DIŞ GRUP (surface-1): `bg-surface-1` kartın (`bg-background` =
              // surface-2) İÇİNDE koyu temada koyu, açık temada gri. Once
              // ikisi de `bg-background` idi → konteyner ve kart birebir aynı
              // renkte, hover olmadan sıfır ayrışma (2026-10-05).
              <div className="w-full max-w-6xl rounded-xl border border-surface-border bg-surface-1 p-4 sm:p-6 lg:p-10">
                {children}
              </div>
            )
          : (
              children
            )}
      </section>
    )
  },
)
Section.displayName = 'Section'

/**
 * Başlığın alt boşluğunu kapatır (2026-10-06).
 *
 * Kullanıcı kuralı: "başlık ile butonlar arasındaki boşluk, butonlar
 * ile içerik arasındaki boşlukla AYNI olsun". `SectionTitle` kendi
 * `pb-8 sm:pb-10 lg:pb-12` alt boşluğunu getiriyor; bölüm butonu
 * `--section-gap` ile ayırıyorsa bu ikinci bir boşluk kaynağı olur
 * (ölçülen: başlık→buton 48px, buton→içerik 24px — 24px dengesizlik).
 *
 * `tightGap` verilirse alt boşluk sıfırlanır; boşluk tek kaynaktan gelir.
 */
export function SectionTitle({
  title,
  subTitle,
  subTitleNode,
  description,
  icon,
  big = false,
  headingLevel = 'h2',
  tightGap = false,
  headingId,
}: {
  title: string
  subTitle: string
  /**
   * `big` başlık için ReactNode alternatifi (2026-10-30).
   *
   * Neden: hukuki sayfaların başlığı İSTEMCİDE çözülüyor (`LegalTitle` —
   * dil değişince güncellensin diye). `subTitle` string olduğu için node
   * geçirilemiyordu; bu alan yalnız `big` modda `subTitle` yerine basılır.
   */
  subTitleNode?: React.ReactNode
  description: string
  icon?: React.ReactNode
  /**
   * big: instead of a small gradient tag + large title, render the subtitle as one big blue
   * underlined title (tasarimcidayi style). The title is hidden.
   */
  big?: boolean
  /**
   * Baslik seviyesi. Varsayilan 'h2' — hicbir sayfada h1'i degistirmez.
   *
   * 2026-10-04 (SEO): /blog, /projects, /credits, /donate, /github sayfalari
   * sayfa basligini bu bilesen ile basiyordu ve bilesen hep <h2> uretiyordu;
   * sonuc olarak bu bes sayfada hic <h1> yoktu. Arama motorlari sayfanin
   * konusunu <h1>'den okur, o yuzden bu sayfalarda konu basligi <h1> olmali.
   * `headingLevel` verilmeden hicbir yerde davranis degismez.
   */
  headingLevel?: 'h1' | 'h2'
  /** Alt boşluğu kapat (bölüm `--section-gap` ile ayırıyorsa). */
  tightGap?: boolean
  /** Başlık id'si — çevreleyen Section'ın aria-labelledby değeri olabilir. */
  headingId?: string
}) {
  // Dinamik etiket adi: JSX'te <Heading> yazilamaz, bu yuzden kucuk bir
  // degiskenle cozuluyor. `h2` default oldugu icin mevcut kullanim degismez.
  const Heading = headingLevel
  const gap = tightGap ? '!pb-0' : ''

  if (big) {
    return (
      <div className={cn('flex flex-col items-center justify-center text-center', 'pb-8 sm:pb-10 lg:pb-12', gap)}>
        <Heading
          id={headingId}
          className={cn(
          'inline-flex items-center gap-4 border-b-4 border-primary pb-3 text-3xl font-black uppercase tracking-tight text-primary sm:text-4xl lg:text-5xl',
          // `tightGap`: başlığın kendi alt çizgi dolgusu da boşluğa dahil
          // edilmesin — ölçülen 48px = sarmalayıcı 0 + başlık `pb-3`(12px)
          // + Section `pt` payı. Boşluk tek kaynaktan gelmeli.
          tightGap && '!pb-0',
        )}
        >
          {icon}
          {subTitleNode ?? subTitle}
        </Heading>
        {description && (
          <p className="mt-4 text-foreground-500 text-sm sm:text-base max-w-md lg:max-w-lg">{description}</p>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col items-center justify-center space-y-1.5 sm:space-y-2 text-center', 'pb-8 sm:pb-10 lg:pb-12', gap)}>
      {/* İmza rengi mono etiket — gradient slop kaldırıldı (design-brief: "sarı-yeşil gradient yok"). */}
      <p className="font-mono text-[var(--text-meta)] uppercase tracking-[var(--tracking-meta)] text-signature">
        {subTitle}
      </p>
      <Heading id={headingId} className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">{title}</Heading>
      <p className="text-foreground-500 text-sm sm:text-base max-w-md lg:max-w-lg">{description}</p>
    </div>
  )
}
