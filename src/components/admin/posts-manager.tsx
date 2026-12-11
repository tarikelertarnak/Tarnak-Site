'use client'

import type { BlogPostRow } from '@/lib/blog-db'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export function PostsManager() {
  const [posts, setPosts] = useState<BlogPostRow[]>([])
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams({ status })
      if (search.trim())
        qs.set('search', search.trim())
      const res = await fetch(`/api/admin/posts?${qs}`, { cache: 'no-store' })
      const json = await res.json().catch(() => null) as { success?: boolean, posts?: BlogPostRow[], message?: string } | null
      if (!res.ok || !json?.success) {
        setError(json?.message || 'Yazılar yüklenemedi.')
        return
      }
      setPosts(json.posts ?? [])
    }
    catch {
      setError('Ağ hatası — yazılar yüklenemedi.')
    }
    finally {
      setLoading(false)
    }
  }, [status, search])

  useEffect(() => {
    const t = setTimeout(() => { void load() }, 200)
    return () => clearTimeout(t)
  }, [load])

  async function remove(id: string) {
    if (!window.confirm('Bu yazı arşive alınacak (geri alınabilir). Devam?'))
      return
    setDeleting(id)
    try {
      const res = await fetch(`/api/admin/posts/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { message?: string } | null
        setError(json?.message || 'Silinemedi.')
        return
      }
      await load()
    }
    finally {
      setDeleting(null)
    }
  }

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Blog Yazıları</h1>
        <span className="flex-1" />
        <Button color="primary" href="/admin/posts/new">+ Yeni yazı</Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          aria-label="Yazı ara"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Başlık veya slug ara…"
          className="min-w-48 flex-1 rounded-md border border-foreground/20 bg-transparent p-2 text-sm"
        />
        <select aria-label="Durum filtresi" value={status} onChange={e => setStatus(e.target.value)} className="rounded-md border border-foreground/20 bg-background p-2 text-sm">
          <option value="all">Tümü</option>
          <option value="draft">Taslak</option>
          <option value="scheduled">Zamanlı</option>
          <option value="published">Yayında</option>
          <option value="archived">Arşiv</option>
        </select>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-danger-50/10 p-3 text-sm text-danger-500">{error}</p>}
      {loading ? (
        <p className="py-12 text-center text-sm text-foreground-500">Yükleniyor…</p>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-foreground/20 p-12 text-center">
          <p className="text-sm text-foreground-600">Bu filtreye uyan yazı yok.</p>
          <Link href="/admin/posts/new" className="mt-2 inline-block text-sm text-primary underline">İlk yazını oluştur</Link>
        </div>
      ) : (
        <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/10">
          {posts.map(post => (
            <li key={post.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/posts/${post.id}/edit`} className="font-medium hover:text-primary">{post.title}</Link>
                <p className="truncate text-xs text-foreground-500">
/
{post.slug}
{' '}
·
{new Date(post.updated_at).toLocaleString('tr-TR')}
{' '}
· v
{post.version}
</p>
              </div>
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-primary">{post.status}</span>
              <Button variant="ghost" size="sm" isDisabled={deleting === post.id} onPress={() => void remove(post.id)}>Arşivle</Button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
