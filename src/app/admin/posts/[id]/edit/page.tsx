import { notFound } from 'next/navigation'
import { PostEditor } from '@/components/admin/post-editor'
import { getPost } from '@/lib/blog-db'

export const metadata = {
  title: 'Yazıyı Düzenle — Admin',
  robots: { index: false, follow: false },
}

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await getPost(id)
  if (!post)
    notFound()
  return <PostEditor post={post} />
}
