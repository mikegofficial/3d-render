/* ==========================================================================
   Procedural PBR Materials & True-Cutout 3D Architectural Property Builder (v2)
   Scale: 1.0 Three.js unit = 1.0 architectural foot (10.06.26 CD Set + Slides)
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
    ctx.fillStyle = "#221918";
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
        const red = Math.round(70 + v * 24);
        const grn = Math.round(50 + v * 17);
        const blu = Math.round(48 + v * 18);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(c * cw + 1.6, r * rh + 1.8, cw - 3.2, rh - 3.6);
      }
    }
  }, 0.22, 0.14);

  const brickBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#181818";
    ctx.fillRect(0, 0, w, h);
    const cols = 16, rows = 8;
    const cw = w / cols, rh = h / rows;
    ctx.fillStyle = "#e0e0e0";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cw + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
    }
  }, 0.22, 0.14, false);

  // 2. Smooth Warm Off-White / Ecru Stucco
  const stuccoBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const g = 116 + ((i * 37) % 26);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect((i * 73) % w, (i * 139) % h, 2, 2);
    }
  }, 0.35, 0.35, false);

  // 3. Vertical Board & Batten Bump (both Ecru 2nd-story band & Black North channel)
  const bnbBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#5a5a5a";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f5f5f5";
    const ribs = 8;
    const step = w / ribs;
    for (let i = 0; i < ribs; i++) {
      ctx.fillRect(i * step, 0, 5, h);
    }
  }, 0.25, 0.25, false);

  // 4. Warm Wood Soffit & Wide-Plank Oak Flooring
  const woodColor = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#9d7149";
    ctx.fillRect(0, 0, w, h);
    const planks = 8, ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const shade = (p % 3) * 8 - 6;
      ctx.fillStyle = `rgb(${158 + shade},${113 + shade},${71 + shade})`;
      ctx.fillRect(0, p * ph, w, ph - 1.5);
      ctx.fillStyle = "rgba(55,32,14,0.3)";
      ctx.fillRect(0, (p + 1) * ph - 1.5, w, 1.5);
    }
  }, 0.25, 0.25);

  // 5. Diagonal Black & White Checkerboard Foyer Tile (Slide 9)
  const checkerTile = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#ede9e0";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 4);
    const s = 48;
    for (let x = -8; x <= 8; x++) {
      for (let y = -8; y <= 8; y++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#1c1d20" : "#efece4";
        ctx.fillRect(x * s, y * s, s - 1, s - 1);
      }
    }
    ctx.restore();
  }, 2.2, 2.2);

  // 6. Primary Bath Graphic Black & White Star-and-Cross Mosaic Tile (Slide 41)
  const bwStarTile = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f3f1ec";
    ctx.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    ctx.fillStyle = "#17181b";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cx = (c + 0.5) * s, cy = (r + 0.5) * s, p = s * 0.36;
        ctx.fillRect(cx - p * 0.72, cy - p * 0.72, p * 1.44, p * 1.44);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p * 0.72, -p * 0.72, p * 1.44, p * 1.44);
        ctx.restore();
      }
    }
  }, 2, 2);

  // 7. Bijoux Black Terrazzo 24x48 Tile (Slide 48 — Game Room Bath 2)
  const terrazzoTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#151619";
    ctx.fillRect(0, 0, w, h);
    const colors = ["#d88c56", "#e6dfd3", "#8c4a32", "#4c7c78", "#b99362"];
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const x = (i * 97) % w, y = (i * 151) % h;
      ctx.fillRect(x, y, 3 + (i % 5), 2 + ((i * 3) % 4));
    }
  }, 2, 2);

  // 8. Avocatus Forest-Green Quartzite ("Dragon-Head" Slab — Slide 19)
  const avocatusTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1c382a");
    g.addColorStop(0.48, "#2c533f");
    g.addColorStop(1, "#183024");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(218, 190, 132, 0.58)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(16, h * 0.8);
    ctx.bezierCurveTo(w * 0.35, h * 0.14, w * 0.6, h * 0.84, w * 0.94, h * 0.26);
    ctx.stroke();
    ctx.strokeStyle = "rgba(242, 239, 228, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.52);
    ctx.bezierCurveTo(w * 0.32, h * 0.28, w * 0.66, h * 0.62, w, h * 0.18);
    ctx.stroke();
  }, 1, 1);

  // 9. Q19 Doric Vertically-Fluted Glass Block (Slide 6)
  const glassBlockTex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d9e9f2";
    ctx.fillRect(0, 0, w, h);
    const cols = 2, rows = 12;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * cw, y0 = r * rh;
        for (let f = 0; f < 6; f++) {
          ctx.fillStyle = f % 2 === 0 ? "rgba(255,255,255,0.58)" : "rgba(130,164,184,0.35)";
          ctx.fillRect(x0 + 4 + f * ((cw - 8) / 6), y0 + 3, (cw - 8) / 6, rh - 6);
        }
        ctx.strokeStyle = "rgba(96,114,126,0.72)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, cw - 3, rh - 3);
      }
    }
  }, 1, 1);

  // 10. Open Rectangular Posa Breeze-Block Alpha (Slide 4)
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

  // 11. Dragon-Scale Pool Waterline Tile (Slide 5)
  const dragonTile = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0f5e59";
    ctx.fillRect(0, 0, w, h);
    const r = 20;
    for (let row = 0; row < 15; row++) {
      for (let col = -1; col < 9; col++) {
        const cx = col * r * 1.65 + (row % 2 ? r * 0.82 : 0);
        const cy = row * r * 0.95;
        ctx.fillStyle = (row + col) % 2 === 0 ? "#18857c" : "#126d65";
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.78, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.78, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(205,248,242,0.42)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }, 3, 1.5);

  return {
    brick: new THREE.MeshStandardMaterial({
      map: brickColor,
      bumpMap: brickBump,
      bumpScale: 0.05,
      roughness: 0.8,
      metalness: 0.04,
    }),
    stucco: new THREE.MeshStandardMaterial({
      color: 0xf3efe6,
      bumpMap: stuccoBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.0,
    }),
    bnbEcru: new THREE.MeshStandardMaterial({
      color: 0xeee9df,
      bumpMap: bnbBump,
      bumpScale: 0.07,
      roughness: 0.78,
      metalness: 0.02,
    }),
    bnbBlack: new THREE.MeshStandardMaterial({
      color: 0x1f2226,
      bumpMap: bnbBump,
      bumpScale: 0.06,
      roughness: 0.58,
      metalness: 0.14,
    }),
    stuccoInterior: new THREE.MeshStandardMaterial({
      color: 0xf5f1e9,
      roughness: 0.9,
    }),
    damaskDark: new THREE.MeshStandardMaterial({
      color: 0x232629,
      bumpMap: stuccoBump,
      bumpScale: 0.02,
      roughness: 0.82,
    }),
    charcoalWall: new THREE.MeshStandardMaterial({
      color: 0x2a2d30,
      roughness: 0.86,
    }),
    emeraldTile: new THREE.MeshStandardMaterial({
      color: 0x2d5e4a,
      roughness: 0.28,
      metalness: 0.1,
    }),
    marigoldTile: new THREE.MeshStandardMaterial({
      color: 0x7c5b38,
      roughness: 0.32,
      metalness: 0.42,
    }),
    plumTile: new THREE.MeshStandardMaterial({
      color: 0x2d1e2b,
      roughness: 0.2,
      metalness: 0.12,
    }),
    bwMosaic: new THREE.MeshStandardMaterial({
      map: bwStarTile,
      roughness: 0.28,
    }),
    terrazzo: new THREE.MeshStandardMaterial({
      map: terrazzoTex,
      roughness: 0.26,
    }),
    fascia: new THREE.MeshStandardMaterial({
      color: 0x23262b,
      roughness: 0.46,
      metalness: 0.28,
    }),
    champagneGold: new THREE.MeshStandardMaterial({
      color: 0xc9a769,
      roughness: 0.28,
      metalness: 0.78,
    }),
    roofMetal: new THREE.MeshStandardMaterial({
      color: 0x2b2f35,
      bumpMap: bnbBump,
      bumpScale: 0.03,
      roughness: 0.44,
      metalness: 0.36,
    }),
    soffitWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.62,
      metalness: 0.05,
    }),
    floorWood: new THREE.MeshStandardMaterial({
      map: woodColor,
      roughness: 0.5,
      metalness: 0.04,
    }),
    checkerFloor: new THREE.MeshStandardMaterial({
      map: checkerTile,
      roughness: 0.3,
      metalness: 0.06,
    }),
    darkWalnut: new THREE.MeshStandardMaterial({
      color: 0x2c231f,
      roughness: 0.52,
      metalness: 0.06,
    }),
    warmWalnut: new THREE.MeshStandardMaterial({
      color: 0x69462d,
      roughness: 0.55,
    }),
    avocatus: new THREE.MeshStandardMaterial({
      map: avocatusTex,
      roughness: 0.2,
      metalness: 0.08,
    }),
    basaltSlate: new THREE.MeshStandardMaterial({
      color: 0x2d2f33,
      roughness: 0.48,
      metalness: 0.1,
    }),
    infinitiBlack: new THREE.MeshStandardMaterial({
      color: 0x17191c,
      roughness: 0.36,
      metalness: 0.14,
    }),
    upholsteryCream: new THREE.MeshStandardMaterial({
      color: 0xdad3c6,
      roughness: 0.9,
    }),
    cryptonTeal: new THREE.MeshStandardMaterial({
      color: 0x213136,
      roughness: 0.82,
    }),
    amberVelvet: new THREE.MeshStandardMaterial({
      color: 0xa44d22,
      roughness: 0.76,
    }),
    cognacLeather: new THREE.MeshStandardMaterial({
      color: 0x8b4c28,
      roughness: 0.48,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0xbde0f5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0.08,
      reflectivity: 0.92,
      side: THREE.DoubleSide,
    }),
    glassBlock: new THREE.MeshStandardMaterial({
      map: glassBlockTex,
      bumpMap: glassBlockTex,
      bumpScale: 0.04,
      transparent: true,
      opacity: 0.9,
      roughness: 0.2,
      emissive: new THREE.Color(0xfff0d6),
      emissiveIntensity: 0.22,
    }),
    screenMesh: new THREE.MeshStandardMaterial({
      color: 0x262422,
      transparent: true,
      opacity: 0.42,
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
    breezeBlock: new THREE.MeshStandardMaterial({
      color: 0xdfd9cc,
      alphaMap: breezeAlpha,
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
    poolTile: new THREE.MeshStandardMaterial({
      map: dragonTile,
      roughness: 0.22,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x18b6ad,
      bumpMap: stuccoBump,
      bumpScale: 0.035,
      transparent: true,
      opacity: 0.84,
      roughness: 0.08,
      metalness: 0.12,
      emissive: new THREE.Color(0x0d5c58),
      emissiveIntensity: 0.32,
    }),
    paverDark: new THREE.MeshStandardMaterial({
      color: 0x2b2e33,
      roughness: 0.85,
    }),
    pebbleBed: new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.95,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xdedad0,
      roughness: 0.88,
    }),
    copingStone: new THREE.MeshStandardMaterial({
      color: 0xeae5da,
      roughness: 0.72,
    }),
    graniteWalk: new THREE.MeshStandardMaterial({
      color: 0xc5b8a2,
      roughness: 0.94,
    }),
    turfGround: new THREE.MeshStandardMaterial({
      color: 0xd0ccc2,
      roughness: 0.96,
    }),
    ledGlow: new THREE.MeshStandardMaterial({
      color: 0xffe2b3,
      emissive: new THREE.Color(0xffc875),
      emissiveIntensity: 1.8,
    }),
    flameGlow: new THREE.MeshStandardMaterial({
      color: 0xd975ff,
      emissive: new THREE.Color(0xb84dff),
      emissiveIntensity: 2.0,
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

/**
 * Extrude a true 3D wall with REAL punched rectangular or arched window/door cutouts
 * and mount slim black frames + transparent/fluted glass inside each opening!
 *
 * axis = "z" -> wall runs along X from u1..u2 at fixed z = fixedCoord
 * axis = "x" -> wall runs along Z from u1..u2 at fixed x = fixedCoord
 */
function buildPunchedWall(parent, {
  axis = "z",
  u1,
  u2,
  yBot,
  yTop1,
  yTop2 = yTop1,
  fixedCoord,
  thickness = 0.85,
  mat,
  mats,
  openings = [], // [{ u, y, w, h, arched, glassBlock, openOnly, mullions }]
}) {
  const group = new THREE.Group();
  const uMin = Math.min(u1, u2);
  const uMax = Math.max(u1, u2);
  const yAtU = (u) => yTop1 + ((u - u1) / (u2 - u1 || 1)) * (yTop2 - yTop1);

  const shape = new THREE.Shape();
  shape.moveTo(uMin, yBot);
  shape.lineTo(uMax, yBot);
  shape.lineTo(uMax, yAtU(uMax));
  shape.lineTo(uMin, yAtU(uMin));
  shape.closePath();

  for (const op of openings) {
    const hw = op.w * 0.5;
    const hh = op.h * 0.5;
    const xL = op.u - hw;
    const xR = op.u + hw;
    const yB = Math.max(yBot + 0.04, op.y - hh);
    const yT = op.y + hh;
    const hole = new THREE.Path();
    if (op.arched) {
      const r = Math.min(hw, op.h * 0.28);
      const springY = yT - r;
      hole.moveTo(xL, yB);
      hole.lineTo(xR, yB);
      hole.lineTo(xR, springY);
      hole.absarc(op.u, springY, hw, 0, Math.PI, false);
      hole.lineTo(xL, yB);
    } else {
      hole.moveTo(xL, yB);
      hole.lineTo(xR, yB);
      hole.lineTo(xR, yT);
      hole.lineTo(xL, yT);
      hole.closePath();
    }
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  if (axis === "z") {
    geo.translate(0, 0, fixedCoord - thickness * 0.5);
  } else {
    geo.rotateY(-Math.PI / 2); // maps (x=u, y=y, z=0..t) -> (x=-t..0, y=y, z=+u)
    geo.translate(fixedCoord + thickness * 0.5, 0, 0);
  }

  const wallMesh = new THREE.Mesh(geo, mat);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // Add crisp window/door frames & transparent glass panes inside each punched opening
  for (const op of openings) {
    if (op.openOnly) continue;
    const fg = new THREE.Group();
    if (axis === "z") {
      fg.position.set(op.u, op.y, fixedCoord);
    } else {
      fg.position.set(fixedCoord, op.y, op.u);
      fg.rotation.y = Math.PI / 2;
    }
    const fd = thickness + 0.14;
    const ft = 0.13;
    fg.add(box(op.w, ft, fd, mats.fascia, 0, op.h * 0.5 - ft * 0.5, 0));
    fg.add(box(op.w, ft, fd, mats.fascia, 0, -op.h * 0.5 + ft * 0.5, 0));
    fg.add(box(ft, op.h, fd, mats.fascia, -op.w * 0.5 + ft * 0.5, 0, 0));
    fg.add(box(ft, op.h, fd, mats.fascia, op.w * 0.5 - ft * 0.5, 0, 0));

    const paneMat = op.glassBlock ? mats.glassBlock : mats.glassClear;
    fg.add(new THREE.Mesh(new THREE.BoxGeometry(op.w - ft * 2, op.h - ft * 2, op.glassBlock ? 0.35 : 0.06), paneMat));

    const muls = op.mullions || 0;
    for (let i = 1; i <= muls; i++) {
      const mx = -op.w * 0.5 + (op.w / (muls + 1)) * i;
      fg.add(box(0.08, op.h - ft * 2, fd * 0.9, mats.fascia, mx, 0, 0));
    }
    if (op.arched) {
      fg.add(box(op.w - ft * 2, 0.1, fd * 0.92, mats.fascia, 0, op.h * 0.28, 0));
    }
    group.add(fg);
  }

  parent.add(group);
  return wallMesh;
}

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

  const core = new THREE.Mesh(new THREE.BoxGeometry(len, thickness, d), fasciaMat);
  core.position.set(cx, cy, cz);
  core.rotation.z = angle;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.14, d + 0.14), roofMat);
  cap.position.set(cx - Math.sin(angle) * (thickness * 0.5), cy + Math.cos(angle) * (thickness * 0.5), cz);
  cap.rotation.z = angle;
  cap.castShadow = true;
  g.add(cap);

  const sof = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, 0.08, d - 0.1), soffitMat);
  sof.position.set(cx + Math.sin(angle) * (thickness * 0.5), cy - Math.cos(angle) * (thickness * 0.5), cz);
  sof.rotation.z = angle;
  sof.receiveShadow = true;
  g.add(sof);

  return g;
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
  const upstairsBandMeshes = [];
  const nightLights = [];

  root.add(siteGroup, firstFloorGroup, firstInteriorGroup, secondFloorGroup, secondInteriorGroup, roofGroup, foliageGroup);
  scene.add(root);

  // ==========================================================================
  // 1. SITE PAD, D-SHAPED COURTYARD PLUNGE POOL, PAVERS & BREEZE-BLOCK WALL
  // ==========================================================================
  const studioPlane = new THREE.Mesh(new THREE.CircleGeometry(320, 48), new THREE.MeshStandardMaterial({ color: 0xcbc6bc, roughness: 0.98 }));
  studioPlane.rotation.x = -Math.PI / 2;
  studioPlane.position.y = -1.65;
  studioPlane.receiveShadow = true;
  siteGroup.add(studioPlane);

  siteGroup.add(box(68, 1.5, 148, mats.turfGround, 5, -0.8, 6, false, true));

  // Street sidewalks (North & East)
  siteGroup.add(box(80, 0.24, 5.0, mats.concrete, 6, -0.62, -67, false, true));
  siteGroup.add(box(5.0, 0.24, 152, mats.concrete, 37.5, -0.62, 6, false, true));

  // Crushed granite walkway with steel edging to North front door
  siteGroup.add(box(6.2, 0.18, 16.5, mats.graniteWalk, 5.2, -0.42, -58.2, false, true));
  siteGroup.add(box(8.4, 0.52, 4.2, mats.concrete, 5.2, -0.26, -51.5, true, true));

  // Concrete ribbon driveway strips into Garage & Carport
  for (const dz of [17.5, 24.5, 38.0, 43.5]) {
    siteGroup.add(box(25, 0.16, 3.0, mats.concrete, 22.5, -0.6, dz, false, true));
  }

  // East Courtyard Pebble Terrace & Geometric Dark Triangular Stepping Pavers (Slide 4)
  siteGroup.add(box(21.5, 0.36, 40.0, mats.pebbleBed, 21.8, -0.24, -17.0, false, true));
  siteGroup.add(box(5.0, 0.44, 16.0, mats.concrete, 13.4, -0.2, -25.4, false, true)); // Porch apron outside Living doors

  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(4.2, 1.4);
  triShape.lineTo(1.6, 3.8);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.18, bevelEnabled: false });
  triGeo.rotateX(Math.PI / 2);
  const paverPositions = [
    [16.5, -35.5, 0.2], [21.5, -36.2, 2.1], [26.5, -35.0, 0.8],
    [16.8, -15.5, 1.1], [22.0, -14.5, 2.8], [27.2, -15.8, 0.5],
  ];
  for (const [px, pz, rot] of paverPositions) {
    const pm = new THREE.Mesh(triGeo, mats.paverDark);
    pm.position.set(px, 0.08, pz);
    pm.rotation.y = rot;
    pm.receiveShadow = true;
    siteGroup.add(pm);
  }

  // TRUE D-SHAPED / ROMAN-ARCH RAISED COURTYARD PLUNGE POOL (Sheet A1.0 & Slide 4/5)
  // Centered on axis with the 12'x10' Living Room arched doors (wz = -25.4, wx = +14.8..+30.2, width = 11.2')
  const poolZ = -25.4;
  const poolR = 5.6; // half-width = 5.6' -> 11.2' wide
  const makeStadiumPath = (xLeft, xRight, r, isPath = false) => {
    const p = isPath ? new THREE.Path() : new THREE.Shape();
    p.moveTo(xLeft + r, -r);
    p.lineTo(xRight - r, -r);
    p.absarc(xRight - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    p.lineTo(xLeft + r, r);
    p.absarc(xLeft + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return p;
  };

  // Outer raised pool shell (y = -0.2 to +1.42')
  const poolOuter = makeStadiumPath(14.6, 30.6, poolR + 0.95, false);
  const poolInnerHole = makeStadiumPath(15.55, 29.65, poolR, true);
  poolOuter.holes.push(poolInnerHole);
  const poolWallGeo = new THREE.ExtrudeGeometry(poolOuter, { depth: 1.62, bevelEnabled: false, curveSegments: 28 });
  poolWallGeo.rotateX(-Math.PI / 2);
  const poolWallMesh = new THREE.Mesh(poolWallGeo, mats.copingStone);
  poolWallMesh.position.set(0, -0.2, poolZ);
  poolWallMesh.castShadow = true;
  poolWallMesh.receiveShadow = true;
  siteGroup.add(poolWallMesh);

  // Inner Dragon-Scale glazed waterline tile liner
  const linerOuter = makeStadiumPath(15.55, 29.65, poolR, false);
  const linerHole = makeStadiumPath(15.72, 29.48, poolR - 0.16, true);
  linerOuter.holes.push(linerHole);
  const linerGeo = new THREE.ExtrudeGeometry(linerOuter, { depth: 1.48, bevelEnabled: false, curveSegments: 28 });
  linerGeo.rotateX(-Math.PI / 2);
  const linerMesh = new THREE.Mesh(linerGeo, mats.poolTile);
  linerMesh.position.set(0, -0.15, poolZ);
  siteGroup.add(linerMesh);

  // Deep emerald-teal pool floor + crystal-clear glowing turquoise water surface at y = +1.18'
  const waterShape = makeStadiumPath(15.65, 29.55, poolR - 0.08, false);
  const poolBottomGeo = new THREE.ShapeGeometry(waterShape, 28);
  poolBottomGeo.rotateX(-Math.PI / 2);
  const poolBottom = new THREE.Mesh(poolBottomGeo, mats.poolTile);
  poolBottom.position.set(0, 0.05, poolZ);
  siteGroup.add(poolBottom);

  const waterGeo = new THREE.ShapeGeometry(waterShape, 28);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, mats.poolWater);
  waterMesh.position.set(0, 1.18, poolZ);
  siteGroup.add(waterMesh);

  const poolLight = new THREE.PointLight(0x3af0e0, 0.6, 30);
  poolLight.position.set(22.5, 2.2, poolZ);
  siteGroup.add(poolLight);
  nightLights.push({ light: poolLight, nightIntensity: 3.0, dayIntensity: 0.5 });

  // TRUE GARDEN WALL LOCATION (Sheet A1.0: separates Garage Driveway from Pool Courtyard along wz = +7.8', NEVER blocking the pool!)
  siteGroup.add(box(17.5, 4.4, 0.65, mats.breezeBlock, 20.2, 2.0, 7.8, true, true));
  siteGroup.add(box(17.7, 0.2, 0.85, mats.copingStone, 20.2, 4.3, 7.8, true, true));

  // ==========================================================================
  // 2. FIRST FLOOR ARCHITECTURE WITH TRUE PUNCHED WINDOW & DOOR CUTOUTS
  // ==========================================================================
  firstFloorGroup.add(box(29.0, 0.6, 44.5, mats.concrete, -3.5, -0.3, -24.0, true, true));
  firstFloorGroup.add(box(21.2, 0.08, 34.5, mats.floorWood, 0.2, 0.04, -19.5, false, true));

  // Entry Foyer diagonal B&W checkerboard tile floor
  firstFloorGroup.add(box(8.8, 0.09, 14.2, mats.checkerFloor, 6.0, 0.045, -42.6, false, true));
  firstFloorGroup.add(box(8.6, 0.09, 11.2, mats.checkerFloor, -2.6, 0.045, -41.0, false, true));

  // A. North Curved Iron Ore Brick Entry Wall (wx = +1.8..+16.8, wz = -50.1) with real punched Entry Door 100 & 2 V Glass Blocks
  const brickH = 10.1;
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: 1.8, u2: 16.8, yBot: 0, yTop1: brickH, fixedCoord: -50.1, thickness: 0.95,
    mat: mats.brick, mats,
    openings: [
      { u: 5.2, y: 5.0, w: 5.0, h: 9.8, arched: false, mullions: 1 },
      { u: 11.5, y: 5.0, w: 1.35, h: 9.8, glassBlock: true },
      { u: 14.2, y: 5.0, w: 1.35, h: 9.8, glassBlock: true },
    ],
  });

  // Vertical linear LED wall sconce beside front door
  firstFloorGroup.add(box(0.18, 7.2, 0.22, mats.fascia, 8.9, 5.2, -50.65));
  firstFloorGroup.add(box(0.08, 6.8, 0.08, mats.ledGlow, 8.9, 5.2, -50.78));
  const entrySconceLight = new THREE.PointLight(0xffcb85, 0.8, 16);
  entrySconceLight.position.set(8.9, 5.5, -51.6);
  firstFloorGroup.add(entrySconceLight);
  nightLights.push({ light: entrySconceLight, nightIntensity: 2.2, dayIntensity: 0.35 });

  // Smooth Curved NE Brick Corner (R = 2.4') + East Reading Nook & Pool Bath Brick Wall with 10' V Glass Block
  const curveCorner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, brickH, 24, 1, false, 0, Math.PI * 0.5),
    mats.brick
  );
  curveCorner.position.set(16.8, brickH * 0.5, -47.7);
  curveCorner.rotation.y = Math.PI * 0.5;
  curveCorner.castShadow = true;
  firstFloorGroup.add(curveCorner);

  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: -47.7, u2: -34.6, yBot: 0, yTop1: brickH, fixedCoord: 18.8, thickness: 0.95,
    mat: mats.brick, mats,
    openings: [
      { u: -39.2, y: 5.0, w: 1.35, h: 9.8, glassBlock: true },
    ],
  });
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: 11.0, u2: 19.2, yBot: 0, yTop1: brickH, fixedCoord: -34.6, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [{ u: 13.5, y: 4.5, w: 2.5, h: 8.4 }], // Pool Bath exterior door 105
  });

  // Curved Dark-Charcoal Hardie Entry Canopy / Eyebrow
  firstFloorGroup.add(box(20.0, 0.95, 18.0, mats.fascia, 11.2, 10.55, -43.2));
  firstFloorGroup.add(box(19.6, 0.08, 17.6, mats.soffitWood, 11.2, 10.05, -43.2, false, true));
  firstFloorGroup.add(box(0.95, 10.8, 1.4, mats.fascia, 1.3, 5.4, -50.2));

  // B. Central North Stucco Wall + Matte-Black Recessed B&B Window Channel (I/A) + 2-Story Brick Pier
  firstFloorGroup.add(box(7.9, 11.8, 0.95, mats.stucco, -3.15, 5.9, -47.0));
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: -8.6, u2: -7.1, yBot: 0, yTop1: 11.8, fixedCoord: -46.7, thickness: 0.85,
    mat: mats.bnbBlack, mats,
    openings: [{ u: -7.85, y: 5.5, w: 1.35, h: 5.0 }],
  });
  firstFloorGroup.add(box(2.6, 11.8, 1.25, mats.brick, -9.9, 5.9, -47.0));

  // C. North-West 1-Story Sloped Office & Office Bath (Bath 1) Wing
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: -18.8, u2: -11.2, yBot: 0, yTop1: 8.95, yTop2: 11.5, fixedCoord: -45.0, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [{ u: -15.6, y: 5.5, w: 1.5, h: 5.0 }],
  });
  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: -45.0, u2: -25.5, yBot: 0, yTop1: 9.0, fixedCoord: -18.8, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [
      { u: -38.0, y: 5.5, w: 3.0, h: 5.0, mullions: 1 }, // Office G casement
      { u: -29.2, y: 7.4, w: 5.0, h: 2.6 },              // Bath 1 F clerestory
    ],
  });
  firstFloorGroup.add(box(8.3, 9.5, 0.85, mats.stucco, -14.6, 4.75, -25.5));
  firstFloorGroup.add(createSlopedRoof({
    xMin: -20.8, xMax: -10.6, zMin: -47.0, zMax: -24.5,
    yAtXMin: 8.4, yAtXMax: 11.8, thickness: 0.78,
    fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood,
  }));

  // D. East Courtyard Living Wall with REAL Punched 12'x10' Triple-Arched Steel Doors + Curved-Post Pergola (Slide 4)
  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: -34.6, u2: -16.5, yBot: 0, yTop1: 11.6, fixedCoord: 11.0, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [{ u: -25.4, y: 5.0, w: 12.0, h: 9.8, arched: true, mullions: 2 }],
  });

  // Curved-Post Matte-Black Metal Pergola Trellis over Living Courtyard Porch (Slide 4 & ext_courtyard_v2)
  firstFloorGroup.add(box(4.6, 0.24, 13.6, mats.fascia, 13.4, 10.35, -25.4));
  for (let i = 0; i < 9; i++) {
    firstFloorGroup.add(box(4.4, 0.14, 0.18, mats.fascia, 13.4, 10.35, -31.0 + i * 1.4));
  }
  // Outer arched pergola support posts
  firstFloorGroup.add(box(0.28, 10.3, 0.28, mats.fascia, 15.4, 5.15, -31.8));
  firstFloorGroup.add(box(0.28, 10.3, 0.28, mats.fascia, 15.4, 5.15, -19.0));

  // E. SMOOTH CONTINUOUS CURVED DINING BAY (Zero gaps — continuous cylindrical stucco + curved glass + wood-soffit roof!)
  const bayCenter = [11.0, -10.4];
  const bayR = 8.4;
  const bayTheta = Math.PI * 0.56;
  // Curved stucco knee wall (y = 0..2.9')
  const kneeGeo = new THREE.CylinderGeometry(bayR, bayR, 2.9, 32, 1, true, 0, bayTheta);
  const kneeMesh = new THREE.Mesh(kneeGeo, mats.stucco);
  kneeMesh.position.set(bayCenter[0], 1.45, bayCenter[1]);
  kneeMesh.castShadow = true;
  firstFloorGroup.add(kneeMesh);
  // Curved transparent glass band (y = 2.9..9.9')
  const bayGlassGeo = new THREE.CylinderGeometry(bayR - 0.05, bayR - 0.05, 7.0, 32, 1, true, 0, bayTheta);
  const bayGlass = new THREE.Mesh(bayGlassGeo, mats.glassClear);
  bayGlass.position.set(bayCenter[0], 6.4, bayCenter[1]);
  firstFloorGroup.add(bayGlass);
  // Slim vertical black mullions along the smooth curved bay
  for (let m = 0; m <= 5; m++) {
    const a = (m / 5) * bayTheta;
    const mx = bayCenter[0] + Math.sin(a) * bayR;
    const mz = bayCenter[1] + Math.cos(a) * bayR;
    const mul = box(0.16, 7.2, 0.22, mats.fascia, mx, 6.4, mz);
    mul.rotation.y = a;
    firstFloorGroup.add(mul);
  }
  // Curved stucco fascia + overhanging curved roof (R = 10.4') with warm T&G wood soffit + North return wall w/ Window C
  const bayHeader = new THREE.Mesh(new THREE.CylinderGeometry(bayR, bayR, 1.3, 32, 1, false, 0, bayTheta), mats.stucco);
  bayHeader.position.set(bayCenter[0], 10.55, bayCenter[1]);
  firstFloorGroup.add(bayHeader);
  const bayRoof = new THREE.Mesh(new THREE.CylinderGeometry(bayR + 2.0, bayR + 2.0, 0.72, 32, 1, false, 0, bayTheta + 0.06), mats.fascia);
  bayRoof.position.set(bayCenter[0], 11.25, bayCenter[1]);
  bayRoof.castShadow = true;
  firstFloorGroup.add(bayRoof);
  firstFloorGroup.add(box(10.4, 0.72, 6.4, mats.fascia, 16.2, 11.25, -13.5));
  const baySoffit = new THREE.Mesh(new THREE.CylinderGeometry(bayR + 1.9, bayR + 1.9, 0.08, 32, 1, false, 0, bayTheta + 0.05), mats.soffitWood);
  baySoffit.position.set(bayCenter[0], 10.86, bayCenter[1]);
  firstFloorGroup.add(baySoffit);
  // North-facing Dining wall (z = -16.5..bay tip, with 3'x10' Pool Window C!)
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: 11.0, u2: 19.3, yBot: 0, yTop1: 11.2, fixedCoord: -11.9, thickness: 0.75,
    mat: mats.stucco, mats,
    openings: [{ u: 15.2, y: 5.0, w: 3.2, h: 9.6 }],
  });

  // West Living & Mud Wall + South Mud Glass-Block Transom U
  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: -25.5, u2: -2.0, yBot: 0, yTop1: 11.6, fixedCoord: -10.6, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [
      { u: -21.2, y: 5.0, w: 3.0, h: 9.8 },
      { u: -4.2, y: 4.5, w: 2.6, h: 8.6 },
    ],
  });
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: -10.6, u2: 11.0, yBot: 0, yTop1: 10.2, fixedCoord: -2.0, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [
      { u: -2.5, y: 8.9, w: 11.6, h: 2.0, glassBlock: true }, // Transom U
      { u: 8.5, y: 4.5, w: 3.0, h: 8.6 },                     // Patio door 109
    ],
  });

  // F. Screened Patio, 2-Car Garage, Open Carport & Detached Rear ADU
  firstFloorGroup.add(box(22.0, 0.5, 10.5, mats.concrete, 0.2, -0.25, 3.25));
  firstFloorGroup.add(box(0.12, 9.5, 10.2, mats.screenMesh, 10.9, 4.75, 3.25, false, false));
  firstFloorGroup.add(box(0.12, 9.5, 10.2, mats.screenMesh, -10.5, 4.75, 3.25, false, false));

  firstFloorGroup.add(box(21.6, 9.8, 24.5, mats.stucco, 0.2, 4.9, 20.75));
  firstFloorGroup.add(box(0.35, 8.0, 16.0, mats.darkWalnut, 11.05, 4.0, 20.75)); // Flush dark garage door

  firstFloorGroup.add(box(25.6, 0.88, 50.0, mats.fascia, 0.2, 10.25, 22.8));
  firstFloorGroup.add(box(25.2, 0.08, 49.6, mats.soffitWood, 0.2, 9.78, 22.8, false, true));

  for (const px of [-9.8, 10.2]) {
    for (const pz of [39.5, 46.2]) {
      firstFloorGroup.add(box(0.55, 9.8, 0.55, mats.fascia, px, 4.9, pz));
    }
  }

  // Detached Rear ADU (wy = -1.5..+10.5')
  firstFloorGroup.add(box(32.5, 0.6, 18.4, mats.concrete, -2.95, -1.8, 56.2));
  firstFloorGroup.add(box(31.8, 0.08, 17.8, mats.floorWood, -2.95, -1.46, 56.2, false, true));
  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: 47.4, u2: 65.0, yBot: -1.5, yTop1: 10.2, fixedCoord: 12.8, thickness: 0.95,
    mat: mats.brick, mats,
    openings: [
      { u: 50.2, y: 3.2, w: 3.0, h: 8.8 },
      { u: 58.6, y: 3.5, w: 1.35, h: 9.8, glassBlock: true },
      { u: 61.5, y: 3.5, w: 1.35, h: 9.8, glassBlock: true },
    ],
  });
  firstFloorGroup.add(box(31.5, 11.6, 0.85, mats.stucco, -3.4, 4.3, 47.4));
  buildPunchedWall(firstFloorGroup, {
    axis: "x", u1: 47.4, u2: 65.0, yBot: -1.5, yTop1: 9.4, fixedCoord: -18.8, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [
      { u: 50.5, y: 5.2, w: 5.5, h: 2.0 },
      { u: 56.5, y: 3.8, w: 3.0, h: 5.0 },
      { u: 61.8, y: 3.8, w: 3.0, h: 5.0 },
    ],
  });
  buildPunchedWall(firstFloorGroup, {
    axis: "z", u1: -18.8, u2: 12.8, yBot: -1.5, yTop1: 8.6, fixedCoord: 65.0, thickness: 0.85,
    mat: mats.stucco, mats,
    openings: [
      { u: -15.5, y: 3.5, w: 1.5, h: 9.6 },
      { u: -8.5, y: 3.5, w: 1.5, h: 9.6 },
      { u: 3.5, y: 3.2, w: 8.5, h: 8.8, mullions: 2 },
    ],
  });
  const aduSlab = box(36.5, 0.82, 22.4, mats.fascia, -2.95, 9.4, 56.4);
  aduSlab.rotation.x = Math.atan2(3.6, 22.4);
  firstFloorGroup.add(aduSlab);

  // ==========================================================================
  // 3. FIRST FLOOR INTERIORS (Entry, Reading Nook, Pool Bath, Office, Bath 1, Living, Kitchen, Dining)
  // ==========================================================================
  // Entry Curved Stair + Fluted Walnut Twin Deep Archways
  buildPunchedWall(firstInteriorGroup, {
    axis: "x", u1: -50.0, u2: -35.0, yBot: 0, yTop1: 10.0, fixedCoord: 8.2, thickness: 1.5,
    mat: mats.darkWalnut, mats,
    openings: [{ u: -44.2, y: 4.0, w: 3.4, h: 8.0, arched: true, openOnly: true }],
  });
  firstInteriorGroup.add(box(1.4, 0.08, 3.0, mats.ledGlow, 8.2, 7.95, -44.2, false, false));

  for (let st = 0; st < 13; st++) {
    firstInteriorGroup.add(box(3.4, 0.22, 0.95, mats.soffitWood, 5.8, 0.45 + st * 0.88, -37.2 - st * 0.86));
  }
  firstInteriorGroup.add(box(0.5, 4.8, 9.2, mats.stuccoInterior, 4.0, 2.4, -41.5));
  firstInteriorGroup.add(box(1.5, 1.85, 6.4, mats.darkWalnut, 3.0, 0.92, -41.5));
  const chandelier = new THREE.Mesh(new THREE.SphereGeometry(0.88, 16, 12), mats.ledGlow);
  chandelier.position.set(2.2, 8.9, -44.5);
  firstInteriorGroup.add(chandelier);
  const entryIntLight = new THREE.PointLight(0xffe4bc, 1.2, 22);
  entryIntLight.position.set(2.2, 8.3, -44.5);
  firstInteriorGroup.add(entryIntLight);

  // Reading Nook (Slide 35): Damask dark wall, collectible shelves, curved window bench, violet-amber linear hearth, burnt-amber swivel chair
  firstInteriorGroup.add(box(9.8, 9.8, 0.5, mats.damaskDark, 13.8, 4.9, -40.8)); // Partition between Nook & Pool Bath
  firstInteriorGroup.add(box(1.1, 9.4, 7.2, mats.darkWalnut, 9.6, 4.7, -45.5));   // Collectible bookshelves
  firstInteriorGroup.add(box(5.6, 0.38, 1.7, mats.warmWalnut, 14.2, 1.55, -48.6)); // Floating glass-block bench
  firstInteriorGroup.add(box(0.25, 1.3, 4.2, mats.flameGlow, 9.05, 2.4, -45.8));   // TV-size violet-amber linear fireplace
  const amberChair = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.2, 2.5, 20), mats.amberVelvet);
  amberChair.position.set(13.5, 1.25, -44.8);
  firstInteriorGroup.add(amberChair);
  const nookLight = new THREE.PointLight(0xffdba8, 1.4, 18);
  nookLight.position.set(14.0, 8.2, -45.0);
  firstInteriorGroup.add(nookLight);

  // Pool / Powder Bath (Slide 36): Marigold metallic tile walls, Basalt Concrete floating vanity, matte-black smart toilet
  firstInteriorGroup.add(box(8.8, 9.6, 0.35, mats.marigoldTile, 14.2, 4.8, -40.4));
  firstInteriorGroup.add(box(3.2, 0.85, 1.8, mats.basaltSlate, 14.8, 2.5, -35.6));
  firstInteriorGroup.add(box(1.3, 1.6, 1.9, mats.infinitiBlack, 16.8, 0.8, -38.2));
  const poolBathLight = new THREE.PointLight(0xffdfb0, 1.35, 15);
  poolBathLight.position.set(15.0, 8.0, -37.5);
  firstInteriorGroup.add(poolBathLight);

  // Study / Office (Slide 33): Arched Door 101, charcoal walls, corner Basalt Concrete floating desk + dual monitors, 59" live-edge walnut shelves, cognac chair, West sofa
  buildPunchedWall(firstInteriorGroup, {
    axis: "x", u1: -46.8, u2: -34.6, yBot: 0, yTop1: 10.0, fixedCoord: -7.2, thickness: 1.6,
    mat: mats.stuccoInterior, mats,
    openings: [{ u: -40.8, y: 4.0, w: 3.2, h: 8.0, arched: true, openOnly: true }],
  });
  firstInteriorGroup.add(box(11.2, 9.0, 0.45, mats.charcoalWall, -13.0, 4.5, -33.8)); // Partition between Office & Bath 1
  // Corner floating Basalt Concrete desk + dual monitors + live-edge shelves
  firstInteriorGroup.add(box(2.3, 0.2, 7.6, mats.basaltSlate, -9.2, 2.5, -39.5));
  firstInteriorGroup.add(box(0.14, 1.4, 3.6, mats.infinitiBlack, -8.5, 3.6, -39.5)); // Dual monitors
  firstInteriorGroup.add(box(0.95, 0.14, 4.9, mats.warmWalnut, -8.5, 5.2, -39.5));   // 59" live-edge shelf 1
  firstInteriorGroup.add(box(0.95, 0.14, 4.9, mats.warmWalnut, -8.5, 6.5, -39.5));   // 59" live-edge shelf 2
  firstInteriorGroup.add(box(1.9, 2.4, 1.9, mats.cognacLeather, -11.4, 1.2, -39.5)); // Cognac leather chair
  firstInteriorGroup.add(box(2.6, 1.6, 6.2, mats.charcoalWall, -16.8, 0.8, -39.0));  // West wall sofa
  const officeLight = new THREE.PointLight(0xffe2b8, 1.55, 20);
  officeLight.position.set(-12.5, 8.2, -39.5);
  firstInteriorGroup.add(officeLight);

  // Office Bath / Bath 1 (Slide 34): Black 3D chevron shower wall, emerald herringbone floor, Champagne Bronze trim, black smart toilet, floating walnut/Avocatus vanity + gold bamboo mirror
  firstInteriorGroup.add(box(3.4, 0.08, 7.6, mats.emeraldTile, -16.8, 0.06, -29.6)); // Emerald herringbone shower floor
  firstInteriorGroup.add(box(0.12, 8.4, 5.4, mats.glassClear, -15.1, 4.2, -30.5));   // Crystal-clear frameless shower glass!
  firstInteriorGroup.add(box(3.4, 8.8, 0.35, mats.bnbBlack, -16.8, 4.4, -33.4));     // Black 3D chevron shower wall
  firstInteriorGroup.add(box(0.8, 0.12, 0.8, mats.champagneGold, -16.8, 7.4, -32.2));// Champagne Bronze rain head
  firstInteriorGroup.add(box(1.3, 1.6, 1.8, mats.infinitiBlack, -13.2, 0.8, -27.2)); // Matte black smart toilet
  firstInteriorGroup.add(box(1.9, 1.8, 3.8, mats.warmWalnut, -10.2, 1.5, -29.8));    // Floating walnut vanity
  firstInteriorGroup.add(box(2.0, 0.16, 3.9, mats.avocatus, -10.2, 2.48, -29.8));    // Avocatus remnant top
  const octMirror = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.32, 8), mats.champagneGold);
  octMirror.rotation.y = -Math.PI / 2;
  octMirror.position.set(-9.2, 5.2, -29.8);
  firstInteriorGroup.add(octMirror);
  const bath1Light = new THREE.PointLight(0xffe4bc, 1.65, 18);
  bath1Light.position.set(-13.2, 8.2, -29.5);
  firstInteriorGroup.add(bath1Light);

  // Living Room (Slide 28): 10' Arched Steel Entry Partition + Plaster Hearth + Walnut Bookcase + Pit Sofa + 2 Eames Chairs
  buildPunchedWall(firstInteriorGroup, {
    axis: "z", u1: -7.2, u2: 11.0, yBot: 0, yTop1: 10.2, fixedCoord: -34.6, thickness: 0.55,
    mat: mats.stuccoInterior, mats,
    openings: [{ u: 2.2, y: 5.0, w: 7.6, h: 9.8, arched: true, mullions: 2 }],
  });
  firstInteriorGroup.add(box(1.5, 10.0, 5.8, mats.stuccoInterior, -9.4, 5.0, -28.0));
  firstInteriorGroup.add(box(1.3, 9.2, 4.8, mats.warmWalnut, -9.5, 4.6, -32.2));
  firstInteriorGroup.add(box(7.8, 1.4, 6.8, mats.upholsteryCream, 0.6, 0.7, -25.5));
  firstInteriorGroup.add(box(7.8, 2.5, 1.2, mats.upholsteryCream, 0.6, 1.25, -28.5));
  firstInteriorGroup.add(box(2.5, 2.3, 2.5, mats.cognacLeather, 6.6, 1.15, -21.8));
  firstInteriorGroup.add(box(2.5, 2.3, 2.5, mats.cognacLeather, 6.6, 1.15, -29.0));

  // Kitchen & Avocatus Waterfall Island + Black-Stained Walnut Cabinets + Dark-Teal Crypton Banquette (Slides 17, 19, 26, 27)
  firstInteriorGroup.add(box(2.3, 9.6, 11.5, mats.darkWalnut, -9.2, 4.8, -11.8));
  firstInteriorGroup.add(box(4.0, 2.95, 9.8, mats.bnbBlack, -1.2, 1.48, -11.5));
  firstInteriorGroup.add(box(4.4, 0.24, 10.4, mats.avocatus, -1.0, 3.05, -11.5));
  firstInteriorGroup.add(box(4.4, 3.05, 0.24, mats.avocatus, -1.0, 1.52, -16.6));
  firstInteriorGroup.add(box(0.24, 0.18, 7.0, mats.darkWalnut, -1.0, 7.45, -11.5)); // 84" Walnut LED bar pendant
  firstInteriorGroup.add(box(0.16, 0.06, 6.8, mats.ledGlow, -1.0, 7.33, -11.5));
  const kitLight = new THREE.PointLight(0xffe2b5, 1.4, 26);
  kitLight.position.set(-0.5, 7.1, -11.5);
  firstInteriorGroup.add(kitLight);

  // Dark Charcoal-Teal Crypton Curved Banquette + Contoured Wenge Table + 3 Faceted Pendants (Slide 27)
  const banq = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 1.75, 24, 1, false, 0, bayTheta), mats.cryptonTeal);
  banq.position.set(bayCenter[0], 0.88, bayCenter[1]);
  firstInteriorGroup.add(banq);
  const wengeTable = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.18, 24), mats.darkWalnut);
  wengeTable.scale.set(1.0, 1.0, 1.48);
  wengeTable.position.set(13.6, 2.55, -8.2);
  firstInteriorGroup.add(wengeTable);
  firstInteriorGroup.add(box(1.1, 2.5, 1.6, mats.warmWalnut, 13.6, 1.25, -8.2));
  for (const [px, py, pz] of [[13.2, 7.2, -7.4], [14.1, 6.8, -8.8], [12.9, 6.5, -9.1]]) {
    const pend = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.fascia);
    pend.position.set(px, py, pz);
    firstInteriorGroup.add(pend);
  }

  // ==========================================================================
  // 4. SECOND FLOOR ARCHITECTURE — WARM OFF-WHITE / ECRU STUCCO + 6' BELLY BAND!
  //    (Fixes "Why is the upstairs exterior black in the web render?" 100%!)
  // ==========================================================================
  const y2 = 11.69;
  const yBandBot = 14.69; // +3'-0" sill datum
  const yBandTop = 20.78; // +9'-1" T.O.P. datum (6'-0" tall Board & Batten belly band)
  const yRoofAt = (wx) => 20.8 + (wx + 10.6) * (4.0 / 12.0); // 20.8' at West (-10.6) -> 28.0' at East (+11.0)
  const yEastTop = yRoofAt(11.0); // 28.0'
  const seR = 3.5; // Smoothly curved South-East 2nd-story corner radius (wx = 7.5..11.0, wz = 7.3..10.8)

  // 2nd Floor Slab
  secondFloorGroup.add(box(21.6, 0.82, 57.8, mats.stucco, 0.2, y2 - 0.41, -18.1));
  secondFloorGroup.add(box(21.0, 0.08, 57.0, mats.floorWood, 0.2, y2 + 0.04, -18.1, false, true));

  // A. North 2nd-Floor Sloped Stucco Wall + Black Recessed B&B Channel (ONLY North channel is black!) + Brick Pier
  buildPunchedWall(secondFloorGroup, {
    axis: "z", u1: -7.1, u2: 11.0, yBot: y2, yTop1: yRoofAt(-7.1), yTop2: yEastTop, fixedCoord: -47.0, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [
      { u: 5.9, y: y2 + 5.5, w: 1.5, h: 6.0 },
      { u: 8.0, y: y2 + 5.5, w: 1.5, h: 6.0 },
    ],
  });
  buildPunchedWall(secondFloorGroup, {
    axis: "z", u1: -8.6, u2: -7.1, yBot: y2, yTop1: yRoofAt(-8.6), yTop2: yRoofAt(-7.1), fixedCoord: -46.7, thickness: 0.85,
    mat: mats.bnbBlack, mats,
    openings: [{ u: -7.85, y: y2 + 5.0, w: 1.35, h: 6.0 }],
  });
  buildPunchedWall(secondFloorGroup, {
    axis: "z", u1: -11.2, u2: -8.6, yBot: y2, yTop1: yRoofAt(-11.2), yTop2: yRoofAt(-8.6), fixedCoord: -47.0, thickness: 1.25,
    mat: mats.brick, mats, openings: [],
  });

  // B. EAST 2ND-STORY FACADE (3-Band Architecture per Sheet A3.0-2 & Sheet A1.0!):
  //   1) Lower 3'-0" band (y = 11.69..14.69): OFF-WHITE STUCCO
  //   2) Middle 6'-0" belly band (y = 14.69..20.78): WARM OFF-WHITE / ECRU VERTICAL BOARD & BATTEN
  //   3) Upper 7'-3" wall (y = 20.78..28.0): OFF-WHITE STUCCO (tall M, M, J windows extend 3' up into this stucco!)
  secondFloorGroup.add(box(0.9, 3.0, 54.3, mats.stucco, 11.0, y2 + 1.5, -19.85));

  // Middle 6'-0" Board & Batten belly band (u = -43.5..+7.3; North pier -47..-43.5 is Stucco per A3.0-2!)
  secondFloorGroup.add(box(0.9, 6.09, 3.5, mats.stucco, 11.0, (yBandBot + yBandTop) * 0.5, -45.25));
  const eastBandMesh = buildPunchedWall(secondFloorGroup, {
    axis: "x", u1: -43.5, u2: 7.3, yBot: yBandBot, yTop1: yBandTop, fixedCoord: 11.04, thickness: 0.94,
    mat: mats.bnbEcru, mats,
    openings: [
      { u: -41.5, y: y2 + 6.0, w: 3.0, h: 9.0, openOnly: true },
      { u: -33.5, y: y2 + 7.5, w: 4.0, h: 3.0 },
      { u: -24.0, y: y2 + 7.5, w: 10.0, h: 3.0 },
      { u: -14.2, y: y2 + 7.5, w: 4.0, h: 3.0 },
      { u: -3.0, y: y2 + 6.0, w: 3.0, h: 9.0, openOnly: true },
      { u: 4.8, y: y2 + 6.0, w: 3.0, h: 9.0, openOnly: true },
    ],
  });
  upstairsBandMeshes.push(eastBandMesh);

  // Upper 7.22' Stucco wall above T.O.P. (y = 20.78..28.0) with full 9'-0" tall J, M, M window frames mounted cleanly!
  buildPunchedWall(secondFloorGroup, {
    axis: "x", u1: -47.0, u2: 7.3, yBot: yBandTop, yTop1: yEastTop, fixedCoord: 11.0, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [
      { u: -41.5, y: y2 + 6.0, w: 3.0, h: 9.0 },
      { u: -3.0, y: y2 + 6.0, w: 3.0, h: 9.0 },
      { u: 4.8, y: y2 + 6.0, w: 3.0, h: 9.0 },
    ],
  });

  // Smoothly Curved South-East 2nd-Story Corner (R = 3.5' from East wx=11.0 around to South wz=10.8!)
  const seBot = new THREE.Mesh(new THREE.CylinderGeometry(seR, seR, 3.0, 20, 1, false, 0, Math.PI * 0.5), mats.stucco);
  seBot.position.set(7.5, y2 + 1.5, 7.3);
  secondFloorGroup.add(seBot);

  const seMid = new THREE.Mesh(new THREE.CylinderGeometry(seR + 0.04, seR + 0.04, 6.09, 20, 1, false, 0, Math.PI * 0.5), mats.bnbEcru);
  seMid.position.set(7.5, (yBandBot + yBandTop) * 0.5, 7.3);
  secondFloorGroup.add(seMid);
  upstairsBandMeshes.push(seMid);

  const seTop = new THREE.Mesh(new THREE.CylinderGeometry(seR, seR, yEastTop - yBandTop, 20, 1, false, 0, Math.PI * 0.5), mats.stucco);
  seTop.position.set(7.5, (yBandTop + yEastTop) * 0.5, 7.3);
  secondFloorGroup.add(seTop);

  // C. SOUTH 2ND-STORY SLOPED WALL (Off-White Stucco + 9'x6' 3-Panel Slider N + right 2.5' Board & Batten return per A3.1-3)
  buildPunchedWall(secondFloorGroup, {
    axis: "z", u1: -10.6, u2: 7.5, yBot: y2, yTop1: yRoofAt(-10.6), yTop2: yRoofAt(7.5), fixedCoord: 10.8, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [{ u: 0.5, y: y2 + 6.0, w: 9.0, h: 6.0, mullions: 2 }],
  });
  const southBandStrip = box(2.5, 6.09, 0.96, mats.bnbEcru, 6.25, (yBandBot + yBandTop) * 0.5, 10.8);
  secondFloorGroup.add(southBandStrip);
  upstairsBandMeshes.push(southBandStrip);

  // Physical 3D vertical batten strips every 1.4' along East 6'-0" belly band & curved SE corner so vertical relief reads crisply!
  const windowSpansEast = [[-43.0, -40.0], [-35.5, -31.5], [-29.0, -19.0], [-16.2, -12.2], [-4.5, -1.5], [3.3, 6.3]];
  for (let bz = -43.2; bz <= 7.2; bz += 1.4) {
    const inWin = windowSpansEast.some(([a, b]) => bz >= a && bz <= b);
    let bH = 6.09, bY = (yBandBot + yBandTop) * 0.5;
    if (inWin) {
      // Under K/L clerestory windows (sill at y2 + 6.0 = 17.69), battens still run from 14.69..17.69!
      const isClerestory = (bz >= -35.5 && bz <= -12.2);
      if (!isClerestory) continue;
      bH = 2.95;
      bY = yBandBot + bH * 0.5;
    }
    const rib = box(0.14, bH, 0.12, mats.bnbEcru, 11.55, bY, bz);
    secondFloorGroup.add(rib);
    upstairsBandMeshes.push(rib);
  }
  for (let a = 0.15; a < Math.PI * 0.48; a += 0.28) {
    const rx = 7.5 + Math.sin(a) * (seR + 0.08);
    const rz = 7.3 + Math.cos(a) * (seR + 0.08);
    const rib = box(0.12, 6.09, 0.14, mats.bnbEcru, rx, (yBandBot + yBandTop) * 0.5, rz);
    rib.rotation.y = a;
    secondFloorGroup.add(rib);
    upstairsBandMeshes.push(rib);
  }

  // D. WEST 2ND-STORY STUCCO WALL (with real punched cutouts for I, S, R, Q, P, O)
  buildPunchedWall(secondFloorGroup, {
    axis: "x", u1: -47.0, u2: 10.8, yBot: y2, yTop1: yRoofAt(-10.6), fixedCoord: -10.6, thickness: 0.9,
    mat: mats.stucco, mats,
    openings: [
      { u: -44.2, y: y2 + 5.2, w: 1.5, h: 6.0 },
      { u: -32.0, y: y2 + 5.0, w: 3.0, h: 6.0 },
      { u: -24.5, y: y2 + 6.2, w: 5.0, h: 3.0 },
      { u: -19.2, y: y2 + 6.2, w: 3.0, h: 3.0 },
      { u: -12.5, y: y2 + 6.2, w: 7.2, h: 3.0 },
      { u: 1.8, y: y2 + 7.4, w: 9.0, h: 2.0 },
    ],
  });

  // ==========================================================================
  // 5. SECOND FLOOR INTERIORS (Game Room, Bath 2, Poster Gallery, Master/Primary Bath 3, Primary Bdrm)
  // ==========================================================================
  // Gallery Hallway Partition Wall (wx = 5.8, wz = -8..-33) with Framed Concert Posters (Slide 60)
  secondInteriorGroup.add(box(0.45, 9.0, 25.0, mats.charcoalWall, 5.8, y2 + 4.5, -20.5));
  for (let p = 0; p < 6; p++) {
    secondInteriorGroup.add(box(0.12, 2.7, 1.9, mats.upholsteryCream, 6.1, y2 + 5.2, -30.0 + p * 3.8));
    secondInteriorGroup.add(box(0.16, 2.9, 2.1, mats.fascia, 6.06, y2 + 5.2, -30.0 + p * 3.8));
  }

  // Game Room (Slide 47 — North 2nd Fl wz = -33..-46.5):
  // Flat 9' perimeter LED cove + black micro-reeded tambour wainscot + upward LED ledge + 3D wavy dark walls + dual-monitor Basalt Concrete desk + L-sectional + wall OLED
  secondInteriorGroup.add(box(20.6, 3.2, 0.35, mats.bnbBlack, 0.2, y2 + 1.6, -33.0));
  secondInteriorGroup.add(box(20.2, 0.08, 0.14, mats.ledGlow, 0.2, y2 + 3.25, -33.1));
  // Perimeter ceiling LED cove frame at 9'-0" height
  secondInteriorGroup.add(box(19.6, 0.1, 0.14, mats.ledGlow, 0.2, y2 + 8.95, -46.2));
  secondInteriorGroup.add(box(19.6, 0.1, 0.14, mats.ledGlow, 0.2, y2 + 8.95, -33.4));
  // Long Dual-Workstation Built-in Basalt Concrete Gaming Desk along East stair wall + 2 Ultrawide Monitors
  secondInteriorGroup.add(box(2.3, 0.2, 11.2, mats.basaltSlate, 8.8, y2 + 2.5, -40.0));
  secondInteriorGroup.add(box(0.14, 1.4, 3.8, mats.infinitiBlack, 9.5, y2 + 3.6, -42.6));
  secondInteriorGroup.add(box(0.14, 1.4, 3.8, mats.infinitiBlack, 9.5, y2 + 3.6, -37.4));
  secondInteriorGroup.add(box(1.8, 2.6, 1.8, mats.fascia, 6.9, y2 + 1.3, -42.6));
  secondInteriorGroup.add(box(1.8, 2.6, 1.8, mats.fascia, 6.9, y2 + 1.3, -37.4));
  // Deep L-Shaped Lounge Sectional + North Wall OLED Screen
  secondInteriorGroup.add(box(6.8, 1.45, 6.4, mats.darkWalnut, -1.2, y2 + 0.72, -39.5));
  secondInteriorGroup.add(box(5.8, 3.2, 0.16, mats.infinitiBlack, -1.2, y2 + 5.2, -46.3));
  const gameLight = new THREE.PointLight(0xffdca8, 1.45, 24);
  gameLight.position.set(0.5, y2 + 8.4, -40.0);
  secondInteriorGroup.add(gameLight);

  // Game Room Bath / Bath 2 (Slide 48 — wx = -10.2..-2.5, wz = -22..-31):
  // Bijoux Black Terrazzo floor + Fluted Glass-Brick walk-in shower wall + deep plum-black tile + floating dark vanity
  secondInteriorGroup.add(box(7.6, 0.08, 8.6, mats.terrazzo, -6.4, y2 + 0.06, -26.5));
  secondInteriorGroup.add(box(4.4, 8.2, 0.42, mats.glassBlock, -8.0, y2 + 4.1, -25.2)); // Glass-brick shower divider!
  secondInteriorGroup.add(box(0.3, 8.8, 3.6, mats.plumTile, -10.0, y2 + 4.4, -23.5));
  secondInteriorGroup.add(box(3.8, 1.8, 1.8, mats.darkWalnut, -5.2, y2 + 1.5, -30.0));
  const bath2Light = new THREE.PointLight(0xffe2b8, 1.45, 18);
  bath2Light.position.set(-5.8, y2 + 8.2, -27.0);
  secondInteriorGroup.add(bath2Light);

  // Master / Primary Bath (Bath 3 — Slides 39, 41, 42 — wx = -10.2..+5.4, wz = -8.0..-21.5):
  // Full-height partition wall separating Primary Bath from Laundry / Bath 2
  secondInteriorGroup.add(box(16.2, 9.2, 0.45, mats.stuccoInterior, -2.1, y2 + 4.6, -21.5));
  // 1) Graphic Black & White Star-and-Cross Mosaic Floor Rug Inset
  secondInteriorGroup.add(box(15.2, 0.07, 13.0, mats.stuccoInterior, -2.4, y2 + 0.05, -14.5));
  secondInteriorGroup.add(box(5.2, 0.09, 7.6, mats.bwMosaic, -1.8, y2 + 0.065, -14.5));
  // 2) 72" Matte-Black Cast-Iron Clawfoot Tub + Black Floor Tub Filler + Infiniti Black Shelf Walls + Arched B&W Mosaic Inset!
  const blackTubOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.28, 2.15, 24), mats.infinitiBlack);
  blackTubOuter.scale.set(1.0, 1.0, 1.9);
  blackTubOuter.position.set(1.8, y2 + 1.15, -18.6);
  secondInteriorGroup.add(blackTubOuter);
  const whiteTubInner = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.15, 0.4, 24), mats.stuccoInterior);
  whiteTubInner.scale.set(1.0, 1.0, 1.82);
  whiteTubInner.position.set(1.8, y2 + 2.08, -18.6);
  secondInteriorGroup.add(whiteTubInner);
  secondInteriorGroup.add(box(0.16, 3.1, 0.16, mats.infinitiBlack, -0.8, y2 + 1.55, -17.2)); // Black floor tub filler
  // Tub shelf wing walls + Infiniti Black tops + Arched B&W mosaic wall inlay
  secondInteriorGroup.add(box(7.2, 3.4, 0.9, mats.stuccoInterior, 1.8, y2 + 1.7, -20.6));
  secondInteriorGroup.add(box(7.3, 0.14, 1.0, mats.infinitiBlack, 1.8, y2 + 3.45, -20.6));
  secondInteriorGroup.add(box(3.2, 4.4, 0.14, mats.bwMosaic, 1.8, y2 + 5.8, -20.1));
  // 3) Arched Walk-In Double Shower along West wall (wx = -10.2..-6.4) with B&W Mosaic Arch & Twin Black Rain Heads
  secondInteriorGroup.add(box(0.18, 8.6, 8.8, mats.glassClear, -6.4, y2 + 4.3, -14.5));
  secondInteriorGroup.add(box(0.16, 6.8, 3.6, mats.bwMosaic, -9.9, y2 + 3.8, -14.5));
  // 4) Floating Walnut Double Vanity + Infiniti Black Top + 2 Black Sinks + Backlit Rounded Mirror + Warm LED Toe-Kick
  secondInteriorGroup.add(box(7.8, 2.0, 2.0, mats.warmWalnut, -0.5, y2 + 1.45, -8.8));
  secondInteriorGroup.add(box(8.0, 0.16, 2.15, mats.infinitiBlack, -0.5, y2 + 2.52, -8.8));
  secondInteriorGroup.add(box(7.4, 0.1, 0.15, mats.ledGlow, -0.5, y2 + 0.25, -9.75));
  secondInteriorGroup.add(box(6.4, 3.2, 0.12, mats.ledGlow, -0.5, y2 + 5.2, -8.0));
  const primLight = new THREE.PointLight(0xfff0d6, 1.35, 24);
  primLight.position.set(-1.5, y2 + 8.5, -14.5);
  secondInteriorGroup.add(primLight);

  // Primary Bedroom South Suite (wz = -7.5..+10.2): King Bed + Curved SE Wall
  secondInteriorGroup.add(box(21.2, 9.0, 0.45, mats.stuccoInterior, 0.2, y2 + 4.5, -7.8));
  secondInteriorGroup.add(box(6.8, 1.8, 7.2, mats.upholsteryCream, -1.5, y2 + 0.9, 2.5));

  // ==========================================================================
  // 6. MAIN 4:12 SHED ROOF WITH 2'-0" T&G WOOD OVERHANGS & SKYLIGHT T
  // ==========================================================================
  roofGroup.add(createSlopedRoof({
    xMin: -12.6, xMax: 13.0, zMin: -49.0, zMax: 12.8,
    yAtXMin: yRoofAt(-12.6) + 0.4, yAtXMax: yRoofAt(13.0) + 0.4,
    thickness: 0.92, fasciaMat: mats.fascia, roofMat: mats.roofMetal, soffitMat: mats.soffitWood,
  }));

  // Skylight T centered directly above Primary Bath! (wx = -2.2, wz = -14.5)
  const skyFrame = box(5.9, 0.36, 2.2, mats.glassClear, -2.2, yRoofAt(-2.2) + 0.95, -14.5);
  skyFrame.rotation.z = Math.atan2(4, 12);
  roofGroup.add(skyFrame);

  // ==========================================================================
  // 7. OPTIONAL HERITAGE PECAN CANOPY (Toggleable)
  // ==========================================================================
  for (const [px, pz, ph] of [[-23.0, -9.4, 30], [-23.0, -17.3, 31], [-23.0, -56.7, 26], [-13.9, -58.7, 28]]) {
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
  foliageGroup.visible = false;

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
    upstairsBandMeshes,
    nightLights,
    mats,
  };
}
