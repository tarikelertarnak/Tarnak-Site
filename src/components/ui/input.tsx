'use client'

import type { KeyboardEvent, ReactNode } from 'react'
import { Input as LobeInput } from '@lobehub/ui/base-ui'
import { useId, useState } from 'react'
import { useT } from '@/components/locale-provider'
import { cn } from '@/components/ui/cn'
import { EyeIcon, EyeOffIcon } from '@/components/ui/icons'

export interface InputProps {
  'id'?: string
  'label'?: string
  'type'?: string
  'variant'?: 'faded' | 'bordered' | 'flat' | 'underlined'
  'value': string
  'onValueChange'?: (value: string) => void
  'onChange'?: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** Odak olayları (2026-11-11): öneri listesi gibi akışlarda gerekiyor. */
  'onFocus'?: (e: React.FocusEvent<HTMLInputElement>) => void
  'onBlur'?: (e: React.FocusEvent<HTMLInputElement>) => void
  'isInvalid'?: boolean
  'errorMessage'?: ReactNode
  'required'?: boolean
  'isDisabled'?: boolean
  'maxLength'?: number
  'minLength'?: number
  'pattern'?: string
  'autoComplete'?: string
  'placeholder'?: string
  'size'?: 'sm' | 'md' | 'lg'
  'onKeyDown'?: (e: KeyboardEvent<HTMLInputElement>) => void
  'startContent'?: ReactNode
  'endContent'?: ReactNode
  'className'?: string
  'classNames'?: Record<string, string>
  'aria-label'?: string
  'inputMode'?: 'text' | 'numeric' | 'tel' | 'email' | 'url' | 'search' | 'decimal'
  'inputRef'?: React.Ref<HTMLInputElement>
}

export function Input({
  label,
  type = 'text',
  variant = 'faded',
  value,
  onValueChange,
  onChange,
  isInvalid,
  errorMessage,
  required,
  isDisabled,
  maxLength,
  minLength,
  placeholder,
  size,
  onKeyDown,
  startContent,
  endContent,
  className,
  classNames: _classNames,
  'aria-label': ariaLabel,
  autoComplete,
  pattern,
  inputRef,
  inputMode,
  id,
  ...rest
}: InputProps) {
  const { t } = useT()
  // 2026-10-07: `Math.random()` ile id üretmek hydration mismatch'e yol açıyordu
  // (sunucu ve istemci farklı id yazıyor, React uyarıyor, sayfa bozuluyordu).
  // React'in `useId()`'si SSR'da kararlıdır — tek doğru çözüm bu.
  const reactId = useId()
  const inputId = id || `input-${reactId.replace(/:/g, '')}`
  const isPassword = type === 'password'
  const [showPassword, setShowPassword] = useState(false)
  const inputVariant = variant === 'bordered' ? 'outlined' : 'filled'
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type

  return (
    <div className={cn('form-control form-control-auth', className)}>
      {label && (
        <label htmlFor={inputId} className="text-xs sm:text-sm text-foreground-500">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {/*
        2026-12-17 (Boss): LobeUI `prefix` ikonu sarmalayıcıda, gerçek input'un
        DIŞINDA çiziyordu (iconX < inputX). `startContent` varsa ikonu KENDİ
        sarmalayıcımıza `absolute` koyup gerçek input'a `pl-10` veriyoruz —
        böylece ikon her zaman kutunun İÇİNDE, yazıyla çakışmadan durur.
        Button'lardaki `startContent` (başka bileşenler) etkilenmez.
      */}
      <div className={cn('relative w-full', Boolean(startContent) && 'input-with-start')}>
        <LobeInput
          id={inputId}
          {...rest}
          ref={inputRef}
          required={required}
          type={effectiveType}
          variant={inputVariant}
          className="form-control-box auth-input"
          disabled={isDisabled}
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            onChange?.(e)
            onValueChange?.(e.target.value)
          }}
          maxLength={maxLength}
          minLength={minLength}
          placeholder={placeholder}
          size={size === 'lg' ? 'large' : size === 'sm' ? 'small' : 'middle'}
          onKeyDown={onKeyDown}
          prefix={undefined}
          suffix={
          isPassword
            ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(s => !s)}
                  aria-label={
                    showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                  }
                  className="text-foreground/60 transition-colors hover:text-foreground"
                >
                  {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                </button>
              )
            : (
                endContent
              )
        }
          aria-label={ariaLabel}
          autoComplete={autoComplete}
          pattern={pattern}
          inputMode={inputMode}
          data-invalid={isInvalid ? '' : undefined}
        />
        {startContent && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground/50 [&_svg]:block">
            {startContent}
          </span>
        )}
      </div>
      {isInvalid && errorMessage && (
        <p className="text-xs text-danger">{errorMessage}</p>
      )}
    </div>
  )
}
