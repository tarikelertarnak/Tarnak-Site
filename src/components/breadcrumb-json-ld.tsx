import type { BreadcrumbItem } from '@/lib/breadcrumb'
import { siteUrl } from '@/lib/site-url'

/**
 * BreadcrumbList JSON-LD — SUNUCU component (2575 uyarısı düzeltmesi).
 *
 * 2026-12-17 (Boss): React console'da "Encountered a script tag while
 * rendering a component" uyarısı çıkıyordu. Kök: `BreadcrumbJsonLd`
 * `'use client'` dosyasındaydı; `<script>` istemci hydrate'ında React
 * tarafından çalıştırılmıyor ve uyarı basıyordu. JSON-LD statik SEO
 * verisi olduğu için ayrı, 'use client'siz bir server component'e alındı.
 *
 * Görünen `Breadcrumb` (hook kullanan) hâlâ `breadcrumb.tsx`'te durur.
 */
export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((item, i) => ({
      '@type': 'ListItem',
      'position': i + 1,
      'name': item.label,
      'item': siteUrl(item.href),
    })),
  }
  return (
    <script
      type="application/ld+json"
      // JSON-LD veri bloğu; admin/içerik kaynaklı `<` kaçırılır.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
      }}
    />
  )
}
