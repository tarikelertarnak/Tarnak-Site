'use client'

import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface VisitorEntry {
  visitorId: string
  name: string
  handle: string | null
  avatar: string | null
  signedIn: boolean
  path: string | null
  day: string
  seenAt: string | null
}

interface VisitorStats {
  today: number | null
  last7: number | null
  last30: number | null
  total: number | null
  visitors?: VisitorEntry[]
}

/**
 * Genel Bakış — Ziyaretçi kartı: 4 sayı (bugün / 7 gün / 30 gün / toplam).
 *
 * "Kendi ziyaretlerimi sayma" anahtarı 2026-10-20'de KALDIRILDI (kullanıcı
 * isteği) — `visits` tablosu canlıda yok, anahtar zaten işe yaramıyordu.
 *
 * Sayılar `null` olduğunda veri bilinmiyor (tablo yok / migration henüz
 * çalışmamış) — "0" ile karıştırılmaz, "—" gösterilir.
 */
export function VisitorCard() {
  const [stats, setStats] = useState<VisitorStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/api/admin/visits', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok)
          throw new Error('unauthorized')
        return await r.json() as VisitorStats
      })
      .then((data) => {
        if (alive) {
          setStats(data)
          setLoading(false)
        }
      })
      .catch(() => {
        if (alive) {
          setError('Ziyaret verisi okunamadı')
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [])

  const num = (v: number | null | undefined) => (v === null || v === undefined ? '—' : String(v))

  return (
    <div className="flex flex-col gap-1 rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3">
      <div className="flex items-center gap-1.5 text-foreground/60">
        <Icon icon="mdi:eye-outline" width={15} height={15} />
        <span className="text-xs">Ziyaretçi (tekil kişi)</span>
      </div>

      {loading
        ? (
            <div
              aria-label="Ziyaret sayıları yükleniyor"
              className="grid grid-cols-2 gap-1 sm:grid-cols-4"
            >
              {['Bugün', '7 gün', '30 gün', 'Toplam'].map(label => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <Skeleton className="h-6 w-10" />
                  <span className="text-[10px] text-foreground/50">{label}</span>
                </div>
              ))}
            </div>
          )
        : (
            <>
              <div className="grid grid-cols-2 gap-1 text-center sm:grid-cols-4">
                <div className="flex flex-col">
                  <span className="text-lg font-semibold tabular-nums text-foreground" aria-label="Bugün">
                    {num(stats?.today)}
                  </span>
                  <span className="text-[10px] text-foreground/50">Bugün</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-semibold tabular-nums text-foreground" aria-label="Son 7 gün">
                    {num(stats?.last7)}
                  </span>
                  <span className="text-[10px] text-foreground/50">7 gün</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-semibold tabular-nums text-foreground" aria-label="Son 30 gün">
                    {num(stats?.last30)}
                  </span>
                  <span className="text-[10px] text-foreground/50">30 gün</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-semibold tabular-nums text-foreground" aria-label="Toplam">
                    {num(stats?.total)}
                  </span>
                  <span className="text-[10px] text-foreground/50">Toplam</span>
                </div>
              </div>

              <p className="mt-1 text-[10px] text-foreground/40">
                Aynı tarayıcı girişli/girişsiz tek kişi sayılır.
              </p>
              {error && (
                <p className="mt-1 text-[10px] text-danger">{error}</p>
              )}

              {/* 2026-12-17 (Boss): "girenler kim?" — son ziyaretçi listesi. */}
              <div className="mt-2 border-t border-foreground/10 pt-2">
                <p className="mb-1 text-[11px] font-medium text-foreground/60">
                  Son ziyaretçiler
                </p>
                {!stats?.visitors || stats.visitors.length === 0
                  ? (
                      <p className="py-1 text-center text-[10px] text-foreground/40">
                        Henüz kayıt yok (visits tablosu boş/eksik)
                      </p>
                    )
                  : (
                      <ul className="flex max-h-40 flex-col divide-y divide-foreground/10 overflow-y-auto">
                        {stats.visitors.map(v => (
                          <li key={v.visitorId} className="flex items-center gap-2 py-1 text-[11px]">
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
                              {v.avatar
                                ? <img src={v.avatar} alt="" className="h-5 w-5 rounded-full object-cover" />
                                : (v.name.slice(0, 1).toUpperCase())}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-foreground" title={v.name}>
                              {v.name}
                              {v.handle && (
                                <span className="ml-1 text-foreground/40">
@
{v.handle}
</span>
                              )}
                            </span>
                            {!v.signedIn && (
                              <span className="shrink-0 rounded bg-foreground/10 px-1 text-[9px] text-foreground/50">
                                misafir
                              </span>
                            )}
                            <span className="shrink-0 truncate text-foreground/40" title={v.path ?? ''}>
                              {v.path ?? '—'}
                            </span>
                            <span className="shrink-0 text-foreground/40">{v.day}</span>
                          </li>
                        ))}
                      </ul>
                    )}
              </div>
            </>
          )}
    </div>
  )
}
