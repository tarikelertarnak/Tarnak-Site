'use client'

import type { ContributionCalendar } from '@/lib/github-contributions'
import { ContributionGraph } from '@/components/now/contribution-graph'

/**
 * `/now` sayfasının GitHub bloğu (2026-12-19 Boss).
 *
 * Sadece katkı isı haritası (Activity overview) gösterir.
 * Profil kartındaki istatistikler (repos/stars/followers) artık
 * GithubProfileIframe bileşeninde (iframe içinde) gösteriliyor —
 * bu bileşende DUPLICATE olmaması için KALDIRILDI.
 *
 * Sunucu bileşeni veriyi build sırasındaki snapshot'tan okur,
 * burada yalnız çizim yapılır. İstemci tarafında AĞ ÇAĞRISI YOK —
 * `force-static` sayfada boş "yükleniyor" durumu oluşmasın diye.
 */
export function NowGithub({
  calendar,
}: {
  calendar: ContributionCalendar | null
}) {
  return (
    <div className="flex w-full flex-col gap-5">
      {calendar
        ? <ContributionGraph calendar={calendar} />
        : null}
    </div>
  )
}
