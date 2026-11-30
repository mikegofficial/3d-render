/* ==========================================================================
   3D CAD Floorplan & First-Person Room Walkthrough Controller (v3)
   ========================================================================== */
import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { buildPropertyScene } from "./scene-builder.js?v=4";

const plan = window.PLAN_3D_DATA;
const designNotes = window.ROOM_DESIGN_NOTES || {};

// Append exterior Pool Courtyard overview entry to the ADU & Pool tab
const allRooms = [
  ...(plan?.rooms || []),
  {
    id: "pool-courtyard",
    floor: "adu",
    name: "Pool Courtyard (Ext.)",
    sub: "15'×11' Raised D-Pool · Pergola · Doors 108",
    ceil: "Open Sky",
    isCloset: false,
    wx: 22.5,
    wy: 0.0,
    wz: -24.2,
    eyePos: [35.0, 6.2, -16.0],
    eyeLook: [14.0, 4.8, -24.2],
  },
];

const stageEl = document.getElementById("canvas-stage");
const hotspotLayer = document.getElementById("hotspot-layer");
const tooltipEl = document.getElementById("opening-tooltip");

// 1. WebGL Renderer, Camera & Controls
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdce4ec);
scene.fog = new THREE.FogExp2(0xdce4ec, 0.0018);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 680);
camera.position.set(28, 56, -18);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.minDistance = 2.0;
controls.maxDistance = 250;
controls.maxPolarAngle = Math.PI * 0.492;
controls.target.set(0.0, 12.0, -18.5);

// 2. Balanced Architectural Daylight + Interior Walk Bounce Light
const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xd4cab8, 1.18);
scene.add(hemiLight);

const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.78);
fillLight.position.set(65, 55, -80);
scene.add(fillLight);

const camBounceLight = new THREE.PointLight(0xfff6e8, 0.0, 32);
scene.add(camBounceLight);

const sunLight = new THREE.DirectionalLight(0xfff7ea, 2.15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 260;
const sd = 92;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// 3. Build 100% CAD-Extruded 3D Model
const model = buildPropertyScene(scene);

// Walk-mode 3D Floor Target Reticle
const reticleGeo = new THREE.RingGeometry(0.45, 0.68, 28);
reticleGeo.rotateX(-Math.PI / 2);
const reticleMat = new THREE.MeshBasicMaterial({
  color: 0xd4a373,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.88,
  depthTest: false,
});
const walkReticle = new THREE.Mesh(reticleGeo, reticleMat);
walkReticle.visible = false;
scene.add(walkReticle);

// 4. Application State
const state = {
  viewMode: "dollhouse", // "dollhouse" | "interior" | "exterior"
  cutaway: "second",     // "second" | "first" | "exploded" | "full"
  dirFloor: "second",    // "second" | "first" | "adu"
  roomId: "laundry",
  wallPercent: 100,
  sunHour: 11.0,
  showFurniture: true,
  showRooms: true,
  showDoors: true,
  showWindows: true,
  showBlueprint: true,
};

let roofTargetY = 0;
let secondTargetY = 0;
let camAnim = null;

// ==========================================================================
// 5. Camera Flight & First-Person Head-Pivot Ergonomics
// ==========================================================================
function makeWalkTargetFromLook(eyePos, lookAtPt) {
  const e = new THREE.Vector3(...eyePos);
  const l = new THREE.Vector3(...lookAtPt);
  const dir = l.sub(e);
  if (dir.lengthSq() < 1e-5) dir.set(0, 0, -1);
  dir.normalize().multiplyScalar(0.55); // 6.6-inch pivot radius = pure 360° turn-on-the-spot!
  return [e.x + dir.x, e.y + dir.y, e.z + dir.z];
}

function configureControlsForMode(mode) {
  const walkBtn = document.getElementById("btn-walk-toggle");
  const hintEl = document.getElementById("walk-hint-pill");
  stageEl.classList.toggle("walk-mode", mode === "interior");
  walkBtn?.classList.toggle("active", mode === "interior");
  if (walkBtn) walkBtn.textContent = mode === "interior" ? "Exit Walk (Plan View)" : "Walk Inside";

  if (mode === "interior") {
    camera.fov = 68;
    camera.updateProjectionMatrix();
    controls.minDistance = 0.2;
    controls.maxDistance = 0.9;
    controls.maxPolarAngle = Math.PI * 0.86;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.rotateSpeed = -0.55;
    controls.enableZoom = false;
    controls.enablePan = false;
    if (hintEl) {
      hintEl.textContent = "Drag: Look 360° · Click Any Floor Spot: Walk There · WASD / Arrows: Move · Scroll: Step Fwd/Back";
    }
  } else {
    camera.fov = 45;
    camera.updateProjectionMatrix();
    controls.minDistance = 2.0;
    controls.maxDistance = 250;
    controls.maxPolarAngle = Math.PI * 0.492;
    controls.minPolarAngle = 0.05;
    controls.rotateSpeed = 0.85;
    controls.enableZoom = true;
    controls.enablePan = true;
    walkReticle.visible = false;
    if (hintEl) {
      hintEl.textContent = "Drag: Orbit · Right-Drag: Pan · Scroll: Zoom · Click Any Room Twice or 'Step Inside →' to Walk";
    }
  }
}

function flyCamera(destPos, destTarget, duration = 850) {
  camAnim = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: new THREE.Vector3(...destPos),
    endTarget: new THREE.Vector3(...destTarget),
    t0: performance.now(),
    duration,
  };
}

// ==========================================================================
// 6. Cutaway, Wall Height & Solar Engines
// ==========================================================================
function applyCutawayMode(cut) {
  state.cutaway = cut;
  document.querySelectorAll("[data-cutaway]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cutaway === cut);
  });

  if (cut === "full") {
    model.roofGroup.visible = true;
    model.secondFloorGroup.visible = true;
    model.secondInteriorGroup.visible = true;
    roofTargetY = 0;
    secondTargetY = 0;
  } else if (cut === "second") {
    model.roofGroup.visible = false;
    model.secondFloorGroup.visible = true;
    model.secondInteriorGroup.visible = true;
    roofTargetY = 0;
    secondTargetY = 0;
  } else if (cut === "first") {
    model.roofGroup.visible = false;
    model.secondFloorGroup.visible = false;
    model.secondInteriorGroup.visible = false;
    roofTargetY = 0;
    secondTargetY = 0;
  } else if (cut === "exploded") {
    model.roofGroup.visible = true;
    model.secondFloorGroup.visible = true;
    model.secondInteriorGroup.visible = true;
    secondTargetY = 16;
    roofTargetY = 32;
  }
  renderer.shadowMap.needsUpdate = true;
}

function setWallPercent(pct) {
  state.wallPercent = pct;
  model.setWallHeightFactor(pct / 100);
  renderer.shadowMap.needsUpdate = true;
  const slider = document.getElementById("wall-slider");
  if (slider) slider.value = String(pct);
  const lbl = document.getElementById("wall-height-label");
  if (lbl) {
    lbl.textContent = pct >= 95 ? `${pct}% (Full)` : pct <= 20 ? `${pct}% (Curb)` : `${pct}% (Cutaway)`;
  }
  document.querySelectorAll("[data-wall]").forEach((b) => {
    b.classList.toggle("active", parseInt(b.dataset.wall, 10) === pct);
  });
}

function updateSunAndSky(hour) {
  state.sunHour = hour;
  const readout = document.getElementById("sun-time-label");
  const hrInt = Math.floor(hour);
  const mins = Math.round((hour - hrInt) * 60);
  const ampm = hrInt >= 12 ? "PM" : "AM";
  const hr12 = ((hrInt + 11) % 12) + 1;
  if (readout) readout.textContent = `${hr12}:${String(mins).padStart(2, "0")} ${ampm}`;

  const t = Math.max(0, Math.min(1, (hour - 6.5) / 13.0));
  const elevAngle = Math.sin(t * Math.PI) * 1.15;
  const azim = -0.65 + t * Math.PI * 1.15;
  const radius = 130;
  const sy = Math.max(8, Math.sin(Math.max(0.1, elevAngle)) * radius);
  const horiz = Math.cos(Math.max(0.1, elevAngle)) * radius;
  sunLight.position.set(Math.cos(azim) * horiz, sy, Math.sin(azim) * horiz);

  const isDusk = hour >= 18.8 || hour <= 6.8;
  if (isDusk) {
    scene.background.setHex(0x182030);
    scene.fog.color.setHex(0x182030);
    sunLight.intensity = 0.35;
    hemiLight.intensity = 0.55;
  } else {
    scene.background.setHex(0xdce4ec);
    scene.fog.color.setHex(0xdce4ec);
    sunLight.intensity = 2.15;
    hemiLight.intensity = 1.18;
  }
  renderer.shadowMap.needsUpdate = true;
}

// ==========================================================================
// 7. Mode Switching & Room Navigation
// ==========================================================================
function setViewMode(mode) {
  const prevMode = state.viewMode;
  state.viewMode = mode;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  configureControlsForMode(mode);

  const curRoom = allRooms.find((r) => r.id === state.roomId) || allRooms[0];

  if (mode === "exterior") {
    setWallPercent(100);
    applyCutawayMode("full");
    flyCamera([52, 28, -88], [2, 9, -18], 950);
  } else if (mode === "dollhouse") {
    if (prevMode === "interior" || prevMode === "exterior") {
      setWallPercent(50);
    }
    const targetCut = curRoom.floor === "second" ? "second" : "first";
    applyCutawayMode(targetCut);
    const baseY = curRoom.wy;
    flyCamera([curRoom.wx + 18, baseY + 38, curRoom.wz - 16], [curRoom.wx, baseY + 2.0, curRoom.wz], prevMode === "interior" ? 900 : 800);
  } else if (mode === "interior") {
    setWallPercent(100);
    applyCutawayMode("full");
    stepInsideRoom(curRoom.id);
  }
}

function updateActiveRoomBanner(rm) {
  const badge = document.getElementById("active-floor-badge");
  const title = document.getElementById("active-room-title");
  const sub = document.getElementById("active-room-sub");
  if (badge) badge.textContent = rm.floor === "second" ? "2ND FL" : rm.floor === "adu" ? "ADU / SITE" : "1ST FL";
  if (title) title.textContent = rm.name;
  if (sub) sub.textContent = `${rm.sub} · Ceiling: ${rm.ceil}`;

  renderInspector(rm);
}

function renderInspector(rm) {
  const note = designNotes[rm.id] || {
    kicker: `${rm.floor.toUpperCase()} FLOOR · CAD SPACE`,
    title: rm.name,
    dims: [{ val: rm.ceil, lbl: "Ceiling" }, { val: rm.floor === "second" ? "+11'-8¼\"" : rm.floor === "adu" ? "-1'-6\"" : "0'-0\"", lbl: "Floor Datum" }, { val: "1/4\"=1'", lbl: "CAD Scale" }],
    summary: rm.sub,
    details: ["Click 'Step Inside →' or any floor spot in Walk Inside mode to inspect doors, windows, and sightlines from 5'-3\" eye height."],
  };

  const heroWrap = document.getElementById("inspector-hero");
  const heroImg = document.getElementById("inspector-img");
  const heroTag = document.getElementById("inspector-img-tag");
  if (note.image) {
    heroWrap.style.display = "block";
    heroImg.src = note.image;
    heroImg.alt = note.title;
    heroTag.textContent = note.imageTag || note.title;
  } else {
    heroWrap.style.display = "none";
  }

  document.getElementById("inspector-content").innerHTML = `
    <div class="stop-kicker">${note.kicker}</div>
    <h2 class="stop-title">${note.title}</h2>
    <p class="stop-summary">${note.summary}</p>
    <div class="dim-strip">
      ${(note.dims || []).map((d) => `<div class="dim-cell"><div class="dim-val">${d.val}</div><div class="dim-lbl">${d.lbl}</div></div>`).join("")}
    </div>
    <div class="spec-heading">Floorplan &amp; Schedule Notes</div>
    <ul class="detail-bullets">
      ${(note.details || []).map((li) => `<li>${li}</li>`).join("")}
    </ul>
  `;
}

function renderDirectoryList() {
  const listEl = document.getElementById("room-directory-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  const filtered = allRooms.filter((r) => r.floor === state.dirFloor);
  filtered.forEach((rm) => {
    const btn = document.createElement("button");
    btn.className = "room-item-btn" + (rm.id === state.roomId ? " active" : "");
    btn.dataset.roomId = rm.id;
    btn.innerHTML = `
      <div class="room-item-top">
        <span class="room-item-name">${rm.name}</span>
        <span class="room-item-ceil">${rm.ceil}</span>
      </div>
      <div class="room-item-sub">${rm.sub}</div>
    `;
    btn.addEventListener("click", () => {
      if (state.viewMode === "interior" || state.roomId === rm.id) {
        // Clicking in Walk mode OR clicking an already-focused room steps straight inside!
        stepInsideRoom(rm.id);
      } else {
        focusRoomInFloorplan(rm.id);
      }
    });
    listEl.appendChild(btn);
  });
}

function syncRoomSelectionUI(roomId) {
  state.roomId = roomId;
  const rm = allRooms.find((r) => r.id === roomId);
  if (!rm) return;

  if (state.dirFloor !== rm.floor) {
    state.dirFloor = rm.floor;
    document.querySelectorAll("[data-dir-floor]").forEach((t) => {
      t.classList.toggle("active", t.dataset.dirFloor === state.dirFloor);
    });
    renderDirectoryList();
  } else {
    document.querySelectorAll(".room-item-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.roomId === roomId);
    });
  }

  roomTags.forEach((t) => t.el.classList.toggle("active", t.room.id === roomId));
  updateActiveRoomBanner(rm);
}

function focusRoomInFloorplan(roomId) {
  const rm = allRooms.find((r) => r.id === roomId);
  if (!rm) return;
  syncRoomSelectionUI(roomId);

  if (rm.id === "pool-courtyard") {
    state.viewMode = "exterior";
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "exterior"));
    configureControlsForMode("exterior");
    applyCutawayMode("full");
    flyCamera([56, 22, -12], [14, 5, -24], 900);
    return;
  }

  state.viewMode = "dollhouse";
  document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "dollhouse"));
  configureControlsForMode("dollhouse");

  const cut = rm.floor === "second" ? "second" : "first";
  applyCutawayMode(cut);
  const baseY = rm.wy;
  flyCamera([rm.wx + 20, baseY + 26, rm.wz - 18], [rm.wx, baseY + 3.2, rm.wz], 820);
}

function stepInsideRoom(roomId) {
  const rm = allRooms.find((r) => r.id === roomId);
  if (!rm) return;
  syncRoomSelectionUI(roomId);

  state.viewMode = "interior";
  document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "interior"));
  configureControlsForMode("interior");
  setWallPercent(100);
  applyCutawayMode("full");

  const target = makeWalkTargetFromLook(rm.eyePos, rm.eyeLook);
  flyCamera(rm.eyePos, target, 800);
}

// ==========================================================================
// 8. Build 3D Callout Tags: 26 Rooms, 33 Doors (D100–306), 44 Windows (W-A..V)
// ==========================================================================
const roomTags = [];
const doorTags = [];
const winTags = [];

function showTooltip(ev, title, meta) {
  tooltipEl.innerHTML = `<strong>${title}</strong><span>${meta}</span>`;
  tooltipEl.style.display = "block";
  tooltipEl.style.left = `${Math.min(window.innerWidth - 290, ev.clientX + 12)}px`;
  tooltipEl.style.top = `${Math.max(70, ev.clientY - 46)}px`;
}
function hideTooltip() {
  tooltipEl.style.display = "none";
}

function init3DCalloutTags() {
  // 1. Room & Closet Tags
  for (const rm of allRooms) {
    const btn = document.createElement("button");
    btn.className = `hotspot-pin tag-room${rm.isCloset ? " is-closet" : ""}${rm.id === state.roomId ? " active" : ""}`;
    btn.textContent = rm.name;
    btn.title = `${rm.name} — Click to inspect, click again to walk inside`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.viewMode === "interior" || state.roomId === rm.id) {
        stepInsideRoom(rm.id);
      } else {
        focusRoomInFloorplan(rm.id);
      }
    });
    hotspotLayer.appendChild(btn);
    roomTags.push({
      el: btn,
      room: rm,
      floor: rm.floor,
      pos: new THREE.Vector3(rm.wx, rm.wy + 3.4, rm.wz),
    });
  }

  // 2. Door Tags (D100–D306)
  for (const d of plan?.doors || []) {
    const baseY = d.floor === "second" ? 11.69 : d.floor === "adu" ? -1.5 : 0.0;
    const tag = document.createElement("button");
    tag.className = "tag-door";
    const shortType = d.style === "pocket" ? "PKT" : d.style === "double" ? "DBL" : "";
    tag.textContent = d.mark === "ARCH" ? "ARCH" : `D${d.mark}${shortType ? "·" + shortType : ""}`;
    tag.addEventListener("mouseenter", (ev) => showTooltip(ev, `Door ${d.mark} — ${d.label}`, `${d.size} · Ceiling ${d.ceilFt}'`));
    tag.addEventListener("mousemove", (ev) => showTooltip(ev, `Door ${d.mark} — ${d.label}`, `${d.size} · Ceiling ${d.ceilFt}'`));
    tag.addEventListener("mouseleave", hideTooltip);
    tag.addEventListener("click", (e) => {
      e.stopPropagation();
      hideTooltip();
      // Step slightly back from doorway in walk mode or zoom onto doorway in floorplan mode
      if (state.viewMode === "interior") {
        const curDir = new THREE.Vector3(d.cx - camera.position.x, 0, d.cz - camera.position.z);
        if (curDir.lengthSq() < 0.1) curDir.set(0, 0, -1);
        curDir.normalize();
        const standPos = [d.cx - curDir.x * 3.8, baseY + 5.25, d.cz - curDir.z * 3.8];
        flyCamera(standPos, makeWalkTargetFromLook(standPos, [d.cx, baseY + 4.8, d.cz]), 650);
      } else {
        applyCutawayMode(d.floor === "second" ? "second" : "first");
        flyCamera([d.cx + 13, baseY + 17, d.cz - 13], [d.cx, baseY + 3.5, d.cz], 700);
      }
    });
    hotspotLayer.appendChild(tag);
    doorTags.push({
      el: tag,
      door: d,
      floor: d.floor,
      pos: new THREE.Vector3(d.cx, baseY + Math.min(6.3, d.hFt - 0.3), d.cz),
    });
  }

  // 3. Window & Skylight Tags (W-A .. W-V)
  for (const w of plan?.windows || []) {
    if (w.isDoor) continue;
    const baseY = w.floor === "second" ? 11.69 : w.floor === "adu" ? -1.5 : 0.0;
    const tag = document.createElement("button");
    tag.className = "tag-window";
    const sillNote = w.isSkylight ? "SKY" : w.sillFt > 0 ? `Sill ${w.sillFt}'` : "0' Sill";
    tag.textContent = `W-${w.mark} · ${sillNote}`;
    tag.addEventListener("mouseenter", (ev) =>
      showTooltip(ev, `Window ${w.mark} — ${w.label}`, `${w.size} (${w.family}) · Sill ${w.sillFt}' → Head ${w.headFt}' · ${w.facingLabel}`)
    );
    tag.addEventListener("mousemove", (ev) =>
      showTooltip(ev, `Window ${w.mark} — ${w.label}`, `${w.size} (${w.family}) · Sill ${w.sillFt}' → Head ${w.headFt}' · ${w.facingLabel}`)
    );
    tag.addEventListener("mouseleave", hideTooltip);
    tag.addEventListener("click", (e) => {
      e.stopPropagation();
      hideTooltip();
      const midY = baseY + (w.sillFt + w.headFt) * 0.5;
      if (state.viewMode === "interior") {
        const standX = w.cx - (w.nx || 0) * 5.2;
        const standZ = w.cz - (w.nz || 0) * 5.2;
        const standPos = [standX, baseY + 5.25, standZ];
        flyCamera(standPos, makeWalkTargetFromLook(standPos, [w.cx, midY, w.cz]), 650);
      } else {
        applyCutawayMode(w.floor === "second" ? "second" : "first");
        flyCamera([w.cx + 14, baseY + 17, w.cz - 14], [w.cx, midY, w.cz], 700);
      }
    });
    hotspotLayer.appendChild(tag);
    winTags.push({
      el: tag,
      win: w,
      floor: w.floor,
      pos: new THREE.Vector3(w.cx, baseY + (w.sillFt + w.headFt) * 0.5, w.cz),
    });
  }
}

// ==========================================================================
// 9. Click-on-Floor to Walk + WASD / Arrow Walk + Scroll Step
// ==========================================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downXY = null;

function raycastFloor(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(model.floorTargetMeshes, false);
  for (const h of hits) {
    if (h.face && h.face.normal.y > 0.7) {
      return h;
    }
  }
  return null;
}

renderer.domElement.addEventListener("pointermove", (e) => {
  if (state.viewMode !== "interior") {
    walkReticle.visible = false;
    return;
  }
  const hit = raycastFloor(e.clientX, e.clientY);
  if (hit) {
    walkReticle.visible = true;
    walkReticle.position.set(hit.point.x, hit.object.userData.floorLevel + 0.06, hit.point.z);
  } else {
    walkReticle.visible = false;
  }
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  downXY = { x: e.clientX, y: e.clientY, button: e.button };
  camAnim = null;
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (!downXY || downXY.button !== 0) return;
  const moved = Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y);
  downXY = null;
  if (moved > 5) return; // Was a drag-orbit/look, not a click

  if (state.viewMode === "interior") {
    const hit = raycastFloor(e.clientX, e.clientY);
    if (!hit) return;
    const floorY = hit.object.userData.floorLevel;
    const destEye = [hit.point.x, floorY + 5.25, hit.point.z];

    // Keep current horizontal gaze direction so walking forward feels completely natural
    const gaze = new THREE.Vector3();
    camera.getWorldDirection(gaze);
    const lookPt = [destEye[0] + gaze.x * 4.0, destEye[1] + gaze.y * 2.0, destEye[2] + gaze.z * 4.0];
    flyCamera(destEye, makeWalkTargetFromLook(destEye, lookPt), 520);

    // Update active room banner to nearest room on that floor!
    const floorKey = hit.object.userData.floorKey;
    let bestRm = null;
    let bestDist = Infinity;
    for (const r of allRooms) {
      if (r.floor !== floorKey || r.id === "pool-courtyard") continue;
      const d = Math.hypot(r.wx - hit.point.x, r.wz - hit.point.z);
      if (d < bestDist) {
        bestDist = d;
        bestRm = r;
      }
    }
    if (bestRm) syncRoomSelectionUI(bestRm.id);
  }
});

renderer.domElement.addEventListener(
  "wheel",
  (e) => {
    if (state.viewMode !== "interior") return;
    e.preventDefault();
    camAnim = null;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-5) return;
    fwd.normalize();
    const step = (e.deltaY < 0 ? 1 : -1) * 1.65;
    camera.position.addScaledVector(fwd, step);
    controls.target.addScaledVector(fwd, step);
  },
  { passive: false }
);

const keysDown = new Set();
window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  const k = e.key.toLowerCase();
  const lb = document.getElementById("lightbox");
  const gm = document.getElementById("gallery-modal");
  if (lb && lb.classList.contains("open")) {
    if (k === "escape") lb.classList.remove("open");
    else if (k === "arrowleft") stepLightbox(-1);
    else if (k === "arrowright") stepLightbox(1);
    return;
  }
  if (gm && gm.classList.contains("open")) {
    if (k === "escape") gm.classList.remove("open");
    return;
  }
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "q", "e"].includes(k)) {
    keysDown.add(k);
    camAnim = null;
  }
  if (k === "p") openGalleryModal();
  if (k === "[") stepRelativeRoom(-1);
  if (k === "]") stepRelativeRoom(1);
  if (k === "g") setViewMode(state.viewMode === "interior" ? "dollhouse" : "interior");
  if (k === "f") setFurnitureVisible(!state.showFurniture);
  if (k === "r") setViewMode("dollhouse");
});

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.key.toLowerCase());
});

function stepKeyboardWalk(dt) {
  if (keysDown.size === 0) return;
  const speed = (state.viewMode === "interior" ? 13.5 : 28.0) * dt;
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  fwd.y = 0;
  if (fwd.lengthSq() < 1e-5) return;
  fwd.normalize();
  const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();

  const move = new THREE.Vector3();
  if (keysDown.has("w") || keysDown.has("arrowup")) move.add(fwd);
  if (keysDown.has("s") || keysDown.has("arrowdown")) move.sub(fwd);
  if (keysDown.has("d") || keysDown.has("arrowright")) move.add(right);
  if (keysDown.has("a") || keysDown.has("arrowleft")) move.sub(right);
  if (keysDown.has("e")) move.y += 0.65;
  if (keysDown.has("q")) move.y -= 0.65;

  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(speed);
    camera.position.add(move);
    controls.target.add(move);
  }
}

function stepRelativeRoom(delta) {
  const idx = allRooms.findIndex((r) => r.id === state.roomId);
  const next = allRooms[(idx + delta + allRooms.length) % allRooms.length];
  if (state.viewMode === "interior") {
    stepInsideRoom(next.id);
  } else {
    focusRoomInFloorplan(next.id);
  }
}

// ==========================================================================
// 10. Bind UI Controls
// ==========================================================================
function bindUI() {
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setViewMode(btn.dataset.mode));
  });

  document.querySelectorAll("[data-cutaway]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cut = btn.dataset.cutaway;
      if (state.viewMode === "interior" && (cut === "first" || cut === "second" || cut === "exploded")) {
        state.viewMode = "dollhouse";
        document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "dollhouse"));
        configureControlsForMode("dollhouse");
      }
      applyCutawayMode(cut);
      if (cut === "second") {
        state.dirFloor = "second";
        document.querySelectorAll("[data-dir-floor]").forEach((t) => t.classList.toggle("active", t.dataset.dirFloor === "second"));
        renderDirectoryList();
        flyCamera([34, 44, -20], [0.5, 12.0, -18.5], 850);
      } else if (cut === "first") {
        state.dirFloor = "first";
        document.querySelectorAll("[data-dir-floor]").forEach((t) => t.classList.toggle("active", t.dataset.dirFloor === "first"));
        renderDirectoryList();
        flyCamera([44, 46, -12], [1.0, 2.0, -14.0], 850);
      } else if (cut === "exploded") {
        flyCamera([62, 46, -54], [1.0, 14.0, -12.0], 900);
      } else if (cut === "full" && state.viewMode !== "interior") {
        flyCamera([52, 28, -88], [2, 9, -18], 900);
      }
    });
  });

  document.querySelectorAll("[data-dir-floor]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.dirFloor = tab.dataset.dirFloor;
      document.querySelectorAll("[data-dir-floor]").forEach((t) => t.classList.toggle("active", t === tab));
      renderDirectoryList();
      if (state.viewMode === "dollhouse") {
        const wantCut = state.dirFloor === "second" ? "second" : "first";
        if (state.cutaway !== wantCut) {
          applyCutawayMode(wantCut);
          if (state.dirFloor === "adu") {
            flyCamera([36, 36, 34], [-2.5, 0, 56], 850);
          } else if (wantCut === "second") {
            flyCamera([34, 44, -20], [0.5, 12.0, -18.5], 850);
          } else {
            flyCamera([44, 46, -12], [1.0, 2.0, -14.0], 850);
          }
        } else if (state.dirFloor === "adu") {
          flyCamera([36, 36, 34], [-2.5, 0, 56], 850);
        }
      }
    });
  });

  document.getElementById("btn-step-inside").addEventListener("click", () => {
    stepInsideRoom(state.roomId);
  });

  document.getElementById("btn-walk-toggle").addEventListener("click", () => {
    setViewMode(state.viewMode === "interior" ? "dollhouse" : "interior");
  });

  const wallSlider = document.getElementById("wall-slider");
  wallSlider.addEventListener("input", (e) => {
    setWallPercent(parseInt(e.target.value, 10));
  });
  document.querySelectorAll("[data-wall]").forEach((btn) => {
    btn.addEventListener("click", () => setWallPercent(parseInt(btn.dataset.wall, 10)));
  });

  document.getElementById("toggle-furniture")?.addEventListener("change", (e) => {
    setFurnitureVisible(e.target.checked);
  });
  document.getElementById("toggle-rooms").addEventListener("change", (e) => {
    state.showRooms = e.target.checked;
  });
  document.getElementById("toggle-doors").addEventListener("change", (e) => {
    state.showDoors = e.target.checked;
  });
  document.getElementById("toggle-windows").addEventListener("change", (e) => {
    state.showWindows = e.target.checked;
  });
  document.getElementById("toggle-blueprint").addEventListener("change", (e) => {
    state.showBlueprint = e.target.checked;
    model.setBlueprintFloorVisible(state.showBlueprint);
  });

  document.getElementById("sun-slider").addEventListener("input", (e) => {
    updateSunAndSky(parseFloat(e.target.value));
  });

  document.getElementById("btn-toggle-inspector").addEventListener("click", (e) => {
    const drawer = document.getElementById("inspector-drawer");
    drawer.classList.toggle("collapsed");
    e.currentTarget.classList.toggle("active", !drawer.classList.contains("collapsed"));
  });

  document.getElementById("btn-prev-room").addEventListener("click", () => stepRelativeRoom(-1));
  document.getElementById("btn-next-room").addEventListener("click", () => stepRelativeRoom(1));

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    if (state.viewMode === "interior") {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      fwd.normalize();
      camera.position.addScaledVector(fwd, 2.5);
      controls.target.addScaledVector(fwd, 2.5);
    } else {
      const dir = new THREE.Vector3().subVectors(controls.target, camera.position).multiplyScalar(0.22);
      camera.position.add(dir);
    }
  });

  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    if (state.viewMode === "interior") {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      fwd.normalize();
      camera.position.addScaledVector(fwd, -2.5);
      controls.target.addScaledVector(fwd, -2.5);
    } else {
      const dir = new THREE.Vector3().subVectors(camera.position, controls.target).multiplyScalar(0.26);
      camera.position.add(dir);
    }
  });

  document.getElementById("btn-reset-cam").addEventListener("click", () => setViewMode("dollhouse"));

  const lightbox = document.getElementById("lightbox");
  document.getElementById("inspector-hero").addEventListener("click", () => {
    const src = document.getElementById("inspector-img").getAttribute("src");
    const items = window.RENDER_GALLERY_ITEMS || [];
    const idx = items.findIndex((it) => it.image === src);
    if (idx >= 0) openLightboxAt(idx, items);
    else {
      document.getElementById("lightbox-img").src = src;
      document.getElementById("lightbox-caption").textContent = document.getElementById("inspector-img-tag").textContent;
      lightbox.classList.add("open");
    }
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target.id === "lightbox-close") lightbox.classList.remove("open");
  });
  document.getElementById("lightbox-prev")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(-1); });
  document.getElementById("lightbox-next")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(1); });

  const galleryModal = document.getElementById("gallery-modal");
  document.getElementById("btn-open-gallery")?.addEventListener("click", () => openGalleryModal());
  document.getElementById("btn-close-gallery")?.addEventListener("click", () => galleryModal.classList.remove("open"));
  galleryModal?.addEventListener("click", (e) => {
    if (e.target === galleryModal) galleryModal.classList.remove("open");
  });
  document.querySelectorAll("[data-gal-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      galleryCategory = btn.dataset.galCat;
      document.querySelectorAll("[data-gal-cat]").forEach((b) => b.classList.toggle("active", b === btn));
      renderGalleryGrid();
    });
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

let galleryCategory = "all";
let activeLightboxList = [];
let activeLightboxIdx = 0;

function getFilteredGalleryItems() {
  const all = window.RENDER_GALLERY_ITEMS || [];
  return galleryCategory === "all" ? all : all.filter((it) => it.category === galleryCategory);
}

function openLightboxAt(idx, list) {
  activeLightboxList = list && list.length ? list : (window.RENDER_GALLERY_ITEMS || []);
  if (!activeLightboxList.length) return;
  activeLightboxIdx = ((idx % activeLightboxList.length) + activeLightboxList.length) % activeLightboxList.length;
  const item = activeLightboxList[activeLightboxIdx];
  document.getElementById("lightbox-img").src = item.image;
  document.getElementById("lightbox-caption").textContent = `${item.badge} · ${item.title} — ${item.subtitle}`;
  document.getElementById("lightbox").classList.add("open");
}

function stepLightbox(delta) {
  if (!activeLightboxList.length) activeLightboxList = window.RENDER_GALLERY_ITEMS || [];
  if (!activeLightboxList.length) return;
  openLightboxAt(activeLightboxIdx + delta, activeLightboxList);
}

function renderGalleryGrid() {
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;
  const list = getFilteredGalleryItems();
  grid.innerHTML = list
    .map((item, idx) => {
      const actionHtml = item.roomId
        ? `<button type="button" class="gal-btn gal-btn-primary" data-jump-room="${item.roomId}">View in 3D →</button>`
        : item.elevUrl
        ? `<a class="gal-btn gal-btn-primary" href="${item.elevUrl}" target="_blank" rel="noopener">Compare CAD ↗</a>`
        : "";
      return `
        <article class="gal-card">
          <div class="gal-thumb-wrap" data-lb-idx="${idx}">
            <img src="${item.image}?v=5" alt="${item.title}" loading="lazy" />
            <span class="gal-badge">${item.badge}</span>
          </div>
          <div class="gal-body">
            <div class="gal-card-title">${item.title}</div>
            <div class="gal-card-sub">${item.subtitle}</div>
            <div class="gal-actions">
              <button type="button" class="gal-btn" data-lb-idx="${idx}">Full Screen ⤢</button>
              ${actionHtml}
            </div>
          </div>
        </article>`;
    })
    .join("");

  grid.querySelectorAll("[data-lb-idx]").forEach((el) => {
    el.addEventListener("click", () => openLightboxAt(parseInt(el.dataset.lbIdx, 10), list));
  });
  grid.querySelectorAll("[data-jump-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rid = btn.dataset.jumpRoom;
      document.getElementById("gallery-modal").classList.remove("open");
      if (rid === "pool-courtyard") {
        setViewMode("exterior");
      } else {
        stepInsideRoom(rid);
        const drawer = document.getElementById("inspector-drawer");
        drawer.classList.remove("collapsed");
        document.getElementById("btn-toggle-inspector").classList.add("active");
      }
    });
  });
}

function openGalleryModal(cat) {
  if (cat) {
    galleryCategory = cat;
    document.querySelectorAll("[data-gal-cat]").forEach((b) => b.classList.toggle("active", b.dataset.galCat === cat));
  }
  renderGalleryGrid();
  document.getElementById("gallery-modal")?.classList.add("open");
}

function setFurnitureVisible(vis) {
  state.showFurniture = vis;
  model.setFurnitureVisible(vis);
  renderer.shadowMap.needsUpdate = true;
  const cb = document.getElementById("toggle-furniture");
  if (cb) cb.checked = vis;
}

// ==========================================================================
// 11. Main 60fps Render & Wall-Occluded Callout Tag Projection Loop
// ==========================================================================
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();
const occRay = new THREE.Raycaster();
const occDir = new THREE.Vector3();

function isFloorTagActive(itemFloor) {
  if (state.viewMode === "interior") {
    const camY = camera.position.y;
    const activeWalkFloor = camY > 11.2 ? "second" : camera.position.z > 42 ? "adu" : "first";
    if (activeWalkFloor === "first") return itemFloor === "first";
    return itemFloor === activeWalkFloor;
  }
  if (state.cutaway === "second") return itemFloor === "second";
  if (state.cutaway === "first") return itemFloor === "first" || itemFloor === "adu";
  return true;
}

function projectTagList(list, enabled, maxWalkDist) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isWalk = state.viewMode === "interior";
  const isClosedExt = state.viewMode === "exterior" && state.cutaway === "full";

  for (const item of list) {
    if (!enabled || !isFloorTagActive(item.floor)) {
      item.el.style.display = "none";
      continue;
    }
    if (isClosedExt && item.room && item.room.id !== "pool-courtyard" && item.room.id !== "entry") {
      item.el.style.display = "none";
      continue;
    }

    projVec.copy(item.pos);
    if (item.floor === "second") projVec.y += model.secondFloorGroup.position.y;

    if (isWalk) {
      const d = camera.position.distanceTo(projVec);
      if (d > maxWalkDist || d < 0.8) {
        item.el.style.display = "none";
        continue;
      }
      // Line-of-sight wall occlusion test: hide tags behind solid walls!
      occDir.subVectors(projVec, camera.position).normalize();
      occRay.set(camera.position, occDir);
      occRay.far = Math.max(0.1, d - 0.9);
      const wallHits = occRay.intersectObjects(model.wallMeshes, false);
      if (wallHits.length > 0) {
        item.el.style.display = "none";
        continue;
      }
    }

    projVec.project(camera);
    const onScreen = projVec.z < 1.0 && projVec.x >= -0.98 && projVec.x <= 0.98 && projVec.y >= -0.94 && projVec.y <= 0.94;
    if (!onScreen) {
      item.el.style.display = "none";
    } else {
      item.el.style.display = "inline-flex";
      item.el.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
      item.el.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = performance.now();

  if (camAnim) {
    const p = Math.min(1, (now - camAnim.t0) / camAnim.duration);
    const ease = 1 - Math.pow(1 - p, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (p >= 1) camAnim = null;
  }

  stepKeyboardWalk(dt);
  controls.update();

  camBounceLight.position.copy(camera.position);
  camBounceLight.intensity = state.viewMode === "interior" ? 1.35 : 0.0;

  model.roofGroup.position.y += (roofTargetY - model.roofGroup.position.y) * 0.14;
  model.secondFloorGroup.position.y += (secondTargetY - model.secondFloorGroup.position.y) * 0.14;
  model.secondInteriorGroup.position.y = model.secondFloorGroup.position.y;

  if (model.mats.poolWater.bumpMap) {
    model.mats.poolWater.bumpMap.offset.x = (now * 0.00008) % 1;
    model.mats.poolWater.bumpMap.offset.y = (now * 0.00005) % 1;
  }

  renderer.render(scene, camera);

  projectTagList(roomTags, state.showRooms, 16.0);
  projectTagList(doorTags, state.showDoors, 16.0);
  projectTagList(winTags, state.showWindows, 22.0);
}

// Initialize Complete 3D Floorplan Experience (with URL Deep-Link Support)
init3DCalloutTags();
renderDirectoryList();
bindUI();
updateSunAndSky(state.sunHour);

const urlParams = new URLSearchParams(window.location.search);
const initRoom = urlParams.get("room") || "laundry";
const initWalk = urlParams.get("walk") === "1";
const initFloor = urlParams.get("floor");
const initWall = urlParams.get("wall");
if (urlParams.get("furniture") === "0") {
  setFurnitureVisible(false);
}
if (urlParams.get("gallery") === "1") {
  openGalleryModal(urlParams.get("cat") || "all");
}

if (initWalk) {
  stepInsideRoom(initRoom);
  camAnim = null;
  const rm = allRooms.find((r) => r.id === initRoom) || allRooms[0];
  camera.position.set(...rm.eyePos);
  controls.target.set(...makeWalkTargetFromLook(rm.eyePos, rm.eyeLook));
} else if (initFloor === "first") {
  setWallPercent(initWall ? parseInt(initWall, 10) : 50);
  applyCutawayMode("first");
  state.dirFloor = "first";
  document.querySelectorAll("[data-dir-floor]").forEach((t) => t.classList.toggle("active", t.dataset.dirFloor === "first"));
  renderDirectoryList();
  configureControlsForMode("dollhouse");
  syncRoomSelectionUI(initRoom !== "laundry" ? initRoom : "living");
  camera.position.set(36, 56, -12);
  controls.target.set(1.0, 1.5, -15.0);
} else {
  setWallPercent(initWall ? parseInt(initWall, 10) : 50);
  applyCutawayMode(initFloor || "second");
  configureControlsForMode("dollhouse");
  syncRoomSelectionUI(initRoom);
  if (urlParams.has("room")) {
    focusRoomInFloorplan(initRoom);
    camAnim = null;
  } else {
    flyCamera([24, 58, -19], [0.0, 12.0, -19.5], 700);
  }
}

window.__APP_3D__ = {
  state,
  setViewMode,
  applyCutawayMode,
  setWallPercent,
  setFurnitureVisible,
  focusRoomInFloorplan,
  stepInsideRoom,
  camera,
  controls,
};

animate();
