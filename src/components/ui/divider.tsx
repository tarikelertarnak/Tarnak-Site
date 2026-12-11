import { cn } from '@/components/ui/cn'

/**
 * İnce yatay ayraç (antd Divider yerine — antd yalnızca `className` ile
 * kullanılan bu çizgi için taşınmaz; @lobehub/ui ana export'unda da Divider yok).
 * ponytail: 5 satırlık yerel bileşen; kenarlık rengi tasarım jetonundan gelir,
 * antd'ın yatay/dashed/vertical varyantlarına gerek yok.
 */
export function Divider({ className }: { className?: string }) {
  return (
    <div
      role="separator"
      aria-hidden="true"
      className={cn('h-px w-full bg-border', className)}
    />
  )
}
