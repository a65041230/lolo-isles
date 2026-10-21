// ───────────── 場景四：規律工廠 ─────────────
const COLORS = { red: '#ff5a5a', yellow: '#ffd23f', blue: '#3a8fff', green: '#4cc35a' };
const COLOR_KEYS = Object.keys(COLORS), SHAPES = ['cube', 'ball', 'cone', 'can'], SIZES = [0.62, 0.82, 1.04];
// 色弱友善：3D 物體本身也貼上跟 2D 選項一樣的顏色記號（一律面向鏡頭），不是只有選項按鈕看得到記號
const COLOR_BADGE_TEX = {};
function colorBadgeTexture(colorKey) {
  if (COLOR_BADGE_TEX[colorKey]) return COLOR_BADGE_TEX[colorKey];
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.stroke();
  ctx.fillStyle = COLORS[colorKey]; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(COLOR_MARK[colorKey], 32, 35);
  return (COLOR_BADGE_TEX[colorKey] = new THREE.CanvasTexture(cv));
}
function addColorBadge(obj, colorKey, y = 0.5) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: colorBadgeTexture(colorKey), depthTest: false }));
  sp.scale.set(0.26, 0.26, 1); sp.position.set(0, y, 0);
  obj.add(sp);
  return sp;
}
const COLOR_NAME = { red: '紅', yellow: '黃', blue: '藍', green: '綠' }, SHAPE_NAME = { cube: '方塊', ball: '球', cone: '三角錐', can: '圓柱' };
// 色弱友善：形狀已經能分辨「形狀」這個屬性，但「顏色」本身（尤其紅／綠）不能只靠色相分辨，
// 每種顏色另外配一個固定的小記號，玩久了孩子會記住「記號＝顏色」，不用只看色相
const COLOR_MARK = { red: '●', yellow: '▲', blue: '■', green: '◆' };
const sameItem = (a, b) => a.shape === b.shape && a.color === b.color && a.size === b.size;
// 題型由簡單到難：顏色交替 → 形狀交替 → AAB → ABB → ABC → AABB → 大小變化 → 兩種屬性一起變
function genPattern(level) {
  const pc = shuffle(COLOR_KEYS), ps = shuffle(SHAPES), base = { shape: ps[0], color: pc[0], size: 1 };
  const T = {
    1: (k) => ({ ...base, color: pc[k % 2] }),
    2: (k) => ({ ...base, shape: ps[k % 2] }),
    3: (k) => ({ ...base, color: pc[[0, 0, 1][k % 3]] }),
    4: (k) => ({ ...base, shape: ps[[0, 1, 1][k % 3]] }),
    5: (k) => ({ ...base, color: pc[k % 3] }),
    6: (k) => ({ ...base, shape: ps[[0, 0, 1, 1][k % 4]] }),
    7: (k) => ({ ...base, size: k % 3 }),
    8: (k) => ({ ...base, color: pc[k % 3], shape: ps[k % 3] }),
    9: (k) => ({ ...base, color: pc[k % 2], shape: ps[k % 3] }),
  }[level];
  const shown = level >= 6 ? 6 : 5, seq = Array.from({ length: shown }, (_, k) => T(k)), answer = T(shown);
  // 干擾選項：只改答案的一個地方，讓孩子要真的看出規律
  const cands = [];
  for (const c of COLOR_KEYS) cands.push({ ...answer, color: c });
  for (const s of SHAPES) cands.push({ ...answer, shape: s });
  for (let z = 0; z < 3; z++) cands.push({ ...answer, size: z });
  for (let k = 0; k < 12; k++) cands.push(T(k));
  const inSeq = (it) => seq.some((s) => sameItem(s, it));
  const pool = shuffle(cands.filter((c) => !sameItem(c, answer))).sort((a, b) => (inSeq(b) ? 1 : 0) - (inSeq(a) ? 1 : 0));
  const opts = [answer];
  for (const c of pool) { if (opts.length >= 3) break; if (!opts.some((o) => sameItem(o, c))) opts.push(c); }
  return { seq, answer, options: shuffle(opts) };
}
function itemGeo(shape) {
  if (shape === 'cube') return boxGeo(0.62);
  if (shape === 'ball') return BOX.ball || (BOX.ball = new THREE.IcosahedronGeometry(0.38, 1));
  if (shape === 'cone') return BOX.cone || (BOX.cone = new THREE.ConeGeometry(0.4, 0.72, 6));
  return BOX.can || (BOX.can = new THREE.CylinderGeometry(0.32, 0.32, 0.66, 10));
}
function itemSVG(it) {
  const s = [26, 34, 44][it.size], c = COLORS[it.color], dark = 'rgba(0,0,0,.18)', hi = 'rgba(255,255,255,.45)';
  const body = {
    cube: `<rect x="${32 - s}" y="${32 - s + 6}" width="${s * 2 - 6}" height="${s * 2 - 6}" rx="4" fill="${c}"/><path d="M${32 - s} ${32 - s + 6} L${32 - s + 6} ${32 - s} H${32 + s} V${32 + s - 6} L${32 + s - 6} ${32 + s}" fill="none" stroke="${dark}" stroke-width="2"/><rect x="${32 - s + 4}" y="${32 - s + 10}" width="${s * 0.6}" height="${s * 0.35}" rx="3" fill="${hi}"/>`,
    ball: `<circle cx="32" cy="34" r="${s}" fill="${c}"/><circle cx="${32 - s * 0.35}" cy="${34 - s * 0.35}" r="${s * 0.28}" fill="${hi}"/>`,
    cone: `<path d="M32 ${34 - s * 1.05} L${32 + s} ${34 + s * 0.85} H${32 - s} Z" fill="${c}" stroke-linejoin="round"/><path d="M32 ${34 - s * 1.05} L${32 - s * 0.35} ${34 + s * 0.85}" stroke="${hi}" stroke-width="4"/>`,
    can: `<rect x="${32 - s * 0.8}" y="${34 - s * 0.8}" width="${s * 1.6}" height="${s * 1.7}" rx="3" fill="${c}"/><ellipse cx="32" cy="${34 - s * 0.8}" rx="${s * 0.8}" ry="${s * 0.3}" fill="${hi}"/>`,
  }[it.shape];
  const mark = `<circle cx="-2" cy="-2" r="11" fill="#fff" stroke="rgba(0,0,0,.15)" stroke-width="1.5"/><text x="-2" y="2" font-size="13" text-anchor="middle" fill="${c}" font-weight="700">${COLOR_MARK[it.color]}</text>`;
  return `<svg viewBox="-12 -12 88 88" width="78" height="78" aria-hidden="true">${body}${mark}</svg>`;
}
