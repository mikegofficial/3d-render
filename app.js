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
    if (k === "escape") {
      if (draftPin) cancelDraftPin();
      else if (pinMode) setPinMode(false);
      else closeLightbox();
    } else if (k === "arrowleft") stepLightbox(-1);
    else if (k === "arrowright") stepLightbox(1);
    else if (k === "h") setPinsVisible(!showPins);
    return;
  }
  if (gm && gm.classList.contains("open")) {
    if (k === "escape") closeGalleryModal();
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
    if (idx >= 0) openLightboxAt(idx, items, { fromGallery: false });
  });

  document.getElementById("lightbox-close")?.addEventListener("click", () => closeLightbox());
  document.getElementById("lb-back-btn")?.addEventListener("click", () => backFromLightbox());
  document.getElementById("lightbox-prev")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(-1); });
  document.getElementById("lightbox-next")?.addEventListener("click", (e) => { e.stopPropagation(); stepLightbox(1); });

  document.getElementById("lb-jump-3d")?.addEventListener("click", () => {
    const item = getActiveLightboxItem();
    if (!item || !item.roomId) return;
    jumpToRoomFromRender(item.roomId);
  });

  document.getElementById("lb-pins-toggle-btn")?.addEventListener("click", () => setPinsVisible(!showPins));
  document.getElementById("lb-mob-pins-btn")?.addEventListener("click", () => setPinsVisible(!showPins));

  document.getElementById("lb-pin-mode-btn")?.addEventListener("click", () => setPinMode(!pinMode));
  document.getElementById("lb-mob-pin-mode-btn")?.addEventListener("click", () => {
    setCommentsDrawerOpen(false);
    setPinMode(!pinMode);
  });
  document.getElementById("lb-pin-banner-done")?.addEventListener("click", () => setPinMode(false));
  document.getElementById("lb-general-drop-pin")?.addEventListener("click", () => {
    if (window.innerWidth <= 900) setCommentsDrawerOpen(false);
    setPinMode(true);
  });

  document.getElementById("lb-comments-toggle")?.addEventListener("click", () => {
    const drawer = document.getElementById("lb-comments-drawer");
    if (!drawer) return;
    setCommentsDrawerOpen(drawer.classList.contains("collapsed"));
  });
  document.getElementById("lb-mob-comments-btn")?.addEventListener("click", () => {
    const drawer = document.getElementById("lb-comments-drawer");
    if (!drawer) return;
    setCommentsDrawerOpen(drawer.classList.contains("collapsed"));
  });
  document.getElementById("lb-drawer-backdrop")?.addEventListener("click", () => setCommentsDrawerOpen(false));
  document.getElementById("lb-drawer-close-btn")?.addEventListener("click", () => setCommentsDrawerOpen(false));

  document.getElementById("lb-mob-compare-btn")?.addEventListener("click", () => {
    setCommentsDrawerOpen(false);
    setCompareMode(!compareMode);
  });

  // Optional feedback intent chips (Layout / Finish / Keep Look)
  document.querySelectorAll(".lb-intent-chips").forEach((groupEl) => {
    const group = groupEl.dataset.intentGroup;
    groupEl.querySelectorAll(".lb-intent-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const val = chip.dataset.intent || "";
        const isAlreadyActive = chip.classList.contains("active");
        groupEl.querySelectorAll(".lb-intent-chip").forEach((c) => c.classList.remove("active"));
        const nextVal = isAlreadyActive ? "" : val;
        if (!isAlreadyActive) chip.classList.add("active");
        if (group === "pin") pinIntent = nextVal;
        else generalIntent = nextVal;
      });
    });
  });

  // Compare Any Two Versions dropdowns
  document.getElementById("lb-compare-left-select")?.addEventListener("change", (e) => {
    compareLeftVer = parseInt(e.target.value, 10);
    updateCompareView();
  });
  document.getElementById("lb-compare-right-select")?.addEventListener("change", (e) => {
    compareRightVer = parseInt(e.target.value, 10);
    activeVersionNum = compareRightVer;
    updateCompareView();
  });

  // Horizontal swipe between renders on touch devices (when not comparing or dropping a pin)
  const lbCanvas = document.getElementById("lb-canvas-area");
  let touchStartX = null;
  let touchStartY = null;
  lbCanvas?.addEventListener("touchstart", (e) => {
    if (compareMode || pinMode || e.touches.length !== 1) {
      touchStartX = null;
      return;
    }
    if (e.target.closest(".lb-version-bar, .lb-pin-composer, .lb-pin-marker, button, select")) {
      touchStartX = null;
      return;
    }
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  lbCanvas?.addEventListener("touchend", (e) => {
    if (touchStartX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 48) {
      stepLightbox(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Drop pin on render image click when Pin Mode is active
  const lbStage = document.getElementById("lb-image-stage");
  const lbImg = document.getElementById("lightbox-img");
  lbStage?.addEventListener("click", (e) => {
    if (!pinMode) return;
    if (e.target.closest(".lb-pin-marker") || e.target.closest(".lb-pin-composer")) return;
    const rect = lbImg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.max(1, Math.min(99, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(1, Math.min(99, ((e.clientY - rect.top) / rect.height) * 100));
    openDraftPin(xPct, yPct);
  });

  document.getElementById("lb-composer-cancel")?.addEventListener("click", () => cancelDraftPin());
  document.getElementById("lb-composer-submit")?.addEventListener("click", () => submitDraftPin());
  document.getElementById("lb-composer-text")?.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submitDraftPin();
  });

  document.getElementById("lb-general-submit")?.addEventListener("click", () => submitGeneralNote());
  document.getElementById("lb-general-input")?.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submitGeneralNote();
  });

  // Author selector chips & custom input
  document.querySelectorAll("[data-author-pick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.HouseComments?.setAuthor(btn.dataset.authorPick);
      const custom = document.getElementById("lb-author-custom");
      if (custom) custom.value = "";
      syncAuthorUI();
    });
  });
  document.getElementById("lb-author-custom")?.addEventListener("change", (e) => {
    const val = e.target.value.trim();
    if (val) {
      window.HouseComments?.setAuthor(val);
      syncAuthorUI();
    }
  });

  // Passcode unlock gate
  const submitPasscode = async () => {
    const inp = document.getElementById("lb-passcode-input");
    const val = inp ? inp.value.trim() : "";
    if (!val || !window.HouseComments) return;
    window.HouseComments.setPasscode(val);
    await window.HouseComments.load();
  };
  document.getElementById("lb-passcode-submit")?.addEventListener("click", submitPasscode);
  document.getElementById("lb-passcode-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitPasscode();
  });

  const galleryModal = document.getElementById("gallery-modal");
  document.getElementById("btn-open-gallery")?.addEventListener("click", () => openGalleryModal());
  document.getElementById("btn-close-gallery")?.addEventListener("click", () => closeGalleryModal());
  document.getElementById("btn-gallery-back-3d")?.addEventListener("click", () => closeGalleryModal());
  galleryModal?.addEventListener("click", (e) => {
    if (e.target === galleryModal) closeGalleryModal();
  });
  document.querySelectorAll("[data-gal-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      galleryCategory = btn.dataset.galCat;
      document.querySelectorAll("[data-gal-cat]").forEach((b) => b.classList.toggle("active", b === btn));
      renderGalleryGrid();
      replaceNavState({ view: "gallery", cat: galleryCategory, galleryScroll: 0 });
    });
  });

  document.getElementById("lb-compare-btn")?.addEventListener("click", () => setCompareMode(!compareMode));
  const compareOverlay = document.getElementById("lb-compare-overlay");
  let draggingCompare = false;
  const moveCompare = (clientX) => {
    if (!compareOverlay) return;
    const rect = compareOverlay.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    updateCompareSplit(pct);
  };
  compareOverlay?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    draggingCompare = true;
    try { compareOverlay.setPointerCapture(e.pointerId); } catch (_) {}
    moveCompare(e.clientX);
  });
  compareOverlay?.addEventListener("pointermove", (e) => {
    if (!draggingCompare) return;
    moveCompare(e.clientX);
  });
  const stopCompareDrag = (e) => {
    if (!draggingCompare) return;
    draggingCompare = false;
    try { compareOverlay.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  compareOverlay?.addEventListener("pointerup", stopCompareDrag);
  compareOverlay?.addEventListener("pointercancel", stopCompareDrag);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// ==========================================================================
// 10b. URL / Browser History Navigation & 2D Render Gallery + Pinned Comments
// ==========================================================================
let galleryCategory = "all";
let activeLightboxList = [];
let activeLightboxIdx = 0;
let activeVersionNum = null;
let compareMode = false;
let compareLeftVer = null;
let compareRightVer = null;
let compareSplitPct = 50;
let activeCommentId = null;
let showPins = true;
let pinMode = false;
let draftPin = null; // { x, y }
let pinIntent = "";
let generalIntent = "";
let navDepth = 0;
let currentNav = {
  view: "3d", // "3d" | "gallery" | "render"
  cat: "all",
  renderId: null,
  version: null,
  fromGallery: false,
  galleryScroll: 0,
  roomId: "laundry",
  mode: "dollhouse",
  floor: "second",
};

function getRenderVersions(item) {
  if (!item) return [];
  if (Array.isArray(item.versions) && item.versions.length > 0) return item.versions;
  return [{ version: 1, label: "v1 · Original", image: item.image, notes: item.subtitle || "" }];
}

function buildUrlFromNav(nav) {
  const params = new URLSearchParams();
  if (nav.view === "gallery") {
    params.set("view", "gallery");
    if (nav.cat && nav.cat !== "all") params.set("cat", nav.cat);
  } else if (nav.view === "render" && nav.renderId) {
    params.set("view", "render");
    params.set("render", nav.renderId);
    if (nav.cat && nav.cat !== "all") params.set("cat", nav.cat);
    if (nav.version) params.set("v", String(nav.version));
  } else {
    if (nav.roomId && nav.roomId !== "laundry") params.set("room", nav.roomId);
    if (nav.mode === "interior") params.set("walk", "1");
    else if (nav.mode === "exterior") params.set("mode", "exterior");
    if (nav.floor && nav.floor !== "second") params.set("floor", nav.floor);
  }
  const qs = params.toString();
  return window.location.pathname + (qs ? `?${qs}` : "");
}

function pushNavState(patch) {
  currentNav = Object.assign({}, currentNav, patch);
  navDepth++;
  try {
    window.history.pushState(Object.assign({}, currentNav), "", buildUrlFromNav(currentNav));
  } catch (_) {}
}

function replaceNavState(patch) {
  currentNav = Object.assign({}, currentNav, patch);
  try {
    window.history.replaceState(Object.assign({}, currentNav), "", buildUrlFromNav(currentNav));
  } catch (_) {}
}

function getActiveLightboxItem() {
  return activeLightboxList[activeLightboxIdx] || null;
}

function getFilteredGalleryItems() {
  const all = window.RENDER_GALLERY_ITEMS || [];
  if (galleryCategory === "all") return all;
  if (galleryCategory === "commented") {
    const counts = window.HouseComments ? window.HouseComments.getCountsByTarget() : {};
    return all.filter((it) => counts[it.id] && counts[it.id].total > 0);
  }
  return all.filter((it) => it.category === galleryCategory);
}

function updateCommentedFilterLabel() {
  const btn = document.getElementById("gal-filter-commented");
  if (!btn || !window.HouseComments) return;
  const counts = window.HouseComments.getCountsByTarget();
  const all = window.RENDER_GALLERY_ITEMS || [];
  const n = all.filter((it) => counts[it.id] && counts[it.id].total > 0).length;
  btn.textContent = `💬 Commented (${n})`;
}

function renderGalleryGrid() {
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;
  updateCommentedFilterLabel();
  const list = getFilteredGalleryItems();
  const counts = window.HouseComments ? window.HouseComments.getCountsByTarget() : {};

  if (!list.length) {
    grid.innerHTML = `<div class="gal-empty-state">No renders have comments yet. Click any render and hit <strong>📍 Drop Pin</strong> to leave feedback!</div>`;
    return;
  }

  grid.innerHTML = list
    .map((item, idx) => {
      const c = counts[item.id];
      const versions = getRenderVersions(item);
      const latestVer = versions[versions.length - 1];
      const verBadge = versions.length > 1 ? `<span class="gal-ver-pill">v${latestVer.version}</span>` : "";
      const badgeHtml = c && c.total > 0
        ? `<span class="gal-comment-badge" title="${c.open} open / ${c.total} total comments">💬 ${c.open || c.total}</span>`
        : "";
      const actionHtml = item.roomId
        ? `<button type="button" class="gal-btn gal-btn-primary" data-jump-room="${item.roomId}">View in 3D →</button>`
        : item.elevUrl
        ? `<a class="gal-btn gal-btn-primary" href="${item.elevUrl}" target="_blank" rel="noopener">Compare CAD ↗</a>`
        : "";
      return `
        <article class="gal-card">
          <div class="gal-thumb-wrap" data-lb-idx="${idx}">
            <img src="${item.image}?v=7" alt="${item.title}" loading="lazy" />
            <span class="gal-badge">${item.badge}${verBadge}</span>
            ${badgeHtml}
          </div>
          <div class="gal-body">
            <div class="gal-card-title">${item.title}</div>
            <div class="gal-card-sub">${item.subtitle}</div>
            <div class="gal-actions">
              <button type="button" class="gal-btn" data-lb-idx="${idx}">Inspect &amp; Comment ⤢</button>
              ${actionHtml}
            </div>
          </div>
        </article>`;
    })
    .join("");

  grid.querySelectorAll("[data-lb-idx]").forEach((el) => {
    el.addEventListener("click", () => {
      const scroll = grid.scrollTop || 0;
      replaceNavState({ galleryScroll: scroll });
      openLightboxAt(parseInt(el.dataset.lbIdx, 10), list, { fromGallery: true });
    });
  });
  grid.querySelectorAll("[data-jump-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const scroll = grid.scrollTop || 0;
      replaceNavState({ galleryScroll: scroll });
      jumpToRoomFromRender(btn.dataset.jumpRoom);
    });
  });
}

function jumpToRoomFromRender(rid) {
  document.getElementById("lightbox")?.classList.remove("open");
  document.getElementById("gallery-modal")?.classList.remove("open");
  setCompareMode(false);
  setPinMode(false);
  cancelDraftPin();
  if (rid === "pool-courtyard") {
    setViewMode("exterior");
    pushNavState({ view: "3d", renderId: null, version: null, roomId: rid, mode: "exterior", floor: "adu" });
  } else {
    stepInsideRoom(rid);
    const drawer = document.getElementById("inspector-drawer");
    drawer?.classList.remove("collapsed");
    document.getElementById("btn-toggle-inspector")?.classList.add("active");
    pushNavState({ view: "3d", renderId: null, version: null, roomId: rid, mode: "interior", floor: state.dirFloor });
  }
}

function openGalleryModal(cat, opts = {}) {
  if (cat) {
    galleryCategory = cat;
    document.querySelectorAll("[data-gal-cat]").forEach((b) => b.classList.toggle("active", b.dataset.galCat === cat));
  }
  document.getElementById("lightbox")?.classList.remove("open");
  setCompareMode(false);
  setPinMode(false);
  cancelDraftPin();
  renderGalleryGrid();
  document.getElementById("gallery-modal")?.classList.add("open");
  const grid = document.getElementById("gallery-grid");
  if (grid && typeof opts.restoreScroll === "number") {
    grid.scrollTop = opts.restoreScroll;
    requestAnimationFrame(() => { grid.scrollTop = opts.restoreScroll; });
  }
  if (!opts.skipHistory) {
    pushNavState({ view: "gallery", cat: galleryCategory, renderId: null, version: null, galleryScroll: 0 });
  }
}

function closeGalleryModal() {
  if (navDepth > 0 && currentNav.view === "gallery") {
    window.history.back();
    return;
  }
  document.getElementById("gallery-modal")?.classList.remove("open");
  replaceNavState({ view: "3d", renderId: null, version: null });
}

function setCommentsDrawerOpen(open) {
  const drawer = document.getElementById("lb-comments-drawer");
  const backdrop = document.getElementById("lb-drawer-backdrop");
  if (!drawer) return;
  const isOpen = Boolean(open);
  drawer.classList.toggle("collapsed", !isOpen);
  document.getElementById("lb-comments-toggle")?.classList.toggle("active", isOpen);
  document.getElementById("lb-mob-comments-btn")?.classList.toggle("active", isOpen);
  backdrop?.classList.toggle("visible", isOpen && window.innerWidth <= 900);
}

function syncPinsVisibilityUI() {
  const layer = document.getElementById("lb-pins-layer");
  const effectiveVisible = showPins && !compareMode;
  layer?.classList.toggle("pins-hidden", !effectiveVisible);

  const deskBtn = document.getElementById("lb-pins-toggle-btn");
  const deskLbl = document.getElementById("lb-pins-state-lbl");
  if (deskBtn) {
    deskBtn.classList.toggle("active", showPins);
    deskBtn.setAttribute("aria-pressed", showPins ? "true" : "false");
  }
  if (deskLbl) deskLbl.textContent = showPins ? "On" : "Off";

  const mobBtn = document.getElementById("lb-mob-pins-btn");
  const mobLbl = document.getElementById("lb-mob-pins-lbl");
  if (mobBtn) {
    mobBtn.classList.toggle("active", showPins);
    mobBtn.setAttribute("aria-pressed", showPins ? "true" : "false");
  }
  if (mobLbl) mobLbl.textContent = showPins ? "Pins On" : "Pins Off";
}

function setPinsVisible(on) {
  showPins = Boolean(on);
  syncPinsVisibilityUI();
}

function resetIntentChips(group) {
  if (group === "pin") pinIntent = "";
  else generalIntent = "";
  document.querySelectorAll(`.lb-intent-chips[data-intent-group="${group}"] .lb-intent-chip`).forEach((c) => {
    c.classList.remove("active");
  });
}

function formatCommentWithMeta(rawBody, intent) {
  const clean = String(rawBody || "").trim();
  if (!clean) return "";
  // Don't double-tag if author already typed a [vN] prefix
  if (/^\[v\d+/i.test(clean)) return clean;
  const item = getActiveLightboxItem();
  const versions = getRenderVersions(item);
  const parts = [];
  if (versions.length > 1 && activeVersionNum) parts.push(`v${activeVersionNum}`);
  if (intent) parts.push(intent);
  return parts.length ? `[${parts.join(" · ")}] ${clean}` : clean;
}

function parseCommentMeta(rawBody) {
  const str = String(rawBody || "");
  const m = str.match(/^\[(v\d+)(?:\s*[·•|-]\s*([^\]]+))?\]\s*/i);
  if (m) {
    return {
      versionTag: m[1].toLowerCase(),
      intentTag: m[2] ? m[2].trim() : "",
      text: str.slice(m[0].length),
    };
  }
  const mIntent = str.match(/^\[(Layout|Finish|Keep Look)\]\s*/i);
  if (mIntent) {
    return {
      versionTag: "",
      intentTag: mIntent[1],
      text: str.slice(mIntent[0].length),
    };
  }
  return { versionTag: "", intentTag: "", text: str };
}

function updateCompareSplit(pct) {
  compareSplitPct = pct;
  const overlay = document.getElementById("lb-compare-overlay");
  if (overlay) overlay.style.setProperty("--split", `${pct.toFixed(2)}%`);
}

function updateCompareView() {
  const item = getActiveLightboxItem();
  const versions = getRenderVersions(item);
  if (versions.length < 2) return;

  const leftVer = versions.find((v) => v.version === compareLeftVer) || versions[0];
  const rightVer = versions.find((v) => v.version === compareRightVer) || versions[versions.length - 1];
  compareLeftVer = leftVer.version;
  compareRightVer = rightVer.version;

  document.getElementById("lightbox-img").src = rightVer.image;
  document.getElementById("lb-compare-before-img").src = leftVer.image;
  document.getElementById("lb-compare-left-tag").textContent = leftVer.label || `v${leftVer.version}`;
  document.getElementById("lb-compare-right-tag").textContent = rightVer.label || `v${rightVer.version}`;

  const leftSel = document.getElementById("lb-compare-left-select");
  const rightSel = document.getElementById("lb-compare-right-select");
  if (leftSel) leftSel.value = String(leftVer.version);
  if (rightSel) rightSel.value = String(rightVer.version);

  document.getElementById("lightbox-caption").textContent = `Comparing ${leftVer.label} vs ${rightVer.label}`;
}

function setCompareMode(on) {
  const item = getActiveLightboxItem();
  const versions = getRenderVersions(item);
  const canCompare = versions.length > 1;
  compareMode = Boolean(on && canCompare);

  const btn = document.getElementById("lb-compare-btn");
  const mobBtn = document.getElementById("lb-mob-compare-btn");
  const overlay = document.getElementById("lb-compare-overlay");
  const pickers = document.getElementById("lb-compare-pickers");
  const pillsEl = document.getElementById("lb-version-pills");

  btn?.classList.toggle("active", compareMode);
  mobBtn?.classList.toggle("compare-active", compareMode);
  if (pickers) pickers.style.display = compareMode ? "inline-flex" : "none";
  if (pillsEl) pillsEl.style.display = compareMode ? "none" : "inline-flex";

  if (compareMode) {
    if (pinMode) setPinMode(false);
    // Default Right to active version (if > 1) or latest; Left to previous version (or v1)
    const rightVer = versions.find((v) => v.version === activeVersionNum && v.version > 1) || versions[versions.length - 1];
    const rightIdx = versions.findIndex((v) => v.version === rightVer.version);
    const leftVer = versions[Math.max(0, rightIdx - 1)] || versions[0];
    compareLeftVer = leftVer.version;
    compareRightVer = rightVer.version;
    activeVersionNum = rightVer.version;

    // Populate Left/Right version selectors
    const optsHtml = versions
      .map((v) => `<option value="${v.version}">v${v.version}${v.version === 1 ? " (Orig)" : ""}</option>`)
      .join("");
    const leftSel = document.getElementById("lb-compare-left-select");
    const rightSel = document.getElementById("lb-compare-right-select");
    if (leftSel) leftSel.innerHTML = optsHtml;
    if (rightSel) rightSel.innerHTML = optsHtml;

    updateCompareView();
    updateCompareSplit(50);
    if (overlay) overlay.style.display = "block";
    renderVersionBar();
  } else {
    if (overlay) overlay.style.display = "none";
    const picked = versions.find((v) => v.version === activeVersionNum) || versions[versions.length - 1];
    if (picked) {
      document.getElementById("lightbox-img").src = picked.image;
      const caption = versions.length > 1
        ? `${picked.label}${picked.notes ? " — " + picked.notes : ""}`
        : (item?.subtitle || "");
      document.getElementById("lightbox-caption").textContent = caption;
    }
    renderVersionBar();
  }

  // Auto-hide pins during compare, restore user's showPins preference when exiting
  syncPinsVisibilityUI();
}

function renderVersionBar() {
  const item = getActiveLightboxItem();
  const bar = document.getElementById("lb-version-bar");
  const pillsEl = document.getElementById("lb-version-pills");
  const mobCompareBtn = document.getElementById("lb-mob-compare-btn");
  if (!bar || !pillsEl) return;

  const versions = getRenderVersions(item);
  if (mobCompareBtn) mobCompareBtn.disabled = versions.length <= 1;

  if (versions.length <= 1) {
    bar.style.display = "none";
    return;
  }

  bar.style.display = "inline-flex";
  const isCompact = window.innerWidth <= 640 && versions.length >= 4;
  pillsEl.innerHTML = versions
    .map((v) => {
      const active = v.version === activeVersionNum && !compareMode;
      const rawLabel = isCompact ? `v${v.version}` : v.label;
      const safeLabel = window.HouseComments ? window.HouseComments.escapeHtml(rawLabel) : rawLabel;
      const safeTitle = window.HouseComments ? window.HouseComments.escapeHtml(v.notes || v.label) : "";
      return `<button type="button" class="lb-ver-pill${active ? " active" : ""}" data-ver-num="${v.version}" title="${safeTitle}">${safeLabel}</button>`;
    })
    .join("");

  pillsEl.querySelectorAll("[data-ver-num]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveRenderVersion(parseInt(btn.dataset.verNum, 10));
    });
  });

  document.getElementById("lb-compare-btn")?.classList.toggle("active", compareMode);
  document.getElementById("lb-mob-compare-btn")?.classList.toggle("compare-active", compareMode);
}

function setActiveRenderVersion(verNum, opts = {}) {
  const item = getActiveLightboxItem();
  const versions = getRenderVersions(item);
  if (!versions.length) return;
  const picked = versions.find((v) => v.version === verNum) || versions[versions.length - 1];
  activeVersionNum = picked.version;
  if (compareMode) setCompareMode(false);

  document.getElementById("lightbox-img").src = picked.image;
  const caption = versions.length > 1
    ? `${picked.label}${picked.notes ? " — " + picked.notes : ""}`
    : (item.subtitle || "");
  document.getElementById("lightbox-caption").textContent = caption;
  renderVersionBar();

  if (!opts.skipHistory && currentNav.view === "render") {
    replaceNavState({ version: versions.length > 1 ? activeVersionNum : null });
  }
}

function openLightboxAt(idx, list, opts = {}) {
  activeLightboxList = list && list.length ? list : (window.RENDER_GALLERY_ITEMS || []);
  if (!activeLightboxList.length) return;
  activeLightboxIdx = ((idx % activeLightboxList.length) + activeLightboxList.length) % activeLightboxList.length;
  const item = activeLightboxList[activeLightboxIdx];
  activeCommentId = null;
  cancelDraftPin();
  setCompareMode(false);

  const versions = getRenderVersions(item);
  const requestedVer = opts.version ? parseInt(opts.version, 10) : null;
  const chosenVer = (requestedVer && versions.find((v) => v.version === requestedVer)) || versions[versions.length - 1];
  activeVersionNum = chosenVer.version;

  document.getElementById("lightbox-img").src = chosenVer.image;
  document.getElementById("lb-title").textContent = `${item.badge} · ${item.title}`;
  document.getElementById("lb-counter").textContent = `${activeLightboxIdx + 1} / ${activeLightboxList.length}`;
  document.getElementById("lightbox-caption").textContent =
    versions.length > 1 ? `${chosenVer.label}${chosenVer.notes ? " — " + chosenVer.notes : ""}` : (item.subtitle || "");

  const jumpBtn = document.getElementById("lb-jump-3d");
  if (jumpBtn) jumpBtn.style.display = item.roomId ? "inline-flex" : "none";

  const backBtn = document.getElementById("lb-back-btn");
  if (backBtn) {
    const isMob = window.innerWidth <= 900;
    backBtn.textContent = opts.fromGallery === false
      ? (isMob ? "← 3D" : "← Back to 3D Plan")
      : (isMob ? "← All" : "← Back to 2D Renders");
  }

  document.getElementById("lightbox")?.classList.add("open");

  // On mobile phones, start comments collapsed so the photo fills the screen cleanly
  if (window.innerWidth <= 900) {
    setCommentsDrawerOpen(false);
  } else {
    setCommentsDrawerOpen(true);
  }

  syncPinsVisibilityUI();
  renderVersionBar();
  renderLightboxComments();

  if (!opts.skipHistory) {
    const nextPatch = {
      view: "render",
      renderId: item.id,
      version: versions.length > 1 ? activeVersionNum : null,
      cat: galleryCategory,
      fromGallery: opts.fromGallery !== undefined ? opts.fromGallery : currentNav.fromGallery,
    };
    if (opts.replaceHistory || currentNav.view === "render") {
      replaceNavState(nextPatch);
    } else {
      pushNavState(nextPatch);
    }
  }
}

function stepLightbox(delta) {
  if (!activeLightboxList.length) activeLightboxList = window.RENDER_GALLERY_ITEMS || [];
  if (!activeLightboxList.length) return;
  openLightboxAt(activeLightboxIdx + delta, activeLightboxList, {
    replaceHistory: true,
    fromGallery: currentNav.fromGallery,
  });
}

function backFromLightbox() {
  setCompareMode(false);
  setPinMode(false);
  cancelDraftPin();
  setCommentsDrawerOpen(false);
  if (navDepth > 0 && currentNav.view === "render") {
    window.history.back();
    return;
  }
  // Deep-linked directly to a render with no prior history entry: go to Gallery
  document.getElementById("lightbox")?.classList.remove("open");
  openGalleryModal(galleryCategory, { skipHistory: true });
  replaceNavState({ view: "gallery", cat: galleryCategory, renderId: null, version: null });
}

function closeLightbox() {
  backFromLightbox();
}

function setPinMode(on) {
  const HC = window.HouseComments;
  if (on && HC && HC.store.requirePasscode && !HC.store.unlocked) {
    setCommentsDrawerOpen(true);
    document.getElementById("lb-passcode-input")?.focus();
    return;
  }
  if (on && compareMode) setCompareMode(false);
  if (on && !showPins) setPinsVisible(true);
  pinMode = Boolean(on);
  document.getElementById("lb-pin-mode-btn")?.classList.toggle("active", pinMode);
  document.getElementById("lb-mob-pin-mode-btn")?.classList.toggle("active", pinMode);
  document.getElementById("lb-pin-banner")?.classList.toggle("visible", pinMode);
  document.getElementById("lb-image-stage")?.classList.toggle("pin-mode", pinMode);
  if (!pinMode) cancelDraftPin();
}

function openDraftPin(xPct, yPct) {
  draftPin = { x: xPct, y: yPct };
  renderLightboxPins();
  const comp = document.getElementById("lb-pin-composer");
  const txt = document.getElementById("lb-composer-text");
  const auth = document.getElementById("lb-composer-author");
  const lbl = document.getElementById("lb-composer-label");
  if (!comp) return;
  const item = getActiveLightboxItem();
  const versions = getRenderVersions(item);
  if (lbl) lbl.textContent = versions.length > 1 && activeVersionNum ? `New Pin on v${activeVersionNum}` : "New Pin Comment";
  if (auth && window.HouseComments) auth.textContent = `as ${window.HouseComments.getAuthor()}`;
  comp.style.display = "block";
  // Place composer safely inside stage bounds on desktop (mobile CSS docks it at bottom)
  const leftPct = xPct > 62 ? Math.max(4, xPct - 34) : Math.min(66, xPct + 2);
  const topPct = yPct > 68 ? Math.max(4, yPct - 34) : Math.min(68, yPct + 2);
  comp.style.left = `${leftPct}%`;
  comp.style.top = `${topPct}%`;
  if (txt) {
    txt.value = "";
    txt.focus();
  }
}

function cancelDraftPin() {
  draftPin = null;
  resetIntentChips("pin");
  const comp = document.getElementById("lb-pin-composer");
  if (comp) comp.style.display = "none";
  renderLightboxPins();
}

async function submitDraftPin() {
  const item = getActiveLightboxItem();
  const txt = document.getElementById("lb-composer-text");
  if (!item || !draftPin || !txt || !window.HouseComments) return;
  const rawBody = txt.value.trim();
  if (!rawBody) return;
  const body = formatCommentWithMeta(rawBody, pinIntent);
  const res = await window.HouseComments.create({
    target: item.id,
    targetLabel: `${item.badge} · ${item.title}`,
    x: draftPin.x,
    y: draftPin.y,
    body,
  });
  if (res.ok) {
    activeCommentId = res.comment?.id || null;
    setPinMode(false);
    cancelDraftPin();
    if (window.innerWidth > 900) {
      setCommentsDrawerOpen(true);
    }
  }
}

async function submitGeneralNote() {
  const item = getActiveLightboxItem();
  const inp = document.getElementById("lb-general-input");
  if (!item || !inp || !window.HouseComments) return;
  const rawBody = inp.value.trim();
  if (!rawBody) return;
  const body = formatCommentWithMeta(rawBody, generalIntent);
  const res = await window.HouseComments.create({
    target: item.id,
    targetLabel: `${item.badge} · ${item.title}`,
    x: null,
    y: null,
    body,
  });
  if (res.ok) {
    inp.value = "";
    resetIntentChips("general");
    activeCommentId = res.comment?.id || null;
  }
}

function syncAuthorUI() {
  if (!window.HouseComments) return;
  const cur = window.HouseComments.getAuthor();
  document.querySelectorAll("[data-author-pick]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.authorPick === cur);
  });
  const auth = document.getElementById("lb-composer-author");
  if (auth) auth.textContent = `as ${cur}`;
}

function renderLightboxPins() {
  const layer = document.getElementById("lb-pins-layer");
  if (!layer) return;
  const item = getActiveLightboxItem();
  const HC = window.HouseComments;
  const threads = item && HC && HC.store.unlocked ? HC.getThreads(item.id) : [];

  const parts = [];
  for (const t of threads) {
    if (t.x === null || t.y === null || t.x === undefined || t.y === undefined) continue;
    const cls = `lb-pin-marker${t.resolved ? " resolved" : ""}${t.id === activeCommentId ? " active" : ""}`;
    parts.push(
      `<button type="button" class="${cls}" data-pin-id="${HC.escapeHtml(t.id)}" style="left:${t.x}%;top:${t.y}%" title="${HC.escapeHtml(t.author)}: ${HC.escapeHtml(t.body)}">${t.pinNumber}</button>`
    );
  }
  if (draftPin) {
    parts.push(`<div class="lb-pin-marker draft" style="left:${draftPin.x}%;top:${draftPin.y}%">+</div>`);
  }
  layer.innerHTML = parts.join("");
  syncPinsVisibilityUI();

  layer.querySelectorAll("[data-pin-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      activeCommentId = btn.dataset.pinId;
      setCommentsDrawerOpen(true);
      renderLightboxComments();
      const card = document.querySelector(`.lb-thread-card[data-thread-id="${CSS.escape(activeCommentId)}"]`);
      card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
}

function renderLightboxComments() {
  const HC = window.HouseComments;
  const item = getActiveLightboxItem();
  if (!HC) return;

  syncAuthorUI();

  const badge = document.getElementById("lb-sync-badge");
  const needsUnlock = HC.store.requirePasscode && !HC.store.unlocked;
  if (badge) {
    if (needsUnlock) {
      badge.textContent = "🔒 Locked";
      badge.classList.remove("live");
    } else if (HC.isConfigured()) {
      badge.textContent = HC.store.loading ? "Syncing..." : "Live Sheet Sync";
      badge.classList.add("live");
    } else {
      badge.textContent = "Local Preview";
      badge.classList.remove("live");
    }
  }

  const gate = document.getElementById("lb-passcode-gate");
  const listEl = document.getElementById("lb-comments-list");
  const generalForm = document.getElementById("lb-general-form");
  const countPill = document.getElementById("lb-comments-count");
  const mobCountPill = document.getElementById("lb-mob-comments-count");
  const errEl = document.getElementById("lb-passcode-error");

  if (gate) gate.style.display = needsUnlock ? "block" : "none";
  if (generalForm) generalForm.style.display = needsUnlock ? "none" : "block";
  if (errEl) errEl.textContent = HC.store.authError || HC.store.syncError || "";

  renderLightboxPins();

  if (needsUnlock || !item) {
    if (listEl) listEl.innerHTML = "";
    if (countPill) countPill.textContent = "0";
    if (mobCountPill) mobCountPill.textContent = "0";
    return;
  }

  const threads = HC.getThreads(item.id);
  const openCount = threads.filter((t) => !t.resolved).length;
  if (countPill) countPill.textContent = String(openCount);
  if (mobCountPill) mobCountPill.textContent = String(openCount);

  if (!threads.length) {
    listEl.innerHTML = `
      <div class="lb-empty-comments">
        No feedback on this render yet.<br/>
        Tap <strong>📍 Drop Pin</strong> to point at a specific fixture, finish, or lighting detail — or write a general note below.
      </div>`;
    return;
  }

  listEl.innerHTML = threads
    .map((t) => {
      const hasPin = t.x !== null && t.y !== null && t.x !== undefined && t.y !== undefined;
      const meta = parseCommentMeta(t.body);
      const tagsHtml = (meta.versionTag || meta.intentTag)
        ? `<div class="lb-comment-tags">${meta.versionTag ? `<span class="lb-ver-tag">${HC.escapeHtml(meta.versionTag)}</span>` : ""}${meta.intentTag ? `<span class="lb-intent-tag">${HC.escapeHtml(meta.intentTag)}</span>` : ""}</div>`
        : "";
      const repliesHtml = t.replies.length
        ? `<div class="lb-replies-list">${t.replies
            .map((r) => `<div class="lb-reply-item"><strong>${HC.escapeHtml(r.author)}</strong>${HC.escapeHtml(r.body)}</div>`)
            .join("")}</div>`
        : "";
      return `
        <div class="lb-thread-card${t.resolved ? " resolved" : ""}${t.id === activeCommentId ? " active" : ""}" data-thread-id="${HC.escapeHtml(t.id)}">
          <div class="lb-thread-head">
            <div class="lb-thread-meta">
              <span class="lb-pin-pill${hasPin ? "" : " general"}">${hasPin ? t.pinNumber : "💬"}</span>
              <span class="lb-thread-author">${HC.escapeHtml(t.author)}</span>
            </div>
            <span class="lb-thread-time">${HC.escapeHtml(HC.formatTime(t.created_at))}</span>
          </div>
          ${tagsHtml}
          <div class="lb-thread-body">${HC.escapeHtml(meta.text)}</div>
          ${repliesHtml}
          <div class="lb-thread-actions">
            <button type="button" class="lb-link-btn" data-reply-toggle="${HC.escapeHtml(t.id)}">Reply</button>
            <button type="button" class="lb-link-btn" data-resolve-id="${HC.escapeHtml(t.id)}" data-resolved="${t.resolved ? "1" : "0"}">${t.resolved ? "Reopen" : "✓ Resolve"}</button>
            <button type="button" class="lb-link-btn" data-delete-id="${HC.escapeHtml(t.id)}">Delete</button>
          </div>
          <div class="lb-reply-box" data-reply-box="${HC.escapeHtml(t.id)}" style="display:none;">
            <input type="text" class="lb-reply-input" placeholder="Write a reply..." />
            <button type="button" class="lb-submit-btn" data-reply-send="${HC.escapeHtml(t.id)}">Send</button>
          </div>
        </div>`;
    })
    .join("");

  listEl.querySelectorAll(".lb-thread-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("button, input")) return;
      activeCommentId = card.dataset.threadId;
      renderLightboxPins();
      listEl.querySelectorAll(".lb-thread-card").forEach((c) => c.classList.toggle("active", c === card));
    });
  });

  listEl.querySelectorAll("[data-reply-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = listEl.querySelector(`[data-reply-box="${CSS.escape(btn.dataset.replyToggle)}"]`);
      if (!box) return;
      const show = box.style.display === "none";
      box.style.display = show ? "flex" : "none";
      if (show) box.querySelector("input")?.focus();
    });
  });

  listEl.querySelectorAll("[data-reply-send]").forEach((btn) => {
    const send = async () => {
      const pid = btn.dataset.replySend;
      const box = listEl.querySelector(`[data-reply-box="${CSS.escape(pid)}"]`);
      const inp = box?.querySelector("input");
      if (!inp || !inp.value.trim()) return;
      await HC.reply({
        parentId: pid,
        target: item.id,
        targetLabel: `${item.badge} · ${item.title}`,
        body: inp.value.trim(),
      });
    };
    btn.addEventListener("click", send);
    const box = listEl.querySelector(`[data-reply-box="${CSS.escape(btn.dataset.replySend)}"]`);
    box?.querySelector("input")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") send();
    });
  });

  listEl.querySelectorAll("[data-resolve-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextResolved = btn.dataset.resolved !== "1";
      HC.setResolved(btn.dataset.resolveId, nextResolved);
    });
  });

  listEl.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      HC.remove(btn.dataset.deleteId);
    });
  });
}

function applyNavStateFromHistory(nav) {
  const target = nav || parseNavFromLocation();
  currentNav = Object.assign({}, currentNav, target);
  if (target.view === "render" && target.renderId) {
    const items = window.RENDER_GALLERY_ITEMS || [];
    galleryCategory = target.cat || "all";
    document.querySelectorAll("[data-gal-cat]").forEach((b) => b.classList.toggle("active", b.dataset.galCat === galleryCategory));
    const filtered = getFilteredGalleryItems();
    const list = filtered.some((it) => it.id === target.renderId) ? filtered : items;
    const idx = Math.max(0, list.findIndex((it) => it.id === target.renderId));
    openLightboxAt(idx, list, { skipHistory: true, fromGallery: target.fromGallery !== false, version: target.version });
  } else if (target.view === "gallery") {
    openGalleryModal(target.cat || "all", { skipHistory: true, restoreScroll: target.galleryScroll || 0 });
  } else {
    document.getElementById("lightbox")?.classList.remove("open");
    document.getElementById("gallery-modal")?.classList.remove("open");
    setCompareMode(false);
    setPinMode(false);
    cancelDraftPin();
    if (target.roomId && target.roomId !== state.roomId) {
      if (target.mode === "interior") stepInsideRoom(target.roomId);
      else if (target.mode === "exterior") setViewMode("exterior");
      else focusRoomInFloorplan(target.roomId);
    }
  }
}

function parseNavFromLocation() {
  const p = new URLSearchParams(window.location.search);
  const viewParam = p.get("view");
  const renderParam = p.get("render");
  const catParam = p.get("cat") || "all";
  const verParam = p.get("v");
  if (viewParam === "render" && renderParam) {
    return { view: "render", renderId: renderParam, version: verParam ? parseInt(verParam, 10) : null, cat: catParam, fromGallery: true };
  }
  if (viewParam === "gallery" || p.get("gallery") === "1") {
    return { view: "gallery", cat: catParam, renderId: null, galleryScroll: 0 };
  }
  return {
    view: "3d",
    cat: "all",
    renderId: null,
    roomId: p.get("room") || "laundry",
    mode: p.get("walk") === "1" ? "interior" : (p.get("mode") || "dollhouse"),
    floor: p.get("floor") || "second",
  };
}

window.addEventListener("popstate", (e) => {
  if (navDepth > 0) navDepth--;
  applyNavStateFromHistory(e.state || parseNavFromLocation());
});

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
  // Pause 3D WebGL work while full-screen 2D Lightbox or Gallery covers the viewport (big mobile battery & smoothness win)
  const lbOpen = document.getElementById("lightbox")?.classList.contains("open");
  const galOpen = document.getElementById("gallery-modal")?.classList.contains("open");
  if (lbOpen || galOpen) {
    clock.getDelta();
    return;
  }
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
const initClean = urlParams.get("clean") === "1";
const initFov = parseFloat(urlParams.get("fov") || "");
if (urlParams.get("furniture") === "0") {
  setFurnitureVisible(false);
}
if (initClean) {
  document.body.classList.add("clean-capture");
  state.showRooms = false;
  state.showDoors = false;
  state.showWindows = false;
}

if (initWalk) {
  stepInsideRoom(initRoom);
  camAnim = null;
  const rm = allRooms.find((r) => r.id === initRoom) || allRooms[0];
  camera.position.set(...rm.eyePos);
  controls.target.set(...makeWalkTargetFromLook(rm.eyePos, rm.eyeLook));
  if (Number.isFinite(initFov) && initFov >= 30 && initFov <= 95) {
    camera.fov = initFov;
    camera.updateProjectionMatrix();
  } else if (initClean) {
    camera.fov = 56;
    camera.updateProjectionMatrix();
  }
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

// Initialize Comments Store & Subscribe UI Updates
if (window.HouseComments) {
  window.HouseComments.subscribe(() => {
    updateCommentedFilterLabel();
    if (document.getElementById("gallery-modal")?.classList.contains("open")) {
      renderGalleryGrid();
    }
    if (document.getElementById("lightbox")?.classList.contains("open")) {
      renderLightboxComments();
    }
  });
  window.HouseComments.load();
}

// Restore Deep-Linked Gallery or Render View & Baseline History Entry
const initialNav = parseNavFromLocation();
currentNav = Object.assign({}, currentNav, initialNav, {
  roomId: state.roomId,
  mode: state.viewMode,
  floor: state.dirFloor,
});
replaceNavState(currentNav);
if (initialNav.view === "render" || initialNav.view === "gallery") {
  applyNavStateFromHistory(initialNav);
}

window.__APP_3D__ = {
  state,
  setViewMode,
  applyCutawayMode,
  setWallPercent,
  setFurnitureVisible,
  focusRoomInFloorplan,
  stepInsideRoom,
  openGalleryModal,
  openLightboxAt,
  setPinsVisible,
  setCompareMode,
  camera,
  controls,
};

window.__CAPTURE_PNG__ = () => {
  controls.update();
  camBounceLight.position.copy(camera.position);
  camBounceLight.intensity = state.viewMode === "interior" ? 1.35 : 0.0;
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
};

if (initClean) {
  controls.update();
  camBounceLight.position.copy(camera.position);
  camBounceLight.intensity = state.viewMode === "interior" ? 1.35 : 0.0;
  renderer.render(scene, camera);
  window.__SCENE_READY__ = true;
} else {
  animate();
  requestAnimationFrame(() => {
    window.__SCENE_READY__ = true;
  });
}
