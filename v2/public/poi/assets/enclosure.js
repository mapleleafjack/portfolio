/* Enclosure viewer: mirrors enclosure/poi_enclosure.scad (same parameters, board coordinates). */
(function enclosureViewer() {
  const box = document.getElementById("enc-viewer");
  if (!box) return;
  const status = document.getElementById("enc-status");
  if (typeof THREE === "undefined" || typeof POI_OBJ_B64 === "undefined") {
    status.textContent = "3D data unavailable.";
    return;
  }

  const P = {
    bx0: -11.4, bx1: 10.5, by0: -6.1, by1: 50.8, bz0: -8.2, bz1: 1.9,
    od: 32, id: 28, len: 90, bungSmall: 26, bungLarge: 30, bungDepth: 12, bungHead: 3,
    foamT: 6, foamYs: [22, 36, 48],
  };
  P.cx = (P.bx0 + P.bx1) / 2; P.cz = (P.bz0 + P.bz1) / 2;
  P.yLedIn = P.by0 - 3;
  P.y0 = P.yLedIn - P.bungDepth;
  P.y1 = P.y0 + P.len;
  P.yTailIn = P.y1 - P.bungDepth;

  const decode = b64 => {
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  box.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(1, 2, 1.5); scene.add(key);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
  fill.position.set(-2, -1, -1); scene.add(fill);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.0;

  const std = (color, extra) => new THREE.MeshStandardMaterial(
    Object.assign({ color, roughness: 0.5, metalness: 0.2 }, extra));

  // ---- parts, all expressed in board coordinates (long axis = Y) ----
  const root = new THREE.Group();          // board coordinates
  const axis = new THREE.Group();          // tube axis frame
  axis.position.set(P.cx, 0, P.cz);
  root.add(axis);

  const shell = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(P.od / 2, P.y0), new THREE.Vector2(P.od / 2, P.y1),
      new THREE.Vector2(P.id / 2, P.y1), new THREE.Vector2(P.id / 2, P.y0),
      new THREE.Vector2(P.od / 2, P.y0)], 72),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fd8ff, transparent: true, opacity: 0.22, roughness: 0.05,
      metalness: 0, side: THREE.DoubleSide, depthWrite: false,
    }));
  shell.renderOrder = 5;
  axis.add(shell);

  // bungs + eyebolt ("cap" group = everything at the ends)
  const cap = new THREE.Group();
  const rubber = std(0x5a3a22, { roughness: 0.9, metalness: 0 });
  const bung = dir => {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(P.bungLarge / 2, P.bungSmall / 2, P.bungDepth, 48), rubber);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(P.od / 2, P.od / 2, P.bungHead, 48), rubber);
    // cone: wide end at the head (tube mouth), narrow end inside
    const yIn = dir > 0 ? P.yTailIn : P.yLedIn;
    cone.position.y = yIn + dir * P.bungDepth / 2;
    head.position.y = yIn + dir * (P.bungDepth + P.bungHead / 2);
    if (dir < 0) cone.rotation.z = Math.PI;        // keep wide end toward the mouth
    g.add(cone, head); return g;
  };
  cap.add(bung(1), bung(-1));
  const steel = std(0xc8ccd4, { metalness: 0.85, roughness: 0.35 });
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, P.bungDepth + P.bungHead + 6, 24), steel);
  shank.position.y = P.yTailIn + 2 + (P.bungDepth + P.bungHead + 6) / 2;
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.2, 32), steel);
  washer.position.y = P.yTailIn + 0.6;
  const eye = new THREE.Mesh(new THREE.TorusGeometry(4, 1, 12, 32), steel);
  eye.position.y = P.yTailIn + 2 + P.bungDepth + P.bungHead + 6 + 3;
  eye.rotation.y = Math.PI / 2;
  cap.add(shank, washer, eye);
  axis.add(cap);

  // EVA foam collars (cut windows over the LEDs in practice)
  const rings = new THREE.Group();
  const winW = P.bx1 - P.bx0 + 0.6, winH = P.bz1 - P.bz0 + 0.6;
  P.foamYs.forEach(y => {
    const s = new THREE.Shape(); s.absarc(0, 0, P.id / 2 - 0.2, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.moveTo(-winW / 2, -winH / 2); h.lineTo(winW / 2, -winH / 2);
    h.lineTo(winW / 2, winH / 2); h.lineTo(-winW / 2, winH / 2); h.closePath();
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: P.foamT, bevelEnabled: false, curveSegments: 48 });
    const m = new THREE.Mesh(g, std(0xff9a2e, { roughness: 0.95, metalness: 0 }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    rings.add(m);
  });
  axis.add(rings);

  // 602030 LiPo mock, same placement as the explorer
  const battery = new THREE.Mesh(new THREE.BoxGeometry(20, 30, 6), std(0x2c3242, { roughness: 0.8 }));
  const zBot = (typeof BOARD_LAYOUT !== "undefined" ? BOARD_LAYOUT.zBottom : -1.6);
  battery.position.set(-0.4, 34.5, zBot - 0.5 - 3);
  root.add(battery);

  // PCB model
  let board = null;
  try {
    const mtl = new THREE.MTLLoader().parse(decode(POI_MTL_B64), ""); mtl.preload();
    const loader = new THREE.OBJLoader(); loader.setMaterials(mtl);
    board = loader.parse(decode(POI_OBJ_B64));
    board.traverse(n => {
      if (n.isMesh) { n.geometry.computeVertexNormals(); n.material.side = THREE.DoubleSide; }
    });
    root.add(board);
  } catch (e) { console.error(e); }

  // lay the poi horizontally: long axis (board Y) -> world X, centred
  const holder = new THREE.Group();
  holder.add(root);
  const mid = new THREE.Vector3(P.cx, (P.y0 + P.y1) / 2, P.cz);
  root.position.sub(mid);
  holder.rotation.z = -Math.PI / 2;
  scene.add(holder);

  camera.position.set(60, 70, 110);
  controls.target.set(0, 0, 0);

  // ---- UI ----
  const $id = id => document.getElementById(id);
  const bind = (id, fn) => { const el = $id(id); el.addEventListener("change", () => fn(el.checked)); fn(el.checked); };
  bind("enc-shell", v => { shell.visible = v; });
  bind("enc-cap", v => { cap.visible = v; });
  bind("enc-rings", v => { rings.visible = v; });
  bind("enc-board", v => { if (board) board.visible = v; });
  bind("enc-battery", v => { battery.visible = v; });
  bind("enc-auto", v => { controls.autoRotate = v; });
  bind("enc-explode", v => {
    shell.position.y = v ? -40 : 0;
    cap.position.y = v ? 40 : 0;
    rings.position.y = 0;
  });
  $id("enc-reset").addEventListener("click", () => {
    camera.position.set(60, 70, 110); controls.target.set(0, 0, 0);
  });

  status.style.display = "none";

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box); resize();
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
})();
