import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import robots from '@/app/robots'
import { pageMetadata } from '@/lib/page-metadata'
import { canonicalSiteUrl, canonicalUrl } from '@/lib/site-url'

const repo = process.cwd()

describe('sEO/AEO/GEO sözleşmesi', () => {
  it('canonical tek biçimde ve trailingSlash ile uyumlu', () => {
    expect(canonicalUrl('/contact')).toBe('/contact/')
    expect(canonicalUrl('blog/yazi/')).toBe('/blog/yazi/')
    expect(canonicalSiteUrl('/')).toBe('https://tarikelertarnak.pages.dev/')
    const meta = pageMetadata({ path: '/contact', title: 'Contact', description: 'x' })
    expect(meta.alternates?.canonical).toBe('/contact/')
    expect(meta.openGraph?.url).toBe('https://tarikelertarnak.pages.dev/contact/')
  })

  it('robots özel yolları disler, sitemap ve AI botlarını açar', () => {
    const rules = robots().rules as Array<Record<string, unknown>>
    const wildcard = rules.find(r => r.userAgent === '*')
    expect(wildcard?.disallow).toContain('/admin')
    expect(wildcard?.disallow).toContain('/chat')
    for (const route of ['/admin', '/api/', '/login', '/sign', '/chat', '/puck']) {
      expect(wildcard?.disallow).toContain(route)
    }
    for (const agent of [
      'OAI-SearchBot',
      'GPTBot',
      'Claude-SearchBot',
      'ClaudeBot',
      'PerplexityBot',
      'Google-Extended',
    ]) {
      const group = rules.find(r => r.userAgent === agent)
      expect(group?.allow).toBe('/')
      expect(group?.disallow).toContain('/admin')
      expect(group?.disallow).toContain('/api/')
    }
    expect(robots().sitemap).toMatch(/^https:\/\//)
  })

  it('llms.txt gerçek ve canonical URL ile', () => {
    const p = path.join(repo, 'public', 'llms.txt')
    expect(existsSync(p)).toBe(true)
    const txt = readFileSync(p, 'utf8')
    expect(txt.startsWith('# Tarık Eler')).toBe(true)
    expect(txt).toContain('Base URL: https://tarikelertarnak.pages.dev/')
    expect(txt).toContain('(/sitemap.xml)')
    expect(txt).toContain('(/llms-full.txt)')
  })

  it('llms-full.txt alıntılanabilir kimlik ve gerçek sosyal URLler', () => {
    const p = path.join(repo, 'public', 'llms-full.txt')
    expect(existsSync(p)).toBe(true)
    const txt = readFileSync(p, 'utf8')
    expect(txt).toContain('Tarık Eler (Tarnak) — web developer ve içerik üretici. Next.js, TypeScript ve yapay zeka ile modern web projeleri geliştiriyorum.')
    for (const url of [
      'https://github.com/tarikelertarnak',
      'https://www.instagram.com/tarikeler_tarnak/',
      'https://www.linkedin.com/in/tar%C4%B1k-eler-238698394/',
      'https://www.youtube.com/channel/UCuyBHNFeTvBkZryFRfk4CQg',
      'https://discord.gg/UFzppNZxDw',
      'https://discord.com/users/1565472290236268605',
    ]) {
      expect(txt).toContain(url)
    }
    expect(txt).not.toMatch(/https?:\/\/(www\.)?(x|twitter)\.com/i)
    for (const page of ['/projects/', '/blog/', '/contact/', '/about/']) {
      expect(txt).toContain(`](${page})`)
    }
  })

  it('ana sayfa WebSite JSON-LD taşır', () => {
    const page = readFileSync(path.join(repo, 'src', 'app', '(public)', 'page.tsx'), 'utf8')
    expect(page.match(/'@type': 'WebSite'/g)?.length).toBe(1)
    expect(page.match(/<script\s+type="application\/ld\+json"/g)?.length).toBe(1)
    expect(page).toContain('canonicalSiteUrl')
  })

  it('jSON-LD referans verdigi OG gorseli gercekten var', () => {
    expect(existsSync(path.join(repo, 'public', 'icon-512x512.png'))).toBe(true)
    expect(existsSync(path.join(repo, 'src', 'app', 'opengraph-image.tsx'))).toBe(true)
  })

  it('sitemap canonical ureten ayni koseyi kullanir', () => {
    const sitemap = readFileSync(path.join(repo, 'src', 'app', 'sitemap.ts'), 'utf8')
    expect(sitemap).toContain('canonicalSiteUrl(p)')
    expect(sitemap).toContain('/github/tarikelertarnak/tarnak')
  })

  it('blog ozeti hem meta hem gorunur icerikte ayni kaynaktan', () => {
    const post = readFileSync(path.join(repo, 'src', 'app', '(public)', 'blog', '[slug]', 'page.tsx'), 'utf8')
    expect(post).toContain('const answer = (post.excerpt || \'\').trim()')
    expect(post.match(/answer &&/g)?.length).toBeGreaterThanOrEqual(1)
  })
})
