// 今日任務：同一天、同一位孩子抽到的遊戲固定（重新整理不會變），而且是 3 個不同的遊戲。
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeStorage, plain } from './load.mjs';

const FILES = ['core/util.js', 'core/save.js', 'core/catalog.js', 'core/daily.js'];
// daily.js 的場景表會用到各遊戲物件；這裡不測場景，給空物件就好
const SCENE_STUBS = Object.fromEntries(
  ['Hub', 'Code', 'Memory', 'Pattern', 'GoNoGo', 'Shadow', 'BlockGame', 'ScaleGame'].map((n) => [n, {}]));

function picksFor(kidId) {
  const root = { v: 3, kids: [{ id: kidId, name: '小朋友', age: '7-8', prog: {} }], current: kidId, settings: {} };
  const localStorage = fakeStorage({ 'lolo-isles:root': JSON.stringify(root) });
  const { dailyMission, READY, DAILY_N } = load(FILES, ['dailyMission', 'READY', 'DAILY_N'], { localStorage, ...SCENE_STUBS });
  return { picks: plain(dailyMission()), ready: plain(READY), n: DAILY_N };
}

test('同一天、同一位孩子：重新開啟後抽到一樣的遊戲', () => {
  assert.deepEqual(picksFor('kid-a').picks, picksFor('kid-a').picks);
});

test('抽到 3 個不同、而且已經可以玩的遊戲', () => {
  for (const id of ['kid-a', 'kid-b', 'kid-c', 'k9']) {
    const { picks, ready, n } = picksFor(id);
    assert.equal(n, 3);
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks).size, 3);
    for (const p of picks) assert.ok(ready.includes(p), `${p} 不在可以玩的遊戲裡`);
  }
});
