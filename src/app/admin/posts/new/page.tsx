import { PostEditor } from '@/components/admin/post-editor'

export const metadata = {
  title: 'Yeni Yazı — Admin',
  robots: { index: false, follow: false },
}

export default function NewPostPage() {
  return <PostEditor />
}
