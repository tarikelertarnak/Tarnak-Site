/**
 * GitHub profil kartı — build-time snapshot'tan (public/github-data.json).
 *
 * github.com doğrudan iframe'e izin VERMEZ (X-Frame-Options: deny +
 * frame-ancestors 'none') — `<iframe src="https://github.com/...">` boş kalır.
 * Bu bileşen aynı işi çalışır şekilde yapar: sitenin kendi GitHub anlık
 * verisinden (public/github-data.json) tek dosyalık, kendi kendine yeten bir
 * kart üretir ve GERÇEK bir <iframe srcDoc> içinde gösterir.
 *
 * Veri: `scripts/fetch-github-data.cjs` (prebuild) her build'te GitHub REST
 * API'sinden çeker (her zaman güncel). Token yoksa commit'teki snapshot kullanılır.
 *
 * SİLMEK İÇİN: page.tsx içindeki <GithubProfileIframe /> satırını sil + bu
 * dosyayı sil. Başka hiçbir yere dokunma (Supabase/content.json dahil).
 */
import githubRaw from '../../public/github-data.json'

const profile = (githubRaw as { profile?: Record<string, unknown> }).profile ?? {}
const repos = ((githubRaw as { repos?: Array<{ stars?: number }> }).repos ?? [])
const login = typeof profile.login === 'string' ? profile.login : 'tarikelertarnak'
const name = typeof profile.name === 'string' ? profile.name : 'Tarık Eler'
// Gerçek GitHub bio'sunda "Türkiye" geçiyor — site İngilizce olduğu için
// yalnızca gösterimde "Turkey" yapılır (kaynak veri değişmez).
const bio = (typeof profile.bio === 'string' ? profile.bio : '')
  .replace(/Türkiye/g, 'Turkey')
const avatar = typeof profile.avatarUrl === 'string' ? profile.avatarUrl : ''
const publicRepos = typeof profile.publicRepos === 'number' ? profile.publicRepos : repos.length
const stars = repos.reduce(
  (sum, r) => sum + (typeof r.stars === 'number' ? r.stars : 0),
  0,
)
const followers = typeof profile.followers === 'number' ? profile.followers : 0

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         background: #ffffff; color: #1f2328; }
  @media (prefers-color-scheme: dark) {
    body { background: #0d1117; color: #e6edf3; }
    .card { border-color: #30363d !important; background: #161b22 !important; }
    .stat { border-color: #30363d !important; }
    .sub { color: #8b949e !important; }
    a { color: #58a6ff !important; }
  }
  .wrap { padding: 14px 16px; }
  .card { display: flex; gap: 14px; align-items: flex-start; border: 1px solid #d0d7de;
          background: #fff; border-radius: 12px; padding: 14px; }
  img { width: 56px; height: 56px; border-radius: 50%; flex: 0 0 auto; background: #eee; }
  .meta { min-width: 0; flex: 1; }
  .name { font-size: 15px; font-weight: 650; line-height: 1.2; }
  .sub { font-size: 12px; color: #59636e; margin-top: 1px; }
  .bio { font-size: 12px; line-height: 1.4; margin-top: 7px; opacity: .9; }
  .stats { display: flex; gap: 16px; margin-top: 9px; font-size: 12px; }
  .stat { border-left: 1px solid #d0d7de; padding-left: 12px; }
  .stat b { font-size: 14px; }
  a { color: #0969da; font-size: 12px; font-weight: 600; text-decoration: none; }
  a:hover { text-decoration: underline; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    ${avatar ? `<img src="${esc(avatar)}" alt="${esc(login)} avatar" width="56" height="56">` : ''}
    <div class="meta">
      <div class="name">${esc(name)}</div>
      <div class="sub">@${esc(login)}</div>
      ${bio ? `<div class="bio">${esc(bio)}</div>` : ''}
      <div class="stats">
        <div class="stat"><b>${publicRepos}</b> repositories</div>
        <div class="stat"><b>${stars}</b> stars</div>
        <div class="stat"><b>${followers}</b> followers</div>
      </div>
      <div style="margin-top:9px"><a href="https://github.com/${esc(login)}" target="_blank" rel="noopener noreferrer">View GitHub profile &#8599;</a></div>
    </div>
  </div>
</div>
</body>
</html>`

export function GithubProfileIframe() {
  return (
    <iframe
      title="GitHub profile — tarikelertarnak"
      srcDoc={doc}
      loading="lazy"
      className="block h-[190px] w-full rounded-xl border-0"
    />
  )
}
