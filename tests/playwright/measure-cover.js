// 用法：Playwright MCP 的 browser_run_code_unsafe（filename 指向這個檔），先開本機預覽 http://localhost:8123
// 通過標準：每一列的三個百分比都是 0
async (page) => {
  // 量測：每個遊戲的「題目」（3D 物體）在螢幕上的範圍，有多少被下方作答面板或上方標題列蓋住
  const SIZES = [[375, 667], [360, 740], [390, 844], [412, 915], [768, 1024], [1024, 768]];
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const rows = [];
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('http://localhost:8123/vendor/LICENSES.json');
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:8123/?v=' + Date.now());
    await page.waitForSelector('#start-btn:not([hidden])', { timeout: 30000 });
    await page.evaluate(() => { Save.addKid('量測', '7-8'); Save.root.setupDone = true; Save.useKid(Save.root.kids[0].id); for (const g of GAMES) Save.d.tutorials[g.id] = true; Save.s.voice = false; Save.put(); });
    await page.click('#start-btn');
    await page.waitForTimeout(500);
    if (!(await page.evaluate(() => Code.frame.toString().includes('Box3')))) return { error: '還在用舊版的程式（快取）' };
    const cases = [
      ['code', '7-8', 0], ['code', '7-8', 11], ['codefull', '7-8', 11], ['memory', '5-6'], ['memory', '9-10'], ['pattern', '7-8'], ['patsort', '9-10'], ['gonogo', '7-8'],
      ['shadow', '5-6'], ['shadow', '9-10'], ['build', '5-6'], ['build', '9-10'],
    ];
    for (const [mode, age, lv] of cases) {
      const r = await page.evaluate(async ([mode, age, lv]) => {
        const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
        App.closeModal(); $('who').hidden = true;
        Save.kid().age = age;
        if (mode !== 'codefull' && mode !== 'patsort') App.go(mode);
        await wait(300);
        let panel, objs;
        if (mode === 'code') { Code.load(lv); $('code-select').hidden = true; panel = $('code-ui'); objs = [Code.board, Code.boat]; }
        if (mode === 'codefull') { App.go('code'); await wait(200); Code.load(lv); $('code-select').hidden = true; for (let i = 0; i < LEVELS[lv].slots; i++) Code.prog.push({ c: 'F' }); Code.render(); await wait(300); panel = $('code-ui'); objs = [Code.board, Code.boat]; }
        if (mode === 'patsort') { App.go('pattern'); await wait(200); Pattern.startMode('sort'); await wait(900); panel = $('pat-ui'); objs = [Pattern.slotMark]; }
        if (mode === 'memory') { panel = $('mem-ui'); objs = [...Memory.pads, ...Memory.animals.map((a) => a.m.root)]; }
        if (mode === 'pattern') { await wait(1500); panel = $('pat-ui'); objs = [...Pattern.items.map((it) => it.m), Pattern.slotMark]; }
        if (mode === 'gonogo') { panel = $('gng-ui'); GoNoGo.cat.root.scale.setScalar(2.4); objs = [GoNoGo.cat.root, GoNoGo.light]; }
        if (mode === 'shadow') { panel = $('shadow-ui'); objs = [Shadow.group, ...Object.values(Shadow.eyes).filter((s) => s.visible)]; }
        if (mode === 'build') { BlockGame.stage = 1; $('blk-select').hidden = true; $('blk-ui').hidden = false; BlockGame.start(); panel = $('blk-ui'); objs = [BlockGame.group]; }
        await wait(400);
        if (mode === 'gonogo') GoNoGo.cat.root.scale.setScalar(2.4);
        // 題目的螢幕範圍：把每個物體的包圍盒 8 個角投影到畫面上
        const box = new THREE.Box3();
        if (mode === 'patsort') box.set(new THREE.Vector3(-5.4, 0.3, -0.9), new THREE.Vector3(5.4, 1.6, 0.9));
        else for (const o of objs) { o.updateMatrixWorld(true); box.expandByObject(o); }
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          const v = new THREE.Vector3(x, y, z).project(camera);
          const sx = ((v.x + 1) / 2) * innerWidth, sy = ((1 - v.y) / 2) * innerHeight;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        const pr = panel.getBoundingClientRect();
        const topBar = Math.max(0, ...[...$('topbar').querySelectorAll('*')].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect().bottom));
        const area = Math.max(1, (x1 - x0) * (y1 - y0));
        const ov = (ax0, ay0, ax1, ay1) => Math.max(0, Math.min(x1, ax1) - Math.max(x0, ax0)) * Math.max(0, Math.min(y1, ay1) - Math.max(y0, ay0));
        const underPanel = ov(pr.left, pr.top, pr.right, pr.bottom) / area;
        const underTop = ov(0, 0, innerWidth, topBar) / area;
        const offScreen = 1 - ov(0, 0, innerWidth, innerHeight) / area;
        return { q: [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)], panelTop: Math.round(pr.top), topBar: Math.round(topBar), underPanel: Math.round(underPanel * 100), underTop: Math.round(underTop * 100), offScreen: Math.round(offScreen * 100) };
      }, [mode, age, lv]);
      const name = `${w}x${h}-${mode}${lv !== undefined ? lv : ''}-${age}`;
      rows.push(`${name}｜被面板蓋 ${r.underPanel}%｜被標題列蓋 ${r.underTop}%｜超出畫面 ${r.offScreen}%｜題目 y ${r.q[1]}～${r.q[3]}，面板頂 ${r.panelTop}`);
    }
  }
  return { rows, errors };
}
