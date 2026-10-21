// ───────────── 存檔：只存在這台裝置 ─────────────
// 結構：root（全家共用：設定、家長密碼、孩子名單）→ 每位孩子各自的 prog（貝殼、進度、今日任務）
// 孩子資料只有「暱稱 + 年齡層 + 夥伴動物」，不收真名、照片、生日
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const AGES = { '5-6': '5～6 歲', '7-8': '7～8 歲', '9-10': '9～10 歲' };
const START_PATTERN = { '5-6': 1, '7-8': 3, '9-10': 5 };     // 規律工廠依年齡決定起始難度
// 沒有薩摩耶的 emoji（🐶 不是白色、🐩 是貴賓狗），所以自己畫：白色蓬毛、立耳、微笑吐舌；大小跟著字級（1em）
const SAM_ICON = '<svg class="emo" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">'
  + '<g fill="#a99d88" stroke="#a99d88" stroke-width="4" stroke-linejoin="round"><path d="M13 28 L17 5 L31 18 Z"/><path d="M51 28 L47 5 L33 18 Z"/>'
  + '<circle cx="12" cy="40" r="9"/><circle cx="52" cy="40" r="9"/><circle cx="18" cy="50" r="9"/><circle cx="46" cy="50" r="9"/><circle cx="32" cy="54" r="10"/><ellipse cx="32" cy="34" rx="20" ry="18"/></g>'
  + '<g fill="#fff"><path d="M13 28 L17 5 L31 18 Z"/><path d="M51 28 L47 5 L33 18 Z"/>'
  + '<circle cx="12" cy="40" r="9"/><circle cx="52" cy="40" r="9"/><circle cx="18" cy="50" r="9"/><circle cx="46" cy="50" r="9"/><circle cx="32" cy="54" r="10"/><ellipse cx="32" cy="34" rx="20" ry="18"/></g>'
  + '<path d="M18 11 L20 21 L26 18 Z M46 11 L44 21 L38 18 Z" fill="#f4c6c6"/>'
  + '<circle cx="18" cy="41" r="3.2" fill="#ffb3c1" opacity="0.6"/><circle cx="46" cy="41" r="3.2" fill="#ffb3c1" opacity="0.6"/>'
  + '<ellipse cx="24" cy="32" rx="2.6" ry="3" fill="#2b2222"/><ellipse cx="40" cy="32" rx="2.6" ry="3" fill="#2b2222"/>'
  + '<circle cx="24.9" cy="31" r="0.9" fill="#fff"/><circle cx="40.9" cy="31" r="0.9" fill="#fff"/>'
  + '<ellipse cx="32" cy="39.5" rx="3.6" ry="2.6" fill="#2b2222"/>'
  + '<path d="M29 46.4 Q32 53 35 46.4 Z" fill="#ff8fa3"/><path d="M26 43.5 Q32 50 38 43.5" fill="none" stroke="#2b2222" stroke-width="2" stroke-linecap="round"/></svg>';
const BUDDIES = { cat: ['🐱', '貓咪'], fox: ['🦊', '狐狸'], sam: [SAM_ICON, '薩摩耶'], turtle: ['🐢', '海龜'] };   // [0] 是 HTML，要用 innerHTML 顯示
document.querySelector('#pads .pad-3').innerHTML = SAM_ICON;   // 記憶小島的薩摩耶按鈕
// 小島的主角：老海龜「洛洛」。名字來自洛書（傳說大禹治水時，烏龜背上有九宮格圖案），龜殼上是 3×3 點點花紋。
// 從上面看的樣子：頭在上、龜殼中間九個點、白眉毛
const LOLO_ICON = '<svg class="emo" viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true">'
  + '<g fill="#8fc96c"><ellipse cx="13" cy="27" rx="6" ry="4.5"/><ellipse cx="51" cy="27" rx="6" ry="4.5"/><ellipse cx="14" cy="50" rx="6" ry="4.5"/><ellipse cx="50" cy="50" rx="6" ry="4.5"/></g>'
  + '<circle cx="32" cy="12" r="9" fill="#9ccf78"/><circle cx="28.5" cy="11" r="1.6" fill="#1a1412"/><circle cx="35.5" cy="11" r="1.6" fill="#1a1412"/>'
  + '<path d="M25.5 7.5 L30 8.5 M38.5 7.5 L34 8.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'
  + '<ellipse cx="32" cy="38" rx="22" ry="19" fill="#3f7a3a"/><ellipse cx="32" cy="38" rx="17.5" ry="15" fill="#5e9c45"/>'
  + '<g fill="#fff0b8">' + [22, 32, 42].flatMap((x) => [29, 38, 47].map((y) => `<circle cx="${x}" cy="${y}" r="2.8"/>`)).join('') + '</g></svg>';
const KID_PROG = (age = '7-8') => ({
  shells: 0,
  code: { stars: {} },                                      // 每關最好的星星數
  memory: { best: 0, reverseBest: 0, soundBest: 0 },        // 記得最長幾個
  pattern: { level: START_PATTERN[age] || 1, best: START_PATTERN[age] || 1 },
  gonogo: { best: 0, rounds: 0, hist: [] },                // 最好的正確率（%）；hist＝最近 20 局：{ d 日期, go 按到率%, stop 忍住率%, rt 平均反應毫秒, sd 反應起伏毫秒 }
  shadow: { best: 0, rounds: 0, avgRotations: 0 },          // 8 題裡答對幾題、平均轉動次數
  build: { best: 0, rounds: 0, avgTries: 0 },               // 最好的星星、玩了幾局、平均要重排幾次才對
  scale: { best: 0, rounds: 0 },                            // 最好的星星、玩了幾局
  island: { owned: [] },                                    // 用貝殼買的裝飾
  tutorials: {},                                            // 哪些遊戲已經看過新手示範
  story: { played: false, intro: false, lit: [], shown: 0, ended: false },  // 燈塔故事線：玩過第一局沒、聽過洛洛開場、哪些遊戲點亮了、已經演過幾格、結尾播過沒
  daily: { date: '', done: [], seconds: 0, bonus: false },
});
const ROOT_DEFAULTS = () => ({
  v: 3, setupDone: false, pin: null, plusPreview: false, kids: [], current: null,   // v3：新專案的全新存檔（不換算 1.0，D9）
  settings: { limit: 20, sound: true, voice: true, bed: '21:00', breakRemind: true, reduceMotion: false, shadows: true },
});
const hashPin = (p) => { let h = 2166136261; for (const c of 'lolo-isles:' + p) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const Save = {
  root: null, d: null, s: null,   // d = 目前孩子的進度、s = 共用設定
  load() {
    const root = store.get('root', null) || ROOT_DEFAULTS();
    const def = ROOT_DEFAULTS();
    root.settings = Object.assign(def.settings, root.settings || {});
    for (const k of Object.keys(def)) if (root[k] === undefined) root[k] = def[k];
    Save.root = root; Save.s = root.settings;
    Save.useKid(root.current);
  },
  kid() { return Save.root.kids.find((k) => k.id === Save.root.current) || null; },
  useKid(id) {
    const k = Save.root.kids.find((x) => x.id === id) || Save.root.kids[0];
    if (!k) { Save.d = KID_PROG(); return; }   // 還沒建立孩子：先用暫時的進度，讓小島能顯示
    Save.root.current = k.id;
    const def = KID_PROG(k.age);
    for (const key of Object.keys(def)) k.prog[key] = (typeof def[key] === 'object') ? Object.assign(def[key], k.prog[key] || {}) : (k.prog[key] ?? def[key]);
    Save.d = k.prog;
    Save.checkDay();
  },
  addKid(name, age) {
    const k = { id: newId(), name: name.trim().slice(0, 8) || '小朋友', age: AGES[age] ? age : '7-8', buddy: null, prog: KID_PROG(age) };
    Save.root.kids.push(k);
    return k;
  },
  removeKid(id) {
    if (Save.root.kids.length <= 1) return false;
    Save.root.kids = Save.root.kids.filter((k) => k.id !== id);
    if (Save.root.current === id) Save.useKid(Save.root.kids[0].id);
    Save.put();
    return true;
  },
  put() { store.set('root', Save.root); },
  checkDay() {
    if (Save.d.daily.date !== today()) { Save.d.daily = { date: today(), done: [], seconds: 0, bonus: false }; Save.put(); }
  },
  resetKid() { const k = Save.kid(); if (!k) return; k.prog = KID_PROG(k.age); Save.useKid(k.id); Save.put(); },
};
Save.load();

