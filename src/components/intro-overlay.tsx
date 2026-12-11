'use client'

/**
 * Açılış "yükleme ekranı" → nav markasına yanaşma (2026-12-08, kullanıcı isteği).
 *
 *   1. Tüm ekranı kaplayan katman açılır; ortada "Hi, I'm TARIK ELER - TARNAK"
 *      yazısı daktilo gibi yazılır.
 *   2. "Hi, I'm " bölümü söner; yalnızca MARKA Küçülerek nav'daki
 *      "TARIK ELER - TARNAK" yazısının tam merkezine oturur (ölçüm canlı DOM'dan).
 *   3. Katman tamamen kaybolur; gerçek nav markası görünür.
 *
 * Yalnızca ana sayfanın ilk yüklemesinde, bir kez çalışır.
 */
import { motion } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotionSafe } from '@/hooks/use-reduced-motion-safe'

const BRAND = 'TARIK ELER - TARNAK'
const PREFIX = 'Hi, I\'m '
const GREETING = PREFIX + BRAND

type Phase = 'idle' | 'in' | 'dock' | 'out' | 'gone'

export function IntroOverlay() {
  const pathname = usePathname()
  const reduce = useReducedMotionSafe()
  const brandRef = useRef<HTMLSpanElement>(null)
  const played = useRef(false)
  const [typed, setTyped] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [dock, setDock] = useState<{ x: number, y: number, scale: number } | null>(null)

  const isHome = pathname === '/'

  // Daktilo + faz geçişleri — yalnızca ilk ana sayfa yüklemesi.
  // Guard YALNIZCA animasyon bitince kurulur: StrictMode ilk mount'ta
  // cleanup yapar, ikinci mount aynı efekti yeniden kurar — başta guard
  // kurulsaydı ikinci montajı da engeller ve yazı hiç yazılmazdı (ölçüldü).
  useEffect(() => {
    if (!isHome || played.current)
      return
    setPhase('in')

    if (reduce) {
      setTyped(GREETING)
      const t1 = window.setTimeout(() => setPhase('out'), 600)
      const t2 = window.setTimeout(() => {
        played.current = true
        setPhase('gone')
      }, 1000)
      return () => {
        window.clearTimeout(t1)
        window.clearTimeout(t2)
      }
    }

    let i = 0
    let dockTimer = 0
    const typer = window.setInterval(() => {
      i += 1
      setTyped(GREETING.slice(0, i))
      if (i >= GREETING.length) {
        window.clearInterval(typer)
        dockTimer = window.setTimeout(() => setPhase('dock'), 700)
      }
    }, 55)

    return () => {
      window.clearInterval(typer)
      window.clearTimeout(dockTimer)
    }
  }, [isHome, reduce])

  // Hedefi ölç: overlay'deki MARKA'nın merkezini nav markasının merkezine taşı,
  // genişliğe göre ölçekle. "Hi, I'm " bu ölçüme girmez (söner).
  useEffect(() => {
    if (phase !== 'dock')
      return
    const el = brandRef.current
    const target = document.querySelector<HTMLElement>('[data-brand-text]')
    if (!el || !target) {
      setPhase('out')
      return
    }
    const from = el.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    if (from.width === 0 || to.width === 0) {
      setPhase('out')
      return
    }
    setDock({
      x: (to.left + to.width / 2) - (from.left + from.width / 2),
      y: (to.top + to.height / 2) - (from.top + from.height / 2),
      scale: Math.min(1, Math.max(0.1, to.width / from.width)),
    })
  }, [phase])

  // Yanaşma bitince katmanı söndür, sonra kaldır.
  useEffect(() => {
    if (phase !== 'dock' || !dock)
      return
    const t = window.setTimeout(() => setPhase('out'), 780)
    return () => window.clearTimeout(t)
  }, [phase, dock])

  useEffect(() => {
    if (phase !== 'out')
      return
    const t = window.setTimeout(() => {
      played.current = true
      setPhase('gone')
    }, 420)
    return () => window.clearTimeout(t)
  }, [phase])

  if (!isHome || phase === 'idle' || phase === 'gone')
    return null

  const docking = phase === 'dock' || phase === 'out'

  return (
    <motion.div
      data-intro-overlay
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--tbg)]"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'out' ? 0 : 1 }}
      transition={{ duration: phase === 'out' ? 0.42 : 0.2, ease: 'easeInOut' }}
    >
      <div className="flex max-w-[94vw] items-baseline justify-center whitespace-nowrap px-4 text-4xl font-black tracking-tighter text-foreground sm:text-6xl md:text-7xl">
        <motion.span
          data-intro-prefix
          className="inline-block"
          animate={{ opacity: docking ? 0 : 1 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        >
          {typed.slice(0, PREFIX.length)}
        </motion.span>
        <motion.span
          ref={brandRef}
          data-intro-brand
          className="inline-block"
          animate={dock ? { x: dock.x, y: dock.y, scale: dock.scale } : { x: 0, y: 0, scale: 1 }}
          transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        >
          {typed.slice(PREFIX.length)}
        </motion.span>
      </div>
    </motion.div>
  )
}
