'use client'

import type { ReactNode } from 'react'
import type { SessionUser } from '@/lib/supabase/session'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * Üyelere özel sayfaların istemci kapısı (2026-12-07, Boss).
 *
 * `/uses` ve `/changelog` herkese açık görünüyordu; `/admin` gibi
 * `/login?next=<route>` akışına girmeleri istendi. Kök layout
 * `force-static` olduğu için sunucuda `cookies()` BOŞ döner (bkz.
 * `admin-gate.tsx` kök neden notu). Bu yüzden oturum, aynı desenle
 * istemcide `/api/admin/session` üzerinden okunur ve yönlendirme
 * `router.replace` ile yapılır. ZORUNLU yetki sınırı API katmanındadır;
 * burası yalnızca UX kapısıdır.
 */
export function LoginRequiredGate({
  next,
  children,
}: {
  /** Girişten sonra dönülecek yol, örn. `/uses`. */
  next: string
  children: ReactNode
}) {
  const router = useRouter()
  const [state, setState] = useState<'loading' | 'ready' | 'redirecting'>('loading')

  useEffect(() => {
    let iptal = false

    async function ac() {
      try {
        const res = await fetch('/api/admin/session', { cache: 'no-store' })
        const json = await res.json().catch(() => null) as {
          user?: SessionUser | null
        } | null
        if (iptal)
          return

        if (json?.user) {
          setState('ready')
          return
        }
      }
      catch {
        // Okunamayan oturum = oturum yok; aşağıda girişe yönlendir.
      }
      if (!iptal) {
        setState('redirecting')
        router.replace(`/login?next=${encodeURIComponent(next)}`)
      }
    }

    void ac()
    return () => {
      iptal = true
    }
  }, [next, router])

  if (state !== 'ready') {
    /* 2026-12-08 Boss: "/chat yenilenince ilk yükleme sayfanın tamamını
       kapsamıyor". min-h-[60vh] altı boş bırakıyordu; artık kalan ekranın
       tamamını kaplar ve sohbetin kendi iskelet diliyle yüklenir. */
    return (
      <main
        id="main"
        className="flex h-full min-h-[calc(100dvh-var(--header-height))] w-full items-center justify-center bg-[var(--tsurface-0)] px-4 py-8 text-sm text-foreground-500"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="w-full max-w-3xl space-y-2">
          <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-foreground/10" />
          <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-foreground/10" />
          <div className="h-10 w-3/5 animate-pulse rounded-2xl bg-foreground/10" />
          {state === 'redirecting' && (
            <p className="pt-2 text-center">Giriş sayfasına yönlendiriliyorsunuz…</p>
          )}
        </div>
      </main>
    )
  }

  return <>{children}</>
}
