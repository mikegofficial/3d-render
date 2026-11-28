/* ==========================================================================
   CAD-Exact Full-Floorplan 3D Architectural Builder (v4 — 10.06.26 CD Set)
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

  const planFirstTex = texLoader.load("assets/plan-first.png?v=4");
  planFirstTex.colorSpace = THREE.SRGBColorSpace;
  planFirstTex.anisotropy = 16;

  const planSecondTex = texLoader.load("assets/plan-second.png?v=4");
  planSecondTex.colorSpace = THREE.SRGBColorSpace;
  planSecondTex.anisotropy = 16;

  const stuccoBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      const g = 118 + ((i * 37) % 22);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
    }
  }, 0.35, 0.35, false);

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

  // Q19 Doric Vertically-Fluted Translucent Glass Block (lets outdoor daylight & silhouettes glow through)
  const glassBlockTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#dff0fa";
    ctx.fillRect(0, 0, w, h);
    const cols = 2, rows = 12;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * cw, y0 = r * rh;
        for (let f = 0; f < 6; f++) {
          ctx.fillStyle = f % 2 === 0 ? "rgba(255,255,255,0.65)" : "rgba(135,175,202,0.34)";
          ctx.fillRect(x0 + 4 + f * ((cw - 8) / 6), y0 + 3, (cw - 8) / 6, rh - 6);
        }
        ctx.strokeStyle = "rgba(88,108,122,0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, cw - 3, rh - 3);
      }
    }
  }, 1, 1);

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
    planFirst: new THREE.MeshStandardMaterial({ map: planFirstTex, roughness: 0.88, metalness: 0.0 }),
    planSecond: new THREE.MeshStandardMaterial({ map: planSecondTex, roughness: 0.88, metalness: 0.0 }),
    wallArch: new THREE.MeshStandardMaterial({
      color: 0xf4f0e7,
      bumpMap: stuccoBump,
      bumpScale: 0.01,
      roughness: 0.86,
      metalness: 0.0,
    }),
    wallCap: new THREE.MeshStandardMaterial({ color: 0xdad3c5, roughness: 0.9, metalness: 0.0 }),
    stucco: new THREE.MeshStandardMaterial({
      color: 0xf3efe6,
      bumpMap: stuccoBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.0,
    }),
    bnbBlack: new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.72, metalness: 0.08 }),
    fascia: new THREE.MeshStandardMaterial({ color: 0x25282d, roughness: 0.52, metalness: 0.22 }),
    windowFrame: new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.44, metalness: 0.28 }),
    doorWood: new THREE.MeshStandardMaterial({ color: 0x8b623f, roughness: 0.62, metalness: 0.04 }),
    doorPocket: new THREE.MeshStandardMaterial({ color: 0x734f32, roughness: 0.58, metalness: 0.05 }),
    doorFrame: new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.65, metalness: 0.1 }),
    roofMetal: new THREE.MeshStandardMaterial({ color: 0x30343b, roughness: 0.48, metalness: 0.32 }),
    soffitWood: new THREE.MeshStandardMaterial({ map: woodColor, roughness: 0.68, metalness: 0.02 }),
    floorWood: new THREE.MeshStandardMaterial({ map: woodColor, roughness: 0.64, metalness: 0.03 }),
    cedarFence: new THREE.MeshStandardMaterial({ color: 0x9c744f, roughness: 0.82, metalness: 0.02 }),

    // Ultra-clear window glass so you see right outside to sky, trees, fence, courtyard & pool!
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0xdcf0ff,
      transparent: true,
      opacity: 0.13,
      roughness: 0.05,
      metalness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassTransom: new THREE.MeshPhysicalMaterial({
      color: 0xe6f4fc,
      transparent: true,
      opacity: 0.15,
      roughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassBlock: new THREE.MeshStandardMaterial({
      map: glassBlockTex,
      transparent: true,
      opacity: 0.56,
      roughness: 0.22,
      metalness: 0.05,
      emissive: new THREE.Color(0xdbeeff),
      emissiveIntensity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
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
    dragonScale: new THREE.MeshStandardMaterial({ map: dragonTile, roughness: 0.25, metalness: 0.08 }),
    applianceWhite: new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.32, metalness: 0.16 }),
    applianceDark: new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.35, metalness: 0.35 }),
    porcelain: new THREE.MeshStandardMaterial({ color: 0xf8f7f4, roughness: 0.22, metalness: 0.04 }),
    chromeRod: new THREE.MeshStandardMaterial({ color: 0xcfd5dc, roughness: 0.24, metalness: 0.78 }),
    closetShelf: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.72, metalness: 0.02 }),
    garmentMuted: new THREE.MeshStandardMaterial({ color: 0xb7b2a8, roughness: 0.88, metalness: 0.0 }),
    avocatus: new THREE.MeshStandardMaterial({ map: avocatusTex, roughness: 0.35, metalness: 0.06 }),
    darkWalnut: new THREE.MeshStandardMaterial({ color: 0x3b2d26, roughness: 0.68, metalness: 0.04 }),
    warmWalnut: new THREE.MeshStandardMaterial({ color: 0x7a5436, roughness: 0.64, metalness: 0.04 }),
    upholsteryCream: new THREE.MeshStandardMaterial({ color: 0xe3ddd1, roughness: 0.9 }),
    cryptonTeal: new THREE.MeshStandardMaterial({ color: 0x273b41, roughness: 0.85 }),
    infinitiBlack: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.34, metalness: 0.12 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.9 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.94 }),
    gravel: new THREE.MeshStandardMaterial({ color: 0x9b968c, roughness: 0.95 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0x9ab089, roughness: 0.95 }),
    screenMesh: new THREE.MeshStandardMaterial({
      color: 0x26292e,
      transparent: true,
      opacity: 0.18,
      roughness: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    foliageTrunk: new THREE.MeshStandardMaterial({ color: 0x594637, roughness: 0.94 }),
    foliageCanopy: new THREE.MeshStandardMaterial({ color: 0x5a7d4c, roughness: 0.86 }),
  };
}

function box(w, h, d, mat, x, y, z, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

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
    const wy = pos.getY(i);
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

/**
 * Builds an island countertop with a flat West end (-wX/2) and rounded semicircular East bar overhang (+wX/2)
 * matching Sheet A2.0 to the inch!
 */
function buildRoundedEastIslandTop(wX, h, dZ, mat, cx, yBottom, cz) {
  const r = dZ * 0.5;
  const halfX = wX * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-halfX, -r);
  sh.lineTo(halfX - r, -r);
  sh.absarc(halfX - r, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
  sh.lineTo(-halfX, r);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 24 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(cx, yBottom, cz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Extrudes a true thick annular arc shell in the (+Z -> +X) SE Dining quadrant around (cx, cz)
 * from yBot to yTop so BOTH interior concave and exterior convex faces are solid 3D geometry!
 */
function buildAnnularArcShell(cx, cz, rInner, rOuter, a0, a1, yBot, yTop, mat, segs = 28) {
  // World offset at angle a in [0..PI/2]: dx = R*sin(a), dz = R*cos(a) -> Shape (u = dx, v = -dz)
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = a0 + ((a1 - a0) * i) / segs;
    pts.push(new THREE.Vector2(rOuter * Math.sin(a), -rOuter * Math.cos(a)));
  }
  for (let i = segs; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / segs;
    pts.push(new THREE.Vector2(rInner * Math.sin(a), -rInner * Math.cos(a)));
  }
  if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const sh = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const baseY = new Float32Array(pos.count);
  const fullTopY = new Float32Array(pos.count);
  const isTop = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const topV = pos.getY(i) > 0.5;
    baseY[i] = yBot;
    fullTopY[i] = yTop;
    isTop[i] = topV ? 1 : 0;
    pos.setY(i, topV ? yTop : yBot);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, 0, cz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.segmentMorph = { floorBaseY: 0.0, yBot, yTop, baseY, fullTopY, isTop, isHeader: yBot > 5.0 };
  return mesh;
}

/**
 * Builds a true hollow-framed glazed door panel (4 perimeter stiles/rails + clear see-through center glass!)
 * centered at local (offsetX, leafH * 0.5, 0).
 */
function createGlazedDoorLeaf(leafW, leafH, leafT, offsetX, frameMat, glassMat) {
  const g = new THREE.Group();
  const stile = Math.min(0.22, leafW * 0.14);
  const rail = 0.24;
  // Left & Right stiles
  g.add(box(stile, leafH, leafT, frameMat, offsetX - leafW * 0.5 + stile * 0.5, leafH * 0.5 + 0.02, 0));
  g.add(box(stile, leafH, leafT, frameMat, offsetX + leafW * 0.5 - stile * 0.5, leafH * 0.5 + 0.02, 0));
  // Top & Bottom rails
  g.add(box(leafW - stile * 2, rail, leafT, frameMat, offsetX, leafH - rail * 0.5 + 0.02, 0));
  g.add(box(leafW - stile * 2, rail * 1.2, leafT, frameMat, offsetX, rail * 0.6 + 0.02, 0));
  // Crystal-clear glass lite in the open middle!
  g.add(box(
    Math.max(0.2, leafW - stile * 2),
    Math.max(0.2, leafH - rail * 2.2),
    0.04,
    glassMat,
    offsetX,
    leafH * 0.5 + 0.04,
    0,
    false,
    false
  ));
  return g;
}

export function buildPropertyScene(scene) {
  const plan = window.PLAN_3D_DATA;
  const mats = createMaterialLibrary();

  const root = new THREE.Group();
  const siteGroup = new THREE.Group();
  const firstFloorGroup = new THREE.Group();
  const firstInteriorGroup = new THREE.Group();
  const furnitureFirstGroup = new THREE.Group();
  const secondFloorGroup = new THREE.Group();
  const secondInteriorGroup = new THREE.Group();
  const furnitureSecondGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const foliageGroup = new THREE.Group();

  firstInteriorGroup.add(furnitureFirstGroup);
  secondInteriorGroup.add(furnitureSecondGroup);

  root.add(siteGroup, firstFloorGroup, firstInteriorGroup, secondFloorGroup, secondInteriorGroup, roofGroup, foliageGroup);
  scene.add(root);

  const morphWalls = [];
  const morphSegments = [];
  const morphOpenings = [];
  const blueprintMeshes = [];
  const finishFloorMeshes = [];
  const floorTargetMeshes = [];
  const upstairsBandMeshes = [];
  const nightLights = [];

  const y2 = 11.69;
  const yRoof2nd = (wx) => 20.85 + (wx + 10.6) * (4.0 / 12.0);
  const yRoofOffice = (wx) => 9.45 + (wx + 18.8) * (4.0 / 12.0);
  const yRoofADU = (wz) => -1.5 + 10.4 + (65.3 - wz) * 0.09;

  // ==========================================================================
  // 1. EXTERIOR GROUNDS, STREET, FENCES, TREES & COURTYARD POOL
  //    (Visible outside EVERY window across North, East, South & West!)
  // ==========================================================================
  siteGroup.add(box(240, 0.6, 280, mats.lawn, 4, -2.35, 4, false, true));

  // North Residential Street, Curbs & Public Sidewalk (visible out Entry 100, Office A, Nook V, Game Room I)
  siteGroup.add(box(220, 0.16, 4.5, mats.concrete, 4, -1.96, -60.5, false, true)); // Sidewalk
  siteGroup.add(box(220, 0.14, 24.0, mats.asphalt, 4, -2.02, -77.5, false, true)); // Street roadway

  // West Concrete Driveway, Carport Pad & North Entry Walk
  siteGroup.add(box(17.5, 0.16, 132, mats.concrete, -19.5, -1.96, 4.0, false, true));
  siteGroup.add(box(24.0, 0.5, 13.5, mats.concrete, 0.2, -1.75, 40.5, false, true));
  siteGroup.add(box(6.5, 0.08, 12.0, mats.gravel, 1.5, -0.02, -55.5, false, true));

  // Perimeter Cedar Privacy Fences (West wx=-31, South wz=+76, East outer lot line wx=+42) so "outside" has crisp depth & scale!
  siteGroup.add(box(0.35, 6.2, 132, mats.cedarFence, -31.0, 1.1, 10.0));
  siteGroup.add(box(73.0, 6.2, 0.35, mats.cedarFence, 5.5, 1.1, 76.0));
  siteGroup.add(box(0.35, 6.2, 96.0, mats.cedarFence, 42.0, 1.1, 28.0));

  // East Pool Courtyard Gravel Terrace, Stepping Pavers & Raised D-Shaped Plunge Pool
  siteGroup.add(box(26.0, 0.16, 36.0, mats.gravel, 23.5, -0.42, -22.5, false, true));
  for (let p = 0; p < 5; p++) {
    siteGroup.add(box(3.4, 0.08, 2.4, mats.concrete, 14.2, -0.32, -32.0 + p * 3.8, false, true));
  }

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

  // Open Breeze-Block Courtyard Garden Wall
  siteGroup.add(box(14.5, 4.8, 0.55, mats.breezeBlock, 26.5, 1.9, -6.2));

  // Perimeter Landscape Trees (On by default outside West, East, South & North lot boundaries so every window frames greenery & sky!)
  const treeCoords = [
    [-36.5, -8.0, 29, 8.2],
    [-37.0, -24.0, 31, 8.6],
    [-36.0, 12.0, 27, 7.6],
    [-36.5, 54.0, 26, 7.2],
    [45.0, -26.0, 28, 7.8],
    [46.0, 4.0, 26, 7.4],
    [-16.0, 82.0, 27, 7.8],
    [14.0, 82.0, 26, 7.4],
    [-22.0, -94.0, 28, 8.0],
    [24.0, -94.0, 29, 8.2],
  ];
  for (const [tx, tz, th, tr] of treeCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 11, 10), mats.foliageTrunk);
    trunk.position.set(tx, 3.6, tz);
    foliageGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(tr, 2), mats.foliageCanopy);
    crown.scale.set(1.12, 0.76, 1.12);
    crown.position.set(tx, th * 0.62, tz);
    foliageGroup.add(crown);
  }
  foliageGroup.visible = true;

  // ==========================================================================
  // 2. EXACT FLOOR SLABS + 1:1 ALIGNED CAD BLUEPRINT OVERLAYS
  // ==========================================================================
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
  // 3. 100% EXACT EXTRUDED CAD WALL POLYGONS (With Boolean Window & Door Cutouts!)
  // ==========================================================================
  const cadWallMaterials = [mats.wallCap, mats.wallArch];

  const topFnFirst = (wx, wz) => {
    if (wx < -10.8) return Math.max(9.2, yRoofOffice(wx));
    if (wz > 10.9) return 9.8; // Garage walls south of 2nd-story volume
    return 10.95;
  };
  for (const poly of plan.walls.firstMain) {
    const m = buildHorizontalPolygonExtrusion(poly, 10.5, 0.0, cadWallMaterials, topFnFirst);
    firstFloorGroup.add(m);
    morphWalls.push(m);
  }

  const topFnADU = (_wx, wz) => Math.max(9.0, yRoofADU(wz) + 1.5);
  for (const poly of plan.walls.adu) {
    const m = buildHorizontalPolygonExtrusion(poly, 10.3, -1.5, cadWallMaterials, topFnADU);
    firstFloorGroup.add(m);
    morphWalls.push(m);
  }

  const topFnSecond = (wx, wz) => {
    const roofRel = yRoof2nd(wx) - y2;
    const isPerimeter = wx < -9.9 || wx > 10.2 || wz < -46.2 || wz > 10.0;
    if (isPerimeter) return roofRel;
    if (wz > -7.9 && wx > -3.5) return Math.min(roofRel, 12.2);
    return Math.min(roofRel, 9.25);
  };
  for (const poly of plan.walls.second) {
    const m = buildHorizontalPolygonExtrusion(poly, 9.25, y2, cadWallMaterials, topFnSecond);
    secondFloorGroup.add(m);
    morphWalls.push(m);
  }

  // Smooth Continuous Curved Dining Bay (True Thick 3D Shell Sill Wall 0..3', Clear Curved Glass 3'..10', Header 10'..10.95'!)
  const dArc = plan.slabs.diningArc; // cx=12.689, cz=-8.589, rFt=6.972
  const bayArcLen = Math.PI * 0.5;
  const baySillMesh = buildAnnularArcShell(dArc.cx, dArc.cz, dArc.rFt - 0.28, dArc.rFt + 0.28, 0, bayArcLen, 0.0, 3.0, cadWallMaterials);
  firstFloorGroup.add(baySillMesh);
  morphSegments.push(baySillMesh);

  const bayGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(dArc.rFt, dArc.rFt, 7.0, 32, 1, true, 0, bayArcLen),
    mats.glassClear
  );
  bayGlass.position.set(dArc.cx, 6.5, dArc.cz);
  firstFloorGroup.add(bayGlass);
  morphOpenings.push({ obj: bayGlass, floor: "first", minFactor: 0.28 });

  for (let m = 0; m <= 4; m++) {
    const a = (m / 4) * bayArcLen;
    const mx = dArc.cx + Math.sin(a) * dArc.rFt;
    const mz = dArc.cz + Math.cos(a) * dArc.rFt;
    const mul = box(0.12, 7.05, 0.16, mats.windowFrame, mx, 6.5, mz, false, false);
    mul.rotation.y = a;
    firstFloorGroup.add(mul);
    morphOpenings.push({ obj: mul, floor: "first", minFactor: 0.28 });
  }

  const bayHdr = buildAnnularArcShell(dArc.cx, dArc.cz, dArc.rFt - 0.28, dArc.rFt + 0.28, 0, bayArcLen, 10.0, 10.95, cadWallMaterials);
  firstFloorGroup.add(bayHdr);
  morphSegments.push(bayHdr);

  // Open-Air Courtyard Pergola Trellis outside Living Room 12' Doors (108)
  const pergolaGroup = new THREE.Group();
  pergolaGroup.add(box(0.22, 0.24, 13.4, mats.fascia, 15.3, 10.35, -24.2));
  pergolaGroup.add(box(4.4, 0.22, 0.22, mats.fascia, 13.3, 10.35, -30.6));
  pergolaGroup.add(box(4.4, 0.22, 0.22, mats.fascia, 13.3, 10.35, -17.8));
  for (let i = 0; i < 9; i++) {
    pergolaGroup.add(box(4.3, 0.12, 0.12, mats.fascia, 13.3, 10.45, -29.8 + i * 1.4));
  }
  pergolaGroup.add(box(0.22, 10.3, 0.22, mats.fascia, 15.3, 5.15, -30.6));
  pergolaGroup.add(box(0.22, 10.3, 0.22, mats.fascia, 15.3, 5.15, -17.8));
  firstFloorGroup.add(pergolaGroup);

  // Exact Screened Patio Mesh Panels (only along Screened Patio East bays wz=+2.5..+10.6, leaving Screen Door 110S clear!)
  const scrEast = box(0.06, 9.6, 8.0, mats.screenMesh, 11.02, 4.8, 6.6, false, false);
  firstFloorGroup.add(scrEast);
  morphOpenings.push({ obj: scrEast, floor: "first", minFactor: 0.45 });

  // Entry-to-Living Twin Black-Steel Overhead Transom Frame (wz = -34.53, leaving full 8'-4" clear walk-through below!)
  for (const cxArch of [-1.8, 2.85]) {
    const steelHdr = box(4.1, 2.1, 0.16, mats.windowFrame, cxArch, 9.85, -34.53, false, false);
    firstFloorGroup.add(steelHdr);
    morphOpenings.push({ obj: steelHdr, floor: "first", minFactor: 0.85 });
  }

  // Carport Steel Support Posts
  for (const px of [-9.8, 10.2]) {
    for (const pz of [39.5, 46.2]) {
      firstFloorGroup.add(box(0.48, 9.8, 0.48, mats.fascia, px, 4.9, pz));
    }
  }

  // ==========================================================================
  // 4. ALL WINDOWS (A–V) — 0% WALL BLOCKAGE, CLEAR SEE-THROUGH GLASS!
  // ==========================================================================
  function localWallTopAbs(floorKey, wx, wz) {
    if (floorKey === "second") return y2 + topFnSecond(wx, wz);
    if (floorKey === "adu") return -1.5 + topFnADU(wx, wz);
    return topFnFirst(wx, wz);
  }

  for (const op of plan.windows) {
    if (op.isSkylight || op.isDoor) continue;
    if (op.mark === "D") continue; // Built as continuous curved cylindrical bay above!

    const floorY = op.floor === "second" ? y2 : op.floor === "adu" ? -1.5 : 0.0;
    const targetGrp = op.floor === "second" ? secondFloorGroup : firstFloorGroup;
    const ySill = floorY + op.sillFt;
    const yHead = floorY + op.headFt;
    const yCeil = Math.max(yHead + 0.3, localWallTopAbs(op.floor, op.cx, op.cz));
    const wallThick = 0.56;

    // 1. Sill wall strictly below sillFt
    if (op.sillFt > 0.05) {
      const sillWall = createSegmentWall(op.x1, op.z1, op.x2, op.z2, wallThick, floorY, ySill, mats.wallArch, floorY, false);
      if (sillWall) {
        targetGrp.add(sillWall);
        morphSegments.push(sillWall);
      }
    }

    // 2. Header wall strictly above headFt
    if (yCeil - yHead > 0.08) {
      const headWall = createSegmentWall(op.x1, op.z1, op.x2, op.z2, wallThick, yHead, yCeil, mats.wallArch, floorY, true);
      if (headWall) {
        targetGrp.add(headWall);
        morphSegments.push(headWall);
      }
    }

    // 3. Slim Window Frame, Mullions & Crystal-Clear See-Through Glass
    const dx = op.x2 - op.x1;
    const dz = op.z2 - op.z1;
    const len = Math.max(0.5, Math.hypot(dx, dz));
    const winH = Math.max(0.5, op.hFt);
    const angle = -Math.atan2(dz, dx);

    const winGrp = new THREE.Group();
    winGrp.position.set(op.cx, (ySill + yHead) * 0.5, op.cz);
    winGrp.rotation.y = angle;

    const frameT = 0.11;
    const frameD = wallThick + 0.06;
    winGrp.add(box(len, frameT, frameD, mats.windowFrame, 0, winH * 0.5 - frameT * 0.5, 0, false, false));
    winGrp.add(box(len, frameT, frameD + 0.06, mats.windowFrame, 0, -winH * 0.5 + frameT * 0.5, 0, false, false));
    winGrp.add(box(frameT, winH, frameD, mats.windowFrame, -len * 0.5 + frameT * 0.5, 0, 0, false, false));
    winGrp.add(box(frameT, winH, frameD, mats.windowFrame, len * 0.5 - frameT * 0.5, 0, 0, false, false));

    const nMullions = op.mark === "N" || op.mark === "O" ? 2 : len >= 6.5 && op.family !== "GLASS BLOCK" ? 1 : 0;
    for (let m = 1; m <= nMullions; m++) {
      const mx = -len * 0.5 + (len * m) / (nMullions + 1);
      winGrp.add(box(0.08, winH - frameT * 2, frameD * 0.65, mats.windowFrame, mx, 0, 0, false, false));
    }

    const isBlock = op.family === "GLASS BLOCK";
    winGrp.add(box(
      Math.max(0.2, len - frameT * 2),
      Math.max(0.2, winH - frameT * 2),
      isBlock ? 0.28 : 0.04,
      isBlock ? mats.glassBlock : mats.glassClear,
      0, 0, 0, false, false
    ));

    targetGrp.add(winGrp);
    morphOpenings.push({ obj: winGrp, floor: op.floor, minFactor: 0.28 });
  }

  // ==========================================================================
  // 5. ALL 33 DOORS & DEEP ARCHWAYS (100–306) — UNOBSTRUCTED WALKTHROUGH!
  // ==========================================================================
  for (const d of plan.doors) {
    const floorY = d.floor === "second" ? y2 : d.floor === "adu" ? -1.5 : 0.0;
    const targetGrp = d.floor === "second" ? secondFloorGroup : firstFloorGroup;
    const yTransomTop = floorY + d.transomFt;
    const yCeil = Math.max(yTransomTop + 0.25, localWallTopAbs(d.floor, d.cx, d.cz));
    const thick = Math.min(0.95, d.thickFt);

    // 1. Solid Header Wall above Door / Transom (including full-depth header over 33" & 51" Deep Archways!)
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

    const jambW = 0.11;
    const jambD = thick + 0.05;
    const frameH = Math.max(d.hFt, d.transomFt);

    doorGrp.add(box(jambW, frameH, jambD, mats.doorFrame, -span * 0.5 + jambW * 0.5, frameH * 0.5, 0, false, false));
    doorGrp.add(box(jambW, frameH, jambD, mats.doorFrame, span * 0.5 - jambW * 0.5, frameH * 0.5, 0, false, false));
    doorGrp.add(box(span, 0.11, jambD, mats.doorFrame, 0, d.hFt, 0, false, false));

    if (d.transomFt - d.hFt > 0.25) {
      const trH = d.transomFt - d.hFt;
      doorGrp.add(box(span, 0.1, jambD, mats.doorFrame, 0, d.transomFt - 0.05, 0, false, false));
      doorGrp.add(box(span - jambW * 2, trH - 0.14, 0.04, mats.glassTransom, 0, d.hFt + trH * 0.5, 0, false, false));
    }

    const leafH = d.hFt - 0.08;
    const leafT = 0.11;

    if (d.style === "pocket") {
      const visW = Math.min(0.75, span * 0.28);
      const sideSign = d.swing >= 0 ? 1 : -1;
      const px = sideSign * (span * 0.5 - visW * 0.5 - jambW * 0.5);
      doorGrp.add(box(visW, leafH, leafT, mats.doorPocket, px, leafH * 0.5 + 0.02, 0, true, false));
    } else if (d.style === "double") {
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
      doorGrp.add(box(span - 0.2, 1.2, 0.16, mats.darkWalnut, 0, d.hFt - 0.6, 0, true, false));
      doorGrp.add(box(span - 0.3, 5.5, 0.12, mats.darkWalnut, 0, d.hFt - 0.1, -2.8, false, false));
    } else if (d.style === "arched_triple") {
      const panelW = (span - jambW * 2) / 3;
      for (const s of [-1, 1]) {
        const fx = s * panelW;
        doorGrp.add(box(0.09, leafH, 0.14, mats.windowFrame, fx - s * panelW * 0.5, leafH * 0.5, 0));
        doorGrp.add(box(panelW - 0.12, leafH - 0.2, 0.04, mats.glassClear, fx, leafH * 0.5, 0, false, false));
      }
      const piv = new THREE.Group();
      piv.position.set(-panelW * 0.5, 0, 0);
      piv.rotation.y = -1.05;
      piv.add(createGlazedDoorLeaf(panelW, leafH - 0.15, 0.1, panelW * 0.5, mats.windowFrame, mats.glassClear));
      doorGrp.add(piv);
    } else if (d.style === "ext_sidelites") {
      doorGrp.add(box(2.7, leafH, 0.04, mats.glassClear, -2.8, leafH * 0.5, 0, false, false));
      doorGrp.add(box(2.7, leafH, 0.04, mats.glassClear, 2.8, leafH * 0.5, 0, false, false));
      doorGrp.add(box(0.09, leafH, jambD, mats.windowFrame, -1.4, leafH * 0.5, 0));
      doorGrp.add(box(0.09, leafH, jambD, mats.windowFrame, 1.4, leafH * 0.5, 0));
      const piv = new THREE.Group();
      piv.position.set(-1.35, 0, 0);
      piv.rotation.y = 1.05;
      piv.add(createGlazedDoorLeaf(2.7, leafH - 0.1, leafT, 1.35, mats.windowFrame, mats.glassClear));
      doorGrp.add(piv);
    } else if (d.style === "entry_100") {
      const sideW = span - 3.0 - jambW * 2;
      doorGrp.add(box(sideW, leafH, 0.04, mats.glassClear, -span * 0.5 + jambW + sideW * 0.5, leafH * 0.5, 0, false, false));
      doorGrp.add(box(0.1, leafH, jambD, mats.windowFrame, -span * 0.5 + jambW + sideW, leafH * 0.5, 0));
      const pivot = new THREE.Group();
      pivot.position.set(span * 0.5 - jambW, 0, 0);
      pivot.rotation.y = 1.12;
      pivot.add(createGlazedDoorLeaf(2.9, leafH, leafT, -1.45, mats.windowFrame, mats.glassClear));
      doorGrp.add(pivot);
    } else if (d.style !== "open_arch") {
      const leafW = Math.min(3.05, span - jambW * 2);
      const pivot = new THREE.Group();
      pivot.position.set(-span * 0.5 + jambW, 0, 0);
      pivot.rotation.y = (d.swing || 1) * 1.15;
      const isExtLite = d.style === "ext_swing" || d.style === "screen";
      if (isExtLite) {
        pivot.add(createGlazedDoorLeaf(leafW, leafH, leafT, leafW * 0.5, mats.windowFrame, d.style === "screen" ? mats.screenMesh : mats.glassClear));
      } else {
        pivot.add(box(leafW, leafH, leafT, mats.doorWood, leafW * 0.5, leafH * 0.5 + 0.02, 0, true, false));
      }
      doorGrp.add(pivot);
    }

    targetGrp.add(doorGrp);
    morphOpenings.push({ obj: doorGrp, floor: d.floor, minFactor: 0.22 });
  }

  // ==========================================================================
  // 6. STRUCTURAL STAIRCASE (Always Visible — Even When Furniture Is Turned Off!)
  // ==========================================================================
  for (let r = 0; r < 3; r++) {
    firstInteriorGroup.add(box(0.95, 0.2, 3.1, mats.soffitWood, 4.8 + r * 0.95, (r + 1) * 0.73, -47.6));
  }
  firstInteriorGroup.add(box(3.3, 0.28, 3.2, mats.soffitWood, 9.05, 2.92, -48.2));
  const sw = plan.slabs.stairwell;
  const nMainSteps = 12;
  for (let s = 0; s < nMainSteps; s++) {
    const t = (s + 0.5) / nMainSteps;
    const sz = sw.zNorth + t * (sw.zSouth - sw.zNorth);
    const sy = 3.45 + ((s + 1) / nMainSteps) * (y2 - 3.45);
    firstInteriorGroup.add(box(3.2, 0.22, 1.04, mats.soffitWood, (sw.xMin + sw.xMax) * 0.5, sy, sz));
  }
  const stairRun = Math.abs(sw.zSouth - sw.zNorth);
  const stairRise = y2 - 2.92;
  const stringer = box(0.2, 0.72, Math.hypot(stairRun, stairRise), mats.wallArch, sw.xMin + 0.15, (2.92 + y2) * 0.5 - 0.35, (sw.zNorth + sw.zSouth) * 0.5);
  stringer.rotation.x = Math.atan2(stairRise, stairRun);
  firstInteriorGroup.add(stringer);
  secondInteriorGroup.add(box(0.16, 3.2, stairRun, mats.doorFrame, sw.xMin, y2 + 1.6, (sw.zNorth + sw.zSouth) * 0.5));

  // ==========================================================================
  // 7. 100% CAD-CALIBRATED 3D FURNITURE & FIXTURES (Toggleable On/Off!)
  // ==========================================================================
  // Curved Dining Banquette Seat + Backrest (True 3D Annular Shell inside Dining Bay!)
  furnitureFirstGroup.add(
    buildAnnularArcShell(dArc.cx, dArc.cz, dArc.rFt - 2.05, dArc.rFt - 0.32, 0.04, bayArcLen - 0.04, 0.0, 1.55, mats.cryptonTeal)
  );
  furnitureFirstGroup.add(
    buildAnnularArcShell(dArc.cx, dArc.cz, dArc.rFt - 0.78, dArc.rFt - 0.32, 0.04, bayArcLen - 0.04, 1.55, 2.85, mats.cryptonTeal)
  );

  for (const fx of plan.fixtures || []) {
    const baseY = fx.floor === "second" ? y2 : fx.floor === "adu" ? -1.5 : 0.0;
    const grp = fx.floor === "second" ? furnitureSecondGroup : furnitureFirstGroup;
    const mat = mats[fx.mat] || mats.closetShelf;
    const yCenter = baseY + fx.y0 + fx.h * 0.5;

    if (fx.kind === "tub") {
      // Sculpted Matte-Black Clawfoot Tub w/ White Porcelain Basin — scaled EXACTLY to (wX, dZ)!
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.86, fx.h, 28), mats.infinitiBlack);
      outer.scale.set(fx.wX * 0.5, 1.0, fx.dZ * 0.5);
      outer.position.set(fx.cx, yCenter, fx.cz);
      outer.castShadow = true;
      grp.add(outer);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.76, 0.32, 28), mats.porcelain);
      inner.scale.set(fx.wX * 0.5, 1.0, fx.dZ * 0.5);
      inner.position.set(fx.cx, baseY + fx.y0 + fx.h - 0.12, fx.cz);
      grp.add(inner);
    } else if (fx.kind === "island_top" && fx.roundEast) {
      grp.add(buildRoundedEastIslandTop(fx.wX, fx.h, fx.dZ, mat, fx.cx, baseY + fx.y0, fx.cz));
    } else if (fx.kind === "washer" || fx.kind === "dryer") {
      grp.add(box(fx.wX, fx.h, fx.dZ, mat, fx.cx, yCenter, fx.cz));
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 20), mats.applianceDark);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(fx.cx + fx.wX * 0.5 + 0.02, baseY + fx.y0 + fx.h * 0.54, fx.cz);
      grp.add(drum);
    } else if (fx.kind === "wh_tank") {
      const r = Math.min(fx.wX, fx.dZ) * 0.46;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(r, r, fx.h, 18), mat);
      tank.position.set(fx.cx, yCenter, fx.cz);
      grp.add(tank);
    } else if (fx.kind === "vanity_top") {
      const bodyH = Math.max(0.2, fx.h - 0.14);
      grp.add(box(fx.wX, bodyH, fx.dZ, mat, fx.cx, baseY + fx.y0 + bodyH * 0.5, fx.cz));
      grp.add(box(fx.wX + 0.06, 0.14, fx.dZ + 0.06, mats.infinitiBlack, fx.cx, baseY + fx.y0 + fx.h - 0.07, fx.cz));
    } else if (fx.kind === "oval_table") {
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.14, 28), mat);
      tbl.scale.set(fx.wX * 0.5, 1.0, fx.dZ * 0.5);
      tbl.rotation.y = THREE.MathUtils.degToRad(fx.rotDeg || 0);
      tbl.position.set(fx.cx, baseY + fx.h - 0.07, fx.cz);
      tbl.castShadow = true;
      grp.add(tbl);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, fx.h - 0.14, 16), mats.warmWalnut);
      ped.position.set(fx.cx, baseY + (fx.h - 0.14) * 0.5, fx.cz);
      grp.add(ped);
    } else if (fx.kind === "shelf_rod") {
      // Upper shelf + lower shelf + chrome hanging rod + slim spaced garments strictly inside (wX, dZ)!
      grp.add(box(fx.wX, 0.1, fx.dZ, mat, fx.cx, baseY + fx.h, fx.cz));
      grp.add(box(fx.wX, 0.1, fx.dZ, mat, fx.cx, baseY + fx.h * 0.52, fx.cz));
      const alongZ = fx.dZ >= fx.wX;
      const rodLen = (alongZ ? fx.dZ : fx.wX) - 0.2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, rodLen, 10), mats.chromeRod);
      if (alongZ) rod.rotation.x = Math.PI / 2;
      else rod.rotation.z = Math.PI / 2;
      rod.position.set(fx.cx, baseY + fx.h - 0.24, fx.cz);
      grp.add(rod);
      const count = Math.max(2, Math.floor(rodLen / 1.15));
      for (let k = 0; k < count; k++) {
        const off = -rodLen * 0.42 + (count > 1 ? (k / (count - 1)) * rodLen * 0.84 : 0);
        const gx = alongZ ? fx.cx : fx.cx + off;
        const gz = alongZ ? fx.cz + off : fx.cz;
        const gw = alongZ ? fx.wX * 0.82 : 0.14;
        const gd = alongZ ? 0.14 : fx.dZ * 0.82;
        grp.add(box(gw, 1.75, gd, mats.garmentMuted, gx, baseY + fx.h - 1.2, gz));
      }
    } else if (fx.kind === "glass") {
      grp.add(box(fx.wX, fx.h, fx.dZ, mat, fx.cx, yCenter, fx.cz, false, false));
    } else {
      const m = box(fx.wX, fx.h, fx.dZ, mat, fx.cx, yCenter, fx.cz);
      if (fx.rotDeg) m.rotation.y = THREE.MathUtils.degToRad(fx.rotDeg);
      grp.add(m);
    }
  }

  // ==========================================================================
  // 8. ROOFS (Calibrated Clearances — Zero Window or Ceiling Clipping!)
  // ==========================================================================
  // 1-Story NW Office / Bath 1 Sloped Roof
  roofGroup.add(createSlopedRoof({
    xMin: -20.8, xMax: -10.6, zMin: -47.2, zMax: -24.8,
    yAtXMin: yRoofOffice(-20.8) + 0.45, yAtXMax: yRoofOffice(-10.6) + 0.45,
    thickness: 0.68, fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood,
  }));

  // 1-Story North Entry + Reading Nook + Powder Roof
  roofGroup.add(box(10.5, 0.72, 16.5, mats.fascia, 15.6, 11.2, -42.5));
  roofGroup.add(box(12.2, 0.72, 5.2, mats.fascia, 5.0, 11.2, -49.5));

  // 1-Story Curved Dining Bay Roof
  const bayRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(dArc.rFt + 1.9, dArc.rFt + 1.9, 0.68, 28, 1, false, 0, bayArcLen + 0.05),
    mats.fascia
  );
  bayRoof.position.set(dArc.cx, 11.2, dArc.cz);
  roofGroup.add(bayRoof);

  // Garage + Carport Roof (Strictly South of 2nd-Floor South Wall wz = +10.86..+47.8 so it never pokes into Mud Room!)
  roofGroup.add(box(25.2, 0.78, 37.0, mats.fascia, 0.2, 10.25, 29.35));
  roofGroup.add(box(24.8, 0.08, 36.6, mats.soffitWood, 0.2, 9.82, 29.35, false, true));

  // Detached ADU Sloped Roof (Clears all 10'-0" ADU windows & doors cleanly!)
  const aduRoof = box(35.8, 0.74, 22.2, mats.fascia, -2.9, 9.95, 56.3);
  aduRoof.rotation.x = Math.atan2(1.9, 22.2);
  roofGroup.add(aduRoof);

  // Main 2nd-Story 4:12 Shed Roof with 2'-0" Wood-Soffit Overhangs + REAL Punched Skylight T!
  const skyOp = plan.windows.find((w) => w.isSkylight);
  {
    const rxMin = -12.6, rxMax = 13.0, rzMin = -49.0, rzMax = 12.8;
    const ryMin = yRoof2nd(rxMin) + 0.32, ryMax = yRoof2nd(rxMax) + 0.32;
    const rThick = 0.82;
    const sh = new THREE.Shape([
      new THREE.Vector2(rxMin, -rzMax),
      new THREE.Vector2(rxMax, -rzMax),
      new THREE.Vector2(rxMax, -rzMin),
      new THREE.Vector2(rxMin, -rzMin),
    ]);
    if (skyOp) {
      sh.holes.push(new THREE.Path([
        new THREE.Vector2(skyOp.x1, -skyOp.z2),
        new THREE.Vector2(skyOp.x1, -skyOp.z1),
        new THREE.Vector2(skyOp.x2, -skyOp.z1),
        new THREE.Vector2(skyOp.x2, -skyOp.z2),
      ]));
    }
    const rGeo = new THREE.ExtrudeGeometry(sh, { depth: rThick, bevelEnabled: false });
    rGeo.rotateX(-Math.PI / 2);
    const pos = rGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const t = (wx - rxMin) / (rxMax - rxMin);
      pos.setY(i, pos.getY(i) + ryMin + t * (ryMax - ryMin));
    }
    rGeo.computeVertexNormals();
    const mainRoofMesh = new THREE.Mesh(rGeo, [mats.soffitWood, mats.fascia]);
    mainRoofMesh.castShadow = true;
    roofGroup.add(mainRoofMesh);

    if (skyOp) {
      const skyY = ryMin + ((skyOp.cx - rxMin) / (rxMax - rxMin)) * (ryMax - ryMin) + rThick + 0.08;
      const skyGlass = box(skyOp.x2 - skyOp.x1 + 0.2, 0.16, skyOp.z2 - skyOp.z1 + 0.2, mats.glassClear, skyOp.cx, skyY, skyOp.cz, false, false);
      skyGlass.rotation.z = Math.atan2(ryMax - ryMin, rxMax - rxMin);
      roofGroup.add(skyGlass);
    }
  }

  // ==========================================================================
  // 9. DYNAMIC WALL-HEIGHT CUTAWAY, FURNITURE TOGGLE & BLUEPRINT TOGGLE
  // ==========================================================================
  function setWallHeightFactor(factor) {
    const f = Math.max(0.08, Math.min(1.0, factor));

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

    for (const item of morphOpenings) {
      item.obj.visible = f >= item.minFactor;
    }
  }

  function setFurnitureVisible(showFurniture) {
    furnitureFirstGroup.visible = showFurniture;
    furnitureSecondGroup.visible = showFurniture;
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
    furnitureFirstGroup,
    secondFloorGroup,
    secondInteriorGroup,
    furnitureSecondGroup,
    roofGroup,
    foliageGroup,
    waterMesh,
    wallMeshes: morphWalls,
    floorTargetMeshes,
    upstairsBandMeshes,
    nightLights,
    mats,
    setWallHeightFactor,
    setFurnitureVisible,
    setBlueprintFloorVisible,
  };
}
