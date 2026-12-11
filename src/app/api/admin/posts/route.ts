import { NextResponse } from 'next/server'
import { createPost, listPosts } from '@/lib/blog-db'
import { postCreateSchema, sanitizePostHtml } from '@/lib/post-schema'
import { guardWrite } from '@/lib/rate-guard'
import { isAdminUser } from '@/lib/supabase/session'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  if (!(await isAdminUser()))
    return NextResponse.json({ success: false, message: 'Yetkisiz.' }, { status: 401 })
  const url = new URL(req.url)
  const posts = await listPosts({
    status: url.searchParams.get('status') ?? undefined,
    search: url.searchParams.get('search') ?? undefined,
    includeDeleted: url.searchParams.get('includeDeleted') === '1',
  })
  return NextResponse.json({ success: true, posts })
}

export async function POST(req: Request) {
  const denied = await guardWrite(req, 'admin-posts')
  if (denied)
    return denied
  if (!(await isAdminUser()))
    return NextResponse.json({ success: false, message: 'Yetkisiz.' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = postCreateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: 'Geçersiz yazı verisi.', details: parsed.error.issues },
      { status: 400 },
    )
  }
  const post = await createPost({
    ...parsed.data,
    contentHtml: sanitizePostHtml(parsed.data.contentHtml),
  })
  if (!post)
    return NextResponse.json({ success: false, message: 'Yazı veritabanına kaydedilemedi.' }, { status: 500 })
  return NextResponse.json({ success: true, post }, { status: 201 })
}
