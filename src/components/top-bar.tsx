'use client'

/**
 * TopBar — fixed top bar with sidebar toggle, brand, page nav, and search trigger.
 *
 * Nav: in-page section links (Hakkımda, Şu an, Projeler, Blog, İletişim)
 * appear ONLY on the home page. On every other page the nav is fully removed
 * — the user navigates by URL instead. Responsive mode is measured from
 * real DOM widths: text → icons → hidden (2026-12-08).
 */
import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useT } from '@/components/locale-provider'
import { SiteLogo } from '@/components/logo'
import { cn } from '@/components/ui/cn'
import {
  ClockIcon,
  FolderIcon,
  MenuIcon,
  NewspaperIcon,
  SearchIcon,
  SendIcon,
  UserIcon,
} from '@/components/ui/icons'
import { scrollToElement, scrollToTop } from '@/lib/scroll'

interface NavItem {
  key: string
  label: string
  target: string
  kind: 'anchor' | 'route'
  icon: (props: { size?: number, className?: string }) => React.ReactElement
}

function getPageNav(t: (k: string) => string): NavItem[] {
  // Bu nav yalnızca ana sayfanın bölüm çapasına aittir.
  return [
    { key: 'about', label: t('nav.about'), target: 'about', kind: 'anchor', icon: UserIcon },
    { key: 'now', label: t('nav.now'), target: 'now', kind: 'anchor', icon: ClockIcon },
    { key: 'projects', label: t('nav.projects'), target: 'projects', kind: 'anchor', icon: FolderIcon },
    { key: 'blog', label: t('nav.blog'), target: 'blog', kind: 'anchor', icon: NewspaperIcon },
    { key: 'contact', label: t('hero.feedback'), target: 'contact', kind: 'anchor', icon: SendIcon },
  ]
}

export function TopBar() {
  const { t } = useT()
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [isMounted, setIsMounted] = useState(false)
  // İlk SSR + ilk ölçüm aynı olsun: kullanıcı ilk boyamada yazılı nav görür,
  // Dar ekranda effect ölçüp yazısız/saklıya geçer (hydration tutarlı).
  const [navTextVisible, setNavTextVisible] = useState(true)
  const [navVisible, setNavVisible] = useState(true)
  const [aktifBolum, setAktifBolum] = useState<string | null>(null)

  /*
    NAV AKTİF BÖLÜM (2026-12-03 Boss): "sayfayı kaydırdığımda hangi bölümdeysem
    nav'daki o düğme mavi (aktif) görünsün". ScrollSpy'ın bölüm hesabıyla aynı
    mantık: görüş alanının %35'ine en yakın bölümün başlığı aktif sayılır.
    Sayfa sonunda son mevcut bölüm aktif olur. rAF ile kısılır (passive).
  */
  useEffect(() => {
    let frame = 0
    const hesapla = () => {
      frame = 0
      const esik = window.innerHeight * 0.35
      let aktif: string | null = null
      let son: string | null = null
      for (const item of getPageNav(t)) {
        const el = document.getElementById(item.target)
        if (!el)
          continue
        son = item.target
        // `offsetTop` konumlandırılmış ata varsa belgeye göre DEĞİL, o ataya
        // göre ölçer → yanlış bölüm aktif olur. Rect + scrollY her zaman
        // belge koordinatı verir.
        const top = el.getBoundingClientRect().top + window.scrollY
        if (top <= window.scrollY + esik)
          aktif = item.target
      }
      if (son && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8)
        aktif = son
      setAktifBolum(prev => (prev === aktif ? prev : aktif))
    }
    const onScroll = () => {
      if (frame)
        return
      frame = requestAnimationFrame(hesapla)
    }
    hesapla()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame)
        cancelAnimationFrame(frame)
    }
  }, [t, pathname])

  useEffect(() => {
    setIsMounted(true)
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onScrollProgress = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight
      setScrollProgress(height ? (winScroll / height) * 100 : 0)
    }
    onScrollProgress()
    window.addEventListener('scroll', onScrollProgress, { passive: true })
    return () => window.removeEventListener('scroll', onScrollProgress)
  }, [])

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ open: boolean }>
      void custom.detail.open
    }
    window.addEventListener('sidebar:toggle', handler)
    return () => window.removeEventListener('sidebar:toggle', handler)
  }, [])

  /*
    NAV ÖLÇÜMÜ (2026-12-08 Boss): sabit kırılım değil. 5. madde (NOW)
    eklendiği için eski 540/820 eşikleri yetmiyordu. Ölçüm sırası:
      1) yazılı + ikonlu sığmıyorsa → 2) yazısız ikon,
      3) ikonlar da sığmıyorsa → nav tamamen gizli.
    Ölçüm SADECE resize'da yapılır: scroll sırasında header yüksekliği ve
    buton genişlikleri geçiş halindeyken okunursa state bir yazılı/yazısız
    arasında salınır, sayfa ileri-geri zıplar (Boss 2026-12-08 şikayeti).
  */
  useEffect(() => {
    const measure = () => {
      const container = document.querySelector<HTMLElement>('[data-site-nav]')
      const bar = container?.parentElement
      if (!container || !bar || window.innerWidth < 360) {
        setNavVisible(false)
        setNavTextVisible(false)
        return
      }
      const brand = bar.querySelector<HTMLElement>('[data-site-brand]')
      const search = bar.querySelector<HTMLElement>('[data-site-search]')
      const reserved = (brand?.getBoundingClientRect().width ?? 180)
        + (search?.getBoundingClientRect().width ?? 120) + 48
      const available = bar.clientWidth - reserved
      const buttons = [...container.querySelectorAll<HTMLElement>('[data-nav-item]')]
      const iconWidth = buttons.reduce((sum, el) => {
        const icon = el.querySelector<HTMLElement>('svg')
        return sum + (icon?.getBoundingClientRect().width ?? 14) + 30
      }, 0)
      // Yazılı genişliği state'ten bağımsız HESAPLA: etiketleri doğrudan
      // kaynaktan (getPageNav) alır; DOM'daki buton genişliği yazılı/yazısız
      // durumuna göre değiştiği için onu ölçmek geri besleme döngüsü kurar
      // (gizle → sığar san → göster → sığmaz san → her scroll'da zıplar).
      const textWidth = getPageNav(t).reduce((sum, item) => sum + item.label.length * 7.5 + 42, 0)
      if (available >= textWidth) {
        setNavVisible(true)
        setNavTextVisible(true)
      }
      else if (available >= iconWidth) {
        setNavVisible(true)
        setNavTextVisible(false)
      }
      else {
        setNavVisible(false)
        setNavTextVisible(false)
      }
    }
    measure()
    /* 2026-12-10 (a11y): marka fontu yüklenince genişlik 180→215px çıkıyor;
       ilk ölçüm font öncesi yapıldığı için nav sığdığını sanıp markanın üstüne
       biniyordu (Lighthouse target-size: 25px örtüşme). Font hazır olunca
       bir kez daha ölç — scroll sırasında değil, sadece burada. */
    document.fonts?.ready.then(measure).catch(() => {})
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [pathname, t])

  const openSidebar = () => {
    window.dispatchEvent(new CustomEvent('sidebar:request-toggle'))
  }

  const navItems = getPageNav(t)

  const jumpTo = (item: NavItem) => {
    if (item.kind !== 'anchor')
      return
    const el = document.getElementById(item.target)
    if (!el)
      return
    const target = el.querySelector<HTMLElement>('h2, h1') ?? el.firstElementChild as HTMLElement | null
    scrollToElement(target ?? el)
  }

  /*
    ZEMİN OPAK (2026-12-03 Boss: "nav saydam olması").
    Önce yarı saydam siyah utility'ler kullanılıyordu (kaydırınca daha koyu) —
    altındaki içerik çubuktan görünüyordu. Artık sayfa zemini jetonu
    (`--tsurface-0`) tam opak; kaydırma durumu yalnızca yüksekliği değiştirir,
    saydamlığı değil.
  */
  return (
    <>
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`fixed top-0 right-0 left-0 z-30 bg-[var(--tsurface-0)] transition-[height,background-color,border-color] duration-300 ease-out ${
          scrolled
            ? 'h-12 border-b border-white/10'
            : 'h-14 border-b border-transparent'
        }`}
      >
        <div
          className={`relative flex h-full items-center justify-between gap-4 transition-[padding] duration-200 ${
            scrolled ? 'px-3' : 'px-3 sm:px-6'
          }`}
        >
          {/* Left: hamburger + brand */}
          <div data-site-brand className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              onClick={openSidebar}
              aria-label={t('common.toggleSidebar')}
              className={`flex shrink-0 items-center justify-center rounded-lg text-foreground/70 transition-[height,width,color] duration-300 ease-out hover:text-foreground ${
                // 44px dokunma hedefi (UI eleştirisi 2026-12-11); başlık yüksekliğiyle aynı 44px.
                'h-11 w-11'
              }`}
            >
              <MenuIcon size={scrolled ? 18 : 20} />
            </button>
            <Link
              href="/"
              onClick={(e) => {
                if (typeof window !== 'undefined' && window.location.pathname === '/') {
                  e.preventDefault()
                  scrollToTop()
                }
              }}
              className={`group relative z-10 flex items-center gap-2 font-bold tracking-tight whitespace-nowrap transition-[font-size] duration-300 ease-out ${
                scrolled ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              <SiteLogo
                size={28}
                className={`shrink-0 transition-all duration-200 ${
                  scrolled ? 'h-6 w-6' : 'h-7 w-7 sm:h-7 sm:w-7'
                } group-hover:opacity-80`}
              />
              <span data-brand-text className="inline select-text text-foreground transition-colors duration-200 group-hover:text-primary group-focus-visible:text-primary block whitespace-nowrap">
                TARIK ELER - TARNAK
              </span>
            </Link>
          </div>

          {/*
            Middle: page nav — yalnızca ana sayfada, responsive.
            Ölçümle üç kademe: sığarsa yazılı+ikon, sığmazsa yalnızca ikon,
            ikonlar da sığmazsa tamamen gizli (2026-12-08 Boss). Menü sol
            hamburger'daki kenar çubuğunda durur.
          */}
          {pathname === '/' && (
            <div
              data-site-nav
              className={cn(
                'flex-1 items-center justify-center min-w-0 gap-1',
                navVisible ? 'flex' : 'hidden',
              )}
              style={{ visibility: navVisible ? 'visible' : 'hidden' }}
            >
              <div
                className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1"
              >
                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = aktifBolum === item.target
                  const cls = `data-nav-item shrink-0 flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'border-primary bg-primary text-primary-fg'
                      : 'border-white/10 text-foreground/70 hover:border-primary/40 hover:text-foreground'
                  }`

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => jumpTo(item)}
                      className={cls}
                      aria-current={isActive ? 'true' : undefined}
                      title={navTextVisible ? undefined : item.label}
                    >
                      <Icon size={14} />
                      {navTextVisible && <span>{item.label}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Right: search button with right margin */}
          <div data-site-search className="flex shrink-0 items-center gap-2 min-w-0 justify-end mr-4">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('search:request-open'))}
              /* label-content-name-mismatch: görünür "⌘K" kdb'si erişilebilir
                 adın parçası olmalı; aksi halde Lighthouse uyarı veriyor. */
              aria-label={`${t('common.search')} ⌘ K`}
              className={`flex shrink-0 min-w-0 items-center justify-between gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-foreground/70 transition-[height,width,color,background-color,border-color] duration-300 ease-out hover:border-white/20 hover:text-foreground min-w-[44px] sm:min-w-[64px] sm:max-w-[220px] md:max-w-[280px] ${
                // 44px dokunma hedefi (UI eleştirisi 2026-12-11; 36/40px AA hedef altındaydı).
                'h-11'
              }`}
            >
              <SearchIcon size={scrolled ? 14 : 16} />
              <span className="hidden sm:inline text-[11px] sm:text-sm font-medium text-foreground">{t('common.search')}</span>
              <kbd className="pointer-events-none shrink-0 inline-flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1 font-mono text-[10px] text-foreground/50">
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </button>
          </div>
        </div>
        {/* İlerleme çubuğu: nav'ın hemen dibine bitişik (absolute bottom-0),
            yalnızca istemci tarafında render edilir (SSR'de yok → hydration mismatch yok)
            ANİMASYON YOK — sayfa konumu ile tam orantılı */}
        {isMounted && (
          <div
            className="absolute bottom-0 left-0 right-0 h-1 bg-primary z-[31]"
            style={{ width: `${scrollProgress}%` }}
          />
        )}
      </motion.header>

      <div
        aria-hidden
        className={`w-full transition-all duration-300 ${
          scrolled ? 'h-12' : 'h-14'
        }`}
      />
    </>
  )
}
