(() => {
'use strict';
const MD = window.MAP_DATA, W = MD.w, H = MD.h;
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const COST = 3;                       // or par soldat
const SAVE_KEY = 'europa-tactica-save-v1';
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

const COLORS = {
  GBR: '#c8414f', IRL: '#3fae5a', ISL: '#7fb3d9', PRT: '#2e8f6e', ESP: '#e6a03c', FRA: '#3d6fd1', BEL: '#a3c14a', NLD: '#f2762e',
  LUX: '#5fc4c9', DEU: '#6d7385', CHE: '#e05252', AUT: '#c46b9e', ITA: '#4fb06d', MLT: '#d9d9d9', DNK: '#b23a48', NOR: '#7e4fb0',
  SWE: '#f2c641', FIN: '#c9d6e3', EST: '#4c86c6', LVA: '#6d5aa8', LTU: '#d9b83a', POL: '#ef5b6b', CZE: '#3a5aa8', SVK: '#5ab0d6',
  HUN: '#3f9a4f', SVN: '#9a7bd6', HRV: '#e05d5d', BIH: '#f0c43c', SRB: '#4d6bc2', MNE: '#c98e3a', KOS: '#e8d97a', ALB: '#c2343f',
  MKD: '#f29e38', GRC: '#5aa6e0', BGR: '#5fa85f', ROU: '#e8c23a', MDA: '#a65bbf', UKR: '#58a6c7', BLR: '#7aa64a', RUS: '#b5545c',
  GEO: '#e9d8c4', ARM: '#e07b39', AZE: '#3fa3a3', TUR: '#d64545', CYP: '#e6a85c',
};
const MIL = { RUS: 1.8, TUR: 1.45, UKR: 1.5, GRC: 1.25, POL: 1.2, FRA: 1.15, GBR: 1.1, SRB: 1.15, ARM: 1.2, AZE: 1.2, FIN: 1.15, ISR: 1 };

// ---------- static country info ----------
const C = {}, IDS = [];
for (const c of MD.countries) {
  const popM = c.pop / 1e6, gdpB = c.gdp / 1000;
  const pc = c.gdp * 1e6 / c.pop;
  C[c.id] = Object.assign({}, c, {
    income: Math.round(2 + Math.sqrt(gdpB) * 0.9),
    troops0: Math.round((4 + Math.sqrt(popM) * 2.2 + Math.sqrt(gdpB) * 0.5) * (MIL[c.id] || 1)),
    q: +(0.9 + 0.3 * clamp(Math.log10(pc / 4000) / 1.15, 0, 1)).toFixed(2),
    color: COLORS[c.id] || '#888',
  });
  IDS.push(c.id);
}
const flag = (id, cls) => window.flagSVG(id, cls || 'sm');
const nameOf = id => C[id].name;
const fmtPop = p => p >= 1e6 ? (p / 1e6).toFixed(p >= 1e7 ? 0 : 1).replace('.', ',') + ' M' : Math.round(p / 1e3) + ' k';

// ---------- state ----------
let S = null;
const UI = { mode: 'title', sel: null, target: null, src: null, action: null, amount: 0, preview: null, busy: false };

const owned = n => IDS.filter(t => S.terr[t].owner === n);
const incomeOf = n => owned(n).reduce((s, t) => s + C[t].income, 0);
const troopsOf = n => owned(n).reduce((s, t) => s + S.terr[t].troops, 0);
const defBonus = t => S.terr[t].owner === t ? 1.25 : 1.1;
const avail = t => Math.max(0, Math.min(S.terr[t].ready, S.terr[t].troops - 1));
const dateOf = turn => MONTHS[(turn - 1) % 12] + ' ' + (2027 + Math.floor((turn - 1) / 12));

function newGame(player) {
  S = { player, turn: 0, terr: {}, gold: {}, alive: {}, aggr: {} };
  for (const id of IDS) {
    S.terr[id] = { owner: id, troops: C[id].troops0, ready: 0 };
    S.gold[id] = 0; S.alive[id] = true; S.aggr[id] = +rnd(0.12, 0.42).toFixed(2);
  }
  startTurn();
  save();
}
function startTurn() {
  S.turn++;
  for (const n of IDS) if (S.alive[n]) S.gold[n] += incomeOf(n);
  for (const t of IDS) S.terr[t].ready = S.terr[t].troops;
}
function save() { try { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.terr && s.player) return s; } catch (e) { } return null; }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

// ---------- combat ----------
function simulate(n, qa, d, qd) {
  if (d <= 0) return { win: true, a: n, d: 0 };
  let a = n, b = d;
  for (let r = 0; r < 80; r++) {
    const la = b * qd * 0.1 * rnd(0.5, 1.5), lb = a * qa * 0.1 * rnd(0.5, 1.5);
    a -= la; b -= lb;
    if (b <= 0.5 && a >= 0.5) return { win: true, a: Math.max(1, Math.round(a)), d: 0 };
    if (a < n * 0.3 || a <= 0.5) return { win: false, a: Math.max(0, Math.round(a)), d: Math.max(1, Math.round(b)) };
  }
  return { win: false, a: Math.max(0, Math.round(a)), d: Math.max(1, Math.round(b)) };
}
function winChance(src, to, n) {
  const att = S.terr[src].owner, T = S.terr[to];
  const qa = C[att].q, qd = C[T.owner].q * defBonus(to);
  let w = 0; const N = 240;
  for (let i = 0; i < N; i++) if (simulate(n, qa, T.troops, qd).win) w++;
  return w / N;
}
function attack(from, to, n) {
  const A = S.terr[from], T = S.terr[to], att = A.owner, def = T.owner;
  A.troops -= n; A.ready = Math.max(0, A.ready - n);
  const r = simulate(n, C[att].q, T.troops, C[def].q * defBonus(to));
  const ev = { att, def, from, to, n, d0: T.troops, win: r.win, aLoss: n - r.a, dLoss: T.troops - r.d };
  if (r.win) {
    T.owner = att; T.troops = r.a; T.ready = 0;
    if (!IDS.some(t => S.terr[t].owner === def)) { S.alive[def] = false; ev.elim = def; }
  } else {
    T.troops = r.d; T.ready = Math.min(T.ready, T.troops);
    A.troops += r.a;
  }
  return ev;
}
function move(from, to, n) {
  S.terr[from].troops -= n; S.terr[from].ready = Math.max(0, S.terr[from].ready - n);
  S.terr[to].troops += n;
}
function recruit(t, n) {
  const o = S.terr[t].owner;
  n = Math.min(n, Math.floor(S.gold[o] / COST));
  if (n <= 0) return 0;
  S.gold[o] -= n * COST; S.terr[t].troops += n; S.terr[t].ready += n;
  return n;
}

// ---------- AI ----------
async function aiPlay(n, news) {
  let mine = owned(n);
  if (!mine.length) return;
  const q = C[n].q, ramp = clamp((S.turn - 2) * 0.12, 0, 1);
  const enemyNb = t => C[t].nb.filter(x => S.terr[x].owner !== n);
  const threat = t => enemyNb(t).reduce((m, x) => Math.max(m, S.terr[x].troops * C[S.terr[x].owner].q), 0);
  const need = e => S.terr[e].troops * C[S.terr[e].owner].q * defBonus(e) / q;

  // 1. pick the juiciest target
  let plan = null;
  for (const t of mine) for (const e of enemyNb(t)) {
    const v = (C[e].income + 3) / (need(e) + 4) * 1 * rnd(0.8, 1.2);
    if (!plan || v > plan.v) plan = { t, e, v };
  }
  // 2. recruit: plug the worst hole, then mass on the attack front
  let buy = Math.floor(S.gold[n] / COST);
  if (buy > 0) {
    const borders = mine.filter(t => enemyNb(t).length);
    let worst = null, wd = 0;
    for (const t of borders) { const d = threat(t) * 0.9 - S.terr[t].troops * q * defBonus(t); if (d > wd) { wd = d; worst = t; } }
    if (worst) buy -= recruit(worst, Math.min(buy, Math.ceil(wd / q) + 1));
    if (buy > 0) recruit(plan ? plan.t : (borders[0] || mine[0]), buy);
  }
  // 3. move idle interior troops to the front
  for (const t of mine) {
    if (enemyNb(t).length || avail(t) < 2) continue;
    const own = C[t].nb.filter(x => S.terr[x].owner === n);
    if (!own.length) continue;
    const dest = own.sort((a, b) => threat(b) - threat(a))[0];
    move(t, dest, avail(t));
  }
  // 4. attack
  let attacks = 0;
  for (const t of shuffle(owned(n))) {
    if (attacks >= 2) break;
    const targets = enemyNb(t).sort((a, b) => need(a) - need(b));
    for (const e of targets) {
      if (attacks >= 2) break;
      const others = enemyNb(t).filter(x => x !== e);
      const garrison = Math.max(1, Math.round(others.reduce((m, x) => Math.max(m, S.terr[x].troops), 0) * 0.35));
      const can = Math.min(avail(t), S.terr[t].troops - garrison);
      const nd = need(e);
      if (can < 2 || can < nd * 1.5 + 1) continue;
      if (Math.random() > S.aggr[n] * ramp * (e === plan?.e ? 1.6 : 1)) continue;
      const send = Math.min(can, Math.ceil(nd * 2.4) + 3);
      const ev = attack(t, e, send);
      attacks++;
      const vsPlayer = ev.def === S.player;
      if (vsPlayer || ev.win) news.push(ev);
      if (vsPlayer) await animateBattle(ev, 'ai', true);
      else if (ev.win && onScreen(e) && news.animated++ < 10) await animateBattle(ev, 'ai', false);
      if (!S.alive[S.player]) return;
      break;
    }
  }
}

// ---------- map / camera ----------
const wrap = $('#mapwrap'), world = $('#world'), overlay = $('#overlay'), fx = $('#fx');
const cam = { x: 0, y: 0, k: 0.3 };
let vw = innerWidth, vh = innerHeight, kmin = 0.1, kmax = 5;
const paths = {}, labels = {};

function buildMap() {
  $('#bgland').setAttribute('d', MD.background);
  $('#coast').setAttribute('d', MD.background + MD.countries.map(c => c.d).join(''));
  const lands = $('#lands');
  for (const c of MD.countries) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', c.d); p.setAttribute('class', 'land'); p.dataset.id = c.id;
    p.style.fill = C[c.id].color;
    lands.appendChild(p); paths[c.id] = p;
    const el = document.createElement('div');
    el.className = 'tl';
    el.innerHTML = `<div class="in"><div class="nm">${c.name}</div><div class="bd"><span></span></div></div>`;
    overlay.appendChild(el);
    labels[c.id] = { el, bd: el.querySelector('.bd'), num: el.querySelector('.bd span') };
  }
  const sl = $('#sealinks');
  for (const [, , x1, y1, x2, y2] of MD.seaLinks) {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    sl.appendChild(l);
  }
}

function resize() {
  vw = innerWidth; vh = innerHeight;
  kmin = Math.min(vw / W, vh / H) * 0.9; kmax = 5;
  clampCam(); schedule();
}
function clampCam() {
  cam.k = clamp(cam.k, kmin, kmax);
  const mw = W * cam.k, mh = H * cam.k, m = 60;
  cam.x = mw + 2 * m < vw ? (vw - mw) / 2 : clamp(cam.x, vw - mw - m, m);
  cam.y = mh + 2 * m < vh ? (vh - mh) / 2 : clamp(cam.y, vh - mh - m - 120, m + 60);
}
let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; applyCam(); }); }
function applyCam() {
  world.setAttribute('transform', `translate(${cam.x.toFixed(2)},${cam.y.toFixed(2)}) scale(${cam.k.toFixed(5)})`);
  updateOverlay(); drawArrows();
}
const toScreen = (x, y) => [x * cam.k + cam.x, y * cam.k + cam.y];
function onScreen(id) { const [x, y] = toScreen(C[id].lx, C[id].ly); return x > 0 && x < vw && y > 60 && y < vh - 120; }
function important(id) {
  if (id === UI.sel || id === UI.target || id === UI.preview) return true;
  if (UI.sel && C[UI.sel].nb.includes(id)) return true;
  return S && S.terr[id].owner === S.player && UI.mode !== 'choose';
}
function updateOverlay() {
  const k = cam.k;
  for (const id of IDS) {
    const c = C[id], L = labels[id];
    const x = c.lx * k + cam.x, y = c.ly * k + cam.y;
    if (x < -80 || x > vw + 80 || y < -40 || y > vh + 40) { if (L.vis !== false) { L.el.style.display = 'none'; L.vis = false; } continue; }
    if (L.vis === false) { L.el.style.display = ''; L.vis = true; }
    const big = c.lr * k;
    L.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    const imp = important(id);
    const showName = big > 20 || (big > 11 && imp);
    const showBadge = UI.mode !== 'title' && (big > 6.5 || imp);
    if (L.sn !== showName) { L.el.classList.toggle('noname', !showName); L.sn = showName; }
    if (L.sb !== showBadge) { L.el.classList.toggle('nobadge', !showBadge); L.sb = showBadge; }
    const fs = clamp(big * 0.2, 10, 17).toFixed(0);
    if (L.fs !== fs) { L.el.style.setProperty('--fs', fs + 'px'); L.fs = fs; }
  }
}
function zoomAt(px, py, f) {
  const nk = clamp(cam.k * f, kmin, kmax); f = nk / cam.k;
  cam.x = px - (px - cam.x) * f; cam.y = py - (py - cam.y) * f; cam.k = nk;
}
let flyAnim = 0;
function flyTo(wx, wy, k, dur = 700) {
  k = clamp(k, kmin, kmax);
  const panelH = $('#panel').hidden ? 0 : Math.min(vh * 0.3, 240);
  const tx = vw / 2 - wx * k, ty = (vh - panelH) / 2 + 20 - wy * k;
  const s = { ...cam }, t0 = performance.now(), id = ++flyAnim;
  return new Promise(res => {
    const step = now => {
      if (id !== flyAnim) return res();
      const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      cam.k = s.k + (k - s.k) * e; cam.x = s.x + (tx - s.x) * e; cam.y = s.y + (ty - s.y) * e;
      clampCam(); applyCam();
      p < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
}
function focusNation(id, dur) {
  const c = C[id];
  return flyTo(c.lx, c.ly, Math.min(vw, vh * 0.75) / (Math.sqrt(c.area) * 3.2 + 260), dur);
}
function fitAll(dur = 600) {
  const fit = kmin / 0.9, k = Math.max(fit * 0.98, Math.min(vh * 0.72 / H, vw * 1.9 / W));
  return flyTo(W * 0.46, H * 0.56, k, dur);
}

// pointer gestures: one finger pan, two fingers pinch, mouse wheel zoom, tap = select
const ptrs = new Map();
let last = null, tap = null;
function gstate() {
  const a = [...ptrs.values()], n = a.length;
  const cx = a.reduce((s, p) => s + p.x, 0) / n, cy = a.reduce((s, p) => s + p.y, 0) / n;
  const sp = n > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0;
  return { cx, cy, sp };
}
wrap.addEventListener('pointerdown', e => {
  if (UI.mode === 'title') return;
  wrap.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  flyAnim++;
  tap = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  last = gstate();
});
wrap.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const g = gstate();
  if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 9) { tap = null; wrap.classList.add('dragging'); }
  if (!tap) {
    cam.x += g.cx - last.cx; cam.y += g.cy - last.cy;
    if (ptrs.size > 1 && last.sp > 0 && g.sp > 0) zoomAt(g.cx, g.cy, g.sp / last.sp);
    clampCam(); schedule();
  }
  last = g;
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  wrap.classList.remove('dragging');
  if (tap && !ptrs.size && e.type === 'pointerup' && performance.now() - tap.t < 700) onTap(e.clientX, e.clientY);
  tap = null;
  if (ptrs.size) last = gstate();
}
wrap.addEventListener('pointerup', endPtr);
wrap.addEventListener('pointercancel', endPtr);
wrap.addEventListener('wheel', e => {
  e.preventDefault(); flyAnim++;
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
  clampCam(); schedule();
}, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('resize', resize);

function hitTest(x, y) {
  const el = document.elementFromPoint(x, y);
  const p = el && el.closest && el.closest('path.land');
  if (p) return p.dataset.id;
  let best = null, bd = 30;
  for (const id of IDS) { const [sx, sy] = toScreen(C[id].lx, C[id].ly); const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = id; } }
  return best;
}

// ---------- rendering ----------
function refreshMap(flashIds) {
  const mine = $('#mine'); mine.innerHTML = '';
  for (const id of IDS) {
    const owner = S ? S.terr[id].owner : id;
    paths[id].style.fill = C[owner].color;
    const L = labels[id];
    L.num.textContent = S ? S.terr[id].troops : C[id].troops0;
    L.bd.style.background = C[owner].color;
    const isMine = !!S && owner === S.player && UI.mode !== 'choose';
    L.el.classList.toggle('mine', isMine);
    if (isMine) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', C[id].d); mine.appendChild(p); }
  }
  if (flashIds) for (const id of flashIds) {
    paths[id].classList.remove('flash'); void paths[id].getBBox(); paths[id].classList.add('flash');
    labels[id].el.classList.remove('bump'); void labels[id].el.offsetWidth; labels[id].el.classList.add('bump');
  }
}
function hlPath(id, cls) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', C[id].d); p.setAttribute('class', cls); $('#hl').appendChild(p); }
function renderHL() {
  $('#hl').innerHTML = '';
  if (UI.mode === 'choose' && UI.preview) {
    for (const n of C[UI.preview].nb) hlPath(n, 'nbr');
    hlPath(UI.preview, 'preview');
  }
  if (UI.mode === 'play') {
    if (UI.sel) {
      for (const n of C[UI.sel].nb) {
        if (n === UI.target) continue;
        hlPath(n, S.terr[n].owner === S.player ? 'mov' : 'att');
      }
      hlPath(UI.sel, 'sel');
    }
    if (UI.target) hlPath(UI.target, 'tgt');
  }
  for (const id of IDS) labels[id].el.classList.toggle('hot', id === UI.sel || id === UI.target);
  updateOverlay();
}

// arrows live in screen space so they stay crisp at any zoom
const arrows = new Set();
function drawArrows() {
  fx.innerHTML = '';
  for (const a of arrows) {
    let [x1, y1] = toScreen(C[a.from].lx, C[a.from].ly), [x2, y2] = toScreen(C[a.to].lx, C[a.to].ly);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    x1 += dx / L * 14; y1 += dy / L * 14; x2 -= dx / L * 22; y2 -= dy / L * 22;
    const mx = (x1 + x2) / 2 - dy / L * L * 0.18, my = (y1 + y2) / 2 + dx / L * L * 0.18;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`); p.setAttribute('pathLength', '1');
    p.setAttribute('class', 'arrow ' + a.cls);
    if (a.drawn) p.style.animation = 'none', p.style.strokeDashoffset = '0';
    fx.appendChild(p);
    const ang = Math.atan2(y2 - my, x2 - mx), s = 16;
    const h = document.createElementNS(NS, 'path');
    h.setAttribute('d', `M${x2 + Math.cos(ang) * s} ${y2 + Math.sin(ang) * s}L${x2 + Math.cos(ang + 2.3) * s} ${y2 + Math.sin(ang + 2.3) * s}L${x2 + Math.cos(ang - 2.3) * s} ${y2 + Math.sin(ang - 2.3) * s}Z`);
    h.setAttribute('class', 'head ' + a.cls);
    if (!a.drawn) { h.style.opacity = 0; h.style.transition = 'opacity .2s .35s'; requestAnimationFrame(() => h.style.opacity = 1); }
    fx.appendChild(h);
    a.drawn = true;
  }
}
function boom(id) {
  const [x, y] = toScreen(C[id].lx, C[id].ly);
  const b = document.createElement('div'); b.className = 'boom';
  b.style.transform = `translate(${x}px,${y}px)`;
  overlay.appendChild(b); setTimeout(() => b.remove(), 900);
}
async function animateBattle(ev, cls, withToast) {
  const a = { from: ev.from, to: ev.to, cls };
  arrows.add(a); drawArrows();
  await sleep(withToast ? 600 : 420);
  boom(ev.to);
  await sleep(withToast ? 380 : 260);
  arrows.delete(a); drawArrows();
  refreshMap([ev.to]); renderHUD();
  if (withToast) battleToast(ev);
  if (ev.elim) toast(`<div class="t">${flag(ev.elim)} ${nameOf(ev.elim)}</div><div class="s">a été rayé(e) de la carte par ${nameOf(ev.att)}</div>`, 'info', 2600);
}
function battleToast(ev) {
  const me = S.player, losses = `<div class="s">Pertes : ${flag(ev.att)} −${ev.aLoss} · ${flag(ev.def)} −${ev.dLoss}</div>`;
  if (ev.att === me) {
    if (ev.win) toast(`<div class="t">VICTOIRE ! ${flag(ev.to)} ${nameOf(ev.to)} est à toi</div>${losses}`, 'win');
    else toast(`<div class="t">ÉCHEC — ${flag(ev.to)} ${nameOf(ev.to)} résiste</div>${losses}`, 'lose');
  } else if (ev.def === me) {
    if (ev.win) toast(`<div class="t">${flag(ev.att)} ${nameOf(ev.att)} t'a pris ${nameOf(ev.to)} !</div>${losses}`, 'lose', 2800);
    else toast(`<div class="t">Attaque repoussée à ${nameOf(ev.to)} !</div><div class="s">${flag(ev.att)} ${nameOf(ev.att)} a échoué · ${flag(ev.att)} −${ev.aLoss} · toi −${ev.dLoss}</div>`, 'win', 2600);
  }
}
const toastBox = $('#toasts');
function toast(html, kind = 'info', ms = 2300) {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html;
  toastBox.appendChild(t);
  while (toastBox.children.length > 3) toastBox.firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

function renderHUD() {
  const hud = $('#hud');
  if (UI.mode !== 'play' && UI.mode !== 'ai') { hud.hidden = true; return; }
  hud.hidden = false;
  const p = S.player;
  hud.innerHTML = `
    <div class="hud-nation">${flag(p, '')}<b>${nameOf(p)}</b></div>
    <span class="pill gold"><i class="coin"></i>${S.gold[p]} <small>+${incomeOf(p)}</small></span>
    <span class="pill">${dateOf(S.turn)}</span>
    <button class="iconbtn" data-act="menu" aria-label="Menu">☰</button>`;
}

function difficulty(id) {
  const power = c => c.troops0 * c.q + c.income * 1.5;
  const rank = IDS.map(i => C[i]).sort((a, b) => power(b) - power(a)).findIndex(c => c.id === id);
  if (rank < 7) return ['Facile', '★☆☆☆'];
  if (rank < 18) return ['Normal', '★★☆☆'];
  if (rank < 32) return ['Difficile', '★★★☆'];
  return ['Extrême', '★★★★'];
}

function renderPanel() {
  const panel = $('#panel');
  let h = '';
  if (UI.mode === 'choose') {
    if (!UI.preview) { panel.hidden = true; return; }
    const c = C[UI.preview], [dl, ds] = difficulty(c.id);
    h = `<div class="ph">${flag(c.id, 'lg')}<div><h2>${c.name}</h2><div class="owner">Difficulté : <span class="stars">${ds}</span> ${dl}</div></div>
        <button class="iconbtn x" data-act="close">✕</button></div>
      <div class="stats">
        <div class="stat"><div class="v">${c.troops0}</div><div class="l">Armée</div></div>
        <div class="stat"><div class="v">+${c.income}</div><div class="l">Or / mois</div></div>
        <div class="stat"><div class="v">${fmtPop(c.pop)}</div><div class="l">Habitants</div></div>
      </div>
      <div class="sect">Frontières (${c.nb.length})</div>
      <div>${c.nb.map(n => `<span class="chip">${flag(n)} ${nameOf(n)}</span>`).join('')}</div>
      <button class="btn big gold endturn" data-act="pick">Diriger ${c.name}</button>`;
  } else if (UI.mode === 'play' || UI.mode === 'ai') {
    h = playPanel();
  } else { panel.hidden = true; return; }
  panel.hidden = false;
  panel.innerHTML = h;
  const r = panel.querySelector('input[type=range]');
  if (r) { r.addEventListener('input', () => { UI.amount = +r.value; updateSlider(); }); updateSlider(); }
}
function playPanel() {
  const me = S.player, busy = UI.busy || UI.mode === 'ai';
  const endBtn = `<button class="btn big gold endturn" data-act="end" ${busy ? 'disabled' : ''}>${UI.mode === 'ai' ? '<span class="spin"></span>Les nations jouent…' : 'Fin du tour ▶'}</button>`;
  if (UI.mode === 'ai') return `<div class="hint">Les autres nations déplacent leurs armées…</div>${endBtn}`;
  const T = UI.target && S.terr[UI.target];
  if (UI.target && UI.action === 'attack') {
    const src = UI.src, mx = avail(src), sources = sourcesFor(UI.target);
    return `<div class="ph">${flag(T.owner, 'lg')}<div><h2>Attaquer ${nameOf(UI.target)}</h2>
        <div class="owner">${T.owner !== UI.target ? 'occupé par ' + nameOf(T.owner) + ' · ' : ''}depuis ${flag(src)} ${nameOf(src)}</div></div>
        <button class="iconbtn x" data-act="close">✕</button></div>
      <div class="versus">
        <div class="side"><div class="n" id="vAtt">${UI.amount}</div><div class="l">Tes soldats</div></div><div class="vs">VS</div>
        <div class="side"><div class="n">${T.troops}</div><div class="l">Défenseurs ${T.owner === UI.target ? '(+25 %)' : '(+10 %)'}</div></div>
      </div>
      <input type="range" min="1" max="${mx}" value="${UI.amount}">
      <div class="chance"><span>Victoire</span><div class="bar"><i id="cBar"></i></div><span class="pct" id="cPct"></span></div>
      <div class="row">
        ${sources.length > 1 ? `<button class="btn small" data-act="cycle">Autre origine ⟳</button>` : ''}
        <button class="btn red" data-act="attack" ${busy ? 'disabled' : ''}>⚔ Attaquer !</button>
      </div>`;
  }
  if (UI.target && UI.action === 'move') {
    const mx = avail(UI.src);
    return `<div class="ph">${flag(me, 'lg')}<div><h2>Déplacer vers ${nameOf(UI.target)}</h2>
        <div class="owner">depuis ${flag(UI.src)} ${nameOf(UI.src)} · les troupes déplacées se reposent jusqu'au prochain tour</div></div>
        <button class="iconbtn x" data-act="close">✕</button></div>
      <div class="versus">
        <div class="side"><div class="n" id="vAtt">${UI.amount}</div><div class="l">Soldats envoyés</div></div><div class="vs">→</div>
        <div class="side"><div class="n">${T.troops}</div><div class="l">Déjà sur place</div></div>
      </div>
      <input type="range" min="1" max="${mx}" value="${UI.amount}">
      <div class="row"><button class="btn green" data-act="move" ${busy ? 'disabled' : ''}>Déplacer</button></div>`;
  }
  if (UI.target) { // info only
    const o = T.owner;
    return `<div class="ph">${flag(o, 'lg')}<div><h2>${nameOf(UI.target)}</h2><div class="owner">${o !== UI.target ? 'occupé par ' + nameOf(o) : 'nation indépendante'}</div></div>
        <button class="iconbtn x" data-act="close">✕</button></div>
      <div class="stats">
        <div class="stat"><div class="v">${T.troops}</div><div class="l">Soldats</div></div>
        <div class="stat"><div class="v">+${C[UI.target].income}</div><div class="l">Or / mois</div></div>
        <div class="stat"><div class="v">${owned(o).length}</div><div class="l">Territoires</div></div>
      </div>
      <div class="hint">${C[UI.target].nb.some(n => S.terr[n].owner === me)
        ? 'Tes troupes voisines ont déjà agi ce tour (ou il ne reste qu’un soldat). Attends le prochain tour.'
        : 'Pas de frontière avec toi : conquiers un pays voisin pour pouvoir l’attaquer.'}</div>
      ${endBtn}`;
  }
  if (UI.sel) {
    const t = UI.sel, Tt = S.terr[t], g = S.gold[me], maxBuy = Math.floor(g / COST);
    const b = n => `<button class="btn small" data-act="buy" data-n="${n}" ${maxBuy < (n === 'max' ? 1 : n) ? 'disabled' : ''}>+${n === 'max' ? maxBuy : n}<span class="cost">${(n === 'max' ? maxBuy : n) * COST} or</span></button>`;
    return `<div class="ph">${flag(me, 'lg')}<div><h2>${nameOf(t)}</h2><div class="owner">${t !== me ? 'territoire conquis' : 'ta capitale'} · +${C[t].income} or / mois</div></div>
        <button class="iconbtn x" data-act="close">✕</button></div>
      <div class="stats">
        <div class="stat"><div class="v">${Tt.troops}</div><div class="l">Soldats</div></div>
        <div class="stat"><div class="v">${avail(t)}</div><div class="l">Prêts à agir</div></div>
        <div class="stat"><div class="v">${maxBuy}</div><div class="l">Recrutables</div></div>
      </div>
      <div class="sect">Recruter (${COST} or / soldat)</div>
      <div class="row">${b(5)}${b(10)}${b(25)}${b('max')}</div>
      <div class="hint">Touche un voisin <b class="r">rouge</b> pour attaquer, <b class="g">vert</b> pour déplacer des troupes.</div>
      ${endBtn}`;
  }
  const mine = owned(me);
  return `<div class="hint">Touche un de <b class="y">tes territoires</b> (bord doré) pour recruter et donner des ordres, ou directement un <b class="r">pays ennemi voisin</b> pour l'attaquer.</div>
    <div class="row wrap" style="margin-top:6px">
      <span class="chip">🗺️ ${mine.length} territoire${mine.length > 1 ? 's' : ''}</span>
      <span class="chip">⚔ ${troopsOf(me)} soldats</span>
      <span class="chip">🏳️ ${IDS.filter(i => S.alive[i]).length} nations en vie</span>
    </div>${endBtn}`;
}
function updateSlider() {
  const r = $('#panel input[type=range]'); if (!r) return;
  r.style.setProperty('--p', ((r.value - r.min) / Math.max(1, r.max - r.min) * 100) + '%');
  const v = $('#vAtt'); if (v) v.textContent = UI.amount;
  if (UI.action === 'attack') {
    const c = winChance(UI.src, UI.target, UI.amount), pct = Math.round(c * 100);
    const col = c >= .7 ? '#5fe07f' : c >= .4 ? '#f4c552' : '#ff6b60';
    const bar = $('#cBar'), p = $('#cPct');
    bar.style.width = pct + '%'; bar.style.background = col; p.textContent = pct + ' %'; p.style.color = col;
  }
}
// smallest force with ~90% win chance, so the homeland is not left empty by default
function smartAmount(src, to) {
  const mx = avail(src), step = Math.max(1, Math.ceil(mx / 25));
  for (let n = Math.min(mx, Math.max(1, Math.ceil(S.terr[to].troops * 1.2))); n < mx; n += step) if (winChance(src, to, n) >= 0.9) return n;
  return mx;
}
function sourcesFor(target) {
  return C[target].nb.filter(n => S.terr[n].owner === S.player && avail(n) > 0).sort((a, b) => avail(b) - avail(a));
}
function renderAll() { renderHUD(); renderPanel(); renderHL(); }

// ---------- interaction ----------
function clearSel() { UI.sel = UI.target = UI.src = UI.action = null; }
function onTap(x, y) {
  if (UI.busy) return;
  const id = hitTest(x, y);
  if (UI.mode === 'choose') {
    UI.preview = id;
    renderPanel(); renderHL();
    if (id && !onScreen(id)) focusNation(id);
    return;
  }
  if (UI.mode !== 'play') return;
  const me = S.player;
  if (!id || (id === UI.sel && !UI.target) || id === UI.target) { clearSel(); renderPanel(); renderHL(); return; }
  if (S.terr[id].owner === me) {
    if (UI.sel && UI.sel !== id && C[UI.sel].nb.includes(id) && avail(UI.sel) > 0) {
      UI.target = id; UI.src = UI.sel; UI.action = 'move'; UI.amount = avail(UI.sel);
    } else { UI.sel = id; UI.target = UI.src = UI.action = null; }
  } else {
    const srcs = sourcesFor(id);
    const src = UI.sel && srcs.includes(UI.sel) ? UI.sel : srcs[0];
    UI.target = id;
    if (src) { UI.src = src; UI.sel = src; UI.action = 'attack'; UI.amount = smartAmount(src, id); }
    else { UI.src = null; UI.sel = null; UI.action = 'info'; }
  }
  renderPanel(); renderHL();
}

const ACT = {
  new() {
    $('#title').hidden = true; UI.mode = 'choose'; UI.preview = null; S = null;
    showBanner('Choisis ta nation', 'Touche un pays sur la carte');
    refreshMap(); renderAll(); fitAll();
  },
  continue() {
    S = loadSave(); if (!S) return ACT.new();
    $('#title').hidden = true; UI.mode = 'play'; clearSel(); hideBanner();
    refreshMap(); renderAll(); focusNation(S.player);
  },
  help() { showHelp(); },
  close() { if (UI.mode === 'choose') UI.preview = null; else clearSel(); renderPanel(); renderHL(); },
  async pick() {
    const id = UI.preview; if (!id) return;
    newGame(id); UI.mode = 'play'; UI.preview = null; clearSel(); hideBanner();
    refreshMap(); renderAll(); await focusNation(id, 900);
    toast(`<div class="t">${flag(id)} ${nameOf(id)}</div><div class="s">Tu prends le commandement. Bonne chance, général !</div>`, 'info', 3000);
  },
  buy(d) {
    const n = d.n === 'max' ? Math.floor(S.gold[S.player] / COST) : +d.n;
    if (recruit(UI.sel, n)) { refreshMap([UI.sel]); save(); renderHUD(); renderPanel(); }
  },
  cycle() {
    const s = sourcesFor(UI.target); UI.src = UI.sel = s[(s.indexOf(UI.src) + 1) % s.length]; UI.amount = smartAmount(UI.src, UI.target);
    renderPanel(); renderHL();
  },
  async attack() {
    if (UI.busy || UI.amount < 1) return;
    UI.busy = true; renderPanel();
    const src = UI.src, ev = attack(src, UI.target, Math.min(UI.amount, avail(src)));
    await animateBattle(ev, 'att', true);
    UI.busy = false; UI.target = UI.action = null; UI.sel = avail(src) > 0 ? src : null; UI.src = null;
    save(); renderAll();
    checkEnd();
  },
  move() {
    if (UI.busy || UI.amount < 1) return;
    const a = { from: UI.src, to: UI.target, cls: 'mov' }; arrows.add(a); drawArrows();
    setTimeout(() => { arrows.delete(a); drawArrows(); }, 700);
    move(UI.src, UI.target, Math.min(UI.amount, avail(UI.src)));
    refreshMap([UI.target]);
    UI.sel = UI.target; UI.target = UI.src = UI.action = null;
    save(); renderAll();
  },
  end() { endTurn(); },
  menu() {
    showModal(`<h2>Menu</h2>
      <p>${flag(S.player)} <b>${nameOf(S.player)}</b> · ${dateOf(S.turn)} · tour ${S.turn}</p>
      <button class="btn gold" data-act="modalClose">Reprendre</button>
      <button class="btn" data-act="recenter">Recentrer sur mon pays</button>
      <button class="btn" data-act="seeAll">Voir toute l'Europe</button>
      <button class="btn" data-act="help">Comment jouer ?</button>
      <button class="btn red" data-act="quit">Abandonner et recommencer</button>`);
  },
  recenter() { hideModal(); focusNation(S.player); },
  seeAll() { hideModal(); fitAll(); },
  quit() {
    showModal(`<h2>Recommencer ?</h2><p>La partie en cours sera perdue.</p>
      <button class="btn red" data-act="quitYes">Oui, nouvelle partie</button><button class="btn" data-act="modalClose">Annuler</button>`);
  },
  quitYes() { hideModal(); clearSave(); ACT.new(); },
  modalClose() { hideModal(); },
  toTitle() { hideModal(); clearSave(); toTitle(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (f) f(b.dataset);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#modal').hidden) hideModal(); else ACT.close(); }
  if (e.key === 'Enter' && UI.mode === 'play' && !UI.busy && $('#modal').hidden) { if (UI.action === 'attack') ACT.attack(); else if (UI.action === 'move') ACT.move(); }
});

function showBanner(t, sub) { const b = $('#banner'); b.innerHTML = t + (sub ? `<span class="sub">${sub}</span>` : ''); b.hidden = false; }
function hideBanner() { $('#banner').hidden = true; }
function showModal(html) { $('#modalCard').innerHTML = html; $('#modal').hidden = false; }
function hideModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#modal').dataset.locked) hideModal(); });

function showHelp() {
  showModal(`<h2>Comment jouer ?</h2>
    <ul>
      <li><b>Choisis une nation</b> d'Europe et prends-en le commandement.</li>
      <li>Chaque <b>tour = 1 mois</b>. Tes territoires te rapportent de l'<b>or</b>.</li>
      <li>Touche un de tes territoires pour <b>recruter</b> des soldats (${COST} or chacun).</li>
      <li>Touche un <b>pays voisin</b> pour l'attaquer : choisis combien de soldats envoyer, la carte t'affiche tes <b>chances de victoire</b>.</li>
      <li>Les défenseurs ont un bonus (+25 % chez eux). Il reste toujours au moins 1 soldat pour garder un territoire.</li>
      <li>Les soldats qui ont attaqué ou se sont déplacés se reposent jusqu'au tour suivant.</li>
      <li>Les lignes pointillées sur la mer sont des <b>traversées maritimes</b>.</li>
      <li>Les autres nations se font aussi la guerre. <b>Conquiers toute l'Europe</b> pour gagner !</li>
    </ul>
    <p>Carte : glisse pour te déplacer, pince (ou molette) pour zoomer.</p>
    <button class="btn gold" data-act="modalClose">Compris !</button>`);
}

async function endTurn() {
  if (UI.busy || UI.mode !== 'play') return;
  UI.busy = true; UI.mode = 'ai'; clearSel(); renderAll();
  showBanner('<span class="spin"></span>Tour des autres nations');
  $('#banner').classList.add('below');
  const news = []; news.animated = 0;
  for (const n of shuffle(IDS.filter(x => S.alive[x] && x !== S.player))) {
    if (!S.alive[n]) continue;
    await aiPlay(n, news);
    if (!S.alive[S.player]) break;
  }
  refreshMap(); hideBanner(); $('#banner').classList.remove('below');
  UI.busy = false; UI.mode = 'play';
  if (checkEnd()) return;
  startTurn(); save(); renderAll();
  toast(`<div class="t">${dateOf(S.turn)}</div><div class="s">+${incomeOf(S.player)} or reçu</div>`, 'info', 1800);
  if (news.length) showNews(news);
}
function showNews(news) {
  const me = S.player;
  const items = news.map(ev => {
    const cls = ev.def === me ? (ev.win ? 'bad' : 'good') : '';
    const txt = ev.def === me
      ? (ev.win ? `${flag(ev.att)} <b>${nameOf(ev.att)}</b> t'a pris ${flag(ev.to)} <b>${nameOf(ev.to)}</b>` : `Tu as repoussé ${flag(ev.att)} <b>${nameOf(ev.att)}</b> à ${nameOf(ev.to)}`)
      : `${flag(ev.att)} <b>${nameOf(ev.att)}</b> a conquis ${flag(ev.to)} <b>${nameOf(ev.to)}</b>${ev.elim ? ' — <i>nation rayée de la carte</i>' : ''}`;
    return `<li class="${cls}">${txt}</li>`;
  }).join('');
  showModal(`<h2>📰 Nouvelles du front</h2><ul class="news">${items}</ul><button class="btn gold" data-act="modalClose">Continuer</button>`);
}
function checkEnd() {
  const me = S.player, mine = owned(me).length;
  if (!mine) {
    clearSave(); UI.mode = 'over'; renderAll();
    showModal(`<div class="big-emoji">🏳️</div><h2>${nameOf(me)} est tombé(e)</h2><p>Ta nation a été conquise en ${dateOf(S.turn)}, après ${S.turn} tours de guerre.</p>
      <button class="btn gold" data-act="toTitle">Rejouer</button>`);
    return true;
  }
  if (mine === IDS.length) {
    clearSave(); UI.mode = 'over'; renderAll();
    showModal(`<div class="big-emoji">👑</div><h2>L'Europe est à toi !</h2><p>${flag(me)} ${nameOf(me)} a conquis tout le continent en ${S.turn} tours (${dateOf(S.turn)}).</p>
      <button class="btn gold" data-act="toTitle">Rejouer</button>`);
    return true;
  }
  return false;
}
function toTitle() {
  S = null; UI.mode = 'title'; clearSel(); UI.preview = null;
  refreshMap(); renderAll(); hideBanner(); fitAll(0);
  const hasSave = !!loadSave(); $('#btnContinue').hidden = !hasSave; $('#btnNew').classList.toggle('gold', !hasSave);
  $('#title').hidden = false;
}

// ---------- boot ----------
buildMap();
resize();
cam.k = kmin / 0.9; cam.x = (vw - W * cam.k) / 2; cam.y = (vh - H * cam.k) / 2;
toTitle();
window.__game = { C, get S() { return S; }, UI, cam };
})();
