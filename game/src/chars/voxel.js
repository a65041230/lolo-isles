// ── 角色與道具（沿用瓶中小島的體素動物）──
function makePet(kind) {
  const pal = {
    cat: { body: '#f0a040', dark: '#c86f22', light: '#fff4e0', leg: '#f0a040', nose: '#ff8fa3' },
    fox: { body: '#e8662a', dark: '#3a2620', light: '#fff7ec', leg: '#3a2620', nose: '#1e1412' },
    sam: { body: '#f6f4f0', dark: '#cfc8bc', light: '#ffffff', leg: '#ece8e0', nose: '#1e1a1a' },
  }[kind];
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const box = (w, h, d, col, x, y, z, parent = inner) => mesh(boxGeo(w, h, d), mat(col), x, y, z, parent);
  const big = kind === 'sam';
  const bw = big ? 0.42 : 0.36, bh = big ? 0.22 : 0.17, bd = big ? 0.24 : 0.19, hip = big ? 0.15 : 0.13;
  box(bw, bh, bd, pal.body, 0, hip + bh / 2, 0);
  if (kind === 'cat') for (const sx of [-0.09, 0.03]) box(0.045, 0.02, bd + 0.006, pal.dark, sx, hip + bh + 0.002, 0);
  if (kind === 'fox') box(0.1, bh * 0.8, bd * 0.9, pal.light, bw / 2 - 0.04, hip + bh * 0.42, 0);
  if (big) box(0.17, 0.25, 0.3, pal.light, bw / 2 - 0.06, hip + bh * 0.72, 0);
  const head = new THREE.Group(); head.position.set(bw / 2 + 0.02, hip + bh + 0.06, 0); inner.add(head);
  const hs = big ? 0.22 : 0.19, snout = kind === 'fox' ? 0.12 : 0.06;
  box(hs, hs * 0.9, hs, pal.body, 0, 0, 0, head);
  box(snout, 0.07, 0.1, kind === 'fox' ? pal.body : pal.light, hs / 2 + snout / 2 - 0.01, -0.04, 0, head);
  box(0.03, 0.03, 0.03, pal.nose, hs / 2 + snout - 0.005, -0.02, 0, head);
  for (const s of [-1, 1]) {
    box(0.025, 0.035, 0.025, '#1a1412', hs / 2 + 0.003, 0.02, s * hs * 0.26, head);
    box(0.05, kind === 'fox' ? 0.11 : 0.07, 0.05, pal.body, -0.02, hs * 0.45 + 0.04, s * hs * 0.3, head);
    if (kind === 'fox') box(0.052, 0.035, 0.052, pal.dark, -0.02, hs * 0.45 + 0.09, s * hs * 0.3, head);
  }
  if (big) box(0.035, 0.05, 0.04, '#ff7a8a', hs / 2 + 0.03, -0.085, 0, head);
  const legs = [];
  for (const [lx, lz] of [[bw / 2 - 0.06, -bd / 2 + 0.04], [bw / 2 - 0.06, bd / 2 - 0.04], [-bw / 2 + 0.06, -bd / 2 + 0.04], [-bw / 2 + 0.06, bd / 2 - 0.04]]) {
    const piv = new THREE.Group(); piv.position.set(lx, hip, lz); inner.add(piv);
    box(0.055, hip, 0.055, pal.leg, 0, -hip / 2, 0, piv);
    if (kind === 'cat') box(0.06, 0.03, 0.06, pal.light, 0.005, -hip + 0.015, 0, piv);
    legs.push(piv);
  }
  const tail = new THREE.Group(); tail.position.set(-bw / 2, hip + bh * 0.8, 0); inner.add(tail);
  if (kind === 'cat') { box(0.05, 0.05, 0.05, pal.body, -0.03, 0.03, 0, tail); box(0.05, 0.12, 0.05, pal.body, -0.06, 0.11, 0, tail); box(0.05, 0.05, 0.05, pal.dark, -0.06, 0.19, 0, tail); }
  if (kind === 'fox') { box(0.2, 0.11, 0.11, pal.body, -0.1, -0.02, 0, tail); box(0.08, 0.1, 0.1, pal.light, -0.23, -0.03, 0, tail); tail.rotation.z = 0.2; }
  if (big) box(0.15, 0.15, 0.17, pal.light, 0.03, 0.1, 0, tail);
  return { root, inner, head, legs, tail };
}
function makeTurtle() {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const box = (w, h, d, col, x, y, z, parent = inner) => mesh(boxGeo(w, h, d), mat(col), x, y, z, parent);
  box(0.38, 0.13, 0.32, '#4f8a3a', 0, 0.15, 0);
  box(0.28, 0.07, 0.24, '#76b84a', 0, 0.25, 0);
  box(0.1, 0.03, 0.1, '#a8d870', 0, 0.3, 0);
  const head = new THREE.Group(); head.position.set(0.25, 0.17, 0); inner.add(head);
  box(0.13, 0.11, 0.12, '#8fd06a', 0, 0, 0, head);
  for (const s of [-1, 1]) box(0.025, 0.035, 0.025, '#1a1412', 0.066, 0.02, s * 0.035, head);
  const legs = [];
  for (const [lx, lz] of [[0.13, -0.14], [0.13, 0.14], [-0.13, -0.14], [-0.13, 0.14]]) { const piv = new THREE.Group(); piv.position.set(lx, 0.1, lz); inner.add(piv); box(0.08, 0.09, 0.08, '#8fd06a', 0, -0.045, 0, piv); legs.push(piv); }
  return { root, inner, head, legs, tail: new THREE.Group() };
}
function makeBoat() {
  const g = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(1.5, 0.32, 0.62, 6, 1, 1), p = hullGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); let z = p.getZ(i); const t = clamp((x - 0.2) / 0.55, 0, 1); z *= 1 - t * t * 0.92; if (y < 0) z *= 0.72; p.setZ(i, z); }
  hullGeo.computeVertexNormals();
  mesh(hullGeo, mat('#c0703a'), 0, 0.12, 0, g);
  mesh(boxGeo(1.05, 0.04, 0.46), mat('#e8b878'), -0.12, 0.27, 0, g);
  mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 6), mat('#5a3a20'), 0.05, 0.9, 0, g);
  const sailGeo = new THREE.PlaneGeometry(0.72, 0.95, 4, 4), sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getX(i) / 0.72 + 0.5) * Math.PI) * 0.1);
  sailGeo.computeVertexNormals();
  mesh(sailGeo, mat('#ffffff', { side: THREE.DoubleSide }), -0.32, 0.86, 0, g);
  mesh(new THREE.PlaneGeometry(0.22, 0.12), mat('#ff5a5a', { side: THREE.DoubleSide }), 0.16, 1.5, 0, g);
  return g;
}
// story：小島上那座燈塔要多 7 扇窗（每個遊戲一扇）和全亮時旋轉的光束；程式船長棋盤上的小燈塔不用
// 燈塔的幾何共用一份：程式船長每次換關都會蓋一座小燈塔，每次新建又沒釋放，GPU 記憶體會一直增加
const LH_GEO = {};
const lhGeo = (key, make) => LH_GEO[key] || (LH_GEO[key] = make());
let lhLampMat = null;
function makeLighthouse(story = false) {
  const g = new THREE.Group(), h = 0.42;
  for (let k = 0; k < 5; k++) mesh(lhGeo('seg' + k, () => new THREE.CylinderGeometry(0.36 - (k + 1) * 0.03, 0.36 - k * 0.03, h, 10)), mat(k % 2 ? '#ffffff' : '#ff5a5a'), 0, h * k + h / 2, 0, g);
  mesh(lhGeo('cap', () => new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12)), mat('#3a3a4a'), 0, 5 * h + 0.03, 0, g);
  // 小島的燈塔（story）會改燈的顏色，要用自己的材質；棋盤上的小燈塔共用同一個
  const lampMat = story ? new THREE.MeshBasicMaterial({ color: '#fff0a0' }) : (lhLampMat || (lhLampMat = new THREE.MeshBasicMaterial({ color: '#fff0a0' })));
  const lamp = new THREE.Mesh(lhGeo('lamp', () => new THREE.CylinderGeometry(0.19, 0.19, 0.3, 10)), lampMat); lamp.position.y = 5 * h + 0.21; g.add(lamp);
  mesh(lhGeo('roof', () => new THREE.ConeGeometry(0.28, 0.3, 10)), mat('#d03030'), 0, 5 * h + 0.51, 0, g);
  if (story) {
    // 窗戶左右交錯往上排，大致朝向小島的鏡頭（face 是從燈塔看鏡頭的方向）
    const face = 0.34, windows = [];
    for (let i = 0; i < 7; i++) {
      const y = 0.22 + i * 0.27, r = 0.372 - 0.15 * (y / (5 * h)), a = face + (i % 2 ? 0.5 : -0.5);
      const w = new THREE.Mesh(boxGeo(0.13, 0.15, 0.035), new THREE.MeshStandardMaterial({ color: '#38475a', emissive: '#ffa51f', emissiveIntensity: 0, flatShading: true }));
      w.position.set(Math.sin(a) * r, y, Math.cos(a) * r); w.rotation.y = a; g.add(w); windows.push(w);
    }
    // 光束：頂點在燈上、往外照的半透明圓錐，用 pivot 轉圈
    const beamGeo = new THREE.ConeGeometry(0.55, 3.4, 16, 1, true); beamGeo.translate(0, -1.7, 0);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = Math.PI / 2;
    const pivot = new THREE.Group(); pivot.position.y = lamp.position.y; pivot.add(beam); pivot.visible = false; g.add(pivot);
    g.userData = { lamp, windows, beam: pivot };
  }
  return g;
}
const LOLO_AT = [0.6, 3.9];   // 洛洛在小島上的位置（前面草地，不擋遊戲地點和裝飾空地）
// 洛洛：比夥伴海龜大一號的老海龜，龜殼上 3×3 點點（洛書）、白眉毛、白鬍子
function makeLolo() {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const box = (w, h, d, col, x, y, z, parent = inner) => mesh(boxGeo(w, h, d), mat(col), x, y, z, parent);
  box(0.4, 0.14, 0.34, '#3f7a3a', 0, 0.16, 0);
  box(0.31, 0.07, 0.27, '#5e9c45', 0, 0.265, 0);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) box(0.045, 0.02, 0.045, '#fff0b8', i * 0.085, 0.31, j * 0.075);
  const head = new THREE.Group(); head.position.set(0.26, 0.19, 0); inner.add(head);
  box(0.14, 0.12, 0.13, '#9ccf78', 0, 0, 0, head);
  for (const s of [-1, 1]) {
    box(0.025, 0.035, 0.025, '#1a1412', 0.071, 0.015, s * 0.035, head);
    box(0.02, 0.015, 0.045, '#ffffff', 0.07, 0.05, s * 0.037, head);
  }
  box(0.035, 0.05, 0.06, '#ffffff', 0.07, -0.075, 0, head);
  const legs = [];
  for (const [lx, lz] of [[0.14, -0.15], [0.14, 0.15], [-0.14, -0.15], [-0.14, 0.15]]) { const piv = new THREE.Group(); piv.position.set(lx, 0.1, lz); inner.add(piv); box(0.085, 0.1, 0.085, '#8fc96c', 0, -0.05, 0, piv); legs.push(piv); }
  return { root, inner, head, legs, tail: new THREE.Group() };
}
function makeTree(seed, s = 0.21) {
  const r = mulberry32(seed), cubes = [], leaf = ['#4a9c3a', '#62bb46', '#8fdc5a', '#3f8a32', '#55aa3e'];
  const add = (ix, iy, iz, col) => cubes.push([ix * s, (iy + 0.5) * s, iz * s, col, 1]);
  add(0, 0, 0, '#7a4a26'); add(0, 1, 0, '#6a3e20');
  for (let dy = 2; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (dy === 3 && dx && dz) continue; add(dx, dy, dz, r() < 0.08 ? '#ff4a4a' : leaf[(r() * 5) | 0]); }
  add(0, 4, 0, leaf[2]);
  const g = new THREE.Group(); g.add(voxels(cubes, s)); g.rotation.y = r() * TAU;
  return g;
}
// 紅綠燈：lamps 依序是紅、黃、綠，亮暗用 emissiveIntensity 控制
function makeTrafficLight(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 8), mat('#5a6070'), 0, 0.7, 0, g);
  mesh(boxGeo(0.34, 0.9, 0.28), mat('#2a2f3a'), 0, 1.6, 0, g);
  const lamps = ['#ff4a4a', '#ffd23f', '#4cc35a'].map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15, flatShading: true });
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), m);
    l.rotation.x = Math.PI / 2; l.position.set(0, 1.88 - i * 0.27, 0.15); g.add(l);
    return m;
  });
  g.userData.lamps = lamps;
  return g;
}
