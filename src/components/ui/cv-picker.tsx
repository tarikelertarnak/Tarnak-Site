'use client'

import type { ButtonProps } from '@/components/ui/button'
import type { CvDoc } from '@/lib/cv'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocale, useT } from '@/components/locale-provider'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { ChevronDownIcon, DownloadIcon, EyeIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { SplitButton } from '@/components/ui/split-button'

/**
 * CV seçici — aramalı (search) combobox.
 *
 * Sıralama: geçerli sayfa dili en üstte "önerilen" olarak, kalanı DB `sort_order`.
 * Tek kayıt varsa combobox gereksiz — düz İndir / Görüntüle butonları.
 *
 * `ponytail: getCvs() 5 dk cache'li — dil değişimi sıralamayı etkiler, veriyi
 * değil; bir yenileme gerekirse CV_CACHE_TTL_MS düşürülebilir.`
 */
export function CvPicker({
  cvs,
  wide = false,
  ...rest
}: { cvs: CvDoc[], wide?: boolean } & Omit<ButtonProps, 'href' | 'onClick' | 'children'>) {
  const { t } = useT()
  const { locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open)
      return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // Geçerli sayfa dili en üstte; geri kalanı DB'nin verdiği sırada.
  const ordered = useMemo(
    () => [...cvs].sort((a, b) => Number(b.lang === locale) - Number(a.lang === locale)),
    [cvs, locale],
  )
  const needle = q.trim().toLowerCase()
  const filtered = needle
    ? ordered.filter(c =>
        c.label.toLowerCase().includes(needle) || c.lang.toLowerCase().includes(needle))
    : ordered

  const label = t('about.cvView')

  if (cvs.length <= 1) {
    const href = cvs[0]?.href ?? '/cv/tarikeler-cv.pdf'
    /*
      Tek kayit -> birlesik (split) buton: [goz ikonu CV] | [indir].
      Geometrinin TEK sahibi `SplitButton` (bkz. split-button.tsx). Burada
      elle `<div>` + iki `<Button>` yazmak yazildi ve sonuc bozuk oldu:
      LobeButton her parcaya kendi `rounded-lg`/padding'ini dayatiyor, iki
      parca arasında catlak ve yuvarlak ic koseler kaliyordu. Artik
      parcalar sade `<a>` — indirme `download` ozniteligi aynen korunuyor;
      görüntüleme YENI SEKMEDE ACILMAZ (`target` yok, aynı sekme).
      Ikon once, sonra yazi (kullanici istegi): goz simgesi "CV" kelimesinin
      SOLUNDA.
    */
    return (
      <SplitButton
        className={wide ? 'w-full' : undefined}
        parts={[
          {
            href,
            children: (
              <>
                <EyeIcon size={16} />
                CV
              </>
            ),
          },
          {
            href,
            'download': true,
            'aria-label': t('about.cvDownload'),
            'className': 'relative hover:ring-2 hover:ring-primary-fg hover:ring-inset',
            'children': <DownloadIcon size={16} />,
          },
        ]}
      />
    )
  }

  return (
    <div ref={rootRef} className={cn('relative flex flex-row', wide && 'w-full')}>
      <Button
        {...rest}
        onClick={() => setOpen(o => !o)}
        startContent={rest.startContent ?? <EyeIcon size={18} />}
        endContent={<ChevronDownIcon size={14} />}
        aria-expanded={open}
        className={cn(rest.className, wide && 'w-full justify-center')}
      >
        {label}
      </Button>
      {open && (
        <div className="absolute right-0 top-12 z-30 w-64 overflow-hidden rounded-[var(--radius-md)] border border-surface-border bg-surface-1 shadow-none">
          <div className="border-b border-surface-border p-2">
            <Input
              value={q}
              onValueChange={setQ}
              placeholder={t('about.cvSearch')}
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.map(c => (
              <div
                key={c.id}
                className="flex w-full items-center gap-1 rounded-lg transition-colors hover:bg-primary/10"
              >
                <a
                  href={c.href}
                  onClick={() => setOpen(false)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-foreground/80 no-underline transition-colors hover:text-primary"
                >
                  <EyeIcon size={14} className="shrink-0 opacity-60" />
                  <span className="truncate">{c.label}</span>
                </a>
                <a
                  href={c.href}
                  download
                  aria-label={t('about.cvDownload')}
                  onClick={() => setOpen(false)}
                  className="mr-1 flex size-7 shrink-0 items-center justify-center rounded-full text-foreground/60 no-underline transition-all hover:bg-primary/10 hover:text-primary hover:ring-2 hover:ring-primary"
                >
                  <DownloadIcon size={14} />
                </a>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="px-2.5 py-3 text-center text-xs text-foreground/50">
                {t('projects.noResultsShort')}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
