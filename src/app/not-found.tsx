import type { Metadata } from 'next'
import Link from 'next/link'
import { FileQuestionIcon } from '@/components/ui/icons'
import { t } from '@/lib/i18n'
import { getStaticLocale } from '@/lib/i18n-server'

export const metadata: Metadata = {
  title: 'Sayfa bulunamadı — Tarık Eler',
  robots: { index: false, follow: false },
}

export default async function NotFound() {
  const locale = await getStaticLocale()
  const tr = (key: string) => t(locale, key)

  return (
    <div className="min-h-screen w-full relative">
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 sm:px-6 py-28 sm:py-36 text-center">
        <FileQuestionIcon size={112} className="text-primary/80" />
        <h1 className="text-2xl sm:text-3xl font-bold">
          {tr('notFound.title')}
        </h1>
        <p className="max-w-md text-foreground-500 text-sm sm:text-base">
          {tr('notFound.desc')}
        </p>
        <div className="flex flex-col xs:flex-row gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground/10 px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/20"
          >
            <svg
              viewBox="0 0 24 24"
              width={18}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            {tr('notFound.home')}
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/40 px-5 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            {tr('notFound.projects')}
            <svg
              viewBox="0 0 24 24"
              width={18}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  )
}
