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
// Boss 2026-12-12: `I'mTARIK` görünüyordu — daktila yazarken prefix ile marka
// ayrı span'larda olduğu için görsel boşluk kalıyordu. Boşluğu PREFIX'e değil
// ayrı bir görünür karaktere taşıyoruz ki slice sınırları net olsun.
const PREFIX = 'Hi, I\'m \u00A0\u00A0\u00A0'
const GREETING = PREFIX + BRAND

// Açılış bir kez oynar; kullanıcı Ayarlar'dan `intro-replay` event'i ile
// yeniden tetikler. Çerez 1 yıl saklanır, sunucu tarafında okunmaz.
export const INTRO_COOKIE = 'site-intro-seen'
export const INTRO_REPLAY_EVENT = 'site-intro-replay'

export function hasSeenIntro(): boolean {
  return document.cookie.split('; ').some(c => c.startsWith(`${INTRO_COOKIE}=1`))
}

export function markIntroSeen(): void {
  document.cookie = `${INTRO_COOKIE}=1; path=/; max-age=31536000; SameSite=Lax`
}

export function replayIntro(): void {
  document.cookie = `${INTRO_COOKIE}=; path=/; max-age=0; SameSite=Lax`
  window.dispatchEvent(new Event(INTRO_REPLAY_EVENT))
}

type Phase = 'idle' | 'in' | 'dock' | 'out' | 'cool' | 'gone'

export function IntroOverlay() {
  const pathname = usePathname()
  const reduce = useReducedMotionSafe()
  const brandRef = useRef<HTMLSpanElement>(null)
  const played = useRef(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [typed, setTyped] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [dock, setDock] = useState<{ x: number, y: number, scale: number } | null>(null)
  const [replayNonce, setReplayNonce] = useState(0)

  const isHome = pathname === '/'

  // Daktilo + faz geçişleri — yalnızca ilk ana sayfa yüklemesi.
  // Guard YALNIZCA animasyon bitince kurulur: StrictMode ilk mount'ta
  // cleanup yapar, ikinci mount aynı efekti yeniden kurar — başta guard
  // kurulsaydı ikinci montajı da engeller ve yazı hiç yazılmazdı (ölçüldü).
  useEffect(() => {
    if (!isHome || played.current || hasSeenIntro())
      return
    setPhase('in')

    if (reduce) {
      setTyped(GREETING)
      const t1 = window.setTimeout(() => setPhase('out'), 600)
      const t2 = window.setTimeout(() => {
        played.current = true
        markIntroSeen()
        setPhase('cool')
      }, 1000)
      const t3 = window.setTimeout(() => setPhase('gone'), 1600)
      return () => {
        window.clearTimeout(t1)
        window.clearTimeout(t2)
        window.clearTimeout(t3)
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
  }, [isHome, reduce, replayNonce])

  // Ayarlar'dan replay event'i gelirse cookie silinmiş olur ve yeniden oynar.
  useEffect(() => {
    const onReplay = () => {
      played.current = false
      setTyped('')
      setDock(null)
      setReplayNonce(n => n + 1)
      setPhase('in')
    }
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay)
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, onReplay)
  }, [])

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
      markIntroSeen()
      setPhase('cool')
    }, 420)
    return () => window.clearTimeout(t)
  }, [phase])

  // "Biraz geçene kadar" kilidi: kapanıştan sonra kısa bekleme; bu fazda
  // overlay DOM'da yok ama aşağıdaki engelleme efekti hâlâ aktif.
  useEffect(() => {
    if (phase !== 'cool')
      return
    const t = window.setTimeout(() => setPhase('gone'), 600)
    return () => window.clearTimeout(t)
  }, [phase])

  // Boss 2026-12-12: açılış bitene kadar hiçbir tıklama/tuş/site etkileşimi
  // geçmesin. Overlay zaten yüzeyi kaplıyor; `pointer-events-none` olduğu için
  // tıklamalar arkadaki sayfaya gidiyordu. Capture fazında durduruyoruz.
  useEffect(() => {
    if (!isHome || phase === 'idle' || phase === 'gone')
      return
    const stop = (e: Event) => {
      e.preventDefault()
      e.stopPropagation()
    }
    const stopKey = (e: KeyboardEvent) => {
      // CapLock/Shift gibi modifier'ların tek başına basılması zararsız;
      // gerçek komutları (Tab, Enter, Space, shortcut'lar) engelle.
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key))
        return
      stop(e)
    }
    const opts = { capture: true, passive: false } as const
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchend'])
      document.addEventListener(type, stop, opts)
    document.addEventListener('keydown', stopKey, opts)
    document.addEventListener('keyup', stopKey, opts)
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchend'])
        document.removeEventListener(type, stop, opts)
      document.removeEventListener('keydown', stopKey, opts)
      document.removeEventListener('keyup', stopKey, opts)
      document.body.style.overflow = oldOverflow
    }
  }, [isHome, phase])

  if (!isHome || phase === 'idle' || phase === 'gone')
    return null

  const docking = phase === 'dock' || phase === 'out'

  return (
    <motion.div
      ref={overlayRef}
      data-intro-overlay
      aria-hidden="true"
      className="fixed inset-0 z-[9999] flex cursor-wait items-center justify-center bg-[var(--tbg)]"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'out' || phase === 'cool' ? 0 : 1 }}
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
