// ───────────── 家長門檻與家長專區 ─────────────
// 門檻：家長自設的 4 位數密碼（9～10 歲的孩子算得出乘法題，所以乘法只用在「忘記密碼」）
const Parent = {
  mode: 'pin', answer: 0, typed: '', scrollTo: null, onOk: null, newAge: '7-8',
  init() {
    $('keypad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map((k) => `<button data-k="${k}" aria-label="${k === '⌫' ? '刪除' : k === '✓' ? '確定' : k}">${k}</button>`).join('');
    $('keypad').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === '⌫') this.typed = this.typed.slice(0, -1);
      else if (k === '✓') { this.check(); return; }
      else if (this.typed.length < 4) this.typed += k;
      this.showTyped();
      if (this.mode === 'pin' && this.typed.length === 4) this.check();
    });
    $('gate-cancel').onclick = () => { $('gate').hidden = true; };
    $('gate-forgot').onclick = () => this.ask(this.scrollTo, 'reset');
    $('parent-close').onclick = () => { $('parent').hidden = true; App.refreshTop(); };
    $('p-preview').onchange = (e) => { Save.root.plusPreview = e.target.checked; Save.put(); toast(e.target.checked ? 'Plus 預覽開啟（測試用，不收費）' : 'Plus 預覽關閉'); };
    $('p-voice').onchange = (e) => { Save.s.voice = e.target.checked; Save.put(); };
    $('p-break').onchange = (e) => { Save.s.breakRemind = e.target.checked; Save.put(); };
    $('p-motion').onchange = (e) => { Save.s.reduceMotion = e.target.checked; Save.put(); applyDisplaySettings(); };
    $('p-shadows').onchange = (e) => { Save.s.shadows = e.target.checked; Save.put(); applyDisplaySettings(); };
    $('p-pin').onclick = () => { $('parent').hidden = true; Setup.open('pin'); };
    $('p-tour').onclick = () => { $('parent').hidden = true; Setup.open('tour'); };
    $('p-kid-add').onclick = () => {
      const name = $('p-kid-name').value.trim();
      if (!name) { toast('請先輸入暱稱'); return; }
      Save.addKid(name, this.newAge); Save.put();
      $('p-kid-name').value = ''; this.render(); toast(`已新增 ${name}`);
    };
    $('p-reset').onclick = () => {
      if ($('p-reset').dataset.confirm) { Save.resetKid(); $('p-reset').textContent = '重設目前孩子的進度'; delete $('p-reset').dataset.confirm; this.render(); App.refreshTop(); toast('進度已經重設'); }
      else { $('p-reset').dataset.confirm = '1'; $('p-reset').textContent = '再按一次確定重設（這位孩子的貝殼和星星都會清空）'; }
    };
  },
  // mode：pin（輸入密碼）／math（還沒設密碼）／reset（忘記密碼，用乘法題清除密碼）
  ask(scrollTo, mode) {
    this.scrollTo = scrollTo || null;
    this.mode = mode || (Save.root.pin ? 'pin' : 'math');
    this.typed = '';
    if (this.mode === 'pin') {
      $('gate-sub').textContent = '輸入家長密碼'; $('gate-q').textContent = '';
    } else {
      const a = randInt(12, 19), b = randInt(3, 9);
      this.answer = a * b;
      $('gate-sub').textContent = this.mode === 'reset' ? '回答這一題，就能清除舊密碼、重新設定' : '回答這一題，就能進入家長專區';
      $('gate-q').textContent = `${a} × ${b} = ?`;
    }
    $('gate-forgot').hidden = this.mode !== 'pin';
    this.showTyped();
    $('gate').hidden = false;
  },
  showTyped() { $('gate-in').textContent = this.mode === 'pin' ? '●'.repeat(this.typed.length) + '○'.repeat(4 - this.typed.length) : this.typed; },
  check() {
    const ok = this.mode === 'pin' ? hashPin(this.typed) === Save.root.pin : +this.typed === this.answer;
    if (!ok) { this.typed = ''; this.showTyped(); if (this.mode !== 'pin') $('gate-in').textContent = '再試一次'; Sound.play('oops'); return; }
    $('gate').hidden = true;
    if (this.mode === 'reset') { Save.root.pin = null; Save.put(); toast('舊密碼已清除，請設定新密碼'); Setup.open('pin'); return; }
    this.open();
  },
  open() {
    this.render();
    $('parent').hidden = false;
    if (this.scrollTo) setTimeout(() => $(this.scrollTo).scrollIntoView({ behavior: 'smooth' }), 50);
  },
  render() {
    const d = Save.d, s = Save.s, kid = Save.kid(), mins = Math.floor(d.daily.seconds / 60);
    $('p-kids').innerHTML = Save.root.kids.map((k) => `<div class="kid-row ${k.id === Save.root.current ? 'on' : ''}"><span class="who">${k.buddy ? BUDDIES[k.buddy][0] : '🙂'} ${esc(k.name)}<small>${AGES[k.age]}・🐚 ${k.prog.shells}</small></span>${k.id === Save.root.current ? '<span class="hint">現在玩的人</span>' : `<button data-use="${k.id}">換成他</button>`}${Save.root.kids.length > 1 ? `<button data-del="${k.id}">刪除</button>` : ''}</div>`).join('') || '<p class="hint">還沒有孩子資料</p>';
    $('p-kids').querySelectorAll('[data-use]').forEach((b) => b.onclick = () => { Save.useKid(b.dataset.use); Save.put(); this.render(); App.refreshTop(); });
    $('p-kids').querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
      if (b.dataset.sure) { Save.removeKid(b.dataset.del); this.render(); App.refreshTop(); toast('已刪除'); }
      else { b.dataset.sure = '1'; b.textContent = '再按一次確定'; }
    });
    $('p-kid-age').innerHTML = Object.entries(AGES).map(([k, v]) => `<button data-a="${k}" class="${this.newAge === k ? 'on' : ''}">${v}</button>`).join('');
    $('p-kid-age').querySelectorAll('button').forEach((b) => b.onclick = () => { this.newAge = b.dataset.a; this.render(); });
    $('p-today').innerHTML = `${kid ? esc(kid.name) + ' ' : ''}今天玩了 <b class="num">${mins}</b> 分鐘，完成 <b class="num">${d.daily.done.filter((x) => dailyMission().includes(x)).length}</b> / ${DAILY_N} 個今日任務。累積 🐚 <b class="num">${d.shells}</b> 個貝殼。`;
    $('p-limit').innerHTML = [15, 20, 30, 45, 60, 0].map((m) => `<button data-m="${m}" class="${s.limit === m ? 'on' : ''}">${m ? m + ' 分鐘' : '不限制'}</button>`).join('');
    $('p-limit').querySelectorAll('button').forEach((b) => b.onclick = () => { s.limit = +b.dataset.m; Save.put(); this.render(); });
    $('p-bed').innerHTML = ['20:30', '21:00', '21:30', '22:00', ''].map((t) => `<button data-t="${t}" class="${s.bed === t ? 'on' : ''}">${t || '不設定'}</button>`).join('');
    $('p-bed').querySelectorAll('button').forEach((b) => b.onclick = () => { s.bed = b.dataset.t; Save.put(); this.render(); });
    const cleared = Object.keys(d.code.stars).length;
    const skills = [
      ['運算思維', cleared / LEVELS.length, `${cleared}/${LEVELS.length} 關`],
      ['記憶力', Math.min(1, d.memory.best / 9), `記住 ${d.memory.best} 個`],
      ['找規律', (d.pattern.best || 1) / 9, `難度 ${d.pattern.best || 1}/9`],
      ['認知彈性', (d.pattern.sortBest || 0) / 100, d.pattern.sortBest ? `答對 ${d.pattern.sortBest}%` : '還沒玩'],
      ['專注（先停一下）', (d.gonogo.best || 0) / 100, d.gonogo.rounds ? `答對 ${d.gonogo.best}%` : '還沒玩'],
      ['換角度思考', (d.shadow.best || 0) / 8, d.shadow.rounds ? `答對 ${d.shadow.best}/8` : '還沒玩'],
      ['空間推理', (d.build.best || 0) / 3, d.build.rounds ? `最高 ${d.build.best} 顆星` : '還沒玩'],
      ['數感', (d.scale.best || 0) / 3, d.scale.rounds ? `最高 ${d.scale.best} 顆星` : '還沒玩'],
    ];
    $('p-skills').innerHTML = skills.map(([n, v, t]) => `<div class="bar"><span>${n}</span><span class="track"><span class="fill" style="width:${Math.round(v * 100)}%"></span></span><span class="v">${t}</span></div>`).join('');
    $('p-gng').innerHTML = gngStatsHtml(d.gonogo.hist || []);
    $('p-cards').innerHTML = cardsHtml();
    $('p-preview').checked = !!Save.root.plusPreview;
    $('p-trial-note').hidden = !TRIAL_OPEN;
    $('p-preview-row').hidden = TRIAL_OPEN;
    $('p-voice').checked = !!s.voice;
    $('p-motion').checked = !!s.reduceMotion;
    $('p-shadows').checked = s.shadows !== false;
    $('p-break').checked = !!s.breakRemind;
  },
};
// 家長頁：紅綠燈小貓的趨勢（最近一局、最近 5 局平均、跟更早 5 局比）＋兩條小折線
function gngStatsHtml(hist) {
  if (!hist.length) return '<p class="hint">還沒玩過紅綠燈小貓</p>';
  const avg = (arr, k) => Math.round(arr.reduce((a, r) => a + r[k], 0) / arr.length);
  const recent = hist.slice(-5), older = hist.slice(-10, -5), last = hist[hist.length - 1];
  const sec = (ms) => (ms / 1000).toFixed(2) + ' 秒';
  // better：數字變大是進步（up）還是變小是進步（down）
  const rows = [
    ['🦊 忍住率', 'stop', (v) => v + '%', 'up', '狐狸出現時忍住沒按的比例'],
    ['🐱 按到率', 'go', (v) => v + '%', 'up', '貓咪出現時有按到的比例'],
    ['⏱ 平均反應', 'rt', sec, 'down', '看到貓咪到按下去的時間'],
    ['🎯 反應起伏', 'sd', (v) => '±' + sec(v), 'down', '每次反應時間差多少，越小越穩'],
  ];
  const trend = (k, dir) => {
    if (older.length < 3) return '';
    const diff = avg(recent, k) - avg(older, k), good = dir === 'up' ? diff > 0 : diff < 0;
    const small = k === 'rt' || k === 'sd' ? Math.abs(diff) < 20 : Math.abs(diff) < 3;
    return small ? '<span class="hint">持平</span>' : `<span style="color:${good ? 'var(--leaf)' : 'var(--muted)'}">${good ? '進步' : '退一點'}</span>`;
  };
  const spark = (k, dir) => {
    const vals = hist.map((r) => r[k]); if (vals.length < 2) return '';
    const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1, W = 120, H = 28;
    // 畫成「越高越好」：反應時間、起伏是越小越好，所以上下翻過來
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${dir === 'up' ? H - ((v - lo) / span) * H : ((v - lo) / span) * H}`).join(' ');
    return `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W}" height="${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--leaf)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  };
  const head = `<p style="margin:4px 0 8px">玩了 <b class="num">${hist.length}</b> 局${hist.length >= 20 ? '（只保留最近 20 局）' : ''}，最近一次 ${last.d.replace(/^\d+-/, '').replace('-', '/')}</p>`;
  const table = rows.map(([name, k, fmt, dir, tip]) => `<div class="gstat"><span><b>${name}</b><small>${tip}</small></span><span class="num">${fmt(last[k])}</span><span class="num">${fmt(avg(recent, k))}</span><span>${trend(k, dir)}</span><span>${spark(k, dir)}</span></div>`).join('');
  return head + '<div class="gstat ghead"><span></span><span>最近一局</span><span>近 5 局平均</span><span>跟之前比</span><span>趨勢（越高越好）</span></div>' + table;
}
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

