'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useT } from '@/components/locale-provider'
import { cn } from '@/components/ui/cn'
import { CountrySelect } from '@/components/ui/country-select'
import { COUNTRIES } from '@/lib/countries-data'
import { countryFromLanguages } from '@/lib/country-detect'
import {
  countryLengthRange,
  maxNumberDigits,
  minNumberDigits,
  sanitizeNumber,
} from '@/lib/phone'

/**
 * Uluslararası telefon girişi.
 *
 *   [🇹🇷 TR ▾]  [ + | 90 | 5321234567.............. ]
 *                └ + sabit işaret; 90 ayrı ama bitişik DÜZENLENEBİLİR kutu
 *
 * TASARIM (2026-12-07, Boss): eski yapı ülke combobox + ayrı "+" işareti +
 * ayrı kod kutusu + numara kutusu olarak dört parçaydı; iletişim formunda
 * satır kırılıp "dip dibe" giriyordu. Ayrıca kod kutusu `useEffect` ile
 * parent state'ini güncelliyordu ve değer nesnesi her render'da değiştiği için
 * "Maximum update depth exceeded" sonsuz döngüsü üretiyordu.
 *
 * Yeni yapı: `+` salt-okunur işaret, ülke kodu (`90`) ayrı ama bitişik
 * DÜZENLENEBİLİR input, numara ikinci input. Kod düzenleme effect'i yok —
 * state doğrudan `onChange` ile güncellenir, "Maximum update depth" döngüsü
 * tasarımdan kalkar.
 *
 * Ülke: dil/konumdan otomatik seçilir (`countryFromLanguages`), boş kalmaz.
 * Ülke seçilince otomatik olarak numara kutusuna odaklanılır.
 *
 * Uzunluk kuralları sabit değildir: `lib/phone` her ülkenin olası ulusal
 * numara uzunluklarını libphonenumber metadatasından türetir (TR 10, DE 4-15,
 * US 10…). Ülke bilinmiyorsa E.164 aralığına (4-15) düşülür.
 */

export interface PhoneValue {
  /** ISO2 ülke kodu (küçük harf); serbest kod yazılırsa boş kalabilir. */
  iso2: string
  /** Ülke kodu rakamları, "+" hariç. */
  code: string
  /** Ulusal numara (ülke kodu içermez, trunk prefix atılmış). */
  number: string
}

export const EMPTY_PHONE: PhoneValue = { iso2: '', code: '', number: '' }

/** "+905321234567" → { iso2, code, number } */
export function parsePhone(raw: string): PhoneValue {
  const digits = raw.replace(/\D/g, '').slice(0, 15).replace(/^0+/, '')
  if (!digits) {
    return EMPTY_PHONE
  }
  // En uzun eşleşen ülke kodunu seç (1, 3 ve 4 haneli kodlar var).
  const match = COUNTRIES.filter(c => digits.startsWith(c.code)).sort(
    (a, b) => b.code.length - a.code.length,
  )[0]
  if (!match) {
    return { iso2: '', code: '', number: digits }
  }
  return {
    iso2: match.iso2,
    code: match.code,
    number: digits
      .slice(match.code.length)
      .slice(0, maxNumberDigits(match.code, match.iso2)),
  }
}

const ISO_TO_CODE = new Map(COUNTRIES.map(c => [c.iso2, c.code]))

/** Ülke değişti: numarayı koru, eski ülke kodunu numaradan soy. */
function rebaseNumber(prev: PhoneValue, nextIso2: string): PhoneValue {
  const nextCode = ISO_TO_CODE.get(nextIso2) ?? ''
  let number = prev.number
  if (prev.code && prev.code !== nextCode && number.startsWith(prev.code)) {
    number = number.slice(prev.code.length)
  }
  return {
    iso2: nextIso2,
    code: nextCode,
    number: number.slice(0, maxNumberDigits(nextCode, nextIso2)),
  }
}

/**
 * `fullHeight` geriye dönük uyumluluk için korunuyor. Artık TÜM PhoneInput
 * alanları 46px: normal `Input` (form-control-box) da 46px, iletişim
 * formundaki select de 46px. Eski compact (38px) yol komşu alanlardan kısa
 * kalıyordu (kayıt ekranındaki "şifrenin altı bozuk" görüntüsü).
 */
export function PhoneInput({
  value,
  onChange,
  label,
  placeholder,
  optionalLabel,
  isInvalid = false,
  errorMessage,
  required = false,
  className,
  fullHeight: _fullHeight = false,
}: {
  value: PhoneValue
  onChange: (v: PhoneValue) => void
  label: string
  placeholder?: string
  optionalLabel?: string
  isInvalid?: boolean
  errorMessage?: string
  required?: boolean
  /** Dış sarmalayıcıya ek sınıf (satır içi kullanımda `flex-1`). */
  className?: string
  /** Geriye dönük uyumluluk; yükseklik artık her durumda 46px. */
  fullHeight?: boolean
}) {
  const { t } = useT()
  const numberRef = useRef<HTMLInputElement>(null)

  // Ülke kuralı (TR 10, DE 6-11, …). Ülke bilinmiyorsa/veri yoksa SINIR
  // KOYULMAZ — sadece rakam filtresi geçerli.
  const range = useMemo(
    () => (value.iso2 ? countryLengthRange(value.iso2) : null),
    [value.iso2],
  )
  const hasRule = !!range && range.lengths.length > 0
  const maxLen = maxNumberDigits(value.code, value.iso2)
  const minLen = minNumberDigits(value.code, value.iso2)

  /**
   * Otomatik ülke seçimi.
   *
   * - Ülke boşsa dil/konuma göre seç (boş combobox BIRAKMA).
   * - Tarayıcı dili çözülemezse Türkçe site varsayılanı `tr`.
   * - `rebaseNumber` küçük harf iso2 bekler; `countryFromLanguages` BÜYÜK
   *   döndürdüğü için `.toLowerCase()` şart (eski hata: 'TR' hiçbir ülkeye
   *   eşleşmiyor, combobox boş kalıyordu).
   * - Bağımlılık YALNIZ `value.iso2`: parent ülkeyi set edince effect bir kez
   *   daha çalışır ve guard'la çıkar (2 render, döngü imkânsız). Form
   *   sıfırlanıp ülke boşalırsa yeniden otomatik seçilir.
   */
  useEffect(() => {
    if (value.iso2) {
      return
    }
    const detected = (countryFromLanguages() || 'tr').toLowerCase()
    onChange(rebaseNumber(EMPTY_PHONE, detected))
  }, [value.iso2])

  function handleCountry(iso2: string) {
    onChange(rebaseNumber(value, iso2))
    // Ülke seçilince doğrudan numaraya yazılabilsin.
    requestAnimationFrame(() => numberRef.current?.focus())
  }

  const boxHeight = 'h-[46px]'

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
        {/* Ülke — sabit dar kutu; tetikleyici numara kutusuyla aynı 46px. */}
        <div className="w-full shrink-0 sm:w-auto [&_button]:!h-[46px]">
          <CountrySelect value={value.iso2} onChange={handleCountry} />
        </div>

        {/*
          Numara satırı — `+` sabit, kod ayrı input, numara ayrı input.
          Görünüm tek kutu gibi, arayüz bitişik; numara kalan genişliği alır.
        */}
        <div
          className={`flex min-w-0 flex-1 items-center overflow-hidden rounded-[var(--radius-md)] border bg-surface-2 transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset ${boxHeight} ${
            isInvalid ? 'border-danger' : 'border-surface-border'
          }`}
        >
          {/*
            2026-12-07 (Boss): " + ile 90 ayrı input olsun, + silinmez,
            90'a kullanıcı tıklayıp yazabilsin; görünüm bitişik kalsın."
            + salt-okunur işaret, kod ayrı düzenlenebilir input, numara
            kutusuna soldan boşluk verilir.
          */}
          <span
            aria-hidden="true"
            className="select-none pl-3.5 pr-2 text-base font-medium tabular-nums text-foreground/60"
          >
            +
          </span>
          <input
            type="text"
            aria-label={t('phone.countryCode')}
            placeholder={t('phone.codePlaceholder')}
            value={value.code}
            onChange={e => onChange({
              ...value,
              code: e.target.value.replace(/\D/g, '').slice(0, 4),
            })}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            className="h-full w-9 min-w-0 bg-transparent text-center text-sm font-medium tabular-nums text-foreground outline-none"
          />
          <input
            ref={numberRef}
            type="tel"
            aria-label={label}
            placeholder={placeholder ?? t('phone.numberPlaceholder')}
            value={value.number}
            onChange={e =>
              onChange({
                ...value,
                number: sanitizeNumber(e.target.value, value.code, value.iso2),
              })}
            maxLength={hasRule ? maxLen : undefined}
            minLength={hasRule && minLen > 0 ? minLen : undefined}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            className="h-full min-w-0 flex-1 rounded-[var(--radius-md)] bg-transparent py-0 pl-3 pr-3 text-sm text-foreground outline-none placeholder:text-foreground/40"
          />
        </div>
      </div>

      {errorMessage && (
        <p className="text-sm font-medium text-danger">{errorMessage}</p>
      )}
      {optionalLabel && !required && (
        <p className="-mt-1 text-xs text-foreground/50">{optionalLabel}</p>
      )}
    </div>
  )
}
