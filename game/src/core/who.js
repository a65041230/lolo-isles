// ───────────── 誰要玩？＋選一個動物夥伴 ─────────────
const Who = {
  open() {
    const kids = Save.root.kids;
    if (kids.length === 1) { this.choose(kids[0].id); return; }
    $('who-title').textContent = '誰要玩？';
    $('who-sub').textContent = '點自己的名字';
    $('who-grid').innerHTML = kids.map((k) => `<button class="who-btn" data-id="${k.id}"><span class="face">${k.buddy ? BUDDIES[k.buddy][0] : '🙂'}</span>${esc(k.name)}<small>🐚 ${k.prog.shells}</small></button>`).join('');
    $('who-grid').querySelectorAll('[data-id]').forEach((b) => b.onclick = () => { Sound.play('click'); this.choose(b.dataset.id); });
    $('who').hidden = false;
    Voice.say('誰要玩呢？點自己的名字。');
  },
  choose(id) {
    Save.useKid(id); Save.put();
    const k = Save.kid();
    if (!k.buddy) { this.pickBuddy(k); return; }
    $('who').hidden = true;
    this.greet(k);
  },
  pickBuddy(k) {
    $('who-title').textContent = `${k.name}，選一個好朋友！`;
    $('who-sub').textContent = '牠會在小島上陪你玩';
    $('who-grid').innerHTML = Object.entries(BUDDIES).map(([id, [e, n]]) => `<button class="who-btn" data-b="${id}"><span class="face">${e}</span>${n}</button>`).join('');
    $('who-grid').querySelectorAll('[data-b]').forEach((b) => b.onclick = () => { k.buddy = b.dataset.b; Save.put(); Sound.play('ok'); $('who').hidden = true; this.greet(k); });
    $('who').hidden = false;
    Voice.say(`${k.name}，選一個好朋友吧！`, 'sys.pickBuddy');   // 名字是家長輸入的，配音版不念名字
  },
  greet(k) {
    App.refreshTop();
    const [e, n] = BUDDIES[k.buddy];
    toast(`嗨，${k.name}！我是${n}，一起去小島玩吧！`, e);
    Voice.say(`嗨，${k.name}！我是${n}，一起去小島玩吧！`, 'buddy.' + k.buddy);
    if (App.isBedtime()) App.bedScreen();
    else if (App.overLimit()) App.restScreen();
    else Story.check();   // 換了孩子：燈塔改成這位孩子的進度（洛洛的自我介紹等玩完第一局才出現）
  },
};

