import { NextResponse } from 'next/server'
import { fetchRepoReleases } from '@/lib/github'

/**
 * Sürüm listesi DEKORATİF bir veridir: alınamazsa kart "yayın yok" gösterir.
 *
 * KÖK NEDEN (2026-12-03): GitHub kotası/token yokluğunda `fetchRepoReleases`
 * fırlatıyor, uç 500 dönüyordu. Ana sayfadaki her proje kartı bu ucu çağırdığı
 * için konsol 500 hatasıyla doluyordu. Artık boş liste + 200 dönüyoruz; hata
 * sunucu logunda `console.warn` ile görünür kalıyor (konsol değil).
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const owner = (searchParams.get('owner') ?? '').trim()
  const repo = (searchParams.get('repo') ?? '').trim()

  if (!owner || !repo) {
    return NextResponse.json({ success: false, message: 'owner ve repo gerekli.' }, { status: 400 })
  }

  try {
    const releases = await fetchRepoReleases(owner, repo)
    return NextResponse.json(
      { success: true, releases },
      { headers: { 'Cache-Control': 'public, s-maxage=3600' } },
    )
  }
  catch (error) {
    console.warn(`[github] releases alınamadı (${owner}/${repo}):`, error)
    return NextResponse.json(
      { success: true, releases: [] },
      { headers: { 'Cache-Control': 'public, s-maxage=300' } },
    )
  }
}
