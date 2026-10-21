// 存檔：舊存檔少了欄位時，用預設值補齊，原本的進度不會被蓋掉。
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeStorage, plain } from './load.mjs';

const FILES = ['core/util.js', 'core/save.js'];

test('沒有存檔：用預設值（第 3 版、還沒建立孩子）', () => {
  const { Save } = load(FILES, ['Save']);
  assert.equal(Save.root.v, 3);
  assert.equal(Save.root.kids.length, 0);
  assert.equal(Save.s.sound, true);
});

test('舊存檔少了欄位：補上預設值，原本的值保留', () => {
  const old = {
    v: 3, setupDone: true, pin: 'x', kids: [{ id: 'k1', name: '小明', age: '9-10', buddy: 'cat',
      prog: { shells: 42, code: { stars: { 0: 3 } }, pattern: { level: 7 } } }],   // 少了 build、story、daily…
    current: 'k1',
    settings: { sound: false },                                                     // 少了 voice、shadows…
  };
  const localStorage = fakeStorage({ 'lolo-isles:root': JSON.stringify(old) });
  const { Save } = load(FILES, ['Save'], { localStorage });
  assert.equal(Save.root.plusPreview, false, '根層少的欄位補上');
  assert.equal(Save.s.sound, false, '原本關掉的聲音保持關掉');
  assert.equal(Save.s.voice, true);
  assert.equal(Save.s.shadows, true);
  assert.equal(Save.d.shells, 42);
  assert.deepEqual(plain(Save.d.code.stars), { 0: 3 });
  assert.equal(Save.d.pattern.level, 7, '原本的難度保留');
  assert.equal(Save.d.pattern.best, 5, '少的子欄位用這個年齡層的預設');
  assert.deepEqual(plain(Save.d.build), { best: 0, rounds: 0, avgTries: 0 });
  assert.deepEqual(plain(Save.d.story.lit), []);
  assert.ok(Save.d.daily.date, '今日任務換成今天');
});
