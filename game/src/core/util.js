'use strict';
// ───────────── 小工具 ─────────────
const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ease = (u) => u * u * (3 - 2 * u);
const isTouch = matchMedia('(pointer: coarse)').matches;
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(seed) {
  const rnd = mulberry32(seed), S = 256, vals = new Float32Array(S * S);
  for (let i = 0; i < vals.length; i++) vals[i] = rnd();
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = f(x - xi), yf = f(y - yi);
    const x0 = xi & 255, y0 = yi & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
    return lerp(lerp(vals[y0 * S + x0], vals[y0 * S + x1], xf), lerp(vals[y1 * S + x0], vals[y1 * S + x1], xf), yf);
  };
}
const store = {
  get(k, f) { try { const v = localStorage.getItem('lolo-isles:' + k); return v === null ? f : JSON.parse(v); } catch (e) { return f; } },
  set(k, v) { try { localStorage.setItem('lolo-isles:' + k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } },
};
function toast(msg, icon = '') {
  const el = document.createElement('div');
  el.className = 't'; el.textContent = msg;
  if (icon) el.insertAdjacentHTML('afterbegin', icon + ' ');   // icon 只接受程式內建的圖示字串，不放使用者輸入
  $('toast').appendChild(el);
  while ($('toast').children.length > 2) $('toast').firstChild.remove();
  setTimeout(() => el.classList.add('out'), 2400);
  setTimeout(() => el.remove(), 2900);
}

