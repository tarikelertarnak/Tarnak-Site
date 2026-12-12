# Audit Log — Bağımsız Denetim (11 Ara 2026)

> Her bulgu: ID, nerede, ne, ciddiyet, kanıt, düzeltme, doğrulama.
> "Düzeldi" = komut çıktısı / ekran görüntüsü / canlı istek ile kanıtlı.
> Baz: `docs/audit-baseline.md` (düzeltme öncesi ölçümler).

## Kritik

### A-01 — Preview'da tüm dinamik rotalar 500

- **Nerede:** Preview `4da2319c` — `/api/*`, `/admin`, `/github/*`, geçersiz blog slug.
- **Ne:** Worker handler'ı hiçbir dinamik isteği işleyemiyor; var olmayan API bile 500.
- **Kanıt:** probe2.json (bağımsız denetçi) + benim ölçümüm: `GET /api/admin/session` → 500 "Internal Server Error" (21B).
- **Kök neden (2026-12-12 güncellendi):** Env eksikliği **değil** — `/api/health` hiç env kullanmadığı halde 500 dönüyordu. Gerçek neden: Next 16.5.0 `getMiddlewareConfig()` içinde `require(join(distDir,"server","functions-config-manifest.json"))` çağırıyor; workerd bu dynamic require için `Error: No such module ...` fırlatıyor ve `err.code` taşımadığından Next'in ENOENT/MODULE_NOT_FOUND catch'i yakalamıyor → her dinamik istek 500. Kanıt: `wrangler pages dev .open-next` + `GET /api/health` → 500 ve logda `No such module ".next/server/functions-config-manifest.json"`.
- **Düzeltme:** `scripts/pages-copy-worker.cjs` içinde dar patch: yalnız `getMiddlewareConfig()` catch'ine workerd'ın `No such module` mesajını da yutma kuralı eklendi (idempotent, build'de otomatik uygulanır).
- **Doğrulama (fresh `pnpm pages:build`, exit 0):** patch logu `[pages-copy-worker] workerd No such module catch genisletildi (A-01)`. `wrangler pages dev .open-next` üzerinde `/api/health` → **200 49B**, `/api/admin/session` → **200 28B**, `/admin` → **200 258994B**; hata logu temiz. Öncesi: 500/500. `pnpm test` → 103 dosya / 1207 test geçti; `pnpm typecheck` exit 0.
- **Yanlış pozitif düzeltmesi (2026-12-12, deploy `73ad7faf`):** İlk preview deploy'da patch logu **yoktu** ve canlı `/api/health` hâlâ 500'di. Kök neden: A-01 patch'i `pages-copy-worker.cjs` içindeki `alsMarker` idempotency guard'ının `else` bloğundaydı; Cloudflare taze build'de guard farklı davranıp patch atlandı, local'de ise handler zaten patch'li olduğu için "çalışıyor" yanılgısı oluştu. Patch guard'ın **dışına**, `fs.writeFileSync(handlerPath, code)` sonrasına taşındı; böylece taze ve yeniden çalıştırılan build'lerde bağımsız uygulanır. Tekrar fresh `pages:build` → logda `workerd No such module catch genisletildi`, handler'da `!/No such module/.test` **var**, ham `MODULE_NOT_FOUND")throw err2}}async loadNodeMiddleware` **yok**; `wrangler pages dev` → `/api/health` 200 49B, `/api/admin/session` 200 28B, OG yolları 200.
- **İkinci yanlış pozitif — middleware (deploy `43639267`, 2026-12-12):** Build log'da A-01 patch satırı ve `injected 24 isomorphic imports` olmasına rağmen canlı preview `/api/health` hâlâ 500 veriyordu. `worker.js` statik asset'i (`https://43639267.tarikelertarnak.pages.dev/worker.js`, 2278B) indirilip okundu: her istekte `./middleware/handler.mjs` import ediliyor. Kök neden: script, Next 16'da `middleware.ts` → `src/proxy.ts` rename'ini bilmiyordu; "kaynak middleware yok" sanıp `.open-next/middleware/` dizinini siliyordu. Local build'de import temizlendiği için test yanlış geçiyordu; Cloudflare build'inde desen farklı olduğundan import kalıyor, patch'lenmemiş middleware runtime'ı 500 üretiyordu. Düzeltme: `src/proxy.ts`/`proxy.js` de kaynak sayılıp middleware korunuyor; A-01 catch patch'i ortak helper ile hem `default` hem `middleware` handler'a uygulanıyor.
- **Doğrulama (son, 2026-12-12):** Fresh `CI=true pnpm pages:build` exit 0; logda `injected 24`, `workerd No such module catch genisletildi (A-01, default)`, middleware klasörü mevcut. `wrangler pages dev .open-next` (middleware aktif) → `/api/health` **200 49B**, `/api/admin/session` **200 28B**, `/opengraph-image.png` **200 35571B**. Full test **104 dosya / 1215 test** geçti; `pnpm typecheck` exit 0; değişen dosyalarda eslint 0.
- **Canlı doğrulama (önce, yanlış pozitif):** Preview hash URL'lerine `fetch(..., {redirect:"manual"})` ile bakıldığında 308 dönüyordu; 308'in `Location` header'ı kanonik host olduğu için takip edilince eski production deploy'un 200'ü ölçülmüş. Gerçekte preview hash host'u canonical'e redirect ediyor, yani o 200 **production'ın eski yanıtıydı**. Bu ölçüm geçersizdir.
- **PRODUCTION DOĞRULAMA (2026-12-12, deploy `bd930f80` ve sonrası `7f622bf0`, master `cd42564`→`9e424ca`):** Canonical host `https://tarikelertarnak.pages.dev` üzerinde `/api/health`, `/api/admin/session`, `/api/content`, `/blog/x/`, `/github/...`, `/admin/`, `/auth/callback` → **500 "Internal Server Error" (21B)**. Statik rotalar (`/`, `/blog/`, `/now/`, `/opengraph-image.png`, `/sitemap.xml`) → **200**. 500 yanıtında `x-opennext: 1` ve CSP nonce var → proxy çalışıyor, hata worker/route dispatch katmanında.
- **Kök neden (production, ÇÖZÜLMEDİ):** Workerd'da dinamik rotalar exception fırlatıyor. WSL/local `wrangler pages dev` 200 verirken Cloudflare Pages build'i 500 veriyor — iki ortam arasındaki bundle farkı. A-01 `No such module` patch'i her iki handler varyantına da uygulandı (build log: `default, 2 yer` + `middleware, 1 yer`), boş production secret'ları silindi; 500 sürdü. En dış `fetch` try/catch'i ve bir tanı route'u eklenip deploy edildiğinde bile hata mesajı gelmedi → exception modül import/eval aşamasında, `fetch` gövdesi dışında. Diagnostic kodlar revert edildi (`9e424ca`), production temiz commit ile yayında ama 500 devam.
- **Neden düzeltilemedi:** Cloudflare Pages internal Functions worker'ında canlı exception log'una erişim yok (Workers tail/observability bu worker için 404/boş); Windows'ta `opennextjs-cloudflare build` sharp `.node` loader hatasıyla çalışmıyor, WSL build ortamı bu turda kullanılamadı. Aynı hata 4+ deploy'da tekrar etti; yaklaşım değiştirip tanı wrapper'ları denendi, kök neden bulunamadı.
- **Durum:** ⬜ açık (production'da kanıtlı 500; A-01 yerel/preview düzeltmesi production'a taşınamadı).

### A-02 — `/opengraph-image` iki ortamda da 404

- **Nerede:** Canlı + preview; og:image, twitter:image, Person JSON-LD `image` alanı bu URL'i kullanıyor.
- **Ne:** SSR HTML hâlâ Next file-convention URL'ini (`/opengraph-image?e4bb80339ee5b08d`) üretiyor; statik `.png` de Pages rotasına girmiyordu.
- **Kanıt:** Fresh build sonrası yerel `/opengraph-image?hash` → 404; `/opengraph-image.png` → 200 35571B. Canlı/preview 404 (189KB / 235KB HTML) geçmiş ölçüm.
- **Kök neden:** OpenNext çıktısında route worker'a gidiyor ama Pages `_routes.json` include'u `/opengraph-image` yolunu dışarıda bırakıyor; hashed istek worker'a düşmüyordu.
- **Düzeltme:** `pages-copy-worker.cjs` (1) OG PNG'sini `.open-next/opengraph-image.png` statik asset olarak çıkarıyor, (2) `_routes.json` include listesine `/opengraph-image` ekledim; worker hashed isteği alıp cache'deki PNG gövdesini döndürüyor. Metadata URL'leri `.png` varyantına güncellendi; `patch-og-font.cjs` gitignore istisnası eklendi.
- **Doğrulama:** Fresh `pages:build` + `wrangler pages dev`: `/opengraph-image.png` → **200 35571B** (statik); `/opengraph-image?e4bb80339ee5b08d` → **200 23614B**; indirilen dosya ilk 8 bayt `89-50-4E-47-0D-0A-1A-0A` = geçerli PNG. `_routes.json` include'da `/opengraph-image` doğrulandı.
- **Canlı bulgu (deploy `75cb8ac8`, 2026-12-12):** `/opengraph-image.png` → **200 35571B** ✅; ama ana sayfa HTML'inde `og:image` hâlâ hashed URL (`/opengraph-image?e4bb80339ee5b08d`) ve canlıda **404**. Kök neden: `src/app/opengraph-image.tsx` file-convention olduğu için Next otomatik hashed meta üretiyor ve layout'taki `.png` meta'sını eziyor.
- **Kesin düzeltme:** File-convention dosyası korundu (statik PNG cache'den bu dosya sayesinde çıkıyor); `pages-copy-worker.cjs` prerender HTML ve 404.html çıkarırken `opengraph-image?<hash>` → `opengraph-image.png` dönüşümünü build-time uyguluyor. Regresyon testi eklendi.
- **Canlı doğrulama (`b0712708`):** HTML'de `og:image` = `/opengraph-image.png` (200), hashed URL **yok**.
- **Durum:** ✅ bitti (canlı preview kanıtlı).

## Yüksek

### A-03 — Güvenlik başlıkları canlıda yok

- **Nerede:** Canlı + preview tüm sayfalar.
- **Ne:** CSP (Report-Only dahil), HSTS, X-Frame-Options, Permissions-Policy yok. Kodda proxy CSP yazıyor ama Pages statik HTML'de proxy bypass ediliyor; `next.config` header'ları yalnız worker yolundadır.
- **Kanıt:** Canlı `/` ve preview `/` başlık dökümü.
- **Kök neden:** Statik sayfalar CDN'den doğrudan geliyor; header'lar `_headers` dosyası gerektirir, repoda yok.
- **Düzeltme (1. tur yanlış pozitif):** `public/_headers` oluşturulmuştu ama global header'lar **path satırı olmadan** yazılmıştı. Cloudflare Pages `_headers` formatında her blok bir path ile başlar; path'siz satırlar sessizce yok sayılır. Canlı preview `75cb8ac8` başlıklarında yalnızca `referrer-policy`, `x-content-type-options`, `x-robots-tag` göründü (HSTS/CSP/XFO/Permissions-Policy YOK) — kök neden buydu. Dosya `/*` bloğu altına alındı: HSTS + CSP Report-Only + Referrer-Policy + nosniff + XFO DENY + Permissions-Policy + cache kuralları.
- **Doğrulama:** local `.open-next/_headers` formatı + `ui-design-contract.test.ts` negatif/pozitif kontroller.
- **Canlı doğrulama (`b0712708`):** `/` header'larında HSTS + CSP Report-Only + X-Frame-Options DENY + Permissions-Policy + nosniff + referrer-policy ✅.
- **Durum:** ✅ bitti (canlı preview kanıtlı).

### A-04 — Türkçe isim regex'i gerçek isimleri reddediyor

- **Nerede:** `src/lib/validations.ts:29`; canlı `/contact/`.
- **Ne:** `/^[a-z\s]+$/i` — Türkçe karakterli isimler ("Denetim Kullanıcı") formu geçemiyor.
- **Kanıt:** Bağımsız denetçi tarayıcı turu + probe4 (Türkçe isimli geçerli POST → 400; ASCII isim → başarılı).
- **Kök neden:** Regex Latin-1 dışı harfleri içermiyor.
- **Düzeltme:** `/^[\p{L}\s]+$/u` kullanıldı (`src/lib/validations.ts:29`). 7 regresyon testi eklendi (ASCII/Türkçe/karışık/rakam/sembol/kısa/uzun).
- **Doğrulama:** `pnpm test validations` → 1 dosya / 20 test geçti (7 yeni dahil); `pnpm typecheck` exit 0; ilgili dosyalarda eslint 0.
- **Durum:** ✅ bitti (birim + tip + lint kanıtlı; canlı form doğrulaması deploy sonrası).

## Orta

### A-05 — 404 sayfası ana sayfa meta'sını taşıyor (canlı)

- Canlı olmayan URL: status 404 doğru ama title "Tarık Eler (Tarnak) - Portfolio", canonical kök URL. Soft-meta-404 sinyali. Preview'de title doğru.
- **Düzeltme:** Canlı `not-found` çıktısı production build'de doğrulanacak; gerekirse `src/app/not-found.tsx` metadata'sı düzeltilecek.

### A-06 — Olmayan API yolu HTML 404 dönüyor

- `/api/__probe-nonexistent-xyz` canlıda JSON yerine 138 KB HTML 404. API tüketicisi parse edemez.
- **Düzeltme:** `src/app/api/[...rest]/route.ts` catch-all → 404 JSON (veya Pages worker davranış doğrulaması).

### A-07 — Yanlış parola UI'da görünür hata vermiyor

- `/login/` yanlış şifrede API 401 dönüyor ama formda hata metni görünmüyor.
- **Düzeltme:** Login formunun hata durumunu yüzeye çıkar (test eklenecek).

### A-08 — `/chat/` og:image çift slash + 404 dosya

- `https://...//tarnak-logo-512.png` — çift slash; dosya 404.
- **Düzeltme:** Kaynak düzeltilecek (SITE_URL + path birleştirmesi), gerçek logo dosyası doğrulanacak.

### A-09 — Sitemap bayat

- Canlı: `/contact/` yok, 11 loc, lastmod 2026-10-20. Preview: 15 loc + github sayfaları.
- **Düzeltme:** Sitemap üretimi canlıda doğrulanacak (production deploy sonrası lastmod güncel olmalı); `/contact/` eklenmesi kontrol edilecek.

### A-10 — `/about/`, `/contact/`, `/chat/`, `/admin/` H1'siz

- Sayfalarda H1 yok (SEO + erişilebilirlik).
- **Düzeltme:** Her sayfada tek H1 eklenecek (mevcut görsel yapı bozulmadan).

### A-11 — Erişilebilirlik: labelsiz textarea/input'lar

- İletişim textarea label/aria-label'sız (sadece placeholder); arama modalı input aria'sız; sign telefon alanları label'sız + `autocomplete="off"`.
- **Düzeltme:** aria-label/label eklenecek; autocomplete düzeltilecek.

### A-12 — Küçük dokunma hedefleri (<24px, yer yer <44px)

- Ana sayfada 320px'te 30, 1920px'te 42 etkileşimli öğe <24px (skill çipleri, footer linkleri, kopyala butonu, arama inputları).
- **Düzeltme:** Footer linkleri + kopyala hedefi + input yükseklikleri büyütülecek (44px hedefi; çip/etiket gibi pasif öğeler için bilgi amaçlı istisna belgelenir).

### A-13 — 320px'te footer linki taşması

- "KVKK Aydınlatma Metni" sağ kenarı 333px > viewport 320px (13px kırpılma).
- **Düzeltme:** Footer wrap davranışı düzeltilecek; 320px ölçümü tekrarlanacak.

## Düşük

### A-14 — Slash tutarsızlığı (308 zincirleri, karışık iç linkler)

- Slash'siz her rota 308; DOM linkleri karışık.
- **Düzeltme:** İç linkler tek biçeme çekilecek (uygulanabilirse).

### A-15 — Meta description uzunluk uçları

- `/projects/` 200 karakter (uzun), `/changelog/` 43, `/uses/` 50 (kısa).
- **Düzeltme:** Metinler dengelenecek (içerik uydurulmadan, mevcut metinden kısaltma/tamamlama).

### A-16 — Her sayfada aynı Person JSON-LD tekrarı + kırık image

- Generic Person tüm sayfalarda; `image` alanı 404 OG URL'ini gösteriyor.
- **Düzeltme:** A-02 sonrası kendiliğinden düzelir; WebSite/Person tekrarı D-? kararıyla belgelenir.

### A-17 — robots.txt'de Sitemap bildirimi yok

- Cloudflare içerik-sinyali yorumları var, `Sitemap:` satırı yok.
- **Düzeltme:** `Sitemap: https://tarikelertarnak.pages.dev/sitemap.xml` eklenecek.

### A-18 — `/rss.xml` 404, feed 0 item

- Çalışan feed `/feed.xml` (blog boş olduğu için 0 item tutarlı).
- **Düzeltme:** `/rss.xml` → `/feed.xml` 301/308 yönlendirmesi (proxy `PERMANENT_REDIRECTS` deseninde) veya `public/rss.xml` kopyası.

### A-19 — Manifest adı uyumsuzluğu

- `/manifest.webmanifest` 404; çalışan `/site.webmanifest`.
- **Düzeltme:** Layout manifest referansı tek kaynağa çekilecek.

### A-20 — `/admin/` 1 yıl CDN cache başlığı

- `cache-control: s-maxage=31536000` — istemci kapılı admin kabuğu uzun cache'e açık.
- **Düzeltme:** Admin yolu için no-store/short s-maxage header'ı.

### A-21 — Preview meta robots çelişkisi

- Preview header `X-Robots-Tag: noindex` + meta `index, follow`.
- **Düzeltme:** Preview'da meta da noindex olacak (env tabanlı) ya da header kaldırılacak — tek doğru sinyal bırakılacak.

### A-22 — Bağımlılık hijyeni

- `antd-style: "latest"` (pinlenmemiş, kurulu 4.1.0); `critters` ölü devDep; 5 kritik (dev zinciri: `tar`, `vitest` UI RCE, `tinypool`×2, `cross-spawn`).
- **Düzeltme:** antd-style pini (`^4.1.0`); critters kaldırma değerlendirmesi (pages-copy-worker `ensureModule` bağımlılığı kontrol edilecek); `pnpm update` ile güvenli yamalar (vitest 3.x ana sürüm yükseltmesi ayrı değerlendirilir, test koşularak).

### A-23 — `profiles` şifreli kolonlar anon SELECT'e açık

- Ölçüldü: `master_key_enc`, `master_key_salt`, `github_token_enc`, `admin_key_salt` boş (sıfır dolu) ama kolonlar anon okumaya açık görünüyor.
- **Düzeltme:** RLS politikası/SQL ile daraltma — Supabase erişimi olmadan yapılamaz; panelde adımlı HANDOVER notu + migration dosyası hazırlanacak. (Erişim: supabase CLI/psql/PAT yok; bkz. A-01 panel notları.)

### A-24 — Lighthouse performance 62 (prod mobil)

- LCP 6.1s, TBT 610ms. Bütçe (JS ≤100KB gzip) ilk yüklemede tutmuyor.
- **Düzeltme:** Aşama 9 kararı: gerekçe/diyet. Bu turda: admin/editör kodunun ana sayfaya sızmadığı doğrulanacak (chunk analizi), gerekçe decision-log'a yazılacak.

### UI-01 — Açılış ekranı boşluğu, tıklama sızıntısı ve tekrar izleme

- **Nerede:** `src/components/intro-overlay.tsx`, `src/components/settings-dropdown.tsx`, `src/i18n/{tr,en}.json`.
- **Ne:** `Hi, I'm` ile `TARIK` arasında boşluk yoktu (`I'mTARIK`); overlay `pointer-events-none` olduğu için animasyon bitmeden alttaki sayfaya tıklanabiliyordu; animasyon her oturumda tekrarlıyordu; geri açma yolu yoktu.
- **Kök neden:** Prefix sonundaki boşluk iki ayrı `<span>` arasında görsel olarak kayboluyordu; overlay yalnızca görsel katmandı, olayları engellemiyordu; kalıcılık yoktu.
- **Düzeltme:** Prefixe NBSP (`\u00A0`) eklendi; overlay capture fazında pointer/click/wheel/touch/key olaylarını durduruyor ve `body.overflow=hidden` uyguluyor; `site-intro-seen` çerezi (1 yıl) ilk bitişte yazılıyor; Ayarlar → “Açılış animasyonunu tekrar oynat” butonu çerezi silip `site-intro-replay` eventi ile yeniden başlatıyor.
- **Doğrulama:** `src/components/ui-design-contract.test.ts` 11 test (prefix/engelleme/çerez/replay/Temiz kod) geçti; full test 104 dosya / 1215 test; `pnpm typecheck` exit 0; eslint 0.
- **Canlı ölçüm (`b0712708`, ego-browser):** `body.overflow=hidden`, merkez eleman overlay içinde, Tab engelli (focus değişmiyor), klik navigasyon yapmıyor; NBSP 13.3px — görselde boşluklu. **Ama canlıda çerez `""` geldi** — kök neden: `markIntroSeen()` yalnızca reduced-motion dalındaydı, normal `out→gone` yolu hiç yazmıyordu; reload'da overlay tekrar geldi.
- **Düzeltme (2):** `out→gone` geçişine de `markIntroSeen()` eklendi + regresyon testi.
- **Canlı doğrulama (`27b309ca`):** intro bitince `site-intro-seen=1`, reload'da overlay **yok**.
- **Durum:** ✅ bitti (canlı kanıtlı).

### UI-02 — PROJELER turuncu, Now ortalanmamış, footer yorumu ve turuncu DNA

- **Nerede:** `src/components/sections/projects-section.tsx`, `src/components/ui/section.tsx`, `src/app/(public)/now/page.tsx`, `src/components/footer.tsx`, `src/app/globals.css`.
- **Ne:** Ana sayfada PROJELER başlığı turuncu (`text-signature`), HAKKIMDA maviydi; `/now` içerik kartı ortalanmamıştı; footer'da artık geçersiz “rust aksanda / 3.61:1” yorumu vardı; `--tsignature` turuncuydu.
- **Düzeltme:** PROJELER `text-primary`/`border-primary` (HAKKIMDA ile aynı); SectionRail mono etiketi `text-primary`; `--tsignature` açık `#3b82f6`, koyu `#60a5fa` (mavi); Now başlık ve içerik kartına `mx-auto max-w-[var(--content-max)] text-center`; footer yorumu sadeleştirildi.
- **Doğrulama:** Aynı test dosyası negatif kontrollerle (`text-signature`, `#b8462b`, `#ff6a45`, `3.61:1` yok) geçti; typecheck/lint temiz.
- **Canlı doğrulama (`b0712708`, ego-browser):** PROJELER ve HAKKIMDA başlıkları `rgb(37,99,235)` (mavi, aynı); `/now` başlık+içerik ortalı (merkez x 474 vs viewport 479).
- **Durum:** ✅ bitti (canlı kanıtlı).

## Temiz çıkanlar (kanıtlı)

- Anonim admin API erişimi: 401/{"user":null} — veri sızıntısı yok.
- Login API: enumeration yok, burst'te 429.
- İletişim: boş form Türkçe hatalar, rate limitler çalışıyor.
- Tema kalıcılığı, arama modalı (Ctrl+K/ESC), odak halkası, 320-1920 overflowX=0, konsol hatasız (canlı ana sayfa).
- Meta sayıları: 17 rotada title/desc/canonical tekil; JSON-LD parse OK.
- Supabase anon yazma: RLS reddediyor; storage bucket listesi kapalı.
- Git geçmişinde tarihi `.env` yok (tracked junk 0); Google secret geçmişte var (bilinen, rotate durumu bilinmiyor — HANDOVER'da "yapman gereken").
