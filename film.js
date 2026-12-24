// One canvas film, driven by scroll. Every scene plays the idea of its app.
const cv = document.getElementById('c'), back = cv.getContext('2d'), fv = document.getElementById('f'), front = fv.getContext('2d');
let g = back;
// Browsers from before 2023 do not know rounded boxes: they get square ones instead of an empty page.
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
// A picture that fails to load on a weak connection is asked for again instead of staying missing.
const again = i => { const n = i.getAttribute('src'); let k = 0; const f = () => { if (k++ < 5) setTimeout(() => { i.src = n; }, 500 * k); }; i.addEventListener('error', f); if (i.complete && !i.naturalWidth) f(); };
const img = (n, late) => { const i = new Image(); if (late) i.fetchPriority = 'low'; i.onload = kick; i.src = n; again(i); return i; };
document.querySelectorAll('img').forEach(again);
const ART = img('highway.webp'), FOES = img('threats.webp'), SHIP = img('ship.svg'), SHOTS = ['dash.webp', 'vortex.webp', 'hangar.webp'].map(n => img(n));
// Real screens of the other apps: the first one is in the middle
const [HUE, NEAR, TV] = ['hue', 'near', 'strimo'].map(n => [1, 2, 3].map(i => img(`${n}-${i}.webp`, true)));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * (3 - 2 * t));
const span = (x, a, b) => ease((x - a) / (b - a));
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t)))})`;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
let W, H, wide, S = {}, y = scrollY, running = false, tiles, fit = [];
const h1 = document.querySelector('h1'), disc = document.querySelector('.disc'), hint = document.querySelector('.open p'), links = [...document.querySelectorAll('nav a')], secs = [...document.querySelectorAll('section')];

function layout() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight; wide = innerWidth > 820;
  for (const [c, x] of [[cv, back], [fv, front]]) { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  for (const s of secs) S[s.id] = { el: s, h: s.querySelector('h2'), top: s.offsetTop, len: Math.max(1, s.offsetHeight - innerHeight), low: (c => c ? c.offsetTop + c.offsetHeight : 0)(s.querySelector('.copy')), foot: (c => c ? c.offsetTop : 0)(s.querySelector('small')) };
  h1.style.transform = ''; h1.style.fontSize = '100px';
  fit = [50, 75, 100, 125, 150].map(w => { h1.style.fontStretch = w + '%'; return [w, h1.offsetWidth]; });
  buildTiles(); kick();
}
const at = id => { const s = S[id]; return { e: clamp((y - s.top + innerHeight) / innerHeight), p: clamp((y - s.top) / s.len) }; };

// ---- Opening: the studio, with a piece of every app; the O is the logo and the way in
const INK = '#14100d', ride = () => { const a = S.top.len * .8, b = S['cyber-dash'].top + S['cyber-dash'].len * .08; return ease((y - a) / (b - a)); };
// kind, wide screens: x, y, size, turn; phones: column, row, size in its cell; in front of the title
const BITS = [['tiles', .83, .225, .27, .16, 0, 0, .9], ['strimo', .13, .2, .3, -.1, 1, 1, 1], ['ship', .885, .78, .66, .3, 1, 0, 1.950, 1], ['core', .4, .8, .2, -.3, 0, 1, .95, 1]];
// Phones: the four pieces share the free space between the title and the text, two by two (one row when it is short);
// held sideways, that space is to the right of the title, or of the text on a large phone
const low = () => h1.parentNode.offsetHeight < 500, flat = () => !wide && low();
function cell(col, row, t, pin) {
  const f = low(), b = hint.getBoundingClientRect(), x0 = f ? (wide ? b.right + 40 : t.right + 16) : 0, w = W - x0, top = f && !wide ? 64 : t.bottom - pin, gap = (wide ? h1.parentNode.offsetHeight : b.top - pin) - top, line = f || gap < Math.max(170, W * .42), c = line ? Math.min(gap * .7, w * .2) : Math.min(gap * .45, w * .36);
  return line ? [x0 + w * (.14 + .24 * (row * 2 + col)), top + gap / 2, c] : [W * (col ? .73 : .27), top + gap * (row ? .75 : .27) + (col ? -1 : 1) * gap * .02, c];
}
function bit(kind, x, yy, size, turn) {
  g.save(); g.translate(x, yy); g.rotate(turn);
  if (kind === 'ship') { if (SHIP.width) g.drawImage(SHIP, -size / 2, -size / 2, size, size); }
  else if (kind === 'tiles') { const t = calm ? 0 : performance.now() / 1000 % 5.2; g.scale(size / 324, size / 324); hueMark(span(t, 1.6, 2.3) - span(t, 4, 4.7)); }
  else if (kind === 'core') { g.scale(size / 70, size / 70); core(); }
  else { g.scale(size / 52, size / 52); g.translate(-54, -54); const l = g.createLinearGradient(34, 29, 74, 79); l.addColorStop(0, '#c4b5fd'); l.addColorStop(1, '#7c3aed'); g.fillStyle = l; g.fill(SMARK, 'evenodd'); }
  g.restore();
}
// Hue Shift's mark from its own pieces: k moves the red tile from beside its slot (0) into it (1)
const HUES = [[310, 70, [31, 201, 192]], [460, 70, [76, 110, 245]], [310, 220, [242, 180, 65]], [460, 220, [242, 84, 91]]];
function hueMark(k) {
  g.save(); g.translate(-464, -210); const a = g.globalAlpha, u = 1 - k;
  const tile = ([x, yy, c]) => { const l = g.createLinearGradient(x, yy, x + 130, yy + 130); l.addColorStop(0, rgb(c, [255, 255, 255], .34)); l.addColorStop(.55, rgb(c, c, 0)); l.addColorStop(1, rgb(c, [10, 8, 40], .16)); g.fillStyle = l; box(x, yy, 130, 130, 22); g.fill(); };
  HUES.slice(0, 3).forEach(tile);
  g.globalAlpha = a * .6; g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([11, 9]); box(462.5, 222.5, 125, 125, 20); g.stroke(); g.setLineDash([]); g.globalAlpha = a;
  g.save(); g.translate(525 + 20 * u, 285 - 16 * u); g.rotate(.122 * u); const s = 1 + Math.sin(k * Math.PI) * .07; g.scale(s, s); g.translate(-525, -285);
  g.shadowColor = `rgba(8,6,30,${.5 * u})`; g.shadowBlur = 22; tile(HUES[3]); g.restore();
  g.globalAlpha = a * .85 * u; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.moveTo(560, 190); g.quadraticCurveTo(605, 205, 560, 232); g.stroke();
  g.translate(560, 232); g.rotate(2.601); g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, 0); g.lineTo(-20, 20); g.fill();
  g.restore();
}
function opening() {
  const p = clamp(y / S.top.len), z = clamp((p - .3) / .58), free = (h1.style.transform = '', disc.getBoundingClientRect()), pin = h1.parentNode.getBoundingClientRect().top, hb = h1.getBoundingClientRect(), r0 = free.width / 2, ox = free.left + r0, oy = free.top - pin + r0;
  const s = Math.pow(Math.hypot(W, H) * .54 / r0, z ** 1.35), k = ease(z), cx = mix(ox, W / 2, k), cy = mix(oy, H / 2, k), now = calm ? 0 : performance.now();
  h1.style.transformOrigin = `${ox - hb.left}px ${oy + pin - hb.top}px`; h1.style.transform = z ? `translate(${cx - ox}px,${cy - oy}px) scale(${Math.min(s, 14)})` : '';
  h1.style.opacity = 1 - span(s, 3, 9); disc.style.opacity = 1 - span(z, .02, .26); hint.style.opacity = 1 - span(p, .24, .4);
  g.fillStyle = INK; g.fillRect(0, 0, W, H);
  g.save(); g.translate(cx, cy); g.rotate(y / 1500); g.strokeStyle = 'rgba(247,243,236,.2)'; g.lineWidth = 3; g.setLineDash([4, 16]); for (const q of [.44, .8]) { g.beginPath(); g.arc(0, 0, Math.max(W, H) * q * s ** .5, 0, 7); g.stroke(); } g.restore();
  BITS.forEach(([kind, x, yy, sz, r, col, row, ms, over], i) => {
    const full = wide && !low(), [X, Y, c] = full ? [x * W, yy * H] : cell(col, row, hb, pin), f = s ** .75; g = over ? front : back;
    g.globalAlpha = 1 - span(s, 3, 7); if (g.globalAlpha) bit(kind, cx + (X - ox) * f, cy + (Y - oy) * f + Math.sin(now / 1300 + i * 1.7) * (wide ? 9 : 5) - y * (over ? .12 : .05), (full ? sz * H : ms * c) * s ** .4, r + Math.sin(now / 2100 + i) * .05 + y / 4000 * (i % 2 ? 1 : -1)); g.globalAlpha = 1; g = back;
  });
  if (z) { g.save(); g.beginPath(); g.arc(cx, cy, r0 * s, 0, 7); g.globalAlpha = span(z, 0, .2); g.save(); g.clip(); road(ride(), 0); g.restore(); g.beginPath(); g.arc(cx, cy, r0 * s, 0, 7); g.globalAlpha = 1; g.strokeStyle = '#ff5535'; g.lineWidth = Math.min(40, r0 * .14 * s ** .6); g.stroke(); g.restore(); }
}

// ---- Cyber Dash: ride the real title art, then shrink it into the game
const under = id => Math.max(H * .5, S[id].low + 18);      // phones: where the free space below the text begins
function phone(id, slot = 0) {
  const h = wide ? H * .76 : H * .97 - under(id), w = h * 560 / 1008, cx = wide ? W * .72 : W / 2, cy = wide ? H * .52 : H * .97 - h / 2;
  const s = slot ? .84 : 1; return [cx + slot * w * .8 - w * s / 2, cy - h * s / 2, w * s, h * s];
}
function screen(d = 0) {                               // a lying screen for Strimo, its neighbours above and below
  const top = wide ? 84 : under('strimo'), room = H - top - 18, h = Math.min((wide ? W * .44 : W - 40) * .5625, room / 2.08), w = h / .5625, s = d ? .84 : 1;
  return [(wide ? W * .745 : W / 2) - w * s / 2, top + room / 2 + d * h * .62 - h * s / 2, w * s, h * s];
}
function card(im, [x, yy, w, h], r, a, veil) {
  if (a <= 0) return; const a0 = g.globalAlpha; g.save(); g.globalAlpha = a0 * a; box(x, yy, w, h, r); g.clip(); if (im.width) g.drawImage(im, x, yy, w, h); if (veil) { g.fillStyle = veil; g.fillRect(x, yy, w, h); } g.restore();
}
function rim([x, yy, w, h], r, a, c) { g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 3; box(x, yy, w, h, r); g.stroke(); g.restore(); }
// Shrinks a full-screen scene into a frame; f is the point of the scene that ends in the middle, z its final scale
function into(q, k, r, [fx, fy], z, scene) {
  const x = mix(0, q[0], k), yy = mix(0, q[1], k), w = mix(W, q[2], k), h = mix(H, q[3], k), s = mix(1, z, k);
  g.save(); box(x, yy, w, h, r * k); g.clip(); g.translate(mix(fx, q[0] + q[2] / 2, k), mix(fy, q[1] + q[3] / 2, k)); g.scale(s, s); g.translate(-fx, -fy); scene(); g.restore(); return [x, yy, w, h];
}
function box(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, r)); }
function road(cam, p) {
  if (!ART.width) return;
  const s = Math.max(W / 941, H / 1003), row = wide ? .64 : .74, end = Math.min(1350 * s - H * row, 1672 * s - H), off = end * cam;
  const slide = wide ? W * .16 * span(cam, .45, 1) : 0;
  g.drawImage(ART, W / 2 - 470.5 * s + slide, -off, 941 * s, 1672 * s);
  if (slide) { const l = g.createLinearGradient(slide - 1, 0, slide + W * .22, 0); l.addColorStop(0, '#050a1a'); l.addColorStop(1, 'rgba(5,10,26,0)'); g.fillStyle = l; g.fillRect(0, 0, slide + W * .22, H); }
  const vx = W / 2 + slide, vy = 372 * s - off, ship = 1350 * s - off, k = Math.min(W, H) / 860;
  g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {                       // speed
    const a = ((i * .618) % 1) * 2 - 1, z = ((i * .37 + y / 900) % 1), q = z * z, q2 = (z + .05 + .05 * p) ** 2, L = H * 1.7, dx = a * W * .95 + Math.sign(a) * W * .16;
    g.strokeStyle = i % 3 ? '#38e6f0' : '#ff3f94'; g.globalAlpha = z * .5 * span(cam, .15, .8); g.lineWidth = 1 + 3 * q;
    g.beginPath(); g.moveTo(vx + dx * q, vy + L * q); g.lineTo(vx + dx * q2, vy + L * q2); g.stroke();
  }
  g.globalAlpha = 1;
  const foes = [[0, -.09], [4, .1], [1, -.03], [5, .13], [2, -.13], [6, .02], [7, .07]];
  foes.forEach(([c, lane], i) => {
    const z = (p - i * .075) / .17; if (z <= 0 || z > 1.5) return;
    const q = Math.min(1, z) ** 1.5, hit = ship - 84 * k, x = vx + lane * Math.min(W, 1100) * q, yy = mix(vy, hit, q), size = (50 + 150 * q) * k;
    if (z < 1) { g.globalAlpha = clamp(z * 4); if (FOES.width) g.drawImage(FOES, c % 3 * 256, (c / 3 | 0) * 256, 256, 256, x - size / 2, yy - size / 2, size, size); }
    else {
      const b = (z - 1) * 2; g.globalAlpha = 1 - b; g.strokeStyle = '#eaffff'; g.lineWidth = 5 * (1 - b);
      g.beginPath(); g.arc(x, yy, size * (.3 + b * .8), 0, 7); g.stroke();
      g.strokeStyle = i % 2 ? '#ff518e' : '#56f3ed';
      for (let n = 0; n < 9; n++) { const an = n * .698 + i, r = size * (.25 + b), r2 = r + size * .22 * (1 - b); g.beginPath(); g.moveTo(x + Math.cos(an) * r, yy + Math.sin(an) * r); g.lineTo(x + Math.cos(an) * r2, yy + Math.sin(an) * r2); g.stroke(); }
    }
    g.globalAlpha = 1;
  });
}
function cyber() {
  const o = at('cyber-dash'), out = at('hue-shift').e, cam = ride(), k = span(o.p, .68, .84), fold = 1 - span(out, 0, .3);
  g.fillStyle = '#050a1a'; g.fillRect(0, 0, W, H);
  if (!k) { road(cam, o.p); if (!wide) shade('5,10,26', o.e); else side('5,10,26', o.e * .5); return; }
  const side2 = span(o.p, .86, .98) * fold;
  if (side2) [-1, 1].forEach((d, i) => { const q = phone('cyber-dash', d * side2); card(SHOTS[i + 1], q, q[2] * .07, side2, 'rgba(5,10,26,.35)'); });
  const r = phone('cyber-dash'), x = mix(0, r[0], k), yy = mix(0, r[1], k), w = mix(W, r[2], k), h = mix(H, r[3], k), z = h / H;
  g.save(); box(x, yy, w, h, w * .07 * k); g.clip();
  g.save(); g.translate(x + w / 2, yy + h / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); road(cam, o.p); g.restore();
  g.globalAlpha = span(o.p, .78, .86); if (SHOTS[0].width) g.drawImage(SHOTS[0], x, yy, w, h); g.restore();
  g.strokeStyle = '#56f3ed'; g.globalAlpha = k; g.lineWidth = 3; box(x, yy, w, h, w * .07); g.stroke(); g.globalAlpha = 1;
}
function shade(c, a) { const l = g.createLinearGradient(0, 0, 0, H * .62); l.addColorStop(0, `rgba(${c},${.94 * a})`); l.addColorStop(.68, `rgba(${c},${.8 * a})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.fillRect(0, 0, W, H * .62); }
function side(c, a) { const l = g.createLinearGradient(0, 0, W * .56, 0); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.fillRect(0, 0, W * .56, H); }

// ---- Hue Shift: a scrambled gradient that sorts itself, swap by swap
function buildTiles() {
  seed = 11; const cols = wide ? 12 : 6, rows = Math.max(4, Math.round(cols * H / W)), n = cols * rows, free = [];
  const C = wide ? [[43, 31, 190], [226, 42, 112], [92, 36, 214], [255, 206, 84]] : [[43, 31, 190], [122, 40, 214], [255, 96, 104], [255, 206, 84]];
  const color = []; for (let i = 0; i < n; i++) { const u = (i % cols) / (cols - 1), v = (i / cols | 0) / (rows - 1); color.push(C[0].map((_, c) => mix(mix(C[0][c], C[1][c], u), mix(C[2][c], C[3][c], u), v))); if (wide ? u > .5 : v > .52) free.push(i); }
  const swaps = [], order = [...Array(n).keys()];
  for (let i = 0; i < 18; i++) { const a = free[rnd() * free.length | 0]; let b; do b = free[rnd() * free.length | 0]; while (b === a); swaps.push([a, b]); [order[a], order[b]] = [order[b], order[a]]; }
  tiles = { cols, rows, n, color, swaps: swaps.reverse(), order, free: new Set(free) };
}
function hue() {
  const { e, p } = at('hue-shift'), o = at('near-miss-runner').e, T = tiles, fold = span(p, .75, .87), grow = span(e, .22, 1) * (1 - fold), r = phone(e < 1 ? 'cyber-dash' : 'hue-shift'), q = clamp(p / .74), fan = span(p, .88, .97) * (1 - span(o, 0, .25));
  const A = [mix(r[0], 0, grow), mix(r[1], 0, grow), mix(r[2], W, grow), mix(r[3], H, grow)];
  const tw = A[2] / T.cols, th = A[3] / T.rows, gap = mix(2, wide ? 7 : 5, grow), P = clamp((q - .06) / .78) * T.swaps.length, j = Math.min(T.swaps.length, P | 0), f = ease(P - j), now = T.order.slice();
  for (let i = 0; i < j; i++) { const [a, b] = T.swaps[i]; [now[a], now[b]] = [now[b], now[a]]; }
  const live = T.swaps[j] && f > 0 ? T.swaps[j] : null, wave = (q - .86) / .14;
  g.globalAlpha = span(e, .02, .24);
  g.fillStyle = rgb([20, 13, 62], [7, 13, 32], span(o, .1, .7)); if (fold) g.fillRect(0, 0, W, H);
  if (fan) [-1, 1].forEach((d, i) => { const s = phone('hue-shift', d * fan); card(HUE[i + 1], s, s[2] * .07, fan, 'rgba(20,13,62,.4)'); });
  g.fillStyle = rgb([20, 13, 62], [7, 13, 32], span(o, .1, .7)); box(...A, mix(r[2] * .07, 0, grow)); g.fill();
  const put = (i, id, lift) => {
    let x = i % T.cols * tw, yy = (i / T.cols | 0) * th;
    if (live && lift) { const q = live[0] === i ? live[1] : live[0]; x = mix(x, q % T.cols * tw, f); yy = mix(yy, (q / T.cols | 0) * th, f) - Math.sin(f * Math.PI) * th * .35; }
    const bump = 1 + (lift ? Math.sin(f * Math.PI) * .14 : 0) + (wave > 0 && wave < 1 ? .1 * Math.max(0, 1 - Math.abs((i % T.cols + (i / T.cols | 0)) / (T.cols + T.rows) - wave * 1.3 + .15) * 7) : 0);
    let w = (tw - gap) * bump, h = (th - gap) * bump, X = A[0] + x + tw / 2 - w / 2, Y = A[1] + yy + th / 2 - h / 2, c = T.color[id], rad = Math.min(w, h) * .16;
    if (o > 0) {                                       // rows fall into Near Miss barriers
      const row = i / T.cols | 0, col = i % T.cols, k = 4 - Math.floor(row * 6 / T.rows), t = span(o, .08 + col * .012, .78), [L, R] = tunnel(), gp = gapAt(k), half = (R - L) * .15, cut = Math.round(T.cols * (gp - L) / (R - L));
      const lo = col < cut, a0 = lo ? L : gp + half, a1 = lo ? gp - half : R, cnt = lo ? cut : T.cols - cut, idx = lo ? col : col - cut, bw = Math.max(0, a1 - a0) / cnt;
      X = mix(X, a0 + idx * bw, t); w = mix(w, bw + .5, t); Y = mix(Y, barY(k, 0) - 11, t); h = mix(h, 22, t); rad *= 1 - t; g.fillStyle = rgb(c, [214, 22, 62], t);
    } else g.fillStyle = rgb(c, c, 0);
    if (lift) { g.shadowColor = 'rgba(10,10,50,.45)'; g.shadowBlur = 30; }
    box(X, Y, w, h, rad); g.fill(); g.shadowBlur = 0;
    if (!T.free.has(i) && grow > .9 && o < .1) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(X + w / 2, Y + h / 2, 3, 0, 7); g.fill(); }
  };
  g.save(); if (fold && !o) { box(...A, r[2] * .07 * fold); g.clip(); }
  for (let i = 0; i < T.n; i++) if (!live || !live.includes(i)) put(i, now[i], 0);
  if (live) live.forEach(i => put(i, now[i], 1));
  g.restore(); g.globalAlpha = 1; if (fold) { card(HUE[0], r, r[2] * .07, span(p, .83, .9) * (1 - span(o, .02, .2))); rim(A, r[2] * .07 * fold, fold * (1 - span(o, 0, .2)), '#fff'); }
}

// ---- Near Miss Runner: scrolling steers the core through every gap
const GAPS = [.62, .3, .66, .34, .74, .42, .8, .28, .6, .24, .7, .36, .64, .3], CORE = ['M-18-15-29-6-25 19-15 25-12 2ZM18-15 29-6 25 19 15 25 12 2Z', 'M0-35 19-25 23-6 20 26 0 35-20 26-23-6-19-25Z', 'M0-26 11-19 14-4 12 19 0 26-12 19-14-4-11-19Z', 'M0-20 7-12 8 14 0 21-8 14-7-12Z', 'M0-11 4-6 4 9 0 14-4 9-4-6Z'].map(d => new Path2D(d));
function core() {
  const l = g.createLinearGradient(-20, -35, 20, 35); l.addColorStop(0, '#ffcf33'); l.addColorStop(1, '#ff5b00'); g.shadowColor = '#ff7a1a'; g.shadowBlur = 26;
  ['#ff5b00', l, '#1f0905', '#ff5500', '#ffeb6b'].forEach((c, i) => { g.fillStyle = c; g.fill(CORE[i]); g.shadowBlur = 0; });
}
const tunnel = () => wide ? [W * .52, W * .95] : [W * .06, W * .94];
const gapAt = i => { const [L, R] = tunnel(); return mix(L, R, GAPS[(i + 2 + GAPS.length * 2) % GAPS.length]); };
const coreY = () => wide ? H * .62 : H * .78, step = () => H * (wide ? .27 : .19), barY = (i, v) => coreY() - (i - .5) * step() + v * step();
const pathX = u => { const i = Math.floor(u); return mix(gapAt(i), gapAt(i + 1), u - i); };
function near() {
  const { e, p } = at('near-miss-runner'); if (e < .75) return;
  const k = span(p, .75, .87), out = at('strimo').e, a = span(e, .8, 1); if (!k) { tunnelRun(p, a); if (!wide) shade('7,13,32', a); return; }
  const r = phone('near-miss-runner'), fan = span(p, .88, .97) * (1 - span(out, 0, .25)), [L, R] = tunnel();
  g.fillStyle = '#070d20'; g.fillRect(0, 0, W, H);
  if (fan) [-1, 1].forEach((d, i) => { const s = phone('near-miss-runner', d * fan); card(NEAR[i + 1], s, s[2] * .07, fan, 'rgba(7,13,32,.35)'); });
  const f = into(r, k, r[2] * .07, [(L + R) / 2, coreY()], r[2] / (R - L) * .96, () => tunnelRun(p, 1));
  card(NEAR[0], r, r[2] * .07, span(p, .83, .9)); rim(f, r[2] * .07 * k, k, '#25d9ff');
}
function tunnelRun(p, a) {
  const v = clamp(p / .74) * 8, [L, R] = tunnel(), half = (R - L) * .15, cy = coreY();
  g.globalAlpha = a; g.fillStyle = '#070d20'; g.fillRect(-W, -H, W * 3, H * 3);
  g.strokeStyle = '#25d9ff'; g.lineWidth = 3; g.globalAlpha = a * .7;
  for (const x of [L, R]) { g.beginPath(); g.moveTo(x, -H); g.lineTo(x, H * 2); g.stroke(); }
  g.lineWidth = 4;
  for (let i = Math.floor(v) - 6; i < v + 9; i++) {
    const yy = barY(i, v), gp = gapAt(i), near1 = clamp(1 - Math.abs(yy - cy) / 60);
    g.globalAlpha = a; g.fillStyle = `rgba(214,22,62,${mix(.22, 1, 1 - a) + near1 * .4})`; g.strokeStyle = '#ff2652';
    for (const [x0, x1] of [[L, gp - half], [gp + half, R]]) { g.beginPath(); g.rect(x0, yy - 11, x1 - x0, 22); g.fill(); g.stroke(); }
  }
  const u = v + .5, x = pathX(u); g.globalAlpha = a;
  for (let i = 0; i < 40; i++) { const d0 = i / 40 * 1.7, d1 = (i + 1) / 40 * 1.7; g.strokeStyle = `rgba(255,150,40,${.75 * (1 - i / 40)})`; g.lineWidth = 9 * (1 - i / 40); g.beginPath(); g.moveTo(pathX(u - d0), cy + d0 * step()); g.lineTo(pathX(u - d1), cy + d1 * step()); g.stroke(); }
  const fr = u - Math.floor(u); if (fr < .3) { g.strokeStyle = `rgba(255,230,120,${1 - fr / .3})`; g.lineWidth = 3; g.beginPath(); g.arc(x, cy, 30 + fr * 190, 0, 7); g.stroke(); }
  g.save(); g.translate(x, cy); const k = wide ? 1.15 : .85; g.scale(k, k); g.rotate(gapAt(Math.floor(u) + 1) > gapAt(Math.floor(u)) ? .35 : -.35);
  core(); g.restore();
  g.globalAlpha = 1;
}

// ---- Strimo: the real mark, played like a timeline
const SMARK = new Path2D('M65.82,29.04 L65.14,29.10 L64.45,29.20 L63.78,29.34 L63.11,29.50 L62.44,29.67 L61.77,29.85 L61.11,30.04 L60.45,30.23 L59.78,30.42 L59.12,30.61 L58.45,30.80 L57.79,30.99 L57.13,31.18 L56.46,31.37 L55.80,31.55 L55.13,31.74 L54.47,31.93 L53.81,32.12 L53.14,32.31 L52.48,32.50 L51.81,32.69 L51.15,32.87 L50.48,33.05 L49.81,33.22 L49.15,33.40 L48.48,33.58 L47.82,33.78 L47.16,33.98 L46.50,34.17 L45.83,34.34 L45.16,34.52 L44.50,34.70 L43.84,34.91 L43.20,35.16 L42.57,35.43 L41.94,35.72 L41.31,36.01 L40.70,36.33 L40.11,36.68 L39.54,37.07 L38.99,37.49 L38.48,37.95 L37.99,38.44 L37.54,38.96 L37.13,39.51 L36.73,40.07 L36.35,40.65 L36.01,41.25 L35.71,41.87 L35.45,42.50 L35.19,43.14 L34.96,43.79 L34.78,44.46 L34.63,45.13 L34.52,45.81 L34.45,46.50 L34.43,47.18 L34.44,47.87 L34.49,48.56 L34.59,49.24 L34.73,49.91 L34.91,50.58 L35.14,51.23 L35.41,51.86 L35.69,52.49 L36.00,53.11 L36.36,53.70 L36.75,54.26 L37.16,54.81 L37.60,55.34 L38.08,55.83 L38.59,56.30 L39.10,56.76 L39.64,57.18 L40.20,57.58 L40.79,57.95 L41.38,58.29 L42.00,58.61 L42.62,58.92 L43.24,59.21 L43.87,59.48 L44.51,59.74 L45.16,59.99 L45.81,60.22 L46.46,60.43 L47.07,60.68 L47.39,60.99 L47.16,61.32 L46.58,61.58 L45.92,61.78 L45.26,61.96 L44.60,62.17 L43.94,62.39 L43.29,62.62 L42.64,62.83 L41.98,63.03 L41.31,63.23 L40.66,63.43 L40.01,63.67 L39.39,63.97 L38.78,64.28 L38.17,64.61 L37.59,64.97 L37.04,65.39 L36.53,65.85 L36.04,66.33 L35.59,66.86 L35.20,67.42 L34.84,68.01 L34.53,68.62 L34.28,69.26 L34.11,69.93 L33.99,70.61 L33.92,71.29 L33.92,71.98 L34.01,72.66 L34.16,73.33 L34.38,73.98 L34.66,74.61 L34.99,75.21 L35.37,75.78 L35.80,76.32 L36.28,76.81 L36.80,77.26 L37.36,77.67 L37.94,78.02 L38.57,78.32 L39.21,78.57 L39.87,78.77 L40.54,78.91 L41.22,78.97 L41.91,78.98 L42.60,78.94 L43.28,78.84 L43.95,78.70 L44.62,78.53 L45.29,78.35 L45.95,78.15 L46.61,77.97 L47.28,77.80 L47.95,77.62 L48.62,77.44 L49.28,77.26 L49.95,77.07 L50.61,76.89 L51.28,76.70 L51.94,76.51 L52.61,76.33 L53.27,76.14 L53.94,75.96 L54.60,75.79 L55.27,75.62 L55.94,75.45 L56.61,75.28 L57.27,75.08 L57.93,74.88 L58.59,74.69 L59.26,74.52 L59.93,74.35 L60.60,74.19 L61.27,74.02 L61.94,73.84 L62.60,73.64 L63.26,73.44 L63.92,73.25 L64.59,73.06 L65.25,72.87 L65.91,72.66 L66.55,72.42 L67.18,72.14 L67.79,71.82 L68.39,71.48 L68.98,71.12 L69.53,70.71 L70.06,70.27 L70.56,69.80 L71.04,69.30 L71.49,68.78 L71.90,68.23 L72.29,67.65 L72.64,67.06 L72.97,66.46 L73.26,65.83 L73.49,65.18 L73.68,64.52 L73.84,63.85 L73.95,63.17 L74.03,62.49 L74.08,61.80 L74.10,61.11 L74.07,60.42 L73.99,59.74 L73.88,59.06 L73.74,58.38 L73.55,57.72 L73.33,57.07 L73.06,56.43 L72.74,55.83 L72.38,55.24 L71.99,54.67 L71.58,54.11 L71.13,53.59 L70.64,53.11 L70.13,52.66 L69.59,52.23 L69.02,51.83 L68.44,51.46 L67.85,51.11 L67.24,50.78 L66.62,50.49 L65.98,50.22 L65.36,49.93 L64.74,49.63 L64.11,49.36 L63.47,49.11 L62.83,48.85 L62.19,48.58 L61.55,48.31 L60.92,48.06 L60.35,47.77 L60.13,47.40 L60.46,47.06 L61.07,46.83 L61.72,46.62 L62.37,46.38 L63.02,46.15 L63.68,45.94 L64.34,45.75 L65.00,45.55 L65.66,45.35 L66.32,45.13 L66.96,44.89 L67.62,44.67 L68.27,44.45 L68.91,44.20 L69.52,43.90 L70.10,43.52 L70.64,43.10 L71.16,42.64 L71.65,42.16 L72.09,41.63 L72.48,41.06 L72.83,40.47 L73.13,39.85 L73.36,39.21 L73.53,38.54 L73.65,37.86 L73.72,37.18 L73.74,36.49 L73.69,35.80 L73.59,35.12 L73.46,34.45 L73.26,33.79 L72.97,33.17 L72.61,32.58 L72.22,32.02 L71.77,31.49 L71.28,31.01 L70.76,30.57 L70.20,30.17 L69.60,29.83 L68.97,29.57 L68.31,29.37 L67.64,29.20 L66.96,29.08 L66.28,29.03 Z M49.82,44.81 L50.01,44.79 L50.20,44.80 L50.39,44.82 L50.58,44.87 L50.77,44.93 L50.95,45.00 L51.13,45.09 L51.31,45.18 L51.48,45.28 L51.66,45.37 L51.83,45.47 L52.01,45.56 L52.19,45.66 L52.37,45.75 L52.54,45.85 L52.72,45.94 L52.90,46.04 L53.07,46.13 L53.25,46.23 L53.42,46.33 L53.60,46.43 L53.77,46.53 L53.95,46.63 L54.12,46.73 L54.30,46.83 L54.47,46.93 L54.65,47.02 L54.82,47.12 L55.00,47.21 L55.18,47.31 L55.36,47.40 L55.53,47.50 L55.71,47.60 L55.88,47.69 L56.06,47.79 L56.23,47.89 L56.41,47.99 L56.58,48.10 L56.75,48.20 L56.93,48.30 L57.10,48.40 L57.27,48.51 L57.44,48.61 L57.62,48.71 L57.79,48.81 L57.96,48.91 L58.14,49.01 L58.31,49.11 L58.49,49.21 L58.67,49.30 L58.84,49.39 L59.02,49.49 L59.20,49.58 L59.37,49.68 L59.55,49.78 L59.72,49.89 L59.89,49.99 L60.06,50.09 L60.24,50.19 L60.41,50.30 L60.58,50.39 L60.76,50.49 L60.94,50.59 L61.11,50.69 L61.29,50.78 L61.46,50.88 L61.64,50.98 L61.81,51.08 L61.98,51.19 L62.15,51.30 L62.32,51.40 L62.49,51.52 L62.65,51.63 L62.81,51.75 L62.96,51.88 L63.10,52.01 L63.23,52.15 L63.35,52.31 L63.45,52.47 L63.52,52.64 L63.58,52.82 L63.62,53.01 L63.64,53.20 L63.63,53.39 L63.61,53.59 L63.57,53.77 L63.51,53.96 L63.43,54.13 L63.33,54.30 L63.22,54.46 L63.10,54.61 L62.96,54.75 L62.81,54.88 L62.66,55.01 L62.50,55.13 L62.34,55.25 L62.18,55.37 L62.01,55.48 L61.84,55.59 L61.68,55.70 L61.51,55.82 L61.34,55.93 L61.17,56.04 L61.00,56.14 L60.83,56.25 L60.66,56.36 L60.49,56.46 L60.32,56.56 L60.14,56.66 L59.97,56.76 L59.79,56.86 L59.62,56.96 L59.45,57.06 L59.27,57.16 L59.10,57.27 L58.93,57.37 L58.76,57.47 L58.59,57.58 L58.41,57.68 L58.24,57.79 L58.07,57.89 L57.90,58.00 L57.73,58.10 L57.56,58.21 L57.39,58.31 L57.21,58.42 L57.04,58.52 L56.87,58.63 L56.70,58.74 L56.53,58.84 L56.36,58.95 L56.19,59.05 L56.02,59.16 L55.85,59.26 L55.68,59.37 L55.50,59.47 L55.33,59.58 L55.16,59.69 L54.99,59.79 L54.82,59.89 L54.65,60.00 L54.47,60.10 L54.30,60.20 L54.13,60.30 L53.95,60.40 L53.78,60.50 L53.60,60.60 L53.43,60.70 L53.26,60.81 L53.09,60.91 L52.92,61.02 L52.75,61.13 L52.58,61.23 L52.41,61.34 L52.24,61.45 L52.07,61.55 L51.90,61.66 L51.72,61.76 L51.55,61.86 L51.37,61.95 L51.19,62.04 L51.01,62.13 L50.83,62.20 L50.64,62.27 L50.45,62.32 L50.26,62.37 L50.07,62.39 L49.88,62.40 L49.69,62.39 L49.50,62.35 L49.32,62.30 L49.14,62.23 L48.97,62.14 L48.82,62.03 L48.68,61.90 L48.55,61.76 L48.43,61.61 L48.33,61.46 L48.24,61.30 L48.18,61.14 L48.14,60.97 L48.12,60.80 L48.12,60.63 L48.13,60.45 L48.14,60.26 L48.14,60.07 L48.15,59.87 L48.14,59.67 L48.14,59.47 L48.14,59.27 L48.14,59.07 L48.13,58.87 L48.13,58.67 L48.13,58.47 L48.13,58.27 L48.13,58.07 L48.13,57.87 L48.13,57.67 L48.12,57.47 L48.12,57.26 L48.12,57.06 L48.12,56.86 L48.12,56.66 L48.12,56.46 L48.12,56.26 L48.12,56.06 L48.11,55.86 L48.11,55.66 L48.11,55.46 L48.11,55.25 L48.11,55.05 L48.11,54.85 L48.11,54.65 L48.11,54.45 L48.10,54.25 L48.10,54.05 L48.10,53.85 L48.10,53.65 L48.10,53.45 L48.10,53.25 L48.10,53.04 L48.10,52.84 L48.09,52.64 L48.09,52.44 L48.09,52.24 L48.09,52.04 L48.09,51.84 L48.09,51.64 L48.09,51.44 L48.09,51.24 L48.09,51.03 L48.09,50.83 L48.09,50.63 L48.09,50.43 L48.09,50.23 L48.09,50.03 L48.09,49.83 L48.09,49.63 L48.09,49.43 L48.10,49.23 L48.10,49.02 L48.10,48.82 L48.10,48.62 L48.10,48.42 L48.10,48.22 L48.10,48.02 L48.10,47.82 L48.10,47.62 L48.10,47.42 L48.11,47.22 L48.12,47.02 L48.13,46.82 L48.16,46.62 L48.20,46.43 L48.25,46.24 L48.31,46.06 L48.40,45.88 L48.49,45.71 L48.60,45.55 L48.72,45.40 L48.85,45.26 L49.00,45.14 L49.16,45.04 L49.33,44.95 L49.51,44.88 L49.70,44.83 Z');
function strimo() {
  const { e, p } = at('strimo'), out = at('contact').e, open = span(e, .03, .72), r = phone('near-miss-runner'), k = span(p, .7, .83), q = screen(), edge = 14;
  const T = wide ? Math.min(H * .8, W * .44) : H * .45, cx = wide ? W * .765 : W * .5, cy = wide ? H * .52 : H * .725;
  const wash = () => { const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#c4b5fd'); l.addColorStop(1, '#7c3aed'); g.fillStyle = l; };
  if (k) {                                             // the player shrinks into a screen, with two more behind it
    const fan = span(p, .85, .95) * (1 - span(out, 0, .25));
    g.fillStyle = '#c4b5fd'; g.fillRect(0, 0, W, H);
    if (fan) [-1, 1].forEach((d, i) => { const s = screen(d * fan); card(TV[i + 1], s, edge * .84, fan, 'rgba(12,10,20,.12)'); });
    if (out > 0) return;                               // from here Contact draws it
    const f = into(q, k, edge, [cx, cy], q[3] / T * .8, () => { wash(); g.fillRect(-W * 2, -H * 2, W * 5, H * 5); player(p, 1, cx, cy, T); });
    card(TV[0], q, edge, span(p, .79, .87)); rim(f, edge * k, k, '#0c0a14'); return;
  }
  g.save(); if (e < 1) {                               // the phone turns purple and opens up, while the page rises under the text
    const x = mix(r[0], wide ? W * .5 : 0, open), yy = mix(r[1], 0, open);
    g.globalAlpha = span(e, 0, .1); wash(); box(x, yy, mix(r[2], W - x, open), mix(r[3], H - yy, open), r[2] * .07 * (1 - open)); g.fill(); g.globalAlpha = 1; g.fillRect(0, H * (1 - e), W, H);
  } else { wash(); g.fillRect(0, 0, W, H); }
  g.globalAlpha = span(e, .04, .2); player(p, span(e, .7, 1), mix(r[0] + r[2] / 2, cx, open), mix(r[1] + r[3] / 2, cy, open), mix(r[2] * .8, T, open)); g.restore();
}
function player(p, a, cx, cy, T) {
  const k = T / 50, n = 30, head = clamp(p / .44) * n, full = span(p, .42, .54), bw = 42 / n, a0 = g.globalAlpha;
  g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-54, -54);
  g.fillStyle = 'rgba(12,10,20,.14)'; g.fill(SMARK, 'evenodd');
  g.save(); g.clip(SMARK, 'evenodd'); g.fillStyle = '#0c0a14';
  for (let i = 0; i < n; i++) { const on = ease(head - i); if (on) { const w = bw * mix(.6, 1.06, full); g.fillRect(33.2 + i * bw, 54 - 27 * on, w, 54 * on); } }
  g.restore();
  g.globalAlpha = a0 * (1 - full) * a; g.fillStyle = '#0c0a14'; g.fillRect(33.2 + head * bw - .2, 25, .4, 58);
  if (full >= 1) { g.globalAlpha = a0; g.fill(SMARK, 'evenodd'); } g.restore();
}
function contact() {                                   // Strimo's screen rolls up into the logo
  const { e } = at('contact'), a = S.contact.low + 12, b = S.contact.foot - 12;
  const R = wide ? H * .36 : Math.max(40, Math.min(H * .165, (b - a) / 2.75)), k = R / 70, x = wide ? W * .74 : W / 2, yy = wide ? H * .5 : (a + b) / 2, m = span(e, .08, .78), q = screen();
  g.fillStyle = INK; g.fillRect(0, H * (1 - e), W, H);
  if (m < 1) {
    const f = [mix(q[0], x - R, m), mix(q[1], yy - R, m), mix(q[2], R * 2, m), mix(q[3], R * 2, m)], c = mix(14, R, m);
    g.fillStyle = rgb([12, 10, 20], [255, 85, 53], span(e, .12, .5)); box(...f, c); g.fill(); card(TV[0], f, c, 1 - span(e, .08, .4)); rim(f, c, 1 - span(e, .1, .4), '#0c0a14');
  }
  mark(x, yy, k, m < 1 ? 0 : 1, span(e, .72, 1));
}
function mark(x, yy, k, disc, t) {
  g.save(); g.translate(x, yy); g.scale(k, k);
  g.save(); g.rotate(y / 900); g.strokeStyle = '#f7f3ec'; g.lineWidth = 2; g.globalAlpha = .55 * t; g.setLineDash([4, 10]); g.beginPath(); g.arc(0, 0, 94, 0, 7); g.stroke(); g.restore();
  if (disc) { g.fillStyle = '#ff5535'; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); }
  if (!t) return g.restore(); g.globalAlpha = 1; g.translate(0, -70 * (1 - t)); g.scale(1, t);
  g.save(); g.translate(1, -59); g.rotate(-.489); g.fillStyle = '#14100d'; box(-23, -23, 46, 46, 10); g.fill(); g.restore();
  g.strokeStyle = '#f7f3ec'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -64); g.lineTo(0, -48); g.stroke();
  g.restore();
}

function type() {                                      // letters stretch with the ride
  const t = clamp(y / (S.top.len * .95)), w = mix(wide ? 150 : 135, wide ? 92 : 100, ease(t * 2.6)), i = Math.min(3, (w - 50) / 25 | 0), a = fit[i], b = fit[i + 1], m = mix(a[1], b[1], (w - a[0]) / 25);
  h1.style.fontStretch = w + '%'; const page = document.documentElement.clientWidth, size = 100 * (innerWidth > 820 ? page * .94 : page - 40) / m; h1.style.fontSize = (flat() ? Math.min(size, (h1.parentNode.offsetHeight - 112) / 2.4) : size) + 'px';
  for (const id in S) if (S[id].h) { const target = +S[id].el.dataset.w, k = span(at(id).e, .35, 1); S[id].h.style.fontStretch = mix(100, target, k) + '%'; }
}
function draw() {
  const hu = at('hue-shift'), ne = at('near-miss-runner'), st = at('strimo');
  front.clearRect(0, 0, W, H); g.globalAlpha = 1; g.clearRect(0, 0, W, H); type();
  const co = at('contact').e, start = y < S.top.len * .93; h1.style.visibility = hint.style.visibility = start ? '' : 'hidden';
  if (start) opening(); else if (hu.e < 1) cyber(); if (hu.e > 0 && ne.e < 1) hue(); if (ne.e > 0 && st.e < 1) near(); if (st.e > 0 && co < 1) strimo(); if (co > 0) contact();
  document.body.classList.toggle('ink', st.e > .94 && co < .94);
  for (const a of links) { const q = S[a.hash.slice(1)]; a.style.setProperty('--p', clamp((y - q.top + innerHeight * .4) / (q.len + innerHeight * .4))); }
}
function loop() { const d = scrollY - y; y = calm || Math.abs(d) < .4 ? scrollY : y + d * .16; draw(); if (y !== scrollY || (!calm && y < S.top.len * .3)) requestAnimationFrame(loop); else running = false; }
function kick() { if (!running && W) { running = true; requestAnimationFrame(loop); } }
addEventListener('scroll', kick, { passive: true }); addEventListener('resize', layout);

// ---- Jumping: every part has its own link and opens at its best moment
const spot = { top: 0, 'cyber-dash': .16, 'hue-shift': .1, 'near-miss-runner': .1, strimo: .57, contact: 1 };
let glide = 0;
function jump(id, how) {
  const s = S[id]; if (!s) return; const to = s.top + s.len * spot[id], from = scrollY, t0 = performance.now(), me = ++glide;
  if (calm || how === 'auto') return scrollTo(0, to);
  requestAnimationFrame(function step(t) { if (me !== glide) return; const k = clamp((t - t0) / 1100); scrollTo(0, mix(from, to, k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2)); if (k < 1) requestAnimationFrame(step); });
}
for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => glide++, { passive: true });
const menu = document.querySelector('.menu'), open = v => { document.body.classList.toggle('open-menu', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; document.querySelector('main').inert = v; };
menu.onclick = () => open(!document.body.classList.contains('open-menu'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open-menu')) { open(false); menu.focus(); } });
document.querySelectorAll('header a').forEach(a => a.onclick = e => { e.preventDefault(); const id = a.hash.slice(1); open(false); try { history.pushState(null, '', id === 'top' ? location.pathname : a.hash); } catch {} jump(id, 'smooth'); if (S[id].h) S[id].h.focus({ preventScroll: true }); });
addEventListener('popstate', () => jump(location.hash.slice(1) || 'top', 'auto'));
layout(); document.fonts.ready.then(() => { layout(); if (location.hash) { jump(location.hash.slice(1), 'auto'); y = scrollY; } });
