# Design Brief — TARIK ELER / TARNAK

> 2026-12-10 · Frontend redesign direction. This file is the single source of truth for
> the visual system. No gradient blobs, no glassmorphism, no centred template hero.

## 1. Neden mevcut site "AI slop" hissi veriyor (önce)

Ölçülen mevcut ana sayfa (localhost:3000, 375/1280 px, ego-browser):

- **Simetrik, ortalanmış hero**: logo + devasa `TARIK ELER — TARNAK` + tagline + 6 aynı mavi buton. Tüm odak noktası tek bir kutuya yığılmış; gözün gidecek başka yer yok.
- **Aynı kart şablonu tekrar ediyor**: About / Now / Projeler / Blog / İletişim hepsi "başlık + buton + kart" dizilimi. Ritim yok.
- **Tipografi tek ses**: her şey Montserrat; başlık, gövde, buton, etiket aynı ağırlık ve tracking. Hiyerarşi büyüklükle taklit edilmiş.
- **Renk tek vurgu**: `--tprimary` (#2563eb) her butonda, her ikonda, her çizgide — kişilik yok.
- **Jenerik etkileşim**: typewriter tagline, hover'da maviye dönen başlıklar, her yerde aynı yuvarlak köşe.

Bunların hiçbiri "bozuk" değil; **kişiliksiz**. Kritik olan bu.

## 2. Seçilen yön: **Teknik Defter / Editorial Field Notes**

Bir geliştiricinin kişisel defteri. Kağıt değil — **terminal + matbaa** hissi:
monospace etiketler, sıkı grid, ince ayırıcı çizgiler, sola yaslanmış editoryal kolon,
bir tane imza rengi. "Portfolyo şablonu" değil, **bir insanın çalışma masası**.

Referanslar (incelendi, kopyalanmadı):

- https://21st.dev/@ibrandify/components/featured-project-hero — editoryal sola hizalı kompozisyon, küçük üst etiket
- https://21st.dev/@felipemenezes098/components/hero-04 — tipografik kolaj fikri (renk/palet alınmadı)
- https://21st.dev/@waleedkibhen/components/portfolio-hero — koyu zemin + tek vurgu fikri (layout alınmadı)

### Renk (2 tema, bilinçli)

| Token        | Light                     | Dark              | Kullanım      |
| ------------ | ------------------------- | ----------------- | ------------- |
| `--tbg`      | `#f7f6f2` (kırık beyaz)   | `#0b0d0c` (kömür) | zemin         |
| `--tfg`      | `#16191c`                 | `#e9ebe6`         | ana metin     |
| `--tprimary` | `#b8462b` (kırmızı-kahve) | `#ff6a45`         | tek vurgu     |
| `--tmuted`   | `#6b6f6a`                 | `#9aa099`         | ikincil metin |
| `--trule`    | `#d6d4cc`                 | `#272b28`         | ayırıcı       |

Mavi vurgu **korunur** (buton sözleşmesi `AGENTS.md §8`), ancak vurgu rengi artık
kırmızı-turuncu: mavi yalnızca buton zemininde, kırmızıturuncu ise imza/etiket/ok iştir.
Bu, mevcut buton sözleşmesini bozmadan kişilik katar.

### Tipografi

- **Montserrat** (mevcut, self-hosted, Türkçe latin+ext) — başlık ve gövde.
- **JetBrains Mono** (yeni, self-hosted, latin+ext) — etiketler, kod, meta satırlar, sayılar.
- Ölçek: `display clamp(3rem, 9vw, 7.5rem)` · `h2 clamp(1.8rem, 4vw, 3rem)` ·
  `body 1rem/1.65` · `meta 0.75rem/1.4 uppercase tracking 0.12em`.
- Başlık ağırlığı 800, tracking `-0.04em`; gövde 400, tracking 0.
- **Inter/system varsayılanı yok.** Font fallback yalnızca yükleme anında.

### Layout

- 12 kolon grid, `max-width: 1360px`, kenar boşluk `clamp(20px, 5vw, 80px)`.
- Hero: sol 7 kolon devasa başlık + sağ 5 kolon "şu an" paneli — **simetrik değil**.
- Bölümler: ayırıcı çizgi + sol meta etiket (`01 / HAKKIMDA`) + sağ içerik kolonu.
- Kart ızgarası yerine **liste/satır** düzeni: proje satırı = numara · ad · teknoloji · yıl · ok.
- Boşluk ölçeği `--space-1..16` (mevcut token) dışına çıkılmaz.

### Hareket

- Giriş: overlay → nav markasına yanaşma (mevcut, korunur).
- Scroll: yalnızca ayırıcı çizgilerin genişlemesi (`scaleX 0→1`, 400ms).
- Hover: satır arka planı `color-mix(--tfg, 4%)`, metin kaymaz.
- `prefers-reduced-motion`: tümü devre dışı, içerik anında görünür.

### Ses tonu

Kısa, somut, Türkçe. "Tutkulu geliştirici" yok. Örnek: "Next.js, TypeScript ve
Supabase ile ürün çıkarıyorum. Kod, tasarım ve dağıtımı tek başına kuruyorum."

## 3. Uygulama kapsamı (öncelik sırası)

1. Token katmanı (`src/app/tokens.css`, `globals.css`) — yeni palet, mono etiket yardımcı sınıfı
2. Tipografi — ikinci font: **IBM Plex Mono** (Türkçe destekli, variable), yalnızca etiket/kod/veri
3. Hero yeniden kompozisyon (asimetrik, editoryal), intro overlay korunur
4. Bölüm başlıkları + kart yerine satır düzeni
5. Buton sözleşmesi korunur (`AGENTS.md §8`), yalnızca kozmetik token güncellenir

## 4. Kritik kalite kapıları

- `pnpm exec tsc --noEmit` → 0
- `pnpm exec vitest run` → 1189/1189 (mevcut)
- `pnpm exec eslint <değişen dosyalar> --max-warnings 0` → 0
- Ego-browser: 375 / 768 / 1280 / 1920, light + dark, konsol hatası 0
- SEO: metadata / JSON-LD / sitemap / robots / H1 korunur
