import { heroui } from '@heroui/react'

/**
 * Renkler CSS jetonlarından okunur; burada sabit hex YOK.
 * HeroUI bu değişkenleri kendi theme katmanında çözer; buton zemini
 * `--tprimary`, ince vurgu `--tprimary-accent` / `--tbrand` jetonlarından gelir.
 */
export default heroui({
  themes: {
    dark: {
      colors: {
        primary: 'var(--tprimary)',
        secondary: 'var(--tprimary-accent)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
    },
    light: {
      colors: {
        primary: 'var(--tprimary)',
        secondary: 'var(--tprimary-accent)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
    },
  },
})
