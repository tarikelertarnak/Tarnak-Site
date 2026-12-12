import { NextResponse } from 'next/server'
import { getPost, softDeletePost, updatePost } from '@/lib/blog-db'
import { postUpdateSchema, sanitizePostHtml } from '@/lib/post-schema'
import { guardWrite } from '@/lib/rate-guard'
import { isAdminUser } from '@/lib/supabase/session'

export const dynamic = 'force-dynamic'

interface Ctx {
  params: Promise<{ id: string }>
}

export async function GET(_req: Request, { params }: Ctx) {
  if (!(await isAdminUser()))
    return NextResponse.json({ success: false, message: 'Yetkisiz.' }, { status: 401 })
  const { id } = await params
  const post = await getPost(id)
  if (!post)
    return NextResponse.json({ success: false, message: 'Yazı bulunamadı.' }, { status: 404 })
  return NextResponse.json({ success: true, post })
}

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guardWrite(req, 'admin-posts')
  if (denied)
    return denied
  if (!(await isAdminUser()))
    return NextResponse.json({ success: false, message: 'Yetkisiz.' }, { status: 401 })
  const { id } = await params
  const body = await req.json().catch(() => null)
  const parsed = postUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: 'Geçersiz yazı verisi.', details: parsed.error.issues },
      { status: 400 },
    )
  }
  if (Object.keys(parsed.data).length === 0)
    return NextResponse.json({ success: false, message: 'Güncellenecek alan yok.' }, { status: 400 })
  const input = parsed.data.contentHtml !== undefined
    ? { ...parsed.data, contentHtml: sanitizePostHtml(parsed.data.contentHtml) }
    : parsed.data
  const post = await updatePost(id, input)
  if (!post)
    return NextResponse.json({ success: false, message: 'Yazı bulunamadı veya güncellenemedi.' }, { status: 404 })
  return NextResponse.json({ success: true, post })
}

export async function DELETE(req: Request, { params }: Ctx) {
  const denied = await guardWrite(req, 'admin-posts')
  if (denied)
    return denied
  if (!(await isAdminUser()))
    return NextResponse.json({ success: false, message: 'Yetkisiz.' }, { status: 401 })
  const { id } = await params
  const result = await softDeletePost(id)
  if (result === 'not-found')
    return NextResponse.json({ success: false, message: 'Yazı bulunamadı.' }, { status: 404 })
  if (result !== 'ok')
    return NextResponse.json({ success: false, message: 'Yazı silinemedi.' }, { status: 500 })
  return NextResponse.json({ success: true, message: 'Yazı arşive alındı.' })
}
