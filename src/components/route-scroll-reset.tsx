'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { resetScrollPosition } from '@/lib/scroll'

/**
 * App Router, sayfa geçişinde mevcut scroll konumunu koruyabiliyor.
 * Aynı pathname içindeki bölüm çapasına dokunmaz; yalnızca gerçek rota
 * değişiminde belgeyi en üste alır.
 */
export function RouteScrollReset() {
  const pathname = usePathname()
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    resetScrollPosition()
  }, [pathname])

  return null
}
