import { PostsManager } from '@/components/admin/posts-manager'

export const metadata = {
  title: 'Blog Yazıları — Admin',
  robots: { index: false, follow: false },
}

export default function AdminPostsPage() {
  return <PostsManager />
}
