/**
 * Estadio Santiago Bernabéu — Procedural Canvas Textures
 * - Regulation FIFA mowed-stripe emerald grass football pitch
 * - Dual LED ribbon marquee banners (Real Madrid El Clásico, seamless integer wrap)
 * - 360° suspended Halo LED scoreboard texture
 * - Pitch-side perimeter LED advertising board texture
 * - Nocturnal Madrid Paseo de la Castellana granite plaza & perimeter avenues
 * - Soft radial glow sprite for overhead floodlights
 */

import * as THREE from "three";

export function createFootballPitchTexture() {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Map bowl floor coordinates: X in [-33, +33] (66), Z in [-21, +21] (42)
  const floorHalfX = 33.0;
  const floorHalfZ = 21.0;
  const toX = (mx) => ((mx + floorHalfX) / (floorHalfX * 2)) * width;
  const toY = (mz) => ((mz + floorHalfZ) / (floorHalfZ * 2)) * height;
  const sx = (m) => (m / (floorHalfX * 2)) * width;
  const sy = (m) => (m / (floorHalfZ * 2)) * height;

  // Surrounding deep emerald technical apron / track border
  ctx.fillStyle = "#102e19";
  ctx.fillRect(0, 0, width, height);

  // Regulation grass pitch bounds (58 x 37)
  const fx = 29.0;
  const fz = 18.5;
  const px0 = toX(-fx);
  const px1 = toX(fx);
  const py0 = toY(-fz);
  const py1 = toY(fz);
  const pw = px1 - px0;
  const ph = py1 - py0;

  // Alternating mowed grass stripes (14 vertical bands across pitch length)
  const stripeCount = 14;
  const stripeW = pw / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#1b5e2a" : "#227234";
    ctx.fillRect(px0 + i * stripeW, py0, stripeW + 1, ph);
  }

  // Cross-mowed subtle sheen in middle bands for crisp stadium broadcast look
  const crossStripe = 8;
  const cH = ph / crossStripe;
  for (let j = 0; j < crossStripe; j++) {
    ctx.fillStyle = j % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.03)";
    ctx.fillRect(px0, py0 + j * cH, pw, cH);
  }

  // Subtle organic turf grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? "rgba(180,255,190,0.035)" : "rgba(0,18,6,0.055)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle stadium floodlight falloff toward outer apron corners
  const vignette = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.14, width * 0.5, height * 0.5, width * 0.56);
  vignette.addColorStop(0, "rgba(255, 255, 240, 0.08)");
  vignette.addColorStop(0.65, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 8, 4, 0.34)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Subtle dark track border strip between apron and seats
  ctx.strokeStyle = "#192638";
  ctx.lineWidth = 10;
  ctx.strokeRect(px0 - 24, py0 - 20, pw + 48, ph + 40);

  // Crisp white FIFA regulation lines
  const LINE = "#f2f7f3";
  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = 5;

  // Outer pitch boundary
  ctx.strokeRect(px0, py0, pw, ph);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(toX(0), py0);
  ctx.lineTo(toX(0), py1);
  ctx.stroke();

  // Center circle & center spot (keep true circle aspect using uniform meter scale)
  const drawEllipseCircle = (cxM, czM, rM, start = 0, end = Math.PI * 2) => {
    ctx.beginPath();
    ctx.ellipse(toX(cxM), toY(czM), sx(rM), sy(rM), 0, start, end);
    ctx.stroke();
  };

  drawEllipseCircle(0, 0, 5.1);
  ctx.beginPath();
  ctx.ellipse(toX(0), toY(0), sx(0.38), sy(0.38), 0, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (18-yard), 6-yard goal boxes, penalty spots, and D-arcs
  const penDepth = 8.9;
  const penHalfW = 10.6;
  const goalDepth = 3.1;
  const goalHalfW = 4.9;
  const penSpotDist = 6.2;

  for (const side of [-1, 1]) {
    const gx = side * fx;
    const xPenInner = gx - side * penDepth;
    const xGoalInner = gx - side * goalDepth;

    // 18-yard penalty area
    ctx.strokeRect(
      Math.min(toX(gx), toX(xPenInner)),
      toY(-penHalfW),
      Math.abs(toX(gx) - toX(xPenInner)),
      toY(penHalfW) - toY(-penHalfW)
    );

    // 6-yard goal area
    ctx.strokeRect(
      Math.min(toX(gx), toX(xGoalInner)),
      toY(-goalHalfW),
      Math.abs(toX(gx) - toX(xGoalInner)),
      toY(goalHalfW) - toY(-goalHalfW)
    );

    // Penalty spot
    const spotX = gx - side * penSpotDist;
    ctx.beginPath();
    ctx.ellipse(toX(spotX), toY(0), sx(0.28), sy(0.28), 0, 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc (D-shape outside 18-yard box)
    const arcSpan = 0.62;
    if (side < 0) {
      drawEllipseCircle(spotX, 0, 4.9, -arcSpan, arcSpan);
    } else {
      drawEllipseCircle(spotX, 0, 4.9, Math.PI - arcSpan, Math.PI + arcSpan);
    }
  }

  // Four corner arcs
  const cR = 0.9;
  drawEllipseCircle(-fx, -fz, cR, 0, Math.PI * 0.5);
  drawEllipseCircle(fx, -fz, cR, Math.PI * 0.5, Math.PI);
  drawEllipseCircle(fx, fz, cR, Math.PI, Math.PI * 1.5);
  drawEllipseCircle(-fx, fz, cR, Math.PI * 1.5, Math.PI * 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createRibbonTexture({
  textColor = "#f7f9fc",
  glowColor = "rgba(180, 215, 255, 0.52)",
  accentStrip = "#d6e0f0",
  bgColor = "#081226",
  phrase = "REAL MADRID CF     •     ESTADIO SANTIAGO BERNABÉU     •     EL CLÁSICO     •     SUNDAY 21:00     •     HALA MADRID     •     ",
  repeat = 3,
} = {}) {
  const width = 2048;
  const height = 128;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal LED scanline texture
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < height; y += 6) {
    ctx.fillRect(0, y, width, 1);
  }

  // Top & bottom architectural trim strips
  ctx.fillStyle = accentStrip;
  ctx.fillRect(0, 0, width, 5);
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(0, height - 3, width, 3);

  ctx.font = "700 54px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = textColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;

  const measured = ctx.measureText(phrase).width;
  const scaleX = width / measured;

  ctx.save();
  ctx.scale(scaleX, 1);
  ctx.fillText(phrase, 0, height * 0.54);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  // Exact integer repeat ensures zero wrap-seam overlap where perimeter u=1 meets u=0
  texture.repeat.set(repeat, 1);
  texture.anisotropy = 8;
  return texture;
}

export function createHaloScoreboardTexture() {
  const width = 2048;
  const height = 192;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Royal midnight blue halo backdrop with subtle gradient band
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#0b1a3d");
  bg.addColorStop(0.5, "#071128");
  bg.addColorStop(1, "#0b1a3d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Gold championship edge bars
  ctx.fillStyle = "#e6c56e";
  ctx.fillRect(0, 0, width, 8);
  ctx.fillRect(0, height - 8, width, 8);

  const phrase = "REAL MADRID   2  -  0   FC BARCELONA     •     ESTADIO SANTIAGO BERNABÉU     •     EL CLÁSICO     •     HALA MADRID     •     ";
  ctx.font = "800 76px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(230, 197, 110, 0.55)";
  ctx.shadowBlur = 14;

  const measured = ctx.measureText(phrase).width;
  const scaleX = width / measured;
  ctx.save();
  ctx.scale(scaleX, 1);
  ctx.fillText(phrase, 0, height * 0.53);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(4, 1);
  texture.anisotropy = 8;
  return texture;
}

export function createPlazaTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Midnight Madrid obsidian backdrop
  ctx.fillStyle = "#060911";
  ctx.fillRect(0, 0, size, size);

  // Sleek dark slate-granite urban plaza surrounding the Bernabéu
  const plazaGrad = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.44);
  plazaGrad.addColorStop(0, "#3a4457");
  plazaGrad.addColorStop(0.55, "#283040");
  plazaGrad.addColorStop(0.84, "#161b26");
  plazaGrad.addColorStop(1, "rgba(6,9,17,0)");
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Subtle architectural stone paving radial rings
  ctx.strokeStyle = "rgba(190, 208, 232, 0.08)";
  ctx.lineWidth = 1.5;
  for (const rFrac of [0.24, 0.275, 0.305]) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Granite micro-texture speckle
  for (let i = 0; i < 4800; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = (0.16 + Math.random() * 0.26) * size;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? "rgba(210,225,250,0.04)" : "rgba(0,0,0,0.085)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Paseo de la Castellana perimeter ring avenue
  ctx.strokeStyle = "#10141d";
  ctx.lineWidth = 48;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.365, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp metallic avenue curbs
  ctx.strokeStyle = "rgba(220, 228, 240, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.341, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.389, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed lane divider
  ctx.save();
  ctx.strokeStyle = "rgba(230, 197, 110, 0.24)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 18]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.365, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Warm golden plaza lamppost light pools
  const lampCount = 28;
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2;
    const r = size * 0.295;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
    lg.addColorStop(0, "rgba(255, 226, 160, 0.52)");
    lg.addColorStop(0.45, "rgba(210, 195, 165, 0.14)");
    lg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer avenue streetlights
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    const r = size * 0.398;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
    lg.addColorStop(0, "rgba(255, 232, 180, 0.42)");
    lg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createGlowSpriteTexture(innerColor = "rgba(255, 252, 240, 1)", outerColor = "rgba(255, 225, 165, 0)") {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, "rgba(255, 244, 214, 0.55)");
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
