# Decision Log — Overhaul (11 Ara 2026)

Her karar: ne, neden, alternatif. Başlangıç: D-01.

## D-01 — `frontend-design` skill'i diskte yok; en yakın tasarım skill'i kullanılıyor

- **Karar:** `charles-unreasonable-craft` skill'i yüklendi; tasarım yönü zaten
  `design-brief.md` içinde "Teknik Defter / Editorial Field Notes" olarak sabit.
- **Neden:** `C:\Users\TARIKELER\.config\opencode\skills\` altında `frontend-design*`
  glob'u sonuçsuz (ölçüldü). En yakın skill `charles-unreasonable-craft`
  (award-level design bar).
- **Alternatif:** `frontend-ui-engineering` — mevcut zorluk (slop-suz, sert kapılar)
  için daha zayıf referans; brief zaten yönü belirliyor, skill burada tamamlayıcı.

## D-02 — `pg` kaldırılacak; `@rc-component/qrcode` tutulacak

- **Karar:** `pg` bağımlılığı Aşama 1'de kaldırılacak. `@rc-component/qrcode`
  **tutulacak**.
- **Neden:** `pg` hiçbir yerde import edilmiyor (grep: src + scripts = 0; Supabase
  JS client kullanılıyor). `@rc-component/qrcode` ise `src/components/vcard-qr.tsx`
  içinde `QRCodeSVG` olarak aktif kullanılıyor ve `vcard-qr-only.test.ts`
  sözleşmesi bunu zorluyor. (Keşif ajanı "import yok" demişti; grep ile düzeltildi —
  ajan bulgusu kanıt olmadan kurala çevrilmez.)

## D-08 — `antd` kaldırıldı; `Divider` yerel bileşene taşındı

- **Karar:** `antd` bağımlılığı kaldırıldı (Aşama 1). `src/components/ui/divider.tsx`
  adında yerel `Divider` bileşeni yazıldı; iki admin import'u ona çevrildi
  (`panel-card.tsx`, `profile-photo-uploader.tsx`).
- **Neden:** `@lobehub/ui` ana export'unda `Divider` yok (ölçüldü:
  `brand/components/Divider` iç export değil); iki kullanım da yalnızca
  `className="mt-2"` ile ince çizgi. antd'ın tamamını bunun için taşımak israf.
- **Not:** `@ant-design/nextjs-registry` + `antd-style` + `@emotion/*` hâlâ var —
  `@lobehub/ui` stilleri bunlara dayanıyor, Aşama 9'da gerekçe/bütçe ile ele alınacak.

## D-09 — Canlı `profiles.roles` `text[]`; migration düzeltildi

- **Karar:** `202612100001_blog_posts.sql` içindeki `coalesce(p.roles, '[]'::jsonb) ? 'admin'`
  satırı, `'admin' = any (coalesce(p.roles, array[]::text[]))` ile değiştirildi.
  Migration canlıda "Success" ile uygulandı ve 5 tablo + 9 policy + RLS + 3 tag +
  `blog-media` bucket doğrulandı.
- **Neden:** Panel sorgusu: `profiles.roles` = `ARRAY (_text)`. `schema.sql`'deki
  jsonb tanımı canlıyla çelişiyor; canlı kanıt (hata 42804 + information_schema)
  kazandı. `schema.sql` güncellenmeli (Aşama 2 iş listesine not).

## D-03 — `lint-staged` config'i `package.json`'a eklenecek

- **Karar:** `.husky/pre-commit` zaten `lint-staged` çağırıyor; config eksik
  (`package.json`'da alan yok, `.lintstagedrc` yok). Aşama 1'de
  `*.{ts,tsx,js,jsx,mjs,cjs}` → `eslint --fix` + `prettier --write` tanımı eklenecek.
- **Neden:** Config'siz lint-staged pre-commit kapısını anlamsız bırakıyor.

## D-04 — Migration uygulaması Aşama 3'te, panel SQL Editor üzerinden

- **Karar:** `supabase/migrations/202612100001_blog_posts.sql` Supabase Dashboard
  SQL Editor'da çalıştırılacak (idempotent: DROP yok, veri silme yok, eski
  `public.posts` korunur).
- **Neden:** `supabase` CLI ve `psql` makinede yok (ölçüldü); panel açık oturumu
  var. Dosya zaten "Dashboard → SQL Editor → Run" için yazılmış.

## D-05 — Analiz dokümantasyonu Aşama 0'da bitirilecek; içerik uydurulmayacak

- **Karar:** `docs/baseline.md` + bu dosya Aşama 0'da tamamlandı. Eksik/yarım iş
  listesi Aşama 2'de çıkarılacak; içerik (blog yazısı, görsel) uydurulmayacak,
  boşken bölüm render edilmeyecek veya "TODO" gösterilecek (mevcut kural).
- **Neden:** Aşama 2 iş listesi baseline'a dayanmalı; uydurma içerik site sözleşmesini bozardı.

## D-06 — `_headers`/`_redirects` eklenmeyecek; mevcut Next yolu kalacak

- **Karar:** `public/_headers` ve `public/_redirects` oluşturulmayacak.
- **Neden:** Next 16'da `headers()` + `src/proxy.ts` (301 haritası + breadcrumb)
  aynı işi yapıyor; statik dosya eklemek çift kaynak yaratır. (Keşif ajanı da
  "Bilgi" seviyesinde aynı sonuca varmıştı.)

## D-07 — `antd` / `@lobehub/ui` çakışması Aşama 1'de incelenecek, aceleye getirilmeyecek

- **Karar:** `antd` şu an 4 dosyada (Divider + CSS düzeltmesi); `@lobehub/ui`
  antd tabanlı. Divider'ın `@lobehub/ui`'dan gelip gelmediği Aşama 1'de
  ölçülecek; geliyorsa `antd` kaldırılacak, gelmiyorsa tutulacak.
- **Neden:** Kendi bileşenimizi yazmak (Divider ~20 satır) da seçenek ama
  `@lobehub/ui` değişikliğine dokunmadan önce kanıt gerekir.
