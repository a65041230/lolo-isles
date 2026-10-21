// ───────────── 主迴圈 ─────────────
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w / h < 0.8 ? 55 : 40; camera.updateProjectionMatrix();
}
addEventListener('resize', () => {
  resize(); const S = SCENES[App.mode]; if (S.frame && App.mode !== 'hub') S.frame();
  renderer.render(S.scene, camera);   // 改大小會清空畫布；面板開著、主迴圈暫停繪製時也要補畫一格
});
let last = performance.now(), saveT = 0;
// 家長專區、導覽、密碼、選人這些大面板打開時，背後的小島不用動：停在最後一格，省電、手機不發燙
const STILL_PANELS = ['parent', 'setup', 'gate', 'who'].map($);
const sceneStill = () => STILL_PANELS.some((el) => !el.hidden);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000;
  last = now;
  const S = SCENES[App.mode], still = sceneStill();
  if (!still) S.update(dt, t);
  if (controls.enabled && !still) controls.update();
  // 只計算真的在玩遊戲的時間
  if (App.started && App.mode !== 'hub' && !document.hidden) {
    Save.d.daily.seconds += dt; saveT += dt; App.streak += dt; App.idle = 0;
    if (saveT > 5) { saveT = 0; Save.checkDay(); Save.put(); }
    if (Save.s.breakRemind && App.streak >= 15 * 60 && $('modal').hidden) App.breakTime();
  } else if (App.started && (App.idle += dt) > 120) App.streak = 0;   // 離開遊戲超過 2 分鐘，就算休息過了
  if (!still) renderer.render(S.scene, camera);
  requestAnimationFrame(frame);
}
$('b-home').onclick = () => { Sound.play('back'); App.go('hub'); };
$('b-sound').onclick = () => { Sound.init(); Sound.toggle(); App.refreshTop(); };
$('b-parent').onclick = () => { Sound.play('click'); Parent.ask(); };
$('b-build').onclick = () => { Sound.play('click'); Build.open(); };
$('build-close').onclick = () => { Sound.play('back'); $('build').hidden = true; };
$('kid-chip').onclick = () => { Sound.play('click'); if (App.mode !== 'hub') App.go('hub'); Who.open(); };
$('setup-next').onclick = () => { Sound.play('click'); Setup.next(); };
$('setup-back').onclick = () => { Sound.play('back'); if (Setup.step > 0) { Setup.step--; Setup.render(); } };
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && App.mode === 'gonogo' && $('modal').hidden) { e.preventDefault(); if (!e.repeat) GoNoGo.press(); return; }
  if (e.key !== 'Escape') return;
  if (!$('setup').hidden || !$('who').hidden) return;   // 導覽和選人不能用 Esc 跳過
  if (!$('parent').hidden) $('parent').hidden = true;
  else if (!$('gate').hidden) $('gate').hidden = true;
  else if (!$('modal').hidden) App.closeModal();
  else if (App.mode !== 'hub') App.go('hub');
});
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.put(); });
// 作答面板變高或變矮時（例如程式卡越排越多、題目文字換行），重新把題目擺到面板上方；
// 可以轉動的場景保留孩子目前轉到的角度
let lastPanelH = {};
if ('ResizeObserver' in window) {
  let pending = false;
  const panelObserver = new ResizeObserver((entries) => {
    let changed = false;
    for (const e of entries) {
      const id = e.target.id, hgt = Math.round(e.target.getBoundingClientRect().height);
      if (Math.abs(hgt - (lastPanelH[id] ?? -999)) >= 4) { lastPanelH[id] = hgt; changed = true; }
    }
    if (!changed || pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; const S = SCENES[App.mode]; if (App.mode !== 'hub' && S.frame) S.frame(true); });
  });
  ['code-ui', 'mem-ui', 'pat-ui', 'gng-ui', 'shadow-ui', 'blk-ui'].forEach((id) => panelObserver.observe($(id)));
}

resize();
Hub.init(); Code.init(); Memory.init(); Pattern.init(); GoNoGo.init(); Shadow.init(); BlockGame.init(); ScaleGame.init(); Parent.init();
App.go('hub');
// 開始：第一次先跑家長導覽，之後直接選「誰要玩」
$('start-btn').onclick = () => {
  Sound.init(); App.started = true; $('start').hidden = true;
  if (!Save.root.setupDone || !Save.root.kids.length) Setup.open('first');
  else Who.open();
};
$('start-msg').textContent = '';
$('start-btn').hidden = false;
requestAnimationFrame(frame);
