/**
 * ThemeInitScript — parse-time inline script (FOUC koruması).
 *
 * 2026-12-17 (Boss): React 19, component ağacında (body) render edilen çıplak
 * `<script>` için "Encountered a script tag while rendering React component"
 * veriyor; `next/script beforeInteractive` ise App Router force-static sayfada
 * "Element type is invalid: got object" (500) üretiyor. Çözüm: script SADECE
 * SSR HTML `<head>` içine yazılır (server component, React head'i hydrate etmez)
 * → ne script-tag uyarısı ne 500, FOUC koruması ve CSP nonce korunur.
 */
const SCRIPT = `
(function(){
  try {
    var root = document.documentElement;
    var t = localStorage.getItem('site-theme');
    var auto = t === 'auto' || t === 'system' || !t;
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = auto
      ? (defaultTheme === 'system' || defaultTheme === 'auto' ? systemDark : defaultTheme === 'dark')
      : t === 'dark';
    root.classList.toggle('dark', dark);
    root.classList.toggle('light', !dark);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.style.colorScheme = dark ? 'dark' : 'light';

    if (localStorage.getItem('site-reduce-motion') === 'true') {
      root.setAttribute('data-reduce-motion', 'true');
    }

    try {
      var ua = (navigator.userAgent || '').toLowerCase();
      var device = 'desktop';
      var tvUa = /(?:tizen|web0s|smart-tv|smarttv|hbbtv|netcast|aft|mitv-browser)/;
      if (tvUa.test(ua)) device = 'tv';
      else if (window.innerWidth >= 2000) device = 'tv';
      else if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        device = window.innerWidth < 768 ? 'phone' : 'tablet';
      }
      root.setAttribute('data-device', device);
    } catch (e) { /* cihaz algılanamazsa desktop kalır */ }
  } catch(e) {
    var r = document.documentElement;
    r.classList.add('dark'); r.classList.remove('light');
    r.setAttribute('data-theme', 'dark');
    r.style.colorScheme = 'dark';
  }
})();
`

export function themeInitScriptSrc(defaultTheme: string): string {
  return `var defaultTheme=${JSON.stringify(defaultTheme).replace(/</g, '\\u003c')};\n${SCRIPT}`
}
