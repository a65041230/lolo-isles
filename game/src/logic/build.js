// ───────────── 場景七：方塊建築師（照著 3D 模型或正面／側面／上面的圖，把方塊堆進 3×3 格子）─────────────
// 練「空間推理」：階段 1 可以轉動鏡頭直接照著堆（最容易）；
// 階段 2 只給正面＋側面兩張圖；階段 3 給正面、側面、上面三張圖——沒有 3D 模型可以轉，要自己在腦中拼出形狀（最難）。
// 用「高度格」簡化：每格只能往上疊方塊，不會有懸空，所以用一個 3×3 的高度表就能決定整個形狀。
const BUILD_MAXH = { '5-6': 2, '7-8': 3, '9-10': 3 };
const BUILD_EMPTY = { '5-6': 0.1, '7-8': 0.22, '9-10': 0.32 };   // 隨機留空的機率，年紀大一點的留白更多，要多想一下
function genHeights(maxH, emptyP) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const h = [0, 1, 2].map(() => [0, 1, 2].map(() => (Math.random() < emptyP ? 0 : randInt(1, maxH))));
    const flat = h.flat(), filled = flat.filter((v) => v > 0).length;
    if (filled >= 3 && new Set(flat).size > 1) return h;
  }
  return [[1, 0, 1], [0, 2, 0], [1, 0, 1]];
}
const heightsEq = (a, b) => a.every((row, z) => row.every((v, x) => v === b[z][x]));
const colProfile = (h) => [0, 1, 2].map((x) => Math.max(h[0][x], h[1][x], h[2][x]));
const rowProfile = (h) => [0, 1, 2].map((z) => Math.max(h[z][0], h[z][1], h[z][2]));
const footprint = (h) => h.map((row) => row.map((v) => v > 0));
const footprintEq = (a, b) => a.every((row, z) => row.every((v, x) => v === b[z][x]));
const profilesEq = (h, t) => colProfile(h).every((v, i) => v === colProfile(t)[i]) && rowProfile(h).every((v, i) => v === rowProfile(t)[i]);
// 從上面看順時針轉 90°（格子沒有標哪邊是正面，孩子轉個方向堆也是同一個形狀）
const rotateHeights = (h) => [0, 1, 2].map((z) => [0, 1, 2].map((x) => h[2 - x][z]));
// 判定：孩子堆的形狀轉 0°／90°／180°／270° 之中，只要有一個方向符合就算對。
// 鏡像（左右顛倒）不算：那是不同的形狀，就像左手和右手。
function buildMatches(h, target, stage) {
  const ok = (a) => stage === 1 ? heightsEq(a, target)
    : stage === 2 ? profilesEq(a, target)
    : profilesEq(a, target) && footprintEq(footprint(a), footprint(target));
  for (let k = 0; k < 4; k++, h = rotateHeights(h)) if (ok(h)) return true;
  return false;
}
function profileSVG(vals, maxH) {
  const cell = 20, gap = 3, w = 3 * cell, hgt = maxH * cell;
  let rects = '';
  for (let x = 0; x < 3; x++) for (let y = 0; y < maxH; y++) {
    const on = maxH - y <= vals[x];
    rects += `<rect x="${x * cell + gap / 2}" y="${y * cell + gap / 2}" width="${cell - gap}" height="${cell - gap}" rx="4" fill="${on ? '#b07a3e' : 'none'}" stroke="${on ? 'none' : 'rgba(29,43,68,.18)'}" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${w * 1.6}" height="${hgt * 1.6}" aria-hidden="true">${rects}</svg>`;
}
function footprintSVG(fp) {
  const cell = 20, gap = 3, size = 3 * cell;
  let rects = '';
  for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) {
    const on = fp[z][x];
    rects += `<rect x="${x * cell + gap / 2}" y="${z * cell + gap / 2}" width="${cell - gap}" height="${cell - gap}" rx="4" fill="${on ? '#6a4420' : 'none'}" stroke="${on ? 'none' : 'rgba(29,43,68,.18)'}" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size * 1.6}" height="${size * 1.6}" aria-hidden="true">${rects}</svg>`;
}
