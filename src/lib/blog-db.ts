import type { SupabaseClient } from '@supabase/supabase-js'
import type { PostCreateInput, PostUpdateInput } from '@/lib/post-schema'
import { sanitizePostHtml } from '@/lib/post-schema'
import { createOptionalAdminClient } from '@/lib/supabase/admin'

export interface BlogPostRow {
  id: string
  slug: string
  title: string
  subtitle: string | null
  excerpt: string | null
  content_html: string | null
  cover_url: string | null
  status: 'draft' | 'scheduled' | 'published' | 'archived'
  published_at: string | null
  seo_title: string | null
  seo_description: string | null
  version: number
  created_at: string
  updated_at: string
  deleted_at: string | null
  tags?: string[] | null
}

const POST_COLUMNS = 'id, slug, title, subtitle, excerpt, content_html, cover_url, status, published_at, seo_title, seo_description, version, created_at, updated_at, deleted_at'

function getDb(): SupabaseClient | null {
  return createOptionalAdminClient()
}

function toDbValues(input: Partial<PostCreateInput & PostUpdateInput>) {
  const values: Record<string, unknown> = {}
  if (input.title !== undefined)
values.title = input.title
  if (input.subtitle !== undefined)
values.subtitle = input.subtitle || ''
  if (input.excerpt !== undefined)
values.excerpt = input.excerpt || ''
  if (input.contentHtml !== undefined)
values.content_html = sanitizePostHtml(input.contentHtml)
  if (input.slug !== undefined && input.slug)
values.slug = input.slug
  if (input.status !== undefined)
values.status = input.status
  if (input.publishedAt !== undefined)
values.published_at = input.publishedAt
  if (input.seoTitle !== undefined)
values.seo_title = input.seoTitle || null
  if (input.seoDescription !== undefined)
values.seo_description = input.seoDescription || null
  if (input.coverUrl !== undefined)
values.cover_url = input.coverUrl || null
  return values
}

async function syncTags(db: SupabaseClient, postId: string, tags: string[]) {
  const normalized = [...new Set(tags.map(t => t.trim()).filter(Boolean))].slice(0, 12)
  await db.from('blog_post_tags').delete().eq('post_id', postId)
  if (!normalized.length)
    return
  for (const label of normalized) {
    const tagSlug = label.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğıüşöç]+/gi, '-').replace(/^-|-$/g, '') || 'etiket'
    await db.from('blog_tags').upsert({ slug: tagSlug, label }, { onConflict: 'slug' })
    const { data: tag } = await db.from('blog_tags').select('id').eq('slug', tagSlug).maybeSingle()
    if (tag?.id)
      await db.from('blog_post_tags').upsert({ post_id: postId, tag_id: tag.id }, { onConflict: 'post_id,tag_id' })
  }
}

export async function listPosts(options: { status?: string, search?: string, includeDeleted?: boolean } = {}): Promise<BlogPostRow[]> {
  const db = getDb()
  if (!db)
    return []
  let query = db.from('blog_posts').select(POST_COLUMNS)
  if (!options.includeDeleted)
    query = query.is('deleted_at', null)
  if (options.status && options.status !== 'all')
    query = query.eq('status', options.status)
  if (options.search?.trim())
    query = query.or(`title.ilike.%${options.search.trim()}%,slug.ilike.%${options.search.trim()}%`)
  const { data, error } = await query.order('updated_at', { ascending: false }).limit(200)
  if (error) {
    console.error('[blog-db] listPosts:', error.message)
    return []
  }
  return (data ?? []) as BlogPostRow[]
}

export async function getPost(id: string): Promise<BlogPostRow | null> {
  const db = getDb()
  if (!db)
    return null
  const { data } = await db.from('blog_posts').select(POST_COLUMNS).eq('id', id).is('deleted_at', null).maybeSingle()
  return data as BlogPostRow | null
}

export async function createPost(input: PostCreateInput, authorId?: string | null): Promise<BlogPostRow | null> {
  const db = getDb()
  if (!db)
    return null
  const values = toDbValues(input)
  values.author_id = authorId ?? null
  values.published_at = input.publishedAt ?? (input.status === 'published' ? new Date().toISOString() : null)
  const { data, error } = await db.from('blog_posts').insert(values).select(POST_COLUMNS).single()
  if (error || !data) {
    console.error('[blog-db] createPost:', error?.message)
    return null
  }
  if (input.tags?.length)
    await syncTags(db, data.id, input.tags)
  await db.from('blog_post_revisions').insert({
    post_id: data.id,
    version: 1,
    title: data.title,
    content_html: data.content_html ?? '',
    snapshot: values,
  })
  return data as BlogPostRow
}

export async function updatePost(id: string, input: PostUpdateInput, authorId?: string | null): Promise<BlogPostRow | null> {
  const db = getDb()
  if (!db)
    return null
  const current = await getPost(id)
  if (!current)
    return null
  const values = toDbValues(input)
  values.version = current.version + 1
  if (input.publishedAt === undefined && input.status === 'published' && current.status !== 'published')
    values.published_at = new Date().toISOString()
  if (authorId)
    values.author_id = authorId
  const { data, error } = await db.from('blog_posts').update(values).eq('id', id).eq('version', current.version).select(POST_COLUMNS).maybeSingle()
  if (error || !data) {
    console.error('[blog-db] updatePost:', error?.message)
    return null
  }
  await db.from('blog_post_revisions').insert({
    post_id: id,
    version: data.version,
    title: data.title,
    content_html: data.content_html ?? '',
    snapshot: values,
  })
  if (input.tags)
    await syncTags(db, id, input.tags)
  return data as BlogPostRow
}

/** Yumuşak silme — veri kaybı yok, geri alınabilir. */
export async function softDeletePost(id: string): Promise<'ok' | 'not-found' | 'error'> {
  const db = getDb()
  if (!db)
    return 'error'
  const { data, error } = await db.from('blog_posts').update({ deleted_at: new Date().toISOString() }).eq('id', id).is('deleted_at', null).select('id').maybeSingle()
  if (error)
    return 'error'
  return data ? 'ok' : 'not-found'
}

/** Okuma yolunda zamanlanmış yazıları yayına alır (best-effort). */
export async function publishScheduledPosts(): Promise<void> {
  const db = getDb()
  if (!db)
    return
  const { error } = await db.from('blog_posts').update({ status: 'published' }).eq('status', 'scheduled').is('deleted_at', null).lte('published_at', new Date().toISOString())
  if (error)
    console.warn('[blog-db] publishScheduledPosts:', error.message)
}

/** Public listeleme: yalnızca yayında olan, silinmemiş yazılar. */
export async function listPublishedPosts(): Promise<BlogPostRow[]> {
  const db = getDb()
  if (!db)
    return []
  const { data, error } = await db.from('blog_posts').select(POST_COLUMNS).eq('status', 'published').is('deleted_at', null).or(`published_at.is.null,published_at.lte.${new Date().toISOString()}`).order('published_at', { ascending: false }).limit(200)
  if (error) {
    console.warn('[blog-db] listPublishedPosts:', error.message)
    return []
  }
  return (data ?? []) as BlogPostRow[]
}
