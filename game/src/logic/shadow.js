// ───────────── 場景六：影子偵探（手電筒照積木，從正面／側面／上面的影子剪影選出正確的）─────────────
// 練「換角度思考」（空間推理）：可以拖曳轉動積木，從不同角度比較，再選出跟影子一樣的那個。
// 影子是用積木的座標直接算出來的，不是真的算光影：
//   正面＝從 +z 往回看（左右是 x）；右邊＝從 +x 往回看（畫面右邊是 -z，所以左右要反過來）；上面＝從上往下看、正面在下方。
// 場景裡有 3×3 地板格子和「👀 從這邊看」的標記，對應選項的 3×3 格子，孩子才知道從哪邊看、影子落在哪一格。
// 9～10 歲：積木會先被轉過，而且只能小角度轉動鏡頭，逼孩子多想一下，不能直接轉到正面對著看。
function genShadowCells(n) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const cells = [[0, 0, 0]];
    const has = (c) => cells.some((x) => x[0] === c[0] && x[1] === c[1] && x[2] === c[2]);
    let ok = true;
    while (cells.length < n) {
      const base = pick(cells), dirs = shuffle([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
      let added = false;
      for (const d of dirs) {
        const nc = [base[0] + d[0], base[1] + d[1], base[2] + d[2]];
        if (nc[0] < -1 || nc[0] > 1 || nc[1] < 0 || nc[1] > 2 || nc[2] < -1 || nc[2] > 1 || has(nc)) continue;
        cells.push(nc); added = true; break;
      }
      if (!added) { ok = false; break; }
    }
    if (ok) return cells;
  }
  return [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
}
function rotateCellsY(cells, k) { let c = cells; for (let i = 0; i < k; i++) c = c.map(([x, y, z]) => [z, y, -x]); return c; }
function projectShadow(cells, view) {
  const set = new Set();
  for (const [x, y, z] of cells) {
    const [col, row] = view === 'front' ? [x + 1, 2 - y] : view === 'side' ? [1 - z, 2 - y] : [x + 1, z + 1];
    set.add(col + ',' + row);
  }
  return set;
}
const setEq = (a, b) => a.size === b.size && [...a].every((v) => b.has(v));
function mutateShadow(correct) {
  for (let t = 0; t < 30; t++) {
    const m = new Set(correct), k = randInt(0, 2) + ',' + randInt(0, 2);
    if (m.has(k)) m.delete(k); else m.add(k);
    if (m.size > 0 && !setEq(m, correct)) return m;
  }
  return new Set(correct);
}
function shadowOptions(correct) {
  const opts = [correct];
  for (let tries = 0; tries < 40 && opts.length < 3; tries++) {
    const m = mutateShadow(correct);
    if (!opts.some((o) => setEq(o, m))) opts.push(m);
  }
  while (opts.length < 3) opts.push(mutateShadow(correct));
  return shuffle(opts);
}
function silhouetteSVG(set) {
  const cell = 22, gap = 3, n = 3, size = n * cell;
  let rects = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const on = set.has(c + ',' + r);
    rects += `<rect x="${c * cell + gap / 2}" y="${r * cell + gap / 2}" width="${cell - gap}" height="${cell - gap}" rx="4" fill="${on ? '#1d2b44' : 'none'}" stroke="${on ? 'none' : 'rgba(29,43,68,.18)'}" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="72" height="72" aria-hidden="true">${rects}</svg>`;
}
