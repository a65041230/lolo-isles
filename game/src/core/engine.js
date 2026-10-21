// ───────────── 3D 引擎 ─────────────
if (typeof THREE === 'undefined' || !THREE.OrbitControls) {
  $('start-msg').textContent = '3D 引擎沒有載入成功，請重新整理頁面。';
  throw new Error('three.js 沒有載入');
}
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
renderer.shadowMap.enabled = Save.s.shadows !== false;   // 家長專區可以關掉，給比較舊的手機用
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.classList.toggle('reduce-motion', !!Save.s.reduceMotion);
function applyDisplaySettings() {
  renderer.shadowMap.enabled = Save.s.shadows !== false;
  document.body.classList.toggle('reduce-motion', !!Save.s.reduceMotion);
}
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false; controls.enabled = false;
controls.minDistance = 10; controls.maxDistance = 34; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.2;

const MAT = {};
function mat(col, extra) {
  const key = col + (extra ? JSON.stringify(extra) : '');
  if (!MAT[key]) MAT[key] = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.85, flatShading: true }, extra || {}));
  return MAT[key];
}
const BOX = {};
function boxGeo(w, h = w, d = w) { const k = w + ',' + h + ',' + d; return BOX[k] || (BOX[k] = new THREE.BoxGeometry(w, h, d)); }
function mesh(geo, material, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const voxMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
function voxels(list, size) {
  const im = new THREE.InstancedMesh(boxGeo(size), voxMat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((v, i) => {
    p.set(v[0], v[1], v[2]); s.setScalar(v[4] || 1); m.compose(p, q, s); im.setMatrixAt(i, m);
    c.set(v[3]); c.offsetHSL(0, 0, rand(-0.025, 0.025)); im.setColorAt(i, c);
  });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
function addLights(scene, sky = '#fff6e0') {
  scene.add(new THREE.HemisphereLight(sky, '#6a8a5a', 0.75));
  const sun = new THREE.DirectionalLight('#fff4dc', 1.05);
  sun.position.set(-7, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
}
function makeSea(scene, size = 70) {
  const geo = new THREE.PlaneGeometry(size, size, 56, 56); geo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#3a9ad4', roughness: 0.35, flatShading: true }));
  sea.receiveShadow = true; scene.add(sea);
  const p = geo.attributes.position;
  return (t) => {
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -0.08 + Math.sin(x * 0.9 + t * 1.4) * 0.05 + Math.sin(z * 1.2 - t * 1.1) * 0.05); }
    p.needsUpdate = true;   // 海面是平面著色（flatShading），用不到頂點法線，不用每幀重算
  };
}

