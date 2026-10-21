// 用語音念題目：優先播預錄配音（voice/ 資料夾，每批一個 MP3，照下表的秒數播其中一段），
// 找不到對應的句子、或音檔讀不到（例如用 file:// 開）時，改用裝置內建語音；裝置沒有中文語音就安靜跳過
// VOICE_SPRITE_BEGIN（tools/sync_voice.py 自動產生，不要手改）
const VOICE_SPRITE = {
  "gonogo.intro": ["audio/b1_gonogo_shadow.mp3", 0.00, 4.90, "看到貓咪就按！看到狐狸，要忍住不要按喔！"],
  "gonogo.tut1": ["audio/b1_gonogo_shadow.mp3", 5.45, 8.24, "看到貓咪出現，快按一下！"],
  "gonogo.tut2": ["audio/b1_gonogo_shadow.mp3", 8.51, 10.98, "看到狐狸出現，不要按。"],
  "gonogo.tut3": ["audio/b1_gonogo_shadow.mp3", 11.36, 14.97, "看清楚再按，按錯會算錯喔。"],
  "shadow.intro": ["audio/b1_gonogo_shadow.mp3", 15.72, 19.73, "拖一拖畫面轉一轉，找出正確的影子！"],
  "shadow.tut1": ["audio/b1_gonogo_shadow.mp3", 20.42, 25.43, "拖曳畫面，轉一轉積木，從不同角度看看。"],
  "shadow.tut2": ["audio/b1_gonogo_shadow.mp3", 25.81, 29.77, "比一比，找出跟積木影子一樣的那一個。"],
  "code.intro": ["audio/b2_code.mp3", 0.00, 2.72, "程式船長！選一關開始吧。"],
  "code.tut1": ["audio/b2_code.mp3", 3.15, 8.85, "把「前進」「左轉」「右轉」的指令卡放進下面的格子裡。"],
  "code.tut2": ["audio/b2_code.mp3", 9.36, 14.10, "排好了按「出發」，看小船照著卡片走。"],
  "code.tut3": ["audio/b2_code.mp3", 14.15, 19.70, "撞到礁石或沒到燈塔？拿掉錯的卡片，再排一次。"],
  "code.hint01": ["audio/b2_code.mp3", 20.05, 23.25, "按「前進」三次，開到燈塔！"],
  "code.hint02": ["audio/b2_code.mp3", 23.84, 26.74, "先往前開，再轉個彎。"],
  "code.hint03": ["audio/b2_code.mp3", 26.76, 29.19, "小心礁石！繞過去。"],
  "code.hint04": ["audio/b2_code.mp3", 29.84, 34.33, "左轉、右轉是「小船自己」的左右喔。"],
  "code.hint05": ["audio/b2_code.mp3", 34.46, 36.52, "找一條最短的路。"],
  "code.hint06": ["audio/b2_code.mp3", 36.84, 38.97, "有一條秘密捷徑！"],
  "code.hint07": ["audio/b2_code.mp3", 39.19, 43.08, "用「重複」：一張卡可以做好幾次！"],
  "code.hint08": ["audio/b2_code.mp3", 43.83, 47.23, "兩段長長的路，都可以用重複。"],
  "code.hint09": ["audio/b2_code.mp3", 47.81, 50.00, "先數一數要走幾格。"],
  "code.hint10": ["audio/b2_code.mp3", 50.67, 52.70, "彎彎曲曲的水道。"],
  "code.hint11": ["audio/b2_code.mp3", 53.14, 56.49, "往下、往右、再往上。"],
  "code.hint12": ["audio/b2_code.mp3", 57.08, 59.53, "最後一關：大迷宮！"],
  "code.bump": ["audio/b2_code.mp3", 59.98, 63.10, "哎呀，撞到了！再試一次。"],
  "code.miss": ["audio/b2_code.mp3", 63.76, 67.18, "還沒到燈塔喔，再試一次。"],
  "code.win3": ["audio/b2_code.mp3", 67.22, 69.92, "太棒了！是最短的走法！"],
  "code.win": ["audio/b2_code.mp3", 70.47, 72.90, "到燈塔了！做得好！"],
  "memory.intro.seq": ["audio/b3_memory_pattern.mp3", 0.00, 4.30, "仔細看動物跳的順序，再照順序點一次！"],
  "memory.intro.rev": ["audio/b3_memory_pattern.mp3", 5.16, 10.36, "倒過來挑戰！看完之後，從最後一個點回去。"],
  "memory.intro.sound": ["audio/b3_memory_pattern.mp3", 10.79, 18.27, "這次只聽聲音！每隻動物有自己的音，聽完再照順序點出來。"],
  "memory.tut1": ["audio/b3_memory_pattern.mp3", 19.33, 22.44, "仔細看小動物亮起來的順序。"],
  "memory.tut2": ["audio/b3_memory_pattern.mp3", 23.08, 26.76, "輪到你了，照一樣的順序點一次。"],
  "memory.tut3": ["audio/b3_memory_pattern.mp3", 27.28, 30.26, "記得越多個，星星越多顆！"],
  "memory.close": ["audio/b3_memory_pattern.mp3", 30.85, 33.20, "差一點點，再看一次。"],
  "pattern.intro": ["audio/b3_memory_pattern.mp3", 33.94, 39.47, "輸送帶上的東西有規律！下一個應該是哪一個？"],
  "pattern.switch.intro": ["audio/b3_memory_pattern.mp3", 40.24, 46.32, "規則換了！先看顏色，把東西放進一樣顏色的箱子。"],
  "pattern.switch.color": ["audio/b3_memory_pattern.mp3", 47.17, 50.81, "規則換了！現在看顏色！"],
  "pattern.switch.shape": ["audio/b3_memory_pattern.mp3", 51.07, 54.31, "規則換了！現在看形狀！"],
  "pattern.tut1": ["audio/b3_memory_pattern.mp3", 55.17, 59.44, "看輸送帶上排好的箱子，找出規律。"],
  "pattern.tut2": ["audio/b3_memory_pattern.mp3", 59.96, 63.28, "選出接下來應該出現的那一個。"],
  "pattern.tut3": ["audio/b3_memory_pattern.mp3", 64.08, 70.46, "看到畫面閃一下，表示規則換了，要重新看規則喔。"],
  "build.intro": ["audio/b4_build_scale_system.mp3", 0.02, 3.55, "方塊建築師！選一個階段開始吧。"],
  "build.win": ["audio/b4_build_scale_system.mp3", 5.23, 7.61, "做得好！方塊都放對了！"],
  "build.tut2": ["audio/b4_build_scale_system.mp3", 9.82, 14.62, "點格子放方塊，再點一下會往上疊一層。"],
  "build.tut3": ["audio/b4_build_scale_system.mp3", 14.68, 18.57, "堆得跟樣子一樣了，按「完成」檢查。"],
  "scale.intro": ["audio/b4_build_scale_system.mp3", 20.00, 23.38, "天平小島！選一個階段開始吧。"],
  "scale.win": ["audio/b4_build_scale_system.mp3", 24.69, 28.11, "做得好！天平平平的，剛剛好！"],
  "scale.tut1": ["audio/b4_build_scale_system.mp3", 28.50, 30.71, "看天平兩邊放了什麼。"],
  "scale.tut2": ["audio/b4_build_scale_system.mp3", 31.16, 35.77, "用按鈕或點選回答問題，天平會跟著動。"],
  "scale.tut3": ["audio/b4_build_scale_system.mp3", 36.12, 40.81, "答對了、或配平了，按「完成」繼續下一題。"],
  "sys.bedtime": ["audio/b4_build_scale_system.mp3", 41.74, 47.40, "現在是睡覺時間，小島的動物都睡著了，明天見！"],
  "sys.break": ["audio/b4_build_scale_system.mp3", 48.07, 53.60, "已經玩十五分鐘囉，站起來伸伸懶腰，看看遠方。"],
  "sys.limit": ["audio/b4_build_scale_system.mp3", 54.69, 59.48, "今天玩夠囉，讓眼睛休息一下，明天見！"],
  "sys.build": ["audio/b4_build_scale_system.mp3", 60.35, 63.19, "用貝殼把小島變漂亮吧！"],
  "sys.who": ["audio/b4_build_scale_system.mp3", 63.61, 66.62, "誰要玩呢？點自己的名字。"],
  "sys.pickBuddy": ["audio/b4_build_scale_system.mp3", 67.52, 69.48, "選一個好朋友吧！"],
  "buddy.cat": ["audio/b4_build_scale_system.mp3", 70.14, 73.91, "嗨！我是貓咪，一起去小島玩吧！"],
  "buddy.fox": ["audio/b4_build_scale_system.mp3", 74.53, 78.29, "嗨！我是狐狸，一起去小島玩吧！"],
  "buddy.sam": ["audio/b4_build_scale_system.mp3", 79.04, 83.13, "嗨！我是薩摩耶，一起去小島玩吧！"],
  "buddy.turtle": ["audio/b4_build_scale_system.mp3", 83.86, 87.77, "嗨！我是海龜，一起去小島玩吧！"],
  "shadow.tut3": ["audio/b4_build_scale_system.mp3", 88.54, 93.81, "選對了會有提示，答錯也會告訴你正確答案。"],
  "score.0": ["audio/b5_numbers_decor.mp3", 0.00, 1.59, "答對了零題！"],
  "score.1": ["audio/b5_numbers_decor.mp3", 1.69, 3.34, "答對了一題！"],
  "score.2": ["audio/b5_numbers_decor.mp3", 3.57, 5.21, "答對了兩題！"],
  "score.3": ["audio/b5_numbers_decor.mp3", 5.43, 7.06, "答對了三題！"],
  "score.4": ["audio/b5_numbers_decor.mp3", 7.32, 8.98, "答對了四題！"],
  "score.5": ["audio/b5_numbers_decor.mp3", 9.14, 10.74, "答對了五題！"],
  "score.6": ["audio/b5_numbers_decor.mp3", 11.00, 12.62, "答對了六題！"],
  "score.7": ["audio/b5_numbers_decor.mp3", 13.00, 14.64, "答對了七題！"],
  "score.8": ["audio/b5_numbers_decor.mp3", 14.85, 16.53, "答對了八題！"],
  "score.9": ["audio/b5_numbers_decor.mp3", 16.82, 18.54, "答對了九題！"],
  "score.10": ["audio/b5_numbers_decor.mp3", 18.82, 20.41, "答對了十題！"],
  "memory.best.0": ["audio/b5_numbers_decor.mp3", 20.99, 22.66, "你記住了零個！"],
  "memory.best.1": ["audio/b5_numbers_decor.mp3", 23.07, 24.60, "你記住了一個！"],
  "memory.best.2": ["audio/b5_numbers_decor.mp3", 24.99, 26.71, "你記住了兩個！"],
  "memory.best.3": ["audio/b5_numbers_decor.mp3", 27.07, 28.77, "你記住了三個！"],
  "memory.best.4": ["audio/b5_numbers_decor.mp3", 29.23, 30.90, "你記住了四個！"],
  "memory.best.5": ["audio/b5_numbers_decor.mp3", 31.40, 33.13, "你記住了五個！"],
  "memory.best.6": ["audio/b5_numbers_decor.mp3", 33.55, 35.19, "你記住了六個！"],
  "memory.best.7": ["audio/b5_numbers_decor.mp3", 35.73, 37.48, "你記住了七個！"],
  "memory.best.8": ["audio/b5_numbers_decor.mp3", 37.95, 39.74, "你記住了八個！"],
  "memory.best.9": ["audio/b5_numbers_decor.mp3", 40.19, 42.04, "你記住了九個！"],
  "acc.0": ["audio/b5_numbers_decor.mp3", 42.74, 44.72, "答對了百分之零！"],
  "acc.10": ["audio/b5_numbers_decor.mp3", 45.00, 46.99, "答對了百分之十！"],
  "acc.20": ["audio/b5_numbers_decor.mp3", 47.44, 49.62, "答對了百分之二十！"],
  "acc.30": ["audio/b5_numbers_decor.mp3", 50.06, 52.40, "答對了百分之三十！"],
  "acc.40": ["audio/b5_numbers_decor.mp3", 52.76, 55.16, "答對了百分之四十！"],
  "acc.50": ["audio/b5_numbers_decor.mp3", 55.50, 57.83, "答對了百分之五十！"],
  "acc.60": ["audio/b5_numbers_decor.mp3", 58.33, 60.63, "答對了百分之六十！"],
  "acc.70": ["audio/b5_numbers_decor.mp3", 61.10, 63.48, "答對了百分之七十！"],
  "acc.80": ["audio/b5_numbers_decor.mp3", 63.87, 66.17, "答對了百分之八十！"],
  "acc.90": ["audio/b5_numbers_decor.mp3", 66.65, 69.01, "答對了百分之九十！"],
  "acc.100": ["audio/b5_numbers_decor.mp3", 69.36, 71.52, "答對了百分之百！"],
  "decor.flowers": ["audio/b5_numbers_decor.mp3", 72.56, 74.02, "花圃蓋好了！"],
  "decor.bench": ["audio/b5_numbers_decor.mp3", 74.25, 76.00, "長椅蓋好了！"],
  "decor.lantern": ["audio/b5_numbers_decor.mp3", 76.02, 77.64, "燈籠蓋好了！"],
  "decor.swing": ["audio/b5_numbers_decor.mp3", 77.82, 79.55, "鞦韆蓋好了！"],
  "decor.hat": ["audio/b5_numbers_decor.mp3", 79.92, 82.22, "夥伴的帽子蓋好了！"],
  "decor.windmill": ["audio/b5_numbers_decor.mp3", 82.30, 84.03, "風車蓋好了！"],
  "decor.fountain": ["audio/b5_numbers_decor.mp3", 84.36, 86.45, "噴水池蓋好了！"],
  "decor.treehouse": ["audio/b5_numbers_decor.mp3", 86.67, 88.51, "樹屋蓋好了！"],
  "decor.arch": ["audio/b5_numbers_decor.mp3", 88.83, 91.00, "彩虹拱門蓋好了！"],
  "build.tut1": ["audio/r1_fixes.mp3", 0.00, 3.94, "看旁邊的樣子：模型或圖片。"],
};
// VOICE_SPRITE_END
const Voice = (() => {
  const byText = {}, loading = {};
  for (const [id, [, , , text]] of Object.entries(VOICE_SPRITE)) byText[text] = id;
  byText['看旁邊的樣子（模型或圖片）。'] = 'build.tut1';   // 配音版把括號改成冒號（括號裡的字會被產生器跳過）
  let ctx = null, src = null, seq = 0, warmed = false;
  function ac() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function load(file) {
    if (!loading[file]) {
      loading[file] = fetch('voice/' + file)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((ok, no) => ac().decodeAudioData(b, ok, no)))
        .catch(() => { loading[file] = null; return null; });
    }
    return loading[file];
  }
  function tts(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-TW'; u.rate = 0.95; u.pitch = 1.15;
      const vs = speechSynthesis.getVoices();
      const v = vs.find((x) => /zh[-_]TW/i.test(x.lang)) || vs.find((x) => /^zh/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  function halt() {
    try { if (src) src.stop(); } catch (e) { /* 已經停了 */ }
    src = null;
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
  }
  return {
    // id：動態句子（分數、名字…）要指定配音代號；固定句子用文字就能找到
    say(text, id) {
      if (!Save.s.voice || !Save.s.sound) return;   // 右上角 🔇 是全部靜音，配音也不講話
      halt();
      const my = ++seq, clip = VOICE_SPRITE[id] || VOICE_SPRITE[byText[text]];
      if (!clip || !ac()) { tts(text); return; }
      if (!warmed) { warmed = true; [...new Set(Object.values(VOICE_SPRITE).map((c) => c[0]))].forEach(load); }   // 第一次說話時把其他批也先載好
      load(clip[0]).then((buf) => {
        if (my !== seq || !Save.s.voice) return;    // 等載入的時候已經換下一句或關掉語音了
        if (!buf) { tts(text); return; }
        const s = ctx.createBufferSource(), [, a, b] = clip;
        s.buffer = buf; s.connect(ctx.destination);
        s.start(0, a, Math.max(0.05, b - a));
        src = s;
      });
    },
    stop() { seq++; halt(); },
  };
})();

