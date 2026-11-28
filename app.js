/* ==========================================================================
   3D Property Render & Interior Walkthrough — Interactive Controller
   ========================================================================== */
import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { buildPropertyScene } from "./scene-builder.js";

const stops = window.PROPERTY_TOUR || [];

const stageEl = document.getElementById("canvas-stage");
const hotspotLayer = document.getElementById("hotspot-layer");

// 1. WebGL Renderer, Camera & Orbit/Pan/Zoom Controls
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe3eb);
scene.fog = new THREE.FogExp2(0xdbe3eb, 0.0022);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.25, 650);
camera.position.set(48, 28, -92);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.minDistance = 0.6;
controls.maxDistance = 240;
controls.maxPolarAngle = Math.PI * 0.495;
controls.target.set(2, 8, -16);

// 2. Sky Hemisphere, North-East Fill & Calibrated Sun Directional Shadow Caster
const hemiLight = new THREE.HemisphereLight(0xf3f7ff, 0xcabfa8, 1.05);
scene.add(hemiLight);

const fillLight = new THREE.DirectionalLight(0xeaf2ff, 0.72);
fillLight.position.set(65, 48, -85); // Soft North-East sky bounce so North & Courtyard details read crisply
scene.add(fillLight);

const camBounceLight = new THREE.PointLight(0xfff4e4, 0.0, 26);
scene.add(camBounceLight);

const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 250;
const d = 88;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);

// 3. Build True-Scale 3D Property & Interiors
const model = buildPropertyScene(scene);

// Application State
const state = {
  viewMode: "exterior",   // "exterior" | "interior" | "dollhouse"
  cutaway: "full",        // "full" | "second" | "first" | "exploded"
  stopIndex: 0,
  sunHour: 10.5,          // Crisp 10:30 AM North-East courtyard & facade sun
  showPins: true,
  showTrees: false,
  autoTour: false,
  aduSubView: false,
};

// ==========================================================================
// 4. Cutaway / Exploded Massing Animation Targets
// ==========================================================================
let roofTargetY = 0;
let secondTargetY = 0;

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
    secondTargetY = 14;
    roofTargetY = 28;
  }
}

// ==========================================================================
// 5. Real-Time Solar Path & Dusk/Night Lighting Engine
// ==========================================================================
function updateSunAndSky(hour) {
  state.sunHour = hour;
  const readout = document.getElementById("sun-time-label");
  const hrInt = Math.floor(hour);
  const mins = Math.round((hour - hrInt) * 60);
  const ampm = hrInt >= 12 ? "PM" : "AM";
  const hr12 = ((hrInt + 11) % 12) + 1;
  if (readout) readout.textContent = `${hr12}:${String(mins).padStart(2, "0")} ${ampm}`;

  // Morning (8.5): East-NorthEast (+X, -Z); Noon (13.0): South-East (+X, +Z); Golden (16.5): West-SouthWest (-X, +Z)
  const t = Math.max(0, Math.min(1, (hour - 6.5) / 13.0));
  const elevAngle = Math.sin(t * Math.PI) * 1.12;
  const azim = -0.65 + t * Math.PI * 1.15;

  const radius = 125;
  const sy = Math.max(6, Math.sin(Math.max(0.08, elevAngle)) * radius);
  const horiz = Math.cos(Math.max(0.08, elevAngle)) * radius;
  const sx = Math.cos(azim) * horiz;
  const sz = Math.sin(azim) * horiz;
  sunLight.position.set(sx, sy, sz);

  const isNight = hour >= 19.4 || hour <= 6.2;
  const isGolden = !isNight && (hour >= 16.0 || hour <= 8.2);

  if (isNight) {
    scene.background.setHex(0x111622);
    scene.fog.color.setHex(0x111622);
    sunLight.intensity = 0.18;
    sunLight.color.setHex(0x7ca2d6);
    hemiLight.intensity = 0.35;
    fillLight.intensity = 0.22;
    hemiLight.color.setHex(0x5a739c);
    renderer.toneMappingExposure = 1.18;
    model.mats.glassBlock.emissiveIntensity = 0.9;
  } else if (isGolden) {
    scene.background.setHex(0xe5d7c6);
    scene.fog.color.setHex(0xe5d7c6);
    sunLight.intensity = 2.25;
    sunLight.color.setHex(0xffd29c);
    hemiLight.intensity = 0.95;
    fillLight.intensity = 0.62;
    hemiLight.color.setHex(0xfcebd7);
    renderer.toneMappingExposure = 1.1;
    model.mats.glassBlock.emissiveIntensity = 0.38;
  } else {
    scene.background.setHex(0xdfe7ef);
    scene.fog.color.setHex(0xdfe7ef);
    sunLight.intensity = 2.45;
    sunLight.color.setHex(0xfff8ec);
    hemiLight.intensity = 1.08;
    fillLight.intensity = 0.72;
    hemiLight.color.setHex(0xf2f7ff);
    renderer.toneMappingExposure = 1.08;
    model.mats.glassBlock.emissiveIntensity = 0.2;
  }

  model.nightLights.forEach(({ light, nightIntensity, dayIntensity }) => {
    light.intensity = isNight ? nightIntensity : isGolden ? nightIntensity * 0.55 : dayIntensity;
  });
}

// ==========================================================================
// 6. Smooth Camera Flight Engine
// ==========================================================================
let camAnim = null;

function flyCamera(destPos, destTarget, duration = 1050) {
  camAnim = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: new THREE.Vector3(...destPos),
    endTarget: new THREE.Vector3(...destTarget),
    t0: performance.now(),
    duration,
  };
}

function setViewMode(mode) {
  state.viewMode = mode;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  stageEl.classList.toggle("walk-mode", mode === "interior");

  if (mode === "exterior") {
    controls.maxPolarAngle = Math.PI * 0.495;
    camera.fov = 45;
    camera.updateProjectionMatrix();
    applyCutawayMode("full");
    flyCamera([46, 26, -90], [2, 8, -18], 950);
  } else if (mode === "dollhouse") {
    controls.maxPolarAngle = Math.PI * 0.48;
    camera.fov = 44;
    camera.updateProjectionMatrix();
    applyCutawayMode("first");
    flyCamera([44, 44, -46], [2, 4, -22], 950);
  } else if (mode === "interior") {
    controls.maxPolarAngle = Math.PI * 0.82;
    camera.fov = 58;
    camera.updateProjectionMatrix();
    applyCutawayMode("full");
    const targetIdx = stops[state.stopIndex]?.mode === "interior" ? state.stopIndex : 2;
    selectStop(targetIdx, false);
  }
}

// ==========================================================================
// 7. Guided Tour Stops, Inspector Drawer & 3D Hotspot Pins
// ==========================================================================
const pinElements = [];

function initTourUI() {
  const strip = document.getElementById("tour-stops-strip");
  const minimapPins = document.getElementById("minimap-pins");

  stops.forEach((st, idx) => {
    // Bottom ribbon button
    const btn = document.createElement("button");
    btn.className = "stop-pill" + (idx === 0 ? " active" : "");
    btn.id = `btn-stop-${st.id}`;
    btn.innerHTML = `<span class="stop-num">${st.num}</span><span>${st.shortLabel}</span>`;
    btn.addEventListener("click", () => {
      state.autoTour = false;
      document.getElementById("btn-autotour").classList.remove("active");
      selectStop(idx);
    });
    strip.appendChild(btn);

    // Floating 3D pin
    const pin = document.createElement("button");
    pin.className = "hotspot-pin" + (idx === 0 ? " active" : "");
    pin.innerHTML = `<span class="hotspot-index">${st.num}</span><span>${st.shortLabel}</span>`;
    pin.addEventListener("click", (e) => {
      e.stopPropagation();
      state.autoTour = false;
      document.getElementById("btn-autotour").classList.remove("active");
      selectStop(idx);
    });
    hotspotLayer.appendChild(pin);
    pinElements.push({ el: pin, pos: new THREE.Vector3(...st.pinPos), stop: st });

    // Minimap dot (map world wz [-65..+70] -> svg x [16..208], wx [+26..-22] -> svg y [14..114])
    if (minimapPins) {
      const mx = mapZtoMiniX(st.pinPos[2]);
      const my = mapXtoMiniY(st.pinPos[0]);
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", mx.toFixed(1));
      c.setAttribute("cy", my.toFixed(1));
      c.setAttribute("r", "4.2");
      c.setAttribute("fill", idx === 0 ? "#f4f1ea" : "#d4a373");
      c.setAttribute("stroke", "#141619");
      c.setAttribute("stroke-width", "1.4");
      c.style.cursor = "pointer";
      c.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectStop(idx);
      });
      minimapPins.appendChild(c);
    }
  });
}

function mapZtoMiniX(wz) {
  return 18 + ((68 - wz) / 130) * 188;
}

function mapXtoMiniY(wx) {
  // wx in [+26..-22] -> [108..18] (+X East at bottom like Sheet A2.0!)
  return 18 + ((wx + 22) / 48) * 90;
}

function renderInspector(st) {
  const heroImg = document.getElementById("inspector-img");
  const heroTag = document.getElementById("inspector-img-tag");
  const hasAlt = Boolean(st.altImage);
  const showAlt = hasAlt && state.subView;

  heroImg.src = showAlt ? st.altImage : st.image;
  heroImg.alt = showAlt ? st.altTitle : st.title;
  heroTag.textContent = showAlt ? st.altImageTag : st.imageTag;

  const subSwitch = hasAlt
    ? `<div class="segmented-group" style="margin-bottom:12px;width:100%">
         <button class="seg-btn ${!showAlt ? "active" : ""}" style="flex:1;justify-content:center" id="sub-main">${st.mainSubLabel}</button>
         <button class="seg-btn ${showAlt ? "active" : ""}" style="flex:1;justify-content:center" id="sub-alt">${st.altSubLabel}</button>
       </div>`
    : "";

  document.getElementById("inspector-content").innerHTML = `
    <div class="stop-kicker">${st.kicker}</div>
    <h2 class="stop-title">${showAlt ? st.altTitle : st.title}</h2>
    ${subSwitch}
    <p class="stop-summary">${st.summary}</p>
    <div class="dim-strip">
      ${st.dims.map((d) => `<div class="dim-cell"><div class="dim-val">${d.val}</div><div class="dim-lbl">${d.lbl}</div></div>`).join("")}
    </div>
    <div class="spec-heading">Material &amp; Finish Selections</div>
    <div class="swatch-list">
      ${st.swatches.map((s) => `
        <div class="swatch-item">
          <span class="swatch-chip" style="background:${s.color}"></span>
          <div>
            <div class="swatch-name">${s.name}</div>
            <div class="swatch-note">${s.note}</div>
          </div>
        </div>
      `).join("")}
    </div>
    <div class="spec-heading">Architectural &amp; Interior Highlights</div>
    <ul class="detail-bullets">
      ${st.details.map((li) => `<li>${li}</li>`).join("")}
    </ul>
  `;

  if (hasAlt) {
    document.getElementById("sub-main")?.addEventListener("click", () => {
      state.subView = false;
      renderInspector(st);
      flyCamera(st.camPos, st.camTarget, 900);
    });
    document.getElementById("sub-alt")?.addEventListener("click", () => {
      state.subView = true;
      renderInspector(st);
      if (st.altCamPos && st.altCamTarget) {
        flyCamera(st.altCamPos, st.altCamTarget, 900);
      }
    });
  }
}

function selectStop(idx, updateModeUI = true) {
  if (idx < 0 || idx >= stops.length) return;
  state.stopIndex = idx;
  state.subView = false;
  const st = stops[idx];

  document.querySelectorAll(".stop-pill").forEach((el, i) => el.classList.toggle("active", i === idx));
  pinElements.forEach((p, i) => p.el.classList.toggle("active", i === idx));

  const miniCircles = document.querySelectorAll("#minimap-pins circle");
  miniCircles.forEach((c, i) => {
    c.setAttribute("fill", i === idx ? "#f4f1ea" : "#d4a373");
    c.setAttribute("r", i === idx ? "5.2" : "4.0");
  });

  if (updateModeUI) {
    state.viewMode = st.mode === "interior" ? "interior" : "exterior";
    document.querySelectorAll("[data-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === state.viewMode);
    });
    stageEl.classList.toggle("walk-mode", state.viewMode === "interior");
  }

  if (st.mode === "interior") {
    camera.fov = 66;
    camera.updateProjectionMatrix();
    controls.maxPolarAngle = Math.PI * 0.82;
    applyCutawayMode("full");
  } else {
    camera.fov = 45;
    camera.updateProjectionMatrix();
    controls.maxPolarAngle = Math.PI * 0.495;
    applyCutawayMode("full");
  }

  renderInspector(st);
  document.getElementById("btn-stop-" + st.id)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  flyCamera(st.camPos, st.camTarget, 1050);
}

// ==========================================================================
// 8. WASD / Arrow First-Person Walk & Keyboard Shortcuts
// ==========================================================================
const keysDown = new Set();

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  const k = e.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    keysDown.add(k);
    camAnim = null;
  }
  if (k === "escape") {
    document.getElementById("lightbox").classList.remove("open");
  }
  if (k === "[") selectStop((state.stopIndex - 1 + stops.length) % stops.length);
  if (k === "]") selectStop((state.stopIndex + 1) % stops.length);
  if (k === "r") setViewMode("exterior");
  if (e.key >= "1" && e.key <= "9") selectStop(parseInt(e.key, 10) - 1);
  if (e.key === "0") selectStop(9);
});

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.key.toLowerCase());
});

function stepKeyboardWalk(dt) {
  if (keysDown.size === 0) return;
  const speed = (state.viewMode === "interior" ? 14.0 : 28.0) * dt;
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

  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(speed);
    camera.position.add(move);
    controls.target.add(move);
  }
}

// ==========================================================================
// 9. Bind UI Controls & Lightbox
// ==========================================================================
function bindUI() {
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setViewMode(btn.dataset.mode));
  });

  document.querySelectorAll("[data-cutaway]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyCutawayMode(btn.dataset.cutaway);
      if (btn.dataset.cutaway === "exploded" && camera.position.y < 24) {
        flyCamera([58, 42, -62], [2, 14, -14], 950);
      } else if ((btn.dataset.cutaway === "first" || btn.dataset.cutaway === "second") && state.viewMode === "interior") {
        // Pull camera up to aerial dollhouse angle so cutaway interior is clearly visible
        state.viewMode = "dollhouse";
        document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "dollhouse"));
        camera.fov = 44;
        camera.updateProjectionMatrix();
        flyCamera([38, 42, -48], [2, btn.dataset.cutaway === "second" ? 14 : 4, -22], 950);
      }
    });
  });

  const sunSlider = document.getElementById("sun-slider");
  sunSlider.addEventListener("input", (e) => {
    document.querySelectorAll("[data-sun]").forEach((b) => b.classList.remove("active"));
    updateSunAndSky(parseFloat(e.target.value));
  });

  document.querySelectorAll("[data-sun]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-sun]").forEach((b) => b.classList.toggle("active", b === btn));
      const h = parseFloat(btn.dataset.sun);
      sunSlider.value = String(h);
      updateSunAndSky(h);
    });
  });

  document.getElementById("toggle-trees").addEventListener("change", (e) => {
    state.showTrees = e.target.checked;
    model.foliageGroup.visible = state.showTrees;
  });

  document.getElementById("toggle-pins").addEventListener("change", (e) => {
    state.showPins = e.target.checked;
    hotspotLayer.style.display = state.showPins ? "block" : "none";
  });

  document.getElementById("toggle-dark-band")?.addEventListener("change", (e) => {
    const useMat = e.target.checked ? model.mats.bnbBlack : model.mats.bnbEcru;
    model.upstairsBandMeshes.forEach((m) => {
      m.material = useMat;
    });
  });

  document.getElementById("btn-toggle-inspector").addEventListener("click", (e) => {
    const drawer = document.getElementById("inspector-drawer");
    drawer.classList.toggle("collapsed");
    e.currentTarget.classList.toggle("active", !drawer.classList.contains("collapsed"));
  });

  document.getElementById("btn-prev-stop").addEventListener("click", () => {
    selectStop((state.stopIndex - 1 + stops.length) % stops.length);
  });
  document.getElementById("btn-next-stop").addEventListener("click", () => {
    selectStop((state.stopIndex + 1) % stops.length);
  });

  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    const dir = new THREE.Vector3().subVectors(controls.target, camera.position).multiplyScalar(0.22);
    camera.position.add(dir);
  });
  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target).multiplyScalar(0.26);
    camera.position.add(dir);
  });
  document.getElementById("btn-reset-cam").addEventListener("click", () => setViewMode("exterior"));

  const autoBtn = document.getElementById("btn-autotour");
  autoBtn.addEventListener("click", () => {
    state.autoTour = !state.autoTour;
    autoBtn.classList.toggle("active", state.autoTour);
  });

  // Minimap click-to-jump
  document.getElementById("minimap-svg").addEventListener("click", (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 224;
    const sy = ((e.clientY - rect.top) / rect.height) * 128;
    const wz = 68 - ((sx - 18) / 188) * 130;
    const wx = ((sy - 18) / 90) * 48 - 22;
    flyCamera([wx + 26, 26, wz - 26], [wx, 5, wz], 850);
  });

  // Lightbox for full-screen Architectural Concept Plate inspection
  const lightbox = document.getElementById("lightbox");
  document.getElementById("inspector-hero").addEventListener("click", () => {
    document.getElementById("lightbox-img").src = document.getElementById("inspector-img").src;
    document.getElementById("lightbox-caption").textContent = document.getElementById("inspector-img-tag").textContent;
    lightbox.classList.add("open");
  });
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

  renderer.domElement.addEventListener("pointerdown", () => {
    camAnim = null;
    if (state.autoTour) {
      state.autoTour = false;
      autoBtn.classList.remove("active");
    }
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// ==========================================================================
// 10. Main 60fps Render, Water Shimmer, Pin Projection & Minimap Radar Loop
// ==========================================================================
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();
const camDir2D = new THREE.Vector3();
let autoTourTimer = 0;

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

  if (state.autoTour) {
    autoTourTimer += dt;
    if (autoTourTimer > 5.2) {
      autoTourTimer = 0;
      selectStop((state.stopIndex + 1) % stops.length);
    }
  } else {
    autoTourTimer = 0;
  }

  stepKeyboardWalk(dt);
  controls.update();

  camBounceLight.position.copy(camera.position);
  camBounceLight.intensity = state.viewMode === "interior" ? 1.15 : 0.0;

  model.roofGroup.position.y += (roofTargetY - model.roofGroup.position.y) * 0.12;
  model.secondFloorGroup.position.y += (secondTargetY - model.secondFloorGroup.position.y) * 0.12;
  model.secondInteriorGroup.position.y = model.secondFloorGroup.position.y;

  // Zero-CPU-upload water ripple via bumpMap UV drift
  if (model.mats.poolWater.bumpMap) {
    model.mats.poolWater.bumpMap.offset.x = (now * 0.00008) % 1;
    model.mats.poolWater.bumpMap.offset.y = (now * 0.00005) % 1;
  }

  renderer.render(scene, camera);

  // Project 3D Hotspot Pins cleanly
  if (state.showPins) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const exteriorClosed = state.viewMode === "exterior" && state.cutaway === "full";
    const activeCut = stops[state.stopIndex]?.cutaway;
    for (const p of pinElements) {
      if (exteriorClosed && p.stop.mode === "interior" && p.stop.id !== "entry-stair") {
        p.el.style.display = "none";
        continue;
      }
      if (state.viewMode === "interior" && p.stop.mode === "interior" && p.stop.cutaway !== activeCut) {
        p.el.style.display = "none";
        continue;
      }
      projVec.copy(p.pos);
      if (p.stop.cutaway === "second") projVec.y += model.secondFloorGroup.position.y;
      projVec.project(camera);
      const visible = projVec.z < 1.0 && projVec.x >= -1.05 && projVec.x <= 1.05 && projVec.y >= -1.05 && projVec.y <= 1.05;
      if (!visible) {
        p.el.style.display = "none";
      } else {
        p.el.style.display = "inline-flex";
        p.el.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
        p.el.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
      }
    }
  }

  const camDot = document.getElementById("minimap-cam-dot");
  const camWedge = document.getElementById("minimap-cam-wedge");
  if (camDot && camWedge) {
    const cx = mapZtoMiniX(camera.position.z);
    const cy = mapXtoMiniY(camera.position.x);
    const clampedX = Math.max(6, Math.min(218, cx));
    const clampedY = Math.max(6, Math.min(122, cy));
    camDot.setAttribute("cx", clampedX.toFixed(1));
    camDot.setAttribute("cy", clampedY.toFixed(1));

    camera.getWorldDirection(camDir2D);
    const dx = (-camDir2D.z / 130) * 188;
    const dy = (camDir2D.x / 48) * 90;
    const ang = Math.atan2(dy, dx);
    const r = 18;
    const a1 = ang - 0.42, a2 = ang + 0.42;
    camWedge.setAttribute(
      "points",
      `${clampedX.toFixed(1)},${clampedY.toFixed(1)} ${(clampedX + Math.cos(a1) * r).toFixed(1)},${(clampedY + Math.sin(a1) * r).toFixed(1)} ${(clampedX + Math.cos(a2) * r).toFixed(1)},${(clampedY + Math.sin(a2) * r).toFixed(1)}`
    );
  }
}

initTourUI();
bindUI();
updateSunAndSky(state.sunHour);
renderInspector(stops[0]);
flyCamera(stops[0].camPos, stops[0].camTarget, 1100);
animate();
