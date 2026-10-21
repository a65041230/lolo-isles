// 讓題目（3D 物體的包圍盒 box）整個落在「上方標題列」和「下方作答面板」之間的空白處，孩子不用自己拉遠。
// 做法：用 setViewOffset 把畫面中心移到空白處的中間，再把包圍盒的 8 個角投影到螢幕上，
// 反覆調整鏡頭距離和上下位置，直到題目剛好填滿空白處的 9 成。
// 每次出新題目、作答面板變高變矮、轉手機方向時都要重算；離開場景時 App.go 會清掉 setViewOffset。
// dir：鏡頭從哪個方向看；orbit：這個場景可以轉動（影子偵探、方塊建築師），要一起設定 OrbitControls；
// keepDir：保留孩子目前轉到的角度（面板高度改變時用，不要把孩子轉好的角度轉回去）
function fitAbovePanel(panel, box, dir, { orbit = false, keepDir = false, fill = 0.9 } = {}) {
  const w = innerWidth, h = innerHeight, pad = 12;
  // 上方標題列在手機上會折成兩排（今日任務那排），所以量裡面按鈕實際最低到哪
  const bars = [...$('topbar').querySelectorAll('*')].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect().bottom);
  const top = Math.max(56, ...bars) + pad;
  const bottom = panel && !panel.hidden ? panel.getBoundingClientRect().top - pad : h - pad;
  const visH = Math.max(80, bottom - top), visW = w - pad * 2, midY = top + visH / 2;
  const center = box.getCenter(new THREE.Vector3());
  const n = keepDir && orbit ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(...dir).normalize();
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
  let shift = Math.round(h / 2 - midY), d = box.getSize(new THREE.Vector3()).length() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  for (let i = 0; i < 6; i++) {
    camera.setViewOffset(w, h, 0, shift, w, h);
    camera.position.copy(center).addScaledVector(n, d); camera.lookAt(center); camera.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of corners) {
      const v = c.clone().project(camera), sx = ((v.x + 1) / 2) * w, sy = ((1 - v.y) / 2) * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    d *= Math.max((x1 - x0) / (visW * fill), (y1 - y0) / (visH * fill));   // 投影出來的大小大約跟距離成反比
    shift += Math.round((y0 + y1) / 2 - midY);                              // 題目的中心對齊空白處的中心
  }
  camera.setViewOffset(w, h, 0, shift, w, h);
  camera.position.copy(center).addScaledVector(n, d); camera.lookAt(center);
  if (orbit) { controls.target.copy(center); controls.minDistance = d * 0.7; controls.maxDistance = d * 1.8; controls.update(); }
}
