# Audit Baseline — 11 Ara 2026 (düzeltme öncesi ölçümler)

> Bu belge, bağımsız denetim öncesi (pre-audit = `ae645d8`) canlı/prod + preview
> ölçümlerini kaydeder. Düzeltmeler sonrası karşılaştırma için referanstır.
> Kaynak: kendi ölçümlerim + bağımsız alt ajan (tester) ölçümleri — ikisi de ham çıktıya dayalı.

## 1. Derleme / kalite

| Ölçüm                                                                                 | Değer                                                                                              | Kanıt                          |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------ |
| `next build` (patch'siz WSL kopyasında — `patch-og-font` gitignore'lu, tracked değil) | exit 1 — `Geist-Regular.ttf` ENOENT                                                                | build çıktısı                  |
| `next build` (patch çalıştırıldıktan sonra)                                           | exit 0, 63 sayfa, `/opengraph-image` ○ static                                                      | build çıktısı                  |
| `tsc --noEmit` (önceki tur)                                                           | 0 hata                                                                                             | terminal                       |
| `eslint` (değişen dosyalarda)                                                         | 0                                                                                                  | terminal                       |
| vitest                                                                                | 103 dosya / 1200 test geçiyor                                                                      | terminal                       |
| GitHub CI                                                                             | yalnızca `master` + `rewrite/all-in-one` dallarında tetikleniyor; `audit-fix`/`overhaul` CI'da yok | `.github/workflows/ci.yml:4-7` |

## 2. Statik boyutlar (yerel `.next/static`)

| Ölçüm                        | Değer                                                      |
| ---------------------------- | ---------------------------------------------------------- |
| CSS (3 dosya) toplam         | 149.999 bayt (~146 KB ham; gzip ≈ 20 KB — bütçe sınırında) |
| JS (67 dosya) toplam         | 3.537.663 bayt (~3.5 MB); en büyük tek dosya 396 KB        |
| Bağımlılık (dependencies)    | 34                                                         |
| Bağımlılık (devDependencies) | 24                                                         |
| Test dosyası                 | 103                                                        |

## 3. Canlı (prod, `tarikelertarnak.pages.dev`) ölçümleri

| Ölçüm                             | Değer                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| HTML boyutu (ana sayfa)           | 307.778 bayt                                                                                                                   |
| `<title>`                         | 1 — "Tarık Eler (Tarnak) - Portfolio"                                                                                          |
| `<h1>`                            | 1 — "TARIK ELER - TARNAK" (İçerik `TARIK ELER` büyük harf; casing notu)                                                        |
| canonical                         | 1 — kök URL doğru                                                                                                              |
| JSON-LD blokları                  | 2 (Person layout'ta + WebSite ana sayfada — kaynakta ayrı ayrı tanımlı, her sayfada tekrarlanan Person + sayfaya özel WebSite) |
| lang                              | `tr`                                                                                                                           |
| Lighthouse mobil (prod ana sayfa) | performance 62, accessibility 94, best-practices 96, seo 100                                                                   |
| LCP / TBT / CLS / FCP             | 6.1 s / 610 ms / 0.002 / 1.1 s                                                                                                 |

### Güvenlik başlıkları (canlı + preview, `/`)

| Başlık                                             | Durum                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| `Strict-Transport-Security`                        | **YOK**                                                            |
| `Content-Security-Policy`                          | **YOK** (Report-Only de yok)                                       |
| `Content-Security-Policy-Report-Only`              | **YOK** (kodda proxy yazıyor ama statik HTML worker'a uğramıyor)   |
| `Permissions-Policy`                               | **YOK**                                                            |
| `X-Frame-Options`                                  | **YOK** (frame-ancestors CSP tarafına bağlı)                       |
| `X-Content-Type-Options: nosniff`                  | var                                                                |
| `Referrer-Policy: strict-origin-when-cross-origin` | var                                                                |
| `Access-Control-Allow-Origin: *`                   | var (kaynağı: Cloudflare Pages varsayılanı; kodda grep sonucu yok) |

### Rotalar (canlı)

| URL                                             | Durum                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| `/`, `/robots.txt`, `/sitemap.xml`, `/feed.xml` | 200                                                                 |
| `/llms.txt`, `/rss.xml`, `/opengraph-image`     | **404**                                                             |
| `/admin`                                        | 200 (istemci kapılı)                                                |
| `/api/admin/content`, `/api/admin/users`        | 401 (anonime kapalı ✓)                                              |
| `/api/admin/session`                            | 200 `{"user":null}`                                                 |
| `/olmayan-sayfa-12345`                          | 404 (doğru; ama title/canonical ana sayfanınki — soft-meta sinyali) |

## 4. Preview (`4da2319c.tarikelertarnak.pages.dev`, overhaul `ae645d8`)

| Ölçüm                          | Değer                                                              |
| ------------------------------ | ------------------------------------------------------------------ |
| Statik sayfalar                | 200, `/llms.txt` 200 (1390 bayt)                                   |
| `/opengraph-image`             | **404** (statikte yok, `_routes.json` include'da yok)              |
| `/rss.xml`                     | **404**                                                            |
| `/api/*` (tümü)                | **500** "Internal Server Error" (21B) — preview env boş            |
| `/api/__probe-nonexistent-xyz` | 500 (handler hiç çalışmıyor sinyali)                               |
| Başlıklar                      | CSP/HSTS/XFO/Permissions yok; `Access-Control-Allow-Origin: *` var |

## 5. Supabase (REST, anon key ile gerçek istekler)

| Tablo                                                                                                   | Anon GET            | Not                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`                                                                                              | 200, 2 satır        | `role`, `is_owner`, `master_key_enc`, `master_key_salt`, `github_token_enc`, `admin_key_salt`, `permissions`, `permission_overrides`, `limits` kolonları mevcut; şifreli alanlar **boş** ölçüldü (0 dolu) — ama kolonlar anon'a açık duruyor (risk) |
| `blog_posts`                                                                                            | 200, 0 satır        | anon SELECT açık (yayınlanmış politikası doğru çalışıyor varsayımı)                                                                                                                                                                                 |
| `blog_tags`, `skills`, `stats`, `languages`, `ad_slots`, `cvs`, `project_stats`                         | 200, >0 satır       | kamuya açık içerik tabloları                                                                                                                                                                                                                        |
| `site_content`, `site_content_bak_20261030`                                                             | 401                 | RLS koruyor ✓                                                                                                                                                                                                                                       |
| `audit_log`                                                                                             | 200, 0 satır        | politikası okunabilir görünüyor (boş)                                                                                                                                                                                                               |
| Yazma denemeleri (POST `messages`, `ad_views`, `audit_log`, `chat_messages`, PATCH/DELETE `blog_posts`) | 401/400 (RLS reddi) | anon yazma reddediliyor ✓                                                                                                                                                                                                                           |
| Storage buckets listesi (anon)                                                                          | 200 `[]`            | bucket listesi kapalı ✓                                                                                                                                                                                                                             |

> **Not:** RLS "tüm tablolarda açık mı" sorusu SQL ile (`pg_class.relrowsecurity`)
> doğrulanamadı — Supabase MCP katalogda yok, `supabase` CLI/`psql` kurulu değil.
> Bu, panelde (Table Editor → RLS durumu) doğrulanmalı; aşağıda HANDOVER'da adımlı yazılı.

## 6. Kod / grep envanteri (test dosyaları hariç)

| Pattern                           | Sayı                                                                                                      |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `TODO`                            | 4 (3'ü tasarım kuralı yorumu, 1'i `csp-nonce.ts:79` report-to borcu)                                      |
| `FIXME`                           | 0                                                                                                         |
| `console.log` (src+scripts)       | 0                                                                                                         |
| `@ts-ignore` / `@ts-expect-error` | 0                                                                                                         |
| `eslint-disable`                  | 9 (6× `ts/no-use-before-define` chat'te gerekçeli, 2× lord-icon namespace, 1× design-runtime no-new-func) |
| `as any` / `: any`                | 16 + 10 (büyük kısmı `admin-panel.tsx` — tip borcu)                                                       |
| `lorem` / `example.com`           | 0 / 1 (i18n placeholder metni)                                                                            |
| `debugger`                        | 0                                                                                                         |
| boş `catch {}`                    | 3 (preview route localStorage try/catch'leri)                                                             |
| `.skip(` / `.only(` / `xit(`      | 0                                                                                                         |

## 7. Bağımlılık denetimi

| Ölçüm                    | Değer                                                                                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm audit` (tam ağaç)  | 5 kritik + 60 yüksek + 52 orta + 7 düşük (117 advisory)                                                                                                                 |
| `pnpm audit --prod`      | 0 kritik + 2 yüksek + 3 orta + 2 düşük                                                                                                                                  |
| Kritiklerin kaynağı      | `tar` (≤7.5.18), `vitest` UI (2.1.9 → ≥3.2.6), `tinypool` (iki advisory), `cross-spawn` (7.0.x) — dev zinciri                                                           |
| `antd-style`             | `"latest"` pinlenmemiş (kurulu: 4.1.0)                                                                                                                                  |
| `critters`               | devDep; yalnızca `scripts/pages-copy-worker.cjs` içinde dolgu amaçlı `ensureModule` — paketin kendisi kullanılmıyor (deprecated)                                        |
| Depcheck                 | `@fontsource/*` ve safe-image wasm paketleri "kullanılmıyor" diyor (yanıltıcı: `fonts.ts` `next/font/local` path'leriyle kullanıyor; wasm'ler OpenNext build peer'leri) |
| `next`                   | `^16.5.0` (kurulu 16.5.0, latest 16.5.1)                                                                                                                                |
| `@opennextjs/cloudflare` | `1.20.6` (latest 1.21.0)                                                                                                                                                |

## 8. Git envanteri

- Tag: `pre-audit` → `ae645d8` (audit başlangıcı); branch `audit-fix` açıldı.
- Son üretim deploy: 2026-10-20 (`5093dfb4`, master). Preview'ler: `9d3ab968` (eski SHA), `4da2319c` (ae645d8).
- İzlenmeyen atıklar çalışma ağacında: `site/` (yalnız node_modules + .env.local içermiş görünüyor — dikkat: .env.local var, repo'ya ASLA girmemeli), `vault/`, `.playwright-mcp/`, `critique*.mjs`, `designer-outbox.md`, `ui-critique-report.md`, `audit-round1.mjs`.
- `data/content.json`, `data/stars.json` değişmiş (önceki tur): avatar adı casing + sosyal `label/value` alanları + stars'a 2 proje. Zararsız ama commit'lenmeli ya da geri alınmalı — karar audit'te.
