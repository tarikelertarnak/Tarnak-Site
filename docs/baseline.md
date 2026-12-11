# Baseline — Aşama 0 keşif ölçümü (11 Ara 2026)

> Bu dosya Aşama 0'da **değiştirilmeden** çıkarılmış tabloyu taşır. Sonraki aşamalar
> buradaki sayılara karşı ölçülür. Ölçüm tarihi: 2026-12-11 (Lighthouse: 2026-12-10T20:12:41Z fetch).

## Git güvenliği

| Öğe                        | Değer                                                              |
| -------------------------- | ------------------------------------------------------------------ |
| Tag                        | `pre-overhaul` → `7a5dce7`                                         |
| Başlangıç branch'i         | `rewrite/all-in-one` (origin'de var)                               |
| Overhaul branch'i          | `overhaul` (bu turda açıldı, uncommitted değişiklikler korundu)    |
| Uncommitted değişiklik     | 186 dosya (korundu, Aşama 12'de commit'lenecek)                    |
| Kritik branch'ler (remote) | `origin/master` (HEAD), `origin/main`, `origin/rewrite/all-in-one` |

## Repo haritası (ölçüldü)

| Kategori                          | Sayı                                                |
| --------------------------------- | --------------------------------------------------- |
| `src/app`                         | 88 dosya (44 sayfa/route + 20 API + 4 meta + 2 CSS) |
| `src/components`                  | 186 dosya                                           |
| `src/lib`                         | 149 dosya                                           |
| Toplam `.ts/.tsx` (testler dahil) | ~439                                                |

Public sayfalar: `/`, `/projects`, `/blog`, `/blog/[slug]`, `/about`, `/credits`,
`/donate`, `/contact`, `/uses`, `/now`, `/changelog`, `/gizlilik`, `/kvkk`,
`/github/[owner]/[repo]`. Uygulama: `/chat`, `/login`, `/sign`, `/admin`.

## Bağımlılıklar (32 runtime + devDeps)

| Paket                                                                                                                     | Import eden dosya                       | Durum                                              |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------- |
| `@iconify/react`                                                                                                          | 27                                      | aktif — ikon sistemi                               |
| `motion`                                                                                                                  | 18                                      | aktif — animasyon                                  |
| `@lobehub/ui`                                                                                                             | 12                                      | aktif — UI tabanı (antd tabanlı)                   |
| `@supabase/supabase-js`                                                                                                   | 8                                       | kritik                                             |
| `zod`                                                                                                                     | 6                                       | kritik                                             |
| `antd`                                                                                                                    | 4 (çoğu Divider/CSS)                    | `@lobehub/ui` zaten antd getiriyor — çakışma adayı |
| `@supabase/ssr`                                                                                                           | 4                                       | kritik                                             |
| `sanitize-html`                                                                                                           | 3                                       | kritik (XSS)                                       |
| `@heroui/react`                                                                                                           | 1 (Tailwind plugin)                     | bileşen yok — plugin için                          |
| `@emotion/*`, `antd-style`                                                                                                | 1'er                                    | gerekli (style registry)                           |
| `@rc-component/qrcode`                                                                                                    | 1 (`vcard-qr.tsx`, test sözleşmesi var) | **aktif — tutulacak**                              |
| `pg`                                                                                                                      | **0**                                   | Aşama 1'de kaldırıldı (grep 0)                     |
| `@fontsource/montserrat`                                                                                                  | 0 import (dosya yolu ile woff2)         | modernize adayı                                    |
| `marked`, `cmdk`, `libphonenumber-js`, `react-easy-crop`, `emoji-picker-element`, `@arcjet/next`, `bcryptjs`, `@tiptap/*` | 1-2                                     | gerekli                                            |

Bootstrap/MUI/Chakra/Font Awesome: **yok**.

## Config durumu

| Dosya                      | Durum                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `next.config.mjs`          | var (199 satır); CSP `src/proxy.ts` + nonce'da                                                                        |
| `open-next.config.ts`      | Cookies; Cloudflare KV incremental cache                                                                              |
| `wrangler.json`            | var; Pages output `.open-next`                                                                                        |
| `public/_headers`          | **yok** (Next `headers()` kullanılıyor)                                                                               |
| `public/_redirects`        | **yok** (proxy + breadcrumb 301 haritası)                                                                             |
| `.github/workflows/ci.yml` | **var** (secrets/quality/e2e/unused-deps; lint kapısı değişen dosyalarda)                                             |
| `.husky/pre-commit`        | gitleaks → lint-staged → tsc                                                                                          |
| `lint-staged` config       | Aşama 1'de eklendi (`package.json` → `*.{ts,tsx,...}` eslint+prettier)                                                |
| `supabase/migrations/`     | 3 dosya: `202610180001_clear_unverified_about_page.sql`, `20261207_live_alignment.sql`, `202612100001_blog_posts.sql` |

## Supabase canlı durumu (panelden ölçüldü)

| Tablo                                                                                                                                                               | Durum                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site_content`, `projects`, `profiles`, `posts` (eski), `skills`, `stats`, `languages`, `messages`, `cvs`, `chat_*`, `ad_*`, `puck_*`, `project_stats`, `audit_log` | mevcut (Table Editor listesi)                                                                                                                                                                                                            |
| `blog_posts`, `blog_tags`, `blog_post_tags`, `blog_post_revisions`, `blog_media`                                                                                    | Aşama 3'te uygulandı (2026-12-11): 5 tablo + 9 policy + RLS açık + 3 tag seed + `blog-media` bucket (public, 16 MB). İlk denemenin hatası: `profiles.roles` canlıda `text[]` iken migration jsonb varsayıyordu (hata 42804) — düzeltildi |
| `profiles.roles` tipi                                                                                                                                               | `ARRAY (_text)`                                                                                                                                                                                                                          |
| `site_content_bak_20261030`                                                                                                                                         | yedek tablo (2026-10-30) duruyor                                                                                                                                                                                                         |

Proje ref: `fjmtjbiuildfcjfnsgtk`. `.env.local` mevcut (değerler okunmadı);
service-role anahtarı yalnızca `src/lib/supabase/admin.ts`'te server-side kullanılıyor,
istemciye/repo'ya sızıntı yok (grep ile doğrulandı).

## Performans baseline

| Ölçüm                                   | Değer                                                                  | Hedef                      |
| --------------------------------------- | ---------------------------------------------------------------------- | -------------------------- |
| Lighthouse mobil (2026-12-10)           | perf **53** / a11y 97 / bp 96 / seo 100                                | perf ≥ 95                  |
| LCP                                     | 6.5 s                                                                  | ≤ 2.5 s                    |
| TBT                                     | 670 ms                                                                 | ≤ 200 ms                   |
| CLS                                     | 0.009                                                                  | ≤ 0.1 ✅                   |
| Unused JS                               | ~115 KiB tasarruf                                                      | 0                          |
| `target-size`                           | 373 item (intro overlay sonrası düzelmiş olabilir — yeniden ölçülecek) | 0                          |
| `.next/static/chunks` toplam (63 dosya) | 3.351.872 B (~3.2 MB ham)                                              | ana sayfa JS ≤ 100 KB gzip |
| CSS                                     | ölçülemedi (`.next` altında ayrı css glob'u boş döndü)                 | ≤ 20 KB gzip               |

## Kalite baseline (önceki turda ölçüldü, bu turda yeniden koşulacak)

- `pnpm exec tsc --noEmit` → exit 0
- `pnpm exec eslint . --max-warnings 0` → exit 0 (tam repo lint 687 hata eski kayıt; bu turda yeniden ölçülecek)
- `pnpm exec vitest run` → 103 dosya / 1201 test geçti
- `next build` → exit 0

## TODO / debug kalıntıları

- Gerçek iş TODO'su: 1 adet (`src/lib/csp-nonce.ts:79` — csp-report endpoint).
- `console.error/warn`: 18 dosyada — hepsi kasıtlı observability (hata yutulmuyor).
- `console.log` / `debugger` / lorem ipsum: yok.

## Açık riskler (baseline anında)

1. `blog_posts` migration uygulanmadı → blog özellikleri canlıda çalışmaz; build
   log'larında `[blog-db] Could not find the table 'public.blog_posts'` görünür.
2. Lighthouse perf 53 — LCP 6.5 s; intro overlay + kullanılmayan JS ana şüpheli.
3. `lint-staged` config'siz → pre-commit hook'u fiilen çalışmaz durumda.
4. `pg` kullanılmayan bağımlılık (kurulum yüzeyi gereksiz geniş).
5. CSP Report-Only modda (enforcing geçişi ayrı iş).
6. Google OAuth secret geçmişte sızmış — rotate durumu bilinmiyor
   (`docs/secret-sizinti.md`).
