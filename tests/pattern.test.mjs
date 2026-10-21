// 規律工廠：9 種難度各出 200 題，答案一定在選項裡，3 個選項互不相同。
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { genPattern, sameItem } = load(['core/util.js', 'logic/pattern.js'], ['genPattern', 'sameItem']);

for (let level = 1; level <= 9; level++) {
  test(`難度 ${level}：200 題的答案都在選項裡、選項不重複`, () => {
    for (let k = 0; k < 200; k++) {
      const { seq, answer, options } = genPattern(level);
      assert.equal(seq.length, level >= 6 ? 6 : 5);
      assert.equal(options.length, 3, '要有 3 個選項');
      assert.equal(options.filter((o) => sameItem(o, answer)).length, 1, '答案剛好出現一次');
      for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
        assert.ok(!sameItem(options[a], options[b]), `選項 ${a} 和 ${b} 一樣`);
      }
    }
  });
}
