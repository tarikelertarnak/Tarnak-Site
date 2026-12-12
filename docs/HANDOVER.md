# HANDOVER — Audit Fix (audit-fix branch)

> Son güncelleme: 2026-12-12 · Branch `audit-fix` · Baseline tag `pre-audit` (`ae645d8`)
> Tüm ölçümler bu oturumda yeniden alındı; ezbere “bitti” yok.

## 1. Bu turda yapılanlar

| Konu                                           | Kanıt                                                                                                                                                                                                                                                                                                                                | Durum            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| A-01 ikinci yanlış pozitif: middleware runtime | `src/proxy.ts`Next 16'da middleware olduğu için script `.open-next/middleware/` dizinini siliyordu; Cloudflare build'inde import kaldığı için her dinamik rota 500 dönüyordu. `pages-copy-worker.cjs` artık proxy.ts'i kaynak sayıp middleware'i koruyor ve A-01 catch patch'ini hem `default` hem `middleware` handler'a uyguluyor. | ✅ kod bitti     |
| A-01 local runtime                             | Fresh `CI=true pnpm pages:build` exit 0; log: `injected 24`, `workerd No such module catch genisletildi (A-01, default)`; middleware klasörü mevcut. `wrangler pages dev .open-next`: `/api/health` **200 49B**, `/api/admin/session` **200 28B**, `/opengraph-image.png` **200 35571B**.                                            | ✅ yerel kanıtlı |
| UI-01 açılış ekranı                            | `Hi, I'm\u00A0TARIK ELER - TARNAK` boşluğu; overlay artık `pointer-events-auto` + capture fazında tüm tıklama/tuş/wheel/touch engeli + `body.overflow=hidden`; bitince `site-intro-seen` çerezi (1 yıl); Ayarlar'dan “Açılış animasyonunu tekrar oynat” ile replay.                                                                  | ✅ test kanıtlı  |
| UI-02 renk/hizalama                            | PROJELER başlığı `text-primary`/`border-primary` (HAKKIMDA ile aynı); `--tsignature` turuncudan maviye (`#3b82f6` / `#60a5fa`); SectionRail etiketi `text-primary`; `/now` başlık + içerik `mx-auto … text-center`; footer'daki geçersiz `rust/3.61:1` yorumu kaldırıldı.                                                            | ✅ test kanıtlı  |
| Test / tip / lint                              | Full test: **104 dosya / 1215 test** passed; `pnpm typecheck` exit 0; değişen dosyalarda `pnpm exec eslint … --max-warnings 0` exit 0.                                                                                                                                                                                               | ✅ kanıtlı       |

## 2. Cloudflare doğrulama durumu

- Preview `43639267` (eski): tüm dinamik rotalar 500 — middleware kök nedeni bu turda bulundu.
- Preview `75cb8ac8` (ilk düzeltme): `/api/health` **200 49B**, `/api/admin/session` **200 28B**, `/opengraph-image.png` **200 35571B**, `/` 200 — **A-01 canlıda düzeldi**. Ama: (1) `/` HTML'inde `og:image` hashed URL üretiliyor ve 404, (2) `_headers` path'siz global header'lar nedeniyle HSTS/CSP/XFO/Permissions canlıda yok.
- Preview `b0712708` (ikinci düzeltme, commit `55d0fe0`): `/api/health` **200**, `/api/admin/session` **200**, `/opengraph-image.png` **200**; `og:image`/`twitter:image` artık `.png` (hashed yok); `/` header'larında HSTS + CSP Report-Only + X-Frame-Options DENY + Permissions-Policy + nosniff + referrer-policy ✅.
- ego-browser canlı ölçümü (`b0712708`): PROJELER `rgb(37,99,235)` mavi = HAKKIMDA ile aynı; `/now` başlık+içerik ortalı; intro sırasında `body.overflow=hidden`, merkez overlay içinde, Tab engelli (focus değişmiyor), klik navigasyon yapmıyor; NBSP son karakteri 13.3px — görselde `Hi, I'm TARIK ELER` boşluklu.
- Preview `27b309ca` (çerez düzeltmesi, commit `5837e41`): canlı doğrulandı — intro bitince `site-intro-seen=1` yazılıyor, reload'da overlay **gelmiyor**. Kök neden: `markIntroSeen()` yalnızca reduced-motion dalındaydı; normal yolda hiç çağrılmıyordu.
- **Yapılacak (bir sonraki adım):** aşağıdaki komutlarla üretim öncesi son kontrol + A–J çift geçişi:

```bash
BASE=https://<yeni-preview>.tarikelertarnak.pages.dev
for p in /api/health /api/admin/session /opengraph-image.png /opengraph-image?e4bb80339ee5b08d /; do
  printf "%s -> " "$p"
  curl -sS -o /dev/null -w "%{http_code} %{size_download}\n" "$BASE$p"
done
curl -sSI "$BASE/" | grep -iE 'strict-transport-security|content-security-policy|x-frame-options|permissions-policy|x-content-type-options|referrer-policy|x-robots-tag'
```

Beklenen: ilk dört yol 200; `/` 200; header'larda HSTS + CSP Report-Only + XFO + Permissions-Policy + nosniff + referrer-policy görünmeli (A-03).

## 3. Hâlâ açık olanlar (NOT DONE)

| #   | Konu                                     | Neden                                                                                      | Çözüm yolu                                                                |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| 1   | A–J çift geçiş + production merge/deploy | Preview'lar (`75cb8ac8`, `b0712708`, `27b309ca`) doğrulandı; kalan canlı A–J + merge onayı | `audit-fix` → `master` merge (onay) → production deploy → canlı A–J       |
| 2   | A-03 canlı header doğrulama              | ✅ `b0712708`'de doğrulandı (HSTS/CSP/XFO/Permissions/nosniff/referrer)                    | —                                                                         |
| 3   | Supabase RLS/advisor (A-23)              | Bu ortamda Supabase SQL/PAT/CLI erişimi yok, panel gerekli                                 | Supabase panel → SQL editor → migration dosyalarını uygula, sonucu kaydet |
| 4   | Lighthouse ≥90 + JS/CSS bütçesi (A-24)   | Prod mobil ölçüm 62 / TBT 610ms; bütçe aşıldı                                              | Chunk analizi + decision-log gerekçe veya gerçek diyet                    |
| 5   | Google OAuth secret rotation             | Geçmişte sızdı (`0d1f2dc`, `49da9b0`); rotation durumu bilinmiyor                          | Google Cloud Console → credentials rotate → env güncelle                  |
| 6   | CI `audit-fix` kapsamı                   | `ci.yml` yalnız `master` çalıştırıyor; `gh` oturumu yok                                    | Branch kapsamını genişlet veya master merge sonrası CI'yı oku             |
| 7   | Search Console / Bing sitemap            | Deploy sonrası submits gerekir                                                             | Production deploy sonrası manuel panel                                    |

## 4. Yapılmayan (kasıtlı)

- `public/` dizinine dokunulmadı (sadece zaten var olan `public/_headers` korundu).
- Untracked junk dosyalar (`.playwright-mcp/`, `critique*.mjs`, `site/`, `vault/`, `designer-outbox.md`, `ui-critique-report.md`, `audit-round1.mjs`) commit'e **alınmadı** — denetim artefaktları, ürün kodu değil.
- Push/deploy otomatik yapılmadı (proje kuralı: deploy kullanıcı onayı ister); ancak mevcut `audit-fix` branch'i zaten push'lı, bu commit push edilecek.
- İçerik uydurulmadı: blog feed hâlâ 0 item.
