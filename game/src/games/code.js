const Code = {
  scene: new THREE.Scene(), board: new THREE.Group(), level: 0, prog: [], running: false, queue: [], anim: null, wait: 0,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff');
    addLights(S);
    this.sea = makeSea(S, 50);
    S.add(this.board);
    this.boat = makeBoat(); this.boat.scale.setScalar(0.62); S.add(this.boat);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 8), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
    this.arrow.rotation.z = -Math.PI / 2; this.boat.add(this.arrow); this.arrow.position.set(1.15, 0.35, 0);
    $('palette').addEventListener('click', (e) => { const b = e.target.closest('[data-cmd]'); if (b) this.add(b.dataset.cmd); });
    $('program').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) this.tapCard(+b.dataset.k); });
    $('code-undo').onclick = () => { if (this.running) return; this.prog.pop(); Sound.play('back'); this.render(); };
    $('code-clear').onclick = () => { if (this.running) return; this.prog = []; Sound.play('back'); this.render(); };
    $('code-run').onclick = () => this.run();
  },
  showSelect() {
    const g = game('code'), box = $('code-stages');
    let html = '';
    for (const stage of [1, 2]) {
      const open = stageOpen(g, stage);
      html += `<div class="stage"><h3>第 ${stage} 階段 ${stage === 1 ? '<span class="badge">免費</span>　前進、左轉、右轉' : `<span class="badge plus">Plus</span>　學會用「重複」${open ? '' : ' 🔒'}`}</h3><div class="levels">`;
      LEVELS.forEach((L, n) => {
        if (L.stage !== stage) return;
        const st = Save.d.code.stars[n] || 0, prevOk = n === 0 || (Save.d.code.stars[n - 1] || 0) > 0 || (LEVELS[n - 1].stage !== stage && open);
        const locked = !open, closed = !prevOk;
        html += `<button class="lv ${locked ? 'locked' : ''} ${!locked && !closed && !st ? 'next' : ''}" data-n="${n}" ${closed && !locked ? 'disabled' : ''} aria-label="第 ${n + 1} 關">${locked ? '🔒' : ''}<b>${n + 1}</b><span class="st">${'★'.repeat(st)}${'☆'.repeat(st ? 3 - st : 0)}</span></button>`;
      });
      html += '</div></div>';
    }
    box.innerHTML = html;
    box.querySelectorAll('.lv').forEach((b) => b.addEventListener('click', () => {
      const n = +b.dataset.n;
      if (!stageOpen(g, LEVELS[n].stage)) { App.plusLocked(g, LEVELS[n].stage); return; }
      $('code-select').hidden = true; this.load(n);
    }));
    $('code-select').hidden = false;
    $('code-ui').hidden = true;
    App.setTitle('⚓ 程式船長', '選關卡');
    this.load(clamp(Object.keys(Save.d.code.stars).length, 0, LEVELS.length - 1), true);
    Voice.say('程式船長！選一關開始吧。');
  },
  load(n, preview) {
    this.level = n; this.prog = []; this.running = false; this.queue = []; this.anim = null;
    const L = LEVELS[n], P = this.P = parseLevel(L);
    this.board.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });   // 礁石的 InstancedMesh 要釋放，不然每次換關都留在 GPU
    this.board.clear();
    const ox = (P.w - 1) / 2, oz = (P.h - 1) / 2;
    this.pos = (i, j) => new THREE.Vector3(i - ox, 0, j - oz);
    for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) {
      const v = this.pos(i, j), goal = P.goal.i === i && P.goal.j === j;
      mesh(boxGeo(0.94, 0.3, 0.94), mat(goal ? '#f0d69a' : (i + j) % 2 ? '#4aa8dc' : '#5ab4e4', { transparent: !goal, opacity: goal ? 1 : 0.92 }), v.x, -0.05, v.z, this.board);
      if (P.rock.has(i + ',' + j)) { const r = voxels([[-0.15, 0.25, -0.1, '#8c847a'], [0.15, 0.22, 0.12, '#a29a90'], [0, 0.45, 0, '#7c746c'], [0.18, 0.4, -0.15, '#9a9288']], 0.32); r.position.copy(v); this.board.add(r); }
    }
    const lh = makeLighthouse(); lh.scale.setScalar(0.55); lh.position.copy(this.pos(P.goal.i, P.goal.j)).setY(0.1); this.board.add(lh);
    this.boatState = { i: P.start.i, j: P.start.j, d: P.start.d };
    this.placeBoat();
    if (preview) { this.frame(); return; }
    $('code-ui').hidden = false;
    $('card-repeat').hidden = L.stage < 2;
    App.setTitle('⚓ 程式船長', `第 ${n + 1} 關`);
    this.say(L.hint);
    Voice.say(L.hint);
    this.render();
    this.frame();   // 作答面板排好之後才量得到高度
  },
  frame() {
    const box = new THREE.Box3().setFromObject(this.board).expandByObject(this.boat);
    fitAbovePanel($('code-ui'), box, [0, 1.3, 1]);
  },
  placeBoat() {
    const s = this.boatState, v = this.pos(s.i, s.j);
    this.boat.position.set(v.x, 0.02, v.z); this.boat.rotation.set(0, -s.d * Math.PI / 2, 0);
  },
  say(text, small) { $('code-say').innerHTML = text + (small ? `<small>${small}</small>` : ''); },
  add(cmd) {
    if (this.running) return;
    if (this.prog.length >= LEVELS[this.level].slots) { Sound.play('oops'); this.say('指令格滿了！', '試試看用「重複」，或換一條比較短的路'); return; }
    this.prog.push(cmd === 'P' ? { c: 'P', n: 2 } : { c: cmd });
    Sound.play('pop'); this.render();
  },
  tapCard(k) {
    if (this.running) return;
    const card = this.prog[k];
    if (card.c === 'P') { card.n = card.n >= 6 ? 2 : card.n + 1; Sound.play('click'); }
    else { this.prog.splice(k, 1); Sound.play('back'); }
    this.render();
  },
  render(now = -1) {
    const L = LEVELS[this.level], icon = { F: '⬆️', L: '↩️', R: '↪️', P: '🔁' };
    let html = this.prog.map((c, k) => `<button class="ccard ${c.c} ${k === now ? 'now' : ''}" data-k="${k}" aria-label="${c.c === 'P' ? '重複 ' + c.n + ' 次' : { F: '前進', L: '左轉', R: '右轉' }[c.c]}">${icon[c.c]}${c.c === 'P' ? `<small>×${c.n}</small>` : ''}</button>`).join('');
    // 格數少（9 格以內）就把空格全部畫出來；格數多的關卡只畫下一個空格，剩幾格看下面的文字，
    // 不然 21 個空格會把作答面板撐到整個螢幕，蓋住地圖
    const empty = L.slots <= 9 ? L.slots - this.prog.length : Math.min(1, L.slots - this.prog.length);
    for (let k = 0; k < empty; k++) html += '<span class="ccard empty"></span>';
    $('program').innerHTML = html;
    $('code-slots').textContent = `已經用了 ${this.prog.length} / ${L.slots} 格　·　點卡片可以拿掉${L.stage > 1 ? '，點 🔁 可以改次數' : ''}`;
    $('code-run').disabled = this.running || !this.prog.length;
  },
  run() {
    if (this.running || !this.prog.length) return;
    // 展開「重複」：🔁×3 + 前進 = 前進三次
    this.queue = [];
    for (let k = 0; k < this.prog.length; k++) {
      const c = this.prog[k];
      if (c.c === 'P') { const nx = this.prog[k + 1]; if (nx && nx.c !== 'P') { for (let r = 0; r < c.n; r++) this.queue.push({ c: nx.c, src: k + 1 }); k++; } continue; }
      this.queue.push({ c: c.c, src: k });
    }
    this.boatState = { i: this.P.start.i, j: this.P.start.j, d: this.P.start.d };
    this.placeBoat();
    this.running = true; this.wait = 0.3;
    this.say('出發囉！');
    Sound.play('click');
    this.render();
  },
  nextStep() {
    if (!this.queue.length) { this.finish(false); return; }
    const st = this.queue.shift(), s = this.boatState;
    this.render(st.src);
    const from = this.boat.position.clone(), fromA = this.boat.rotation.y;
    if (st.c === 'L' || st.c === 'R') {
      s.d = (s.d + (st.c === 'L' ? 3 : 1)) % 4;
      this.anim = { type: 'turn', t: 0, dur: 0.35, fromA, toA: fromA + (st.c === 'L' ? Math.PI / 2 : -Math.PI / 2) };
      Sound.play('turn');
    } else {
      const ni = s.i + DIRS[s.d][0], nj = s.j + DIRS[s.d][1];
      if (!freeCell(this.P, ni, nj)) { this.anim = { type: 'bump', t: 0, dur: 0.5, from, dir: new THREE.Vector3(DIRS[s.d][0], 0, DIRS[s.d][1]) }; Sound.play('bump'); return; }
      s.i = ni; s.j = nj;
      this.anim = { type: 'move', t: 0, dur: 0.42, from, to: this.pos(ni, nj).setY(0.02) };
      Sound.play('step');
    }
  },
  update(dt, t) {
    this.sea(t);
    this.arrow.position.y = 0.35 + Math.sin(t * 5) * 0.05;
    if (!this.running) { this.boat.position.y = 0.02 + Math.sin(t * 2) * 0.03; return; }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.nextStep(); return; }
    const a = this.anim;
    if (!a) return;
    a.t += dt / a.dur;
    const u = ease(Math.min(1, a.t));
    if (a.type === 'move') this.boat.position.lerpVectors(a.from, a.to, u).setY(0.02 + Math.sin(u * Math.PI) * 0.12);
    if (a.type === 'turn') this.boat.rotation.y = lerp(a.fromA, a.toA, u);
    if (a.type === 'bump') { const k = Math.sin(Math.min(1, a.t) * Math.PI) * 0.3; this.boat.position.copy(a.from).addScaledVector(a.dir, k); }
    if (a.t >= 1) {
      this.anim = null;
      if (a.type === 'bump') { this.finish(false, true); return; }
      const s = this.boatState;
      if (s.i === this.P.goal.i && s.j === this.P.goal.j) { this.finish(true); return; }
      this.wait = 0.08;
    }
  },
  finish(ok, bumped) {
    this.running = false; this.queue = [];
    this.render();
    if (!ok) {
      Sound.play('oops');
      this.say(bumped ? '哎呀，撞到了！' : '還沒到燈塔喔！', '看看哪一張卡要換，再出發一次');
      Voice.say(bumped ? '哎呀，撞到了！再試一次。' : '還沒到燈塔喔，再試一次。');
      setTimeout(() => { if (!this.running && App.mode === 'code') { this.boatState = { i: this.P.start.i, j: this.P.start.j, d: this.P.start.d }; this.placeBoat(); } }, 900);
      return;
    }
    const L = LEVELS[this.level], used = this.prog.length;
    const stars = used <= L.best ? 3 : used <= L.best + 2 ? 2 : 1;
    const prev = Save.d.code.stars[this.level] || 0;
    if (stars > prev) Save.d.code.stars[this.level] = stars;
    const earned = App.reward('code', stars);
    Sound.play('win');
    const nextN = this.level + 1, g = game('code');
    const actions = [{ label: '再玩一次', fn: () => this.load(this.level) }];
    if (nextN < LEVELS.length) {
      if (stageOpen(g, LEVELS[nextN].stage)) actions.push({ label: '下一關 ▶', cls: 'primary', fn: () => this.load(nextN) });
      else actions.push({ label: '🔒 第 2 階段', cls: 'plus', fn: () => App.plusLocked(g, 2) });
    }
    actions.push({ label: '選關卡', fn: () => this.showSelect() });
    App.modal('⚓', '到燈塔了！', `${App.starsHtml(stars)}<p>用了 ${used} 張卡${stars < 3 ? `<br><small>最少只要 ${L.best} 張，挑戰看看！</small>` : '，是最短的走法！'}</p><p>🐚 +${earned}</p>`, actions);
    Voice.say(stars === 3 ? '太棒了！是最短的走法！' : '到燈塔了！做得好！');
  },
  enter() { $('b-home').hidden = false; this.showSelect(); },
  exit() { $('code-ui').hidden = true; $('code-select').hidden = true; this.running = false; },
};

