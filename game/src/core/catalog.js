// ───────────── 遊戲目錄與收費設計 ─────────────
// 一半的遊戲完全免費；另一半是 Plus 遊戲，第 1 階段免費試玩，之後的階段要解鎖。
// 之後要調整收費，只要改這張表的 plan 和 freeStages。
const GAMES = [
  { id: 'code', icon: '⚓', name: '程式船長', place: '碼頭', skill: '運算思維', plan: 'plus', freeStages: 1, ready: true, at: [-4.3, 4.6] },
  { id: 'memory', icon: '🐾', name: '記憶小島', place: '動物廣場', skill: '記憶力', plan: 'free', ready: true, at: [0, 0.9] },
  { id: 'pattern', icon: '🏭', name: '規律工廠', place: '沙灘工廠', skill: '找規律', plan: 'free', ready: true, at: [4.2, 0.2] },
  { id: 'gonogo', icon: '🚦', name: '紅綠燈小貓', place: '紅綠燈路口', skill: '專注（先停一下）', plan: 'free', ready: true, at: [-2.3, 1.9] },
  { id: 'shadow', icon: '🔦', name: '影子偵探', place: '燈塔', skill: '換角度思考', plan: 'free', ready: true, at: [-4.6, -2.0] },
  { id: 'build', icon: '🧊', name: '方塊建築師', place: '木工坊', skill: '空間推理', plan: 'plus', freeStages: 1, ready: true, at: [1.5, -2.7] },
  { id: 'scale', icon: '⚖️', name: '天平小島', place: '貝殼市集', skill: '數感', plan: 'plus', freeStages: 1, ready: true, at: [4.3, 2.7] },
];
const game = (id) => GAMES.find((g) => g.id === id);
// 試玩期間全部內容免費開放；正式上線、要開始收費時，把這行改成 false 就會鎖回 Plus
const TRIAL_OPEN = true;
const hasPlus = () => TRIAL_OPEN || !!Save.root.plusPreview;   // 之後接上真的購買時，換成檢查購買紀錄
function stageOpen(g, stage) { return g.plan === 'free' || stage <= (g.freeStages || 0) || hasPlus(); }

// ───────────── 新手示範：每個遊戲第一次玩之前，先看 2～3 步怎麼玩 ─────────────
const TUTORIALS = {
  code: ['把「前進」「左轉」「右轉」的指令卡放進下面的格子裡。', '排好了按「出發」，看小船照著卡片走。', '撞到礁石或沒到燈塔？拿掉錯的卡片，再排一次。'],
  memory: ['仔細看小動物亮起來的順序。', '輪到你了，照一樣的順序點一次。', '記得越多個，星星越多顆！'],
  pattern: ['看輸送帶上排好的箱子，找出規律。', '選出接下來應該出現的那一個。', '看到畫面閃一下，表示規則換了，要重新看規則喔。'],
  gonogo: ['看到貓咪出現，快按一下！', '看到狐狸出現，不要按。', '看清楚再按，按錯會算錯喔。'],
  shadow: ['拖曳畫面，轉一轉積木，從不同角度看看。', '比一比，找出跟積木影子一樣的那一個。', '選對了會有提示，答錯也會告訴你正確答案。'],
  build: ['看旁邊的樣子（模型或圖片）。', '點格子放方塊，再點一下會往上疊一層。', '堆得跟樣子一樣了，按「完成」檢查。'],
  scale: ['看天平兩邊放了什麼。', '用按鈕或點選回答問題，天平會跟著動。', '答對了、或配平了，按「完成」繼續下一題。'],
};

