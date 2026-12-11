import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')

describe('design system derin denetim', () => {
  const globals = read('src/app/globals.css')
  const tokens = read('src/app/tokens.css')

  it('focus odak anında radius veya geometri değiştirmiyor', () => {
    const rules = [tokens, globals]
      .map(css => css.match(/:focus-visible\s*\{[^}]*\}/g) ?? [])
      .flat()
    expect(rules.length).toBeGreaterThan(0)
    expect(tokens.match(/^::selection\s*\{/gm)?.length ?? 0).toBe(1)
    expect(globals.match(/^::selection\s*\{/gm)?.length ?? 0).toBe(0)
    // LobeUI'nin sonradan enjekte ettiği inline sarı seçim kuralı aynı
    // özgüllükte kazanıyordu; tek kaynak `!important` ile korunur.
    expect(tokens).toMatch(/::selection\s*\{[\s\S]*?background:[^;]*!important[\s\S]*?\}/)
    for (const rule of rules) {
      expect(rule).not.toContain('border-radius')
      expect(rule).not.toContain('transform')
      expect(rule).not.toContain('padding')
    }
  })

  it('compact dropdown trigger gerçek bir kutu olarak stillendiriliyor', () => {
    expect(globals).toContain('.form-control-compact:is(input, textarea, select)')
    expect(globals).toContain('.form-control-compact:hover')
    expect(globals).toContain('.form-control-compact:focus-visible')
  })

  it('birincil CTA’lar ortak border/radius dilinde', () => {
    const ctaFiles = [
      'src/components/github/repo-visit-counter.tsx',
      'src/components/phase6-sections.tsx',
      'src/components/error-state.tsx',
      'src/components/sections/blog-section.tsx',
      'src/components/sections/about-section.tsx',
      'src/components/about/about-page-view.tsx',
      'src/components/chat/chat.tsx',
      'src/components/sidebar.tsx',
      'src/components/visual-editor.tsx',
      'src/components/settings-dropdown.tsx',
      'src/components/admin/scrollable-tabs.tsx',
      'src/components/auth/auth-form.tsx',
      'src/components/chat/chat.tsx',
      'src/components/projects/project-card.tsx',
    ]
    for (const file of ctaFiles) {
      const source = read(file)
      expect(source).toMatch(/rounded-\[var\(--radius-md\)\] border border-primary-fg bg-primary|rounded-\[var\(--radius-md\)\] border border-surface-border bg-surface-1|w-\[calc\(50%-0\.25rem\)\] rounded-\[var\(--radius-md\)\] border border-primary-fg bg-primary/)
      expect(source).not.toMatch(/rounded-(lg|xl)\s+(?:border\S*\s+)?bg-primary(?!\/)/)
    }
  })

  it('border-primary-fg köprü jetonu gerçek ten renk üretiyor', () => {
    expect(globals).toContain('--color-primary-fg: var(--tprimary-fg)')
    for (const file of [
      'src/components/auth/auth-form.tsx',
      'src/components/sections/hero-section.tsx',
      'src/components/ui/hero-button-style.ts',
    ]) {
      expect(read(file)).toContain('border-primary-fg')
    }
  })

  it('tam boy form alanları aynı 12px/16px sözleşmesinde', () => {
    expect(globals).toMatch(/\.form-control-search\.form-control-full[\s\S]{0,400}padding:\s*12px 16px !important/)
    expect(read('src/components/sections/contact-section.tsx')).toContain(
      'form-control form-control-search form-control-full form-control-method',
    )
    expect(globals).toMatch(/\.form-control-method\.form-control-search\s*\{[\s\S]{0,220}width:\s*11rem !important/)
  })

  it('hero fare kısayolu gölge/3px çerçeve taşımıyor', () => {
    const hero = read('src/components/sections/hero-section.tsx')
    expect(hero).not.toContain('border-[3px]')
    expect(hero).not.toContain('shadow-lg')
    // 2026-12-07 (Boss): eski mavi dolgulu KARE buton "fare değil buton"
    // görünüyordu. Artık yuvarlak fare silueti: saydam zemin + 2px çerçeve.
    expect(hero).toMatch(/h-11 w-7 shrink-0 cursor-pointer[\s\S]{0,160}rounded-full border-2 border-primary-fg bg-transparent/)
    expect(hero).not.toMatch(/h-10 w-10 shrink-0 cursor-pointer/)
  })

  it('auth sekme kutusu ve kaydırmalı gösterge tek dilde', () => {
    const auth = read('src/components/auth/auth-form.tsx')
    expect(auth).toContain('rounded-[var(--radius-md)] border border-surface-border bg-surface-1 p-1')
    expect(auth).toContain('rounded-[var(--radius-md)] border border-primary-fg bg-primary')
    expect(auth).not.toContain('shadow-sm')
  })

  it('marka mavisi tek jetondan geliyor; koyu temada erişilebilir eşleşme var', () => {
    expect(globals).toMatch(/:root[^{]*\{[\s\S]*?--tbrand:\s*#1d4ed8\s*;/)
    expect(globals).toMatch(/html\[data-theme='dark'\][^{]*\{[\s\S]*?--tprimary-accent:\s*#60a5fa\s*;/)
    expect(globals).toMatch(/html\[data-theme='light'\][^{]*\{[\s\S]*?--tprimary-accent:\s*var\(--tbrand\)\s*;/)
    expect(read('src/hero.ts')).not.toMatch(/#[0-9a-f]{6}/i)
    expect(read('src/app/opengraph-image.tsx')).toMatch(/#1d4ed8/)
    expect(read('src/app/opengraph-image.tsx')).toMatch(/#60a5fa/)
    expect(read('src/components/now/contribution-graph.tsx')).not.toContain('rounded-[2px]')
    expect(read('src/components/ui/section.tsx')).not.toContain('rounded-3xl')
  })

  it('tanımsız --foreground yok; seçim rengi sabit ve okunaklı', () => {
    expect(tokens).not.toMatch(/var\(--foreground\)/)
    expect(globals).not.toMatch(/var\(--foreground\)/)
    // Boss (2026-12-07): seçim sarı zemin + siyah metin (koyu temada da
    // okunaklı kalsın diye sabit siyah; token'lı açık renk sarıya düşük
    // kontrast veriyordu).
    expect(tokens).toContain('color: #000 !important')
  })

  it('odak halkası tek jeton sözleşmesinde', () => {
    expect(tokens).toContain('--focus-ring: 2px')
    expect(tokens).toContain('--focus-offset: 2px')
    expect(tokens).toContain('outline: var(--focus-ring) solid var(--tprimary)')
    expect(globals).not.toContain('outline-offset: 1px !important')
  })

  it('ana popover, drawer ve Kart kabukları ağır gölge taşımıyor', () => {
    for (const file of [
      'src/components/chat/context-menu.tsx',
      'src/components/admin/license-picker.tsx',
      'src/components/search-dialog.tsx',
      'src/components/ui/drawer.tsx',
      'src/components/ui/modal.tsx',
      'src/components/sidebar.tsx',
      'src/components/projects/project-card.tsx',
      'src/components/chat/chat.tsx',
    ]) {
      const source = read(file)
      if (file === 'src/components/chat/chat.tsx') {
        // Bu dosyada yüzlerce küçük yardımcı class var; sözleşme yalnızca
        // ana dialog/popover kabuğunu kapsar.
        expect(source).not.toContain('mt-1 w-72 overflow-hidden rounded-xl border border-foreground/15 bg-background shadow-2xl shadow-black/40')
        expect(source).not.toContain('w-[min(92vw,420px)] overflow-hidden rounded-2xl border border-foreground/15 bg-background text-foreground shadow-2xl shadow-black/50')
        continue
      }
      expect(source, file).not.toMatch(/shadow-(2xl|xl)|shadow-black\/\d+|shadow-primary\/\d+/)
    }
  })
})
