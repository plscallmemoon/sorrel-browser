'use strict';
// Builds the whole colour palette from one accent colour.
// tint = true colours the background slightly with the accent hue, false keeps it neutral grey.
(function (root) {
  function hexToHsl(hex) {
    let m = String(hex || '').trim().replace('#', '');
    if (m.length === 3) m = m.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(m)) m = '8fb996';
    const r = parseInt(m.slice(0, 2), 16) / 255, g = parseInt(m.slice(2, 4), 16) / 255, b = parseInt(m.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0; const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > .5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  const c = (h, s, l, a) => a == null ? `hsl(${h}, ${s}%, ${l}%)` : `hsla(${h}, ${s}%, ${l}%, ${a})`;

  function palette(accent, theme, tint) {
    const [h, s0, l0] = hexToHsl(accent);
    const k = (v) => tint === false ? 0 : v;
    const s = Math.min(s0, 85);
    if (theme === 'light') {
      const al = Math.min(l0, 56), a2 = Math.max(al - 10, 20);
      const ink = al > 70 ? c(h, 40, 18) : '#ffffff';
      return {
        bg: c(h, k(28), 93), chrome: c(h, k(28), 95), surface: c(h, k(40), 99), elev: c(h, k(30), 96.5), elev2: c(h, k(24), 90),
        line: c(h, k(40), 25, .08), line2: c(h, k(40), 25, .14),
        text: c(h, k(30), 16), muted: c(h, k(12), 44), faint: c(h, k(12), 70),
        accent: c(h, s, al), accent2: c(h, s, a2), ink,
        asoft: c(h, s, al, .10), amid: c(h, s, al, .22), glow: `0 0 0 1px ${c(h, s, al, .6)}`,
        page: c(h, k(40), 99), card: c(h, k(30), 96.5), card2: c(h, k(24), 90)
      };
    }
    const al = Math.max(l0, 66), a2 = Math.max(al - 9, 30);
    return {
      bg: c(h, k(14), 6), chrome: c(h, k(14), 7.5), surface: c(h, k(13), 10.5), elev: c(h, k(12), 13.5), elev2: c(h, k(11), 17.5),
      line: c(h, k(50), 85, .07), line2: c(h, k(50), 85, .12),
      text: c(h, k(25), 95), muted: c(h, k(10), 62), faint: c(h, k(8), 40),
      accent: c(h, s, al), accent2: c(h, s, a2), ink: c(h, 45, 14),
      asoft: c(h, s, al, .10), amid: c(h, s, al, .24), glow: `0 0 0 1px ${c(h, s, al, .55)}`,
      page: c(h, k(13), 10.5), card: c(h, k(12), 13.5), card2: c(h, k(11), 17.5)
    };
  }
  function applyPalette(el, accent, theme, tint) {
    const p = palette(accent, theme, tint);
    for (const [key, v] of Object.entries(p)) el.style.setProperty('--' + key, v);
    return p;
  }
  root.Palette = { palette, applyPalette, hexToHsl };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Palette;
