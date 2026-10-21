const SHADOW_VIEW_NAME = { front: '正面', side: '右邊', top: '上面' };
// 「👀 從這邊看」標記放的位置（積木外面一點），讓孩子轉動畫面後還知道正面／右邊／上面在哪
const SHADOW_EYE_POS = { front: [0, -0.35, 2.25], side: [2.25, -0.35, 0], top: [0, 3.25, 0] };   // 放在地板邊緣外，不擋住積木
function shadowEyeSprite(label) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112;
  const c = cv.getContext('2d');
  c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath();
  if (c.roundRect) c.roundRect(4, 4, 248, 104, 40); else c.rect(4, 4, 248, 104);
  c.fill();
  c.fillStyle = '#1d2b44'; c.font = 'bold 50px "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('👀 ' + label, 128, 60);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false }));
  sp.scale.set(1.05, 0.46, 1); sp.renderOrder = 10;
  return sp;
}
const SHADOW_N = { '5-6': [3, 4], '7-8': [4, 5], '9-10': [5, 6] };
const Shadow = {
  scene: new THREE.Scene(), blocks: [], total: 8, q: 0, results: [], rotations: 0, busy: false,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#12324a');
    addLights(S, '#dfeeff');
    this.floor = mesh(boxGeo(3.3, 0.3, 3.3), mat('#2e4f66'), 0, -0.6, 0, S);
    // 3×3 地板格子，跟選項的 3×3 影子格一一對應
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) mesh(boxGeo(0.92, 0.02, 0.92), mat((x + z) % 2 ? '#3d6681' : '#4a7894'), x, -0.44, z, S);
    this.group = new THREE.Group(); S.add(this.group);
    this.eyes = {};
    for (const v of Object.keys(SHADOW_EYE_POS)) { const sp = shadowEyeSprite(SHADOW_VIEW_NAME[v]); sp.position.set(...SHADOW_EYE_POS[v]); sp.visible = false; S.add(sp); this.eyes[v] = sp; }
    $('shadow-choices').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (!b) return; this.choose(+b.dataset.o, b); });
    controls.addEventListener('start', () => { if (App.mode === 'shadow') this.rotations++; });
  },
  buildObject(cells) {
    if (this.blocks.length) { for (const m of this.blocks) this.group.remove(m); }
    const palette = ['#ff9a5c', '#ffd23f', '#7ad1ff', '#8a5cff', '#6cd97a', '#ff7aa8'];
    this.blocks = cells.map(([x, y, z], i) => mesh(boxGeo(0.9), mat(palette[i % palette.length]), x, y, z, this.group));
  },
  enter() {
    $('b-home').hidden = false; $('shadow-ui').hidden = false;
    App.setTitle('🔦 影子偵探', '');
    controls.enabled = true;
    this.prevCam = { min: controls.minDistance, max: controls.maxDistance, minP: controls.minPolarAngle, maxP: controls.maxPolarAngle };
    controls.minPolarAngle = 0.2; controls.maxPolarAngle = 1.45;
    this.age = (Save.kid() || {}).age || '7-8';
    Voice.say('拖一拖畫面轉一轉，找出正確的影子！');
    this.start();
    this.frame();   // 題目和選項排好之後才量得到下方面板的高度
  },
  // 積木＋地板＋這一題的 👀 標記都要看得到（9～10 歲不能隨便轉，標記跑出畫面就不知道從哪邊看）
  frame(keepDir = false) {
    const box = new THREE.Box3().setFromObject(this.floor).expandByObject(this.group);
    for (const sp of Object.values(this.eyes)) if (sp.visible) box.expandByObject(sp);
    fitAbovePanel($('shadow-ui'), box, [0.8, 1.6, 7.6], { orbit: true, keepDir });
  },
  exit() {
    $('shadow-ui').hidden = true;
    camera.clearViewOffset();
    controls.enabled = false;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    if (this.prevCam) Object.assign(controls, { minDistance: this.prevCam.min, maxDistance: this.prevCam.max, minPolarAngle: this.prevCam.minP, maxPolarAngle: this.prevCam.maxP });
  },
  start() {
    this.q = 0; this.results = []; this.total = 8; this.rotations = 0;
    this.ask();
  },
  ask() {
    this.busy = false; this.qid = (this.qid || 0) + 1;
    const [lo, hi] = SHADOW_N[this.age] || SHADOW_N['7-8'];
    const rotK = this.age === '9-10' ? randInt(1, 3) : 0;
    this.cells = rotateCellsY(genShadowCells(randInt(lo, hi)), rotK);
    this.buildObject(this.cells);
    this.view = this.age === '5-6' ? 'front' : pick(['front', 'side', 'top']);
    for (const [v, sp] of Object.entries(this.eyes)) sp.visible = v === this.view;
    const correct = projectShadow(this.cells, this.view);
    this.correctSet = correct;
    this.opts = shadowOptions(correct);
    const hint = this.view === 'top' ? '（正面在下面）' : '';
    $('shadow-say').innerHTML = `從<b>${SHADOW_VIEW_NAME[this.view]}</b>看，影子是哪一個？${hint}<small>第 ${this.q + 1} 題 / ${this.total}　看 👀 的位置</small>`;
    $('shadow-choices').innerHTML = this.opts.map((o, k) => `<button class="choice" data-o="${k}" aria-label="影子選項 ${k + 1}">${silhouetteSVG(o)}</button>`).join('');
    this.renderDots();
    if (this.age === '9-10') { controls.minAzimuthAngle = -0.7; controls.maxAzimuthAngle = 0.7; }
    else { controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity; }
    if (App.mode === 'shadow') this.frame();   // 每一題積木大小不同，重新擺到面板上方
  },
  renderDots() { $('shadow-dots').innerHTML = Array.from({ length: this.total || 8 }, (_, k) => `<i class="${this.results[k] === true ? 'ok' : this.results[k] === false ? 'miss' : k === this.q ? 'now' : ''}"></i>`).join(''); },
  choose(k, btn) {
    if (this.busy) return;
    this.busy = true;
    const ok = setEq(this.opts[k], this.correctSet);
    this.results[this.q] = ok;
    btn.classList.add(ok ? 'yes' : 'no');
    Sound.play(ok ? 'ok' : 'oops');
    if (!ok) { const ci = this.opts.findIndex((o) => setEq(o, this.correctSet)), cb = $('shadow-choices').children[ci]; if (cb) cb.classList.add('yes'); }
    $('shadow-say').innerHTML = ok ? '答對了！👍' : '再看看，轉一轉比較看看！';
    this.renderDots();
    const id = this.qid;
    setTimeout(() => { if (this.qid !== id || App.mode !== 'shadow') return; this.q++; if (this.q >= this.total) this.end(); else this.ask(); }, ok ? 1000 : 1800);
  },
  end() {
    const ok = this.results.filter(Boolean).length, stars = ok >= 7 ? 3 : ok >= 5 ? 2 : 1;
    const sd = Save.d.shadow;
    sd.best = Math.max(sd.best || 0, ok);
    sd.rounds = (sd.rounds || 0) + 1;
    sd.avgRotations = sd.avgRotations ? Math.round((sd.avgRotations * (sd.rounds - 1) + this.rotations) / sd.rounds) : this.rotations;
    Save.put();
    const earned = App.reward('shadow', stars);
    Sound.play('win');
    App.modal('🔦', `答對 ${ok} / ${this.total}！`, `${App.starsHtml(stars)}<p>這次轉了 <b class="num">${this.rotations}</b> 次來比較角度</p><p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.start() },
      { label: '回小島', fn: () => App.go('hub') },
    ]);
    Voice.say(`答對了 ${ok} 題！`, 'score.' + ok);
  },
  update(dt, t) { /* 積木保持靜止，讓孩子自己轉動比較 */ },
};

