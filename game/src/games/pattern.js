const Pattern = {
  scene: new THREE.Scene(), items: [], level: 1, q: 0, results: [], streak: 0, wrongStreak: 0, firstTry: true, cur: null, busy: false,
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff');
    addLights(S);
    this.sea = makeSea(S, 50);
    mesh(boxGeo(11, 0.5, 4), mat('#f0d69a'), 0, -0.25, 0, S);
    mesh(boxGeo(10, 0.35, 1.5), mat('#3a3a4a'), 0, 0.3, 0, S);
    for (let x = -4.8; x <= 4.8; x += 0.6) { const r = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.56, 8), mat('#8a8a9a'), x, 0.5, 0, S); r.rotation.x = Math.PI / 2; }
    mesh(boxGeo(10, 0.12, 0.12), mat('#ffd23f'), 0, 0.6, 0.8, S); mesh(boxGeo(10, 0.12, 0.12), mat('#ffd23f'), 0, 0.6, -0.8, S);
    // 輸送帶的顏色每幀都會變，要用自己的材質，不能用 mat() 的共用快取（不然同色的東西會一起閃）
    this.belt = mesh(boxGeo(10, 0.05, 1.4), new THREE.MeshStandardMaterial({ color: '#2a2a36', roughness: 0.85, flatShading: true }), 0, 0.5, 0, S);
    mesh(boxGeo(1.6, 2, 1.8), mat('#9fc3d8'), -5.8, 0.9, 0, S);
    mesh(boxGeo(1.6, 2, 1.8), mat('#9fc3d8'), 5.8, 0.9, 0, S);
    this.slotMark = mesh(boxGeo(0.95, 0.04, 0.95), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.6 }), 0, 0.56, 0, S);
    $('choices').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (!b) return; if (this.mode === 'sort') this.sortChoose(+b.dataset.o, b); else this.choose(+b.dataset.o, b); });
  },
  slotX(k, n) { return (k - n / 2) * 1.3; },
  frame() {
    // 題目是輸送帶中段排好的東西（最多 6 個加上「?」那格）；「規則換了！」要看到左右兩個箱子
    const half = this.mode === 'sort' ? 5.6 : 4.6;
    fitAbovePanel($('pat-ui'), new THREE.Box3(new THREE.Vector3(-half, 0.3, -0.9), new THREE.Vector3(half, 1.7, 0.9)), [0, 4.5, 7]);
  },
  enter() {
    $('b-home').hidden = false; $('pat-ui').hidden = false;
    App.setTitle('🏭 規律工廠', '');
    this.frame();
    this.startMode(this.mode || 'next');
  },
  // 兩種玩法：next＝找下一個（找規律）、sort＝規則換了！（先依顏色分、再依形狀分，練認知彈性）
  startMode(mode) {
    this.mode = mode; this.qid = (this.qid || 0) + 1;
    $('pat-mode').innerHTML = [['next', '🔢 找下一個'], ['sort', '🔀 規則換了！']].map(([m, l]) => `<button data-pm="${m}" class="${this.mode === m ? 'on' : ''}">${l}</button>`).join('');
    $('pat-mode').querySelectorAll('button').forEach((b) => b.onclick = () => { Sound.play('click'); this.startMode(b.dataset.pm); });
    $('pat-rule').hidden = mode !== 'sort';
    this.frame();   // 兩種玩法要看的範圍不一樣
    if (mode === 'sort') { this.sortStart(); return; }
    this.level = clamp(Save.d.pattern.level || 1, 1, 9);
    this.q = 0; this.results = []; this.streak = 0; this.wrongStreak = 0; this.total = 8;
    Voice.say('輸送帶上的東西有規律！下一個應該是哪一個？');
    this.ask();
  },
  exit() { $('pat-ui').hidden = true; $('qmark').hidden = true; this.clearItems(); },
  // ── 規則換了！（分類卡片轉換作業）──
  // 左右兩個箱子各有一張樣本（例如紅方塊、藍球），送來的東西顏色像一邊、形狀像另一邊；
  // 規則是「顏色」就看顏色放，規則換成「形狀」就要改看形狀。
  sortStart() {
    const age = (Save.kid() || {}).age || '7-8';
    const per = age === '5-6' ? 5 : 6;
    this.rules = age === '9-10' ? ['color', 'shape', 'color', 'shape'] : ['color', 'shape'];
    this.rules = this.rules.flatMap((r) => Array(per).fill(r));
    this.total = this.rules.length; this.q = 0; this.results = []; this.busy = false;
    const [c1, c2] = shuffle(COLOR_KEYS), [s1, s2] = shuffle(SHAPES);
    this.bins = [{ shape: s1, color: c1, size: 1 }, { shape: s2, color: c2, size: 1 }];
    Voice.say('規則換了！先看顏色，把東西放進一樣顏色的箱子。');
    this.sortAsk(true);
  },
  sortRuleHtml(rule) { return rule === 'color' ? '現在看：<b>🎨 顏色</b>' : '現在看：<b>🔷 形狀</b>'; },
  sortAsk(first) {
    this.clearItems(); this.busy = false; this.firstTry = true; this.qid++;
    const rule = this.rules[this.q], [a, b] = this.bins;
    // 送來的東西一定「一半像左邊、一半像右邊」，孩子必須看規則才知道放哪
    const leftByColor = Math.random() < 0.5;
    const it = leftByColor ? { shape: b.shape, color: a.color, size: 1 } : { shape: a.shape, color: b.color, size: 1 };
    this.cur = { item: it, answer: rule === 'color' ? (leftByColor ? 0 : 1) : (leftByColor ? 1 : 0), rule };
    const m = this.makeItem(it); m.position.set(-9, 0.53 + 0.4 * SIZES[1], 0);
    this.items.push({ m, x: 0, delay: 0, t: 0 });
    this.slotX0 = null; this.slotMark.position.x = 99;
    const changed = !first && this.rules[this.q - 1] !== rule;
    $('pat-rule').innerHTML = this.sortRuleHtml(rule);
    $('pat-rule').classList.toggle('flash', changed);
    if (changed) { Sound.play('sparkle'); Voice.say(rule === 'color' ? '規則換了！現在看顏色！' : '規則換了！現在看形狀！'); }
    $('choices').innerHTML = this.bins.map((o, k) => `<button class="choice bin" data-o="${k}" aria-label="${k ? '右邊' : '左邊'}的箱子：${COLOR_NAME[o.color]}色${SHAPE_NAME[o.shape]}">${itemSVG(o)}<span>${k ? '右箱 ▶' : '◀ 左箱'}</span></button>`).join('');
    $('pat-say').innerHTML = `${changed ? '🔀 規則換了！' : '這個要放哪一箱？'}<small>第 ${this.q + 1} 題 / ${this.total}</small>`;
    this.renderDots();
  },
  sortChoose(k, btn) {
    if (this.busy) return;
    this.busy = true;
    const ok = k === this.cur.answer, id = this.qid;
    this.results[this.q] = ok;
    btn.classList.add(ok ? 'yes' : 'no');
    Sound.play(ok ? 'ok' : 'oops');
    if (!ok) $('pat-say').innerHTML = `${this.cur.rule === 'color' ? '要看顏色喔' : '要看形狀喔'}<small>${this.cur.rule === 'color' ? '顏色一樣的箱子才對' : '形狀一樣的箱子才對'}</small>`;
    const it = this.items[0]; if (it) { it.m.position.x = 0; it.sortTo = k ? 4.6 : -4.6; it.t = 0; }
    setTimeout(() => { if (this.qid !== id || App.mode !== 'pattern') return; this.q++; if (this.q >= this.total) this.sortEnd(); else this.sortAsk(); }, ok ? 900 : 1600);
  },
  sortEnd() {
    const ok = this.results.filter(Boolean).length, pct = Math.round((ok / this.total) * 100);
    const sw = this.rules.findIndex((r) => r !== this.rules[0]), after = this.results.slice(sw).filter(Boolean).length;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    Save.d.pattern.sortBest = Math.max(Save.d.pattern.sortBest || 0, pct); Save.put();
    const earned = App.reward('pattern', stars);
    Sound.play('win');
    App.modal('🔀', `答對 ${ok} / ${this.total}！`, `${App.starsHtml(stars)}<p>正確率 <b class="num">${pct}%</b>，規則換了之後也答對了 <b class="num">${after}</b> 題</p><p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.startMode('sort') },
      { label: '回小島', fn: () => App.go('hub') },
    ]);
    // 配音只錄到「答對了十題」：7～10 歲一局有 12、24 題，超過 10 題改念百分比（配音每 10% 一句，跟紅綠燈一樣四捨五入）
    if (this.total <= 10) Voice.say(`答對了 ${ok} 題！`, 'score.' + ok);
    else { const p10 = Math.round(pct / 10) * 10; Voice.say(`答對了百分之${p10}！`, 'acc.' + p10); }
  },
  clearItems() { for (const it of this.items) this.scene.remove(it.m); this.items = []; },
  makeItem(it) {
    const m = mesh(itemGeo(it.shape), mat(COLORS[it.color]), 0, 0, 0, this.scene);
    m.scale.setScalar(SIZES[it.size]);
    addColorBadge(m, it.color, 0.75 / SIZES[it.size]);
    return m;
  },
  ask() {
    this.clearItems(); this.busy = false; this.firstTry = true; this.qid = (this.qid || 0) + 1;
    const P = this.cur = genPattern(this.level), n = P.seq.length;
    P.seq.forEach((it, k) => {
      const m = this.makeItem(it), x = this.slotX(k, n);
      m.position.set(x - 9, 0.53 + 0.4 * SIZES[it.size], 0);
      this.items.push({ m, x, delay: k * 0.12, t: 0 });
    });
    this.slotX0 = this.slotX(n, n);
    this.slotMark.position.x = this.slotX0;
    $('choices').innerHTML = P.options.map((o, k) => `<button class="choice" data-o="${k}" aria-label="${COLOR_NAME[o.color]}色的${['小', '', '大'][o.size]}${SHAPE_NAME[o.shape]}">${itemSVG(o)}</button>`).join('');
    $('pat-say').innerHTML = `下一個是哪一個？<small>第 ${this.q + 1} 題 / ${this.total}　·　難度 ${this.level}</small>`;
    this.renderDots();
  },
  renderDots() { $('pat-dots').innerHTML = Array.from({ length: this.total || 8 }, (_, k) => `<i class="${this.results[k] === true ? 'ok' : this.results[k] === false ? 'miss' : k === this.q ? 'now' : ''}"></i>`).join(''); },
  choose(k, btn) {
    if (this.busy) return;
    const o = this.cur.options[k];
    if (sameItem(o, this.cur.answer)) {
      this.busy = true; btn.classList.add('yes');
      Sound.play('ok');
      const m = this.makeItem(o); m.position.set(this.slotX0, 3.5, 0);
      this.items.push({ m, x: this.slotX0, drop: 0 });
      this.results[this.q] = this.firstTry;
      if (this.firstTry) { this.streak++; this.wrongStreak = 0; } else { this.streak = 0; }
      if (this.streak >= 2 && this.level < 9) { this.level++; this.streak = 0; }
      const id = this.qid;   // 等待中如果已經重新開始，就不要再跳下一題
      setTimeout(() => { if (this.qid === id) this.advance(); }, 1300);
    } else {
      Sound.play('oops'); btn.classList.add('no'); btn.disabled = true;
      if (this.firstTry) { this.firstTry = false; this.wrongStreak++; if (this.wrongStreak >= 2 && this.level > 1) { this.level--; this.wrongStreak = 0; } }
      $('pat-say').innerHTML = '再看看喔！<small>從頭一個一個數，找出重複的那一組</small>';
    }
  },
  advance() {
    if (App.mode !== 'pattern') return;
    this.q++;
    this.renderDots();
    Save.d.pattern.level = this.level; Save.d.pattern.best = Math.max(Save.d.pattern.best || 1, this.level); Save.put();
    if (this.q >= 8) { this.end(); return; }
    this.ask();
  },
  end() {
    const ok = this.results.filter((r) => r === true).length, stars = ok >= 7 ? 3 : ok >= 5 ? 2 : 1;
    const earned = App.reward('pattern', stars);
    Sound.play('win'); $('qmark').hidden = true;
    App.modal('🏭', '工廠下班囉！', `${App.starsHtml(stars)}<p>8 題裡第一次就答對 <b class="num">${ok}</b> 題</p><p>🐚 +${earned}</p>`, [
      { label: '再玩一次', cls: 'primary', fn: () => this.startMode('next') },
      { label: '回小島', fn: () => App.go('hub') },
    ]);
    Voice.say(`答對了 ${ok} 題！`, 'score.' + ok);
  },
  update(dt, t) {
    this.sea(t);
    this.belt.material.color.setHSL(0.66, 0.12, 0.17 + Math.sin(t * 6) * 0.01);
    for (const it of this.items) {
      if (it.drop !== undefined) { it.drop += dt * 2.2; const u = Math.min(1, it.drop); it.m.position.y = lerp(3.5, 0.53 + 0.4 * it.m.scale.x, u * u); it.m.rotation.y += dt * 4 * (1 - u); continue; }
      if (it.sortTo !== undefined) { it.t += dt; const u = clamp(it.t / 0.6, 0, 1); it.m.position.x = lerp(0, it.sortTo, ease(u)); it.m.position.y = 0.53 + 0.4 * it.m.scale.x + Math.sin(u * Math.PI) * 0.8; continue; }
      it.t += dt;
      const u = clamp((it.t - it.delay) / 0.7, 0, 1);
      it.m.position.x = lerp(it.x - 9, it.x, ease(u));
      it.m.rotation.y = (1 - u) * 3;
    }
    const v = new THREE.Vector3(this.slotX0 || 0, 1.5, 0).project(camera);
    const showQ = this.mode !== 'sort' && !this.busy && App.mode === 'pattern' && $('modal').hidden;
    $('qmark').hidden = !showQ;
    if (showQ) { $('qmark').style.left = ((v.x + 1) / 2) * innerWidth + 'px'; $('qmark').style.top = ((1 - v.y) / 2) * innerHeight + 'px'; }
  },
};

