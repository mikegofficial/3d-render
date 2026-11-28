/* ==========================================================================
   CAD-Exact Full-Floorplan 3D Architectural Builder (v3 — 10.06.26 CD Set)
   Scale: 1.0 Three.js unit = 1.0 architectural foot (18.0 Master SVG units = 1'-0")
   Coordinate Convention (Right-Handed, Zero Reflection):
     wx =  (y_svg - 720.0) / 18.0   (+X = East Pool Courtyard, -X = West Driveway)
     wz = -(x_svg - 1350.0) / 18.0  (-Z = North Street Front,  +Z = South Rear ADU)
     wy =  Elevation above 1st Fl   (0.0 = 1st Fl, -1.5 = ADU, +11.69 = 2nd Fl)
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
  const texLoader = new THREE.TextureLoader();

  const planFirstTex = texLoader.load("assets/plan-first.png?v=3");
  planFirstTex.colorSpace = THREE.SRGBColorSpace;
  planFirstTex.anisotropy = 16;

  const planSecondTex = texLoader.load("assets/plan-second.png?v=3");
  planSecondTex.colorSpace = THREE.SRGBColorSpace;
  planSecondTex.anisotropy = 16;

  // 1. Iron Ore Velour Vertical Stacked-Bond Brick
  const brickColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#261d1b";
    ctx.fillRect(0, 0, w, h);
    const cols = 16, rows = 8;
    const cw = w / cols, rh = h / rows;
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = rand();
        ctx.fillStyle = `rgb(${Math.round(74 + v * 24)},${Math.round(54 + v * 17)},${Math.round(50 + v * 18)})`;
        ctx.fillRect(c * cw + 1.5, r * rh + 1.8, cw - 3.0, rh - 3.6);
      }
    }
  }, 0.22, 0.14);

  // 2. Subtle Plaster / Stucco Bump
  const stuccoBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const g = 118 + ((i * 37) % 22);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
    }
  }, 0.35, 0.35, false);

  // 3. Board & Batten Vertical Rib Bump
  const bnbBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#606060";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f2f2f2";
    const step = w / 8;
    for (let i = 0; i < 8; i++) ctx.fillRect(i * step, 0, 5, h);
  }, 0.25, 0.25, false);

  // 4. Warm Oak Plank Flooring & Wood Soffit
  const woodColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#a97e54";
    ctx.fillRect(0, 0, w, h);
    const planks = 8, ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const shade = (p % 3) * 8 - 6;
      ctx.fillStyle = `rgb(${172 + shade},${130 + shade},${88 + shade})`;
      ctx.fillRect(0, p * ph, w, ph - 1.5);
      ctx.fillStyle = "rgba(65,40,18,0.25)";
      ctx.fillRect(0, (p + 1) * ph - 1.5, w, 1.5);
    }
  }, 0.22, 0.22);

  // 5. Q19 Doric Vertically-Fluted Glass Block
  const glassBlockTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d9ebf4";
    ctx.fillRect(0, 0, w, h);
    const cols = 2, rows = 12;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * cw, y0 = r * rh;
        for (let f = 0; f < 6; f++) {
          ctx.fillStyle = f % 2 === 0 ? "rgba(255,255,255,0.62)" : "rgba(120,160,184,0.36)";
          ctx.fillRect(x0 + 4 + f * ((cw - 8) / 6), y0 + 3, (cw - 8) / 6, rh - 6);
        }
        ctx.strokeStyle = "rgba(88,108,122,0.75)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, cw - 3, rh - 3);
      }
    }
  }, 1, 1);

  // 6. Posa Breeze-Block Alpha
  const breezeAlpha = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const cols = 4, rows = 4;
    const cw = w / cols, rh = h / rows;
    ctx.fillStyle = "#000000";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cw + 8, r * rh + 8, cw - 16, rh - 16);
      }
    }
  }, 4.5, 1.2, false);

  // 7. Dragon-Scale Pool Waterline Tile
  const dragonTile = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#116862";
    ctx.fillRect(0, 0, w, h);
    const r = 20;
    for (let row = 0; row < 15; row++) {
      for (let col = -1; col < 9; col++) {
        const cx = col * r * 1.65 + (row % 2 ? r * 0.82 : 0);
        const cy = row * r * 0.95;
        ctx.fillStyle = (row + col) % 2 === 0 ? "#198b82" : "#137169";
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.78, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.78, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, 3, 1.5);

  const waterRippleBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const v = Math.round(128 + 52 * Math.sin(x * 0.09) * Math.cos(y * 0.09));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
  }, 3, 3, false);

  // 8. Avocatus Quartzite Countertop
  const avocatusTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1e3c2d");
    g.addColorStop(0.5, "#2f5944");
    g.addColorStop(1, "#1a3326");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(224, 198, 142, 0.55)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(14, h * 0.8);
    ctx.bezierCurveTo(w * 0.35, h * 0.16, w * 0.62, h * 0.84, w * 0.95, h * 0.24);
    ctx.stroke();
  }, 1, 1);

  return {
    planFirst: new THREE.MeshStandardMaterial({
      map: planFirstTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
    planSecond: new THREE.MeshStandardMaterial({
      map: planSecondTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
    wallArch: new THREE.MeshStandardMaterial({
      color: 0xf4f0e7,
      bumpMap: stuccoBump,
      bumpScale: 0.01,
      roughness: 0.86,
      metalness: 0.0,
    }),
    wallCap: new THREE.MeshStandardMaterial({
      color: 0xded8cb,
      roughness: 0.9,
      metalness: 0.0,
    }),
    stucco: new THREE.MeshStandardMaterial({
      color: 0xf3efe6,
      bumpMap: stuccoBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.0,
    }),
    brick: new THREE.MeshStandardMaterial({
      map: brickColor,
      roughness: 0.82,
      metalness: 0.04,
    }),
    bnbEcru: new THREE.MeshStandardMaterial({
      color: 0xede8dd,
      bumpMap: bnbBump,
      bumpScale: 0.06,
      roughness: 0.78,
      metalness: 0.02,
    }),
    bnbBlack: new THREE.MeshStandardMaterial({
      color: 0x22252a,
      bumpMap: bnbBump,
      bumpScale: 0.06,
      roughness: 0.72,
      metalness: 0.08,
    }),
    fascia: new THREE.MeshStandardMaterial({
      color: 0x25282d,
      roughness: 0.52,
      metalness: 0.22,
    }),
    windowFrame: new THREE.MeshStandardMaterial({
      color: 0x202328,
      roughness: 0.45,
      metalness: 0.28,
    }),
    doorWood: new THREE.MeshStandardMaterial({
      color: 0x8b623f,
      roughness: 0.62,
      metalness: 0.04,
    }),
    doorPocket: new THREE.MeshStandardMaterial({
      color: 0x734f32,
      roughness: 0.58,
      metalness: 0.05,
    }),
    doorFrame: new THREE.MeshStandardMaterial({
      color: 0x3b3835,
      roughness: 0.65,
      metalness: 0.1,
    }),
    roofMetal: new THREE.MeshStandardMaterial({
      color: 0x30343b,
      roughness: 0.48,
      metalness: 0.32,
    }),
    soffitWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.68,
      metalness: 0.02,
    }),
    floorWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.64,
      metalness: 0.03,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0xdff0fa,
      transparent: true,
      opacity: 0.3,
      roughness: 0.06,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassTransom: new THREE.MeshPhysicalMaterial({
      color: 0xe6f4fc,
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassBlock: new THREE.MeshStandardMaterial({
      map: glassBlockTex,
      transparent: true,
      opacity: 0.84,
      roughness: 0.22,
      metalness: 0.05,
      emissive: new THREE.Color(0xdbeeff),
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
    breezeBlock: new THREE.MeshStandardMaterial({
      color: 0xe0dad0,
      alphaMap: breezeAlpha,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.88,
    }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x1fc5bc,
      emissive: new THREE.Color(0x0b5854),
      emissiveIntensity: 0.34,
      bumpMap: waterRippleBump,
      bumpScale: 0.035,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
    }),
    dragonScale: new THREE.MeshStandardMaterial({
      map: dragonTile,
      roughness: 0.25,
      metalness: 0.08,
    }),
    applianceWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f5f7,
      roughness: 0.32,
      metalness: 0.16,
    }),
    applianceDark: new THREE.MeshStandardMaterial({
      color: 0x2c3036,
      roughness: 0.35,
      metalness: 0.35,
    }),
    porcelain: new THREE.MeshStandardMaterial({
      color: 0xf8f7f4,
      roughness: 0.22,
      metalness: 0.04,
    }),
    chromeRod: new THREE.MeshStandardMaterial({
      color: 0xcfd5dc,
      roughness: 0.24,
      metalness: 0.78,
    }),
    closetShelf: new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.72,
      metalness: 0.02,
    }),
    garmentMuted: new THREE.MeshStandardMaterial({
      color: 0xb7b2a8,
      roughness: 0.88,
      metalness: 0.0,
    }),
    avocatus: new THREE.MeshStandardMaterial({
      map: avocatusTex,
      roughness: 0.35,
      metalness: 0.06,
    }),
    darkWalnut: new THREE.MeshStandardMaterial({
      color: 0x3b2d26,
      roughness: 0.68,
      metalness: 0.04,
    }),
    warmWalnut: new THREE.MeshStandardMaterial({
      color: 0x7a5436,
      roughness: 0.64,
      metalness: 0.04,
    }),
    upholsteryCream: new THREE.MeshStandardMaterial({
      color: 0xe3ddd1,
      roughness: 0.9,
    }),
    cryptonTeal: new THREE.MeshStandardMaterial({
      color: 0x273b41,
      roughness: 0.85,
    }),
    infinitiBlack: new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.34,
      metalness: 0.12,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xd9d5cc,
      roughness: 0.9,
    }),
    gravel: new THREE.MeshStandardMaterial({
      color: 0x89857d,
      roughness: 0.95,
    }),
    lawn: new THREE.MeshStandardMaterial({
      color: 0xbec5b2,
      roughness: 0.96,
    }),
    screenMesh: new THREE.MeshStandardMaterial({
      color: 0x26292e,
      transparent: true,
      opacity: 0.22,
      roughness: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    ledGlow: new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      emissive: new THREE.Color(0xffdfad),
      emissiveIntensity: 1.3,
      roughness: 0.25,
    }),
    foliageTrunk: new THREE.MeshStandardMaterial({ color: 0x524134, roughness: 0.94 }),
    foliageCanopy: new THREE.MeshStandardMaterial({ color: 0x5c7352, roughness: 0.88 }),
  };
}

function box(w, h, d, mat, x, y, z, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/**
 * Extrudes a 2D polygon { outer: [[wx, wz], ...], holes: [[[wx, wz], ...]] }
 * cleanly along +Y with ZERO mirror flip:
 *   Shape uses (u = wx, v = -wz), then rotateX(-PI/2) maps (u, v, z_ext) -> (wx, +z_ext, wz)!
 */
function buildHorizontalPolygonExtrusion(polyDict, depth, yBot, mat, topHeightFn = null) {
  const toVec2 = (ring) => ring.map(([wx, wz]) => new THREE.Vector2(wx, -wz));
  const outerPts = toVec2(polyDict.outer);
  if (THREE.ShapeUtils.isClockWise(outerPts)) outerPts.reverse();

  const shape = new THREE.Shape(outerPts);
  for (const hRing of polyDict.holes || []) {
    const hPts = toVec2(hRing);
    if (!THREE.ShapeUtils.isClockWise(hPts)) hPts.reverse();
    shape.holes.push(new THREE.Path(hPts));
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const baseY = new Float32Array(pos.count);
  const fullTopY = new Float32Array(pos.count);
  const isTop = new Uint8Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i); // 0.0 at bottom, 1.0 at top
    const wz = pos.getZ(i);
    const fullH = topHeightFn ? topHeightFn(wx, wz) : depth;
    baseY[i] = yBot;
    fullTopY[i] = yBot + fullH;
    if (wy > 0.5) {
      isTop[i] = 1;
      pos.setY(i, yBot + fullH);
    } else {
      isTop[i] = 0;
      pos.setY(i, yBot);
    }
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.wallMorph = { baseY, fullTopY, isTop };
  return mesh;
}

/**
 * Builds a flat 2D ShapeGeometry cap on the floor slab with exact Master SVG planar UVs
 * so assets/plan-first.png and assets/plan-second.png map 1:1 to sub-millimeter precision!
 */
function buildAlignedBlueprintSlabOverlay(polyDict, yLevel, uvCfg, mat, xOrigin = 1350.0, yOrigin = 720.0, scale = 18.0) {
  const toVec2 = (ring) => ring.map(([wx, wz]) => new THREE.Vector2(wx, -wz));
  const outerPts = toVec2(polyDict.outer);
  if (THREE.ShapeUtils.isClockWise(outerPts)) outerPts.reverse();

  const shape = new THREE.Shape(outerPts);
  for (const hRing of polyDict.holes || []) {
    const hPts = toVec2(hRing);
    if (!THREE.ShapeUtils.isClockWise(hPts)) hPts.reverse();
    shape.holes.push(new THREE.Path(hPts));
  }

  const geo = new THREE.ShapeGeometry(shape, 8);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yLevel, 0);

  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    const sx = xOrigin - wz * scale;
    const sy = yOrigin + wx * scale;
    uvs[i * 2] = (sx - uvCfg.vx) / uvCfg.vw;
    uvs[i * 2 + 1] = 1.0 - (sy - uvCfg.vy) / uvCfg.vh;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper to create a scalable vertical wall segment between (x1, z1) and (x2, z2)
 * from yBot to yTop, registered with wallMorph / headerMorph so cutaway height slider works cleanly!
 */
function createSegmentWall(x1, z1, x2, z2, thick, yBot, yTop, mat, floorBaseY, isHeader = false) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.05 || yTop - yBot < 0.05) return null;

  const geo = new THREE.BoxGeometry(len, 1.0, thick);
  const pos = geo.attributes.position;
  const baseY = new Float32Array(pos.count);
  const fullTopY = new Float32Array(pos.count);
  const isTop = new Uint8Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    baseY[i] = yBot;
    fullTopY[i] = yTop;
    if (py > 0) {
      isTop[i] = 1;
      pos.setY(i, yTop);
    } else {
      isTop[i] = 0;
      pos.setY(i, yBot);
    }
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.segmentMorph = { floorBaseY, yBot, yTop, baseY, fullTopY, isTop, isHeader };
  return mesh;
}

function createSlopedRoof({ xMin, xMax, zMin, zMax, yAtXMin, yAtXMax, thickness, fasciaMat, roofMat, soffitMat }) {
  const g = new THREE.Group();
  const dx = xMax - xMin;
  const dy = yAtXMax - yAtXMin;
  const slopeLen = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const cx = (xMin + xMax) * 0.5;
  const cy = (yAtXMin + yAtXMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;
  const zLen = zMax - zMin;

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, thickness, zLen), fasciaMat);
  fascia.position.set(cx, cy, cz);
  fascia.rotation.z = angle;
  fascia.castShadow = true;
  g.add(fascia);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.08, 0.08, zLen + 0.08), roofMat);
  cap.position.set(cx, cy + (thickness * 0.5 + 0.04) * Math.cos(angle), cz);
  cap.rotation.z = angle;
  g.add(cap);

  const soffit = new THREE.Mesh(new THREE.BoxGeometry(slopeLen - 0.1, 0.06, zLen - 0.1), soffitMat);
  soffit.position.set(cx, cy - (thickness * 0.5 + 0.02) * Math.cos(angle), cz);
  soffit.rotation.z = angle;
  g.add(soffit);
  return g;
}

export function buildPropertyScene(scene) {
  const plan = window.PLAN_3D_DATA;
  const mats = createMaterialLibrary();

  const root = new THREE.Group();
  const siteGroup = new THREE.Group();
  const firstFloorGroup = new THREE.Group();
  const firstInteriorGroup = new THREE.Group();
  const secondFloorGroup = new THREE.Group();
  const secondInteriorGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const foliageGroup = new THREE.Group();

  root.add(siteGroup, firstFloorGroup, firstInteriorGroup, secondFloorGroup, secondInteriorGroup, roofGroup, foliageGroup);
  scene.add(root);

  const morphWalls = [];
  const morphSegments = [];
  const morphOpenings = []; // Window/door frames & leaves that hide or trim if walls are lowered to plan curb
  const blueprintMeshes = [];
  const finishFloorMeshes = [];
  const floorTargetMeshes = [];
  const upstairsBandMeshes = [];
  const nightLights = [];

  const y2 = 11.69;
  const yRoof2nd = (wx) => 20.8 + (wx + 10.6) * (4.0 / 12.0);
  const yRoofOffice = (wx) => 9.0 + (wx + 18.8) * (4.0 / 12.0);
  const yRoofADU = (wz) => -1.5 + 10.2 + (65.3 - wz) * 0.09;

  // ==========================================================================
  // 1. SITE GROUNDS, DRIVEWAY, COURTYARD PERGOLA & RAISED D-SHAPED POOL
  // ==========================================================================
  const lotLawn = box(180, 0.6, 230, mats.lawn, 4, -2.35, 6, false, true);
  siteGroup.add(lotLawn);

  // West Driveway, Carport Pad & Crushed Granite Paths
  siteGroup.add(box(17.5, 0.14, 128, mats.concrete, -19.5, -1.98, 6.0, false, true));
  siteGroup.add(box(24.0, 0.5, 13.5, mats.concrete, 0.2, -1.75, 40.5, false, true)); // Carport pad
  siteGroup.add(box(7.0, 0.08, 15.0, mats.gravel, 2.2, -0.02, -57.5, false, true));  // North entry walk

  // East Pool Courtyard Gravel Bed + Raised D-Shaped Plunge Pool (Directly outside Living 12' Doors 108!)
  siteGroup.add(box(24.5, 0.14, 34.0, mats.gravel, 23.0, -0.44, -22.5, false, true));

  const poolShape = new THREE.Shape();
  poolShape.moveTo(4.5, -5.5);
  poolShape.lineTo(7.5, -5.5);
  poolShape.lineTo(7.5, 5.5);
  poolShape.lineTo(4.5, 5.5);
  poolShape.absarc(-2.0, 0, 5.5, Math.PI * 0.5, Math.PI * 1.5, false);
  poolShape.closePath();

  const poolOuter = new THREE.Mesh(
    new THREE.ExtrudeGeometry(poolShape, { depth: 2.2, bevelEnabled: false, curveSegments: 28 }),
    mats.concrete
  );
  poolOuter.rotation.x = -Math.PI / 2;
  poolOuter.position.set(22.5, -0.5, -24.2);
  poolOuter.castShadow = true;
  poolOuter.receiveShadow = true;
  siteGroup.add(poolOuter);

  const waterShape = new THREE.Shape();
  waterShape.moveTo(3.8, -4.5);
  waterShape.lineTo(6.4, -4.5);
  waterShape.lineTo(6.4, 4.5);
  waterShape.lineTo(3.8, 4.5);
  waterShape.absarc(-1.8, 0, 4.5, Math.PI * 0.5, Math.PI * 1.5, false);
  waterShape.closePath();

  const tileBand = new THREE.Mesh(
    new THREE.ExtrudeGeometry(waterShape, { depth: 0.65, bevelEnabled: false, curveSegments: 28 }),
    mats.dragonScale
  );
  tileBand.rotation.x = -Math.PI / 2;
  tileBand.position.set(22.5, 1.12, -24.2);
  siteGroup.add(tileBand);

  const waterMesh = new THREE.Mesh(new THREE.ShapeGeometry(waterShape, 28), mats.poolWater);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(22.5, 1.48, -24.2);
  siteGroup.add(waterMesh);

  const poolGlow = new THREE.PointLight(0x28f0e4, 0.35, 26);
  poolGlow.position.set(22.0, 2.5, -24.2);
  siteGroup.add(poolGlow);
  nightLights.push({ light: poolGlow, nightIntensity: 2.2, dayIntensity: 0.25 });

  // Open Breeze-Block Garden Wall on South side of Pool Terrace (never blocking East view!)
  siteGroup.add(box(14.5, 4.8, 0.55, mats.breezeBlock, 26.5, 1.9, -6.2));

  // ==========================================================================
  // 2. EXACT FLOOR SLABS + 1:1 ALIGNED CAD BLUEPRINT OVERLAYS
  // ==========================================================================
  // A. First Floor Main + Screened Patio + Garage Slab (wy = 0.0)
  const slabF1 = buildHorizontalPolygonExtrusion(plan.slabs.firstMain, 0.55, -0.55, mats.concrete);
  slabF1.userData.floorLevel = 0.0;
  slabF1.userData.floorKey = "first";
  firstFloorGroup.add(slabF1);
  floorTargetMeshes.push(slabF1);

  const finishF1 = buildHorizontalPolygonExtrusion(plan.slabs.firstMain, 0.02, -0.01, mats.floorWood);
  finishF1.visible = false;
  firstFloorGroup.add(finishF1);
  finishFloorMeshes.push(finishF1);

  const bpF1 = buildAlignedBlueprintSlabOverlay(plan.slabs.firstMain, 0.025, plan.blueprintUV.first, mats.planFirst);
  firstFloorGroup.add(bpF1);
  blueprintMeshes.push(bpF1);

  // B. Detached Rear ADU Slab (wy = -1.50)
  const slabADU = buildHorizontalPolygonExtrusion(plan.slabs.adu, 0.55, -2.05, mats.concrete);
  slabADU.userData.floorLevel = -1.5;
  slabADU.userData.floorKey = "adu";
  firstFloorGroup.add(slabADU);
  floorTargetMeshes.push(slabADU);

  const finishADU = buildHorizontalPolygonExtrusion(plan.slabs.adu, 0.02, -1.51, mats.floorWood);
  finishADU.visible = false;
  firstFloorGroup.add(finishADU);
  finishFloorMeshes.push(finishADU);

  const bpADU = buildAlignedBlueprintSlabOverlay(plan.slabs.adu, -1.475, plan.blueprintUV.first, mats.planFirst);
  firstFloorGroup.add(bpADU);
  blueprintMeshes.push(bpADU);

  // C. Second Floor Slab WITH REAL STAIRWELL CUTOUT HOLE (wy = +11.69)
  const slabF2 = buildHorizontalPolygonExtrusion(plan.slabs.second, 0.74, y2 - 0.74, mats.stucco);
  slabF2.userData.floorLevel = y2;
  slabF2.userData.floorKey = "second";
  secondFloorGroup.add(slabF2);
  floorTargetMeshes.push(slabF2);

  const finishF2 = buildHorizontalPolygonExtrusion(plan.slabs.second, 0.02, y2 - 0.01, mats.floorWood);
  finishF2.visible = false;
  secondFloorGroup.add(finishF2);
  finishFloorMeshes.push(finishF2);

  const bpF2 = buildAlignedBlueprintSlabOverlay(plan.slabs.second, y2 + 0.025, plan.blueprintUV.second, mats.planSecond);
  secondFloorGroup.add(bpF2);
  blueprintMeshes.push(bpF2);

  // ==========================================================================
  // 3. 100% EXACT EXTRUDED CAD WALL POLYGONS (First Floor, ADU, Second Floor)
  // ==========================================================================
  const wallMats = [mats.wallArch, mats.wallCap]; //ExtrudeGeometry group 0 = top/bottom caps, group 1 = side walls -> wait: ExtrudeGeometry group 0 is caps, group 1 is sides!
  // Note: in Three.js ExtrudeGeometry, material array [capMat, sideMat]: index 0 = top/bottom bevel/lid, index 1 = extruded side walls!
  const cadWallMaterials = [mats.wallCap, mats.wallArch];

  // First Floor Main + Office + Dining + Mud + Garage CAD Walls
  const topFnFirst = (wx, wz) => {
    if (wx < -10.8) return Math.max(8.8, yRoofOffice(wx)); // Sloped 4:12 NW Office & Bath 1 wing
    if (wz > 1.5) return 9.8;                              // Garage & Screened Patio
    return 10.95;                                          // Main 1st-floor 10'+ walls meeting 2nd floor
  };
  for (const poly of plan.walls.firstMain) {
    const m = buildHorizontalPolygonExtrusion(poly, 10.5, 0.0, cadWallMaterials, topFnFirst);
    firstFloorGroup.add(m);
    morphWalls.push(m);
  }

  // Detached ADU CAD Walls (FFE = -1.5 ft)
  const topFnADU = (_wx, wz) => Math.max(8.8, yRoofADU(wz) + 1.5); // relative height above -1.5
  for (const poly of plan.walls.adu) {
    const m = buildHorizontalPolygonExtrusion(poly, 10.2, -1.5, cadWallMaterials, topFnADU);
    firstFloorGroup.add(m);
    morphWalls.push(m);
  }

  // Second Floor CAD Walls (FFE = +11.69 ft — includes Laundry, Primary Closet, WC, Bath 2 & Clst, Bath 3, Game, Hall!)
  const topFnSecond = (wx, wz) => {
    const roofRel = yRoof2nd(wx) - y2;
    const isPerimeter = wx < -9.9 || wx > 10.2 || wz < -46.2 || wz > 10.0;
    if (isPerimeter) return roofRel;
    if (wz > -7.9 && wx > -3.5) return Math.min(roofRel, 12.2); // Vaulted Primary Bedroom walls
    return Math.min(roofRel, 9.25);                             // 9'-0" flat ceiling rooms (Laundry, Closet, Baths, Game)
  };
  for (const poly of plan.walls.second) {
    const m = buildHorizontalPolygonExtrusion(poly, 9.25, y2, cadWallMaterials, topFnSecond);
    secondFloorGroup.add(m);
    morphWalls.push(m);
  }

  // Subtle Exterior Architectural Cladding Accents (North Brick Entry Eyebrow, Upstairs 6' Ecru B&B Belly Band, Pergola)
  const northEyebrow = box(7.2, 0.26, 3.4, mats.fascia, 1.2, 10.35, -51.8);
  firstFloorGroup.add(northEyebrow);
  morphOpenings.push({ obj: northEyebrow, floor: "first", minFactor: 0.85 });

  // Open-Air Courtyard Pergola Trellis outside Living Room 12' Doors (108)
  const pergolaGroup = new THREE.Group();
  pergolaGroup.add(box(0.24, 0.26, 13.4, mats.fascia, 15.3, 10.35, -24.2));
  pergolaGroup.add(box(4.4, 0.24, 0.24, mats.fascia, 13.3, 10.35, -30.6));
  pergolaGroup.add(box(4.4, 0.24, 0.24, mats.fascia, 13.3, 10.35, -17.8));
  for (let i = 0; i < 9; i++) {
    pergolaGroup.add(box(4.3, 0.14, 0.14, mats.fascia, 13.3, 10.45, -29.8 + i * 1.4));
  }
  pergolaGroup.add(box(0.24, 10.3, 0.24, mats.fascia, 15.3, 5.15, -30.6));
  pergolaGroup.add(box(0.24, 10.3, 0.24, mats.fascia, 15.3, 5.15, -17.8));
  firstFloorGroup.add(pergolaGroup);

  // Screened Patio Mesh Panels (between piers along East wx=11.0 & West wx=-10.6)
  const scrEast = box(0.08, 9.6, 8.8, mats.screenMesh, 11.0, 4.8, -1.8, false, false);
  const scrWest = box(0.08, 9.6, 10.2, mats.screenMesh, -10.55, 4.8, 3.2, false, false);
  firstFloorGroup.add(scrEast, scrWest);
  morphOpenings.push({ obj: scrEast, floor: "first", minFactor: 0.5 }, { obj: scrWest, floor: "first", minFactor: 0.5 });

  // Carport Steel Posts
  for (const px of [-9.8, 10.2]) {
    for (const pz of [39.5, 46.2]) {
      firstFloorGroup.add(box(0.5, 9.8, 0.5, mats.fascia, px, 4.9, pz));
    }
  }

  // ==========================================================================
  // 4. ALL 45 WINDOWS (A–V) WITH EXACT SILL WALLS, HEADER WALLS, FRAMES & GLASS
  // ==========================================================================
  function localWallTopAbs(floorKey, wx, wz) {
    if (floorKey === "second") return y2 + topFnSecond(wx, wz);
    if (floorKey === "adu") return -1.5 + topFnADU(wx, wz);
    return topFnFirst(wx, wz);
  }

  for (const op of plan.windows) {
    if (op.isSkylight) continue; // Handled on roofGroup
    if (op.isDoor) continue;     // Handled in unified Door loop below

    const floorY = op.floor === "second" ? y2 : op.floor === "adu" ? -1.5 : 0.0;
    const targetGrp = op.floor === "second" ? secondFloorGroup : firstFloorGroup;
    const ySill = floorY + op.sillFt;
    const yHead = floorY + op.headFt;
    const yCeil = Math.max(yHead + 0.35, localWallTopAbs(op.floor, op.cx, op.cz));
    const wallThick = 0.56;

    // 1. Sill wall below window (if sillFt > 0.05)
    if (op.sillFt > 0.05) {
      const sillWall = createSegmentWall(op.x1, op.z1, op.x2, op.z2, wallThick, floorY, ySill, mats.wallArch, floorY, false);
      if (sillWall) {
        targetGrp.add(sillWall);
        morphSegments.push(sillWall);
      }
    }

    // 2. Header wall above window (from headFt up to ceiling/roof)
    if (yCeil - yHead > 0.08) {
      const headWall = createSegmentWall(op.x1, op.z1, op.x2, op.z2, wallThick, yHead, yCeil, mats.wallArch, floorY, true);
      if (headWall) {
        targetGrp.add(headWall);
        morphSegments.push(headWall);
      }
    }

    // 3. 3D Window Frame, Mullions & Clear / Glass-Block Glazing
    const dx = op.x2 - op.x1;
    const dz = op.z2 - op.z1;
    const len = Math.max(0.5, Math.hypot(dx, dz));
    const winH = Math.max(0.5, op.hFt);
    const angle = -Math.atan2(dz, dx);

    const winGrp = new THREE.Group();
    winGrp.position.set(op.cx, (ySill + yHead) * 0.5, op.cz);
    winGrp.rotation.y = angle;

    const frameT = 0.14;
    const frameD = wallThick + 0.08;
    // Top, Bottom, Left, Right frame bars
    winGrp.add(box(len, frameT, frameD, mats.windowFrame, 0, winH * 0.5 - frameT * 0.5, 0, false, false));
    winGrp.add(box(len, frameT, frameD + 0.06, mats.windowFrame, 0, -winH * 0.5 + frameT * 0.5, 0, false, false));
    winGrp.add(box(frameT, winH, frameD, mats.windowFrame, -len * 0.5 + frameT * 0.5, 0, 0, false, false));
    winGrp.add(box(frameT, winH, frameD, mats.windowFrame, len * 0.5 - frameT * 0.5, 0, 0, false, false));

    // Mullions for multi-lite sliders / wide awnings / panoramic windows
    const nMullions = op.mark === "N" || op.mark === "O" ? 2 : len >= 6.5 && op.family !== "GLASS BLOCK" ? 1 : 0;
    for (let m = 1; m <= nMullions; m++) {
      const mx = -len * 0.5 + (len * m) / (nMullions + 1);
      winGrp.add(box(0.1, winH - frameT * 2, frameD * 0.75, mats.windowFrame, mx, 0, 0, false, false));
    }

    const isBlock = op.family === "GLASS BLOCK";
    const pane = box(
      Math.max(0.2, len - frameT * 2),
      Math.max(0.2, winH - frameT * 2),
      isBlock ? 0.34 : 0.06,
      isBlock ? mats.glassBlock : mats.glassClear,
      0, 0, 0, false, false
    );
    winGrp.add(pane);

    targetGrp.add(winGrp);
    morphOpenings.push({ obj: winGrp, floor: op.floor, minFactor: 0.28 });
  }

  // ==========================================================================
  // 5. ALL 33 DOORS (100–306) WITH JAMBS, TRANSOMS, HEADERS & WALKABLE OPEN LEAVES
  // ==========================================================================
  for (const d of plan.doors) {
    const floorY = d.floor === "second" ? y2 : d.floor === "adu" ? -1.5 : 0.0;
    const targetGrp = d.floor === "second" ? secondFloorGroup : firstFloorGroup;
    const yDoorTop = floorY + d.hFt;
    const yTransomTop = floorY + d.transomFt;
    const yCeil = Math.max(yTransomTop + 0.25, localWallTopAbs(d.floor, d.cx, d.cz));
    const thick = Math.min(0.95, d.thickFt);

    // 1. Solid Header Wall above Door / Transom
    if (yCeil - yTransomTop > 0.08) {
      const hdr = createSegmentWall(d.x1, d.z1, d.x2, d.z2, d.thickFt, yTransomTop, yCeil, mats.wallArch, floorY, true);
      if (hdr) {
        targetGrp.add(hdr);
        morphSegments.push(hdr);
      }
    }

    const dx = d.x2 - d.x1;
    const dz = d.z2 - d.z1;
    const span = Math.max(1.5, Math.hypot(dx, dz));
    const angle = -Math.atan2(dz, dx);

    const doorGrp = new THREE.Group();
    doorGrp.position.set(d.cx, floorY, d.cz);
    doorGrp.rotation.y = angle;

    const jambW = 0.12;
    const jambD = thick + 0.06;
    const frameH = Math.max(d.hFt, d.transomFt);

    // Left & right jamb posts + door head bar
    doorGrp.add(box(jambW, frameH, jambD, mats.doorFrame, -span * 0.5 + jambW * 0.5, frameH * 0.5, 0, false, false));
    doorGrp.add(box(jambW, frameH, jambD, mats.doorFrame, span * 0.5 - jambW * 0.5, frameH * 0.5, 0, false, false));
    doorGrp.add(box(span, 0.12, jambD, mats.doorFrame, 0, d.hFt, 0, false, false));

    // Transom Glass Lite above door (per A2.3 Door Schedule: 200, 201, 203, 204, 205, 206, 208, 209, 100, 104, 105, 109, 110, 111, 300, 301!)
    if (d.transomFt - d.hFt > 0.25) {
      const trH = d.transomFt - d.hFt;
      doorGrp.add(box(span, 0.1, jambD, mats.doorFrame, 0, d.transomFt - 0.05, 0, false, false));
      doorGrp.add(box(span - jambW * 2, trH - 0.14, 0.06, mats.glassTransom, 0, d.hFt + trH * 0.5, 0, false, false));
    }

    // Walk-throughable Door Leaf by Schedule Style
    const leafH = d.hFt - 0.08;
    const leafT = 0.12;

    if (d.style === "pocket") {
      // Half-recessed pocket door slab protruding 0.72 ft out of pocket jamb with edge pull!
      const visW = Math.min(0.78, span * 0.3);
      const sideSign = d.swing >= 0 ? 1 : -1;
      const px = sideSign * (span * 0.5 - visW * 0.5 - jambW * 0.5);
      doorGrp.add(box(visW, leafH, leafT, mats.doorPocket, px, leafH * 0.5 + 0.02, 0, true, false));
      doorGrp.add(box(0.04, 0.45, leafT + 0.04, mats.windowFrame, px - sideSign * (visW * 0.44), 3.1, 0, false, false));
    } else if (d.style === "double") {
      // Twin closet / double doors swung open ~65° so interior is visible & walkable
      const halfW = (span - jambW * 2) * 0.48;
      const openAng = (d.swing || 1) * 1.12;
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * (span * 0.5 - jambW), 0, 0);
        pivot.rotation.y = -side * openAng;
        pivot.add(box(halfW, leafH, leafT, mats.doorWood, -side * halfW * 0.5, leafH * 0.5 + 0.02, 0, true, false));
        doorGrp.add(pivot);
      }
    } else if (d.style === "garage") {
      // Flush architectural dark-walnut sectional overhead door raised to 6.8' clearance so you can see inside Garage too!
      doorGrp.add(box(span - 0.2, 1.3, 0.18, mats.darkWalnut, 0, d.hFt - 0.65, 0, true, false));
      doorGrp.add(box(span - 0.3, 5.5, 0.14, mats.darkWalnut, 0, d.hFt - 0.1, -2.8, false, false));
    } else if (d.style === "arched_triple") {
      // 12'×10' Living Room Courtyard Triple-Arched Steel Glass Doors (center pair swung open!)
      const panelW = (span - jambW * 2) / 3;
      // Outer fixed lites
      for (const s of [-1, 1]) {
        const fx = s * panelW;
        doorGrp.add(box(0.1, leafH, 0.16, mats.windowFrame, fx - s * panelW * 0.5, leafH * 0.5, 0));
        doorGrp.add(box(panelW - 0.12, leafH - 0.2, 0.06, mats.glassClear, fx, leafH * 0.5, 0, false, false));
      }
      // Center active arched glass door swung open toward courtyard
      const piv = new THREE.Group();
      piv.position.set(-panelW * 0.5, 0, 0);
      piv.rotation.y = -1.05;
      piv.add(box(panelW, leafH - 0.2, 0.1, mats.windowFrame, panelW * 0.5, leafH * 0.5, 0, false, false));
      doorGrp.add(piv);
    } else if (d.style === "ext_sidelites") {
      // ADU 301: 2'-9" center door + twin 3' sidelites
      doorGrp.add(box(2.7, leafH, 0.08, mats.glassClear, -2.8, leafH * 0.5, 0, false, false));
      doorGrp.add(box(2.7, leafH, 0.08, mats.glassClear, 2.8, leafH * 0.5, 0, false, false));
      doorGrp.add(box(0.1, leafH, jambD, mats.windowFrame, -1.4, leafH * 0.5, 0));
      doorGrp.add(box(0.1, leafH, jambD, mats.windowFrame, 1.4, leafH * 0.5, 0));
      const piv = new THREE.Group();
      piv.position.set(-1.35, 0, 0);
      piv.rotation.y = 1.05;
      piv.add(box(2.7, leafH - 0.1, leafT, mats.windowFrame, 1.35, leafH * 0.5 + 0.02, 0));
      doorGrp.add(piv);
    } else if (d.style !== "open_arch") {
      // Standard single swing door (interior wood or exterior full-lite) swung ajar ~68° for clear walkthrough!
      const leafW = Math.min(3.1, span - jambW * 2);
      const pivot = new THREE.Group();
      pivot.position.set(-span * 0.5 + jambW, 0, 0);
      pivot.rotation.y = (d.swing || 1) * 1.15;
      const isExtLite = d.style === "ext_swing" || d.style === "screen";
      const leafMesh = box(leafW, leafH, leafT, isExtLite ? mats.windowFrame : mats.doorWood, leafW * 0.5, leafH * 0.5 + 0.02, 0, true, false);
      pivot.add(leafMesh);
      if (isExtLite) {
        pivot.add(box(leafW - 0.5, leafH - 0.7, 0.05, mats.glassClear, leafW * 0.5, leafH * 0.5 + 0.05, 0, false, false));
      }
      // Lever handle
      pivot.add(box(0.32, 0.07, 0.34, mats.chromeRod, leafW - 0.28, 3.05, 0, false, false));
      doorGrp.add(pivot);

      // Entry 100 2' sidelite beside 3' door
      if (d.mark === "100") {
        doorGrp.add(box(1.85, d.transomFt, 0.08, mats.glassClear, -span * 0.5 - 1.0, d.transomFt * 0.5, 0, false, false));
      }
    }

    targetGrp.add(doorGrp);
    morphOpenings.push({ obj: doorGrp, floor: d.floor, minFactor: 0.22 });
  }

  // ==========================================================================
  // 6. TRUE CAD STAIRCASE + 3D ROOM/CLOSET FIXTURES & APPLIANCES
  // ==========================================================================
  // A. Exact Staircase (Entry bottom landing at North-East -> 13 risers climbing SOUTHWARD to 2nd Fl stairwell opening!)
  // Bottom 3 risers going East into corner landing (wx = 4.5 -> 7.4, wz = -47.6)
  for (let r = 0; r < 3; r++) {
    firstInteriorGroup.add(box(0.95, 0.2, 3.1, mats.soffitWood, 4.8 + r * 0.95, (r + 1) * 0.73, -47.6));
  }
  // Corner quarter-landing at (wx = 9.0, wz = -48.2, wy = 2.92)
  firstInteriorGroup.add(box(3.3, 0.28, 3.2, mats.soffitWood, 9.05, 2.92, -48.2));
  // Main 12 risers climbing SOUTHWARD along East wall (wx = 7.4..10.65, wz = -46.4 -> -34.2, wy = 3.65 -> 11.69!)
  const sw = plan.slabs.stairwell; // xMin=7.37, xMax=10.68, zNorth=-46.71, zSouth=-33.71
  const nMainSteps = 12;
  for (let s = 0; s < nMainSteps; s++) {
    const t = (s + 0.5) / nMainSteps;
    const sz = sw.zNorth + t * (sw.zSouth - sw.zNorth);
    const sy = 3.45 + ((s + 1) / nMainSteps) * (y2 - 3.45);
    firstInteriorGroup.add(box(3.2, 0.22, 1.04, mats.soffitWood, (sw.xMin + sw.xMax) * 0.5, sy, sz));
  }
  // Sloped stair stringer & walnut handrail
  const stairRun = Math.abs(sw.zSouth - sw.zNorth);
  const stairRise = y2 - 2.92;
  const stringerLen = Math.hypot(stairRun, stairRise);
  const stringer = box(0.22, 0.75, stringerLen, mats.wallArch, sw.xMin + 0.15, (2.92 + y2) * 0.5 - 0.35, (sw.zNorth + sw.zSouth) * 0.5);
  stringer.rotation.x = Math.atan2(stairRise, stairRun);
  firstInteriorGroup.add(stringer);

  // Entry Bench / Shoe Storage along North side of stair
  firstInteriorGroup.add(box(1.5, 1.65, 5.8, mats.darkWalnut, 6.4, 0.82, -43.5));

  // B. 1st-Floor Kitchen (Avocatus 10'-4" Waterfall Island, Sink, Cooktop, Fridges)
  firstInteriorGroup.add(box(3.9, 2.95, 10.2, mats.bnbBlack, -0.85, 1.48, -10.3));
  firstInteriorGroup.add(box(4.2, 0.2, 10.4, mats.avocatus, -0.85, 3.05, -10.3));
  firstInteriorGroup.add(box(4.2, 3.05, 0.2, mats.avocatus, -0.85, 1.52, -15.4));
  firstInteriorGroup.add(box(1.6, 0.08, 2.5, mats.infinitiBlack, -1.2, 3.16, -10.3)); // Island sink
  // West kitchen appliance bank (36" Ref, Oven/Micro, Beverage Bar)
  firstInteriorGroup.add(box(2.3, 7.6, 6.2, mats.darkWalnut, -9.2, 3.8, -8.2));
  firstInteriorGroup.add(box(2.2, 2.95, 7.4, mats.darkWalnut, -9.2, 1.48, -15.2));
  firstInteriorGroup.add(box(2.3, 0.16, 7.5, mats.infinitiBlack, -9.2, 3.02, -15.2));
  // South cooktop counter
  firstInteriorGroup.add(box(7.2, 2.95, 2.1, mats.darkWalnut, 2.2, 1.48, -3.2));
  firstInteriorGroup.add(box(7.3, 0.16, 2.2, mats.infinitiBlack, 2.2, 3.02, -3.2));

  // C. Curved Dining Bay Banquette & Contoured Table (centered on CAD arc (12.69, -8.59))
  const banq = new THREE.Mesh(
    new THREE.CylinderGeometry(5.8, 5.8, 1.65, 24, 1, false, 0, Math.PI * 0.52),
    mats.cryptonTeal
  );
  banq.position.set(12.69, 0.82, -8.59);
  firstInteriorGroup.add(banq);
  const dinTable = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.16, 24), mats.darkWalnut);
  dinTable.scale.set(1.0, 1.0, 1.45);
  dinTable.position.set(14.5, 2.5, -7.2);
  firstInteriorGroup.add(dinTable);
  firstInteriorGroup.add(box(0.9, 2.45, 1.3, mats.warmWalnut, 14.5, 1.22, -7.2));

  // D. Living Room Pit Sofa, Twin Lounge Chairs & Hearth
  firstInteriorGroup.add(box(7.2, 1.35, 6.4, mats.upholsteryCream, 0.8, 0.68, -24.2));
  firstInteriorGroup.add(box(7.2, 2.4, 1.1, mats.upholsteryCream, 0.8, 1.2, -27.0));
  firstInteriorGroup.add(box(2.3, 2.1, 2.3, mats.warmWalnut, 6.4, 1.05, -20.8));
  firstInteriorGroup.add(box(2.3, 2.1, 2.3, mats.warmWalnut, 6.4, 1.05, -27.5));
  firstInteriorGroup.add(box(1.4, 3.2, 5.6, mats.wallArch, -9.6, 1.6, -24.2)); // Fireplace surround

  // E. Study / Office, Bath 1 + Closet 103, Reading Nook, Powder Bath, Mud Room Dog Kennel
  firstInteriorGroup.add(box(2.2, 0.18, 7.2, mats.infinitiBlack, -9.8, 2.48, -39.5)); // Office corner desk
  firstInteriorGroup.add(box(2.4, 1.5, 5.8, mats.garmentMuted, -17.0, 0.75, -40.2));  // Office sofa
  // Bath 1 vanity, toilet, shower glass, Closet 103 shelf
  firstInteriorGroup.add(box(1.8, 1.9, 3.4, mats.warmWalnut, -10.8, 1.4, -30.5));
  firstInteriorGroup.add(box(1.3, 1.5, 1.8, mats.infinitiBlack, -13.5, 0.75, -28.2));
  firstInteriorGroup.add(box(3.0, 0.1, 1.3, mats.closetShelf, -17.2, 5.4, -32.2));    // Closet 103 shelf
  // Reading Nook bench & shelves + Powder Bath vanity & toilet
  firstInteriorGroup.add(box(1.0, 7.8, 6.2, mats.darkWalnut, 11.8, 3.9, -45.5));
  firstInteriorGroup.add(box(4.8, 0.32, 1.5, mats.warmWalnut, 15.2, 1.5, -49.2));
  firstInteriorGroup.add(box(2.6, 1.8, 1.6, mats.infinitiBlack, 15.6, 1.5, -35.8));   // Powder vanity
  firstInteriorGroup.add(box(1.3, 1.5, 1.8, mats.infinitiBlack, 17.8, 0.75, -38.0));  // Powder toilet
  // Mud Room Built-Ins: Coats/Shoes, Mops/Brooms & Undercounter Dog Kennel!
  firstInteriorGroup.add(box(2.1, 7.8, 7.6, mats.closetShelf, -9.2, 3.9, 5.6));
  firstInteriorGroup.add(box(2.1, 3.0, 3.6, mats.warmWalnut, -9.2, 1.5, 0.2));        // U.C. Dog Kennel counter

  // F. Detached ADU Fixtures (FFE = -1.5 ft): Bed, Closet 304 Rod, 2-1 W/D (302), Kitchenette, Bath 306
  firstInteriorGroup.add(box(5.4, 1.6, 6.4, mats.upholsteryCream, -13.2, -1.5 + 0.8, 58.8)); // ADU Bed
  firstInteriorGroup.add(box(3.2, 0.1, 1.4, mats.closetShelf, -7.4, -1.5 + 5.6, 59.2));      // ADU Closet 304 shelf
  // ADU 2-1 Washer/Dryer inside Closet 302!
  firstInteriorGroup.add(box(2.3, 2.9, 2.3, mats.applianceWhite, -5.6, -1.5 + 1.45, 63.4));
  // ADU Kitchenette + Living Sofa + Bath Vanity/Toilet
  firstInteriorGroup.add(box(11.2, 2.9, 2.0, mats.closetShelf, 3.5, -1.5 + 1.45, 50.2));
  firstInteriorGroup.add(box(6.4, 1.4, 2.8, mats.upholsteryCream, 3.5, -1.5 + 0.7, 57.5));
  firstInteriorGroup.add(box(1.8, 2.6, 3.2, mats.warmWalnut, -14.2, -1.5 + 1.3, 50.2));
  firstInteriorGroup.add(box(1.3, 1.5, 1.8, mats.porcelain, -16.8, -1.5 + 0.75, 50.2));

  // ==========================================================================
  // 7. SECOND FLOOR FIXTURES — LAUNDRY ROOM, PRIMARY CLOSET, WC, BATHS & SUITES!
  // ==========================================================================
  // A. 2nd-Floor Stairwell Safety Railing / Half-Wall Cap
  secondInteriorGroup.add(box(0.18, 3.2, stairRun, mats.doorFrame, sw.xMin, y2 + 1.6, (sw.zNorth + sw.zSouth) * 0.5));

  // B. 2ND-FLOOR LAUNDRY ROOM (Door 203 — WASH, DRY, UC Laundry Hamper, Ironing Board, W.H.!)
  // Side-by-side Front-Load Washer (wx=0.72, wz=-25.4) & Dryer (wx=0.72, wz=-27.8) facing East (+X)
  for (const [wzMachine, drumMat] of [[-25.35, mats.applianceDark], [-27.85, mats.applianceDark]]) {
    secondInteriorGroup.add(box(2.35, 2.95, 2.25, mats.applianceWhite, 0.72, y2 + 1.48, wzMachine));
    const doorRing = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 20), drumMat);
    doorRing.rotation.z = Math.PI / 2;
    doorRing.position.set(1.92, y2 + 1.55, wzMachine);
    secondInteriorGroup.add(doorRing);
  }
  // Laundry folding counter over WASH/DRY + Upper Wall Cabinets
  secondInteriorGroup.add(box(2.5, 0.14, 5.2, mats.avocatus, 0.75, y2 + 3.03, -26.6));
  secondInteriorGroup.add(box(1.25, 2.2, 5.2, mats.closetShelf, 0.15, y2 + 6.7, -26.6));

  // South-side Laundry Counter + UC Pull-Out Laundry Hamper (wx=2.6, wz=-19.85)
  secondInteriorGroup.add(box(5.0, 2.9, 2.0, mats.closetShelf, 2.6, y2 + 1.45, -19.85));
  secondInteriorGroup.add(box(5.1, 0.14, 2.1, mats.infinitiBlack, 2.6, y2 + 2.98, -19.85));

  // Wall-Mounted Ironing Board Cabinet on North-East wall + Cylindrical Water Heater (W.H.) in corner chase!
  secondInteriorGroup.add(box(1.8, 3.8, 0.28, mats.applianceWhite, 4.3, y2 + 4.4, -29.3));
  const whTank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 5.2, 18), mats.applianceWhite);
  whTank.position.set(5.9, y2 + 2.6, -28.6);
  secondInteriorGroup.add(whTank);

  // C. 2ND-FLOOR PRIMARY WALK-IN CLOSET (Doors 206, 207, 208 + 9'×2' Clerestory Window O at 7' Sill!)
  // West wall continuous closet shelving + chrome hanging rods (wx=-9.55, wz=-6.8..+9.8, cleanly below 7' sill of Window O!)
  secondInteriorGroup.add(box(1.35, 0.1, 16.8, mats.closetShelf, -9.55, y2 + 6.45, 1.5));
  secondInteriorGroup.add(box(1.35, 0.1, 16.8, mats.closetShelf, -9.55, y2 + 3.35, 1.5));
  const westRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 16.6, 10), mats.chromeRod);
  westRod.rotation.x = Math.PI / 2;
  westRod.position.set(-9.35, y2 + 6.2, 1.5);
  secondInteriorGroup.add(westRod);
  for (let gz = -6.0; gz <= 9.0; gz += 1.25) {
    secondInteriorGroup.add(box(1.05, 1.85, 0.16, mats.garmentMuted, -9.4, y2 + 5.1, gz));
  }
  // East closet wall shelving & chrome rod (backed against Primary Bedroom headboard between Pocket Doors 207 & 208!)
  secondInteriorGroup.add(box(1.25, 0.1, 10.6, mats.closetShelf, -4.15, y2 + 6.45, 1.5));
  secondInteriorGroup.add(box(1.25, 0.1, 10.6, mats.closetShelf, -4.15, y2 + 3.35, 1.5));
  const eastRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 10.4, 10), mats.chromeRod);
  eastRod.rotation.x = Math.PI / 2;
  eastRod.position.set(-4.35, y2 + 6.2, 1.5);
  secondInteriorGroup.add(eastRod);
  for (let gz = -3.2; gz <= 6.2; gz += 1.35) {
    secondInteriorGroup.add(box(1.0, 1.85, 0.16, mats.garmentMuted, -4.3, y2 + 5.1, gz));
  }
  // South closet return shelving
  secondInteriorGroup.add(box(4.2, 0.1, 1.3, mats.closetShelf, -6.8, y2 + 6.45, 9.8));
  secondInteriorGroup.add(box(4.2, 0.1, 1.3, mats.closetShelf, -6.8, y2 + 3.35, 9.8));

  // D. PRIMARY BATH (Bath 3 — Clawfoot Tub, Double Shower + Bench, Double Vanity) & PRIVATE WC (Door 205)!
  const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.22, 2.1, 24), mats.infinitiBlack);
  tubOuter.scale.set(1.0, 1.0, 1.9);
  tubOuter.position.set(2.45, y2 + 1.08, -13.3);
  secondInteriorGroup.add(tubOuter);
  const tubInner = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.1, 0.35, 24), mats.porcelain);
  tubInner.scale.set(1.0, 1.0, 1.82);
  tubInner.position.set(2.45, y2 + 1.98, -13.3);
  secondInteriorGroup.add(tubInner);

  // Double Shower Bench under 7'-2" Window P + Clear Arched Shower Glass
  secondInteriorGroup.add(box(1.4, 1.55, 6.8, mats.porcelain, -9.5, y2 + 0.78, -13.3));
  secondInteriorGroup.add(box(0.1, 8.2, 6.8, mats.glassClear, -7.25, y2 + 4.1, -13.3, false, false));

  // South-Wall Double Vanity (two sinks)
  secondInteriorGroup.add(box(2.0, 2.55, 8.2, mats.warmWalnut, -2.1, y2 + 1.35, -8.55)); // rotated along South wall!
  // Wait: Bath 3 vanity is along x_svg = 1495 (East-West wall at wz = -8.55, spanning wx = -2.2..+4.2)!
  secondInteriorGroup.children.pop();
  secondInteriorGroup.add(box(6.8, 2.4, 1.9, mats.warmWalnut, 1.1, y2 + 1.35, -9.15));
  secondInteriorGroup.add(box(6.9, 0.14, 2.0, mats.infinitiBlack, 1.1, y2 + 2.62, -9.15));

  // Private WC (Door 205) Toilet under Window Q!
  secondInteriorGroup.add(box(1.8, 1.55, 1.35, mats.porcelain, -9.15, y2 + 0.78, -20.39));

  // E. BATH 2 (Game Bath — Door 201) & BATH 2 CLOSET (Door 202)!
  secondInteriorGroup.add(box(0.1, 8.0, 3.8, mats.glassBlock, -7.3, y2 + 4.0, -26.2, false, false)); // Shower screen
  secondInteriorGroup.add(box(1.8, 1.55, 1.35, mats.porcelain, -9.15, y2 + 0.78, -23.6));           // Toilet
  secondInteriorGroup.add(box(1.8, 2.4, 3.0, mats.darkWalnut, -9.1, y2 + 1.3, -21.2));               // Vanity
  secondInteriorGroup.add(box(1.2, 0.12, 2.8, mats.closetShelf, -8.9, y2 + 5.6, -29.2));             // Bath 2 Closet 202 shelf

  // F. GAME ROOM (Sectional + Dual-Workstation Desk) & PRIMARY BEDROOM (King Bed between Pocket Doors 207 & 208!)
  secondInteriorGroup.add(box(6.4, 1.4, 6.2, mats.darkWalnut, -1.2, y2 + 0.7, -39.5));
  secondInteriorGroup.add(box(2.1, 0.18, 10.6, mats.infinitiBlack, 9.1, y2 + 2.5, -40.0));
  // Primary Bedroom King Bed + Nightstands centered on headboard wall (wx = -3.1 -> +2.8, wz = +1.4)
  secondInteriorGroup.add(box(6.6, 1.75, 6.2, mats.upholsteryCream, 0.1, y2 + 0.88, 1.4));
  secondInteriorGroup.add(box(0.5, 3.8, 6.4, mats.darkWalnut, -3.0, y2 + 1.9, 1.4));

  // ==========================================================================
  // 8. ROOFS (Main 4:12 Shed w/ Skylight T, Office 4:12 Shed, Curved Dining Roof, Garage/Carport, ADU)
  // ==========================================================================
  // 1-Story NW Office/Bath 1 Sloped Roof + Garage/Carport Flat Roof + ADU Sloped Roof (attached to roofGroup so Cutaway peels ALL roofs cleanly!)
  roofGroup.add(createSlopedRoof({
    xMin: -20.8, xMax: -10.6, zMin: -47.2, zMax: -24.8,
    yAtXMin: yRoofOffice(-20.8) + 0.35, yAtXMax: yRoofOffice(-10.6) + 0.35,
    thickness: 0.72, fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood,
  }));

  // 1-Story North Entry + Reading Nook + Powder Roof
  roofGroup.add(box(10.5, 0.72, 16.5, mats.fascia, 15.6, 10.95, -42.5));
  roofGroup.add(box(12.2, 0.72, 5.2, mats.fascia, 5.0, 10.95, -49.5));

  // 1-Story Curved Dining Bay Roof
  const bayRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(9.1, 9.1, 0.68, 28, 1, false, 0, Math.PI * 0.55),
    mats.fascia
  );
  bayRoof.position.set(12.69, 10.95, -8.59);
  roofGroup.add(bayRoof);

  // Garage + Screened Patio + Carport Roof
  roofGroup.add(box(25.4, 0.82, 50.0, mats.fascia, 0.2, 10.25, 22.8));
  roofGroup.add(box(25.0, 0.08, 49.6, mats.soffitWood, 0.2, 9.8, 22.8, false, true));

  // Detached ADU Sloped Roof
  const aduRoof = box(35.8, 0.78, 22.2, mats.fascia, -2.9, 9.35, 56.3);
  aduRoof.rotation.x = Math.atan2(1.9, 22.2);
  roofGroup.add(aduRoof);

  // Main 2nd-Story 4:12 Shed Roof with 2'-0" Wood-Soffit Overhangs + Overhead Skylight T!
  roofGroup.add(createSlopedRoof({
    xMin: -12.6, xMax: 13.0, zMin: -49.0, zMax: 12.8,
    yAtXMin: yRoof2nd(-12.6) + 0.42, yAtXMax: yRoof2nd(13.0) + 0.42,
    thickness: 0.88, fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood,
  }));

  const skyOp = plan.windows.find((w) => w.isSkylight);
  if (skyOp) {
    const skyFrame = box(skyOp.hFt, 0.38, skyOp.wFt, mats.glassClear, skyOp.cx, yRoof2nd(skyOp.cx) + 0.92, skyOp.cz);
    skyFrame.rotation.z = Math.atan2(4, 12);
    roofGroup.add(skyFrame);
  }

  // Optional Heritage Pecan Canopy (Toggleable)
  for (const [px, pz, ph] of [[-23.0, -9.4, 30], [-23.0, -17.3, 31], [-23.0, -56.7, 26], [-13.9, -58.7, 28]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 11, 10), mats.foliageTrunk);
    trunk.position.set(px, 4.8, pz);
    foliageGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(9.0, 2), mats.foliageCanopy);
    crown.scale.set(1.15, 0.72, 1.15);
    crown.position.set(px, ph * 0.62, pz);
    foliageGroup.add(crown);
  }
  foliageGroup.visible = false;

  // ==========================================================================
  // 9. DYNAMIC WALL-HEIGHT CUTAWAY ENGINE & BLUEPRINT TOGGLE
  // ==========================================================================
  function setWallHeightFactor(factor) {
    const f = Math.max(0.08, Math.min(1.0, factor));

    // Scale extruded CAD wall polygons
    for (const m of morphWalls) {
      const { baseY, fullTopY, isTop } = m.userData.wallMorph;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (isTop[i]) {
          pos.setY(i, baseY[i] + (fullTopY[i] - baseY[i]) * f);
        }
      }
      pos.needsUpdate = true;
    }

    // Scale window sill walls & window/door header walls (hide headers when wall height drops below header bottom!)
    for (const m of morphSegments) {
      const { floorBaseY, yBot, yTop, isTop, isHeader } = m.userData.segmentMorph;
      const maxAllowedY = floorBaseY + (yTop - floorBaseY) * f;
      if (isHeader && f < 0.84) {
        m.visible = false;
        continue;
      }
      if (maxAllowedY <= yBot + 0.06) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      const clampedTop = Math.min(yTop, maxAllowedY);
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, isTop[i] ? clampedTop : yBot);
      }
      pos.needsUpdate = true;
    }

    // Hide tall door/window frames only when dropped all the way down to ultra-low Plan Curb (< 25%)
    for (const item of morphOpenings) {
      item.obj.visible = f >= item.minFactor;
    }
  }

  function setBlueprintFloorVisible(showBlueprint) {
    for (const m of blueprintMeshes) m.visible = showBlueprint;
    for (const m of finishFloorMeshes) m.visible = !showBlueprint;
  }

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
    floorTargetMeshes,
    upstairsBandMeshes,
    nightLights,
    mats,
    setWallHeightFactor,
    setBlueprintFloorVisible,
  };
}
