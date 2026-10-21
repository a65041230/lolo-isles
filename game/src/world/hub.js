// ───────────── 場景一：腦力小島（選單）─────────────
const Hub = {
  scene: new THREE.Scene(), pets: [], anchors: {}, smoke: [],
  init() {
    const S = this.scene;
    S.background = new THREE.Color('#bfe6ff'); S.fog = new THREE.Fog('#bfe6ff', 30, 70);
    addLights(S);
    this.sea = makeSea(S);
    // 體素小島
    const HV = 0.5, noise = makeNoise(5), items = [];
    const flat = [[0, 0.9, 1.6, 2], [4.2, 0.2, 1.1, 2], [-4.6, -2.0, 1.0, 2], [1.5, -2.7, 1.1, 2], [4.3, 2.7, 0.9, 1], [-2.3, 1.9, 1.0, 2]];
    const lvAt = (x, z) => {
      const d = Math.hypot(x / 7.2, z / 5.2) + (noise(x * 0.35 + 3, z * 0.35 + 3) - 0.5) * 0.28;
      if (d > 1) return -1;
      for (const [fx, fz, r, lv] of flat) if (Math.hypot(x - fx, z - fz) < r) return lv;
      return d > 0.82 ? 1 : d > 0.42 ? 2 : 3;
    };
    this.lvAt = lvAt;
    this.topAt = (x, z) => { const lv = lvAt(x, z); return lv < 0 ? 0 : lv * HV - 0.1; };
    for (let x = -8; x <= 8; x += HV) for (let z = -6; z <= 6; z += HV) {
      const lv = lvAt(x, z);
      if (lv < 0) continue;
      for (let k = -3; k < lv; k++) {
        const y = k * HV + HV / 2 - 0.1, top = k === lv - 1;
        const col = top ? (lv === 1 ? pick(['#f0d69a', '#f4dca4']) : pick(['#6cbd4a', '#66b545', '#72c24e'])) : (k >= 0 ? (lv === 1 ? '#e4c686' : '#9a7448') : '#c8a870');
        const nb = [[HV, 0], [-HV, 0], [0, HV], [0, -HV]].some(([dx, dz]) => lvAt(x + dx, z + dz) <= k);
        if (top || nb) items.push([x, y, z, col, 1]);
      }
      if (lv >= 2 && Math.random() < 0.06) items.push([x + rand(-0.15, 0.15), lv * HV - 0.1 + 0.06, z + rand(-0.15, 0.15), pick(['#ff7aa8', '#ffe066', '#ffffff', '#b48cff']), 0.25]);
    }
    S.add(voxels(items, HV));
    const at = (id) => game(id).at;
    // 碼頭與小船（程式船長）
    const [dx, dz] = at('code');
    for (let z = dz - 1.2, n = 0; z < dz + 1.3; z += 0.22, n++) mesh(boxGeo(0.8, 0.07, 0.18), mat(n % 3 ? '#b07a3e' : '#c89050'), dx, 0.22, z, S);
    for (const sz of [dz - 0.4, dz + 1.0]) for (const sx of [-0.36, 0.36]) mesh(boxGeo(0.08, 0.8, 0.08), mat('#6a4420'), dx + sx, -0.1, sz, S);
    this.boat = makeBoat(); this.boat.position.set(dx + 1.0, 0, dz + 0.6); this.boat.rotation.y = -0.4; S.add(this.boat);
    this.anchors.code = new THREE.Vector3(dx, 1.0, dz);
    // 動物廣場（記憶小島）：四個彩色圓盤
    const [px, pz] = at('memory'), py = this.topAt(px, pz);
    ['#ff6b6b', '#ffd23f', '#4cc35a', '#3a8fff'].forEach((c, i) => mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16), mat(c), px + (i % 2 ? 0.45 : -0.45), py + 0.04, pz + (i < 2 ? -0.45 : 0.45), S));
    this.anchors.memory = new THREE.Vector3(px, py + 1.4, pz);
    // 沙灘工廠（規律工廠）
    const [fx, fz] = at('pattern'), fy = this.topAt(fx, fz);
    mesh(boxGeo(1.5, 0.9, 1.0), mat('#9fc3d8'), fx, fy + 0.45, fz, S);
    for (const sx of [-0.38, 0.38]) { const r = mesh(new THREE.CylinderGeometry(0.01, 0.42, 0.4, 3), mat('#ff7a5c'), fx + sx, fy + 1.1, fz, S); r.rotation.set(Math.PI / 2, 0, 0); r.scale.set(1, 1, 2.3); }
    mesh(boxGeo(0.2, 0.7, 0.2), mat('#8a8a9a'), fx + 0.5, fy + 1.25, fz - 0.25, S);
    mesh(boxGeo(1.2, 0.12, 0.4), mat('#3a3a4a'), fx - 0.4, fy + 0.12, fz + 0.75, S);
    ['#ff6b6b', '#3a8fff', '#ffd23f'].forEach((c, i) => mesh(boxGeo(0.18), mat(c), fx - 0.8 + i * 0.36, fy + 0.27, fz + 0.75, S));
    this.chimney = new THREE.Vector3(fx + 0.5, fy + 1.65, fz - 0.25);
    this.anchors.pattern = new THREE.Vector3(fx, fy + 1.9, fz);
    // 燈塔（影子偵探）
    const [lx, lz] = at('shadow'), lh = makeLighthouse(true); lh.position.set(lx, this.topAt(lx, lz), lz); S.add(lh);
    this.lighthouse = lh.userData;
    this.anchors.shadow = new THREE.Vector3(lx, this.topAt(lx, lz) + 3.2, lz);
    // 木工坊（方塊建築師）
    const [wx, wz] = at('build'), wy = this.topAt(wx, wz);
    mesh(boxGeo(1.2, 0.75, 0.9), mat('#e8d2a8'), wx, wy + 0.38, wz, S);
    const roof = mesh(new THREE.ConeGeometry(0.95, 0.6, 4), mat('#c25a3a'), wx, wy + 1.05, wz, S); roof.rotation.y = Math.PI / 4; roof.scale.set(1.2, 1, 0.95);
    ['#ff6b6b', '#ffd23f', '#3a8fff', '#4cc35a'].forEach((c, i) => mesh(boxGeo(0.2), mat(c), wx + 0.75 + (i % 2) * 0.22, wy + 0.1 + (i > 1 ? 0.2 : 0), wz + 0.3, S));
    this.anchors.build = new THREE.Vector3(wx, wy + 1.8, wz);
    // 貝殼市集（天平小島）
    const [mx, mz] = at('scale'), my = this.topAt(mx, mz);
    for (const [ox, oz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) mesh(boxGeo(0.07, 0.9, 0.07), mat('#8a5a2a'), mx + ox, my + 0.45, mz + oz, S);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.28, 0.06, 0.8), mat(i % 2 ? '#ffffff' : '#ff7a5c'), mx - 0.42 + i * 0.28, my + 0.95, mz, S);
    mesh(boxGeo(1.0, 0.3, 0.5), mat('#c89050'), mx, my + 0.15, mz, S);
    this.anchors.scale = new THREE.Vector3(mx, my + 1.6, mz);
    // 紅綠燈路口（紅綠燈小貓）
    const [gx, gz] = at('gonogo'), gy = this.topAt(gx, gz);
    S.add(makeTrafficLight(gx, gy, gz));
    for (let i = -2; i <= 2; i++) mesh(boxGeo(0.16, 0.02, 0.6), mat('#ffffff'), gx + 0.6 + i * 0.3, gy + 0.01, gz + 0.3, S);   // 斑馬線
    this.anchors.gonogo = new THREE.Vector3(gx, gy + 2.0, gz);
    // 樹
    const rnd = mulberry32(9);
    for (let n = 0, made = 0; n < 400 && made < 16; n++) {
      const x = (rnd() - 0.5) * 12, z = (rnd() - 0.5) * 8;
      if (this.lvAt(x, z) < 2 || GAMES.some((g) => Math.hypot(g.at[0] - x, g.at[1] - z) < 1.6) || DECOR.some((d) => d.at && Math.hypot(d.at[0] - x, d.at[1] - z) < 1.0) || Math.hypot(LOLO_AT[0] - x, LOLO_AT[1] - z) < 1.2) continue;
      const t = makeTree(n + 1); t.position.set(x, this.topAt(x, z), z); S.add(t); made++;
    }
    // 雲
    this.clouds = [];
    for (const [x, y, z] of [[-6, 6, -4], [2, 7, -6], [8, 5.5, -2]]) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      for (const [ax, ay, w, h, d] of [[0, 0, 1.6, 0.5, 1], [0.7, 0.2, 0.9, 0.5, 0.8], [-0.6, 0.15, 1, 0.45, 0.8]]) { const m = new THREE.Mesh(boxGeo(w, h, d), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 })); m.position.set(ax, ay, 0); g.add(m); }
      S.add(g); this.clouds.push({ g, x0: x, ph: rand(TAU) });
    }
    // 小動物在廣場附近散步
    const mk = (kind) => (kind === 'turtle' ? makeTurtle() : makePet(kind));
    ['cat', 'fox', 'sam', 'turtle'].forEach((kind, i) => {
      const m = mk(kind); m.root.scale.setScalar(1.6); S.add(m.root);
      const p = { kind, m, x: px + (i - 1.5) * 1.1, z: pz + 1.6, tx: 0, tz: 0, a: rand(TAU), state: 'idle', timer: rand(1, 3) };
      this.pets.push(p);
    });
    // 洛洛坐在小島前面，面向鏡頭
    this.lolo = makeLolo(); this.lolo.root.scale.setScalar(2.4);
    this.lolo.root.position.set(LOLO_AT[0], this.topAt(LOLO_AT[0], LOLO_AT[1]), LOLO_AT[1]);
    this.loloFace = -Math.atan2(15 - LOLO_AT[1], 1.5 - LOLO_AT[0]); this.lolo.root.rotation.y = this.loloFace;
    S.add(this.lolo.root);
    this.anchors.lolo = new THREE.Vector3(LOLO_AT[0], this.topAt(LOLO_AT[0], LOLO_AT[1]) + 0.85, LOLO_AT[1]);
    // 小島上的地點泡泡
    for (const g of GAMES) {
      const b = document.createElement('button');
      b.className = 'bubble'; b.dataset.game = g.id;
      b.addEventListener('click', () => App.openGame(g.id));
      $('bubbles').appendChild(b);
      g.bubble = b;
    }
    this.loloBubble = document.createElement('button');
    this.loloBubble.className = 'bubble lolo';
    this.loloBubble.addEventListener('click', () => { Sound.play('click'); Story.talk(); });
    $('bubbles').appendChild(this.loloBubble);
  },
  walkable(x, z) { const lv = this.lvAt(x, z); return lv >= 1 && lv <= 2 && !GAMES.some((g) => g.id !== 'memory' && Math.hypot(g.at[0] - x, g.at[1] - z) < 1.0) && Math.hypot(LOLO_AT[0] - x, LOLO_AT[1] - z) > 0.9; },
  // 燈塔亮幾格：窗戶依序亮起、燈越來越亮，7 格全亮才有旋轉光束
  refreshLighthouse(n) {
    const L = this.lighthouse, total = READY.length;
    L.windows.forEach((w, i) => { const on = i < n; w.material.color.set(on ? '#ffb52e' : '#38475a'); w.material.emissiveIntensity = on ? 1 : 0; });
    L.lamp.material.color.set('#5a5c66').lerp(new THREE.Color('#fff0a0'), Math.min(1, n / total));
    L.beam.visible = n >= total;
    this.loloBubble.innerHTML = `<span class="b-ic">${LOLO_ICON}</span><span class="b-name">洛洛</span><span class="b-sub"><span class="num">🗼 ${n}/${total}</span></span>`;
    this.loloBubble.setAttribute('aria-label', `洛洛，燈塔亮了 ${n} 格，共 ${total} 格`);
  },
  // 依目前孩子擁有的裝飾，重新擺放（只有內容改變時才重建）
  refreshDecor() {
    const owned = (Save.d.island && Save.d.island.owned) || [], kid = Save.kid(), sig = owned.join(',') + '|' + (kid ? kid.buddy : '');
    if (sig === this.decorSig) return;
    this.decorSig = sig;
    if (this.decor) this.scene.remove(this.decor);
    this.decor = new THREE.Group(); this.decorAnim = [];
    for (const d of DECOR) {
      if (!d.at || !owned.includes(d.id)) continue;
      const g = makeDecor(d.id, this.decorAnim);
      g.position.set(d.at[0], this.topAt(d.at[0], d.at[1]), d.at[1]);
      g.rotation.y = Math.atan2(-d.at[0], 6 - d.at[1]) * 0.6;   // 大致朝向鏡頭
      this.decor.add(g);
    }
    this.scene.add(this.decor);
    for (const p of this.pets) { if (p.hat) { p.m.head.remove(p.hat); p.hat = null; } }
    if (owned.includes('hat') && kid && kid.buddy) {
      const p = this.pets.find((x) => x.kind === kid.buddy);
      if (p) { p.hat = makeHat(); p.hat.position.set(-0.01, p.kind === 'turtle' ? 0.07 : 0.12, 0); p.m.head.add(p.hat); }
    }
  },
  refreshBubbles() {
    const mission = dailyMission();
    for (const g of GAMES) {
      const b = g.bubble, done = Save.d.daily.done.includes(g.id), todo = mission.includes(g.id);
      const badge = !g.ready ? '<span class="badge soon">即將推出</span>' : g.plan === 'free' ? '<span class="badge">免費</span>' : '<span class="badge plus">Plus</span>';
      let sub = badge;
      if (g.id === 'code') sub += `<span class="num">⭐ ${Object.values(Save.d.code.stars).reduce((a, b2) => a + b2, 0)}</span>`;
      if (done) sub += '<span>✅</span>';
      b.innerHTML = `<span class="b-ic">${g.icon}</span><span class="b-name">${g.name}</span><span class="b-sub">${sub}</span>`;
      b.classList.toggle('soon', !g.ready);
      b.classList.toggle('today', g.ready && todo && !done);   // 只有今日任務的遊戲會有黃色外框
      b.setAttribute('aria-label', `${g.name}，${g.place}，練${g.skill}${todo ? '，今日任務' : ''}`);
    }
  },
  enter() {
    this.refreshBubbles();
    this.refreshDecor();
    Story.check();
    $('b-build').hidden = false;
    $('bubbles').hidden = false;
    controls.enabled = true;
    const far = camera.aspect < 0.8 ? 1.55 : camera.aspect < 1.2 ? 1.25 : 1;
    camera.position.set(1.5 * far, 10 * far, 15 * far);
    controls.target.set(0, 0.6, 0.6); controls.update();
  },
  exit() { $('bubbles').hidden = true; controls.enabled = false; $('b-build').hidden = true; },
  update(dt, t) {
    this.sea(t);
    for (const a of this.decorAnim || []) a(dt, t);
    for (const c of this.clouds) c.g.position.x = c.x0 + Math.sin(t * 0.06 + c.ph) * 2;
    this.boat.position.y = Math.sin(t * 1.6) * 0.04; this.boat.rotation.z = Math.sin(t * 1.3) * 0.05;
    for (const p of this.pets) {
      let moving = false;
      p.timer -= dt;
      if (p.state === 'idle' && p.timer <= 0) {
        for (let k = 0; k < 10; k++) { const x = p.x + rand(-2.5, 2.5), z = p.z + rand(-2, 2); if (this.walkable(x, z)) { p.tx = x; p.tz = z; p.state = 'walk'; break; } }
        p.timer = rand(1.5, 4);
        if (Math.random() < 0.2) p.hop = 1;
      } else if (p.state === 'walk') {
        const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), sp = p.kind === 'turtle' ? 0.35 : 0.8;
        if (d < 0.06) { p.state = 'idle'; p.timer = rand(1.5, 4); }
        else { p.x += (dx / d) * Math.min(d, sp * dt); p.z += (dz / d) * Math.min(d, sp * dt); let da = Math.atan2(dz, dx) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); p.a += da * Math.min(1, dt * 8); moving = true; }
      }
      p.m.root.position.set(p.x, this.topAt(p.x, p.z), p.z); p.m.root.rotation.y = -p.a;
      animatePet(p, dt, moving);
    }
    // 工廠煙囪的煙
    if (Math.random() < dt * 1.5) { const m = new THREE.Mesh(boxGeo(0.22), mat('#f0f0f0', { transparent: true, opacity: 0.85 })); m.position.copy(this.chimney); this.scene.add(m); this.smoke.push({ m, t: 0 }); }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i]; s.t += dt; s.m.position.y += dt * 0.5; s.m.position.x += dt * 0.15; s.m.scale.setScalar(1 + s.t * 0.6); s.m.rotation.y += dt;
      if (s.t > 3) { this.scene.remove(s.m); this.smoke.splice(i, 1); }
    }
    // 洛洛：慢慢點頭；燈塔全亮的結尾會轉身望向大海幾秒
    const L = this.lolo;
    L.head.rotation.z = Math.sin(t * 1.4) * 0.08;
    this.loloLook = Math.max(0, (this.loloLook || 0) - dt);
    const want = this.loloLook > 0 ? this.loloFace + Math.PI * 0.8 : this.loloFace;
    L.root.rotation.y += (want - L.root.rotation.y) * Math.min(1, dt * 2);
    if (this.lighthouse.beam.visible && !Save.s.reduceMotion) this.lighthouse.beam.rotation.y += dt * 0.8;
    // 泡泡跟著 3D 位置走
    const place = (b, anchor) => {
      const v = anchor.clone().project(camera);
      b.style.display = v.z < 1 ? '' : 'none';
      const half = (b.offsetWidth || 100) / 2 + 8;   // 泡泡不要跑出螢幕邊緣
      b.style.left = clamp(((v.x + 1) / 2) * innerWidth, half, innerWidth - half) + 'px';
      b.style.top = Math.max(150, ((1 - v.y) / 2) * innerHeight) + 'px';
    };
    for (const g of GAMES) place(g.bubble, this.anchors[g.id]);
    place(this.loloBubble, this.anchors.lolo);
  },
};

