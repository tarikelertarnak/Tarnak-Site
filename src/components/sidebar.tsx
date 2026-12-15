'use client'

/**
 * Sidebar — left panel that slides in from the left when toggled.
 *
 * Default state: CLOSED. The TopBar hamburger button (or window event) opens it.
 * Closes when:
 *   - User clicks a nav link
 *   - User clicks the backdrop (mobile/tablet)
 *   - User presses Escape
 *   - User toggles again
 *
 * This matches the live site pattern (tarikelertarnak.github.io) — sidebar
 * is opt-in, not always visible. Pages no longer need `md:ml-[240px]` since
 * the sidebar overlays content.
 */

import type { SessionUser } from '@/lib/supabase/session'
import { AnimatePresence, motion } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { useT } from '@/components/locale-provider'
import { SiteLogo } from '@/components/logo'
import { ProfileEditDrawer } from '@/components/profile/profile-edit-drawer'
import { cn } from '@/components/ui/cn'
import {
  ChatIcon,
  ClockIcon,
  CogIcon,
  FolderIcon,
  HouseIcon,
  LoginIcon,
  LogoutIcon,
  MailIcon,
  NewspaperIcon,
  PanelIcon,
  UserIcon,
} from '@/components/ui/icons'
import { Link } from '@/components/ui/link'
import { PANEL_SURFACE, PANEL_SURFACE_BORDER } from '@/lib/panel-surface'
import { scrollToTop } from '@/lib/scroll'

/* ─── Navigation Items ─────────────────────────────────────── */

/** Support (Donate) icon — heart/mug. */
function DonateIcon({
  size = 18,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
    >
      <path d="m21.32 12.05l-2.23-.74c-.81-.27-1.69-.11-2.35.42l-3.4 2.72l-1.17-2.34A2 2 0 0 0 10.38 11H4c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h9.62c1.17 0 2.28-.51 3.04-1.4l5.1-5.95c.22-.25.29-.6.2-.92s-.33-.58-.65-.68Zm-6.18 6.25c-.38.44-.93.7-1.52.7H4v-6h6.38l1 2H7v2h6c.23 0 .45-.08.63-.22l4.36-3.49c.13-.11.31-.14.47-.08l.81.27z" />
      <path d="M13.28 10.69a.99.99 0 0 0 1.44 0l3.4-3.57C18.69 6.55 19 5.8 19 5s-.31-1.55-.88-2.12S16.8 2 16 2c-.06 0-1 .02-2 .7c-1-.68-1.85-.74-2-.7c-.8 0-1.56.31-2.12.88C9.31 3.45 9 4.2 9 5s.31 1.56.86 2.1l3.41 3.59Zm-1.98-6.4c.19-.19.44-.29.68-.29c.03 0 .65.04 1.31.71c.39.39 1.02.39 1.41 0c.67-.67 1.29-.71 1.29-.71a.99.99 0 0 1 1 1c0 .27-.1.52-.31.72l-2.69 2.83l-2.71-2.84c-.19-.19-.29-.44-.29-.71s.1-.52.29-.71Z" />
    </svg>
  )
}

/** Contributors (credits) icon — document/pen. */
function CreditsIcon({
  size = 18,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <g fill="none">
        <path d="M5 3h14v12l-7 5l-7-5z" />
        <path
          stroke="currentColor"
          strokeLinecap="square"
          strokeWidth={2}
          d="M9 8h6m-5 4h4M5 3v12l7 5l7-5V3M5 3H2m3 0h14m0 0h3"
        />
      </g>
    </svg>
  )
}

interface NavItem {
  key: string
  labelKey: string
  href: string
  icon: (props: { size?: number, className?: string }) => React.ReactElement
}

const NAV_LINKS: NavItem[] = [
  { key: 'home', labelKey: 'nav.home', href: '/', icon: HouseIcon },
  { key: 'chat', labelKey: 'nav.chat', href: '/chat', icon: ChatIcon },
  {
    key: 'projects',
    labelKey: 'nav.projects',
    href: '/projects',
    icon: FolderIcon,
  },
  { key: 'blog', labelKey: 'nav.blog', href: '/blog', icon: NewspaperIcon },
  { key: 'about', labelKey: 'nav.about', href: '/about', icon: UserIcon },
  { key: 'contact', labelKey: 'nav.contact', href: '/contact', icon: MailIcon },
  { key: 'now', labelKey: 'nav.now', href: '/now', icon: ClockIcon },
  { key: 'donate', labelKey: 'nav.donate', href: '/donate', icon: DonateIcon },
  {
    key: 'credits',
    labelKey: 'nav.credits',
    href: '/credits',
    icon: CreditsIcon,
  },
]

/**
 * Sabit genişlik (2026-10-20, kullanıcı isteği): yan panel artık
 * "büyüyüp küçülmez". Sürükleme tutamağı, min/max ve localStorage
 * genişlik hafızası KALDIRILDI.
 */
const SIDEBAR_WIDTH = 325

export function Sidebar() {
  const { t } = useT()
  const pathname = usePathname()

  const [isOpen, setIsOpen] = useState(false)
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  // Alt Giriş/Kayıt pill'i: varsayılan Giriş; fare/klavye hangisine gelirse
  // aktiflik animasyonla ona kayar, ayrı hover vurgusu YOK (Boss 2026-12-07).
  const [authHover, setAuthHover] = useState<'login' | 'signup' | null>(null)

  useEffect(() => {
    const handler = () => setIsOpen(o => !o)
    window.addEventListener('sidebar:request-toggle', handler)
    return () => window.removeEventListener('sidebar:request-toggle', handler)
  }, [])

  /*
    Ayarlar DAR EKRANDA açılınca çekmece üstte kalmasın (2026-10-16, kullanıcı
    isteği): masaüstünde paneller açık kalır, mobilde çekmece kapanır.
    Kapatma ayrı bir olay — `request-toggle` TOGGLE eder, kapalıysa açardı.
  */
  useEffect(() => {
    const close = () => setIsOpen(false)
    window.addEventListener('sidebar:close', close)
    return () => window.removeEventListener('sidebar:close', close)
  }, [])

  // Yan panelde bir şeye tıklayınca: hedefi AÇ + paneli KAPAT.
  // Tek bir yakalayıcı tüm linkleri (menü, giriş/kayıt, sosyal, ayarlar) ve
  // hash bağlantılarını kapsar — ayrı ayrı onClick eklemek gerekmez.
  // `pathname` değişimi de paneli kapatır (programatik gezinme dahil).
  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  const closeOnNavigate = (e: React.MouseEvent<HTMLElement>) => {
    const target = (e.target as HTMLElement).closest('a')
    if (target) {
      setIsOpen(false)
    }
  }

  const fetchSession = useCallback(() => {
    let cancelled = false
    fetch('/api/admin/session')
      .then(r => r.json())
      .then((data) => {
        if (cancelled)
return
        setSessionUser(data.user || null)
        setSessionChecked(true)
      })
      .catch(() => {
        if (!cancelled)
setSessionChecked(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Session değişimini dinle (profil kaydı, çıkış, hesap değiştir)
  useEffect(() => {
    const handler = () => {
      setIsOpen(false)
      setProfileOpen(false)
      setSessionUser(null)
      setSessionChecked(false)
      fetchSession()
    }
    window.addEventListener('session:changed', handler)
    return () => window.removeEventListener('session:changed', handler)
  }, [pathname, fetchSession])

  useEffect(() => {
    fetchSession()
  }, [fetchSession, pathname])

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('sidebar:state', { detail: { open: isOpen } }),
    )
  }, [isOpen])

  useEffect(() => {
    if (!isOpen)
return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape')
setIsOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen])

  const [nextParam, setNextParam] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setNextParam(new URLSearchParams(window.location.search).get('next'))
    }
  }, [])

  const isActive = useCallback(
    (href: string) =>
      href === '/'
        ? pathname === '/'
        : pathname.startsWith(href) || nextParam === href,
    [pathname, nextParam],
  )

  const logout = async () => {
    // 1) Client-side: Supabase localStorage session'ını da temizle.
    //    Sunucu route'u cookie'leri siler; localStorage kalırsa sayfa yenilenince
    //    oturum "geri geliyor" gibi görünüyordu.
    try {
      const { createClient } = await import('@/lib/supabase/client')
      await (await createClient()).auth.signOut()
    }
 catch {
      // ignore — sunucu tarafı zaten temizliyor
    }
    // 2) Server-side: cookie'leri (supabase + admin_session) temizle.
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    }
 catch {
      // ignore
    }
    setSessionUser(null)
    window.dispatchEvent(new CustomEvent('session:changed'))
    // Tam yenileme: tüm sunucu bileşenleri yeni oturumla yeniden render olsun.
    window.location.href = '/'
  }

  const sidebarInner = (
    <nav
      className={`flex h-full flex-col justify-between ${PANEL_SURFACE}`}
      aria-label="Sidebar navigation"
      aria-modal="true"
      role="dialog"
      onClickCapture={closeOnNavigate}
    >
      {/* Brand — same layout as header: logo + "TARIK ELER — TARNAK" side by side
          Logo 2026-10-05: `logo-framed-*.svg` çerçeveli marka. İki ayrı `<img>` +
          `dark:block/dark:hidden` yerine tek inline `SiteLogo` — `fill` yazı
          rengini, `stroke` sayfa zeminini alır, tema CSS'ten okunur.
          Brand text parts: same hover behavior as TopBar — all respond equally.
          Clickable link to home. */}
      <Link
        href="/"
        onPress={() => {
          if (
            typeof window !== 'undefined'
            && window.location.pathname === '/'
          ) {
            scrollToTop()
          }
        }}
        className={`group flex items-center gap-2 ${PANEL_SURFACE_BORDER} px-5 py-4`}
        ariaLabel="Ana sayfa"
      >
        {/*
          MARKA BANDI = TopBar ile BİREBİR (2026-10-30, kullanıcı: "yan panel
          en üstündeki icon TARIK ELER - TARNAK kısmı bozuk, ana sayfadaki
          üstteki sabit nav'daki gibi olmalı"). Eskiden burada TARNAK
          `font-black text-primary` idi (nav'da beyaz) ve tire ile kelimeler
          arasında BOŞLUK yoktu → "TARIK ELER—TARNAK" bitişik ve iki renkli
          görünüyordu. Artık nav'daki üç parçanın sınıfları birebir aynı:
          beyaz + hover'da mavi, arada gerçek boşluklu tire.
        */}
        <SiteLogo size={28} className="shrink-0 transition-all duration-200 group-hover:opacity-80" />
        <span className="min-w-0 truncate text-sm font-bold tracking-tight whitespace-nowrap sm:text-base">
          <span className="inline select-text text-foreground transition-colors duration-200 group-hover:text-primary group-focus-visible:text-primary whitespace-nowrap">
            TARIK ELER - TARNAK
          </span>
        </span>
      </Link>

      {/* Search — en üstte (marka bandının hemen altı). */}
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(new CustomEvent('search:request-open'))}
        aria-label={t('common.search')}
        className="flex w-full items-center gap-3 border-b border-white/5 px-5 py-3.5 text-left text-base text-foreground/50 transition-colors hover:bg-white/5 hover:text-foreground"
      >
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <span className="min-w-0 flex-1 truncate">
          {t('common.search')}
          ...
        </span>
        <kbd className="pointer-events-none inline-flex shrink-0 items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 font-mono text-[10px] text-foreground/50">
          <span>⌘</span>
          <span>K</span>
        </kbd>
      </button>

      {/* Primary nav */}
      <div className="flex flex-1 flex-col gap-1 px-3.5 py-5">
        {NAV_LINKS.map((item) => {
          const active = isActive(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                'flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-medium',
                'transition-colors duration-200',
                active
                  ? 'bg-primary text-primary-fg font-bold'
                  : 'font-medium text-foreground/70 hover:bg-foreground/10 hover:text-foreground',
              )}
            >
              <Icon size={20} />
              <span>{t(item.labelKey)}</span>
            </Link>
          )
        })}
      </div>

      <div className="mx-4 border-t border-white/5" />

      {/* Bottom: session, settings */}
      <div className="flex flex-col gap-1 px-3.5 py-5">
        {/* Admin Paneli (2026-11-08, kullanıcı isteği): ana listeden AYRILDI,
            profil kartının hemen üstünde ve bitişiğinde. Üstündeki border-t
            sayesinde "Ana sayfa … Katkıda Bulunanlar" listesinden ayrışır. */}
        {sessionChecked && sessionUser?.role === 'admin' && (
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-medium transition-colors duration-200',
              isActive('/admin')
                ? 'bg-primary text-primary-fg font-bold'
                : 'font-medium text-foreground/70 hover:bg-foreground/10 hover:text-foreground',
            )}
          >
            <PanelIcon size={20} />
            <span>{t('nav.adminPanel')}</span>
          </Link>
        )}
        {/* Oturum yoksa: Giriş Yap | Kayıt Ol.
            Oturum varsa AYNI yerde profil + çıkış (2026-10-06: profil/çıkış
            üstteki armanın altından buraya taşındı — konum artık giriş/kayıt
            satırıyla aynı, kullanıcı onu arıyor bulamıyordu). */}
        {sessionChecked && !sessionUser && (
          <div
            role="tablist"
            aria-label={t('auth.login')}
            className="relative grid grid-cols-2 gap-1 rounded-[var(--radius-md)] border border-surface-border bg-surface-1 p-1"
            onMouseLeave={() => setAuthHover(null)}
          >
            {/*
              2026-12-07 (Boss): alt kısımdaki Giriş/Kayıt artık İKİ AYRI
              buton değil, /login sayfasındaki gibi TEK pill. Varsayılan
              Giriş seçili; fare hangisinin üzerine gelirse mavi aktiflik
              animasyonla ona kayar (hover'dan ayrı "ikinci seçili" yok).
            */}
            <motion.span
              aria-hidden="true"
              initial={false}
              className="pointer-events-none absolute inset-y-1 left-1 z-0 w-[calc(50%-0.25rem)] rounded-[var(--radius-md)] border border-primary-fg bg-primary"
              animate={{ x: authHover === 'signup' ? '100%' : '0%' }}
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            />
            <Link
              href="/login"
              aria-current={pathname === '/login' ? 'page' : undefined}
              onMouseEnter={() => setAuthHover('login')}
              onFocus={() => setAuthHover('login')}
              className="relative z-10 flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] text-[13px] font-semibold text-foreground/70 hover:text-primary transition-colors"
            >
              <LoginIcon size={16} />
              <span>{t('auth.login')}</span>
            </Link>
            <Link
              href="/sign"
              aria-current={pathname === '/sign' ? 'page' : undefined}
              onMouseEnter={() => setAuthHover('signup')}
              onFocus={() => setAuthHover('signup')}
              className="relative z-10 flex h-9 items-center justify-center rounded-[var(--radius-md)] text-[13px] font-semibold text-foreground/70 hover:text-primary transition-colors"
            >
              <span>{t('auth.register')}</span>
            </Link>
          </div>
        )}
        {sessionChecked && sessionUser && (
          <>
            {/* Profil düğmesi: fotoğraf + ad, sağdan açılan menüyü tetikler. */}
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              title={t('profile.title')}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-white/5"
            >
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5">
                {sessionUser.avatarUrl ? (
                  <img
                    src={sessionUser.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon size={20} className="text-foreground/50" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-base font-medium text-foreground/90">
                {sessionUser.fullName
                  || sessionUser.username
                  || sessionUser.email
                  || 'TARIK ELER TARNAK'}
              </span>
            </button>

            {/* Sağdan açılan profil menüsü (overlay popup). */}
            {profileOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
                  onClick={() => setProfileOpen(false)}
                  aria-hidden="true"
                />
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  style={{ width: 320, maxWidth: '90vw' }}
                  className="fixed top-0 right-0 z-50 h-full flex flex-col"
                >
                  <div className="flex h-full flex-col bg-surface-1 border-l border-surface-border">
                    {/* Menü başlığı */}
                    <div className="flex items-center gap-3 rounded-b-xl border-b border-surface-border bg-surface-2 p-5">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5">
                        {sessionUser.avatarUrl ? (
                          <img
                            src={sessionUser.avatarUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserIcon size={22} className="text-foreground/50" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-bold text-foreground">
                          {sessionUser.fullName
                            || sessionUser.username
                            || sessionUser.email
                            || 'TARIK ELER TARNAK'}
                        </p>
                        <p className="text-xs text-foreground/50 truncate">
                          {sessionUser.email || ''}
                        </p>
                      </div>
                    </div>

                    {/* Menü öğeleri */}
                    <nav className="flex-1 flex flex-col px-4 py-4 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          setIsOpen(false)
                          window.dispatchEvent(new CustomEvent('settings:open'))
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-white/5"
                      >
                        <CogIcon size={18} />
                        <span>{t('profile.title')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-white/5"
                      >
                        <UserIcon size={18} />
                        <span>Hesap Ekle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          setIsOpen(false)
                          window.dispatchEvent(new CustomEvent('settings:open'))
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-white/5"
                      >
                        <PanelIcon size={18} />
                        <span>Profil</span>
                      </button>
                    </nav>

                    {/* Çıkış Yap — en altta */}
                    <div className="p-4 border-t border-surface-border">
                      <button
                        type="button"
                        onClick={logout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-danger transition-colors hover:bg-danger-50"
                      >
                        <LogoutIcon size={18} />
                        <span>Çıkış Yap</span>
                      </button>
                    </div>
                  </div>
                </motion.aside>
              </>
            )}
          </>
        )}

        <div className="my-1 border-t border-white/5" />

        <button
          onClick={() => {
            setIsOpen(false)
            window.dispatchEvent(new CustomEvent('settings:open'))
            // Ayarlar açılırken sol yan panel kapanır (kullanıcı isteği).
            // Ayarlar orta alana üstüne biner, kendi toggle'ıyle tekrar kapanır.
          }}
          className="flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-medium text-foreground/70 transition-colors duration-200 hover:bg-white/5 hover:text-foreground"
        >
          <CogIcon size={20} />
          <span>{t('settings.title')}</span>
        </button>
      </div>
    </nav>
  )

  return (
    <>
      <ProfileEditDrawer
        open={profileOpen}
        onOpenChange={setProfileOpen}
        user={sessionUser}
      />
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop — dark + blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Panel */}
            <motion.aside
              initial={{ x: -SIDEBAR_WIDTH }}
              animate={{ x: 0 }}
              exit={{ x: -SIDEBAR_WIDTH }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              style={{ width: SIDEBAR_WIDTH, maxWidth: '85vw' }}
              className={cn(
                'fixed top-0 left-0 z-50 h-full',
                `border-r ${PANEL_SURFACE_BORDER} ${PANEL_SURFACE}`,
              )}
              role="dialog"
              aria-modal="true"
              aria-label="Sidebar"
            >
              {sidebarInner}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
