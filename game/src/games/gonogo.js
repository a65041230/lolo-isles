// ───────────── 場景五：紅綠燈小貓（Go／No-Go：看到貓咪就按，看到狐狸要忍住）─────────────
// 練「先停一下再行動」（抑制控制）。貓咪多、狐狸少，孩子容易「順手按下去」，要練習停住。
const GNG_WINDOW = { '5-6': 1.5, '7-8': 1.2, '9-10': 1.0 };   // 動物停留幾秒，依年齡
const GoNoGo = {
  scene: new THREE.Scene(), tasks: [], total: 40, n: 0, trials: [], cur: null, win: 1.2, minWin: 0.6, st: null, running: false,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff');
    addLights(S);
    this.sea = makeSea(S, 50);
    mesh(new THREE.CylinderGeometry(3.4, 3.0, 0.6, 24), mat('#6cbd4a'), 0, -0.1, 0, S);
    mesh(new THREE.CylinderGeometry(3.0, 2.6, 1.2, 24), mat('#9a7448'), 0, -0.9, 0, S);
    mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.16, 24), mat('#f0d69a'), 0, 0.28, 0.3, S);   // 舞台
    for (let i = -2; i <= 2; i++) mesh(boxGeo(0.28, 0.03, 1.0), mat('#ffffff'), i * 0.5, 0.21, 1.9, S);
    this.light = makeTrafficLight(-2.0, 0.2, -0.6); this.light.scale.setScalar(1.3); S.add(this.light);
    for (const [x, z, s] of [[2.3, -1.4, 3], [1.4, -2.2, 4], [-0.6, -2.3, 5]]) { const t = makeTree(s, 0.3); t.position.set(x, 0.2, z); S.add(t); }
    this.cat = makePet('cat'); this.fox = makePet('fox');
    for (const m of [this.cat, this.fox]) { m.root.scale.setScalar(0); m.root.position.set(0, 0.36, 0.3); m.root.rotation.y = -Math.PI / 2; S.add(m.root); }
    this.pets = [{ m: this.cat }, { m: this.fox }];
    $('gng-go').addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(); });
  },
  later(fn, s) { this.tasks.push({ fn, s }); },
  frame() {
    // 紅綠燈＋中間的舞台（貓咪、狐狸跳出來的地方）
    const box = new THREE.Box3().setFromObject(this.light);
    box.expandByPoint(new THREE.Vector3(-1.1, 0.2, -0.6)).expandByPoint(new THREE.Vector3(1.1, 1.7, 1.2));
    fitAbovePanel($('gng-ui'), box, [0, 3.6, 7.2]);
  },
  enter() {
    $('b-home').hidden = false; $('gng-ui').hidden = false;
    App.setTitle('🚦 紅綠燈小貓', '');
    this.frame();
    this.start();
  },
  exit() { $('gng-ui').hidden = true; this.tasks = []; this.running = false; this.cur = null; },
  say(t, s) { $('gng-say').innerHTML = t + (s ? `<small>${s}</small>` : ''); },
  setLamp(i) { this.light.userData.lamps.forEach((m, k) => { m.emissiveIntensity = k === i ? 1.2 : 0.15; }); },
  start() {
    const age = (Save.kid() || {}).age || '7-8';
    this.win = GNG_WINDOW[age] || 1.2; this.minWin = this.win * 0.55;
    // 30 次貓咪、10 次狐狸；前 3 次一定是貓咪，讓孩子先熟悉
    const rest = shuffle(Array(27).fill(true).concat(Array(10).fill(false)));
    this.trials = [true, true, true, ...rest];
    this.n = 0; this.tasks = []; this.cur = null; this.running = true;
    this.st = { hit: 0, miss: 0, fa: 0, cr: 0, rts: [] };
    this.setLamp(1);
    const intro = '看到貓咪就按！看到狐狸，要忍住不要按喔！';
    this.say('🐱 貓咪 → 按！　🦊 狐狸 → 不要按', '用最大的按鈕，或鍵盤的空白鍵');
    Voice.say(intro);
    this.progress();
    this.later(() => this.next(), 3.2);
  },
  progress() { $('gng-bar').style.width = `${Math.round((this.n / this.total) * 100)}%`; $('gng-count').textContent = `${Math.min(this.n + 1, this.total)} / ${this.total}`; },
  next() {
    if (!this.running) return;
    if (this.n >= this.total) { this.end(); return; }
    const go = this.trials[this.n];
    this.cur = { go, t0: performance.now(), pressed: false, closed: false, pet: go ? this.cat : this.fox, pop: 0 };
    this.cur.pet.root.scale.setScalar(0.01);
    this.setLamp(-1);
    this.progress();
    const id = this.n;
    this.later(() => { if (this.cur && this.n === id && !this.cur.closed) this.close(); }, this.win);
  },
  press() {
    if (App.mode !== 'gonogo' || !this.running) return;
    const c = this.cur;
    if (!c || c.closed || c.pressed) return;   // 動物還沒出來時按，不算
    c.pressed = true;
    if (c.go) {
      this.st.hit++; this.st.rts.push(performance.now() - c.t0);
      this.setLamp(2); Sound.play('ok'); c.pet.hop = 1;
      this.win = Math.max(this.minWin, this.win * 0.97);   // 越來越快
      this.say(pick(['好快！', '按到了！', '眼睛好亮！']));
    } else {
      this.st.fa++;
      this.setLamp(0); Sound.play('oops');
      this.say('哎呀，是狐狸！', '下次看清楚再按');
    }
    this.close(true);
  },
  close(byPress) {
    const c = this.cur;
    if (!c || c.closed) return;
    c.closed = true;
    if (!byPress) {
      if (c.go) { this.st.miss++; this.win = Math.min(this.win * 1.08, GNG_WINDOW[(Save.kid() || {}).age] || 1.2); this.say('貓咪跑走了', '看到貓咪要快點按'); }
      else { this.st.cr++; this.setLamp(2); Sound.play('pop'); this.say(pick(['忍住了，好厲害！', '沒有按，答對了！'])); }
    }
    this.n++;
    this.later(() => { c.pet.root.scale.setScalar(0); this.setLamp(1); }, 0.35);
    this.later(() => this.next(), 0.35 + rand(0.5, 0.9));
  },
  end() {
    this.running = false; this.cur = null;
    const s = this.st, acc = Math.round(((s.hit + s.cr) / this.total) * 100);
    const rt = s.rts.length ? Math.round(s.rts.reduce((a, b) => a + b, 0) / s.rts.length) : 0;
    const stars = acc >= 90 ? 3 : acc >= 75 ? 2 : 1;
    const g = Save.d.gonogo, newRecord = acc > (g.best || 0);
    if (newRecord) g.best = acc;
    g.rounds = (g.rounds || 0) + 1;
    // 每局紀錄給家長看趨勢：忍住率（按到狐狸越少越好）、按到率、平均反應時間、反應起伏（標準差，越小越穩）
    const goN = this.trials.filter(Boolean).length, stopN = this.total - goN;
    const sd = s.rts.length > 1 ? Math.round(Math.sqrt(s.rts.reduce((a, v) => a + (v - rt) ** 2, 0) / s.rts.length)) : 0;
    const round = { d: today(), go: Math.round((s.hit / goN) * 100), stop: Math.round((s.cr / stopN) * 100), rt, sd };
    g.hist = (g.hist || []).concat(round).slice(-20);
    const prev = g.hist[g.hist.length - 2];
    // 只跟上一局比「進步的地方」，退步不特別講，避免給孩子壓力
    const better = [];
    if (prev && round.stop > prev.stop) better.push('🦊 忍住的次數比上次多');
    if (prev && rt && prev.rt && prev.rt - rt >= 20) better.push(`⏱ 比上次快 ${((prev.rt - rt) / 1000).toFixed(2)} 秒`);
    if (prev && sd && prev.sd && prev.sd - sd >= 20) better.push('🎯 按的速度比上次更穩');
    Save.put();
    const earned = App.reward('gonogo', stars);
    Sound.play('win');
    App.modal('🚦', `答對 ${acc}%！`, `${App.starsHtml(stars)}<p>${newRecord ? '🎉 新紀錄！<br>' : ''}🐱 按到 <b class="num">${s.hit}</b> / ${goN}　🦊 忍住 <b class="num">${s.cr}</b> / ${stopN}</p><p><small>平均反應 ${(rt / 1000).toFixed(2)} 秒</small></p>${better.length ? `<p>${better.join('<br>')}</p>` : ''}<p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.start() },
      { label: '回小島', fn: () => App.go('hub') },
    ]);
    Voice.say(`答對了百分之${acc}！`, 'acc.' + Math.round(acc / 10) * 10);   // 配音只錄到每 10%，四捨五入
  },
  update(dt, t) {
    this.sea(t);
    for (let i = this.tasks.length - 1; i >= 0; i--) { const k = this.tasks[i]; k.s -= dt; if (k.s <= 0) { this.tasks.splice(i, 1); k.fn(); } }
    const c = this.cur;
    if (c && !c.closed) { c.pop = Math.min(1, c.pop + dt * 7); c.pet.root.scale.setScalar(2.4 * ease(c.pop)); }
    for (const p of this.pets) animatePet(p, dt, false);
  },
};

