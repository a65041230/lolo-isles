// ───────────── 洛洛與燈塔故事線 ─────────────
// 小島的燈塔不亮了：每個遊戲第一次拿到足夠的星星就點亮一格（story.lit），7 格全亮播放結尾、預告出海。
// 要幾顆星依年齡：5～8 歲 2 顆（例如記憶小島 3 星要記住 6 個，對這個年紀太難，燈塔會卡住）、9～10 歲 3 顆。
// 點亮當下孩子還在結算畫面，所以回到小島時才演出（story.shown 記到已經演過幾格）。
// 洛洛的自我介紹等孩子玩完第一局才出現（story.played），不要擋在開始玩之前。
const LIGHT_STARS = { '5-6': 2, '7-8': 2, '9-10': 3 };
const Story = {
  need() { return LIGHT_STARS[(Save.kid() || {}).age] || 3; },
  needText() { const n = this.need(); return n < 3 ? `${n} 顆星以上` : '3 顆星'; },
  lit() { return Save.d.story.lit.filter((id) => READY.includes(id)); },
  light(id) { const s = Save.d.story; if (!s.lit.includes(id)) { s.lit.push(id); Save.put(); } },
  // 第一次見面（每位孩子一次，玩完第一局回到小島時）：自我介紹＋說明燈塔
  intro(after) {
    const pages = [
      ['我是洛洛！', '<p>你玩得真好！我是住在這座島上很久很久的老海龜。</p><p>傳說大禹治水的時候，有一隻烏龜背上帶著九宮格的圖案，那是我的老祖先，所以我的殼上也有九個點點！</p><p><small>島上的小海龜是我的孫子喔。</small></p>'],
      ['燈塔不亮了……', `<p>小島的燈塔需要大家的腦力才會亮。</p><p>每個遊戲<b>第一次拿到 ${this.needText()}</b>，燈塔就會亮一格。</p><p>${READY.length} 格全亮，就能照亮整片大海！</p>`],
    ];
    let i = 0;
    const show = () => {
      const [title, html] = pages[i], last = i === pages.length - 1;
      App.modal(LOLO_ICON, title, html, [{ label: last ? '我來點亮它！' : '下一步 ▶', cls: 'primary', fn: () => { if (last) { Save.d.story.intro = true; Save.put(); after && after(); } else { i++; show(); } } }]);
      Voice.say(title + html.replace(/<[^>]+>/g, ''));
    };
    show();
  },
  // 回到小島時：玩過第一局還沒見過洛洛就先自我介紹；有新點亮的格子就演出，全亮再接結尾
  check() {
    if (!Save.kid()) { Hub.refreshLighthouse(0); return; }
    const s = Save.d.story, n = this.lit().length;
    if (!s.played && Save.d.shells > 0) s.played = true;   // 這個功能上線前就玩過的孩子
    Hub.refreshLighthouse(s.intro ? Math.min(s.shown, n) : 0);
    const needIntro = !s.intro && s.played;
    if (!needIntro && (!s.intro || n <= s.shown)) return;
    setTimeout(() => {
      if (!App.started || App.mode !== 'hub' || !$('modal').hidden || sceneStill()) return;   // 孩子已經去玩別的、或有其他畫面開著，下次回小島再演
      if (!s.intro) this.intro(() => this.celebrate()); else this.celebrate();
    }, 700);
  },
  celebrate() {
    const s = Save.d.story, n = this.lit().length;
    if (n <= s.shown) { Hub.refreshLighthouse(n); return; }
    const fresh = this.lit().slice(s.shown);
    s.shown = n; Save.put();
    Hub.refreshLighthouse(n);
    Sound.play('sparkle');
    const done = n >= READY.length && !s.ended;
    App.modal(LOLO_ICON, '燈塔亮了！', `<p>你在${fresh.map((id) => `「${game(id).name}」`).join('、')}拿到 ${this.needText()}，燈塔又亮了！</p><p class="num" style="font-size:26px">🗼 ${n} / ${READY.length}</p>`, [
      { label: done ? '下一步 ▶' : '太棒了！', cls: 'primary', fn: done ? () => this.ending() : null },
    ]);
    Voice.say(`燈塔又亮了！現在亮了${n}格。`);
  },
  ending() {
    Save.d.story.ended = true; Save.put();
    Hub.loloLook = 8;   // 洛洛轉身望向大海
    App.modal(LOLO_ICON, '燈塔全亮了！', '<p>謝謝你！燈塔照亮了整片大海。</p><p>你看，海的那一邊，好像還有更多島嶼和謎題……</p><p>等你再長大一點，我們一起出海吧！</p>', [{ label: '一起出海！⛵', cls: 'primary' }]);
    Voice.say('謝謝你！燈塔照亮了整片大海。等你再長大一點，我們一起出海吧！');
  },
  // 點洛洛的泡泡：說燈塔進度和還差哪些遊戲
  talk() {
    if (!Save.kid()) return;
    const lit = this.lit(), left = READY.filter((id) => !lit.includes(id));
    const body = left.length
      ? `<p>燈塔亮了 <b class="num">${lit.length} / ${READY.length}</b> 格。</p><p>在這些地方第一次拿到 ${this.needText()}，就能再點亮一格：</p><p>${left.map((id) => `${game(id).icon} ${game(id).name}`).join('<br>')}</p>`
      : '<p>燈塔全亮了！謝謝你。</p><p>等你再長大一點，我們一起出海吧！</p>';
    App.modal(LOLO_ICON, '洛洛', body, [{ label: '好！', cls: 'primary' }]);
    Voice.say(left.length ? `燈塔亮了${lit.length}格，還差${left.length}格喔！` : '燈塔全亮了！謝謝你！');
  },
};

