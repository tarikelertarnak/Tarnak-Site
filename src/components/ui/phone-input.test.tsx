import type { PhoneValue } from '@/components/ui/phone-input'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_PHONE, PhoneInput } from '@/components/ui/phone-input'

/**
 * PhoneInput regresyonları (2026-12-07).
 *
 * 1) Ülke otomatik seçilmeli ve boş kalmamalı; `countryFromLanguages` BÜYÜK
 *    iso2 döndürdüğü için küçük harfe çevrilmezse hiçbir ülkeye eşleşmiyor
 *    ve combobox boş kalıyordu.
 * 2) Ülke kodu artık AYRI bir input DEĞİL — numara kutusunun içinde
 *    salt-okunur önek. Eski kod kutusu effect'i "Maximum update depth"
 *    döngüsü üretiyordu; bu yapı döngüyü tasarımdan kaldırır.
 * 3) Numara alanı 46px (komşu input/select ile aynı) ve geniş.
 */

const TR: Record<string, string> = {
  'phone.countryCode': 'Ülke kodu',
  'phone.codePlaceholder': '90',
  'phone.numberPlaceholder': '532 123 45 67',
  'country.select': 'Ülke seç',
  'country.empty': 'Ülke bulunamadı',
}

vi.mock('@/components/locale-provider', () => ({
  useT: () => ({ t: (key: string) => TR[key] ?? key, locale: 'tr' }),
}))

vi.mock('@/lib/country-detect', () => ({
  countryFromLanguages: () => 'TR',
}))

function Harness({ onValue }: { onValue: (v: PhoneValue) => void }) {
  const [value, setValue] = useState<PhoneValue>(EMPTY_PHONE)
  return (
    <PhoneInput
      label="Telefon"
      value={value}
      onChange={(next) => {
        onValue(next)
        setValue(next)
      }}
    />
  )
}

function renderPhone() {
  const onValue = vi.fn()
  const utils = render(<Harness onValue={onValue} />)
  return { ...utils, onValue }
}

afterEach(cleanup)

describe('phoneInput', () => {
  it('boş formda ülke otomatik seçilir ve kod önek olarak görünür', async () => {
    const { container, onValue } = renderPhone()
    await waitFor(() => {
      expect(onValue).toHaveBeenCalled()
    })
    const last = onValue.mock.calls.at(-1)?.[0] as PhoneValue
    expect(last.iso2).toBe('tr')
    expect(last.code).toBe('90')
    const codeInput = screen.getByLabelText('Ülke kodu') as HTMLInputElement
    expect(codeInput.value).toBe('90')
    expect(container.textContent).toContain('+')
  })

  it('numara kutusuna yazmak onChange döngüsü başlatmaz', async () => {
    const { onValue } = renderPhone()
    await waitFor(() => expect(onValue).toHaveBeenCalled())
    const callsBefore = onValue.mock.calls.length
    const number = screen.getByLabelText('Telefon') as HTMLInputElement
    fireEvent.change(number, { target: { value: '5321234567' } })
    expect(onValue.mock.calls.length - callsBefore).toBeLessThan(5)
    expect(number.value).toBe('5321234567')
  })

  it('+ sabit işaret, 90 ayrı düzenlenebilir input, numara ayrı input', () => {
    const { container } = renderPhone()
    const inputs = [...container.querySelectorAll('input')]
    // ülke arama input'u kapalıyken DOM'da yok; kod + numara = 2 input
    expect(inputs.length).toBe(2)
    expect(container.textContent).toContain('+')
    const code = screen.getByLabelText('Ülke kodu') as HTMLInputElement
    expect(code.value).toBe('90')
    fireEvent.change(code, { target: { value: '91' } })
    expect(code.value).toBe('91')
  })

  it('numara kutusu 46px yüksekliğe sahiptir', () => {
    const { container } = renderPhone()
    expect(container.innerHTML).toContain('h-[46px]')
  })
})
