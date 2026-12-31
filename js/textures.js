/**
 * Norden Ice Hall — Procedural Canvas Textures
 * - Frosted ice hockey rink with crisp regulation markings
 * - Dual LED ribbon marquee banners (scrolling left-to-right)
 * - Nocturnal plum-taupe concrete plaza + ring road texture
 * - Soft radial glow sprite for overhead floodlights & plaza lamps
 */

import * as THREE from "three";

export function createIceRinkTexture() {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Map rink coordinates: total width 59 (-29.5..29.5), total depth 28 (-14..14)
  const toX = (mx) => ((mx + 29.5) / 59) * width;
  const toY = (mz) => ((mz + 14) / 28) * height;
  const toScale = (m) => (m / 59) * width;

  // Base frosted ice gradient
  const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 80, width * 0.5, height * 0.5, width * 0.62);
  grad.addColorStop(0, "#f2f6fb");
  grad.addColorStop(0.55, "#e6ecf4");
  grad.addColorStop(1, "#d9e1ec");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle skate-scuff streaks for realistic frosted ice feel
  ctx.save();
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const len = 18 + Math.random() * 90;
    const ang = (Math.random() - 0.5) * 0.6;
    ctx.strokeStyle = `rgba(255,255,255,${0.14 + Math.random() * 0.22})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle floodlight pools on ice surface
  const pool = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, height * 0.55);
  pool.addColorStop(0, "rgba(255, 255, 255, 0.25)");
  pool.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, width, height);

  const RED = "#c93338";
  const BLUE = "#2e5ca8";
  const CREASE = "#8cc3df";

  // Goal creases (cyan D-shape)
  const drawCrease = (gx, dir) => {
    const cx = toX(gx);
    const cy = toY(0);
    const r = toScale(1.85);
    ctx.fillStyle = "rgba(140, 195, 223, 0.68)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, dir > 0 ? Math.PI * 0.5 : Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 4;
    ctx.stroke();
  };

  drawCrease(-25.5, 1);
  drawCrease(25.5, -1);

  // Red goal lines
  ctx.strokeStyle = RED;
  ctx.lineWidth = 5;
  for (const gx of [-25.5, 25.5]) {
    ctx.beginPath();
    ctx.moveTo(toX(gx), toY(-13.8));
    ctx.lineTo(toX(gx), toY(13.8));
    ctx.stroke();
  }

  // Blue lines
  ctx.fillStyle = BLUE;
  const blueW = toScale(0.38);
  for (const bx of [-8.8, 8.8]) {
    ctx.fillRect(toX(bx) - blueW * 0.5, 0, blueW, height);
  }

  // Red center line (dashed hockey style)
  ctx.fillStyle = RED;
  const redW = toScale(0.38);
  ctx.fillRect(toX(0) - redW * 0.5, 0, redW, height);
  ctx.fillStyle = "#f2f6fb";
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(toX(0) - redW * 0.16, (i + 0.25) * (height / 16), redW * 0.32, height / 34);
  }

  // Center faceoff circle + dot
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), toScale(4.5), 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), toScale(0.45), 0, Math.PI * 2);
  ctx.fill();

  // Four end-zone red faceoff circles with hash marks and L-markings
  const drawFaceoffCircle = (cxM, czM) => {
    const cx = toX(cxM);
    const cy = toY(czM);
    const r = toScale(4.5);

    ctx.strokeStyle = RED;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dot
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(cx, cy, toScale(0.38), 0, Math.PI * 2);
    ctx.fill();

    // Exterior hash marks
    const hashLen = toScale(0.65);
    const hashOff = toScale(0.9);
    ctx.lineWidth = 4;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * hashOff, cy + sy * r);
        ctx.lineTo(cx + sx * hashOff, cy + sy * (r + hashLen));
        ctx.stroke();
      }
    }

    // Interior L-markings
    const lx = toScale(0.65);
    const ly = toScale(0.45);
    const lSpan = toScale(1.1);
    const lTall = toScale(0.75);
    ctx.lineWidth = 4;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * (lx + lSpan), cy + sy * ly);
        ctx.lineTo(cx + sx * lx, cy + sy * ly);
        ctx.lineTo(cx + sx * lx, cy + sy * (ly + lTall));
        ctx.stroke();
      }
    }
  };

  for (const fx of [-19.5, 19.5]) {
    for (const fz of [-7.0, 7.0]) {
      drawFaceoffCircle(fx, fz);
    }
  }

  // Neutral zone faceoff dots
  ctx.fillStyle = RED;
  for (const nx of [-7.0, 7.0]) {
    for (const nz of [-7.0, 7.0]) {
      ctx.beginPath();
      ctx.arc(toX(nx), toY(nz), toScale(0.34), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle referee crease arc at bottom edge (South side)
  ctx.strokeStyle = RED;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(toX(0), toY(14), toScale(2.8), Math.PI, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createRibbonTexture({
  textColor = "#fff6de",
  glowColor = "rgba(255, 224, 150, 0.5)",
  accentStrip = "#e0c892",
  bgColor = "#0a0809",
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
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < height; y += 6) {
    ctx.fillRect(0, y, width, 1);
  }

  // Top & bottom architectural trim strips
  ctx.fillStyle = accentStrip;
  ctx.fillRect(0, 0, width, 5);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, height - 3, width, 3);

  const phrase = "NORDEN WOLVES     •     LEAGUE NIGHT     •     TONIGHT 19:45     •     WELCOME CALDER BAY     •     GAME DAY 27     •     ";

  ctx.font = "700 58px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = textColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;

  // Measure carefully and add trailing gap so wrapping from UV 1 -> 0 is 100% seamless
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
  // Exact integer repeat ensures zero seam overlap where perimeter u=1 meets u=0
  texture.repeat.set(3, 1);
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

  // Deep obsidian void beyond perimeter
  ctx.fillStyle = "#0a0608";
  ctx.fillRect(0, 0, size, size);

  // Illuminated plum-taupe concrete plaza apron
  const plazaGrad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.41);
  plazaGrad.addColorStop(0, "#68444f");
  plazaGrad.addColorStop(0.54, "#51353e");
  plazaGrad.addColorStop(0.84, "#301f26");
  plazaGrad.addColorStop(1, "rgba(10,6,8,0)");
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Concrete aggregate speckle
  for (let i = 0; i < 4800; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = (0.14 + Math.random() * 0.25) * size;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? "rgba(255,220,230,0.05)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle concentric dark ring road
  ctx.strokeStyle = "#171114";
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.355, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle edge curbs of ring road
  ctx.strokeStyle = "rgba(235, 200, 175, 0.28)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.332, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.378, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed lane divider
  ctx.save();
  ctx.strokeStyle = "rgba(255, 232, 200, 0.22)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 18]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.355, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Soft radial light pools from plaza lampposts
  const lampCount = 26;
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2;
    const r = size * 0.285;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 28);
    lg.addColorStop(0, "rgba(255, 234, 200, 0.58)");
    lg.addColorStop(0.45, "rgba(224, 168, 172, 0.18)");
    lg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer ambient road lamps
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    const r = size * 0.382;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
    lg.addColorStop(0, "rgba(255, 224, 178, 0.42)");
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

export function createGlowSpriteTexture(innerColor = "rgba(255, 252, 240, 1)", outerColor = "rgba(255, 220, 175, 0)") {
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
