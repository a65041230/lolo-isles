// ── 用貝殼建設小島：每樣裝飾有固定的位置（at），帽子戴在孩子的夥伴動物頭上 ──
// 貝殼只能靠玩遊戲得到，不能用錢買
const DECOR = [
  { id: 'flowers', icon: '🌷', name: '花圃', price: 3, at: [1.6, 1.9] },
  { id: 'bench', icon: '🪑', name: '長椅', price: 5, at: [-1.0, 3.1] },
  { id: 'lantern', icon: '🏮', name: '燈籠', price: 6, at: [2.6, 0.9] },
  { id: 'swing', icon: '🛝', name: '鞦韆', price: 8, at: [-1.6, -1.2] },
  { id: 'hat', icon: '🎩', name: '夥伴的帽子', price: 10 },
  { id: 'windmill', icon: '🌀', name: '風車', price: 12, at: [-3.4, -0.4] },
  { id: 'fountain', icon: '⛲', name: '噴水池', price: 15, at: [1.8, -0.6] },
  { id: 'treehouse', icon: '🏡', name: '樹屋', price: 20, at: [-0.3, -2.6] },
  { id: 'arch', icon: '🌈', name: '彩虹拱門', price: 25, at: [2.5, 3.1] },
];
function makeDecor(id, anims) {
  const g = new THREE.Group();
  if (id === 'flowers') {
    for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) mesh(boxGeo(0.28, 0.08, 0.28), mat('#8a5a2a'), x, 0.04, z, g);
    ['#ff7aa8', '#ffe066', '#ffffff', '#b48cff', '#ff9a4a', '#7ad0ff', '#ff5a5a', '#ffd23f'].forEach((c, i) => { mesh(boxGeo(0.06, 0.2, 0.06), mat('#4a9c3a'), -0.35 + (i % 4) * 0.23, 0.15, -0.15 + Math.floor(i / 4) * 0.3, g); mesh(boxGeo(0.13), mat(c), -0.35 + (i % 4) * 0.23, 0.29, -0.15 + Math.floor(i / 4) * 0.3, g); });
  }
  if (id === 'bench') {
    mesh(boxGeo(0.9, 0.07, 0.3), mat('#b07a3e'), 0, 0.3, 0, g); mesh(boxGeo(0.9, 0.25, 0.06), mat('#b07a3e'), 0, 0.48, -0.13, g);
    for (const x of [-0.38, 0.38]) for (const z of [-0.1, 0.1]) mesh(boxGeo(0.06, 0.3, 0.06), mat('#6a4420'), x, 0.15, z, g);
  }
  if (id === 'lantern') {
    mesh(boxGeo(0.07, 1.1, 0.07), mat('#5a3a20'), 0, 0.55, 0, g); mesh(boxGeo(0.4, 0.06, 0.06), mat('#5a3a20'), 0.15, 1.08, 0, g);
    const l = new THREE.Mesh(boxGeo(0.24, 0.3, 0.24), new THREE.MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff7a4a', emissiveIntensity: 0.6, flatShading: true })); l.position.set(0.3, 0.88, 0); g.add(l);
    anims.push((dt, t) => { l.rotation.z = Math.sin(t * 1.4) * 0.12; });
  }
  if (id === 'swing') {
    for (const x of [-0.45, 0.45]) mesh(boxGeo(0.07, 1.1, 0.07), mat('#8a5a2a'), x, 0.55, 0, g);
    mesh(boxGeo(1.0, 0.07, 0.07), mat('#8a5a2a'), 0, 1.1, 0, g);
    const piv = new THREE.Group(); piv.position.y = 1.08; g.add(piv);
    for (const x of [-0.15, 0.15]) mesh(boxGeo(0.02, 0.7, 0.02), mat('#e8d8b0'), x, -0.35, 0, piv);
    mesh(boxGeo(0.4, 0.05, 0.18), mat('#ff7a5c'), 0, -0.7, 0, piv);
    anims.push((dt, t) => { piv.rotation.x = Math.sin(t * 1.8) * 0.45; });
  }
  if (id === 'windmill') {
    mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.5, 6), mat('#f4f0ea'), 0, 0.75, 0, g);
    mesh(new THREE.ConeGeometry(0.34, 0.4, 6), mat('#c25a3a'), 0, 1.7, 0, g);
    const hub = new THREE.Group(); hub.position.set(0, 1.35, 0.32); g.add(hub);
    for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = (i / 4) * TAU; mesh(boxGeo(0.12, 0.7, 0.03), mat(i % 2 ? '#ffd23f' : '#ffffff'), 0, 0.38, 0, b); hub.add(b); }
    anims.push((dt) => { hub.rotation.z += dt * 1.6; });
  }
  if (id === 'fountain') {
    mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.25, 12), mat('#a8a8b8'), 0, 0.12, 0, g);
    const w = mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 12), mat('#5ab4e4'), 0, 0.24, 0, g);
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 8), mat('#a8a8b8'), 0, 0.45, 0, g);
    const top = mesh(boxGeo(0.14), mat('#bfe6ff'), 0, 0.78, 0, g);
    anims.push((dt, t) => { top.position.y = 0.78 + Math.abs(Math.sin(t * 4)) * 0.18; w.position.y = 0.24 + Math.sin(t * 3) * 0.01; });
  }
  if (id === 'treehouse') {
    const tr = makeTree(42, 0.32); g.add(tr);
    mesh(boxGeo(0.7, 0.45, 0.6), mat('#e8b878'), 0, 1.15, 0.2, g);
    const roof = mesh(new THREE.ConeGeometry(0.55, 0.4, 4), mat('#c25a3a'), 0, 1.58, 0.2, g); roof.rotation.y = Math.PI / 4;
    for (let k = 0; k < 4; k++) mesh(boxGeo(0.3, 0.04, 0.08), mat('#8a5a2a'), 0.45, 0.2 + k * 0.22, 0.5, g);   // 梯子
  }
  if (id === 'arch') {
    ['#ff5a5a', '#ff9a3a', '#ffd23f', '#4cc35a', '#3a8fff', '#8a5cff'].forEach((c, i) => {
      const r = 0.95 - i * 0.09;
      for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; mesh(boxGeo(0.12, 0.12, 0.2), mat(c), Math.cos(a) * r, Math.sin(a) * r + 0.05, 0, g); }
    });
  }
  return g;
}
function makeHat() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 12), mat('#2a2f3a'), 0, 0, 0, g);
  mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.11, 12), mat('#2a2f3a'), 0, 0.06, 0, g);
  mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.025, 12), mat('#ff5a5a'), 0, 0.03, 0, g);
  return g;
}
// 小動物的簡單動畫：走路擺腿、跳一下
function animatePet(p, dt, moving) {
  p.walkT = (p.walkT || 0) + dt * (moving ? 14 : 0);
  p.hop = Math.max(0, (p.hop || 0) - dt * 2.4);
  const sw = moving ? Math.sin(p.walkT) * 0.7 : 0;
  p.m.legs.forEach((l, i) => { l.rotation.z = (i === 0 || i === 3 ? 1 : -1) * sw; });
  p.m.inner.position.y = Math.sin(p.hop * Math.PI) * 0.35 + (moving ? Math.abs(Math.sin(p.walkT)) * 0.02 : 0);
  p.m.tail.rotation.y = Math.sin(performance.now() / 300) * 0.3;
}

