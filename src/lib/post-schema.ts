import sanitizeHtml from 'sanitize-html'
import { z } from 'zod'

/** Sunucu tarafında HTML temizleme — tek doğru politika. */
export const POST_ALLOWED_TAGS = [
  'p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 's',
  'a', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span',
] as const

/** <iframe> yalnızca bu host'lardan gömülebilir (vidyo/sunum). */
export const ALLOWED_EMBED_HOSTS = ['youtube.com', 'www.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'vimeo.com', 'codepen.io', 'www.codepen.io'] as const

function isAllowedEmbedUrl(value: string): boolean {
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:')
      return false
    return (ALLOWED_EMBED_HOSTS as readonly string[]).includes(u.hostname.toLowerCase())
  }
  catch {
    return false
  }
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [...POST_ALLOWED_TAGS, 'iframe'],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    code: ['class'],
    pre: ['class'],
    th: ['align'],
    td: ['align'],
    span: ['class'],
    iframe: ['src', 'title', 'allowfullscreen', 'width', 'height', 'allow', 'referrerpolicy'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer nofollow' }),
  },
  exclusiveFilter(frame) {
    if (frame.tag !== 'iframe')
      return false
    const src = frame.attribs?.src ?? ''
    return !isAllowedEmbedUrl(src)
  },
}

/** save/update öncesi tek sanitization kontratı. */
export function sanitizePostHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS)
}

const slug = z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Geçersiz slug.')

export const postStatusSchema = z.enum(['draft', 'scheduled', 'published', 'archived'])

export const postCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(300).optional().default(''),
  contentHtml: z.string().max(500_000),
  slug: slug.optional(),
  excerpt: z.string().trim().max(500).optional().default(''),
  status: postStatusSchema.optional().default('draft'),
  publishedAt: z.iso.datetime({ offset: true }).optional().nullable(),
  seoTitle: z.string().trim().max(200).optional().default(''),
  seoDescription: z.string().trim().max(300).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  coverUrl: z.string().trim().max(500).optional().default(''),
})

export const postUpdateSchema = postCreateSchema.partial().extend({
  version: z.number().int().nonnegative().optional(),
})

export type PostCreateInput = z.infer<typeof postCreateSchema>
export type PostUpdateInput = z.infer<typeof postUpdateSchema>
