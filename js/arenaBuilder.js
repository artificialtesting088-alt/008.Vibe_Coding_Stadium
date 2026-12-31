/**
 * Norden Ice Hall — Complete 3D Stadium, Environment & Instanced Seating Builder
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ICE_HALF_X, ICE_HALF_Z, ICE_RADIUS, sampleRoundedRect } from "./arenaData.js";
import {
  createGlowSpriteTexture,
  createIceRinkTexture,
  createPlazaTexture,
  createRibbonTexture,
} from "./textures.js";

const COLOR_CRIMSON = new THREE.Color(0x781321);
const COLOR_CLUB_BASE = new THREE.Color(0x282022);
const COLOR_OCCUPIED_ACTIVE = new THREE.Color(0x2b2224);
const COLOR_PINK_HIGHLIGHT = new THREE.Color(0xdf9eb3);
const COLOR_WHITE = new THREE.Color(0xffffff);
const COLOR_MOSAIC_WHITE = new THREE.Color(0xf2eff0);
const COLOR_HELD_SEAT = new THREE.Color(0xfff5f8);

function createRoundedRectShape(offset = 0) {
  const shape = new THREE.Shape();
  const r = ICE_RADIUS + offset;
  const hx = ICE_HALF_X;
  const hz = ICE_HALF_Z;

  // Shape sits in XY plane, rotated -PI/2 around X so (x, y) -> (x, 0, -y)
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
 * Build a continuous closed vertical strip along the rounded-rectangle perimeter.
 * Winding is oriented INWARD (facing the ice) when using CW sampleRoundedRect.
 */
function buildPerimeterStripGeometry({
  u0 = 0,
  u1 = 1,
  dBottom,
  dTop,
  yBottom,
  yTop,
  segments = 96,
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
      // Faces inward (-normal)
      indices.push(a, b, c, c, b, d);
    } else {
      // Faces outward (+normal) or upward on sloped risers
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

  const cushion = new THREE.BoxGeometry(0.44, 0.13, 0.4);
  cushion.translate(0, 0.36, -0.02);
  parts.push(cushion.toNonIndexed());

  const backrest = new THREE.BoxGeometry(0.44, 0.56, 0.1);
  backrest.rotateX(0.14);
  backrest.translate(0, 0.65, 0.21);
  parts.push(backrest.toNonIndexed());

  const base = new THREE.BoxGeometry(0.12, 0.3, 0.14);
  base.translate(0, 0.15, 0.02);
  parts.push(base.toNonIndexed());

  const armL = new THREE.BoxGeometry(0.055, 0.065, 0.34);
  armL.translate(-0.24, 0.5, 0.03);
  parts.push(armL.toNonIndexed());

  const armR = new THREE.BoxGeometry(0.055, 0.065, 0.34);
  armR.translate(0.24, 0.5, 0.03);
  parts.push(armR.toNonIndexed());

  for (const p of parts) {
    if (p.attributes.uv) p.deleteAttribute("uv");
  }

  const merged = mergeGeometries(parts, false);
  merged.computeVertexNormals();
  return merged;
}

function createGoalFrame(xPos, facingDir) {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xd02b32,
    roughness: 0.35,
    metalness: 0.45,
  });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xe6edf5,
    transparent: true,
    opacity: 0.24,
    wireframe: true,
    side: THREE.DoubleSide,
  });

  const w = 1.85;
  const h = 1.22;
  const depth = 1.1;

  // Posts & crossbar
  const postGeo = new THREE.CylinderGeometry(0.045, 0.045, h, 8);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(0, h * 0.5, -w * 0.5);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(0, h * 0.5, w * 0.5);

  const crossGeo = new THREE.CylinderGeometry(0.045, 0.045, w, 8);
  crossGeo.rotateX(Math.PI * 0.5);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.position.set(0, h, 0);

  // Back net shell
  const netGeo = new THREE.BoxGeometry(depth, h, w, 4, 4, 6);
  const net = new THREE.Mesh(netGeo, netMat);
  net.position.set(-facingDir * depth * 0.5, h * 0.5, 0);

  group.add(leftPost, rightPost, crossbar, net);
  group.position.set(xPos, 0.02, 0);
  return group;
}

export function buildArena(scene, arenaData) {
  const { sections, seats, tiers } = arenaData;
  const root = new THREE.Group();
  scene.add(root);

  // ---------- 1. Atmosphere & Lighting Rig ----------
  scene.background = new THREE.Color(0x0a0608);
  scene.fog = new THREE.FogExp2(0x0a0608, 0.0021);

  const hemiLight = new THREE.HemisphereLight(0xf6d8dc, 0x26171d, 0.9);
  root.add(hemiLight);

  // Main overhead rink floodlights (balanced to prevent hot glare spot on ice)
  const rinkLightCenter = new THREE.PointLight(0xfffaf0, 62, 130, 1.45);
  rinkLightCenter.position.set(0, 32, 0);
  root.add(rinkLightCenter);

  const rinkLightW = new THREE.PointLight(0xfef3e6, 44, 95, 1.45);
  rinkLightW.position.set(-20, 26, 0);
  root.add(rinkLightW);

  const rinkLightE = new THREE.PointLight(0xfef3e6, 44, 95, 1.45);
  rinkLightE.position.set(20, 26, 0);
  root.add(rinkLightE);

  // Directional key light for crisp seat contours & shadows
  const keyDir = new THREE.DirectionalLight(0xfff4ea, 1.35);
  keyDir.position.set(42, 68, 48);
  root.add(keyDir);

  // Warm rim fill from opposite side
  const rimDir = new THREE.DirectionalLight(0xe6b5a5, 0.65);
  rimDir.position.set(-48, 34, -40);
  root.add(rimDir);

  // ---------- 2. Ice Rink Surface ----------
  const iceShape = createRoundedRectShape(0);
  const iceGeo = new THREE.ShapeGeometry(iceShape, 36);
  iceGeo.rotateX(-Math.PI * 0.5);

  // Normalize UVs across (-29.5..29.5, -14..14) so rink markings align edge-to-edge
  const posAttr = iceGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    uvArr[i * 2] = (x + 29.5) / 59;
    uvArr[i * 2 + 1] = 1 - (z + 14) / 28;
  }
  iceGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));

  const iceTexture = createIceRinkTexture();
  const iceMat = new THREE.MeshStandardMaterial({
    map: iceTexture,
    roughness: 0.28,
    metalness: 0.04,
    emissive: new THREE.Color(0x283240),
    emissiveMap: iceTexture,
    emissiveIntensity: 0.34,
  });
  const iceMesh = new THREE.Mesh(iceGeo, iceMat);
  iceMesh.position.y = 0.02;
  root.add(iceMesh);

  // Dasher boards (white body, yellow kickplate, red cap rail, translucent glass)
  const boardWhiteGeo = buildPerimeterStripGeometry({
    dBottom: 0.0,
    dTop: 0.0,
    yBottom: 0.18,
    yTop: 1.15,
    segments: 120,
    inward: true,
  });
  const boardWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xeaeef3,
    roughness: 0.42,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  root.add(new THREE.Mesh(boardWhiteGeo, boardWhiteMat));

  const kickplateGeo = buildPerimeterStripGeometry({
    dBottom: 0.0,
    dTop: 0.0,
    yBottom: 0.0,
    yTop: 0.18,
    segments: 120,
    inward: true,
  });
  root.add(
    new THREE.Mesh(
      kickplateGeo,
      new THREE.MeshStandardMaterial({ color: 0xd9a834, roughness: 0.5, side: THREE.DoubleSide })
    )
  );

  const capRailGeo = buildPerimeterStripGeometry({
    dBottom: 0.0,
    dTop: 0.35,
    yBottom: 1.15,
    yTop: 1.19,
    segments: 120,
    inward: false,
  });
  root.add(
    new THREE.Mesh(
      capRailGeo,
      new THREE.MeshStandardMaterial({ color: 0xc22b32, roughness: 0.45, side: THREE.DoubleSide })
    )
  );

  // Protective clear acrylic glass
  const glassGeo = buildPerimeterStripGeometry({
    dBottom: 0.06,
    dTop: 0.06,
    yBottom: 1.19,
    yTop: 2.95,
    segments: 120,
    inward: true,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    transparent: true,
    opacity: 0.15,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  root.add(new THREE.Mesh(glassGeo, glassMat));

  // Glass stanchions around the rink perimeter
  const stanchionCount = 72;
  const stanchionGeo = new THREE.BoxGeometry(0.05, 1.76, 0.05);
  const stanchionMat = new THREE.MeshBasicMaterial({ color: 0xdde5ee, transparent: true, opacity: 0.42 });
  const stanchions = new THREE.InstancedMesh(stanchionGeo, stanchionMat, stanchionCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stanchionCount; i++) {
    const pt = sampleRoundedRect(i / stanchionCount, 0.08);
    dummy.position.set(pt.x, 2.07, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stanchions.setMatrixAt(i, dummy.matrix);
  }
  stanchions.instanceMatrix.needsUpdate = true;
  root.add(stanchions);

  // Goals
  root.add(createGoalFrame(-25.5, 1));
  root.add(createGoalFrame(25.5, -1));

  // ---------- 3. Bowl Risers, Aisles & Exterior Shell ----------
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x191214,
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // Lower apron wall from rink to first row
  const apronGeo = buildPerimeterStripGeometry({
    dBottom: 0.25,
    dTop: tiers[0].dStart - 0.15,
    yBottom: 0.0,
    yTop: tiers[0].yStart - 0.1,
    segments: 120,
    inward: false,
  });
  root.add(new THREE.Mesh(apronGeo, concreteMat));

  // Continuous sloped concrete bowl slabs behind each tier's seats
  for (const tier of tiers) {
    const slabGeo = buildPerimeterStripGeometry({
      dBottom: tier.dStart - 0.35,
      dTop: tier.dEnd + 0.65,
      yBottom: tier.yStart - 0.35,
      yTop: tier.yEnd + 0.25,
      segments: 120,
      inward: false,
    });
    root.add(new THREE.Mesh(slabGeo, concreteMat));
  }

  // Light-gray radial stairway aisles between every block across all 3 tiers
  const aisleMat = new THREE.MeshStandardMaterial({
    color: 0xa29c9e,
    roughness: 0.8,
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

  // Concrete fascia walls beneath Ribbon 1 & Ribbon 2
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: 0x100c0d,
    roughness: 0.72,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 10.6, dTop: 11.45, yBottom: 6.55, yTop: 8.55, segments: 120, inward: true }),
      fasciaMat
    )
  );
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 17.4, dTop: 18.45, yBottom: 12.25, yTop: 14.35, segments: 120, inward: true }),
      fasciaMat
    )
  );

  // Dark upper back wall behind Upper Tier
  root.add(
    new THREE.Mesh(
      buildPerimeterStripGeometry({ dBottom: 29.1, dTop: 29.3, yBottom: 21.8, yTop: 25.2, segments: 120, inward: true }),
      new THREE.MeshStandardMaterial({ color: 0x120a0d, roughness: 0.85, side: THREE.DoubleSide })
    )
  );

  // Recessed upper-deck vomitory portals
  const vomMat = new THREE.MeshBasicMaterial({ color: 0x050304 });
  const vomGeo = new THREE.BoxGeometry(2.1, 1.5, 0.5);
  const voms = new THREE.InstancedMesh(vomGeo, vomMat, 16);
  for (let i = 0; i < 16; i++) {
    const sec = sections[i + 32]; // Upper tier 301-316
    const pt = sampleRoundedRect(sec.uMid, 29.0);
    dummy.position.set(pt.x, 22.8, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    voms.setMatrixAt(i, dummy.matrix);
  }
  voms.instanceMatrix.needsUpdate = true;
  root.add(voms);

  // Exterior ribbed arena shell with 3 glowing warm-gold concourse light bands
  const outerWallGeo = buildPerimeterStripGeometry({
    dBottom: 29.9,
    dTop: 30.8,
    yBottom: -0.2,
    yTop: 25.0,
    segments: 128,
    inward: false,
  });
  root.add(
    new THREE.Mesh(
      outerWallGeo,
      new THREE.MeshStandardMaterial({
        color: 0x181214,
        roughness: 0.65,
        metalness: 0.35,
        side: THREE.DoubleSide,
      })
    )
  );

  // Glowing horizontal exterior concourse bands
  const bandMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3, side: THREE.DoubleSide });
  for (const [y0, y1] of [
    [6.6, 7.15],
    [13.4, 13.95],
    [20.2, 20.65],
  ]) {
    const bandGeo = buildPerimeterStripGeometry({
      dBottom: 30.15 + (y0 / 25) * 0.72,
      dTop: 30.15 + (y1 / 25) * 0.72,
      yBottom: y0,
      yTop: y1,
      segments: 120,
      inward: false,
    });
    root.add(new THREE.Mesh(bandGeo, bandMat));
  }

  // Vertical exterior architectural fins
  const finCount = 64;
  const finGeo = new THREE.BoxGeometry(0.32, 25.4, 1.3);
  const finMat = new THREE.MeshStandardMaterial({ color: 0x241a1d, roughness: 0.55, metalness: 0.4 });
  const fins = new THREE.InstancedMesh(finGeo, finMat, finCount);
  for (let i = 0; i < finCount; i++) {
    const pt = sampleRoundedRect(i / finCount, 30.55);
    dummy.position.set(pt.x, 12.5, pt.z);
    dummy.rotation.set(0, Math.atan2(pt.nx, pt.nz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  root.add(fins);

  // Sleek dark roof rim lip
  const roofRimGeo = buildPerimeterStripGeometry({
    dBottom: 29.0,
    dTop: 31.2,
    yBottom: 25.0,
    yTop: 25.35,
    segments: 128,
    inward: false,
  });
  root.add(
    new THREE.Mesh(
      roofRimGeo,
      new THREE.MeshStandardMaterial({ color: 0x160f12, roughness: 0.75, side: THREE.DoubleSide })
    )
  );

  // ---------- 4. Dual Continuous Scrolling LED Ribbon Boards ----------
  const lowerRibbonTex = createRibbonTexture({
    textColor: "#f7f6f2",
    glowColor: "rgba(255, 255, 255, 0.48)",
    accentStrip: "#dcd4c8",
    bgColor: "#0a0809",
  });
  const upperRibbonTex = createRibbonTexture({
    textColor: "#ffe9b8",
    glowColor: "rgba(255, 210, 120, 0.58)",
    accentStrip: "#ffe3a8",
    bgColor: "#140d08",
  });

  const lowerRibbonMesh = new THREE.Mesh(
    buildPerimeterStripGeometry({
      dBottom: 10.95,
      dTop: 10.95,
      yBottom: 6.95,
      yTop: 8.32,
      segments: 140,
      inward: true,
      uvRepeat: 1,
    }),
    new THREE.MeshBasicMaterial({ map: lowerRibbonTex, side: THREE.DoubleSide })
  );
  root.add(lowerRibbonMesh);

  const upperRibbonMesh = new THREE.Mesh(
    buildPerimeterStripGeometry({
      dBottom: 17.75,
      dTop: 17.75,
      yBottom: 12.68,
      yTop: 14.08,
      segments: 140,
      inward: true,
      uvRepeat: 1,
    }),
    new THREE.MeshBasicMaterial({ map: upperRibbonTex, side: THREE.DoubleSide })
  );
  root.add(upperRibbonMesh);

  // ---------- 5. Overhead Floodlight Banks (hidden in high aerial overview so rink stays clear) ----------
  const floodlightGroup = new THREE.Group();
  root.add(floodlightGroup);

  const glowTex = createGlowSpriteTexture();
  const bulbGeo = new THREE.SphereGeometry(0.42, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfffdf5 });
  const floodPositions = [];

  // North & South double banks mounted along the upper arena roof truss
  for (const zSide of [-29.0, 29.0]) {
    for (let x = -18; x <= 18; x += 2.25) {
      floodPositions.push([x, 26.0, zSide]);
      floodPositions.push([x, 27.1, zSide + (zSide < 0 ? 0.45 : -0.45)]);
    }
  }
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, floodPositions.length);
  for (let i = 0; i < floodPositions.length; i++) {
    const [fx, fy, fz] = floodPositions[i];
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);

    if (i % 4 === 0) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfff8e8,
          transparent: true,
          opacity: 0.44,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sprite.position.set(fx, fy, fz);
      sprite.scale.set(8.5, 8.5, 1);
      floodlightGroup.add(sprite);
    }
  }
  bulbs.instanceMatrix.needsUpdate = true;
  floodlightGroup.add(bulbs);

  // ---------- 6. Nocturnal Exterior: Plaza, Lamps, Traffic & Pine Trees ----------
  const plazaSize = 290;
  const plazaTex = createPlazaTexture();
  const plazaGeo = new THREE.PlaneGeometry(plazaSize, plazaSize);
  plazaGeo.rotateX(-Math.PI * 0.5);
  const plazaMat = new THREE.MeshBasicMaterial({ map: plazaTex });
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.y = -0.35;
  root.add(plazaMesh);

  // Glowing warm plaza lamp dots
  const lampPts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    lampPts.push([Math.cos(a) * (plazaSize * 0.285), 0.35, Math.sin(a) * (plazaSize * 0.285)]);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    lampPts.push([Math.cos(a) * (plazaSize * 0.382), 0.35, Math.sin(a) * (plazaSize * 0.382)]);
  }
  const lampGeo = new THREE.SphereGeometry(0.68, 6, 6);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffecd0 });
  const lampsMesh = new THREE.InstancedMesh(lampGeo, lampMat, lampPts.length);
  for (let i = 0; i < lampPts.length; i++) {
    dummy.position.set(lampPts[i][0], lampPts[i][1], lampPts[i][2]);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampsMesh.setMatrixAt(i, dummy.matrix);
  }
  lampsMesh.instanceMatrix.needsUpdate = true;
  root.add(lampsMesh);

  // Animated vehicles circling the ring road (subtle warm headlights & red taillights)
  const carCount = 14;
  const cars = [];
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff5dc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xe64550 });
  const carBodyMat = new THREE.MeshBasicMaterial({ color: 0x161214 });
  const carBodyGeo = new THREE.BoxGeometry(2.1, 0.72, 4.2);
  const lightDotGeo = new THREE.SphereGeometry(0.36, 6, 6);

  for (let i = 0; i < carCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const radius = dir > 0 ? plazaSize * 0.344 : plazaSize * 0.366;
    const angle = (i / carCount) * Math.PI * 2 + (i % 3) * 0.22;
    const speed = (0.045 + (i % 4) * 0.012) * dir;

    const carGroup = new THREE.Group();
    const body = new THREE.Mesh(carBodyGeo, carBodyMat);
    body.position.y = 0.2;
    carGroup.add(body);

    for (const sx of [-0.68, 0.68]) {
      const h = new THREE.Mesh(lightDotGeo, headMat);
      h.position.set(sx, 0.28, 2.15);
      carGroup.add(h);

      const t = new THREE.Mesh(lightDotGeo, tailMat);
      t.position.set(sx, 0.28, -2.15);
      carGroup.add(t);
    }

    root.add(carGroup);
    cars.push({ group: carGroup, radius, angle, speed, dir });
  }

  // Instanced Nordic dark pine trees framing the perimeter
  const pineCount = 210;
  const pineCone1 = new THREE.ConeGeometry(2.4, 5.8, 6);
  pineCone1.translate(0, 3.6, 0);
  const pineCone2 = new THREE.ConeGeometry(1.85, 4.9, 6);
  pineCone2.translate(0, 6.5, 0);
  const pineCone3 = new THREE.ConeGeometry(1.3, 3.9, 6);
  pineCone3.translate(0, 9.0, 0);
  const pineGeo = mergeGeometries(
    [pineCone1.toNonIndexed(), pineCone2.toNonIndexed(), pineCone3.toNonIndexed()],
    false
  );
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x1c1619,
    roughness: 0.96,
    metalness: 0.0,
  });
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, pineCount);
  let seed = 4207;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < pineCount; i++) {
    const a = nextRand() * Math.PI * 2;
    const r = plazaSize * 0.4 + nextRand() * 44;
    const s = 0.78 + nextRand() * 1.15;
    dummy.position.set(Math.cos(a) * r, -0.35, Math.sin(a) * r);
    dummy.rotation.set(0, nextRand() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.9 + nextRand() * 0.35), s);
    dummy.updateMatrix();
    pines.setMatrixAt(i, dummy.matrix);
  }
  pines.instanceMatrix.needsUpdate = true;
  root.add(pines);

  // ---------- 7. Instanced 3D Contoured Seats ----------
  const seatGeo = createContouredSeatGeometry();
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.14,
  });
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, seats.length);
  seatMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

  for (let i = 0; i < seats.length; i++) {
    const st = seats[i];
    dummy.position.set(st.x, st.y, st.z);
    // Align local +Z backrest with outward normal so spectator faces inward toward the ice
    dummy.rotation.set(0, Math.atan2(st.nx, st.nz), 0);
    const scaleX = st.tierKey === "club" ? 0.94 : 0.96;
    const scaleZ = st.tierKey === "club" ? 1.02 : 0.98;
    dummy.scale.set(scaleX, 1.0, scaleZ);
    dummy.updateMatrix();
    seatMesh.setMatrixAt(i, dummy.matrix);
  }
  seatMesh.instanceMatrix.needsUpdate = true;
  root.add(seatMesh);

  // ---------- 8. Invisible Per-Section Hit Targets (Aerial Mode) ----------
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

  // ---------- 9. Dynamic Seat Color Updater ----------
  function getArchitecturalColor(seat) {
    if (seat.isMosaicWhite) return COLOR_MOSAIC_WHITE;
    if (seat.tierKey === "club") return COLOR_CLUB_BASE;
    return COLOR_CRIMSON;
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
          c = COLOR_PINK_HIGHLIGHT;
        }
      } else if (stage === "section") {
        if (seat.sectionId === activeSectionId) {
          if (i === heldSeatIndex) {
            c = COLOR_HELD_SEAT;
          } else if (i === hoveredSeatIndex && seat.available) {
            c = COLOR_WHITE;
          } else if (seat.available) {
            c = COLOR_PINK_HIGHLIGHT;
          } else {
            c = COLOR_OCCUPIED_ACTIVE;
          }
        }
      } else {
        // POV / Held: keep authentic architectural seat colors
        if (i === heldSeatIndex) {
          c = COLOR_HELD_SEAT;
        }
      }

      seatMesh.setColorAt(i, c);
    }
    if (seatMesh.instanceColor) {
      seatMesh.instanceColor.needsUpdate = true;
    }
    // Hide overhead floodlights in aerial overview so the ice rink reads completely clean
    floodlightGroup.visible = stage !== "aerial";
  }

  // Initial aerial color pass
  updateSeatColors({ stage: "aerial" });

  // ---------- 10. Frame Update (LED Ribbon Scroll + Ring Road Traffic) ----------
  function update(dt) {
    lowerRibbonTex.offset.x += dt * 0.042;
    upperRibbonTex.offset.x += dt * 0.036;

    for (const car of cars) {
      car.angle += car.speed * dt;
      const cx = Math.cos(car.angle) * car.radius;
      const cz = Math.sin(car.angle) * car.radius;
      car.group.position.set(cx, 0, cz);
      // Tangent heading along circle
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
