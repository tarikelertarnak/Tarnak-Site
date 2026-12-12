import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const info: Record<string, unknown> = {
    at: new Date().toISOString(),
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? null,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'var' : 'yok',
    supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'var' : 'yok',
    serviceRole: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'var' : 'yok',
  }
  try {
    const middleware = await import('@/proxy')
    info.proxy = typeof middleware.proxy === 'function'
  }
 catch (error) {
    info.proxyError = String(error)
  }
  try {
    const mod = await import('../health/route')
    info.health = typeof mod.GET === 'function'
    info.healthResult = (await mod.GET()).status
  }
 catch (error) {
    info.healthError = String(error)
  }
  return NextResponse.json(info, { status: 200 })
}
