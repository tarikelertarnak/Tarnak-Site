import type { ReactNode } from 'react'

/**
 * Bölüm sarmalayıcısı.
 *
 * 2026-12-17 (Boss): `{index} / {label}` meta etiketi VE üstteki kural
 * çizgisi (hr) her yerden kaldırıldı. Bileşen yalnızca içeriği tam genişlikte
 * taşır; `Section` kabuğunun `id` çapası ve boşluk sözleşmesi korunur.
 */
export function SectionRail({ children }: { children: ReactNode }) {
  return <div className="w-full">{children}</div>
}
