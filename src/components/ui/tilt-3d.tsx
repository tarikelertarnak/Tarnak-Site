'use client'

import type { ReactNode } from 'react'

interface Tilt3DProps {
  children: ReactNode
  className?: string
  /** @deprecated Kaldırıldı — design-brief.md "Hareket" (2026-12-11 UI eleştirisi): scroll'da yalnızca ayırıcı çizgi `scaleX` genişler; hover'da geometri kaymaz. Bileşen artık düz kapsayıcı; parametreler geriye dönük uyumluluk için yoksayılır. */
  intensity?: number
  /** @deprecated Bkz. `intensity`. */
  perspective?: number
}

/**
 * Eski 3D tilt bileşeni — artık düz kapsayıcı.
 *
 * design-brief hareket kuralı: hover'da metin/geometri kaymaz; 3D tilt slop
 * kabul edildi ve kaldırıldı (2026-12-11 UI eleştirisi). Avatar ve proje
 * kartları düz render edilir; bileşen ileride saatlerce harcandığında silinir.
 */
export function Tilt3D({ children, className }: Tilt3DProps) {
  return <div className={className}>{children}</div>
}
