import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')

describe('form control tek tasarım dili', () => {
  const css = read('src/app/globals.css')

  it('ortak form kontrolü 1px border ve 12/16 padding kullanıyor', () => {
    expect(css).toContain('border: 1px solid var(--tsurface-border) !important')
    expect(css).toContain('padding: 12px 16px !important')
    expect(css).toContain('box-shadow: none !important')
    expect(css).not.toContain('border: 2px solid var(--tsurface-border) !important')
  })

  it('sarmalayıcı değil gerçek kontrol odak halkası alıyor', () => {
    expect(css).toContain('.form-control-box input:focus')
    expect(css).toContain('.auth-input input:focus')
    expect(css).toContain('.form-control-box.auth-input,')
  })

  it('iletişim yöntemi seçicisi input ile aynı yükseklikte (46px)', () => {
    // Ham <select> `line-height` yok saydığı için yükseklik açıkça verilir;
    // yoksa select 47px, input 46px çizilip satırın tabanı kayıyordu.
    expect(css).toMatch(
      /\.form-control-method\.form-control-search\s*\{[^}]*height:\s*46px\s*!important/,
    )
  })

  it('lobe sarmalayıcısı 32px sabitine kilitlenmiyor, içeriğe göre büyüyor', () => {
    // Sarmalayıcı 32px kalınca 46px'lik input flex `items-end` satırında
    // 7-8px aşağı taşıyordu (2026-12-07 ölçümü).
    expect(css).toMatch(
      /\.form-control-auth\s*\{[^}]*height:\s*auto\s*!important/,
    )
  })

  it('lobe sarmalayıcıları çift kutu oluşturmayacak şekilde sıfırlanıyor', () => {
    expect(read('src/components/ui/input.tsx')).toContain('form-control-box auth-input')
    expect(read('src/components/ui/textarea.tsx')).toContain('form-control-box auth-input')
  })

  it('compact ve arama alanları aynı dile bağlı', () => {
    expect(css).toContain('.form-control-search')
    expect(css).toContain('.form-control-compact')
    expect(css).toContain('padding: 8px 12px !important')
  })

  it('input ve textarea ortak sınıfı kullanıyor', () => {
    expect(read('src/components/ui/input.tsx')).toContain('form-control form-control-auth')
    expect(read('src/components/ui/textarea.tsx')).toContain('form-control')
  })

  it('combobox araması ve telefon alanları ortak sınıfı kullanıyor', () => {
    expect(read('src/components/ui/searchable-combobox.tsx')).toContain('form-control-search')
    expect(read('src/components/ui/country-select.tsx')).toContain('form-control-search')
    // Telefon satırı +90 (sabit + ayrı kod input'u) + numara: 46px.
    const phone = read('src/components/ui/phone-input.tsx')
    expect(phone).toContain('h-[46px]')
    expect(phone).toContain('[&_button]:!h-[46px]')
    expect(phone).toContain('aria-label={t(\'phone.countryCode\')}')
    expect(phone).toContain('pl-3 pr-3')
  })

  it('cmdk arama kutusunda 1px çerçeve ve standart odak halkası var', () => {
    expect(css).toContain('[cmdk-input-wrapper] input:focus-visible')
    expect(css).toContain('border: 1px solid var(--tsurface-border) !important')
    expect(css).not.toContain('[cmdk-input-wrapper] input:focus,\n[cmdk-input-wrapper] input:focus-visible,\n[cmdk-root]:focus')
  })

  it('elle biçimlendirilmiş select alanları ortak sınıfa geçti', () => {
    expect(read('src/components/admin/icon-field.tsx')).toContain('form-control-search')
    expect(read('src/components/admin/sections-editor.tsx')).toContain('form-control-search')
    expect(read('src/components/visual-editor.tsx')).toContain('form-control-search')
    expect(read('src/components/sections/contact-section.tsx')).toContain('form-control-search')
    expect(read('src/components/error-state.tsx')).toContain('form-control-search')
  })

  it('projeler indirme paneli tek çerçeve ve ortak form sınıfı kullanıyor', () => {
    const card = read('src/components/projects/project-card.tsx')
    expect(card).toContain('rounded-[var(--radius-md)] border border-surface-border bg-surface-1 shadow-none')
    expect(card).not.toContain('shadow-2xl shadow-black/20 backdrop-blur-xl')
    expect(card).toContain('form-control-search pl-7')
    expect(card).toContain('form-control-compact flex w-full items-center justify-between')
    expect(card).toContain('form-control-search"')
  })

  it('combobox ve hızlı iletişim panelleri aynı kabuk dilini kullanıyor', () => {
    for (const file of [
      'src/components/ui/searchable-combobox.tsx',
      'src/components/ui/cv-picker.tsx',
      'src/components/ui/country-select.tsx',
      'src/components/contact-quick-menu.tsx',
    ]) {
      expect(read(file)).toContain('rounded-[var(--radius-md)] border border-surface-border bg-surface-1 shadow-none')
    }
  })
})
