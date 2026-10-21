const App = {
  mode: 'hub', started: false,
  go(mode) {
    Voice.stop();
    $('modal').hidden = true;
    SCENES[this.mode].exit && SCENES[this.mode].exit();
    camera.clearViewOffset();   // 每個場景自己決定要不要把畫面中心移到作答面板上方
    lastPanelH = {};
    this.mode = mode;
    $('b-home').hidden = mode === 'hub';
    $('game-title').hidden = mode === 'hub';
    $('mission').hidden = mode !== 'hub';
    SCENES[mode].enter();
    this.refreshTop();
  },
  setTitle(t, sub) { $('game-title').innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; },
  openGame(id) {
    Sound.play('click');
    const g = game(id);
    if (!g.ready) {
      this.modal(g.icon, `${g.name}`, `<p>這座島上的「${g.place}」還在蓋，<br>敬請期待！</p><p><small>${g.plan === 'free' ? '這是免費遊戲' : 'Plus 遊戲，第 1 階段可以免費試玩'}　·　練習：${g.skill}</small></p>`, [{ label: '好的', cls: 'primary', fn: () => this.closeModal() }]);
      return;
    }
    if (this.isBedtime()) { this.bedScreen(); return; }
    if (this.overLimit()) { this.restScreen(); return; }
    this.showTutorial(id, () => this.go(id));
  },
  // 每個遊戲第一次玩之前，先看 2～3 步新手示範（看過一次就不會再自動出現，可開語音念）
  showTutorial(id, after) {
    const steps = TUTORIALS[id] || [];
    if (!steps.length || Save.d.tutorials[id]) { after(); return; }
    const g = game(id);
    let i = 0;
    const show = () => {
      const last = i === steps.length - 1;
      Voice.say(steps[i]);
      this.modal(LOLO_ICON, `洛洛教你玩${g.name}`, `<p>${steps[i]}</p><p class="hint">${g.icon} 第 ${i + 1} / ${steps.length} 步</p>`, [
        { label: last ? '知道了，開始玩！' : '下一步 ▶', cls: 'primary', fn: () => { if (last) { Save.d.tutorials[id] = true; Save.put(); after(); } else { i++; show(); } } },
      ]);
    };
    show();
  },
  overLimit() { const lim = Save.s.limit; return lim > 0 && Save.d.daily.seconds >= lim * 60; },
  // 睡覺時間：從家長設定的時間到早上 7 點
  isBedtime() {
    const bed = Save.s.bed;
    if (!bed) return false;
    const [h, m] = bed.split(':').map(Number), d = new Date(), now = d.getHours() * 60 + d.getMinutes(), start = h * 60 + m, end = 7 * 60;
    return start > end ? now >= start || now < end : now >= start && now < end;
  },
  bedScreen() {
    this.modal('🌙', '現在是睡覺時間', '<p>小島的動物都睡著了，<br>明天早上再來玩吧！</p><p><small>爸爸媽媽可以在家長專區調整睡覺時間。</small></p>', [
      { label: '晚安', cls: 'primary', fn: () => this.closeModal() },
      { label: '👪 家長專區', fn: () => Parent.ask() },
    ]);
    Voice.say('現在是睡覺時間，小島的動物都睡著了，明天見！');
  },
  // 連續玩 15 分鐘：提醒起來動一動、看看遠方，20 秒後才能按「休息好了」
  streak: 0, idle: 0,
  breakTime() {
    this.streak = 0;
    this.modal('🌿', '休息一下！', '<p>已經玩 15 分鐘囉。<br>站起來伸伸懶腰，看看窗外遠的地方。</p><p class="num" id="break-left" style="font-size:28px">20</p>', [{ label: '休息好了', cls: 'primary', fn: () => this.closeModal() }]);
    const btn = $('m-actions').firstChild; btn.disabled = true;
    let left = 20;
    const t = setInterval(() => { left--; const el = $('break-left'); if (el) el.textContent = left; if (left <= 0 || $('modal').hidden) { clearInterval(t); btn.disabled = false; if (el) el.textContent = '可以回來玩囉！'; } }, 1000);
    Voice.say('已經玩十五分鐘囉，站起來伸伸懶腰，看看遠方。');
  },
  restScreen() {
    this.modal('🌙', '今天玩夠囉！', '<p>讓眼睛休息一下，<br>明天再來找小島的朋友玩！</p><p><small>爸爸媽媽可以在家長專區調整每天的時間。</small></p>', [
      { label: '好的', cls: 'primary', fn: () => this.closeModal() },
      { label: '👪 家長專區', fn: () => Parent.ask() },
    ]);
    Voice.say('今天玩夠囉，讓眼睛休息一下，明天見！');
  },
  plusLocked(g, stage) {
    Sound.play('click');
    this.modal('🔒', `第 ${stage} 階段是 Plus 內容`, `<p>${g.id === 'code' ? '學會用「重複」，把長長的程式變短！' : '更多有挑戰的關卡'}</p><p><small>請爸爸媽媽到家長專區看看。</small></p>`, [
      { label: '👪 請爸媽來看', cls: 'plus', fn: () => Parent.ask('p-plan') },
      { label: '先不要', fn: () => this.closeModal() },
    ]);
  },
  reward(id, stars) {
    Save.d.shells += stars;
    Save.d.story.played = true;
    if (stars >= Story.need()) Story.light(id);   // 燈塔故事線：回小島時才演出（要幾顆星依年齡）
    const d = Save.d.daily;
    if (!d.done.includes(id)) d.done.push(id);
    Save.put();
    this.refreshTop();
    setTimeout(() => Sound.play('coin'), 500);
    if (!d.bonus && dailyMission().every((g) => d.done.includes(g))) {
      d.bonus = true; Save.d.shells += 3; Save.put();
      setTimeout(() => { toast('🎉 今日任務完成！額外送你 3 個貝殼'); Sound.play('sparkle'); this.refreshTop(); }, 1600);
      return stars + 3;
    }
    return stars;
  },
  starsHtml(n) { return `<div class="stars" aria-label="${n} 顆星">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></div>`; },
  refreshTop() {
    $('shell-n').textContent = Save.d.shells;
    const d = Save.d.daily;
    const mission = dailyMission();
    $('mission').innerHTML = `<span class="lb">今日任務</span>${mission.map((id) => `<span class="m ${d.done.includes(id) ? 'done' : ''}" title="${game(id).name}">${game(id).icon}</span>`).join('')}<span class="num">${d.done.filter((x) => mission.includes(x)).length}/${mission.length}</span>`;
    $('b-sound').textContent = Save.s.sound ? '🔊' : '🔇';
    const k = Save.kid();
    $('kid-chip').hidden = !k;
    if (k) $('kid-chip').innerHTML = `${k.buddy ? BUDDIES[k.buddy][0] : '🙂'} <span class="nm">${esc(k.name)}</span>`;
    if (this.mode === 'hub') { Hub.refreshBubbles(); Hub.refreshDecor(); }
  },
  modal(icon, title, html, actions) {
    // icon 可以是 emoji，或程式內建的 SVG 圖示（例如 LOLO_ICON），不放使用者輸入
    $('m-icon')[icon.startsWith('<svg') ? 'innerHTML' : 'textContent'] = icon; $('m-title').textContent = title; $('m-body').innerHTML = html;
    const box = $('m-actions'); box.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.cls || ''); b.textContent = a.label;
      b.onclick = () => { Sound.play('click'); this.closeModal(); a.fn && a.fn(); };
      box.appendChild(b);
    }
    $('modal').hidden = false;
    setTimeout(() => box.firstChild && box.firstChild.focus(), 30);
  },
  closeModal() { $('modal').hidden = true; },
};

