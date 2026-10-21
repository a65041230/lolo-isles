// ───────────── 家長導覽：第一次打開時，先給家長看 ─────────────
// 也用在「重看導覽」（tour）和「變更密碼」（pin）
const Setup = {
  step: 0, mode: 'first', pin1: '', pin2: '', pinStage: 1, age: '7-8', kidsDraft: [],
  pages: ['welcome', 'kids', 'cards', 'time', 'pin', 'plans', 'handoff'],
  open(mode = 'first') {
    this.mode = mode;
    this.pages = mode === 'pin' ? ['pin'] : mode === 'tour' ? ['welcome', 'cards', 'time', 'plans'] : ['welcome', 'kids', 'cards', 'time', 'pin', 'plans', 'handoff'];
    this.step = 0; this.pin1 = ''; this.pin2 = ''; this.pinStage = 1;
    $('setup').hidden = false;
    this.render();
  },
  close() { $('setup').hidden = true; },
  page() { return this.pages[this.step]; },
  render() {
    const p = this.page(), s = Save.s;
    $('setup-steps').innerHTML = this.pages.length > 1 ? this.pages.map((_, i) => `<i class="${i <= this.step ? 'on' : ''}"></i>`).join('') : '';
    let html = '';
    if (p === 'welcome') html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">歡迎來到腦力小島</h2>
      <p>腦力小島是給 <b>5～10 歲</b>孩子的腦力小遊戲。每個遊戲練習一種能力：排出程式的步驟、記住順序、找出規律……</p>
      <ul><li>每天玩 <b>10～20 分鐘</b>就夠了</li><li>沒有廣告，不收集孩子的個人資料</li><li>購買和設定都在家長密碼後面，孩子不會看到價格</li></ul>
      <p class="hint">${this.mode === 'first' ? '接下來大約 3 分鐘：建立孩子資料、了解遊戲、設定時間和家長密碼。' : '這是導覽的重看版本。'}</p>`;
    if (p === 'kids') {
      html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">誰會來玩？</h2>
        <p>只需要<b>暱稱</b>和<b>年齡層</b>，年齡層用來決定遊戲一開始的難度。不用真名、照片或生日。</p>
        ${this.kidsDraft.map((k, i) => `<div class="kid-row"><span class="who">🙂 ${esc(k.name)}<small>${AGES[k.age]}</small></span><button data-rm="${i}">移除</button></div>`).join('')}
        <div class="kid-add"><input type="text" id="setup-name" maxlength="8" placeholder="暱稱，例如：小安" aria-label="孩子的暱稱"><div class="seg" id="setup-age">${Object.entries(AGES).map(([k, v]) => `<button data-a="${k}" class="${this.age === k ? 'on' : ''}">${v}</button>`).join('')}</div><button class="btn" id="setup-add">＋ 加入</button></div>
        <p class="hint">家裡有兄弟姊妹，可以加好幾位，每個人有自己的進度。之後也能在家長專區新增。</p><p class="err" id="setup-err"></p>`;
    }
    if (p === 'cards') html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">每個遊戲練什麼</h2>
      <p class="hint">✅ 有研究支持　⚠️ 遊戲裡會進步，能不能延伸到生活和課業，研究結果不一致。我們不說「提升 IQ」「開發右腦」這類沒有根據的話。</p>
      <div class="pcards">${cardsHtml()}</div>`;
    if (p === 'time') html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">遊玩時間</h2>
      <p>每天可以玩多久：</p><div class="seg" id="setup-limit">${[15, 20, 30, 45, 60, 0].map((m) => `<button data-m="${m}" class="${s.limit === m ? 'on' : ''}">${m ? m + ' 分鐘' : '不限制'}</button>`).join('')}</div>
      <p>睡覺時間（這段時間進不了遊戲，到早上 7 點）：</p><div class="seg" id="setup-bed">${['20:30', '21:00', '21:30', '22:00', ''].map((t) => `<button data-t="${t}" class="${s.bed === t ? 'on' : ''}">${t || '不設定'}</button>`).join('')}</div>
      <label class="toggle" style="background:#eef3fa"><input type="checkbox" id="setup-break" ${s.breakRemind ? 'checked' : ''}> 每玩 15 分鐘，提醒孩子起來動一動、看看遠方</label>
      <p class="hint">時間到的時候，小島的動物會說「我們都想睡覺了」，正在玩的那一局可以玩完。</p>`;
    if (p === 'pin') html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">${this.pinStage === 1 ? '設定家長密碼' : '再輸入一次'}</h2>
      <p>進入家長專區、解鎖 Plus 內容時都要輸入。請設一組孩子不知道的 4 位數字。</p>
      <div class="pin-dots" id="setup-pin">${'●'.repeat((this.pinStage === 1 ? this.pin1 : this.pin2).length)}${'○'.repeat(4 - (this.pinStage === 1 ? this.pin1 : this.pin2).length)}</div>
      <div class="keypad" id="setup-keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, ''].map((k) => k === '' ? '<span></span>' : `<button data-k="${k}" aria-label="${k === '⌫' ? '刪除' : k}">${k}</button>`).join('')}</div>
      <p class="err" id="setup-err"></p><p class="hint">忘記密碼時，可以回答一題大人的乘法題來重設。</p>`;
    if (p === 'plans') html = `<span class="for">給爸爸媽媽看</span><h2 id="setup-title">免費與 Plus</h2>
      <div class="plans"><div class="plan"><b>免費</b><ul><li>記憶小島、規律工廠、紅綠燈小貓、影子偵探：全部免費</li><li>每個 Plus 遊戲的第 1 階段都能免費試玩</li></ul></div>
      <div class="plan plus"><b>Plus（規劃中）</b><ul><li>程式船長第 2 階段之後</li><li>方塊建築師、天平小島的進階階段</li><li>每月新關卡、家長成長報告</li></ul></div></div>
      <p>Plus 目前<b>還沒有開放購買</b>，這個版本不會收任何費用。之後開放時，購買只會出現在家長專區。</p>${TRIAL_OPEN ? '<p>🎁 試玩期間：Plus 的內容也全部免費開放。</p>' : ''}`;
    if (p === 'handoff') html = `<h2 id="setup-title">設定完成！</h2><p>請把裝置交給孩子 🙌</p><p class="hint">之後點右上角的 👪，輸入家長密碼就能回來調整。</p>`;
    $('setup-body').innerHTML = html;
    $('setup-back').hidden = this.step === 0;
    $('setup-next').textContent = p === 'handoff' ? '交給孩子 ▶' : this.step === this.pages.length - 1 ? '完成' : '下一步';
    $('setup-next').hidden = p === 'pin';
    this.bind(p);
  },
  bind(p) {
    const s = Save.s;
    if (p === 'kids') {
      $('setup-age').querySelectorAll('button').forEach((b) => b.onclick = () => { this.age = b.dataset.a; const n = $('setup-name').value; this.render(); $('setup-name').value = n; });
      const add = () => { const n = $('setup-name').value.trim(); if (!n) { $('setup-err').textContent = '請輸入暱稱'; return; } this.kidsDraft.push({ name: n.slice(0, 8), age: this.age }); this.render(); };
      $('setup-add').onclick = add;
      $('setup-name').onkeydown = (e) => { if (e.key === 'Enter') add(); };
      $('setup-body').querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { this.kidsDraft.splice(+b.dataset.rm, 1); this.render(); });
    }
    if (p === 'time') {
      $('setup-limit').querySelectorAll('button').forEach((b) => b.onclick = () => { s.limit = +b.dataset.m; Save.put(); this.render(); });
      $('setup-bed').querySelectorAll('button').forEach((b) => b.onclick = () => { s.bed = b.dataset.t; Save.put(); this.render(); });
      $('setup-break').onchange = (e) => { s.breakRemind = e.target.checked; Save.put(); };
    }
    if (p === 'pin') {
      $('setup-keypad').onclick = (e) => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        const k = b.dataset.k, key = this.pinStage === 1 ? 'pin1' : 'pin2';
        if (k === '⌫') this[key] = this[key].slice(0, -1); else if (this[key].length < 4) this[key] += k;
        if (this[key].length < 4) { this.render(); return; }
        if (this.pinStage === 1) { this.pinStage = 2; this.render(); return; }
        if (this.pin1 !== this.pin2) { this.pin1 = ''; this.pin2 = ''; this.pinStage = 1; this.render(); $('setup-err').textContent = '兩次輸入不一樣，請重新設定'; Sound.play('oops'); return; }
        Save.root.pin = hashPin(this.pin1); Save.put();
        Sound.play('ok');
        if (this.mode === 'pin') { this.close(); toast('家長密碼已設定'); return; }
        this.next();
      };
    }
  },
  next() {
    const p = this.page();
    if (p === 'kids') {
      const n = $('setup-name').value.trim();
      if (n) this.kidsDraft.push({ name: n.slice(0, 8), age: this.age });
      if (!this.kidsDraft.length && !Save.root.kids.length) { $('setup-err').textContent = '請至少加入一位孩子'; return; }
    }
    if (this.step < this.pages.length - 1) { this.step++; this.render(); $('setup-body').scrollIntoView({ block: 'start' }); return; }
    this.finish();
  },
  finish() {
    this.close();
    if (this.mode !== 'first') { toast('導覽看完了'); return; }
    for (const k of this.kidsDraft) Save.addKid(k.name, k.age);
    this.kidsDraft = [];
    Save.root.setupDone = true;
    Save.useKid(Save.root.kids[0].id);
    Save.put();
    Who.open();
  },
};

