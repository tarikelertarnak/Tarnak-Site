#!/bin/bash
# Tarnak Pages deploy — TEK KOMUT. Kendinden geçerli, sirali.
#
#   bash scripts/deploy-pages.sh
#
# Neden ayrı script? 2026-10-03'te her adımı ayrı elle koşturduk ve üç ayrı
# tuzak yakaladık:
#   1) `npx open-next build` registry'ye gidip 84 sn sonra iptal oluyordu.
#      -> `npm run opennext:build` (yerel binary, package.json'daki scripts).
#   2) `set -e` yoktu, build失败 olsa bile eski .open-next deploy ediliyordu.
#      -> burada `set -euo pipefail` + artifact dogrulamasi var.
#   3) Deploy sonrasi CDN cache'i sifirlaniyor ve Workers Free planda render
#      ~%60 1102 veriyor ("Worker exceeded CPU time limit", 10 ms limit).
#      -> PRIME: her public rotayi 200 alana kadar tekrar dene.
#
# PRIME olmadan deploy etmek = kullaniciya 1102 servis etmek. Atlama.

set -euo pipefail

SRC_WIN="/mnt/c/Users/TARIKELER/Documents/Projelerim/TARIK ELER TARNAK"
DST="$HOME/tarnak-build"
ACCOUNT="baa0d2e06bd52fbf27ac68fd59aaa45b"
HOST="https://tarikelertarnak.pages.dev"
# Sadece public pazarlama rotalari, KANONIK (trailing slash'li) haliyle.
# /chat /admin /sign /api ASLA prime edilmez (kimlik dogrulama gerektirir,
# cache'lenmemeli). Slash'siz hal 308 redirect doner; prime 308'i basarisiz
# sayip donguyu yirdigi icin kanonik yollari test ediyoruz.
# `/github/` (indeks) ROTASI YOK — yalniz /github/[owner]/[repo] var; eski
# liste onu prime edip her deploy'u sahte FAIL ile bitiriyordu (2026-10-19).
PUBLIC_ROUTES=(/ /projects/ /blog/ /about/ /contact/ /credits/ /donate/ /github/honojs/hono)

step() { printf '\n\033[1m### %s\033[0m\n' "$1"; }

# ---------------------------------------------------------------- senkron
step "1/6 kaynak senkronu (Windows -> WSL)"
mkdir -p "$DST"
# 2026-10-20: `src/` de public/ gibi TAMAMEN silinip yeniden kopyalanir.
#
# Neden: yalniz `cp -r` YETMIYOR. Kaynakta SILINEN dosya (ör. bir rota baska
# yere tasindiginda) WSL kopyasinda KALIYOR, ustune yeni kopya gelince Next
# "You cannot have two parallel pages that resolve to the same path" ile
# build'i patlatiyor. Route group tasimasinda (`src/app/(public)/*`)
# bizzat yasandi. `scripts/` da ayni riski tasir.
rm -rf "$DST/src" "$DST/scripts"
mkdir -p "$DST/src" "$DST/scripts"
cp -r "$SRC_WIN/src/." "$DST/src/"
cp -r "$SRC_WIN/scripts/." "$DST/scripts/"
cp "$SRC_WIN/package.json" "$DST/package.json"
# 2026-12-19: lockfile senkronu ZORUNLU. WSL build dizini aylardır bayattı
# (node_modules 2026-11-02), @tiptap/* ve font dosyaları eksikti -> webpack
# "Module not found" ile build patlıyordu. pnpm install bu dosyayı ister.
cp "$SRC_WIN/pnpm-lock.yaml" "$DST/pnpm-lock.yaml"
[ -f "$SRC_WIN/open-next.config.ts" ] && cp "$SRC_WIN/open-next.config.ts" "$DST/"
# wrangler.json OLMAZSA deploy edilen worker'a NEXT_INC_CACHE_KV binding'i
# girmez -> ISR hic calismaz -> her istek tam SSR -> 10 ms CPU asimi -> 1102.
# next.config.mjs de build'i etkiliyor; ikisi de senkronun parcasidir.
for f in wrangler.json next.config.mjs tsconfig.json; do
  [ -f "$SRC_WIN/$f" ] && cp "$SRC_WIN/$f" "$DST/$f"
done
# 2026-10-04: public/ ve data/ SENKRON CIKIYORDU.
#
# Sonuc: public/ altindaki her dosya (robots.txt, ikonlar, sitemap eskisi,
# webmanifest) WSL'deki KOPYA dan geliyordu. Kaynakta robots.txt'e ekledigim
# `Disallow: /sign` ve `Content-Signal` direktifleri hicbir deploy'da
# canliya cikmadi — canli robots.txt'i 2026-09-25 surumuydu ve bunu
# dogrulayan testte yakaladik. Ayni sekilde data/ gecmise gore bayat
# kalirsa blog/liste/sitemap eski icerigi gosterir.
#
# `rm -rf` ONCE: eski dosyalarin WSL kopyasinda kalip birikmesini engeller
# (yoksa public/ icinde silinmis dosyalar sonsuza kadar deploy edilir).
# Dizinleri yerinde BOSALTMak yerine TAMAMEN silip yeniden kuruyoruz:
# `rm -rf "$DST/public/."` reddediliyor ("refusing to remove '.' or '..'"),
# `rm -rf "$DST/public"/*` ise nokta ile baslayan dosya adlarini gormezdi.
rm -rf "$DST/public" "$DST/data" "$DST/.open-next"
mkdir -p "$DST/public" "$DST/data"
cp -r "$SRC_WIN/public/." "$DST/public/"
cp -r "$SRC_WIN/data/." "$DST/data/"
cd "$DST"

# ---------------------------------------------------------------- deps
# Bayat node_modules (2026-11-02) yeni bağımlılıkları (@tiptap, font dosyaları)
# içermiyordu -> webpack build'i "Module not found" ile patlıyordu.
step "2/6 pnpm install (frozen lockfile)"
cd "$DST"
if ! pnpm install --frozen-lockfile > /tmp/install.log 2>&1; then
  echo "--- pnpm install BASARISIZ, son 40 satir ---"
  tail -40 /tmp/install.log
  exit 1
fi
tail -5 /tmp/install.log

# ---------------------------------------------------------------- build
# NOT: npx KULLANMA. `npx open-next build` registry'ye gidiyor, 84 sn sonra
# "npm ERR! canceled" ile oluyor ve eski artifact'i deploy edersin.
step "3/6 open-next build"
rm -rf .open-next
# Ciktiya DOSYAYA yaz, sonra goster. Boruya `| tail` dolarsa hata mesaji kesilir
# ve sadece Node'un spawn hata objesi gorunur (2026-10-03'te boyle oldu).
if ! npm run opennext:build > /tmp/build.log 2>&1; then
  echo "--- build BASARISIZ, son 40 satir ---"
  tail -40 /tmp/build.log
  exit 1
fi
tail -8 /tmp/build.log

[ -f .open-next/worker.js ] || { echo "HATA: .open-next/worker.js yok, build basarisiz"; exit 1; }
echo "  worker.js: $(stat -c%s .open-next/worker.js) bayt"

# ---------------------------------------------------------------- worker patch
step "4/6 pages-copy-worker (worker inject + _routes.json)"
# Ciktiya DOSYAYA yaz. 2026-10-04: `node ... | grep ... || true` hatayi
# YUTUYORDU — pages-copy-worker ReferenceError (routesExclude) verdi, grep
# eslesmeyince sessizce gecti, deploy 200 sayfa prerender etmeden tamamlandi
# ve canlida / 503 vermeye devam etti. Artik node exit kodu kontrol ediliyor.
node scripts/pages-copy-worker.cjs > /tmp/pcw.log 2>&1 || {
  echo "--- pages-copy-worker BASARISIZ ---"; tail -30 /tmp/pcw.log; exit 1; }
grep -E '_routes|extracted|idempotent|injected|flattened' /tmp/pcw.log || true
[ -f .open-next/_worker.js ] || { echo "HATA: _worker.js uretilmedi"; exit 1; }
[ -f .open-next/_routes.json ] || { echo "HATA: _routes.json uretilmedi (statik assetler worker'a dusecek)"; exit 1; }
# Ana sayfa statik ASSET olmali: / 503 -> 10 ms CPU asimini kalici cozer.
[ -f .open-next/index.html ] || { echo "HATA: .open-next/index.html yok (prerender sayfa static'e alinamadi)"; exit 1; }
# 404.html olmazsa Pages eslesmeyen ASSET icin index.html'i 200 ile servis eder (soft-404).
[ -f .open-next/404.html ] || { echo "HATA: .open-next/404.html yok (asset soft-404 regresyonu)"; exit 1; }

# ---------------------------------------------------------------- deploy
step "5/6 Cloudflare Pages deploy"
export CLOUDFLARE_ACCOUNT_ID="$ACCOUNT"
# CI=true wrangler'i non-interactive moda zorluyor ve OAuth kimligi yerine
# CLOUDFLARE_API_TOKEN istiyor ("In a non-interactive environment, it's
# necessary to set a CLOUDFLARE_API_TOKEN...") — 2026-10-19'da deploy'u kirdi.
# WSL'deki gecerli kimlik OAuth (~/.config/.wrangler/config/default.toml, hesap
# tarikelertarnak@gmail.com); Windows'taki CLOUDFLARE_API_TOKEN ise 401.
# Bu yuzden CI'yi ve ortamdaki token'i temizliyoruz.
unset CI
unset CLOUDFLARE_API_TOKEN
# 2026-12-19: .env.local icindeki CLOUDFLARE_API_TOKEN 403 veriyor (yetkisiz).
# Wrangler OAuth (default.toml) ile devam etmek icin bos env-file zorunlu.
: > /tmp/empty.env
node node_modules/wrangler/bin/wrangler.js pages deploy .open-next \
  --env-file /tmp/empty.env \
  --project-name tarikelertarnak --branch master --commit-dirty=true 2>&1 \
  | grep -E 'Uploaded|Success|Deployment complete|ERROR'

step "6/6 CDN PRIME (1102 korunmasi icin ZORUNLU)"
echo "  Deploy CDN cache'ini sifirladi. Workers Free planda ilk render ~%60"
echo "  1102 donuyor (10 ms CPU limiti). Her rotayi 200 alana kadar tekrar"
echo "  deniyoruz. Next 'stale-while-revalidate=2592000' (30 gun) verdigi icin"
echo "  BIR basarili render 30 gunluk cache demek."
sleep 8

fail=0
for p in "${PUBLIC_ROUTES[@]}"; do
  tries=0; code=""
  # 10 deneme x 12 sn = rota basina en fazla 120 sn. Onceki surum 25 x 20 sn
  # idi ve asilan rotalarda 500 sn yiyip script'i timeout'a ugratiyordu.
  while [ $tries -lt 10 ]; do
    tries=$((tries+1))
    code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 12 "$HOST$p" 2>/dev/null) || code=""
    # SADECE 200'de dur. 503 de gecici 1102'den bir sonraki denemeyi kurtarir;
    # `!= 000` kosulu 503'te donguyu kesiyordu (2026-10-03 hata).
    [ "$code" = "200" ] && break
    sleep 1
  done
  if [ "$code" = "200" ]; then
    printf '  \033[32mOK\033[0m   %-11s %s denemede\n' "$p" "$tries"
  else
    printf '  \033[31mFAIL\033[0m %-11s kod=%s (%s deneme) — Free plan 10ms CPU asiminda\n' "$p" "${code:-000}" "$tries"
    fail=1
  fi
done

echo
if [ $fail -eq 0 ]; then
  echo "DEPLOY + PRIME TAMAM. Tum public rotalar 200."
else
  echo "PRIME BASARISIZ — bu rotalar kullaniciya 1102 donuyor. elle incele."
fi
exit $fail
