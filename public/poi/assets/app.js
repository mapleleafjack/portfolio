/* Main Poi — Poi Controller showcase (design review build 2026-10-25) */
"use strict";

/* ================= DATA (parsed from Netlist_Poi_Controller / PCB2, 2026-10-25) ================= */

const COMPONENTS = {
  BT1: { part: "B2B-PH-K-S — 2-pin 2.0mm PH battery header", fp: "THT, P=2mm" },
  C1:  { part: "100nF ±10% 50V X7R (CC0805KRX7R9BB104)", fp: "0805" },
  C2:  { part: "100nF ±10% 50V X7R", fp: "0805" },
  C3:  { part: "100nF ±10% 50V X7R", fp: "0805" },
  C4:  { part: "100nF ±10% 50V X7R", fp: "0805" },
  C5:  { part: "100nF ±10% 50V X7R", fp: "0805" },
  C6:  { part: "10µF ±10% 25V (CL21A106KAYNNNE)", fp: "0805" },
  C7:  { part: "22µF ±10% 25V (CL31A226KAHNNNE)", fp: "1206" },
  C8:  { part: "22µF ±10% 25V", fp: "1206" },
  C9:  { part: "22µF ±10% 25V", fp: "1206" },
  C10: { part: "10µF ±10% 25V", fp: "0805" },
  D1:  { part: "WS2812B-B-V6 addressable RGB LED", fp: "SMD5050-4P" },
  D2:  { part: "WS2812B-B-V6 addressable RGB LED", fp: "SMD5050-4P" },
  D3:  { part: "WS2812B-B-V6 addressable RGB LED", fp: "SMD5050-4P" },
  D4:  { part: "WS2812B-B-V6 addressable RGB LED", fp: "SMD5050-4P" },
  L1:  { part: "1µH ±20% 8.5A shielded inductor (SRP4020TA-1R0M)", fp: "SMD 4.5×4.1mm" },
  Q1:  { part: "MMBT3904 NPN, hfe 100–300, 200mA/40V", fp: "SOT-23" },
  R1:  { part: "732kΩ ±1% (0805W8F7323T5E)", fp: "0805" },
  R2:  { part: "100kΩ ±1% (0805W8F1003T5E)", fp: "0805" },
  R3:  { part: "330Ω ±1% (0805W8F3300T5E)", fp: "0805" },
  R4:  { part: "330Ω ±1%", fp: "0805" },
  R5:  { part: "10kΩ ±1% (0805W8F1002T5E)", fp: "0805" },
  R7:  { part: "10kΩ ±1%", fp: "0805" },
  R8:  { part: "10kΩ ±1%", fp: "0805" },
  SW1: { part: "TS-1088-AR02016 tactile switch, 3.9×3×2mm top-actuated", fp: "SMD 4×3mm" },
  U1:  { part: "Seeed XIAO nRF52840 Sense — BLE 5.0 MCU module + IMU/mic", fp: "SMD 21×17.8mm" },
  U2:  { part: "TPS61023DRLR — 3A boost converter, 0.5–5.5V in", fp: "SOT-563" },
  U3:  { part: "74AHCT2G125DC-Q10H — dual 3-state buffer/line driver", fp: "VSSOP-8" },
};

/* net -> [[designator, pinName], ...] */
const NETS = {
  "LED_A_DATA":   [["U1","D0"],["U3","1A"]],
  "LED_B_DATA":   [["U1","D1"],["U3","2A"]],
  "BOOST_EN_MCU": [["U1","D2"],["R5","1"]],
  "BTN":          [["U1","D3"],["SW1","1"],["R8","1"]],
  "+3V3":         [["U1","3V3"],["R8","2"],["Q1","C"]],
  "GND":          [["U1","GND"],["U1","BAT-"],["BT1","2"],["SW1","2"],["U2","GND"],["C7","2"],["C8","2"],["C9","2"],["C6","2"],["R2","2"],["R7","2"],["C10","2"],["C1","2"],["C2","2"],["C3","2"],["C4","2"],["C5","2"],["U3","#1OE"],["U3","GND"],["U3","#2OE"],["D1","VSS"],["D2","VSS"],["D3","VSS"],["D4","VSS"]],
  "BATT+":        [["U1","BAT+"],["BT1","1"],["U2","VIN"],["L1","1"],["C6","1"]],
  "$3N2 (FB)":    [["U2","FB"],["R1","2"],["R2","1"]],
  "BOOST_EN":     [["U2","EN"],["R7","1"],["Q1","E"]],
  "$3N22 (SW)":   [["U2","SW"],["L1","2"]],
  "+5V":          [["U2","VOUT"],["C7","1"],["C8","1"],["C9","1"],["R1","1"],["C10","1"],["C1","1"],["C2","1"],["C3","1"],["C4","1"],["U3","VCC"],["D1","VDD"],["D2","VDD"],["D3","VDD"],["D4","VDD"]],
  "$4N50":        [["Q1","B"],["R5","2"]],
  "LED_A_IN":     [["R3","1"],["D1","DIN"]],
  "$4N45":        [["R3","2"],["U3","1Y"]],
  "$4N46":        [["R4","1"],["U3","2Y"]],
  "LED_B_IN":     [["R4","2"],["D3","DIN"]],
  "LED_A_LINK":   [["D1","DOUT"],["D2","DIN"]],
  "LED_B_LINK":   [["D3","DOUT"],["D4","DIN"]],
};

const GROUPS = [
  {
    id: "power",
    name: "Battery Input",
    color: "#f0b429",
    role: "Single-cell LiPo entry point and input conditioning",
    sheet: "sch-mcu-battery.svg",
    comps: ["BT1", "C6"],
    points: [
      "<b>BT1</b> — B2B-PH-K-S 2.0mm PH header for the 1S LiPo cell (3.0–4.2V).",
      "<code>BATT+</code> feeds two consumers: the XIAO's <code>BAT+</code> pin (the module carries its own LiPo charger + 3.3V regulator) and the boost converter input.",
      "<b>C6</b> (10µF) is the bulk decoupling right at the battery input, absorbing boost switcher ripple reflected onto <code>BATT+</code>.",
    ],
  },
  {
    id: "boost",
    name: "5V Boost Converter",
    color: "#ef4444",
    role: "Steps the LiPo cell up to a stiff 5V rail for the LED strings",
    sheet: "sch-boost.svg",
    comps: ["U2", "L1", "R1", "R2", "C7", "C8", "C9", "C10"],
    points: [
      "<b>U2 TPS61023</b> — 3.7A valley-current-limit boost; 0.5–5.5V input range, so it keeps regulating as the cell discharges toward ~3V.",
      "<b>L1</b> — 1µH / 8.5A shielded inductor (SRP4020TA-1R0M); current rating has large margin over the LED load.",
      "Feedback divider <b>R1 732kΩ / R2 100kΩ</b> → V<sub>OUT</sub> = 0.6V × (1 + 732/100) ≈ <b>4.99V</b>.",
      "Output tank: <b>3× 22µF</b> (C7–C9) + <b>10µF</b> (C10) — sized for WS2812 burst current when many pixels switch white simultaneously.",
      "<code>EN</code> is <b>not</b> tied high: it is gated by the Boost Enable Switch block, with R7 holding it off by default.",
    ],
  },
  {
    id: "enable",
    name: "Boost Enable Switch",
    color: "#fb923c",
    role: "Firmware-controlled power gating of the 5V rail",
    sheet: "sch-leds.svg",
    comps: ["Q1", "R5", "R7"],
    points: [
      "<b>R7</b> (10kΩ) pulls <code>BOOST_EN</code> low at power-on → the 5V rail stays <b>off</b> until firmware explicitly enables it. LEDs can never brown-out the cell during boot/reset.",
      "<code>BOOST_EN_MCU</code> (D2, 3.3V GPIO) drives <b>Q1</b> (MMBT3904) base through <b>R5</b> (10kΩ); Q1 pulls EN up toward +3V3 to start the converter.",
      "Lets the MCU shut the 5V rail down for sleep mode — the WS2812Bs draw significant quiescent current even when dark.",
    ],
  },
  {
    id: "mcu",
    name: "MCU — XIAO nRF52840 Sense",
    color: "#38bdf8",
    role: "Brains: pattern generation, BLE control, motion sensing, power management",
    sheet: "sch-mcu-battery.svg",
    comps: ["U1"],
    points: [
      "nRF52840 (64MHz Cortex-M4F, 1MB flash) with <b>Bluetooth 5</b> — phone control of patterns/brightness over BLE.",
      "<b>Sense</b> variant adds an LSM6DS3TR 6-axis IMU + PDM mic: spin speed / gesture-reactive poi patterns.",
      "<code>D0 → LED_A_DATA</code>, <code>D1 → LED_B_DATA</code> — two independent LED strings driven in parallel.",
      "<code>D2 → BOOST_EN_MCU</code> (5V rail gating), <code>D3 → BTN</code> (user button).",
      "Powered from <code>BATT+</code>; its onboard charger refills the cell over USB, and it sources the <code>+3V3</code> rail used by the button pull-up and Q1.",
    ],
  },
  {
    id: "levelshift",
    name: "3.3V → 5V Level Shifter",
    color: "#a78bfa",
    role: "Re-drives LED data at full 5V amplitude",
    sheet: "sch-leds.svg",
    comps: ["U3", "R3", "R4"],
    points: [
      "<b>U3 74AHCT2G125</b> dual buffer, V<sub>CC</sub> = +5V. AHCT input thresholds (V<sub>IH</sub> ≈ 2.0V) read 3.3V MCU logic cleanly and output true 5V swings — WS2812B data-in needs ≥ 0.7×V<sub>DD</sub>, which 3.3V barely meets.",
      "<code>#1OE / #2OE</code> tied to GND — both channels always driving; no tri-state states to debug.",
      "<b>R3 / R4</b> (330Ω) series resistors at the outputs damp edges and ringing into the first LED's <code>DIN</code>.",
      "Two channels match the two strings: <code>1A→1Y</code> for chain A, <code>2A→2Y</code> for chain B.",
    ],
  },
  {
    id: "leds",
    name: "Addressable LED Strings",
    color: "#4ade80",
    role: "The light show — two daisy-chained WS2812B strings",
    sheet: "sch-leds.svg",
    comps: ["D1", "D2", "D3", "D4", "C1", "C2", "C3", "C4", "C5"],
    points: [
      "<b>D1–D4</b> — WS2812B-B-V6 (5050 package), single-wire 800kHz protocol, integrated driver + reshaping.",
      "Chain A: <code>D1 → LED_A_LINK → D2</code>; Chain B: <code>D3 → LED_B_LINK → D4</code> — the two sides of the poi head, on separate MCU pins so each side renders independently.",
      "Each LED gets a local <b>100nF</b> decoupler (C1–C5) between <code>+5V</code> and GND, per WS2812B practice.",
      "All LED power comes from the switched <code>+5V</code> boost rail — dark when the MCU hasn't enabled it.",
    ],
  },
  {
    id: "input",
    name: "User Button",
    color: "#f472b6",
    role: "Local mode / pattern control without a phone",
    sheet: "sch-mcu-battery.svg",
    comps: ["SW1", "R8"],
    points: [
      "<b>SW1</b> — TS-1088 top-actuated tactile switch, one side to GND.",
      "<b>R8</b> (10kΩ) pulls <code>BTN</code> up to +3V3 → <b>active-low</b> on D3; short/long press handled in firmware for pattern & mode switching.",
    ],
  },
];

const SHEETS = [
  { file: "sch-main.svg",        label: "1 · Title" },
  { file: "sch-mcu-battery.svg", label: "2 · MCU + Battery" },
  { file: "sch-boost.svg",       label: "3 · Boost Converter" },
  { file: "sch-leds.svg",        label: "4 · LED Chains + Logic" },
];

const COMP_GROUP = {};
GROUPS.forEach(g => g.comps.forEach(c => (COMP_GROUP[c] = g.id)));

/* ================= helpers ================= */

const $ = sel => document.querySelector(sel);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

/* ================= stats ================= */

(function stats() {
  const s = $("#stats");
  const data = [
    [Object.keys(COMPONENTS).length, "components"],
    [Object.keys(NETS).length, "nets"],
    [GROUPS.length, "functional blocks"],
    ["2", "WS2812B strings"],
    ["5V / 3A", "boost rail"],
    ["1S LiPo", "power source"],
  ];
  data.forEach(([v, l]) => s.appendChild(el("div", "stat-chip", `<b>${v}</b> ${l}`)));
})();

/* ================= pan/zoom image viewer ================= */

function makePanZoom(container, src) {
  container.classList.add("panzoom");
  container.innerHTML = "";
  const img = el("img");
  img.src = src;
  img.draggable = false;
  container.appendChild(img);

  const ctr = el("div", "pz-controls");
  const mkBtn = (label, title, fn) => {
    const b = el("button", "", label);
    b.title = title;
    b.addEventListener("click", e => { e.stopPropagation(); fn(); });
    ctr.appendChild(b);
  };
  container.appendChild(ctr);

  let scale = 1, tx = 0, ty = 0, min = 0.1, max = 12;

  const apply = () => { img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`; };

  function fit() {
    const cw = container.clientWidth, ch = container.clientHeight;
    const iw = img.naturalWidth || cw, ih = img.naturalHeight || ch;
    scale = Math.min(cw / iw, ch / ih, 1) * 0.98;
    min = scale * 0.2;
    tx = (cw - iw * scale) / 2;
    ty = (ch - ih * scale) / 2;
    apply();
  }
  img.addEventListener("load", fit);

  function zoomAt(f, cx, cy) {
    const ns = Math.min(max, Math.max(min, scale * f));
    tx = cx - (cx - tx) * (ns / scale);
    ty = cy - (cy - ty) * (ns / scale);
    scale = ns;
    apply();
  }
  const local = e => {
    const r = container.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  container.addEventListener("wheel", e => {
    e.preventDefault();
    const [x, y] = local(e);
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, x, y);
  }, { passive: false });

  let drag = null;
  container.addEventListener("pointerdown", e => {
    drag = { x: e.clientX, y: e.clientY, tx, ty };
    container.classList.add("dragging");
    container.setPointerCapture(e.pointerId);
  });
  container.addEventListener("pointermove", e => {
    if (!drag) return;
    tx = drag.tx + (e.clientX - drag.x);
    ty = drag.ty + (e.clientY - drag.y);
    apply();
  });
  const stop = () => { drag = null; container.classList.remove("dragging"); };
  container.addEventListener("pointerup", stop);
  container.addEventListener("pointercancel", stop);
  container.addEventListener("dblclick", fit);

  mkBtn("+", "Zoom in", () => zoomAt(1.3, container.clientWidth / 2, container.clientHeight / 2));
  mkBtn("−", "Zoom out", () => zoomAt(1 / 1.3, container.clientWidth / 2, container.clientHeight / 2));
  mkBtn("⤾", "Fit", fit);

  return { fit };
}

/* ================= group explorer ================= */

const groupNav = $("#group-nav");
const groupDetail = $("#group-detail");
let activeGroup = null;

/* hooks installed by the 3D viewer once it is ready */
let highlightGroup3D = () => {};
let selectComp3D = () => {};
let highlightComp3D = () => {};

function groupOf(ref) { return GROUPS.find(g => g.id === COMP_GROUP[ref]); }

function groupNets(g) {
  const set = new Set();
  g.comps.forEach(c => {
    Object.entries(NETS).forEach(([net, pins]) => {
      if (pins.some(([d]) => d === c)) set.add(net);
    });
  });
  return [...set];
}

function selectGroup(id) {
  activeGroup = id;
  document.querySelectorAll(".group-btn").forEach(b => b.classList.toggle("active", b.dataset.id === id));
  const g = GROUPS.find(x => x.id === id);

  const pts = g.points.map(p => `<li>${p}</li>`).join("");
  const rows = g.comps.map(c => {
    const comp = COMPONENTS[c];
    return `<tr data-comp="${c}" title="Locate on 3D board"><td>${c}</td><td>${comp.part}</td><td class="fp">${comp.fp}</td></tr>`;
  }).join("");
  const nets = groupNets(g).map(n =>
    `<button class="net-chip" data-net="${n}" title="Open in net explorer">${n}</button>`).join("");

  groupDetail.style.setProperty("--gc", g.color);
  groupDetail.innerHTML = `
    <h3><span class="swatch"></span>${g.name}</h3>
    <p class="group-role">${g.role}</p>
    <ul class="group-points">${pts}</ul>
    <table class="bom-table">
      <thead><tr><th>Ref</th><th>Part</th><th>Footprint</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="group-nets">${nets}</div>
    <p class="group-schematic-label">Schematic — ${g.sheet.replace("sch-", "").replace(".svg", "")}</p>
    <div class="group-schematic" id="group-schematic"></div>`;

  makePanZoom($("#group-schematic"), `assets/${g.sheet}`);

  highlightGroup3D(id);

  groupDetail.querySelectorAll("tr[data-comp]").forEach(tr =>
    tr.addEventListener("click", () => {
      selectComp3D(tr.dataset.comp);
      $("#board-section").scrollIntoView({ behavior: "smooth" });
    }));

  groupDetail.querySelectorAll(".net-chip").forEach(chip =>
    chip.addEventListener("click", () => {
      selectNet(chip.dataset.net);
      $("#nets-section").scrollIntoView({ behavior: "smooth" });
    }));
}

function makeGroupButton(g) {
  const b = el("button", "group-btn",
    `${g.name}<span class="count">${g.comps.length}</span>`);
  b.dataset.id = g.id;
  b.style.setProperty("--gc", g.color);
  b.addEventListener("click", () => {
    if (activeGroup === g.id) {
      // second click clears the isolation — show everything again
      activeGroup = null;
      document.querySelectorAll(".group-btn").forEach(x => x.classList.remove("active"));
      highlightGroup3D(null);
      return;
    }
    selectGroup(g.id);
  });
  return b;
}
GROUPS.forEach(g => groupNav.appendChild(makeGroupButton(g)));
const explorerGroups = $("#explorer-groups");
if (explorerGroups) GROUPS.forEach(g => explorerGroups.appendChild(makeGroupButton(g)));
selectGroup(GROUPS[0].id);

/* ================= net explorer ================= */

const netList = $("#net-list");
const netDetail = $("#net-detail");
let activeNet = null;

function netGroups(net) {
  const ids = new Set();
  NETS[net].forEach(([d]) => { if (COMP_GROUP[d]) ids.add(COMP_GROUP[d]); });
  return [...ids].map(id => GROUPS.find(g => g.id === id));
}

function renderNetList(filter = "") {
  netList.innerHTML = "";
  Object.keys(NETS)
    .filter(n => n.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => a.replace(/^\$/, "").localeCompare(b.replace(/^\$/, "")))
    .forEach(n => {
      const b = el("button", "net-item",
        `<span>${n}</span><span class="npins">${NETS[n].length} pins</span>`);
      b.dataset.net = n;
      b.classList.toggle("active", n === activeNet);
      b.addEventListener("click", () => selectNet(n));
      netList.appendChild(b);
    });
}

function selectNet(net) {
  activeNet = net;
  renderNetList($("#net-filter").value);
  const tags = netGroups(net).map(g =>
    `<button class="group-tag" style="--gc:${g.color}" data-g="${g.id}">${g.name}</button>`).join("");
  const rows = NETS[net].map(([d, pin]) => {
    const comp = COMPONENTS[d] || { part: "" };
    return `<tr><td class="comp">${d}</td><td class="pin">${pin}</td><td class="part">${comp.part}</td></tr>`;
  }).join("");
  netDetail.innerHTML = `
    <h3>${net}</h3>
    <div class="net-groups">${tags || '<span class="muted">—</span>'}</div>
    <table class="pin-table">${rows}</table>`;
  netDetail.querySelectorAll(".group-tag").forEach(t =>
    t.addEventListener("click", () => {
      selectGroup(t.dataset.g);
      $("#groups-section").scrollIntoView({ behavior: "smooth" });
    }));
}

$("#net-filter").addEventListener("input", e => renderNetList(e.target.value));
renderNetList();

/* ================= schematic sheets ================= */

const sheetTabs = $("#sheet-tabs");
const sheetViewer = $("#sheet-viewer");
let pz = null;

SHEETS.forEach((s, i) => {
  const b = el("button", "sheet-tab", s.label);
  b.addEventListener("click", () => {
    document.querySelectorAll(".sheet-tab").forEach(t => t.classList.remove("active"));
    b.classList.add("active");
    pz = makePanZoom(sheetViewer, `assets/${s.file}`);
  });
  sheetTabs.appendChild(b);
  if (i === 1) b.click(); // default to the MCU+battery sheet
});

/* ================= 3D viewer + component analysis overlay ================= */

(function viewer3d() {
  const box = $("#viewer3d");
  const status = $("#viewer-status");
  const tooltip = $("#viewer-tooltip");
  const inspector = $("#inspector");
  const fail = msg => {
    status.textContent = msg;
    $("#viewer-fallback").hidden = false;
  };
  if (typeof THREE === "undefined" || typeof POI_OBJ_B64 === "undefined" || typeof BOARD_LAYOUT === "undefined") {
    fail("3D data unavailable — showing 2D layout instead.");
    return;
  }

  /* PCB->OBJ axis flips (determined visually against the render) */
  const FLIP_X = false, FLIP_Y = false;

  const decode = b64 => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 5000);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(1, 2, 1.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
  fill.position.set(-2, -1, -1);
  scene.add(fill);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.2;

  let home = null;
  const boxMeshes = [];      // highlight volumes, children of the model group
  const labels = [];         // designator sprites
  let hovered = null, selected = null, activeGid = null;

  /* ---- per-component highlight volumes ---- */
  function buildOverlays(obj) {
    BOARD_LAYOUT.comps.forEach(c => {
      const g = groupOf(c.ref);
      const color = new THREE.Color(g ? g.color : "#58d6ff");
      const zBase = c.layer === 1 ? BOARD_LAYOUT.zTop : BOARD_LAYOUT.zBottom;
      const zDir = c.layer === 1 ? 1 : -1;
      const px = FLIP_X ? -c.x : c.x;
      const py = FLIP_Y ? -c.y : c.y;

      const holder = new THREE.Group();
      // w/l come from the world-space axis-aligned bbox, so rotation is
      // already baked into the dimensions — do NOT rotate the holder.
      holder.position.set(px, py, zBase + zDir * c.h / 2);

      const geo = new THREE.BoxGeometry(c.w, c.l, c.h);
      const fillM = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.18, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, fillM);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }));
      holder.add(mesh); holder.add(edges);
      holder.userData = { ref: c.ref, gid: g ? g.id : null, mesh, edges, fillM };
      obj.add(holder);
      boxMeshes.push(holder);

      // designator sprite (hidden until labels toggled)
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 80;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = g ? g.color : "#58d6ff";
      ctx.beginPath(); ctx.roundRect(4, 4, 248, 72, 18); ctx.fill();
      ctx.fillStyle = "#0b0f16";
      ctx.font = "bold 46px Menlo, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(c.ref, 128, 44);
      const tex = new THREE.CanvasTexture(cv);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, depthTest: false, visible: false,
      }));
      spr.scale.set(4.2, 1.3, 1);
      spr.position.set(px, py, zBase + zDir * (c.h + 1.6));
      obj.add(spr);
      labels.push(spr);
    });
  }

  /* ---- mock geometry for parts missing from the OBJ export ---- */
  let batteryMock = null;
  function buildMocks(obj) {
    const comp = ref => BOARD_LAYOUT.comps.find(c => c.ref === ref);
    const std = (color, extra) => new THREE.MeshStandardMaterial(
      Object.assign({ color, roughness: 0.55, metalness: 0.25 }, extra));

    // -- XIAO nRF52840 module at U1 (top side): blue PCB + silver RF shield
    const u1 = comp("U1");
    if (u1) {
      const xiao = new THREE.Group();
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(21, 17.8, 1.1), std(0x1a4fa0, { metalness: 0.1 }));
      pcb.position.z = 0.75;                       // slight standoff off the board
      const shield = new THREE.Mesh(new THREE.BoxGeometry(12.5, 11, 2.0), std(0xc8ccd4, { metalness: 0.85, roughness: 0.35 }));
      shield.position.set(-3.0, 0, 2.3);
      const usb = new THREE.Mesh(new THREE.BoxGeometry(5.5, 7.6, 3.0), std(0x9aa0a8, { metalness: 0.8, roughness: 0.4 }));
      usb.position.set(8.6, 0, 1.5);
      xiao.add(pcb, shield, usb);
      xiao.position.set(FLIP_X ? -u1.x : u1.x, FLIP_Y ? -u1.y : u1.y, BOARD_LAYOUT.zTop);
      obj.add(xiao);
    }

    // -- 602030 LiPo cell (6×20×30 mm, ~300 mAh) at BT1, bottom side.
    //    Slid up into the empty area under U1; overhangs the board's top
    //    edge by ~10 mm rather than overlapping bottom-side components.
    const bt1 = comp("BT1");
    if (bt1) {
      const BAT_W = 20, BAT_L = 30, BAT_T = 6;   // real 602030 cell dims (mm)
      const GAP = 0.5;                           // foam-tape standoff off the board
      const bat = new THREE.Group();
      const cell = new THREE.Mesh(new THREE.BoxGeometry(BAT_W, BAT_L, BAT_T), std(0x2c3242, { metalness: 0.05, roughness: 0.8 }));
      const label = new THREE.Mesh(new THREE.BoxGeometry(BAT_W - 5, BAT_L - 6, 0.3), std(0x8a93a6, { metalness: 0 }));
      label.position.z = -(BAT_T / 2 + 0.15);    // outer face, away from the board
      bat.add(cell, label);
      const bx = -0.4, by = 34.5, bz = BOARD_LAYOUT.zBottom - GAP - BAT_T / 2;
      bat.position.set(bx, by, bz);
      // wire leads from the cell's lower edge to the PH-2 header, dropping
      // below the bottom-side component envelope (deepest: L1 at -3.5)
      const wire = (a, b, color) => {
        const dir = new THREE.Vector3().subVectors(b, a);
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, dir.length(), 8),
          std(color, { metalness: 0.1, roughness: 0.7 }));
        m.position.copy(a).addScaledVector(dir, 0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        return m;
      };
      const SAFE_Z = BOARD_LAYOUT.zBottom - 2.6;
      const local = v => v.clone().sub(bat.position);
      const leads = [
        { x: bx - 5.5, color: 0xd23c3c, ty: bt1.y },       // BATT+
        { x: bx - 4.0, color: 0x22262e, ty: bt1.y + 1.6 }, // GND
      ];
      leads.forEach(({ x, color, ty }) => {
        const from = new THREE.Vector3(x, by - BAT_L / 2, bz + BAT_T / 2 - 0.3);
        const drop = new THREE.Vector3(x, by - BAT_L / 2 - 0.6, SAFE_Z);
        const to = new THREE.Vector3(bt1.x + 0.9, ty, SAFE_Z);
        bat.add(wire(local(from), local(drop), color));
        bat.add(wire(local(drop), local(to), color));
      });
      bat.visible = false;
      obj.add(bat);
      batteryMock = bat;
    }
  }

  function paintStates() {
    boxMeshes.forEach(h => {
      const { ref, mesh, edges, fillM } = h.userData;
      let fo = 0.18, eo = 0.55;
      if (activeGid) {
        const member = h.userData.gid === activeGid;
        fo = member ? 0.38 : 0.03;
        eo = member ? 1.0 : 0.10;
      }
      if (ref === hovered) { fo = Math.max(fo, 0.5); eo = 1.0; }
      if (ref === selected) { fo = 0.55; eo = 1.0; }
      fillM.opacity = fo;
      edges.material.opacity = eo;
      mesh.renderOrder = 2; edges.renderOrder = 3;
    });
  }

  highlightGroup3D = gid => { activeGid = gid; paintStates(); };
  highlightComp3D = ref => { hovered = ref; paintStates(); };

  selectComp3D = ref => {
    selected = ref;
    paintStates();
    if (!ref) {
      inspector.innerHTML = '<p class="muted">Hover the board to identify parts.<br>Click a block to isolate its components — click a component for full details.</p>';
      return;
    }
    const c = BOARD_LAYOUT.comps.find(x => x.ref === ref);
    const g = groupOf(ref);
    const comp = COMPONENTS[ref] || { part: "", fp: "" };
    const nets = Object.keys(NETS).filter(n => NETS[n].some(([d]) => d === ref));
    inspector.style.setProperty("--gc", g ? g.color : "#58d6ff");
    inspector.innerHTML = `
      <h4>${ref}</h4>
      <p class="insp-part">${comp.part}</p>
      <p class="insp-meta">${comp.fp} · ${c && c.layer === 2 ? "bottom" : "top"} side</p>
      ${g ? `<button class="group-tag" style="--gc:${g.color}" id="insp-group">${g.name}</button>` : ""}
      <div class="group-nets">${nets.map(n =>
        `<button class="net-chip" data-net="${n}">${n}</button>`).join("")}</div>`;
    const gb = $("#insp-group");
    if (gb) gb.addEventListener("click", () => selectGroup(g.id));
    inspector.querySelectorAll(".net-chip").forEach(chip =>
      chip.addEventListener("click", () => {
        selectNet(chip.dataset.net);
        $("#nets-section").scrollIntoView({ behavior: "smooth" });
      }));
  };

  try {
    const mtl = new THREE.MTLLoader().parse(decode(POI_MTL_B64), "");
    mtl.preload();
    const loader = new THREE.OBJLoader();
    loader.setMaterials(mtl);
    const obj = loader.parse(decode(POI_OBJ_B64));

    obj.traverse(n => {
      if (n.isMesh) {
        n.geometry.computeVertexNormals();
        if (n.material) { n.material.side = THREE.DoubleSide; }
      }
    });

    // center + scale to a sane radius
    const bb = new THREE.Box3().setFromObject(obj);
    const size = bb.getSize(new THREE.Vector3());
    const center = bb.getCenter(new THREE.Vector3());
    obj.position.sub(center);

    // component highlight volumes ride along in the model's local frame
    buildOverlays(obj);
    buildMocks(obj);

    // lay the board flat: rotate so its thinnest axis points up (Y),
    // top side (+z in model space) facing up
    const dims = [size.x, size.y, size.z];
    const thin = dims.indexOf(Math.min.apply(null, dims));
    const board = new THREE.Group();
    board.add(obj);
    if (thin === 0) board.rotation.z = Math.PI / 2;
    else if (thin === 2) board.rotation.x = -Math.PI / 2;
    scene.add(board);

    const r = size.length() / 2;
    camera.position.set(r * 1.12, r * 1.52, r * 1.12);
    camera.near = r / 100;
    camera.far = r * 20;
    camera.updateProjectionMatrix();
    home = { pos: camera.position.clone(), target: new THREE.Vector3(0, 0, 0) };
    controls.target.copy(home.target);

    status.style.display = "none";
    paintStates();
    if (activeGroup) highlightGroup3D(activeGroup);
  } catch (err) {
    console.error(err);
    fail("Could not load 3D model — showing 2D layout instead.");
  }

  /* ---- picking ---- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt = null;

  function pick(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(boxMeshes.map(h => h.userData.mesh), false);
    if (!hits.length) return null;
    const mesh = hits[0].object;
    return boxMeshes.find(h => h.userData.mesh === mesh) || null;
  }

  renderer.domElement.addEventListener("pointermove", e => {
    const h = pick(e);
    const ref = h ? h.userData.ref : null;
    if (ref !== hovered) { hovered = ref; paintStates(); }
    if (h) {
      const g = groupOf(ref);
      const comp = COMPONENTS[ref] || { part: "" };
      tooltip.style.setProperty("--gc", g ? g.color : "#58d6ff");
      tooltip.innerHTML = `<b>${ref}</b> · ${comp.part.split("—")[0].trim()} <span>· ${g ? g.name : ""}</span>`;
      const rect = box.getBoundingClientRect();
      tooltip.style.left = (e.clientX - rect.left + 14) + "px";
      tooltip.style.top = (e.clientY - rect.top + 14) + "px";
      tooltip.hidden = false;
    } else {
      tooltip.hidden = true;
    }
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    hovered = null; tooltip.hidden = true; paintStates();
  });
  renderer.domElement.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 5) return; // it was a drag, not a click
    const h = pick(e);
    selectComp3D(h ? h.userData.ref : null);
  });

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  $("#autorotate").addEventListener("change", e => { controls.autoRotate = e.target.checked; });
  $("#labels").addEventListener("change", e => {
    labels.forEach(s => { s.material.visible = e.target.checked; });
  });
  $("#battery").addEventListener("change", e => {
    if (batteryMock) batteryMock.visible = e.target.checked;
  });
  $("#reset-view").addEventListener("click", () => {
    if (!home) return;
    camera.position.copy(home.pos);
    controls.target.copy(home.target);
  });

  (function loop() {
    requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  })();
})();
