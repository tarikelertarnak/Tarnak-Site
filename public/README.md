# Tarnak ikon paketi

Renkler: arka plan `#024ab4`, kontur `#002a76`, logo `#ffffff`. Toplam 294 dosya.
SVG'ler orijinal PNG'den vektöre çevrilmiştir. Logo, görsel ağırlığa göre ortalanmıştır
(kanat tarafı ağır olduğu için sınır kutusuna göre değil).

## Hızlı seçim

| Nerede kullanacaksın | Dosya / klasör                                                      |
| -------------------- | ------------------------------------------------------------------- |
| Web sitesi           | `web/` -> köke kopyala, `web/head.html` satırlarını `<head>`'e ekle |
| Paylaşım önizlemesi  | `social/og-image-1200x630.png`                                      |
| Windows uygulaması   | `windows/tarnak.ico` (16-256) veya MSIX için `windows/msix-assets/` |
| macOS uygulaması     | `macos/AppIcon.icns` / `macos/AppIcon.appiconset`                   |
| iOS                  | `ios/AppIcon.appiconset` -> `Assets.xcassets`                       |
| Android              | `android/res/` -> `app/src/main/res/`                               |
| Linux                | `linux/icons/hicolor` -> `~/.local/share/icons/`                    |
| Electron / Tauri     | `desktop/`                                                          |
| Tarayıcı eklentisi   | `extension/`                                                        |
| Logo olarak SVG      | `source/`                                                           |

## Köşe kuralları

- Yuvarlak köşeli (şeffaf): web favicon, PWA "any", Windows, Linux, macOS, desktop, extension.
- Tam kare (sistem yuvarlar, elle yuvarlama): iOS, apple-touch-icon, Google Play, Android adaptive, maskable.
- Radius seçenekleri: `png/radius-options/` (varsayılan %22,5).

## Dosya yapısı

```
favicons-tarnak/
README.md
android/   <- res/ klasörü, vektör, Play Store, TV
    playstore-icon-512.png
    tv-banner-320x180.png
    res/   (28 dosya)
    vector/   (2 dosya)
desktop/   <- Electron, Tauri, Qt, Flutter desktop
    128x128.png
    128x128@2x.png
    32x32.png
    512x512.png
    README.txt
    icon.icns
    icon.ico
    icon.png
extension/   <- Chrome / Edge / Firefox eklentileri
    icon-128.png
    icon-16.png
    icon-19.png
    icon-32.png
    icon-38.png
    icon-48.png
    icon-64.png
    icon-96.png
    manifest-snippet.json
    store-icon-128-padded.png
ios/   <- Xcode appiconset (normal/koyu/ton), Icon Composer katmanları
    AppIcon.appiconset/   (4 dosya)
    all-sizes/   (13 dosya)
    icon-composer-layers/   (3 dosya)
linux/   <- hicolor ikon teması + .desktop
    tarnak.desktop
    icons/   (11 dosya)
macos/   <- .icns, iconset, Xcode appiconset
    AppIcon-1024.png
    AppIcon.icns
    AppIcon.appiconset/   (11 dosya)
    AppIcon.iconset/   (10 dosya)
png/   <- Genel PNG/WebP boyutları ve radius seçenekleri
    circle/   (4 dosya)
    radius-options/   (5 dosya)
    rounded/   (17 dosya)
    square/   (4 dosya)
    transparent/   (4 dosya)
social/   <- OG, Twitter, avatar, banner
    avatar-circle-1024.png
    avatar-circle-128.png
    avatar-circle-256.png
    avatar-circle-400.png
    avatar-circle-512.png
    avatar-square-1024.png
    avatar-square-128.png
    avatar-square-256.png
    avatar-square-400.png
    avatar-square-512.png
    ... (+3 dosya)
source/   <- Ana SVG dosyaları
    original-1024.png
    tarnak-circle.svg
    tarnak-macos.svg
    tarnak-mark.svg
    tarnak-maskable.svg
    tarnak-mono-black.svg
    tarnak-mono-white.svg
    tarnak-outline-only.svg
    tarnak-rounded.svg
    tarnak-square.svg
web/   <- Web siteleri / PWA / Safari / Windows karoları
    android-chrome-192x192.png
    android-chrome-512x512.png
    apple-touch-icon-precomposed.png
    apple-touch-icon.png
    browserconfig.xml
    favicon-128x128.png
    favicon-16x16.png
    favicon-180.webp
    favicon-180x180.png
    favicon-196x196.png
    ... (+21 dosya)
    apple/   (10 dosya)
windows/   <- Win32 .ico, MSIX / Store varlıkları
    tarnak.ico
    msix-assets/   (72 dosya)
    png/   (16 dosya)
```

## Kurulum notları

- **Web:** `favicon.ico` + `favicon.svg` + `apple-touch-icon.png` + `manifest.webmanifest` yeterlidir; kalanı eski tarayıcı, Windows karoları ve paylaşım içindir. `og-image` adresindeki alan adını değiştir.
- **iOS:** Xcode 14+ tek 1024 px dosyayı kabul eder (dark/tinted dahil). Liquid Glass için `ios/icon-composer-layers/` SVG'lerini Icon Composer'a aktar.
- **Android:** Manifest: `android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round"`. Şablondaki aynı adlı dosyaları sil. Bildirim: `@drawable/ic_stat_tarnak`. Mağaza: `android/playstore-icon-512.png`.
- **Linux:** `cp -r linux/icons/hicolor ~/.local/share/icons/` ve `linux/tarnak.desktop` dosyasını `~/.local/share/applications/` içine koy; `Exec=` satırını düzenle.
- **macOS:** `.icns` hazır; Mac'te yeniden üretmek için `iconutil -c icns AppIcon.iconset`.
