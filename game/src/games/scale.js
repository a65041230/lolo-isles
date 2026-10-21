// ───────────── 場景九：天平小島（比較重量、湊到平衡、用倍數換算）─────────────
const SCALE_MAX = { '5-6': 5, '7-8': 10, '9-10': 20 };      // 每邊最多幾個
const SCALE_RATE = { '5-6': 2, '7-8': 3, '9-10': 4 };       // 第 3 階段：1 個西瓜＝幾顆蘋果
function sclSVG(leftN, leftIcon, leftW, rightN, rightIcon, rightW, max, flat) {
  const diff = rightN * rightW - leftN * leftW;
  const angle = flat ? 0 : Math.max(-16, Math.min(16, diff * (16 / Math.max(1, max * Math.max(leftW, rightW)))));
  const rad = angle * Math.PI / 180, half = 92, pivotX = 150, pivotY = 60;
  const end = (sign) => ({ x: pivotX + sign * half * Math.cos(rad), y: pivotY + sign * half * Math.sin(rad) });
  const L = end(-1), R = end(1);
  const pan = (p, n, icon) => {
    const inner = n <= 6
      ? Array.from({ length: n }, (_, i) => `<text x="${-16 + (i % 3) * 16}" y="${Math.floor(i / 3) * 16 - 2}" font-size="15" text-anchor="middle">${icon}</text>`).join('')
      : `<text x="0" y="3" font-size="16" text-anchor="middle" font-weight="700">${icon}×${n}</text>`;
    return `<g transform="translate(${p.x} ${p.y + 42}) rotate(${-angle})">
      <line x1="0" y1="-42" x2="0" y2="-6" stroke="#8a5a2a" stroke-width="2"/>
      <ellipse cx="0" cy="8" rx="36" ry="11" fill="#ffe9c6" stroke="#c89050" stroke-width="2"/>
      ${inner}
    </g>`;
  };
  return `<svg class="scl-svg" viewBox="0 0 300 190" aria-hidden="true">
    <path d="M150 60 L120 172 L180 172 Z" fill="#b07a3e"/>
    <rect x="108" y="168" width="84" height="10" rx="4" fill="#8a5a2a"/>
    <line x1="${L.x}" y1="${L.y}" x2="${R.x}" y2="${R.y}" stroke="#8a5a2a" stroke-width="6" stroke-linecap="round"/>
    <circle cx="150" cy="60" r="7" fill="#6a4420"/>
    ${pan(L, leftN, leftIcon)}
    ${pan(R, rightN, rightIcon)}
  </svg>`;
}
const ScaleGame = {
  scene: new THREE.Scene(), stage: 1, q: 0, total: 6, results: [], tries: 0, totalTries: 0, rightN: 0,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff');
    addLights(S);
    this.sea = makeSea(S, 50);
    mesh(new THREE.CylinderGeometry(3.0, 2.6, 0.6, 24), mat('#6cbd4a'), 0, -0.1, 0, S);
    mesh(new THREE.CylinderGeometry(2.6, 2.2, 1.2, 24), mat('#9a7448'), 0, -0.9, 0, S);
    for (const [ox, oz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) mesh(boxGeo(0.07, 0.9, 0.07), mat('#8a5a2a'), ox, 0.25, oz, S);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.28, 0.06, 0.8), mat(i % 2 ? '#ffffff' : '#ff7a5c'), -0.42 + i * 0.28, 0.75, 0, S);
    mesh(boxGeo(1.0, 0.3, 0.5), mat('#c89050'), 0, -0.05, 0, S);
    for (const [x, z, s] of [[2.1, -1.5, 4], [-2.2, -1.1, 5]]) { const t = makeTree(s, 0.3); t.position.set(x, 0.1, z); S.add(t); }
    $('scl-pick').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) this.pick1(b.dataset.k, b); });
    $('scl-minus').onclick = () => this.step(-1);
    $('scl-plus').onclick = () => this.step(1);
    $('scl-check').onclick = () => this.checkAdjust();
  },
  frame() {
    const far = camera.aspect < 0.8 ? 1.5 : camera.aspect < 1.2 ? 1.3 : 1;
    camera.position.set(0, 2.6 * far, 5.6 * far); camera.lookAt(0, 0.5, 0);
  },
  showSelect() {
    const g = game('scale'), box = $('scl-stages');
    const descs = [
      { n: 1, label: '看兩邊，猜哪邊比較重' },
      { n: 2, label: '放幾顆讓天平平衡' },
      { n: 3, label: '換算：1 個西瓜＝幾顆蘋果' },
    ];
    box.innerHTML = descs.map((d) => {
      const open = stageOpen(g, d.n);
      return `<button class="stagebtn ${open ? '' : 'locked'}" data-s="${d.n}"><b>第 ${d.n} 階段</b><span>${d.label}</span>${d.n === 1 ? '<span class="badge">免費</span>' : open ? '<span class="badge plus">Plus</span>' : '<span class="badge plus">🔒 Plus</span>'}</button>`;
    }).join('');
    box.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
      const n = +b.dataset.s;
      Sound.play('click');
      if (!stageOpen(g, n)) { App.plusLocked(g, n); return; }
      this.stage = n;
      $('scl-select').hidden = true; $('scl-ui').hidden = false;
      App.setTitle('⚖️ 天平小島', `第 ${n} 階段`);
      this.start();
    }));
    $('scl-select').hidden = false;
    $('scl-ui').hidden = true;
    App.setTitle('⚖️ 天平小島', '選階段');
    Voice.say('天平小島！選一個階段開始吧。');
  },
  start() { this.q = 0; this.results = []; this.totalTries = 0; this.ask(); },
  ask() { if (this.stage === 1) this.ask1(); else this.askAdjust(); },
  // 第 1 階段：猜哪邊重（天平先不動，猜完才揭曉）
  ask1() {
    this.qid = (this.qid || 0) + 1; this.busy = false;
    const max = SCALE_MAX[this.age] || 10;
    let L, R;
    if (Math.random() < 0.22) { L = R = randInt(1, max); }
    else { do { L = randInt(1, max); R = randInt(1, max); } while (L === R); }
    this.cur = { L, R };
    this.renderScale1(false);
    $('scl-pick').hidden = false; $('scl-stepper').hidden = true; $('scl-check').hidden = true;
    $('scl-pick').innerHTML = '<button class="choice" data-k="L" aria-label="左邊比較重">⬅️<br>左邊重</button><button class="choice" data-k="S" aria-label="一樣重">⚖️<br>一樣重</button><button class="choice" data-k="R" aria-label="右邊比較重">右邊重<br>➡️</button>';
    $('scl-say').innerHTML = `數一數，哪邊比較重？<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
    this.renderDots();
  },
  renderScale1(reveal) {
    const { L, R } = this.cur;
    $('scl-scale').innerHTML = sclSVG(L, '🐚', 1, R, '🐚', 1, SCALE_MAX[this.age] || 10, !reveal);
  },
  pick1(k, btn) {
    if (this.busy) return;
    this.busy = true;
    const { L, R } = this.cur, real = L === R ? 'S' : L > R ? 'L' : 'R';
    const ok = k === real;
    this.results[this.q] = ok;
    btn.classList.add(ok ? 'yes' : 'no');
    Sound.play(ok ? 'ok' : 'oops');
    this.renderScale1(true);
    if (!ok) { const cb = $('scl-pick').querySelector(`[data-k="${real}"]`); if (cb) cb.classList.add('yes'); }
    $('scl-say').innerHTML = ok ? '答對了！天平也這樣說！👍' : '再看看，天平告訴你答案囉';
    this.renderDots();
    const id = this.qid;
    setTimeout(() => { if (this.qid !== id || App.mode !== 'scale') return; this.q++; if (this.q >= this.total) this.end1(); else this.ask1(); }, ok ? 1300 : 2000);
  },
  end1() {
    const ok = this.results.filter(Boolean).length, pct = Math.round((ok / this.total) * 100);
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    this.finish(stars, `答對 ${ok} / ${this.total}！`, `${App.starsHtml(stars)}<p>天平告訴你答案，答對了 <b class="num">${ok}</b> 題</p>`);
  },
  // 第 2、3 階段：調整數量讓天平平衡（放錯可以再試，記錄要試幾次）
  askAdjust() {
    this.qid = (this.qid || 0) + 1; this.tries = 0; this.busy = false;
    const max = SCALE_MAX[this.age] || 10;
    if (this.stage === 2) {
      this.cur = { leftN: randInt(1, max), leftIcon: '🐚', leftW: 1, rightIcon: '🐚', rightW: 1 };
      this.cur.target = this.cur.leftN;
    } else {
      const rate = SCALE_RATE[this.age] || 3, wMax = Math.max(1, Math.floor(max / rate));
      this.cur = { leftN: randInt(1, wMax), leftIcon: '🍉', leftW: rate, rightIcon: '🍎', rightW: 1, rate };
      this.cur.target = this.cur.leftN * rate;
    }
    this.rightN = 0;
    $('scl-pick').hidden = true; $('scl-stepper').hidden = false; $('scl-check').hidden = false;
    this.renderAdjust();
    $('scl-say').innerHTML = this.stage === 2
      ? `左邊有 <b class="num">${this.cur.leftN}</b> 個貝殼，右邊要放幾個才會平？<small>第 ${this.q + 1} 題 / ${this.total}</small>`
      : `1 個 🍉 ＝ ${this.cur.rate} 顆 🍎，左邊 ${this.cur.leftN} 個 🍉，右邊要放幾顆 🍎？<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
    this.renderDots();
  },
  renderAdjust() {
    $('scl-scale').innerHTML = sclSVG(this.cur.leftN, this.cur.leftIcon, this.cur.leftW, this.rightN, this.cur.rightIcon, this.cur.rightW, SCALE_MAX[this.age] || 10, false);
    $('scl-count').textContent = this.rightN;
  },
  step(delta) {
    const max = SCALE_MAX[this.age] || 10;
    this.rightN = Math.max(0, Math.min(max, this.rightN + delta));
    Sound.play('pop');
    this.renderAdjust();
  },
  checkAdjust() {
    if (this.busy) return;
    this.tries++;
    if (this.rightN === this.cur.target) {
      this.busy = true;
      this.totalTries += this.tries;
      this.results[this.q] = this.tries;
      Sound.play('ok');
      $('scl-say').innerHTML = `${this.tries <= 1 ? '一次就平！太棒了！👍' : '平了！👍'}<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
      this.renderDots();
      const id = this.qid;
      setTimeout(() => { if (this.qid !== id || App.mode !== 'scale') return; this.q++; if (this.q >= this.total) this.endAdjust(); else this.askAdjust(); }, 1100);
    } else {
      Sound.play('oops');
      $('scl-say').innerHTML = `還沒平，看看哪邊比較重？<small>${this.rightN > this.cur.target ? '右邊太多了' : '右邊還要再多一點'}</small>`;
    }
  },
  endAdjust() {
    const avg = this.totalTries / this.total, stars = avg <= 1.3 ? 3 : avg <= 2.3 ? 2 : 1;
    this.finish(stars, `完成 ${this.total} 題！`, `${App.starsHtml(stars)}<p>平均試 <b class="num">${avg.toFixed(1)}</b> 次就平了</p>`);
  },
  renderDots() {
    $('scl-dots').innerHTML = Array.from({ length: this.total }, (_, k) => {
      const r = this.results[k], cls = this.stage === 1 ? (r === true ? 'ok' : r === false ? 'miss' : k === this.q ? 'now' : '') : (r !== undefined ? 'ok' : k === this.q ? 'now' : '');
      return `<i class="${cls}"></i>`;
    }).join('');
  },
  finish(stars, title, bodyHead) {
    const sd = Save.d.scale;
    sd.best = Math.max(sd.best || 0, stars);
    sd.rounds = (sd.rounds || 0) + 1;
    Save.put();
    const earned = App.reward('scale', stars);
    Sound.play('win');
    App.modal('⚖️', title, `${bodyHead}<p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.start() },
      { label: '選階段', fn: () => this.showSelect() },
    ]);
    Voice.say('做得好！天平平平的，剛剛好！');
  },
  enter() {
    $('b-home').hidden = false;
    App.setTitle('⚖️ 天平小島', '');
    controls.enabled = false;
    this.frame();
    this.age = (Save.kid() || {}).age || '7-8';
    this.showSelect();
  },
  exit() { $('scl-ui').hidden = true; $('scl-select').hidden = true; },
  update(dt, t) { /* 天平靜止，讓孩子自己調整 */ },
};

