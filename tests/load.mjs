// 測試用的載入工具：把 game/src 裡指定的原始檔串起來，放進 Node 的 vm 沙盒執行，
// 再把要測的名字取出來。不用改遊戲程式（頂層的 const 不會掛到全域，所以在最後接一行把名字回傳）。
// 需要 THREE 或畫面的程式不在這裡測（那部分用 Playwright）；沙盒只給最小的假物件。
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = new URL('../game/src/', import.meta.url);

export function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m),
  };
}

export function load(files, names, globals = {}) {
  const logs = { info: [], error: [] };
  const sandbox = {
    console: { info: (...a) => logs.info.push(a.join(' ')), error: (...a) => logs.error.push(a.join(' ')), log() {}, warn() {} },
    matchMedia: () => ({ matches: false }),
    document: { getElementById: () => null, querySelector: () => ({}), createElement: () => ({}) },
    localStorage: fakeStorage(),
    ...globals,
  };
  const code = files.map((f) => readFileSync(new URL(f, SRC), 'utf8')).join('') + `\n;({ ${names.join(', ')} })`;
  const out = vm.runInContext(code, vm.createContext(sandbox), { filename: files.join(' + ') });
  return { ...out, logs };
}

// 沙盒裡的陣列、物件屬於另一個 realm，deepStrictEqual 會因為原型不同而判錯，先轉成一般的資料
export const plain = (v) => JSON.parse(JSON.stringify(v));
export const sortedSet = (s) => [...s].sort();
