import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = path.dirname(fileURLToPath(import.meta.url))
const listRoute = readFileSync(path.join(here, 'route.ts'), 'utf8')
const detailRoute = readFileSync(path.join(here, '[id]', 'route.ts'), 'utf8')

describe('admin posts API route shape', () => {
  it('guards every handler with isAdminUser()', () => {
    for (const [name, source] of [['list', listRoute], ['detail', detailRoute]] as const) {
      expect(source, name).toContain('isAdminUser()')
      expect(source, name).toContain('Yetkisiz.')
    }
  })

  it('applies rate limiting to writes', () => {
    expect(listRoute).toContain('guardWrite(req, \'admin-posts\')')
    expect(detailRoute).toContain('guardWrite(req, \'admin-posts\')')
  })

  it('sanitizes HTML on create and update', () => {
    expect(listRoute).toContain('sanitizePostHtml')
    expect(detailRoute).toContain('sanitizePostHtml')
  })

  it('exposes expected HTTP methods', () => {
    expect(listRoute).toMatch(/export async function GET\(/)
    expect(listRoute).toMatch(/export async function POST\(/)
    expect(detailRoute).toMatch(/export async function GET\(/)
    expect(detailRoute).toMatch(/export async function PATCH\(/)
    expect(detailRoute).toMatch(/export async function DELETE\(/)
  })

  it('uses soft delete (never a hard DELETE on blog_posts)', () => {
    expect(detailRoute).toContain('softDeletePost')
    const dbSource = readFileSync(path.resolve(here, '../../../../lib/blog-db.ts'), 'utf8')
    expect(dbSource).toContain('update({ deleted_at:')
    expect(dbSource).not.toContain('from(\'blog_posts\').delete()')
  })
})
