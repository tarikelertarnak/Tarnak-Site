'use client'

import type { BlogPostRow } from '@/lib/blog-db'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Drawer } from '@/components/ui/drawer'
import { sanitizePostHtml } from '@/lib/post-schema'

// Tiptap yalnızca bu istemci bileşeninde yüklenir; admin dışındaki yolları etkilemez.
const PostTiptapEditor = dynamic(() => import('@/components/admin/post-tiptap-editor').then(m => m.PostTiptapEditor), {
  ssr: false,
  loading: () => <p className="py-8 text-sm text-foreground-500">Editör yükleniyor…</p>,
})

type Status = 'draft' | 'scheduled' | 'published' | 'archived'

export function PostEditor({ post }: { post?: BlogPostRow }) {
  const router = useRouter()
  const [title, setTitle] = useState(post?.title ?? '')
  const [subtitle, setSubtitle] = useState(post?.subtitle ?? '')
  const [contentHtml, setContentHtml] = useState(post?.content_html ?? '')
  const [slug, setSlug] = useState(post?.slug ?? '')
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '')
  const [status, setStatus] = useState<Status>(post?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(post?.published_at?.slice(0, 16) ?? '')
  const [tags, setTags] = useState<string[]>(post?.tags ?? [])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function payload() {
    return {
      title,
      subtitle,
      contentHtml,
      slug: slug || undefined,
      excerpt,
      status,
      publishedAt: status === 'scheduled' && publishedAt ? new Date(publishedAt).toISOString() : null,
      tags,
    }
  }

  const save = useCallback(async (autosave = false) => {
    if (!title.trim()) {
      if (!autosave)
setError('Başlık zorunlu.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(post ? `/api/admin/posts/${post.id}` : '/api/admin/posts', {
        method: post ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      })
      const json = await res.json().catch(() => null) as { success?: boolean, message?: string, post?: BlogPostRow } | null
      if (!res.ok || !json?.success) {
        setError(json?.message || 'Kaydedilemedi.')
        return
      }
      setSavedAt(new Date().toLocaleTimeString('tr-TR'))
      if (!post && json.post) {
        window.history.replaceState(null, '', `/admin/posts/${json.post.id}/edit`)
        router.replace(`/admin/posts/${json.post.id}/edit`)
      }
    }
    catch {
      setError('Ağ hatası — kaydedilemedi.')
    }
    finally {
      setSaving(false)
    }
  }, [title, subtitle, contentHtml, slug, excerpt, status, publishedAt, tags, post, router])

  useEffect(() => {
    if (!post)
      return
    timer.current = setTimeout(() => { void save(true) }, 3000)
    return () => {
 if (timer.current)
clearTimeout(timer.current)
}
  }, [post, save])

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button variant="ghost" onPress={() => router.push('/admin/posts')}>← Yazılar</Button>
        <span className="flex-1" />
        {savedAt && (
<span className="text-xs text-foreground-500">
Son kayıt:
{savedAt}
</span>
)}
        <Button variant="bordered" onPress={() => setSettingsOpen(true)}>Ayarlar</Button>
        <Button variant="bordered" onPress={() => setPreview(v => !v)}>{preview ? 'Düzenle' : 'Önizle'}</Button>
        <Button color="primary" isLoading={saving} onPress={() => void save()}>Kaydet</Button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-danger-50/10 p-3 text-sm text-danger-500">{error}</p>}

      {preview ? (
        <article className="markdown-body rounded-xl border border-foreground/10 p-6">
          <h1 className="mb-1 text-2xl font-bold">{title || 'Başlık'}</h1>
          {subtitle && <p className="mb-4 text-foreground-600">{subtitle}</p>}
          {/* Önizleme de kayıt yolundaki gibi sanitize edilir (güvenlik denetimi 2026-12-11). */}
          <div dangerouslySetInnerHTML={{ __html: sanitizePostHtml(contentHtml) }} />
        </article>
      ) : (
        <div className="space-y-4">
          <input
            aria-label="Başlık"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Yazı başlığı"
            className="w-full border-b border-foreground/20 bg-transparent py-3 text-2xl font-bold outline-none focus:border-primary"
          />
          <input
            aria-label="Alt başlık"
            value={subtitle}
            onChange={e => setSubtitle(e.target.value)}
            placeholder="Alt başlık (isteğe bağlı)"
            className="w-full bg-transparent py-1 text-base text-foreground-600 outline-none"
          />
          <PostTiptapEditor content={contentHtml} onChange={setContentHtml} />
        </div>
      )}

      <Drawer open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Yazı ayarları" side="right">
        <div className="space-y-4 p-4 text-sm">
          <label className="block">
            <span className="mb-1 block font-medium">Slug</span>
            <input value={slug} onChange={e => setSlug(e.target.value)} placeholder="yazi-slug" className="w-full rounded-md border border-foreground/20 bg-transparent p-2" />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">Durum</span>
            <select value={status} onChange={e => setStatus(e.target.value as Status)} className="w-full rounded-md border border-foreground/20 bg-background p-2">
              <option value="draft">Taslak</option>
              <option value="scheduled">Zamanlı</option>
              <option value="published">Yayında</option>
              <option value="archived">Arşiv</option>
            </select>
          </label>
          {status === 'scheduled' && (
            <label className="block">
              <span className="mb-1 block font-medium">Yayın tarihi</span>
              <input type="datetime-local" value={publishedAt} onChange={e => setPublishedAt(e.target.value)} className="w-full rounded-md border border-foreground/20 bg-transparent p-2" />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block font-medium">Özet</span>
            <textarea value={excerpt} onChange={e => setExcerpt(e.target.value)} rows={3} className="w-full rounded-md border border-foreground/20 bg-transparent p-2" />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">Etiketler (virgülle)</span>
            <input
              value={tags.join(', ')}
              onChange={e => setTags(e.target.value.split(',').map(t => t.trim()).filter(Boolean))}
              className="w-full rounded-md border border-foreground/20 bg-transparent p-2"
            />
          </label>
        </div>
      </Drawer>
    </main>
  )
}
