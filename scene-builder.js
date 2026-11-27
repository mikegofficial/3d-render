/* ==========================================================================
   Procedural PBR Materials & Calibrated 3D Architectural Property Builder
   Scale: 1.0 Three.js unit = 1.0 architectural foot (10.06.26 CD Set)
   Coordinate Convention:
     +X = East (Pool Courtyard)    -X = West (Driveway / Carport)
     +Y = Elevation above 1st Fl   (0.0 = 1st Fl, -1.5 = ADU, +11.69 = 2nd Fl)
     -Z = North (Street Front)     +Z = South (Rear ADU)
   ========================================================================== */
import * as THREE from "./vendor/three.module.min.js";

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, isSRGB = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMaterialLibrary() {
  // 1. Pacific Clay — Iron Ore Velour Vertical Stacked-Bond Brick (Slide 3)
  const brickColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#231a19"; // dark mortar
    ctx.fillRect(0, 0, w, h);
    const cols = 16; // each tile = 5.33 ft wide x 8 ft tall -> 4" x 12" vertical stacked bricks
    const rows = 8;
    const cw = w / cols;
    const rh = h / rows;
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = rand();
        const red = Math.round(66 + v * 24);
        const grn = Math.round(47 + v * 17);
        const blu = Math.round(46 + v * 18);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(c * cw + 1.6, r * rh + 1.8, cw - 3.2, rh - 3.6);
        // subtle velour texture vertical brush
        ctx.fillStyle = `rgba(0,0,0,${(rand() * 0.14).toFixed(2)})`;
        ctx.fillRect(c * cw + 2, r * rh + 2, (cw - 4) * 0.5, rh - 4);
      }
    }
  }, 1, 1);

  const brickBump = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#181818";
    ctx.fillRect(0, 0, w, h);
    const cols = 16, rows = 8;
    const cw = w / cols, rh = h / rows;
    ctx.fillStyle = "#dcdcdc";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 1, 1, false);

  // 2. Smooth Warm Off-White / Ecru Stucco
  const stuccoBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const g = 112 + ((i * 37) % 32);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
    }
  }, 6, 6, false);

  // 3. Matte Black Vertical Board & Batten
  const bnbBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#505050";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f0f0f0";
    const ribs = 8;
    const step = w / ribs;
    for (let i = 0; i < ribs; i++) {
      ctx.fillRect(i * step, 0, 5, h);
    }
  }, 2, 2, false);

  // 4. Warm Stained T&G Wood Soffit & Interior Plank Flooring
  const woodColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#9b6f47";
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const shade = (p % 3) * 8 - 6;
      ctx.fillStyle = `rgb(${155 + shade},${110 + shade},${68 + shade})`;
      ctx.fillRect(0, p * ph, w, ph - 1.5);
      ctx.fillStyle = "rgba(55,32,14,0.35)";
      ctx.fillRect(0, (p + 1) * ph - 1.5, w, 1.5);
    }
  }, 3, 3);

  // 5. Diagonal Black & White Checkerboard Entry Tile
  const checkerTile = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#ebe7df";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 4);
    const s = 48;
    for (let x = -8; x <= 8; x++) {
      for (let y = -8; y <= 8; y++) {
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = "#1c1d20";
          ctx.fillRect(x * s, y * s, s - 1, s - 1);
        } else {
          ctx.fillStyle = "#edeae2";
          ctx.fillRect(x * s, y * s, s - 1, s - 1);
        }
      }
    }
    ctx.restore();
  }, 2, 2);

  // 6. Avocatus Forest-Green Quartzite ("Dragon-Head" Veining)
  const avocatusTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1d382b");
    g.addColorStop(0.45, "#2b503d");
    g.addColorStop(0.75, "#193024");
    g.addColorStop(1, "#264636");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Sweeping organic gold & alabaster dragon-veins
    ctx.strokeStyle = "rgba(214, 185, 128, 0.52)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(20, h * 0.78);
    ctx.bezierCurveTo(w * 0.35, h * 0.15, w * 0.58, h * 0.85, w * 0.92, h * 0.28);
    ctx.stroke();
    ctx.strokeStyle = "rgba(238, 235, 222, 0.42)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.55);
    ctx.bezierCurveTo(w * 0.32, h * 0.3, w * 0.65, h * 0.62, w, h * 0.18);
    ctx.stroke();
  }, 1, 1);

  // 7. Q19 Doric Vertically-Fluted Glass Block (Slide 6)
  const glassBlockTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d3e3ec";
    ctx.fillRect(0, 0, w, h);
    const cols = 2, rows = 12;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * cw, y0 = r * rh;
        for (let f = 0; f < 6; f++) {
          ctx.fillStyle = f % 2 === 0 ? "rgba(255,255,255,0.48)" : "rgba(130,160,178,0.34)";
          ctx.fillRect(x0 + 4 + f * ((cw - 8) / 6), y0 + 3, (cw - 8) / 6, rh - 6);
        }
        ctx.strokeStyle = "rgba(95,112,122,0.75)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, cw - 3, rh - 3);
      }
    }
  }, 1, 1);

  // 8. Breeze-Block Perforated Courtyard Wall Alpha
  const breezeAlpha = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const cells = 4;
    const s = w / cells;
    ctx.fillStyle = "#000000";
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const cx = (c + 0.5) * s, cy = (r + 0.5) * s;
        const p = s * 0.27;
        ctx.beginPath();
        ctx.moveTo(cx, cy - p);
        ctx.lineTo(cx + p, cy);
        ctx.lineTo(cx, cy + p);
        ctx.lineTo(cx - p, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, 6, 1.5, false);

  // 9. Dragon-Scale Emerald Pool Tile
  const dragonTile = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#124e48";
    ctx.fillRect(0, 0, w, h);
    const r = 22;
    for (let row = 0; row < 14; row++) {
      for (let col = -1; col < 8; col++) {
        const cx = col * r * 1.7 + (row % 2 ? r * 0.85 : 0);
        const cy = row * r * 0.95;
        ctx.fillStyle = (row + col) % 2 === 0 ? "#1b6e65" : "#155a53";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(185,235,225,0.32)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }, 4, 2);

  return {
    brick: new THREE.MeshStandardMaterial({
      map: brickColor,
      bumpMap: brickBump,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.04,
    }),
    stucco: new THREE.MeshStandardMaterial({
      color: 0xf2eee5,
      bumpMap: stuccoBump,
      bumpScale: 0.015,
      roughness: 0.88,
      metalness: 0.0,
    }),
    stuccoInterior: new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      roughness: 0.9,
    }),
    moodyWall: new THREE.MeshStandardMaterial({
      color: 0x283638,
      roughness: 0.85,
    }),
    bnb: new THREE.MeshStandardMaterial({
      color: 0x26292e,
      bumpMap: bnbBump,
      bumpScale: 0.06,
      roughness: 0.56,
      metalness: 0.16,
    }),
    fascia: new THREE.MeshStandardMaterial({
      color: 0x24272c,
      roughness: 0.48,
      metalness: 0.28,
    }),
    roofMetal: new THREE.MeshStandardMaterial({
      color: 0x2a2e33,
      bumpMap: bnbBump,
      bumpScale: 0.03,
      roughness: 0.44,
      metalness: 0.36,
    }),
    soffitWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.65,
      metalness: 0.05,
    }),
    floorWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.52,
      metalness: 0.04,
    }),
    checkerFloor: new THREE.MeshStandardMaterial({
      map: checkerTile,
      roughness: 0.32,
      metalness: 0.06,
    }),
    darkWalnut: new THREE.MeshStandardMaterial({
      color: 0x2b231f,
      roughness: 0.55,
      metalness: 0.06,
    }),
    warmWalnut: new THREE.MeshStandardMaterial({
      color: 0x62422b,
      roughness: 0.58,
    }),
    avocatus: new THREE.MeshStandardMaterial({
      map: avocatusTex,
      roughness: 0.22,
      metalness: 0.08,
    }),
    infinitiBlack: new THREE.MeshStandardMaterial({
      color: 0x191b1d,
      roughness: 0.42,
      metalness: 0.12,
    }),
    upholstery: new THREE.MeshStandardMaterial({
      color: 0xd9d2c5,
      roughness: 0.92,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0x9ec4dc,
      transparent: true,
      opacity: 0.52,
      roughness: 0.08,
      metalness: 0.18,
      reflectivity: 0.92,
    }),
    glassBlock: new THREE.MeshStandardMaterial({
      map: glassBlockTex,
      bumpMap: glassBlockTex,
      bumpScale: 0.04,
      transparent: true,
      opacity: 0.92,
      roughness: 0.2,
      emissive: new THREE.Color(0xfff0d6),
      emissiveIntensity: 0.22,
    }),
    screenMesh: new THREE.MeshStandardMaterial({
      color: 0x262422,
      transparent: true,
      opacity: 0.48,
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
    breezeBlock: new THREE.MeshStandardMaterial({
      color: 0xe6dfd0,
      alphaMap: breezeAlpha,
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
    poolTile: new THREE.MeshStandardMaterial({
      map: dragonTile,
      roughness: 0.25,
      metalness: 0.1,
    }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x2aa89b,
      bumpMap: stuccoBump,
      bumpScale: 0.03,
      transparent: true,
      opacity: 0.78,
      roughness: 0.12,
      metalness: 0.15,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xd8d4cb,
      roughness: 0.9,
    }),
    graniteWalk: new THREE.MeshStandardMaterial({
      color: 0xc4b7a1,
      roughness: 0.95,
    }),
    turfGround: new THREE.MeshStandardMaterial({
      color: 0xcbc7be,
      roughness: 0.96,
    }),
    ledGlow: new THREE.MeshStandardMaterial({
      color: 0xffdfad,
      emissive: new THREE.Color(0xffc978),
      emissiveIntensity: 1.6,
    }),
    foliageTrunk: new THREE.MeshStandardMaterial({
      color: 0x4f3d30,
      roughness: 0.92,
    }),
    foliageCanopy: new THREE.MeshStandardMaterial({
      color: 0x4d6346,
      roughness: 0.86,
      transparent: true,
      opacity: 0.88,
    }),
  };
}

function box(w, h, d, mat, x, y, z, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

// Helper for a sloped shed roof slab sloping along X (East high -> West low) or Z
function createSlopedRoof({ xMin, xMax, zMin, zMax, yAtXMin, yAtXMax, thickness = 0.85, fasciaMat, roofMat, soffitMat }) {
  const g = new THREE.Group();
  const w = xMax - xMin;
  const d = zMax - zMin;
  const dy = yAtXMax - yAtXMin;
  const len = Math.hypot(w, dy);
  const angle = Math.atan2(dy, w);
  const cx = (xMin + xMax) * 0.5;
  const cy = (yAtXMin + yAtXMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;

  // Main fascia core
  const core = new THREE.Mesh(new THREE.BoxGeometry(len, thickness, d), fasciaMat);
  core.position.set(cx, cy, cz);
  core.rotation.z = angle;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  // Top standing-seam cap
  const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.15, 0.14, d + 0.15), roofMat);
  cap.position.set(cx - Math.sin(angle) * (thickness * 0.5), cy + Math.cos(angle) * (thickness * 0.5), cz);
  cap.rotation.z = angle;
  cap.castShadow = true;
  g.add(cap);

  // Bottom warm T&G wood soffit
  const sof = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, 0.08, d - 0.1), soffitMat);
  sof.position.set(cx + Math.sin(angle) * (thickness * 0.5), cy - Math.cos(angle) * (thickness * 0.5), cz);
  sof.rotation.z = angle;
  sof.receiveShadow = true;
  g.add(sof);

  return g;
}

// Extruded wedge wall whose top follows a slope y(x)
function createSlopedEndWall({ x1, x2, yTop1, yTop2, yBot, z, thickness, mat }) {
  const shape = new THREE.Shape();
  shape.moveTo(x1, yBot);
  shape.lineTo(x2, yBot);
  shape.lineTo(x2, yTop2);
  shape.lineTo(x1, yTop1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, z - thickness * 0.5);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Framed window/door assembly placed cleanly on an exterior or interior wall
function addFramedOpening(parent, { x, y, z, w, h, rotY = 0, mats, isGlassBlock = false, isArched = false, mullions = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const frameDepth = 1.24;
  const ft = 0.16;

  // Outer black aluminum/steel frame proud of both wall faces
  g.add(box(w, ft, frameDepth, mats.fascia, 0, h * 0.5 - ft * 0.5, 0));
  g.add(box(w, ft, frameDepth, mats.fascia, 0, -h * 0.5 + ft * 0.5, 0));
  g.add(box(ft, h, frameDepth, mats.fascia, -w * 0.5 + ft * 0.5, 0, 0));
  g.add(box(ft, h, frameDepth, mats.fascia, w * 0.5 - ft * 0.5, 0, 0));

  // Glazing pane proud of solid extruded walls so sky reflection reads clearly
  const paneMat = isGlassBlock ? mats.glassBlock : mats.glassClear;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - ft * 2, h - ft * 2, isGlassBlock ? 1.1 : 1.08), paneMat);
  g.add(pane);

  for (let i = 1; i <= mullions; i++) {
    const mx = -w * 0.5 + (w / (mullions + 1)) * i;
    g.add(box(0.1, h - ft * 2, frameDepth * 0.96, mats.fascia, mx, 0, 0));
  }

  if (isArched) {
    g.add(box(w - ft * 2, 0.12, frameDepth * 0.98, mats.fascia, 0, h * 0.3, 0));
  }
  parent.add(g);
}

export function buildPropertyScene(scene) {
  const mats = createMaterialLibrary();

  const root = new THREE.Group();
  const siteGroup = new THREE.Group();
  const firstFloorGroup = new THREE.Group();
  const firstInteriorGroup = new THREE.Group();
  const secondFloorGroup = new THREE.Group();
  const secondInteriorGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const foliageGroup = new THREE.Group();
  const nightLights = [];

  root.add(siteGroup, firstFloorGroup, firstInteriorGroup, secondFloorGroup, secondInteriorGroup, roofGroup, foliageGroup);
  scene.add(root);

  // ==========================================================================
  // 1. SITE PAD, STREETS, CRUSHED GRANITE WALKWAY, POOL & BREEZE-BLOCK WALL
  // ==========================================================================
  const studioPlane = new THREE.Mesh(new THREE.CircleGeometry(320, 48), new THREE.MeshStandardMaterial({ color: 0xc8c3b9, roughness: 0.98 }));
  studioPlane.rotation.x = -Math.PI / 2;
  studioPlane.position.y = -1.65;
  studioPlane.receiveShadow = true;
  siteGroup.add(studioPlane);

  siteGroup.add(box(64, 1.5, 148, mats.turfGround, 3, -0.8, 6, false, true));

  siteGroup.add(box(76, 0.25, 5.0, mats.concrete, 4, -0.62, -67, false, true));
  siteGroup.add(box(5.0, 0.25, 152, mats.concrete, 34.5, -0.62, 6, false, true));

  siteGroup.add(box(6.2, 0.18, 16.5, mats.graniteWalk, 5.2, -0.42, -58.2, false, true));
  siteGroup.add(box(8.4, 0.52, 4.2, mats.concrete, 5.2, -0.26, -51.5, true, true));

  siteGroup.add(box(24, 0.16, 3.2, mats.concrete, 21, -0.6, 17.5, false, true));
  siteGroup.add(box(24, 0.16, 3.2, mats.concrete, 21, -0.6, 25.5, false, true));
  siteGroup.add(box(24, 0.16, 3.2, mats.concrete, 21, -0.6, 38.0, false, true));
  siteGroup.add(box(24, 0.16, 3.2, mats.concrete, 21, -0.6, 43.5, false, true));

  siteGroup.add(box(15.5, 0.45, 31.0, mats.concrete, 17.8, -0.22, -23.0, false, true));

  const poolW = 8.4, poolL = 19.5, poolX = 18.2, poolZ = -24.0;
  siteGroup.add(box(poolW + 1.4, 0.56, poolL + 1.4, mats.concrete, poolX, -0.18, poolZ, false, true));
  siteGroup.add(box(poolW, 0.9, poolL, mats.poolTile, poolX, -0.52, poolZ, false, true));
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(poolW - 0.2, poolL - 0.2), mats.poolWater);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(poolX, -0.02, poolZ);
  siteGroup.add(waterMesh);

  const poolLight = new THREE.PointLight(0x3ad8c8, 0.0, 26);
  poolLight.position.set(poolX, 0.8, poolZ);
  siteGroup.add(poolLight);
  nightLights.push({ light: poolLight, nightIntensity: 2.6, dayIntensity: 0.2 });

  siteGroup.add(box(0.65, 5.0, 28.0, mats.breezeBlock, 24.8, 2.3, -23.0, true, true));
  siteGroup.add(box(0.85, 0.22, 28.4, mats.concrete, 24.8, 4.9, -23.0, true, true));

  // ==========================================================================
  // 2. FIRST FLOOR ARCHITECTURE (wy = 0.0 to 10.5 ft)
  // ==========================================================================
  firstFloorGroup.add(box(29.0, 0.6, 44.5, mats.concrete, -3.5, -0.3, -24.0, true, true));
  firstFloorGroup.add(box(21.2, 0.08, 34.5, mats.floorWood, 0.2, 0.04, -19.5, false, true));

  // Entry Foyer diagonal B&W checkerboard tile floor (strictly inside stepped North entry walls!)
  firstFloorGroup.add(box(8.8, 0.09, 14.2, mats.checkerFloor, 6.0, 0.045, -42.6, false, true));
  firstFloorGroup.add(box(8.6, 0.09, 11.2, mats.checkerFloor, -2.6, 0.045, -41.0, false, true));

  // --- A. Curved North-East Iron Ore Brick Volume (Reading Nook + Entry + Powder) ---
  // North Brick Wall (wx = +1.8..+16.8, wz = -50.1) + Smooth Curved NE Corner (R=2.5' at wx=16.8, wz=-47.6) + East Brick Return
  const brickH = 10.1;
  // Left of Entry Door (wx = 8.0..16.8) with 2 Glass Block V slots at wx=11.8 & wx=14.5
  firstFloorGroup.add(box(2.2, brickH, 1.0, mats.brick, 16.0, brickH * 0.5, -50.1));
  addFramedOpening(firstFloorGroup, { x: 14.2, y: 5.0, z: -50.1, w: 1.35, h: 10.0, mats, isGlassBlock: true });
  firstFloorGroup.add(box(1.35, brickH, 1.0, mats.brick, 12.85, brickH * 0.5, -50.1));
  addFramedOpening(firstFloorGroup, { x: 11.5, y: 5.0, z: -50.1, w: 1.35, h: 10.0, mats, isGlassBlock: true });
  firstFloorGroup.add(box(3.1, brickH, 1.0, mats.brick, 9.25, brickH * 0.5, -50.1));

  // Entry Door 100 (5' wide x 10' tall: 3' door + 2' sidelite + 2' transom) at wx = 5.2, wz = -50.1
  addFramedOpening(firstFloorGroup, { x: 5.2, y: 5.0, z: -50.1, w: 5.0, h: 10.0, mats, isArched: true, mullions: 1 });
  // Brick return right of entry door (wx = 1.9..2.7)
  firstFloorGroup.add(box(0.9, brickH, 1.0, mats.brick, 2.25, brickH * 0.5, -50.1));

  // Vertical linear LED entry sconce on North brick wall
  firstFloorGroup.add(box(0.18, 7.2, 0.22, mats.fascia, 8.9, 5.2, -50.68));
  firstFloorGroup.add(box(0.08, 6.8, 0.08, mats.ledGlow, 8.9, 5.2, -50.8));
  const entrySconceLight = new THREE.PointLight(0xffcb85, 0.8, 16);
  entrySconceLight.position.set(8.9, 5.5, -51.6);
  firstFloorGroup.add(entrySconceLight);
  nightLights.push({ light: entrySconceLight, nightIntensity: 2.2, dayIntensity: 0.35 });

  // Curved NE Brick Corner Cylinder (quarter cylinder from North to East)
  const curveCorner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.5, brickH, 24, 1, false, 0, Math.PI * 0.5),
    mats.brick
  );
  curveCorner.position.set(16.8, brickH * 0.5, -47.6);
  curveCorner.rotation.y = Math.PI * 0.5;
  curveCorner.castShadow = true;
  curveCorner.receiveShadow = true;
  firstFloorGroup.add(curveCorner);

  // East Brick Wall of Reading Nook & Powder Bath (wx = 19.0, wz = -34.5..-47.6) with 10' Glass Block V
  firstFloorGroup.add(box(1.0, brickH, 7.6, mats.brick, 18.8, brickH * 0.5, -43.8));
  addFramedOpening(firstFloorGroup, { x: 18.8, y: 5.0, z: -39.3, w: 1.35, h: 10.0, rotY: Math.PI / 2, mats, isGlassBlock: true });
  firstFloorGroup.add(box(1.0, brickH, 4.2, mats.brick, 18.8, brickH * 0.5, -36.5));
  // South return of Powder Bath
  firstFloorGroup.add(box(8.5, brickH, 0.9, mats.stucco, 15.0, brickH * 0.5, -34.6));

  // Signature Curved Dark-Charcoal Hardie Entry Canopy / Eyebrow (A3.0-1)
  // Horizontal canopy roof (wx = 1.2..21.2, wz = -34.2..-52.2, y = 10.1..11.1) + vertical drop leg at wx = 1.3
  firstFloorGroup.add(box(20.0, 1.0, 18.0, mats.fascia, 11.2, 10.6, -43.2));
  firstFloorGroup.add(box(19.6, 0.08, 17.6, mats.soffitWood, 11.2, 10.08, -43.2, false, true));
  firstFloorGroup.add(box(1.0, 10.8, 1.4, mats.fascia, 1.3, 5.4, -50.2));

  // --- B. Central Stucco Wall, Recessed Black Board & Batten Channel & 2-Story Brick Pier ---
  // Seamless off-white stucco band between curved entry leg (wx = 0.8) and black B&B channel (wx = -7.1)
  firstFloorGroup.add(box(7.9, 11.8, 1.0, mats.stucco, -3.15, 5.9, -47.0));

  // Narrow Recessed Black Vertical Board & Batten Channel (wx = -8.6..-7.1, wz = -46.7)
  // Below lower Window A (y = 0..3.0), Window A (y = 3.0..8.0), Between A & I (y = 8.0..13.7)
  firstFloorGroup.add(box(1.5, 3.0, 0.9, mats.bnb, -7.85, 1.5, -46.7));
  addFramedOpening(firstFloorGroup, { x: -7.85, y: 5.5, z: -46.7, w: 1.5, h: 5.0, mats });
  firstFloorGroup.add(box(1.5, 5.7, 0.9, mats.bnb, -7.85, 10.85, -46.7));

  // Tall 2-Story Iron Ore Stacked-Bond Brick Pier (wx = -11.2..-8.6, wz = -47.0) — Lower half in 1st floor, upper half in 2nd floor
  firstFloorGroup.add(box(2.6, 11.7, 1.3, mats.brick, -9.9, 5.85, -47.0));

  // --- C. North-West 1-Story Sloped Office & Bath 1 Wing (wx = -18.8..-11.2, wz = -25.5..-45.0) ---
  // Sloped North Office stucco wall (sloping 4:12 from y=11.5 at wx=-11.2 down to y=8.95 at wx=-18.8)
  firstFloorGroup.add(createSlopedEndWall({
    x1: -18.8, x2: -11.2, yTop1: 8.95, yTop2: 11.5, yBot: 0, z: -45.0, thickness: 0.9, mat: mats.stucco
  }));
  addFramedOpening(firstFloorGroup, { x: -15.6, y: 5.5, z: -45.05, w: 1.5, h: 5.0, mats });
  // West Office + Bath 1 wall (wx = -18.8, wz = -25.5..-45.0)
  firstFloorGroup.add(box(0.9, 9.0, 19.5, mats.stucco, -18.8, 4.5, -35.25));
  addFramedOpening(firstFloorGroup, { x: -18.85, y: 5.5, z: -36.2, w: 3.0, h: 5.0, rotY: Math.PI / 2, mats });
  addFramedOpening(firstFloorGroup, { x: -18.85, y: 7.5, z: -28.5, w: 5.0, h: 3.0, rotY: Math.PI / 2, mats });
  // South return wall of Bath 1
  firstFloorGroup.add(box(8.3, 9.5, 0.9, mats.stucco, -14.6, 4.75, -25.5));
  // 4:12 Sloped Office Shed Roof (2'-0" overhangs out to wx = -20.8 and wz = -47.0)
  firstFloorGroup.add(createSlopedRoof({
    xMin: -20.8, xMax: -10.6, zMin: -47.0, zMax: -24.5,
    yAtXMin: 8.4, yAtXMax: 11.8, thickness: 0.78,
    fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood
  }));

  // --- D. Main Living / Kitchen / Mud East & West Walls (wz = -2.0..-34.6) ---
  // East Courtyard Living Wall (wx = 11.0, wz = -16.5..-34.6) with 12'x10' Triple-Arched Steel Doors (108)
  firstFloorGroup.add(box(0.95, 11.5, 3.2, mats.stucco, 11.0, 5.75, -33.0));
  addFramedOpening(firstFloorGroup, { x: 11.0, y: 5.0, z: -25.4, w: 12.0, h: 10.0, rotY: Math.PI / 2, mats, isArched: true, mullions: 2 });
  firstFloorGroup.add(box(0.95, 1.5, 12.0, mats.stucco, 11.0, 10.75, -25.4));
  firstFloorGroup.add(box(0.95, 11.5, 3.0, mats.stucco, 11.0, 5.75, -18.0));

  // Dark Bronze Metal Pergola Trellis over Living Courtyard Doors (Slide 4)
  firstFloorGroup.add(box(4.8, 0.32, 14.4, mats.fascia, 13.6, 10.35, -25.4));
  for (let i = 0; i < 11; i++) {
    firstFloorGroup.add(box(4.5, 0.18, 0.22, mats.darkWalnut, 13.6, 10.35, -31.8 + i * 1.28));
  }

  // Curved Dining Bay (wx = 11.0..19.5, wz = -2.0..-16.5)
  const baySegs = 6;
  for (let s = 0; s < baySegs; s++) {
    const a1 = (s / baySegs) * Math.PI * 0.52;
    const a2 = ((s + 1) / baySegs) * Math.PI * 0.52;
    const am = (a1 + a2) * 0.5;
    const r = 8.4;
    const bx = 11.0 + Math.sin(am) * r;
    const bz = -10.4 + Math.cos(am) * r;
    // Knee wall below curved D windows (y = 0..3.0) + header above (y = 10.0..11.2)
    const segW = 2.6;
    const wallLow = box(0.8, 3.0, segW, mats.stucco, bx, 1.5, bz);
    wallLow.rotation.y = am;
    firstFloorGroup.add(wallLow);
    addFramedOpening(firstFloorGroup, { x: bx, y: 6.5, z: bz, w: 2.45, h: 7.0, rotY: Math.PI / 2 + am, mats });
    const wallHi = box(0.8, 1.4, segW, mats.stucco, bx, 10.7, bz);
    wallHi.rotation.y = am;
    firstFloorGroup.add(wallHi);
  }
  // Curved Dining flat roof + 2'-0" overhang
  const diningRoof = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 0.85, 24, 1, false, 0, Math.PI * 0.55), mats.fascia);
  diningRoof.position.set(11.0, 11.3, -10.4);
  diningRoof.castShadow = true;
  firstFloorGroup.add(diningRoof);

  // West Living & Mud Wall (wx = -10.6, wz = -2.0..-25.5) with 10' Fixed Slot E & Mud Door 111
  firstFloorGroup.add(box(0.95, 11.5, 23.5, mats.stucco, -10.6, 5.75, -13.75));
  addFramedOpening(firstFloorGroup, { x: -10.65, y: 5.0, z: -21.2, w: 3.0, h: 10.0, rotY: Math.PI / 2, mats });
  addFramedOpening(firstFloorGroup, { x: -10.65, y: 5.0, z: -4.2, w: 2.6, h: 8.5, rotY: Math.PI / 2, mats });

  // South Mud Room Partition Wall with 12'x2' Glass Block Transom U into Screened Patio
  firstFloorGroup.add(box(21.6, 8.0, 0.9, mats.stucco, 0.2, 4.0, -2.0));
  addFramedOpening(firstFloorGroup, { x: -1.5, y: 9.0, z: -2.0, w: 12.0, h: 2.0, mats, isGlassBlock: true });

  // --- E. Screened Patio, 2-Car Garage & Open Carport (wz = -2.0..+47.0) ---
  // Screened Patio (wz = -2.0..+8.5): East & West dark architectural screen panels + Patio hearth
  firstFloorGroup.add(box(22.0, 0.5, 10.5, mats.concrete, 0.2, -0.25, 3.25));
  firstFloorGroup.add(box(0.15, 9.5, 10.2, mats.screenMesh, 10.9, 4.75, 3.25, false, false));
  firstFloorGroup.add(box(0.15, 9.5, 10.2, mats.screenMesh, -10.5, 4.75, 3.25, false, false));

  // 2-Car Garage (wz = +8.5..+33.0, wx = -10.6..+11.0, height = 9.8')
  firstFloorGroup.add(box(21.6, 9.8, 24.5, mats.stucco, 0.2, 4.9, 20.75));
  // 16' x 8' Flush Modern Garage Door on East side (wx = 11.05, wz = 20.75)
  firstFloorGroup.add(box(0.3, 8.0, 16.0, mats.darkWalnut, 11.05, 4.0, 20.75));

  // Flat 1/4:12 Roof over Screened Patio + Garage + Carport (wz = -2.0..+47.5, 2'-0" overhangs)
  firstFloorGroup.add(box(25.6, 0.95, 50.0, mats.fascia, 0.2, 10.25, 22.8));
  firstFloorGroup.add(box(25.2, 0.08, 49.6, mats.soffitWood, 0.2, 9.74, 22.8, false, true));

  // Open Carport Steel Posts (wz = 33.0..47.0)
  for (const px of [-9.8, 10.2]) {
    for (const pz of [39.5, 46.2]) {
      firstFloorGroup.add(box(0.55, 9.8, 0.55, mats.fascia, px, 4.9, pz));
    }
  }

  // --- F. Detached Rear ADU (wy = -1.5..+10.5', wz = +47.0..+65.4', wx = -19.2..+13.3') ---
  firstFloorGroup.add(box(32.5, 0.6, 18.4, mats.concrete, -2.95, -1.8, 56.2));
  firstFloorGroup.add(box(31.8, 0.08, 17.8, mats.floorWood, -2.95, -1.46, 56.2, false, true));
  // ADU East Iron Ore Brick Wall (wx = +13.3) with two 10' Glass Block V strips & Door 300
  firstFloorGroup.add(box(1.0, 11.6, 18.4, mats.brick, 12.8, 4.3, 56.2));
  addFramedOpening(firstFloorGroup, { x: 13.32, y: 3.5, z: 61.5, w: 1.35, h: 10.0, rotY: Math.PI / 2, mats, isGlassBlock: true });
  addFramedOpening(firstFloorGroup, { x: 13.32, y: 3.5, z: 58.6, w: 1.35, h: 10.0, rotY: Math.PI / 2, mats, isGlassBlock: true });
  addFramedOpening(firstFloorGroup, { x: 11.2, y: 3.5, z: 50.2, w: 3.0, h: 9.0, rotY: Math.PI / 2, mats });
  // ADU North, West & South Stucco Walls
  firstFloorGroup.add(box(31.5, 11.8, 0.9, mats.stucco, -3.4, 4.4, 47.4));
  firstFloorGroup.add(box(0.9, 10.8, 18.4, mats.stucco, -18.8, 3.9, 56.2));
  addFramedOpening(firstFloorGroup, { x: -18.85, y: 5.5, z: 50.5, w: 5.5, h: 2.0, rotY: Math.PI / 2, mats });
  addFramedOpening(firstFloorGroup, { x: -18.85, y: 4.0, z: 56.5, w: 3.0, h: 5.0, rotY: Math.PI / 2, mats });
  addFramedOpening(firstFloorGroup, { x: -18.85, y: 4.0, z: 61.8, w: 3.0, h: 5.0, rotY: Math.PI / 2, mats });
  firstFloorGroup.add(box(31.5, 9.8, 0.9, mats.stucco, -3.4, 3.4, 65.0));
  addFramedOpening(firstFloorGroup, { x: -16.0, y: 3.5, z: 65.05, w: 1.5, h: 10.0, mats });
  addFramedOpening(firstFloorGroup, { x: -8.5, y: 3.5, z: 65.05, w: 1.5, h: 10.0, mats });
  addFramedOpening(firstFloorGroup, { x: 3.5, y: 3.5, z: 65.05, w: 8.5, h: 9.0, mats, mullions: 2 });

  // ADU 2:12 Sloped Shed Roof (High on North wz=45.4 at y=11.0, sloping down to South wz=67.4 at y=7.4)
  const aduRoof = new THREE.Group();
  const aduSlab = box(36.5, 0.85, 22.4, mats.fascia, -2.95, 9.4, 56.4);
  aduSlab.rotation.x = Math.atan2(3.6, 22.4);
  aduRoof.add(aduSlab);
  const aduSof = box(36.1, 0.08, 22.0, mats.soffitWood, -2.95, 8.95, 56.4, false, true);
  aduSof.rotation.x = Math.atan2(3.6, 22.4);
  aduRoof.add(aduSof);
  firstFloorGroup.add(aduRoof);

  // ==========================================================================
  // 3. FIRST FLOOR 3D INTERIORS (Entry, Reading Nook, Living, Kitchen, Dining, Office)
  // ==========================================================================
  // Entry Curved Plaster Stair Wall + Bamboo Stair Treads + Walnut Shoe Bench + Fluted Walnut Arch Wall
  firstInteriorGroup.add(box(0.7, 10.0, 12.5, mats.stuccoInterior, 7.6, 5.0, -42.5));
  // Fluted Charcoal-Walnut Feature Wall & Deep Rounded Archway into Reading Nook (wx = 8.0, wz = -43.0)
  firstInteriorGroup.add(box(1.8, 10.0, 4.2, mats.darkWalnut, 8.2, 5.0, -48.0));
  firstInteriorGroup.add(box(1.8, 2.0, 3.6, mats.darkWalnut, 8.2, 9.0, -44.1)); // 8' arch header
  firstInteriorGroup.add(box(1.8, 10.0, 4.0, mats.darkWalnut, 8.2, 5.0, -40.3));
  // Warm LED arch grazing strip
  firstInteriorGroup.add(box(1.6, 0.08, 3.2, mats.ledGlow, 8.2, 7.98, -44.1, false, false));

  // Sculpted Curved Staircase rising South-to-North along wx = 5.6..7.2 + Walnut Shoe-Storage Bench
  for (let st = 0; st < 13; st++) {
    const sy = 0.45 + st * 0.88;
    const sz = -37.2 - st * 0.86;
    firstInteriorGroup.add(box(3.4, 0.22, 0.95, mats.soffitWood, 5.8, sy, sz));
  }
  firstInteriorGroup.add(box(0.55, 4.8, 9.2, mats.stuccoInterior, 4.0, 2.4, -41.5)); // Sculpted stair parapet
  firstInteriorGroup.add(box(1.5, 1.85, 6.4, mats.darkWalnut, 3.0, 0.92, -41.5)); // Walnut shoe-storage bench
  // Entry crystal chandelier + warm point light
  const chandelier = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), mats.ledGlow);
  chandelier.position.set(2.2, 8.9, -44.5);
  firstInteriorGroup.add(chandelier);
  const entryIntLight = new THREE.PointLight(0xffe4bc, 1.35, 24);
  entryIntLight.position.set(2.2, 8.4, -44.5);
  firstInteriorGroup.add(entryIntLight);

  // Opposing Deep Archway into Downstairs Study / Office (wx = -7.2, wz = -41.5)
  firstInteriorGroup.add(box(2.4, 10.0, 4.8, mats.stuccoInterior, -7.2, 5.0, -44.8));
  firstInteriorGroup.add(box(2.4, 2.0, 3.4, mats.darkWalnut, -7.2, 9.0, -40.8));
  firstInteriorGroup.add(box(2.4, 10.0, 4.5, mats.stuccoInterior, -7.2, 5.0, -36.8));

  // Reading Nook Interior: Moody dark walls, full-height walnut bookcases, floating window bench & linear hearth
  firstInteriorGroup.add(box(0.3, 9.8, 11.0, mats.moodyWall, 18.2, 4.9, -43.5));
  firstInteriorGroup.add(box(1.1, 9.4, 8.2, mats.warmWalnut, 9.8, 4.7, -42.5)); // Full-height collectible shelves
  firstInteriorGroup.add(box(5.8, 0.45, 1.8, mats.warmWalnut, 14.2, 1.55, -48.6)); // Floating glass-block bench
  firstInteriorGroup.add(box(4.2, 0.9, 0.35, mats.ledGlow, 14.0, 2.2, -35.3)); // Linear electric fireplace

  // Study / Office Interior: Floating Basalt Concrete desk + live-edge walnut upper shelves
  firstInteriorGroup.add(box(2.4, 0.22, 8.5, mats.infinitiBlack, -17.1, 2.55, -40.2));
  firstInteriorGroup.add(box(0.95, 0.14, 5.0, mats.warmWalnut, -17.8, 5.2, -40.2));
  firstInteriorGroup.add(box(0.95, 0.14, 5.0, mats.warmWalnut, -17.8, 6.6, -40.2));

  // Living Room Interior: 10' Arched Steel Entry Partition (wz = -34.6) + Fireplace + Pit Sofa + Eames Lounge
  addFramedOpening(firstInteriorGroup, { x: 2.2, y: 5.0, z: -34.6, w: 7.5, h: 10.0, mats, isArched: true, mullions: 2 });
  // Fireplace plaster breast + recessed walnut library on North-West Living wall
  firstInteriorGroup.add(box(1.6, 10.0, 5.8, mats.stuccoInterior, -9.4, 5.0, -28.0));
  firstInteriorGroup.add(box(1.4, 9.2, 4.8, mats.warmWalnut, -9.5, 4.6, -32.8));
  // Modular Pit Sofa + Eames Lounge Pair
  firstInteriorGroup.add(box(7.8, 1.4, 6.8, mats.upholstery, 0.6, 0.7, -25.5));
  firstInteriorGroup.add(box(7.8, 2.6, 1.2, mats.upholstery, 0.6, 1.3, -28.5));
  firstInteriorGroup.add(box(2.6, 2.4, 2.6, mats.darkWalnut, 6.8, 1.2, -21.8)); // Lounge chair

  // Kitchen & Avocatus Waterfall Island + Black-Stained Walnut Cabinetry
  // West Tall Appliance & Cooktop Run (wx = -9.2, wz = -6.0..-17.5)
  firstInteriorGroup.add(box(2.3, 9.6, 11.5, mats.darkWalnut, -9.2, 4.8, -11.8));
  // Avocatus Forest-Green Quartzite Waterfall Island (10'-4" long x 4'-2" wide at wx = -1.2, wz = -11.5)
  firstInteriorGroup.add(box(4.0, 2.95, 9.8, mats.bnb, -1.2, 1.48, -11.5)); // Micro-reeded tambour island base
  firstInteriorGroup.add(box(4.4, 0.24, 10.4, mats.avocatus, -1.0, 3.05, -11.5)); // Avocatus slab top
  firstInteriorGroup.add(box(4.4, 3.05, 0.24, mats.avocatus, -1.0, 1.52, -16.6)); // Waterfall drop leg
  // 84" Linear LED Island Bar Pendant
  firstInteriorGroup.add(box(0.22, 0.14, 7.0, mats.ledGlow, -1.0, 7.4, -11.5));
  const kitLight = new THREE.PointLight(0xffe2b5, 1.5, 26);
  kitLight.position.set(-0.5, 7.2, -11.5);
  firstInteriorGroup.add(kitLight);

  // Curved Dining Banquette & Contoured Dark Wenge Table (wx = 13.5, wz = -9.5)
  const banq = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 1.65, 20, 1, false, 0, Math.PI * 0.55), mats.upholstery);
  banq.position.set(11.0, 0.82, -10.4);
  firstInteriorGroup.add(banq);
  const wengeTable = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.18, 24), mats.darkWalnut);
  wengeTable.scale.set(1.0, 1.0, 1.45);
  wengeTable.position.set(13.6, 2.55, -8.2);
  firstInteriorGroup.add(wengeTable);
  firstInteriorGroup.add(box(0.7, 2.5, 0.7, mats.darkWalnut, 13.6, 1.25, -8.2));

  // ==========================================================================
  // 4. SECOND FLOOR ARCHITECTURE (wy = 11.69 ft up to sloped 4:12 roof)
  //    Main 2nd-story footprint: wx = -10.6..+11.0 (21.6' wide), wz = +10.8..-47.0 (57.8' long)
  //    4:12 Roof Slope along X: yRoof(wx) = 21.8 + (wx + 10.6) * (4/12) -> 21.8' at West (-10.6) to 29.0' at East (+11.0)
  // ==========================================================================
  const y2 = 11.69;
  const yRoofAt = (wx) => 20.8 + (wx + 10.6) * (4.0 / 12.0);

  // 2nd Floor Slab
  secondFloorGroup.add(box(21.6, 0.85, 57.8, mats.stucco, 0.2, y2 - 0.42, -18.1));
  secondFloorGroup.add(box(21.0, 0.08, 57.0, mats.floorWood, 0.2, y2 + 0.04, -18.1, false, true));

  // North 2nd-Floor Sloped Stucco Gable Wall (wx = -7.1..+11.0, wz = -47.0) with twin I windows (1.5'x6')
  secondFloorGroup.add(createSlopedEndWall({
    x1: -7.1, x2: 11.0, yTop1: yRoofAt(-7.1), yTop2: yRoofAt(11.0), yBot: y2, z: -47.0, thickness: 0.95, mat: mats.stucco
  }));
  addFramedOpening(secondFloorGroup, { x: 8.0, y: y2 + 5.5, z: -47.05, w: 1.5, h: 6.0, mats });
  addFramedOpening(secondFloorGroup, { x: 5.9, y: y2 + 5.5, z: -47.05, w: 1.5, h: 6.0, mats });

  // Upper half of North Recessed Black Board & Batten Channel (wx = -8.6..-7.1) + Upper Window I
  addFramedOpening(secondFloorGroup, { x: -7.85, y: y2 + 5.0, z: -46.7, w: 1.5, h: 6.0, mats });
  secondFloorGroup.add(createSlopedEndWall({
    x1: -8.6, x2: -7.1, yTop1: yRoofAt(-8.6), yTop2: yRoofAt(-7.1), yBot: y2 + 8.0, z: -46.7, thickness: 0.9, mat: mats.bnb
  }));

  // Upper half of 2-Story Iron Ore Brick Pier (wx = -11.2..-8.6, wz = -47.0)
  secondFloorGroup.add(createSlopedEndWall({
    x1: -11.2, x2: -8.6, yTop1: yRoofAt(-11.2), yTop2: yRoofAt(-8.6), yBot: y2, z: -47.0, thickness: 1.3, mat: mats.brick
  }));

  // East Courtyard Cantilevered Matte-Black Vertical Board & Batten Band (wx = +11.2, wz = +10.8..-47.0)
  const eastH = yRoofAt(11.0) - y2;
  secondFloorGroup.add(box(1.1, eastH, 57.8, mats.bnb, 11.1, y2 + eastH * 0.5, -18.1));
  // East 2nd-floor windows: J (3x9), K (4x3), L (10x3 panoramic), K (4x3), M (3x9), M (3x9)
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 6.5, z: -41.5, w: 3.0, h: 9.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 7.5, z: -33.5, w: 4.0, h: 3.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 7.5, z: -24.0, w: 10.0, h: 3.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 7.5, z: -14.2, w: 4.0, h: 3.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 6.5, z: -3.0, w: 3.0, h: 9.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: 11.18, y: y2 + 6.5, z: 5.8, w: 3.0, h: 9.0, rotY: Math.PI / 2, mats });

  // South 2nd-Floor Sloped Wall (Board & Batten + Stucco + 9'x6' 3-Panel Slider N)
  secondFloorGroup.add(createSlopedEndWall({
    x1: -10.6, x2: 11.0, yTop1: yRoofAt(-10.6), yTop2: yRoofAt(11.0), yBot: y2, z: 10.8, thickness: 0.95, mat: mats.bnb
  }));
  addFramedOpening(secondFloorGroup, { x: 2.8, y: y2 + 5.5, z: 10.85, w: 9.0, h: 6.0, mats, mullions: 2 });

  // West 2nd-Floor Wall (wx = -10.6, height = 9.15') with I, S, R, Q, P & Awning Clerestory O
  const westH = yRoofAt(-10.6) - y2;
  secondFloorGroup.add(box(0.95, westH, 57.8, mats.stucco, -10.6, y2 + westH * 0.5, -18.1));
  addFramedOpening(secondFloorGroup, { x: -10.68, y: y2 + 5.2, z: -44.2, w: 1.5, h: 6.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: -10.68, y: y2 + 5.0, z: -32.0, w: 3.0, h: 6.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: -10.68, y: y2 + 6.2, z: -24.5, w: 5.0, h: 3.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: -10.68, y: y2 + 6.2, z: -15.5, w: 7.2, h: 3.0, rotY: Math.PI / 2, mats });
  addFramedOpening(secondFloorGroup, { x: -10.68, y: y2 + 7.4, z: 1.4, w: 9.0, h: 2.0, rotY: Math.PI / 2, mats });

  // ==========================================================================
  // 5. SECOND FLOOR 3D INTERIORS (Game Room, Poster Hallway, Primary Bath & Suite)
  // ==========================================================================
  // Gallery Hallway Partition Wall (wx = 6.2, wz = -10..-34) with Framed Concert Posters & LED Ledge
  secondInteriorGroup.add(box(0.45, 9.2, 26.0, mats.moodyWall, 5.8, y2 + 4.6, -21.0));
  for (let p = 0; p < 5; p++) {
    secondInteriorGroup.add(box(0.12, 2.8, 2.0, mats.upholstery, 6.1, y2 + 5.4, -29.0 + p * 3.8));
  }
  // Game Room (North 2nd Fl: wz = -34..-46): Tambour wainscot, LED uplight ledge, media credenza & lounge sofa
  secondInteriorGroup.add(box(18.0, 3.4, 0.35, mats.bnb, 0.5, y2 + 1.7, -33.5));
  secondInteriorGroup.add(box(17.6, 0.08, 0.12, mats.ledGlow, 0.5, y2 + 3.45, -33.6));
  secondInteriorGroup.add(box(2.0, 2.1, 8.2, mats.darkWalnut, -8.8, y2 + 1.05, -40.5));
  secondInteriorGroup.add(box(5.2, 1.5, 3.0, mats.warmWalnut, 1.5, y2 + 0.75, -41.0));
  const gameLight = new THREE.PointLight(0xffdca8, 1.25, 22);
  gameLight.position.set(0.5, y2 + 8.5, -40.0);
  secondInteriorGroup.add(gameLight);

  // Primary Bath (wx = -10..-2, wz = -8..-20): Floating Walnut Double Vanity + Toe-kick LED + Clawfoot Tub
  secondInteriorGroup.add(box(2.1, 2.2, 8.4, mats.warmWalnut, -9.0, y2 + 1.5, -14.0));
  secondInteriorGroup.add(box(2.25, 0.18, 8.6, mats.infinitiBlack, -9.0, y2 + 2.68, -14.0));
  secondInteriorGroup.add(box(0.15, 0.1, 8.0, mats.ledGlow, -7.9, y2 + 0.25, -14.0));
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.25, 2.1, 24), mats.stuccoInterior);
  tub.scale.set(1.0, 1.0, 1.85);
  tub.position.set(-5.2, y2 + 1.05, -18.2);
  secondInteriorGroup.add(tub);
  // Primary Bedroom South Suite Bed
  secondInteriorGroup.add(box(6.8, 1.8, 7.2, mats.upholstery, 2.2, y2 + 0.9, 3.2));
  const primLight = new THREE.PointLight(0xffe4bc, 1.25, 22);
  primLight.position.set(-4.5, y2 + 8.5, -13.5);
  secondInteriorGroup.add(primLight);

  // ==========================================================================
  // 6. MAIN 4:12 SHED ROOF WITH 2'-0" OVERHANGS & SKYLIGHT T
  // ==========================================================================
  roofGroup.add(createSlopedRoof({
    xMin: -12.6, xMax: 13.0, zMin: -49.0, zMax: 12.8,
    yAtXMin: yRoofAt(-12.6) + 0.4, yAtXMax: yRoofAt(13.0) + 0.4,
    thickness: 0.92, fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood
  }));

  // Low-profile Skylight T on West slope (wx = -1.5, wz = -13.5)
  const skyFrame = box(5.9, 0.36, 2.1, mats.glassClear, -1.5, yRoofAt(-1.5) + 0.95, -13.5);
  skyFrame.rotation.z = Math.atan2(4, 12);
  roofGroup.add(skyFrame);

  // ==========================================================================
  // 7. OPTIONAL HERITAGE PECAN CANOPY (Toggleable — Off by default or sheer)
  // ==========================================================================
  const pecanCoords = [
    [-23.0, -9.4, 30],
    [-23.0, -17.3, 31],
    [-23.0, -56.7, 26],
    [-13.9, -58.7, 28],
  ];
  for (const [px, pz, ph] of pecanCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 11, 10), mats.foliageTrunk);
    trunk.position.set(px, 4.8, pz);
    trunk.castShadow = true;
    foliageGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(9.2, 2), mats.foliageCanopy);
    crown.scale.set(1.15, 0.72, 1.15);
    crown.position.set(px, ph * 0.62, pz);
    crown.castShadow = true;
    foliageGroup.add(crown);
  }
  foliageGroup.visible = false; // Clean pure architecture by default (user toggleable!)

  return {
    root,
    siteGroup,
    firstFloorGroup,
    firstInteriorGroup,
    secondFloorGroup,
    secondInteriorGroup,
    roofGroup,
    foliageGroup,
    waterMesh,
    nightLights,
    mats,
  };
}
