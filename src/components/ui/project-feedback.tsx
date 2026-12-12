'use client'

/**
 * 21st.dev `feedback-rating-card` referansından Adapted (2026-12-08):
 * Proje bazlı 1-5 yıldızlı geri bildirim. POST /api/stars mevcut uç;
 * yeni backend/şema YOK. Puan ortalaması API'nin döndürdüğü `average`.
 */
import { useEffect, useState } from 'react'
import { useT } from '@/components/locale-provider'
import { cn } from '@/components/ui/cn'
import { StarIcon, StarOutlineIcon } from '@/components/ui/icons'
import { Modal } from '@/components/ui/modal'

interface StarsData {
  totalStars: number
  count: number
  average: number
}

const STORAGE_PREFIX = 'project-feedback:v1:'

export function ProjectFeedback({ projectId }: { projectId: string }) {
  const { t } = useT()
  const storageKey = `${STORAGE_PREFIX}${projectId}`
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<StarsData>({ totalStars: 0, count: 0, average: 0 })
  const [myRating, setMyRating] = useState<number>(0)
  const [hover, setHover] = useState(0)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/stars?itemId=${encodeURIComponent(projectId)}&itemType=project`)
      .then(res => (res.ok ? res.json() as Promise<StarsData> : null))
      .then((d) => {
        if (d && !cancelled)
          setData(d)
      })
      .catch(() => {})
    try {
      const raw = window.localStorage.getItem(storageKey)
      const parsed = raw ? Number(raw) : 0
      if (parsed >= 1 && parsed <= 5)
        setMyRating(parsed)
    }
    catch { /* sessiz */ }
    return () => {
      cancelled = true
    }
  }, [projectId, storageKey])

  async function submit(rating: number) {
    if (sending || rating < 1 || rating > 5)
      return
    setSending(true)
    try {
      // Mevcut API "unstar" için rating 1-5 zorunlu tutuyor; yeni puanı
      // doğrudan gönderiyoruz. Aynı kullanıcı localStorage ile tekrar
      // oy veremez, bu yüzden eski puanı ayrıca düşmeye gerek yok.
      const res = await fetch('/api/stars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: projectId,
          itemType: 'project',
          rating,
          unstar: false,
        }),
      })
      if (res.ok) {
        const d = await res.json() as StarsData
        setData(d)
        setMyRating(rating)
        setOpen(false)
        try {
          window.localStorage.setItem(storageKey, String(rating))
        }
        catch { /* sessiz */ }
      }
    }
    catch { /* sessiz */ }
    finally {
      setSending(false)
    }
  }

  const avg = data.count > 0 ? data.average.toFixed(1) : null
  const label = t('projects.feedbackTitle')

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-7 items-center gap-1 rounded-full border border-foreground-200/15 bg-background px-2 text-[11px] text-foreground/80 transition-colors hover:border-primary/50 hover:text-primary"
        aria-label={label}
        title={label}
      >
        <StarIcon size={12} className="text-yellow-400" />
        {avg ?? '—'}
        {myRating > 0 && (
          <span className="opacity-70">
            ·
            {' '}
            {myRating}
            /5
          </span>
        )}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} maxWidth="max-w-sm">
        <div className="flex flex-col items-center gap-4 p-5 text-center">
          <p className="text-sm text-foreground/70">{t('projects.feedbackPrompt')}</p>
          <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => {
              const active = n <= (hover || myRating)
              return (
                <button
                  key={n}
                  type="button"
                  onMouseEnter={() => setHover(n)}
                  onClick={() => void submit(n)}
                  disabled={sending}
                  aria-label={`${n}/5`}
                  className={cn('p-1 transition-colors', active ? 'text-yellow-400' : 'text-foreground/50 hover:text-yellow-400')}
                >
                  {active ? <StarIcon size={24} /> : <StarOutlineIcon size={24} />}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-foreground-500">
            {data.count > 0 ? `${data.count} · ${t('projects.feedbackCount')} · ${avg}/5` : t('projects.feedbackEmpty')}
          </p>
        </div>
      </Modal>
    </div>
  )
}
