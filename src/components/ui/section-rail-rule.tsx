'use client'

import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { useReducedMotionSafe } from '@/hooks/use-reduced-motion-safe'

/**
 * Bölüm kural çizgisi — Teknik Defter'in tek scroll hareketi.
 *
 * Çizgi görünür alana girince `scaleX 0→1` (400ms, soft-landing eğrisi).
 * `prefers-reduced-motion` açıksa çizgi anında tam genişlikte durur;
 * içerik hiç gizlenmez (baz çizgisi hero'daki gibi statik `--trule`).
 */
export function SectionRailRule({ children }: { children?: ReactNode }) {
  const azalt = useReducedMotionSafe()

  if (azalt) {
    return (
      <div aria-hidden="true" className="section-rail__rule w-full">
        {children}
      </div>
    )
  }

  return (
    <motion.div
      aria-hidden="true"
      className="section-rail__rule w-full"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.9 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
