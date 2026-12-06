// Simplified flags drawn as SVG (30x20), so they render the same on iPhone and PC.
(function () {
  const H = (...c) => ({ t: 'h', c }), V = (...c) => ({ t: 'v', c });
  const N = (bg, cross, inner) => ({ t: 'n', bg, cross, inner });
  const SPEC = {
    FRA: V('#0055a4', '#fff', '#ef4135'), ITA: V('#009246', '#fff', '#ce2b37'), IRL: V('#169b62', '#fff', '#ff883e'),
    BEL: V('#1a1a1a', '#fdda24', '#ef3340'), ROU: V('#002b7f', '#fcd116', '#ce1126'), MDA: V('#0046ae', '#ffd200', '#cc092f'),
    MLT: V('#fff', '#cf142b'),
    DEU: H('#1a1a1a', '#dd0000', '#ffce00'), AUT: H('#ed2939', '#fff', '#ed2939'), NLD: H('#ae1c28', '#fff', '#21468b'),
    LUX: H('#ed2939', '#fff', '#00a1de'), HUN: H('#ce2939', '#fff', '#477050'), BGR: H('#fff', '#00966e', '#d62612'),
    EST: H('#0072ce', '#1a1a1a', '#fff'), LTU: H('#fdb913', '#006a44', '#c1272d'), LVA: H('#9e3039', '#9e3039', '#fff', '#9e3039', '#9e3039'),
    RUS: H('#fff', '#0039a6', '#d52b1e'), UKR: H('#0057b7', '#ffd700'), POL: H('#fff', '#dc143c'),
    SVN: H('#fff', '#005da4', '#ed1c24'), SVK: H('#fff', '#0b4ea2', '#ee1c25'), SRB: H('#c6363c', '#0c4076', '#fff'),
    HRV: H('#ff0000', '#fff', '#171796'), ARM: H('#d90012', '#0033a0', '#f2a800'), AZE: H('#0092bc', '#e4002b', '#00af66'),
    BLR: H('#c8313e', '#c8313e', '#4aa657'), ESP: H('#aa151b', '#f1bf00', '#f1bf00', '#aa151b'),
    DNK: N('#c8102e', '#fff'), SWE: N('#006aa7', '#fecc00'), NOR: N('#ba0c2f', '#fff', '#00205b'),
    FIN: N('#fff', '#002f6c'), ISL: N('#02529c', '#fff', '#dc1e35'),
  };
  function stripes(s) {
    const n = s.c.length; let o = '';
    s.c.forEach((col, i) => {
      o += s.t === 'h' ? `<rect x="0" y="${(20 / n) * i}" width="30" height="${20 / n + .1}" fill="${col}"/>`
        : `<rect x="${(30 / n) * i}" y="0" width="${30 / n + .1}" height="20" fill="${col}"/>`;
    });
    return o;
  }
  function nordic(s) {
    let o = `<rect width="30" height="20" fill="${s.bg}"/><rect x="8" y="0" width="5" height="20" fill="${s.cross}"/><rect x="0" y="7.5" width="30" height="5" fill="${s.cross}"/>`;
    if (s.inner) o += `<rect x="9.5" y="0" width="2" height="20" fill="${s.inner}"/><rect x="0" y="9" width="30" height="2" fill="${s.inner}"/>`;
    return o;
  }
  const star = (cx, cy, r, fill) => {
    let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2); }
    return `<path d="${p}Z" fill="${fill}"/>`;
  };
  const CUSTOM = {
    GBR: () => `<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.5"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.5"/>`,
    CHE: () => `<rect width="30" height="20" fill="#da291c"/><rect x="13" y="4" width="4" height="12" fill="#fff"/><rect x="9" y="8" width="12" height="4" fill="#fff"/>`,
    CZE: () => `<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#d7141a"/><path d="M0 0L14 10L0 20Z" fill="#11457e"/>`,
    GRC: () => { let o = ''; for (let i = 0; i < 9; i++) o += `<rect y="${i * 20 / 9}" width="30" height="${20 / 9 + .05}" fill="${i % 2 ? '#fff' : '#0d5eaf'}"/>`; return o + `<rect width="11.1" height="11.1" fill="#0d5eaf"/><rect x="4.45" width="2.2" height="11.1" fill="#fff"/><rect y="4.45" width="11.1" height="2.2" fill="#fff"/>`; },
    TUR: () => `<rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/>` + star(18, 10, 2.6, '#fff'),
    ALB: () => `<rect width="30" height="20" fill="#e41e20"/><path d="M15 4L19 8L17 9L20 12L15 16L10 12L13 9L11 8Z" fill="#1a1a1a"/>`,
    MKD: () => { let o = `<rect width="30" height="20" fill="#d20000"/>`; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o += `<path d="M15 10L${(15 + Math.cos(a - .18) * 20).toFixed(1)} ${(10 + Math.sin(a - .18) * 20).toFixed(1)}L${(15 + Math.cos(a + .18) * 20).toFixed(1)} ${(10 + Math.sin(a + .18) * 20).toFixed(1)}Z" fill="#ffe600"/>`; } return o + `<circle cx="15" cy="10" r="3.4" fill="#ffe600" stroke="#d20000" stroke-width=".8"/>`; },
    KOS: () => `<rect width="30" height="20" fill="#244aa5"/><path d="M11 8L15 6.5L19 8L20 12L16 14.5L12 13.5Z" fill="#d0a650"/>` + [9, 12.5, 16, 19.5, 23].map((x, i) => star(x - 1, 4.2 - (i === 2 ? .6 : 0), 1, '#fff')).join(''),
    BIH: () => `<rect width="30" height="20" fill="#002395"/><path d="M8 0H23V20Z" fill="#fecb00"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => star(6.5 + i * 2.1, 1.5 + i * 2.85, 1, '#fff')).join(''),
    MNE: () => `<rect width="30" height="20" fill="#c40308"/><rect x="1" y="1" width="28" height="18" fill="none" stroke="#d4af37" stroke-width="1.4"/><circle cx="15" cy="10" r="3.6" fill="#d4af37"/>`,
    CYP: () => `<rect width="30" height="20" fill="#fff"/><path d="M8 8.5L13 6.5L20 6L23 7.5L19 10L13 11Z" fill="#d57800"/><path d="M11 14Q15 16 19 14" stroke="#4e5b31" stroke-width="1" fill="none"/>`,
    GEO: () => `<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#ff0000"/><rect y="8" width="30" height="4" fill="#ff0000"/>` + [[6.5, 4], [23.5, 4], [6.5, 16], [23.5, 16]].map(([x, y]) => `<rect x="${x - .6}" y="${y - 2}" width="1.2" height="4" fill="#ff0000"/><rect x="${x - 2}" y="${y - .6}" width="4" height="1.2" fill="#ff0000"/>`).join(''),
  };
  window.flagSVG = function (id, cls) {
    let inner = CUSTOM[id] ? CUSTOM[id]() : SPEC[id] ? (SPEC[id].t === 'n' ? nordic(SPEC[id]) : stripes(SPEC[id])) : '<rect width="30" height="20" fill="#888"/>';
    return `<svg class="flag ${cls || ''}" viewBox="0 0 30 20" preserveAspectRatio="none"><g>${inner}</g><rect width="30" height="20" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>`;
  };
})();
