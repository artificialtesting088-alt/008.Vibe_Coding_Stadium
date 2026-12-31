/**
 * Estadio Santiago Bernabéu — Renovated 3D Stadium, Madrid Urban Context & Instanced Seating
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  FIELD_HALF_X,
  FIELD_HALF_Z,
  PITCH_HALF_X,
  PITCH_HALF_Z,
  PITCH_RADIUS,
  sampleRoundedRect,
} from "./arenaData.js";
import {
  createFootballPitchTexture,
  createGlowSpriteTexture,
  createHaloScoreboardTexture,
  createPlazaTexture,
  createRibbonTexture,
} from "./textures.js";

// Real Madrid nocturnal palette
const COLOR_ROYAL_BLUE = new THREE.Color(0x163980);
const COLOR_VIP_BASE = new THREE.Color(0x181f30);
const COLOR_OCCUPIED_ACTIVE = new THREE.Color(0x1c2438);
const COLOR_GOLD_HIGHLIGHT = new THREE.Color(0xe6c56e);
const COLOR_WHITE = new THREE.Color(0xffffff);
const COLOR_MOSAIC_WHITE = new THREE.Color(0xf4f7fb);
const COLOR_HELD_SEAT = new THREE.Color(0xfff9e6);

function createRoundedRectShape(offset = 0) {
  const shape = new THREE.Shape();
  const r = PITCH_RADIUS + offset;
  const hx = PITCH_HALF_X;
  const hz = PITCH_HALF_Z;

  shape.moveTo(-hx, hz + r);
  shape.lineTo(hx, hz + r);
  shape.absarc(hx, hz, r, Math.PI * 0.5, 0, true);
  shape.lineTo(hx + r, -hz);
  shape.absarc(hx, -hz, r, 0, -Math.PI * 0.5, true);
  shape.lineTo(-hx, -(hz + r));
  shape.absarc(-hx, -hz, r, -Math.PI * 0.5, -Math.PI, true);
  shape.lineTo(-(hx + r), hz);
  shape.absarc(-hx, hz, r, Math.PI, Math.PI * 0.5, true);
  return shape;
}

/**
 * Build a continuous closed vertical/sloped strip along the rounded-rectangle perimeter.
 * Winding is oriented INWARD (facing the pitch) when using CW sampleRoundedRect.
 */
function buildPerimeterStripGeometry({
  u0 = 0,
  u1 = 1,
  dBottom,
  dTop,
  yBottom,
  yTop,
  segments = 112,
  inward = true,
  uvRepeat = 1,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = u0 + (u1 - u0) * t;
    const pB = sampleRoundedRect(u, dBottom);
    const pT = sampleRoundedRect(u, dTop);

    positions.push(pB.x, yBottom, pB.z);
    positions.push(pT.x, yTop, pT.z);

    const uvU = t * uvRepeat;
    uvs.push(uvU, 0);
    uvs.push(uvU, 1);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    if (inward) {
      indices.push(a, b, c, c, b, d);
    } else {
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createContouredSeatGeometry() {
  const parts = [];

  const cushion = new THREE.BoxGeometry(0.45, 0.13, 0.42);
  cushion.translate(0, 0.36, -0.02);
  parts.push(cushion.toNonIndexed());

  const backrest = new THREE.BoxGeometry(0.45, 0.56, 0.1);
  backrest.rotateX(0.14);
  backrest.translate(0, 0.65, 0.21);
  parts.push(backrest.toNonIndexed());

  const base = new THREE.BoxGeometry(0.12, 0.3, 0.14);
  base.translate(0, 0.15, 0.02);
  parts.push(base.toNonIndexed());

  const armL = new THREE.BoxGeometry(0.055, 0.065, 0.34);
  armL.translate(-0.245, 0.5, 0.03);
  parts.push(armL.toNonIndexed());

  const armR = new THREE.BoxGeometry(0.055, 0.065, 0.34);
  armR.translate(0.245, 0.5, 0.03);
  parts.push(armR.toNonIndexed());

  for (const p of parts) {
    if (p.attributes.uv) p.deleteAttribute("uv");
  }

  const merged = mergeGeometries(parts, false);
  merged.computeVertexNormals();
  return merged;
}

function createFootballGoal(xPos, facingDir) {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.32,
    metalness: 0.35,
  });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xf0f4f8,
    transparent: true,
    opacity: 0.28,
    wireframe: true,
    side: THREE.DoubleSide,
  });

  const w = 6.4;
  const h = 2.3;
  const depth = 2.0;

  const postGeo = new THREE.CylinderGeometry(0.075, 0.075, h, 8);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(0, h * 0.5, -w * 0.5);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(0, h * 0.5, w * 0.5);

  const crossGeo = new THREE.CylinderGeometry(0.075, 0.075, w + 0.14, 8);
  crossGeo.rotateX(Math.PI * 0.5);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.position.set(0, h, 0);

  // Back support stanchions
  const backGeo = new THREE.CylinderGeometry(0.045, 0.045, h, 6);
  const backL = new THREE.Mesh(backGeo, postMat);
  backL.position.set(-facingDir * depth, h * 0.5, -w * 0.5);
  const backR = new THREE.Mesh(backGeo, postMat);
  backR.position.set(-facingDir * depth, h * 0.5, w * 0.5);

  const netGeo = new THREE.BoxGeometry(depth, h, w, 4, 4, 8);
  const net = new THREE.Mesh(netGeo, netMat);
  net.position.set(-facingDir * depth * 0.5, h * 0.5, 0);

  group.add(leftPost, rightPost, crossbar, backL, backR, net);
  group.position.set(xPos, 0.03, 0);
  return group;
}

function createCornerFlag(x, z) {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.4, 6),
    new THREE.MeshBasicMaterial({ color: 0xf4f7fb })
  );
  pole.position.y = 0.7;

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.36),
    new THREE.MeshBasicMaterial({ color: 0xe6c56e, side: THREE.DoubleSide })
  );
  flag.position.set(0.28, 1.22, 0);

  group.add(pole, flag);
  group.position.set(x, 0.03, z);
  return group;
}

function createTeamDugout(xPos, zPos) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.35, 1.25),
    new THREE.MeshStandardMaterial({
      color: 0x16243d,
      roughness: 0.4,
      metalness: 0.3,
      transparent: true,
      opacity: 0.78,
    })
  );
  shell.position.y = 0.68;

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(6.9, 0.12, 1.32),
    new THREE.MeshBasicMaterial({ color: 0xd8e0ec })
  );
  trim.position.y = 1.38;

  group.add(shell, trim);
  group.position.set(xPos, 0.03, zPos);
  return group;
}

export function buildArena(scene, arenaData) {
  const { sections, seats, tiers } = arenaData;
  const root = new THREE.Group();
  scene.add(root);

  // ---------- 1. Atmosphere & Nocturnal Madrid Lighting Rig ----------
  scene.background = new THREE.Color(0x060911);
  scene.fog = new THREE.FogExp2(0x060911, 0.0017);

  const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x141d30, 0.95);
  root.add(hemiLight);

  // Overhead floodlight bounce lights over the emerald pitch
  const pitchLightCenter = new THREE.PointLight(0xfffcf2, 68, 150, 1.45);
  pitchLightCenter.position.set(0, 34, 0);
  root.add(pitchLightCenter);

  const pitchLightW = new THREE.PointLight(0xf8f4e8, 46, 105, 1.45);
  pitchLightW.position.set(-22, 28, 0);
  root.add(pitchLightW);

  const pitchLightE = new THREE.PointLight(0xf8f4e8, 46, 105, 1.45);
  pitchLightE.position.set(22, 28, 0);
  root.add(pitchLightE);

  // Cool silver key light to catch the brushed titanium Bernabéu exterior louvers
  const keyDir = new THREE.DirectionalLight(0xeef4ff, 1.45);
  keyDir.position.set(58, 86, 68);
  root.add(keyDir);

  // Subtle warm gold-white rim fill from Paseo de la Castellana side
  const rimDir = new THREE.DirectionalLight(0xf0d8a8, 0.72);
  rimDir.position.set(-64, 42, -52);
  root.add(rimDir);

  // ---------- 2. Football Pitch & Pitchside Details ----------
  const floorShape = createRoundedRectShape(0);
  const floorGeo = new THREE.ShapeGeometry(floorShape, 40);
  floorGeo.rotateX(-Math.PI * 0.5);

  // Normalize UVs across (-33..33, -21..21) so FIFA pitch markings map cleanly
  const posAttr = floorGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    uvArr[i * 2] = (x + 33.0) / 66.0;
    uvArr[i * 2 + 1] = 1 - (z + 21.0) / 42.0;
  }
  floorGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));

  const pitchTexture = createFootballPitchTexture();
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTexture,
    roughness: 0.78,
    metalness: 0.02,
    emissive: new THREE.Color(0x1e3824),
    emissiveMap: pitchTexture,
    emissiveIntensity: 0.42,
  });
  const pitchMesh = new THREE.Mesh(floorGeo, pitchMat);
  pitchMesh.position.y = 0.02;
  root.add(pitchMesh);

  // Pitch-side perimeter LED advertising board wrapping the lower bowl apron
  // Inward-facing FrontSide only so elevated corner POV never sees reversed backface text
  const perimeterLedTex = createRibbonTexture({
    textColor: "#ffffff",
    glowColor: "rgba(130, 175, 255, 0.5)",
    accentStrip: "#e6c56e",
    bgColor: "#0a1f4d",
    phrase: "REAL MADRID CF     •     EL CLÁSICO     •     HALA MADRID     •     SANTIAGO BERNABÉU     •     ",
    repeat: 4,
  });
  const perimeterLedMesh = new THREE.Mesh(
    buildPerimeterStripGeometry({
      dBottom: 0.0,
      dTop: 0.0,
      yBottom: 0.0,
      yTop: 1.05,
      segments: 128,
      inward: true,
    }),
    new THREE.MeshBasicMaterial({ map: perimeterLedTex, side: THREE.BackSide })
  );
  root.add(perimeterLedMesh);

  // Solid dark navy backing strip behind the perimeter LED board (outward face only)
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 0.05,
        dTop: 0.05,
        yBottom: 0.0,
        yTop: 1.05,
        segments: 128,
        inward: false,
      }),
      new THREE.MeshStandardMaterial({ color: 0x0b152a, roughness: 0.85, side: THREE.BackSide })
    )
  );

  // White FIFA goal frames & nets on both goal lines
  root.add(createFootballGoal(-FIELD_HALF_X, 1));
  root.add(createFootballGoal(FIELD_HALF_X, -1));

  // Corner flags
  root.add(createCornerFlag(-FIELD_HALF_X, -FIELD_HALF_Z));
  root.add(createCornerFlag(FIELD_HALF_X, -FIELD_HALF_Z));
  root.add(createCornerFlag(FIELD_HALF_X, FIELD_HALF_Z));
  root.add(createCornerFlag(-FIELD_HALF_X, FIELD_HALF_Z));

  // Team dugouts along the Lateral Oeste touchline
  root.add(createTeamDugout(-8.2, FIELD_HALF_Z + 1.35));
  root.add(createTeamDugout(8.2, FIELD_HALF_Z + 1.35));

  // ---------- 3. Monumental Bernabéu Seating Bowl ----------
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x111726,
    roughness: 0.88,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Lower apron wall from perimeter LED board to first row
  const apronGeo = buildPerimeterStripGeometry({
    dBottom: 0.05,
    dTop: tiers[0].dStart - 0.15,
    yBottom: 0.0,
    yTop: tiers[0].yStart - 0.1,
    segments: 128,
    inward: false,
  });
  root.add(new THREE.Mesh(apronGeo, concreteMat));

  // Continuous sloped concrete bowl slabs behind each tier
  for (const tier of tiers) {
    const slabGeo = buildPerimeterStripGeometry({
      dBottom: tier.dStart - 0.35,
      dTop: tier.dEnd + 0.7,
      yBottom: tier.yStart - 0.35,
      yTop: tier.yEnd + 0.25,
      segments: 128,
      inward: false,
    });
    root.add(new THREE.Mesh(slabGeo, concreteMat));
  }

  // Crisp light-gray radial stairway aisles between every block across all 3 tiers
  const aisleMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    roughness: 0.82,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const aisleParts = [];
  for (const sec of sections) {
    const uEdge = sec.u0 - 0.0042;
    const g = buildPerimeterStripGeometry({
      u0: uEdge - 0.0028,
      u1: uEdge + 0.0028,
      dBottom: sec.dStart - 0.15,
      dTop: sec.dEnd + 0.25,
      yBottom: sec.yStart - 0.02,
      yTop: sec.yEnd + 0.12,
      segments: 1,
      inward: false,
    });
    aisleParts.push(g.toNonIndexed());
  }
  for (const p of aisleParts) {
    if (p.attributes.uv) p.deleteAttribute("uv");
  }
  const mergedAisles = mergeGeometries(aisleParts, false);
  mergedAisles.computeVertexNormals();
  root.add(new THREE.Mesh(mergedAisles, aisleMat));

  // Fascia walls behind Ribbon 1 & Ribbon 2
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: 0x090f1d,
    roughness: 0.7,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 11.2, dTop: 12.2, yBottom: 7.4, yTop: 9.4, segments: 128, inward: true }),
      fasciaMat
    )
  );
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 18.4, dTop: 19.6, yBottom: 13.4, yTop: 15.6, segments: 128, inward: true }),
      fasciaMat
    )
  );

  // Dark upper inner back wall behind Upper Tier
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 30.8, dTop: 31.1, yBottom: 23.8, yTop: 27.6, segments: 128, inward: true }),
      new THREE.MeshStandardMaterial({ color: 0x0e1524, roughness: 0.85, side: THREE.DoubleSide })
    )
  );

  // Recessed upper-deck vomitory portals
  const dummy = new THREE.Object3D();
  const vomMat = new THREE.MeshBasicMaterial({ color: 0x04070e });
  const vomGeo = new THREE.BoxGeometry(2.2, 1.6, 0.55);
  const voms = new THREE.InstancedMesh(vomGeo, vomMat, 16);
  for (let i = 0; i < 16; i++) {
    const sec = sections[i + 32];
    const pt = sampleRoundedRect(sec.uMid, 30.7);
    dummy.position.set(pt.x, 24.9, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    voms.setMatrixAt(i, dummy.matrix);
  }
  voms.instanceMatrix.needsUpdate = true;
  root.add(voms);

  // ---------- 4. Iconic Renovated Metallic Silver Bernabéu Louvered Exterior ----------
  const outerShellMat = new THREE.MeshStandardMaterial({
    color: 0x76859b,
    metalness: 0.68,
    roughness: 0.34,
    emissive: new THREE.Color(0x101828),
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
  });
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 31.0,
        dTop: 32.8,
        yBottom: -0.35,
        yTop: 27.5,
        segments: 140,
        inward: false,
      }),
      outerShellMat
    )
  );

  // 7 gleaming horizontal metallic louvers / glowing concourse bands wrapping the facade
  const louverCoolMat = new THREE.MeshBasicMaterial({ color: 0xd8e4f5, side: THREE.DoubleSide });
  const louverGoldMat = new THREE.MeshBasicMaterial({ color: 0xedd28a, side: THREE.DoubleSide });
  const louverHeights = [3.2, 6.8, 10.4, 14.0, 17.6, 21.2, 24.8];
  louverHeights.forEach((ly, idx) => {
    const frac = (ly + 0.35) / 27.85;
    const dOff = 31.18 + frac * 1.82;
    const isGoldAccent = idx === 3;
    const bandGeo = buildPerimeterStripGeometry({
      dBottom: dOff,
      dTop: dOff + 0.08,
      yBottom: ly,
      yTop: ly + (isGoldAccent ? 0.46 : 0.34),
      segments: 140,
      inward: false,
    });
    root.add(new THREE.Mesh(bandGeo, isGoldAccent ? louverGoldMat : louverCoolMat));
  });

  // 72 sculpted vertical metallic silver louver fins
  const finCount = 72;
  const finGeo = new THREE.BoxGeometry(0.28, 28.0, 1.4);
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    metalness: 0.72,
    roughness: 0.28,
  });
  const fins = new THREE.InstancedMesh(finGeo, finMat, finCount);
  for (let i = 0; i < finCount; i++) {
    const pt = sampleRoundedRect(i / finCount, 32.3);
    dummy.position.set(pt.x, 13.6, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  root.add(fins);

  // Sleek cantilevered brushed metallic silver roof rim (open center for aerial clarity)
  const roofRimMat = new THREE.MeshStandardMaterial({
    color: 0x96a6bc,
    metalness: 0.72,
    roughness: 0.3,
    emissive: new THREE.Color(0x162030),
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 29.0,
        dTop: 33.4,
        yBottom: 27.4,
        yTop: 28.05,
        segments: 140,
        inward: false,
      }),
      roofRimMat
    )
  );
  // Crisp illuminated roof outer lip
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 33.35,
        dTop: 33.48,
        yBottom: 27.3,
        yTop: 28.05,
        segments: 140,
        inward: false,
      }),
      new THREE.MeshBasicMaterial({ color: 0xe6edf8, side: THREE.DoubleSide })
    )
  );

  // ---------- 5. Dual Continuous Scrolling LED Ribbon Boards ----------
  const lowerRibbonTex = createRibbonTexture({
    textColor: "#f7f9fc",
    glowColor: "rgba(180, 215, 255, 0.55)",
    accentStrip: "#d8e4f5",
    bgColor: "#081226",
    repeat: 3,
  });
  const upperRibbonTex = createRibbonTexture({
    textColor: "#ffe59e",
    glowColor: "rgba(230, 197, 110, 0.58)",
    accentStrip: "#e6c56e",
    bgColor: "#0b0e18",
    repeat: 3,
  });

  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 11.65,
        dTop: 11.65,
        yBottom: 7.72,
        yTop: 9.15,
        segments: 148,
        inward: true,
        uvRepeat: 1,
      }),
      new THREE.MeshBasicMaterial({ map: lowerRibbonTex, side: THREE.BackSide })
    )
  );

  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 18.85,
        dTop: 18.85,
        yBottom: 13.75,
        yTop: 15.2,
        segments: 148,
        inward: true,
        uvRepeat: 1,
      }),
      new THREE.MeshBasicMaterial({ map: upperRibbonTex, side: THREE.BackSide })
    )
  );

  // ---------- 6. Suspended 360° Halo Scoreboard & Roof Floodlights (POV/Section only) ----------
  const roofInteriorGroup = new THREE.Group();
  root.add(roofInteriorGroup);

  const haloTex = createHaloScoreboardTexture();
  roofInteriorGroup.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 24.4,
        dTop: 24.4,
        yBottom: 26.2,
        yTop: 28.5,
        segments: 140,
        inward: true,
        uvRepeat: 1,
      }),
      new THREE.MeshBasicMaterial({ map: haloTex, side: THREE.BackSide })
    )
  );

  // Dark housing rim directly behind the halo scoreboard
  roofInteriorGroup.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({
        dBottom: 24.6,
        dTop: 29.0,
        yBottom: 28.5,
        yTop: 28.9,
        segments: 140,
        inward: false,
      }),
      new THREE.MeshBasicMaterial({ color: 0x101726, side: THREE.DoubleSide })
    )
  );

  // Continuous oval ring of warm-white stadium LED floodlights beneath inner roof overhang
  const glowTex = createGlowSpriteTexture();
  const floodCount = 48;
  const bulbGeo = new THREE.BoxGeometry(1.15, 0.32, 0.45);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfffdf5 });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, floodCount);
  for (let i = 0; i < floodCount; i++) {
    const pt = sampleRoundedRect(i / floodCount, 26.8);
    dummy.position.set(pt.x, 29.35, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);

    if (i % 3 === 0) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfff8e6,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sprite.position.set(pt.x, 29.2, pt.z);
      sprite.scale.set(9.5, 9.5, 1);
      roofInteriorGroup.add(sprite);
    }
  }
  bulbs.instanceMatrix.needsUpdate = true;
  roofInteriorGroup.add(bulbs);

  // ---------- 7. Nocturnal Madrid Urban Context (Castellana Plaza, Traffic & Skyline) ----------
  const plazaSize = 340;
  const plazaTex = createPlazaTexture();
  const plazaGeo = new THREE.PlaneGeometry(plazaSize, plazaSize);
  plazaGeo.rotateX(-Math.PI * 0.5);
  const plazaMesh = new THREE.Mesh(plazaGeo, new THREE.MeshBasicMaterial({ map: plazaTex }));
  plazaMesh.position.y = -0.4;
  root.add(plazaMesh);

  // Warm golden streetlamp globes around the granite plaza and avenues
  const lampPts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    lampPts.push([Math.cos(a) * (plazaSize * 0.295), 0.4, Math.sin(a) * (plazaSize * 0.295)]);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    lampPts.push([Math.cos(a) * (plazaSize * 0.398), 0.4, Math.sin(a) * (plazaSize * 0.398)]);
  }
  const lampGeo = new THREE.SphereGeometry(0.72, 6, 6);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
  const lampsMesh = new THREE.InstancedMesh(lampGeo, lampMat, lampPts.length);
  for (let i = 0; i < lampPts.length; i++) {
    dummy.position.set(lampPts[i][0], lampPts[i][1], lampPts[i][2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampsMesh.setMatrixAt(i, dummy.matrix);
  }
  lampsMesh.instanceMatrix.needsUpdate = true;
  root.add(lampsMesh);

  // Animated Madrid traffic circling the Castellana ring avenue
  const carCount = 14;
  const cars = [];
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff5dc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xe84855 });
  const carBodyMat = new THREE.MeshBasicMaterial({ color: 0x101520 });
  const carBodyGeo = new THREE.BoxGeometry(2.2, 0.74, 4.4);
  const lightDotGeo = new THREE.SphereGeometry(0.38, 6, 6);

  for (let i = 0; i < carCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const radius = dir > 0 ? plazaSize * 0.354 : plazaSize * 0.376;
    const angle = (i / carCount) * Math.PI * 2 + (i % 3) * 0.22;
    const speed = (0.042 + (i % 4) * 0.011) * dir;

    const carGroup = new THREE.Group();
    const body = new THREE.Mesh(carBodyGeo, carBodyMat);
    body.position.y = 0.2;
    carGroup.add(body);

    for (const sx of [-0.72, 0.72]) {
      const h = new THREE.Mesh(lightDotGeo, headMat);
      h.position.set(sx, 0.28, 2.25);
      carGroup.add(h);

      const t = new THREE.Mesh(lightDotGeo, tailMat);
      t.position.set(sx, 0.28, -2.25);
      carGroup.add(t);
    }

    root.add(carGroup);
    cars.push({ group: carGroup, radius, angle, speed, dir });
  }

  // Stylized nocturnal Madrid urban city blocks & Castellana towers surrounding the avenue
  let seed = 1902;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const bldgCount = 74;
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  bldgGeo.translate(0, 0.5, 0);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: 0x151d2e,
    roughness: 0.78,
    metalness: 0.25,
  });
  const bldgs = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);

  const winStripGeo = new THREE.BoxGeometry(1.02, 0.06, 1.02);
  const winStripMat = new THREE.MeshBasicMaterial({
    color: 0xf4dca0,
    transparent: true,
    opacity: 0.34,
  });
  const winStrips = new THREE.InstancedMesh(winStripGeo, winStripMat, bldgCount);

  for (let i = 0; i < bldgCount; i++) {
    const a = (i / bldgCount) * Math.PI * 2 + (nextRand() - 0.5) * 0.06;
    const r = plazaSize * 0.43 + nextRand() * 48;
    const w = 8 + nextRand() * 14;
    const d = 8 + nextRand() * 14;
    const h = i % 9 === 0 ? 28 + nextRand() * 24 : 9 + nextRand() * 17;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const rotY = -a + Math.PI * 0.5;

    dummy.position.set(bx, -0.4, bz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    bldgs.setMatrixAt(i, dummy.matrix);

    // Subtle warm lit penthouse/office band
    dummy.position.set(bx, h * (0.58 + nextRand() * 0.28) - 0.4, bz);
    dummy.scale.set(w, 1.0, d);
    dummy.updateMatrix();
    winStrips.setMatrixAt(i, dummy.matrix);
  }
  bldgs.instanceMatrix.needsUpdate = true;
  winStrips.instanceMatrix.needsUpdate = true;
  root.add(bldgs);
  root.add(winStrips);

  // Neat boulevard trees framing the outer granite plaza sidewalk
  const treeCount = 48;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.32, 2.2, 5);
  trunkGeo.translate(0, 1.1, 0);
  const crownGeo = new THREE.DodecahedronGeometry(2.1, 0);
  crownGeo.translate(0, 3.6, 0);
  const treeGeo = mergeGeometries([trunkGeo.toNonIndexed(), crownGeo.toNonIndexed()], false);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x16241d, roughness: 0.94, metalness: 0.0 });
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const r = plazaSize * 0.312 + (i % 2) * 2.5;
    const s = 0.78 + nextRand() * 0.35;
    dummy.position.set(Math.cos(a) * r, -0.4, Math.sin(a) * r);
    dummy.rotation.set(0, nextRand() * Math.PI * 2, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trees.setMatrixAt(i, dummy.matrix);
  }
  trees.instanceMatrix.needsUpdate = true;
  root.add(trees);

  // ---------- 8. Instanced 3D Contoured Seats ----------
  const seatGeo = createContouredSeatGeometry();
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.54,
    metalness: 0.14,
  });
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, seats.length);
  seatMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

  for (let i = 0; i < seats.length; i++) {
    const st = seats[i];
    dummy.position.set(st.x, st.y, st.z);
    dummy.rotation.set(0, Math.atan2(st.nx, st.nz), 0);
    const scaleX = st.tierKey === "club" ? 0.94 : 0.96;
    const scaleZ = st.tierKey === "club" ? 1.02 : 0.98;
    dummy.scale.set(scaleX, 1.0, scaleZ);
    dummy.updateMatrix();
    seatMesh.setMatrixAt(i, dummy.matrix);
  }
  seatMesh.instanceMatrix.needsUpdate = true;
  root.add(seatMesh);

  // ---------- 9. Invisible Per-Section Hit Targets (Aerial Mode) ----------
  const sectionHitGroup = new THREE.Group();
  const hitMat = new THREE.MeshBasicMaterial({
    visible: false,
    side: THREE.DoubleSide,
  });
  for (const sec of sections) {
    const hitGeo = buildPerimeterStripGeometry({
      u0: sec.u0,
      u1: sec.u1,
      dBottom: sec.dStart - 0.1,
      dTop: sec.dEnd + 0.1,
      yBottom: sec.yStart,
      yTop: sec.yEnd + 0.9,
      segments: 8,
      inward: false,
    });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.sectionId = sec.id;
    sectionHitGroup.add(hitMesh);
  }
  root.add(sectionHitGroup);

  // ---------- 10. Dynamic Seat Color Updater ----------
  function getArchitecturalColor(seat) {
    if (seat.isMosaicWhite) return COLOR_MOSAIC_WHITE;
    if (seat.tierKey === "club") return COLOR_VIP_BASE;
    return COLOR_ROYAL_BLUE;
  }

  function updateSeatColors({
    stage = "aerial",
    hoveredSectionId = null,
    activeSectionId = null,
    hoveredSeatIndex = null,
    heldSeatIndex = null,
  } = {}) {
    for (let i = 0; i < seats.length; i++) {
      const seat = seats[i];
      let c = getArchitecturalColor(seat);

      if (stage === "aerial") {
        if (hoveredSectionId !== null && seat.sectionId === hoveredSectionId) {
          c = COLOR_GOLD_HIGHLIGHT;
        }
      } else if (stage === "section") {
        if (seat.sectionId === activeSectionId) {
          if (i === heldSeatIndex) {
            c = COLOR_HELD_SEAT;
          } else if (i === hoveredSeatIndex && seat.available) {
            c = COLOR_WHITE;
          } else if (seat.available) {
            c = COLOR_GOLD_HIGHLIGHT;
          } else {
            c = COLOR_OCCUPIED_ACTIVE;
          }
        }
      } else {
        if (i === heldSeatIndex) {
          c = COLOR_HELD_SEAT;
        }
      }

      seatMesh.setColorAt(i, c);
    }
    if (seatMesh.instanceColor) {
      seatMesh.instanceColor.needsUpdate = true;
    }
    // Keep 360° halo scoreboard & floodlights visible inside the bowl, hidden in high aerial overview
    roofInteriorGroup.visible = stage !== "aerial";
  }

  updateSeatColors({ stage: "aerial" });

  // ---------- 11. Frame Update (LED Ribbons, Halo Scoreboard, Perimeter Ads & Traffic) ----------
  function update(dt) {
    lowerRibbonTex.offset.x += dt * 0.038;
    upperRibbonTex.offset.x += dt * 0.032;
    haloTex.offset.x += dt * 0.025;
    perimeterLedTex.offset.x += dt * 0.055;

    for (const car of cars) {
      car.angle += car.speed * dt;
      const cx = Math.cos(car.angle) * car.radius;
      const cz = Math.sin(car.angle) * car.radius;
      car.group.position.set(cx, 0, cz);
      const tx = -Math.sin(car.angle) * car.dir;
      const tz = Math.cos(car.angle) * car.dir;
      car.group.rotation.y = Math.atan2(tx, tz);
    }
  }

  return {
    root,
    seatMesh,
    sectionHitMeshes: sectionHitGroup.children,
    updateSeatColors,
    update,
  };
}
