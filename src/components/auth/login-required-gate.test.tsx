import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 2026-12-07 (Boss): `/uses` ve `/changelog` üyelere özel sayfalara
 * dönüştürüldü; `/admin` gibi `/login?next=<route>` akışına giriyorlar.
 *
 * Sunucuda `force-static` yüzünden `cookies()` boş döndüğü için kapı
 * istemcide, `/api/admin/session` üzerinden okunuyor ve yönlendirme
 * `router.replace` ile yapılıyor. Bu test iki sayfanın da kapıyı DOĞRU
 * `next` değeriyle kullandığını kaynak sözleşmesiyle korur.
 */
function read(rel: string): string {
  return readFileSync(join(process.cwd(), rel), 'utf8')
}

describe('üyelere özel sayfa kapısı', () => {
  it('gate oturumu /api/admin/session ile okuyor', () => {
    const gate = read('src/components/auth/login-required-gate.tsx')
    expect(gate).toContain('session')
    expect(gate).toContain('router.replace(`/login?next=')
  })

  it('uses ve changelog doğru next değeriyle korunuyor', () => {
    const uses = read('src/app/(public)/uses/page.tsx')
    const changelog = read('src/app/(public)/changelog/page.tsx')
    expect(uses).toContain('<LoginRequiredGate next="/uses/">')
    expect(changelog).toContain('<LoginRequiredGate next="/changelog/">')
  })
})
