// ───────────── 場景二：程式船長 ─────────────
// 地圖符號：> v < ^ 小船起點（面向右、下、左、上）、G 燈塔、# 礁石、. 海面
// slots = 指令格數上限；第 2 階段的格數故意比「一張一張排」少，要用「重複」才排得下
const LEVELS = [
  { stage: 1, slots: 6, hint: '按「前進」三次，開到燈塔！', map: ['.....', '.....', '>..G.', '.....', '.....'] },
  { stage: 1, slots: 8, hint: '先往前開，再轉個彎。', map: ['.....', '...G.', '.....', '>....', '.....'] },
  { stage: 1, slots: 9, hint: '小心礁石！繞過去。', map: ['>.#..', '.....', '.....', '..G..', '.....'] },
  { stage: 1, slots: 9, hint: '左轉、右轉是「小船自己」的左右喔。', map: ['.....', '.#G..', '.#...', '.#...', '^....'] },
  { stage: 1, slots: 12, hint: '找一條最短的路。', map: ['>..#.', '.#...', '.#.#.', '...#G', '.....'] },
  { stage: 1, slots: 12, hint: '有一條秘密捷徑！', map: ['......', '.####.', '.#G...', '.#.##.', '.#....', '>.....'] },
  { stage: 2, slots: 3, hint: '用「重複」：一張卡可以做好幾次！', map: ['......', '......', '>....G', '......'] },
  { stage: 2, slots: 6, hint: '兩段長長的路，都可以用重複。', map: ['>.....', '......', '......', '......', '......', '.....G'] },
  { stage: 2, slots: 8, hint: '先數一數要走幾格。', map: ['>.....', '.....#', '#.....', '......', '......', '.....G'] },
  { stage: 2, slots: 15, hint: '彎彎曲曲的水道。', map: ['>....', '####.', '.....', '.####', '....G'] },
  { stage: 2, slots: 15, hint: '往下、往右、再往上。', map: ['v.#...', '..#...', '..#.#.', '..#.#.', '....#G'] },
  { stage: 2, slots: 21, hint: '最後一關：大迷宮！', map: ['>.....', '#####.', '......', '.#####', '......', '#####.', 'G.....'] },
];
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // 東、南、西、北
function parseLevel(L) {
  const rows = L.map, h = rows.length, w = rows[0].length, rock = new Set();
  let start = null, goal = null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = rows[j][i];
    if (c === '#') rock.add(i + ',' + j);
    if (c === 'G') goal = { i, j };
    if ('>v<^'.includes(c)) start = { i, j, d: '>v<^'.indexOf(c) };
  }
  return { w, h, start, goal, rock };
}
const freeCell = (P, i, j) => i >= 0 && j >= 0 && i < P.w && j < P.h && !P.rock.has(i + ',' + j);
// 解題器：用廣度優先搜尋找最短的指令（之後 AI 出題時，用它自動檢查題目解不解得開）
function solve(P) {
  const key = (s) => s.i + ',' + s.j + ',' + s.d, seen = new Set([key(P.start)]), q = [[P.start, '']];
  while (q.length) {
    const [s, path] = q.shift();
    if (s.i === P.goal.i && s.j === P.goal.j) return path;
    const nexts = [['L', { i: s.i, j: s.j, d: (s.d + 3) % 4 }], ['R', { i: s.i, j: s.j, d: (s.d + 1) % 4 }]];
    const ni = s.i + DIRS[s.d][0], nj = s.j + DIRS[s.d][1];
    if (freeCell(P, ni, nj)) nexts.unshift(['F', { i: ni, j: nj, d: s.d }]);
    for (const [c, n] of nexts) { const k = key(n); if (!seen.has(k)) { seen.add(k); q.push([n, path + c]); } }
  }
  return null;
}
// 把連續一樣的指令用「重複」壓縮，算出最少要幾張卡
function compressedLength(path) {
  let n = 0;
  for (let k = 0; k < path.length;) { let r = 1; while (path[k + r] === path[k] && r < 6) r++; n += r >= 2 ? 2 : 1; k += r; }
  return n;
}
for (const L of LEVELS) {
  const P = parseLevel(L), path = solve(P);
  L.best = path ? (L.stage === 1 ? path.length : compressedLength(path)) : Infinity;
  if (!path || L.best > L.slots) console.error('關卡設計有問題', L, path);
}
console.info(`程式船長：${LEVELS.length} 關都檢查過，${LEVELS.every((L) => L.best <= L.slots) ? '全部解得開' : '有關卡解不開'}`);

