import type { Metadata } from 'next'
import { LoginRequiredGate } from '@/components/auth/login-required-gate'
import { assetSiteUrl, canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'
import { ChatPageClient } from './chat-page-client'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'Chat — TARIK ELER - TARNAK',
  description:
    'Tarık Eler (Tarnak) ile sohbet et — yapay zeka destekli chat. Yazılım geliştirme hakkında sorularını sor. tarik eler chat, tarnak chat.',
  alternates: { canonical: canonicalUrl('/chat') },
  openGraph: {
    type: 'website',
    url: canonicalSiteUrl('/chat'),
    title: 'Chat — TARIK ELER - TARNAK',
    description:
      'Tarık Eler (Tarnak) ile sohbet et — yapay zeka destekli chat. tarik eler chat.',
    locale: 'tr_TR',
    images: [
      {
        url: assetSiteUrl('/opengraph-image.png'),
        width: 512,
        height: 512,
        alt: 'TARNAK logo',
      },
    ],
  },
  // robots.txt zaten /chat'i disliyor; meta aynı kararı tekrar eder.
  robots: { index: false, follow: false },
}

/**
 * Sohbet sayfası ana düzeni (Server Component).
 *
 * Kurallar (kullanıcı isteği):
 *  · Dış marj/boşluk YOK — sayfa ekranın tamamını kaplar.
 *  · Navigasyon çubuğunun ALTINDA başlar, üzerine gelmez.
 *  · Sayfa kendisi KAYDIRILMAZ (overflow-hidden), yalnız İÇERİŞ kaydırılabilir.
 *  · Üstte sabit admin düzenleme çubuğu (kaydırma etkilemez).
 *  · Arama sağa sabit, "Sayfa Düzenle" (Kaydet/Sıfırla/Sil) en sağda, yalnız adminde.
 *  · Bir mesaja tıklanınca değeri metin alanına otomatik düşer (düzenleme için).
 */
export default function ChatPage() {
  return (
    <LoginRequiredGate next="/chat">
      <ChatPageClient />
    </LoginRequiredGate>
  )
}
