// 方塊建築師：正面、右側面輪廓的方向；轉 90°／180°／270° 判對、鏡像判錯（CODE-REVIEW M10）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, plain } from './load.mjs';

const { colProfile, rowProfile, rotateHeights, buildMatches } = load(
  ['core/util.js', 'logic/build.js'], ['colProfile', 'rowProfile', 'rotateHeights', 'buildMatches']);

// 高度表 h[z][x]：x 往右；z＝2 是最靠近鏡頭的一排（正面）。
const tower = [[0, 0, 0], [0, 0, 0], [0, 0, 3]];   // 右前角疊 3 個

test('正面輪廓：由左到右是 x＝0、1、2', () => {
  assert.deepEqual(plain(colProfile(tower)), [0, 0, 3]);
});

test('右側面輪廓：從右邊看，正面那排在畫面左邊（1.0d 修正後的方向）', () => {
  assert.deepEqual(plain(rowProfile(tower).slice().reverse()), [3, 0, 0]);
  // 畫面上的右側面圖要用「反過來的」rowProfile；這行改掉的話，題目的圖會左右顛倒
  const scene = readFileSync(new URL('../game/src/games/build.js', import.meta.url), 'utf8');
  assert.match(scene, /side = rowProfile\(this\.target\)\.slice\(\)\.reverse\(\)/);
});

// Z 形（鏡像是 S 形，轉幾次都不會變成 Z 形）
const zShape = [[1, 2, 0], [0, 1, 3], [0, 0, 0]];
const mirror = (h) => h.map((row) => row.slice().reverse());

for (const stage of [1, 2, 3]) {
  test(`第 ${stage} 階段：轉 0°／90°／180°／270° 都算對`, () => {
    let h = zShape;
    for (let k = 0; k < 4; k++, h = rotateHeights(h)) assert.ok(buildMatches(h, zShape, stage), `轉 ${k * 90}° 判錯了`);
  });
}

for (const stage of [1, 3]) {
  test(`第 ${stage} 階段：鏡像（左右顛倒）不算對`, () => {
    assert.ok(!buildMatches(mirror(zShape), zShape, stage));
  });
}

test('轉 4 次 90° 會回到原樣', () => {
  let h = zShape;
  for (let k = 0; k < 4; k++) h = rotateHeights(h);
  assert.deepEqual(plain(h), zShape);
});
