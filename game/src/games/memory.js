// ───────────── 場景三：記憶小島 ─────────────
const Memory = {
  scene: new THREE.Scene(), animals: [], pads: [], seq: [], input: [], phase: 'idle', len: 2, misses: 0, reverse: false, best: 0, tasks: [],
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff');
    addLights(S);
    this.sea = makeSea(S, 50);
    mesh(new THREE.CylinderGeometry(3.4, 3.0, 0.6, 24), mat('#6cbd4a'), 0, -0.1, 0, S);
    mesh(new THREE.CylinderGeometry(3.0, 2.6, 1.2, 24), mat('#9a7448'), 0, -0.9, 0, S);
    const COLS = ['#ff6b6b', '#ffd23f', '#4cc35a', '#3a8fff'], spots = [[-2.1, 0], [-0.7, 0], [0.7, 0], [2.1, 0]];
    const kinds = ['cat', 'fox', 'turtle', 'sam'];
    kinds.forEach((kind, i) => {
      const padMat = new THREE.MeshStandardMaterial({ color: COLS[i], emissive: COLS[i], emissiveIntensity: 0, flatShading: true });
      const pad = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 20), padMat, spots[i][0], 0.27, spots[i][1], S);
      const m = kind === 'turtle' ? makeTurtle() : makePet(kind);
      m.root.scale.setScalar(2.1); m.root.position.set(spots[i][0], 0.34, spots[i][1]); m.root.rotation.y = -Math.PI / 2 + 0.0; S.add(m.root);
      this.pads.push(pad); this.animals.push({ m, glow: 0 });
    });
    for (const [x, z, s] of [[-3, -1.6, 7], [2.8, -1.8, 8], [0, -2.4, 9]]) { const t = makeTree(s, 0.3); t.position.set(x, 0.2, z); S.add(t); }
    $('pads').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) this.tap(+b.dataset.i); });
  },
  later(fn, s) { this.tasks.push({ fn, s }); },
  frame() {
    const box = new THREE.Box3();
    this.pads.forEach((p) => box.expandByObject(p));
    this.animals.forEach((a) => box.expandByObject(a.m.root));
    box.max.y += 0.7;   // 動物會跳起來
    fitAbovePanel($('mem-ui'), box, [0, 4.2, 7.5]);
  },
  enter() {
    $('b-home').hidden = false; $('mem-ui').hidden = false;
    App.setTitle('🐾 記憶小島', '');
    this.frame();
    this.start('seq');
  },
  exit() { $('mem-ui').hidden = true; this.tasks = []; this.phase = 'idle'; },
  // 三種模式：照順序（seq）、倒過來（rev，記住 5 個解鎖）、只聽聲音（sound：動物不跳、只放 Do Mi Sol 高音Do）
  renderMode() {
    const unlocked = Save.d.memory.best >= 5;
    const btn = (m, label, dis) => `<button data-m="${m}" class="${this.mode === m ? 'on' : ''}" ${dis ? 'disabled' : ''}>${label}</button>`;
    $('mem-mode').innerHTML = btn('seq', '照順序') + btn('rev', unlocked ? '倒過來' : '倒過來（記住 5 個解鎖）', !unlocked) + btn('sound', '🎵 只聽聲音');
    $('mem-mode').querySelectorAll('button').forEach((b) => b.onclick = () => { if (b.disabled) return; this.start(b.dataset.m); });
  },
  say(t, s) { $('mem-say').innerHTML = t + (s ? `<small>${s}</small>` : ''); },
  setPads(on) { document.querySelectorAll('#pads .pad').forEach((b) => { b.disabled = !on; }); },
  start(mode) {
    const age = (Save.kid() || {}).age;
    this.mode = mode; this.reverse = mode === 'rev';
    this.tasks = []; this.len = mode !== 'seq' || age === '5-6' ? 2 : 3; this.misses = 0; this.best = 0; this.round = 0;
    const intro = { seq: '仔細看動物跳的順序，再照順序點一次！', rev: '倒過來挑戰！看完之後，從最後一個點回去。', sound: '這次只聽聲音！每隻動物有自己的音，聽完再照順序點出來。' }[mode];
    this.say(intro, mode === 'sound' ? '貓咪 Do、狐狸 Mi、海龜 Sol、薩摩耶 高音 Do' : '');
    Voice.say(intro);
    this.phase = 'intro'; this.setPads(false);
    this.renderMode();
    if (mode === 'sound') [0, 1, 2, 3].forEach((n) => this.later(() => this.light(n, true), 0.9 + n * 0.55));   // 先介紹四個音
    this.later(() => this.next(), mode === 'sound' ? 4.2 : 2.6);
  },
  next() {
    this.seq = [];
    for (let k = 0; k < this.len; k++) { let n; do { n = randInt(0, 3); } while (k >= 2 && n === this.seq[k - 1] && n === this.seq[k - 2]); this.seq.push(n); }
    this.show();
  },
  show() {
    this.phase = 'show'; this.input = []; this.setPads(false);
    this.say(this.mode === 'sound' ? `仔細聽…　${this.len} 個音` : `看仔細喔…　${this.len} 個`);
    const gap = Math.max(0.45, 0.8 - this.len * 0.04) + (this.mode === 'sound' ? 0.1 : 0);
    this.seq.forEach((n, k) => this.later(() => this.light(n, this.mode !== 'sound'), 0.6 + k * gap));
    this.later(() => { this.phase = 'input'; this.setPads(true); this.say(this.reverse ? '換你了！從最後一個開始點' : '換你了！'); }, 0.6 + this.seq.length * gap + 0.3);
  },
  // show = false：只出聲音（只聽聲音模式出題時，動物不跳、按鈕不亮）
  light(n, show = true) {
    Sound.play('note', n);
    if (!show) return;
    const a = this.animals[n]; a.glow = 1; a.hop = 1;
    const b = document.querySelector(`#pads [data-i="${n}"]`); b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 280);
  },
  tap(n) {
    if (this.phase !== 'input') return;
    this.light(n);
    const k = this.input.length, want = this.reverse ? this.seq[this.seq.length - 1 - k] : this.seq[k];
    if (n !== want) {
      this.phase = 'wait'; this.setPads(false); this.misses++;
      Sound.play('oops');
      if (this.misses >= 2) { this.later(() => this.end(), 0.8); return; }
      this.say('差一點點！', '再看一次同樣的順序'); Voice.say('差一點點，再看一次。');
      this.later(() => this.show(), 1.6);
      return;
    }
    this.input.push(n);
    if (this.input.length === this.seq.length) {
      this.phase = 'wait'; this.setPads(false); this.best = Math.max(this.best, this.len); this.misses = 0;
      Sound.play('ok'); this.say(pick(['答對了！', '好厲害！', '記得好清楚！']));
      this.animals.forEach((a) => { a.hop = 1; });
      if (this.len >= 9) { this.later(() => this.end(), 1.2); return; }
      this.len++;
      this.later(() => this.next(), 1.4);
    }
  },
  end() {
    this.phase = 'done';
    const best = this.best, key = { seq: 'best', rev: 'reverseBest', sound: 'soundBest' }[this.mode];
    const newRecord = best > (Save.d.memory[key] || 0);
    if (newRecord) Save.d.memory[key] = best;
    const hard = this.mode !== 'seq';   // 倒過來、只聽聲音比較難，星星門檻低一點
    const stars = best >= (hard ? 5 : 6) ? 3 : best >= (hard ? 3 : 4) ? 2 : 1;
    const earned = App.reward('memory', stars);
    Sound.play('win'); this.renderMode();
    App.modal(this.mode === 'sound' ? '🎵' : '🐾', `記住了 ${best} 個！`, `${App.starsHtml(stars)}<p>${newRecord && best ? '🎉 新紀錄！' : ''}${{ seq: '照順序', rev: '倒過來', sound: '只聽聲音' }[this.mode]}最多記住 <b class="num">${best}</b> 個</p><p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.start(this.mode) },
      { label: '回小島', fn: () => App.go('hub') },
    ]);
    Voice.say(`你記住了 ${best} 個！`, 'memory.best.' + best);
  },
  update(dt, t) {
    this.sea(t);
    for (let i = this.tasks.length - 1; i >= 0; i--) { const k = this.tasks[i]; k.s -= dt; if (k.s <= 0) { this.tasks.splice(i, 1); k.fn(); } }
    this.animals.forEach((a, i) => {
      a.glow = Math.max(0, a.glow - dt * 2.5);
      this.pads[i].material.emissiveIntensity = a.glow * 0.9;
      this.pads[i].position.y = 0.27 - a.glow * 0.05;
      a.m.root.rotation.y = -Math.PI / 2 + Math.sin(t * 0.8 + i) * 0.15;
      animatePet(a, dt, false);
    });
  },
};

