import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/supabase/session'

/**
 * Oturum yoksa da 200 döner (`user: null`).
 * KÖK NEDEN (2026-12-03): Supabase yapılandırması eksikken `createClient()`
 * fırlatıyor, uç 500 veriyordu → tarayıcı konsolu 500 hatasıyla doluyordu.
 * "Oturum yok" bir hata değil, normal bir durumdur.
 */
export async function GET() {
  try {
    const user = await getSessionUser()
    return NextResponse.json({ success: true, user })
  }
  catch {
    return NextResponse.json({ success: true, user: null })
  }
}
