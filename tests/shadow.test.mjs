// 影子偵探：投影方向用固定的積木驗證；隨機出題的積木相連、在範圍內，選項 3 個不重複。
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, sortedSet } from './load.mjs';

const { projectShadow, genShadowCells, shadowOptions, rotateCellsY, setEq } = load(
  ['core/util.js', 'logic/shadow.js'], ['projectShadow', 'genShadowCells', 'shadowOptions', 'rotateCellsY', 'setEq']);

// 格子是「欄,列」，列 0 在最上面。積木座標 x 往右、y 往上、z 往前（朝向正面的人）。
test('正面：從前面看，右邊的積木在右欄、高的在上面', () => {
  assert.deepEqual(sortedSet(projectShadow([[1, 0, 0]], 'front')), ['2,2']);
  assert.deepEqual(sortedSet(projectShadow([[-1, 2, 1]], 'front')), ['0,0']);
});

test('右邊：從右邊看，前面的積木在畫面左邊（左右和正面相反）', () => {
  assert.deepEqual(sortedSet(projectShadow([[0, 0, 1]], 'side')), ['0,2']);
  assert.deepEqual(sortedSet(projectShadow([[0, 0, -1]], 'side')), ['2,2']);
  assert.deepEqual(sortedSet(projectShadow([[1, 1, 0]], 'side')), ['1,1'], '左右位置（x）從右邊看不出來');
});

test('上面：從上往下看，正面在下方', () => {
  assert.deepEqual(sortedSet(projectShadow([[0, 0, 1]], 'top')), ['1,2']);
  assert.deepEqual(sortedSet(projectShadow([[1, 2, -1]], 'top')), ['2,0'], '高度從上面看不出來');
});

test('轉 4 次 90° 會回到原樣', () => {
  const cells = [[0, 0, 0], [1, 0, 0], [1, 1, -1]];
  assert.deepEqual(JSON.parse(JSON.stringify(rotateCellsY(cells, 4))), cells);
});

test('隨機積木：數量對、彼此相連、在 3×3×3 範圍內；選項 3 個不重複且包含答案', () => {
  for (let n = 3; n <= 6; n++) for (let k = 0; k < 100; k++) {
    const cells = genShadowCells(n);
    assert.equal(cells.length, n);
    for (const [x, y, z] of cells) assert.ok(x >= -1 && x <= 1 && y >= 0 && y <= 2 && z >= -1 && z <= 1);
    const seen = new Set(['0,0,0']), stack = [cells[0]];
    while (stack.length) {
      const [x, y, z] = stack.pop();
      for (const c of cells) {
        const d = Math.abs(c[0] - x) + Math.abs(c[1] - y) + Math.abs(c[2] - z);
        if (d === 1 && !seen.has(c.join())) { seen.add(c.join()); stack.push(c); }
      }
    }
    assert.equal(seen.size, n, '積木要彼此相連');
    const correct = projectShadow(cells, 'front'), opts = shadowOptions(correct);
    assert.equal(opts.length, 3);
    assert.equal(opts.filter((o) => setEq(o, correct)).length, 1);
    for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) assert.ok(!setEq(opts[a], opts[b]));
  }
});
