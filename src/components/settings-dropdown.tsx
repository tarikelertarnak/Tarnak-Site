'use client'
import type { ThemeMode } from '@/components/theme'
import type { Locale, LocalePref } from '@/lib/i18n'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale, useT } from '@/components/locale-provider'
import { useTheme } from '@/components/theme'
import { cn } from '@/components/ui/cn'
import { Drawer } from '@/components/ui/drawer'
import { flagIcons } from '@/components/ui/flag-icons'
import {
  AutoIcon,
  BellIcon,
  CheckIcon,
  CogIcon,
  GlobeIcon,
  MicIcon,
  MoonIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  ShieldIcon,
  SunIcon,
  ThemeSystemIcon,
} from '@/components/ui/icons'
import { Modal } from '@/components/ui/modal'
import { SearchableCombobox } from '@/components/ui/searchable-combobox'
import { askNotify, notifyState } from '@/lib/browser-notify'
import { NATIVE_NAMES, TRANSLATED_LOCALES } from '@/lib/i18n'

const MUSIC_KEY = 'site-music-enabled'
const REDUCE_MOTION_KEY = 'site-reduce-motion'
const THEME_KEY = 'site-theme'
const LOCALE_COOKIE = 'site-locale'

// Ayarlarda yalnızca gerçek UI sözlüğü bulunan diller sunulur.
// `LOCALES` desteklenebilecek tüm kodları taşır; `TRANSLATED_LOCALES`
// eksik çevirilerin yanlışlıkla seçilmesini engelleyen yayın listesidir.
const LOCALES_READY: readonly Locale[] = [...TRANSLATED_LOCALES]

/**
 * Cihaz sınıfı algısı (2026-11-08, Ayarlar → İzinler):
 * telefon/tablet `pointer:coarse` + genişlik eşiği, televizyon akıllı TV UA'sı
 * veya 2000px+ görüntü genişliği, geri kalan masaüstüdür. `data-device`
 * <html>'de yayımlanır — CSS cihaz uyarlamaları (ör. TV odak halkası) oradan
 * türer.
 */
export type DeviceClass = 'phone' | 'tablet' | 'desktop' | 'tv'

export function detectDevice(): DeviceClass {
  if (typeof window === 'undefined')
    return 'desktop'
  const ua = navigator.userAgent.toLowerCase()
  if (/tizen|web0s|smart-tv|smarttv|hbbtv|netcast|aft|mitv-browser/.test(ua))
    return 'tv'
  if (window.innerWidth >= 2000)
    return 'tv'
  const coarse = typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches
  if (coarse && window.innerWidth < 768)
    return 'phone'
  if (coarse)
    return 'tablet'
  return 'desktop'
}

function readLocal<T extends string>(
  key: string,
  valid: readonly T[],
  fallback: T,
): T {
  if (typeof window === 'undefined') {
    return fallback
  }
  const v = localStorage.getItem(key)
  return (valid as readonly string[]).includes(v ?? '') ? (v as T) : fallback
}

/**
 * Ayarlar paneli — iki katmanlı durum: TASLAK ve UYGULANMIŞ.
 *
 * 2026-10-04 (kullanıcı isteği): "Kaydet" tusuna basılana kadar HICBIR ayar
 * uygulanmasın/kaydedilmesin. Eskiden tema `setTheme`, dil `setPref`,
 * hareket `localStorage.setItem` ve musigi `CustomEvent` ile ANINDA
 * yaziliyordu — kullanici "vay canina tema degisti" deyip geri donemiyordu.
 *
 * `draft` = panelde gorunen degerler, `applied` = localStorage'da gercekten
 * yazan deger. `dirty`, ikisinin farki; sadece onay penceresini ve Kaydet
 * butonunun durumunu besler.
 */
interface SettingsDraft {
  theme: ThemeMode
  pref: LocalePref
  reduceMotion: boolean
  musicEnabled: boolean
}

/**
 * Gercekten uygulanmis (yazan) degerleri oku.
 *
 * ⚠️ DİL localStorage'DAN OKUNMAZ (2026-10-21 düzeltmesi). Tercih
 * `site-locale` CEREZINDE tutuluyor (`LocaleProvider.setPref`), ama eski
 * `readLocal` yalnizca `localStorage.getItem` okuyordu → her acilista
 * `'auto'` dönüyordu. Kullanici Çince seçip Kaydet'e basinca cerez `zh`
 * oluyor, panel yeniden acilinca "Otomatik" gorunuyordu (seçim kaybolmus
 * gibi). Artik dil, aktif `LocaleProvider` durumundan (`pref` argümanı)
 * gelir — o da cerezden cozulmustur ve kayitla birebir ayni anahtari kullanir.
 */
function readApplied(pref: LocalePref): SettingsDraft {
  return {
    theme: readLocal(THEME_KEY, ['auto', 'light', 'dark'] as const, 'auto'),
    pref,
    reduceMotion:
      readLocal(REDUCE_MOTION_KEY, ['true', 'false'] as const, 'false')
      === 'true',
    musicEnabled:
      readLocal(MUSIC_KEY, ['true', 'false'] as const, 'true') === 'true',
  }
}

export function SettingsModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { theme, setTheme } = useTheme()
  const { t } = useT()
  const { pref, setPref, detected } = useLocale()
  const router = useRouter()

  const [draft, setDraft] = useState<SettingsDraft | null>(null)
  const [applied, setApplied] = useState<SettingsDraft>({
    theme,
    pref,
    reduceMotion: false,
    musicEnabled: true,
  })
  // Onay penceresi hangi yoldan tetiklendi: panel mi, sayfa cikisi mi.
  const [confirmOpen, setConfirmOpen] = useState(false)
  // 'Evet' deyip cikisa bagli kalinan link; tekrar tiklanacak.
  const pendingNav = useRef<HTMLAnchorElement | null>(null)
  // Bir sonraki tiklamayi gecir — onaydan sonra ayni linki tekrar
  // tetiklerken bu paneli tekrar kilitlemesin.
  const bypassNav = useRef(false)

  // Panel acilinca arka plan scroll'u engelle; kapatinca geri al (mikrofon/ayarlar popup'ta arka kayma iptal).
  useEffect(() => {
    if (!open || typeof document === 'undefined')
return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Panel acilir acilmaz taslagi diskteki GERCEK degerlerden doldur.
  // `pref` bagimliligi: cerezden cozulen dil degisirse taslak da tazelenir.
  useEffect(() => {
    if (!open)
return
    const next = readApplied(pref)
    setApplied(next)
    setDraft(next)
    setConfirmOpen(false)
    bypassNav.current = false
  }, [open, pref])

  const dirty
    = !!draft
      && (draft.theme !== applied.theme
        || draft.pref !== applied.pref
        || draft.reduceMotion !== applied.reduceMotion
        || draft.musicEnabled !== applied.musicEnabled)

  /**
   * Taslagi disariye YAZ. Tek fonksiyon: hem "Kaydet" hem sifirlamadan
   * sonra kullanilir, boylece "localStorage'a yazan iki farkli yol"
   * kurali dogmaz.
   */
  const commit = useCallback(
    (next: SettingsDraft) => {
      setTheme(next.theme)
      setPref(next.pref)

      try {
        localStorage.setItem(REDUCE_MOTION_KEY, String(next.reduceMotion))
        localStorage.setItem(MUSIC_KEY, String(next.musicEnabled))
      }
 catch {
        /* noop — private mode */
      }
      document.documentElement.dataset.reduceMotion = String(next.reduceMotion)
      window.dispatchEvent(
        new CustomEvent('site-music-toggle', { detail: next.musicEnabled }),
      )

      setApplied(next)
      setDraft(next)
    },
    [setTheme, setPref],
  )

  const save = useCallback(() => {
    if (!draft)
return
    commit(draft)
    onOpenChange(false)
  }, [commit, draft, onOpenChange])

  /**
   * Panelden cikma denemesi. Kirli degilse dogrudan kapat; kirliyse once
   * onay penceresi. Drawer'in `onClose` hunisi X butonu, arka plan ve ESC'in
   * HEPSINI karsiladigi icin tek nokta yeter.
   */
  const requestClose = useCallback(() => {
    if (dirty)
setConfirmOpen(true)
    else onOpenChange(false)
  }, [dirty, onOpenChange])

  // 'Evet' = degisiklikleri BIRAK ve cik.
  const discardAndClose = useCallback(() => {
    setDraft(applied)
    setConfirmOpen(false)
    onOpenChange(false)
  }, [applied, onOpenChange])

  /**
   * Sayfadan cikma korumasi — IKI katman, cunku biri tek basina yetmiyor:
   *  1) `beforeunload`: sekmeyi kapatma, yenileme, adres cubuguna yazma
   *     (tarayici KENDI uyarisini gosterir).
   *  2) Belgе ustunde CAPTURE fazinda link yakalama: Next.js App Router
   *     client-side gezinir, `beforeunload` TETIKLENMEZ. Sidebar/footer
   *     linkleri bu yoldan gecer, bu yuzden onlarin tiklanmasini da
   *     onaydan geciririz.
   * `ponytail: router' ici gezinme yakalama (App Router'da resmi bir
   * "leave" hook'u yok) yerine link tiklamasini yakalıyoruz. Sunucu
   * tarafi redirect + programatik `router.push` bu korumayi atlar; dogrusal
   * gezinme icin yeterli, o akis zaten ayar kaybettirmez.
   */
  useEffect(() => {
    if (!open || !dirty)
return

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      // Eski tarayicilarda ozellik atamasi dogru mesaji tetikler.
      e.returnValue = t('settings.unsaved')
    }
    const onDocClick = (e: MouseEvent) => {
      if (bypassNav.current)
return
      const el = e.target as HTMLElement | null
      const link = el?.closest?.('a') as HTMLAnchorElement | null
      // Yeni sekme / indirme / hash / dis link: bu paneli terk etmiyor.
      if (
        !link?.href
        || link.target === '_blank'
        || link.hasAttribute('download')
        || link.getAttribute('href')?.startsWith('#')
      ) {
        return
      }
      e.preventDefault()
      e.stopPropagation()
      pendingNav.current = link
      setConfirmOpen(true)
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onDocClick, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onDocClick, true)
    }
  }, [dirty, open, t])

  // Onaydan sonra linki tekrar tikla: bu sefer `bypassNav` korumayi gecer,
  // gezinme Normal akista olur (SPA linki SPA olarak calisir).
  const confirmDiscardAndGo = useCallback(() => {
    const link = pendingNav.current
    pendingNav.current = null
    setDraft(applied)
    setConfirmOpen(false)
    if (!link)
return
    bypassNav.current = true
    link.click()
  }, [applied])

  const resetLocal = useCallback(() => {
    const confirmMsg = t('settings.resetConfirm')
    if (typeof window === 'undefined' || !window.confirm(confirmMsg)) {
      return
    }

    // 1) Kendi localStorage anahtarlarimiz
    const ownKeys = [
      THEME_KEY,
      REDUCE_MOTION_KEY,
      MUSIC_KEY,
      'music-player-closed',
    ]
    for (const k of ownKeys) {
      try {
        localStorage.removeItem(k)
      }
 catch {
        /* noop */
      }
    }

    // 2) Istatistik anahtarlari (prefix taramasi) — proje sayaclari dahil
    //    (stats + viewed/downloaded dedup bayraklari).
    try {
      const toDelete: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (
          key
          && (key.startsWith('star-state:')
            || key.startsWith('project-stats:')
            || key.startsWith('project-viewed:')
            || key.startsWith('project-downloaded:')
            || key.startsWith('blog-stats:'))
        ) {
          toDelete.push(key)
        }
      }
      toDelete.forEach(k => localStorage.removeItem(k))
    }
 catch {
      /* noop */
    }

    // 3) DOM'a uygulanmis anlik durumu geri al.
    //    Eskiden yalnizca localStorage siliniyordu; attribute ve tema sinifi
    //    oldugu gibi kaliyordu → "sifirla" sozu tam tutmuyordu.
    try {
      document.documentElement.removeAttribute('data-reduce-motion')
    }
 catch {
      /* noop */
    }

    // 4) Tema ve dil tercihini de sifirla. Dil bir CEREZDE tutuluyor ve
    //    eskiden hic temizlenmiyordu; sifirlama sonrasi dil eski secimde
    //    kaliyordu.
    setTheme('auto')
    try {
      document.cookie = `${LOCALE_COOKIE}=auto; path=/; max-age=31536000; SameSite=Lax`
    }
 catch {
      /* noop */
    }
    setPref('auto')

    // Sifirla = kalici bir islem; taslak kirli kalmasin.
    const reset = readApplied('auto')
    setApplied(reset)
    setDraft(reset)
    setConfirmOpen(false)

    onOpenChange(false)
    router.refresh()
  }, [t, onOpenChange, router, setTheme, setPref])

  const themeOptions: {
    value: ThemeMode
    icon: React.ReactNode
    label: string
  }[] = [
    {
      value: 'auto',
      icon: <ThemeSystemIcon size={16} />,
      label: t('settings.auto'),
    },
    { value: 'light', icon: <SunIcon size={16} />, label: t('settings.light') },
    { value: 'dark', icon: <MoonIcon size={16} />, label: t('settings.dark') },
  ]

  // "Otomatik" secilirse hangi dilin kullanilacagini ETIKETIN ICINDE gosteriyoruz:
  // bayrak + isim — "Otomatik - 🇹🇷 Türkçe". `detected` tarayici dilinden (ve
  // bolgeden) hesaplanan gercek sonuctur; etiket tahmin degil, olculmus deger.
  // Bayrak `flagIcons`'tan gelir (26 ulke hazir); yoksa yalniz isim gosterilir.
  // `searchText`: arama JSX etiket yerine bu duz metinle karsilastirilir
  // ("Türkçe" yazinca bulunur).
  const AutoFlag = flagIcons[detected]
  const autoLabel = (
    <>
      {t('lang.auto')}
      {' - '}
      {AutoFlag && (
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center align-middle leading-none">
          <AutoFlag size={14} />
        </span>
      )}
      {` ${NATIVE_NAMES[detected]}`}
    </>
  )

  const localeOptions: {
    value: LocalePref
    icon?: React.ReactNode
    label: React.ReactNode
    searchText?: string
  }[] = [
    {
      value: 'auto',
      icon: <AutoIcon size={16} />,
      label: autoLabel,
      searchText: `${t('lang.auto')} ${NATIVE_NAMES[detected]}`,
    },
    ...LOCALES_READY.map((l) => {
      const Flag = flagIcons[l]
      return {
        value: l,
        icon: Flag ? <Flag size={16} /> : undefined,
        label: NATIVE_NAMES[l],
      }
    }),
  ]

  // ── İzinler (cihaza göre durum senkronu) ──────────────────
  const [deviceClass] = useState<DeviceClass>(() => detectDevice())
  const [notifyPerm, setNotifyPerm] = useState(() => notifyState())
  const [micPerm, setMicPerm] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown')

  // <html data-device>: CSS cihaz uyarlamaları (ör. TV'de 4px odak halkası)
  // bunu kullanır. Panel açılmadan da ayarlanır.
  useEffect(() => {
    document.documentElement.dataset.device = deviceClass
  }, [deviceClass])

  // Panel her açıkta izin durumlarını senkronla (durum tarayıcıdan değişmiş olabilir).
  useEffect(() => {
    if (!open)
      return
    setNotifyPerm(notifyState())
    let cancelled = false
    const permissions = navigator.permissions
    if (permissions?.query) {
      permissions.query({ name: 'microphone' as PermissionName })
        .then((p) => {
          if (cancelled)
            return
          setMicPerm(p.state === 'granted' ? 'granted' : p.state === 'denied' ? 'denied' : 'prompt')
        })
        .catch(() => setMicPerm('unknown'))
    }
    else {
      setMicPerm('unknown')
    }
    return () => {
      cancelled = true
    }
  }, [open])

  const allowNotify = useCallback(async () => {
    setNotifyPerm(await askNotify())
  }, [])

  const allowMic = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicPerm('unknown')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(t => t.stop())
      setMicPerm('granted')
    }
    catch {
      setMicPerm('denied')
    }
  }, [])

  const cur = draft ?? applied

  /*
    DAR EKRAN (mobil): Ayarlar açılınca sol çekmece kapanır ki altında kalmasın.
    Masaüstünde paneller AÇIK KALIR (kullanıcı isteği: "panellerin durumu
    değişmesin"), bu yüzden bu yalnızca <768px'te çalışır.
  */
  useEffect(() => {
    if (!open || typeof window === 'undefined') {
      return
    }
    // jsdom'da `matchMedia` yok — guard'sız test patlar.
    if (typeof window.matchMedia !== 'function') {
      return
    }
    if (window.matchMedia('(max-width: 767px)').matches) {
      window.dispatchEvent(new CustomEvent('sidebar:close'))
    }
  }, [open])

  return (
    <>
      <Drawer
        open={open}
        onClose={requestClose}
        title={t('settings.title')}
        /*
          ORTA ANA ALAN (2026-10-16, kullanıcı isteği): Ayarlar eskiden sağdan
          kayan dar bir çekmeceydi ("sağdaki artakalan dar alanı dolduruyor").
          Artık orta ana alanın üstüne oturur; sol/sağ paneller üstte kalıp
          tıklanabilir olur. Kapatma: X, Esc, dışına tıklama (sol/sağ panel
          veya aradaki boşluk).
        */
        side="middle"
        ariaLabel={t('settings.title')}
      >
        <div className="flex flex-col gap-6 px-6 pb-6">
          {/* Theme — taslak: `setTheme` HICIR cagrilmaz */}
          <Section
            title={t('settings.appearance')}
            icon={<CogIcon size={16} />}
          >
            <RadioGroup
              options={themeOptions}
              value={cur.theme}
              onChange={v => setDraft({ ...cur, theme: v as ThemeMode })}
              label={t('settings.themeLabel')}
            />
          </Section>

          {/* Language — taslak */}
          <Section
            title={t('settings.language')}
            icon={<GlobeIcon size={16} />}
          >
            {/*
              `TRANSLATED_LOCALES` kullanılır: yalnızca hazır UI sözlüğü olan
              diller listelenir; eksik çevirisi olan locale'ler seçilebilir
              seçenek olarak gösterilmez. 'auto' seçeneği ayrı ve her zaman
              korunur.
            */}
            <SearchableCombobox
              options={localeOptions}
              selected={[cur.pref]}
              onSelect={v => setDraft({ ...cur, pref: v as LocalePref })}
              onClear={() => setDraft({ ...cur, pref: 'auto' })}
              placeholder={t('settings.languageLabel')}
              searchPlaceholder={t('country.search')}
              ariaLabel={t('settings.languageLabel')}
            />
          </Section>

          {/* Motion — taslak */}
          <Section
            title={t('settings.motion')}
            icon={<RefreshCwIcon size={16} />}
          >
            <Toggle
              checked={cur.reduceMotion}
              onChange={v => setDraft({ ...cur, reduceMotion: v })}
              label={t('settings.reduceMotion')}
            />
          </Section>

          {/* İzinler — bu cihaza göre (telefon/tablet/bilgisayar/TV) */}
          <Section
            title={t('settings.permissions')}
            icon={<ShieldIcon size={16} />}
          >
            <p className="text-[11px] leading-snug text-foreground/50">
              {t('settings.permissionsDesc')}
            </p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-foreground/10 px-3 py-2">
              <span className="text-sm text-foreground/80">{t('settings.device')}</span>
              <span className="text-xs text-foreground/60">
                {t(deviceClass === 'phone'
                  ? 'settings.devicePhone'
                  : deviceClass === 'tablet'
                    ? 'settings.deviceTablet'
                    : deviceClass === 'tv'
                      ? 'settings.deviceTv'
                      : 'settings.deviceDesktop')}
              </span>
            </div>
            <PermRow
              icon={<BellIcon size={16} />}
              title={t('settings.notify')}
              status={notifyPerm === 'default'
                ? 'prompt'
                : notifyPerm === 'unsupported'
                  ? 'unsupported'
                  : notifyPerm}
              labels={{
                granted: t('settings.notifyGranted'),
                denied: t('settings.notifyDenied'),
                allow: t('settings.notifyAllow'),
                unsupported: t('settings.notifyUnsupported'),
                deniedNote: t('settings.deniedNote'),
              }}
              onAllow={() => {
                void allowNotify()
              }}
            />
            <PermRow
              icon={<MicIcon size={16} />}
              title={t('settings.mic')}
              status={micPerm}
              labels={{
                granted: t('settings.notifyGranted'),
                denied: t('settings.notifyDenied'),
                allow: t('settings.micAllow'),
                unsupported: t('settings.notifyUnsupported'),
                deniedNote: t('settings.deniedNote'),
              }}
              onAllow={() => {
                void allowMic()
              }}
            />
          </Section>

          {/*
            MÜZİK BÖLÜMÜ KALDIRILDI (2026-10-06, kullanıcı).

            Neden ölüydü: `content.settings.musicSrc` veri dosyasında YOK
            (`settings` = `{githubUsername, defaultTheme, backgroundImage}`).
            `layout.tsx` yalnızca `musicSrc` varsa `MusicPlayer` render ediyor,
            `footer.tsx` de `hasMusicPlayer = Boolean(musicSrc)` ile alt boşluğu
            ona göre ayarlıyor. Yani açık hiçbir şey yoktu — ayar yalnızca
            görünmez bir özelliği kontrol ediyordu.
          */}

          {/* Açılış animasyonu — ilk ziyarette bir kez oynar, buradan tekrar tetiklenir */}
          <button
            type="button"
            onClick={() => {
              void import('@/components/intro-overlay').then(m => m.replayIntro())
              onOpenChange(false)
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-foreground/10 px-3 py-2 text-sm text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <RefreshCwIcon size={14} />
            {t('settings.replayIntro')}
          </button>

          {/* Reset */}
          <button
            type="button"
            onClick={resetLocal}
            className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-foreground/10 px-3 py-2 text-sm text-foreground/70 transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
          >
            <RotateCcwIcon size={14} />
            {t('settings.reset')}
          </button>

          {/*
            Kaydet — panelin kapatma butonu/ESC ile ayni hizada. `dirty`
            degilse pasif (disabled): hicbir sey degismediyse kaydetmenin
            anlami yok.
          */}
          <button
            type="button"
            onClick={save}
            disabled={!dirty}
            className="sticky bottom-0 flex h-10 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-primary-fg bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
          >
            <CheckIcon size={15} />
            {t('settings.save')}
          </button>
        </div>
      </Drawer>

      {/*
        Kaydedilmemiş değişiklik onayı. Drawer ile aynı z-index'i kullanır
        ama DOM'da Drawer'dan SONRA gelir → aynı z'de üstte durur.
      */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('settings.unsavedTitle')}
      >
        <div className="flex flex-col gap-4 p-5">
          <p className="text-sm text-foreground/80">{t('settings.unsaved')}</p>
          <div className="flex flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-foreground/15 px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-foreground/5"
            >
              {t('common.no')}
            </button>
            <button
              type="button"
              onClick={
                pendingNav.current ? confirmDiscardAndGo : discardAndClose
              }
              className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger/90"
            >
              {t('common.yes')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

/**
 * Tek satır izin: ikon + başlık + durum/eylem. `prompt`/`unknown` durumunda
 * "İzin Ver" düğmesi gösterir (tarayıcıdan izin ister); `granted` yeşil ✓;
 * `denied` engellendi etiketi + çözüm notu; `unsupported` desteklenmiyor.
 */
function PermRow({
  icon,
  title,
  status,
  labels,
  onAllow,
}: {
  icon: React.ReactNode
  title: string
  status: 'granted' | 'denied' | 'prompt' | 'unsupported' | 'unknown'
  labels: {
    granted: string
    denied: string
    allow: string
    unsupported: string
    deniedNote: string
  }
  onAllow: () => void
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-foreground/10 px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm text-foreground/80">
          {icon}
          {title}
        </span>
        {status === 'granted' && (
          <span className="text-[11px] font-medium text-emerald-500">
            {labels.granted}
{' '}
✓
</span>
        )}
        {status === 'denied' && (
          <>
            <span className="text-[11px] font-medium text-foreground/50">{labels.denied}</span>
            <button
              type="button"
              onClick={onAllow}
              className="ml-2 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20"
            >
              {labels.allow}
            </button>
          </>
        )}
        {status === 'unsupported' && (
          <span className="text-[11px] text-foreground/50">{labels.unsupported}</span>
        )}
        {(status === 'prompt' || status === 'unknown') && (
          <button
            type="button"
            onClick={onAllow}
            className="rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20"
          >
            {labels.allow}
          </button>
        )}
      </div>
      {status === 'denied' && (
        <p className="text-[10px] leading-snug text-foreground/45">{labels.deniedNote}</p>
      )}
    </div>
  )
}

function Section({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground/60">
        {icon}
        {title}
      </div>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  )
}

function RadioGroup<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T, label: string, icon?: React.ReactNode }[]
  value: T
  onChange: (v: T) => void
  /** `aria-label` — ekran okuyucuya grubun ne olduğunu söyler. */
  label: string
}) {
  /*
    ERİŞİLEBİLİRLİK DÜZELTMESİ (2026-10-07, Playwright yazarken
    yakalandı): seçenekler düz `<button>` olarak basılıyordu. Bu, birbirini
    dışlayan (radio) bir grup olduğu halde ekran okuyucuya "hangi seçili?"
    bilgisini VERMİYORDU — kullanıcı koyu temanın açık olduğunu duyamıyor.

    Doğru semantik: kapsayıcı `role="radiogroup"`, her seçenek
    `role="radio"` + `aria-checked`.
  */
  return (
    <div
      className="grid grid-cols-3 gap-1.5"
      role="radiogroup"
      aria-label={label}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'border-primary/50 bg-primary/15 text-foreground'
                : 'border-foreground/10 text-foreground/70 hover:bg-foreground/5',
            )}
          >
            {o.icon}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2 text-sm text-foreground/80 transition-colors hover:bg-foreground/5"
    >
      <span>{label}</span>
      <span
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-foreground/20',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked && 'translate-x-4',
          )}
        />
      </span>
    </button>
  )
}
