import { describe, expect, it } from 'vitest'
import {
  ALLOWED_EMBED_HOSTS,
  postCreateSchema,
  postUpdateSchema,
  sanitizePostHtml,
} from '@/lib/post-schema'

describe('post-schema', () => {
  it('accepts a valid post with defaults', () => {
    const parsed = postCreateSchema.safeParse({ title: 'Test', contentHtml: '<p>Merhaba</p>' })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.status).toBe('draft')
      expect(parsed.data.tags).toEqual([])
    }
  })

  it('rejects invalid slug and missing title', () => {
    expect(postCreateSchema.safeParse({ title: '', contentHtml: '', slug: 'Bad Slug!' }).success).toBe(false)
    expect(postCreateSchema.safeParse({ title: 'Ok', contentHtml: '', slug: 'Geçersiz Slug' }).success).toBe(false)
  })

  it('rejects unknown status and scheduled without date is allowed at schema layer', () => {
    expect(postCreateSchema.safeParse({ title: 'Ok', contentHtml: '', status: 'live' }).success).toBe(false)
    expect(postCreateSchema.safeParse({ title: 'Ok', contentHtml: '', status: 'scheduled' }).success).toBe(true)
  })

  it('update schema allows partial fields', () => {
    expect(postUpdateSchema.safeParse({ title: 'Yeni başlık' }).success).toBe(true)
    expect(postUpdateSchema.safeParse({ version: 3 }).success).toBe(true)
  })

  it('sanitizes script, onerror, javascript: href and style', () => {
    const html = '<p>Merhaba<script>alert(1)</script><img src=x onerror="alert(2)"><a href="javascript:alert(3)">link</a></p>'
    const clean = sanitizePostHtml(html)
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('onerror')
    expect(clean).not.toContain('javascript:')
    expect(clean).toContain('Merhaba')
  })

  it('keeps allowlisted tags and forces safe rel on links', () => {
    const clean = sanitizePostHtml('<h2>Başlık</h2><a href="https://example.com">site</a><code class="language-ts">x</code>')
    expect(clean).toContain('<h2>')
    expect(clean).toContain('rel="noopener noreferrer nofollow"')
    expect(clean).toContain('<code class="language-ts">')
  })

  it('allows iframe only from allowlisted hosts', () => {
    const ok = sanitizePostHtml(`<iframe src="https://www.youtube.com/embed/abc"></iframe>`)
    const bad = sanitizePostHtml('<iframe src="https://evil.example/embed"></iframe>')
    expect(ok).toContain('<iframe')
    expect(bad).not.toContain('<iframe')
    expect(ALLOWED_EMBED_HOSTS).toContain('www.youtube.com')
  })
})
