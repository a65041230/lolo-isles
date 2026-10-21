const BlockGame = {
  scene: new THREE.Scene(), group: new THREE.Group(), stage: 1, heights: null, target: null,
  q: 0, total: 6, tries: 0, totalTries: 0, results: [], busy: false,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#f3e6c8');
    addLights(S, '#fff4df');
    this.floor = mesh(boxGeo(3.2, 0.3, 3.2), mat('#c89050'), 0, -0.6, 0, S);
    S.add(this.group);
    $('blk-grid').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) this.tapCell(+b.dataset.c); });
    $('blk-check').onclick = () => this.check();
    $('blk-reset').onclick = () => { this.heights = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; Sound.play('back'); this.renderGrid(); };
  },
  showSelect() {
    const g = game('build'), box = $('blk-stages');
    const descs = [
      { n: 1, label: '照著可以轉一轉的模型堆' },
      { n: 2, label: '只看正面和右側面兩張圖' },
      { n: 3, label: '看正面、右側面、上面三張圖' },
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
      $('blk-select').hidden = true; $('blk-ui').hidden = false;
      App.setTitle('🧊 方塊建築師', `第 ${n} 階段`);
      this.start();
    }));
    $('blk-select').hidden = false;
    $('blk-ui').hidden = true;
    App.setTitle('🧊 方塊建築師', '選階段');
    Voice.say('方塊建築師！選一個階段開始吧。');
  },
  start() { this.q = 0; this.results = []; this.totalTries = 0; this.ask(); },
  ask() {
    this.qid = (this.qid || 0) + 1; this.tries = 0; this.busy = false;
    const maxH = BUILD_MAXH[this.age] || 3, emptyP = BUILD_EMPTY[this.age] || 0.2;
    this.target = genHeights(maxH, emptyP);
    this.heights = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    this.group.clear();
    if (this.stage === 1) { this.buildTarget(this.target); $('blk-views').hidden = true; }
    else { this.renderViews(); $('blk-views').hidden = false; }
    $('blk-say').innerHTML = `${this.stage === 1 ? '轉一轉看看旁邊的模型，照樣子堆起來' : '照著圖的樣子，把方塊放進格子裡'}<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
    this.renderGrid();
    this.renderDots();
    this.frame();   // 面板內容排好之後才量得到高度（第 2、3 階段多了圖，面板比較高）
  },
  // 模型＋地板落在標題列和作答面板之間（第 2、3 階段沒有模型，只看得到地板）
  frame(keepDir = false) {
    const box = new THREE.Box3().setFromObject(this.floor);
    if (this.group.children.length) box.expandByObject(this.group); else box.expandByPoint(new THREE.Vector3(0, 1, 0));
    fitAbovePanel($('blk-ui'), box, [2.8, 1.9, 5.4], { orbit: true, keepDir });
  },
  buildTarget(h) {
    const palette = ['#ff9a5c', '#ffd23f', '#7ad1ff', '#8a5cff', '#6cd97a'];
    for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) for (let y = 0; y < h[z][x]; y++) {
      mesh(boxGeo(0.82), mat(palette[(x + z * 3) % palette.length]), (x - 1) * 0.9, y * 0.82 + 0.42, (z - 1) * 0.9, this.group);
    }
  },
  renderViews() {
    // 右側面＝站在右邊往左看：前排（格子最下面那排）在圖的左邊，跟影子偵探的「右邊」一致
    const maxH = BUILD_MAXH[this.age] || 3, front = colProfile(this.target), side = rowProfile(this.target).slice().reverse();
    let html = `<div class="view"><b>正面</b>${profileSVG(front, maxH)}</div><div class="view"><b>右側面</b>${profileSVG(side, maxH)}</div>`;
    if (this.stage === 3) html += `<div class="view"><b>上面</b>${footprintSVG(footprint(this.target))}</div>`;
    $('blk-views').innerHTML = html;
  },
  renderGrid() {
    $('blk-grid').innerHTML = this.heights.flatMap((row, z) => row.map((h, x) => {
      const i = z * 3 + x;
      return `<button class="blkcell ${h > 0 ? 'filled' : ''}" data-c="${i}" aria-label="第 ${i + 1} 格，目前 ${h} 層，點一下加一層">${h > 0 ? '🧊'.repeat(h) : ''}</button>`;
    })).join('');
  },
  renderDots() { $('blk-dots').innerHTML = Array.from({ length: this.total }, (_, k) => `<i class="${this.results[k] !== undefined ? 'ok' : k === this.q ? 'now' : ''}"></i>`).join(''); },
  tapCell(i) {
    const z = Math.floor(i / 3), x = i % 3, maxH = BUILD_MAXH[this.age] || 3;
    this.heights[z][x] = (this.heights[z][x] + 1) % (maxH + 1);
    Sound.play('pop');
    this.renderGrid();
  },
  check() {
    if (this.busy) return;
    this.tries++;
    const ok = buildMatches(this.heights, this.target, this.stage);
    if (ok) {
      this.busy = true;
      this.totalTries += this.tries;
      this.results[this.q] = this.tries;
      Sound.play('ok');
      $('blk-say').innerHTML = `${this.tries <= 1 ? '一次就對！太棒了！👍' : '做到了！👍'}<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
      this.renderDots();
      const id = this.qid;
      setTimeout(() => { if (this.qid !== id || App.mode !== 'build') return; this.q++; if (this.q >= this.total) this.end(); else this.ask(); }, 1100);
    } else {
      Sound.play('oops');
      $('blk-say').innerHTML = `再比一比看，哪裡不一樣？<small>比對${this.stage === 1 ? '轉一轉看到的模型' : this.stage === 3 ? '正面、右側面、上面' : '正面、右側面'}的樣子</small>`;
    }
  },
  end() {
    const avg = this.totalTries / this.total, stars = avg <= 1.3 ? 3 : avg <= 2.3 ? 2 : 1;
    const bd = Save.d.build;
    bd.best = Math.max(bd.best || 0, stars);
    bd.avgTries = bd.rounds ? Math.round(((bd.avgTries * bd.rounds + avg) / (bd.rounds + 1)) * 10) / 10 : Math.round(avg * 10) / 10;
    bd.rounds = (bd.rounds || 0) + 1;
    Save.put();
    const earned = App.reward('build', stars);
    Sound.play('win');
    App.modal('🧊', `完成 ${this.total} 題！`, `${App.starsHtml(stars)}<p>平均重排 <b class="num">${avg.toFixed(1)}</b> 次就對了</p><p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.start() },
      { label: '選階段', fn: () => this.showSelect() },
    ]);
    Voice.say('做得好！方塊都放對了！');
  },
  enter() {
    $('b-home').hidden = false;
    App.setTitle('🧊 方塊建築師', '');
    controls.enabled = true;
    this.prevCam = { min: controls.minDistance, max: controls.maxDistance, minP: controls.minPolarAngle, maxP: controls.maxPolarAngle };
    controls.minPolarAngle = 0.2; controls.maxPolarAngle = 1.4;
    this.age = (Save.kid() || {}).age || '7-8';
    this.showSelect();
    this.frame();
  },
  exit() {
    $('blk-ui').hidden = true; $('blk-select').hidden = true;
    camera.clearViewOffset();
    controls.enabled = false;
    if (this.prevCam) Object.assign(controls, { minDistance: this.prevCam.min, maxDistance: this.prevCam.max, minPolarAngle: this.prevCam.minP, maxPolarAngle: this.prevCam.maxP });
  },
  update(dt, t) { /* 方塊保持靜止，讓孩子自己比較 */ },
};

