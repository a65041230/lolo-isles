// 用法：Playwright MCP 的 browser_run_code_unsafe（filename 指向這個檔），先開本機預覽 http://localhost:8123
// 通過標準：errors 是空的；oldSave.kept 是 true（之前建立的存檔讀得到）；7 個遊戲都進得去、場景有東西
async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  // 1. 先看這個瀏覽器裡原本的存檔（之前的版本建立的），不清掉，直接用新版打開
  await page.goto('http://localhost:8123/vendor/LICENSES.json');
  const before = await page.evaluate(() => localStorage.getItem('lolo-isles:root'));
  await page.goto('http://localhost:8123/?v=' + Date.now());
  await page.waitForSelector('#start-btn:not([hidden])', { timeout: 30000 });
  const oldSave = await page.evaluate((before) => {
    if (!before) return { existed: false };
    const b = JSON.parse(before);
    const ids = (x) => x.kids.map((k) => k.id + ':' + k.name + ':' + k.prog.shells).join('|');
    return { existed: true, kids: Save.root.kids.length, kept: ids(b) === ids(Save.root) && Save.root.v === 3 };
  }, before);

  // 2. 7 個遊戲：都進得去、場景裡有東西、跑一段時間沒有錯誤
  await page.evaluate(() => {
    if (!Save.root.kids.length) Save.addKid('測試', '7-8');
    Save.root.setupDone = true; Save.useKid(Save.root.kids[0].id);
    for (const g of GAMES) Save.d.tutorials[g.id] = true;
    Save.s.voice = false;
  });
  await page.click('#start-btn');
  await page.waitForTimeout(600);
  const games = [];
  for (const id of ['code', 'memory', 'pattern', 'gonogo', 'shadow', 'build', 'scale']) {
    const r = await page.evaluate(async (id) => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      App.closeModal(); $('who').hidden = true;
      App.go(id);
      await wait(1200);
      const scene = SCENES[id].scene;
      let meshes = 0;
      scene.traverse((o) => { if (o.isMesh || o.isInstancedMesh) meshes++; });
      const r = { id, mode: App.mode, meshes };
      App.go('hub');
      await wait(400);
      return r;
    }, id);
    games.push(r);
  }
  const hub = await page.evaluate(() => App.mode);
  return { errors, oldSave, games, backToHub: hub };
}
