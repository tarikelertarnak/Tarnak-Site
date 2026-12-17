import { NextResponse } from 'next/server'

import { adminDb } from '@/lib/admin/data'
import { isAdminUser } from '@/lib/supabase/session'
import { dayBucket, periodRange } from '@/lib/visits'

export const dynamic = 'force-dynamic'
export const revalidate = 0
export const maxDuration = 10

interface VisitRow {
  visitor_id: string
  user_id: string | null
  path: string | null
  day: string
  created_at?: string | null
  profiles?: { full_name?: string | null, username?: string | null, nickname?: string | null, avatar_url?: string | null } | null
}

interface VisitorEntry {
  visitorId: string
  name: string
  handle: string | null
  avatar: string | null
  signedIn: boolean
  path: string | null
  day: string
  seenAt: string | null
}

// Tekli kişi sayısı: aralık içindeki farklı visitor_id'leri sayar.
// (Kişi anahtarı = userId ise de tekilleştirme person_key tabanlıdır;
//  person_key hesabını postgrest rpc'siz yaptığımız için burada
//  visitor_id üzerinden sayarız — girişli trafiği visitor_links bağlar.)
async function distinctVisitors(from: string, to: string): Promise<number | null> {
  const db = adminDb()
  if (!db)
    return null
  try {
    const { data, error } = await db
      .from('visits')
      .select('visitor_id')
      .gte('day', from)
      .lte('day', to)
    if (error)
      return null
    const uniq = new Set(
      ((data as Array<{ visitor_id: string }> | null) ?? []).map(r => r.visitor_id),
    )
    return uniq.size
  }
  catch {
    // tablo yok — "bilinmiyor" (null)
    return null
  }
}

/**
 * 2026-12-17 (Boss): "girenler kim?" — son ziyaretçileri profil adıyla döner.
 * Girişliyse profiles'dan ad/kullanıcı adı/avatar, girişsizse anonim etiket.
 * IP saklanmaz; yalnızca visitor_id (32-hex).short + gün + son yol.
 */
async function recentVisitors(limit = 30): Promise<VisitorEntry[]> {
  const db = adminDb()
  if (!db)
    return []
  try {
    const { data, error } = await db
      .from('visits')
      .select('visitor_id, user_id, path, day, created_at, profiles(full_name, username, nickname, avatar_url)')
      .order('day', { ascending: false })
      .limit(limit)
    if (error)
      return []

    const seen = new Set<string>()
    const out: VisitorEntry[] = []
    for (const row of ((data as VisitRow[] | null) ?? [])) {
      if (seen.has(row.visitor_id))
        continue
      seen.add(row.visitor_id)
      const p = row.profiles
      const name = (p?.nickname || p?.full_name || p?.username || '').trim()
      out.push({
        visitorId: row.visitor_id,
        name: name || 'Anonim ziyaretçi',
        handle: p?.username ?? null,
        avatar: p?.avatar_url ?? null,
        signedIn: Boolean(row.user_id),
        path: row.path ?? null,
        day: row.day,
        seenAt: row.created_at ?? null,
      })
    }
    return out
  }
  catch {
    // visits/profiles join yoksa sessizce boş liste (sayılar yine çalışır)
    return []
  }
}

export async function GET(): Promise<Response> {
  if (!(await isAdminUser())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const p7 = periodRange('7d')
  const p30 = periodRange('30d')
  const pt = periodRange('total')
  const today = dayBucket()

  const [todayN, last7, last30, total, visitors] = await Promise.all([
    distinctVisitors(today, today),
    distinctVisitors(p7.from, p7.to),
    distinctVisitors(p30.from, p30.to),
    distinctVisitors(pt.from, pt.to),
    recentVisitors(),
  ])

  return NextResponse.json({ today: todayN, last7, last30, total, visitors })
}
