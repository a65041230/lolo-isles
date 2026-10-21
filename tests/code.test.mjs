// 程式船長：12 關都解得開，而且遊戲算的「最少張數」和精確算法一致（CODE-REVIEW L9）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { LEVELS, DIRS, parseLevel, freeCell, logs } = load(
  ['core/util.js', 'logic/code.js'], ['LEVELS', 'DIRS', 'parseLevel', 'freeCell']);

// 精確算法：一步可以是「一張卡」（花 1 張），或「重複×n＋一張卡」（花 2 張，n＝2～6，和遊戲一樣最多 6）。
// 用依花費分層的廣度優先搜尋，找到達燈塔的最少張數。
function exactMinCards(P, allowRepeat) {
  const key = (s) => `${s.i},${s.j},${s.d}`;
  const step = (s, c) => {
    if (c === 'L') return { ...s, d: (s.d + 3) % 4 };
    if (c === 'R') return { ...s, d: (s.d + 1) % 4 };
    const ni = s.i + DIRS[s.d][0], nj = s.j + DIRS[s.d][1];
    return freeCell(P, ni, nj) ? { i: ni, j: nj, d: s.d } : null;   // 撞到礁石或出界：這張卡不能這樣用
  };
  const best = new Map([[key(P.start), 0]]);
  const layers = [[P.start]];   // layers[c]＝花 c 張卡可以到的狀態
  for (let cost = 0; cost < 64; cost++) {
    for (const s of layers[cost] || []) {
      if (best.get(key(s)) !== cost) continue;
      if (s.i === P.goal.i && s.j === P.goal.j) return cost;
      const moves = [];
      for (const c of 'FLR') {
        const n1 = step(s, c);
        if (n1) moves.push([n1, 1]);
        if (!allowRepeat) continue;
        let cur = n1;
        for (let n = 2; n <= 6 && cur; n++) { cur = step(cur, c); if (cur) moves.push([cur, 2]); }
      }
      for (const [n, c] of moves) {
        const k = key(n), nc = cost + c;
        if (!best.has(k) || best.get(k) > nc) { best.set(k, nc); (layers[nc] ||= []).push(n); }
      }
    }
  }
  return Infinity;
}

test('12 關載入時沒有回報「關卡設計有問題」', () => {
  assert.equal(LEVELS.length, 12);
  assert.deepEqual(logs.error, []);
});

test('每一關都解得開，而且最少張數不超過指令格數', () => {
  for (const [n, L] of LEVELS.entries()) {
    assert.ok(Number.isFinite(L.best), `第 ${n + 1} 關解不開`);
    assert.ok(L.best <= L.slots, `第 ${n + 1} 關最少要 ${L.best} 張，但只有 ${L.slots} 格`);
  }
});

test('遊戲算的最少張數＝精確算法（第 1 階段沒有重複卡）', () => {
  for (const [n, L] of LEVELS.entries()) {
    const exact = exactMinCards(parseLevel(L), L.stage >= 2);
    assert.equal(L.best, exact, `第 ${n + 1} 關：遊戲算 ${L.best}，精確是 ${exact}`);
  }
});
