/**
 * Estadio Santiago Bernabéu — Parametric Stadium Geometry, Sections, Pricing & Mosaic Data
 */

export const PITCH_HALF_X = 26.0; // Rounded bowl straightaway half-length
export const PITCH_HALF_Z = 14.0; // Rounded bowl end straight half-width
export const PITCH_RADIUS = 7.0;  // Corner radius -> inner floor = 66 x 42 (houses 58 x 37 FIFA pitch)

export const FIELD_HALF_X = 29.0; // Regulation white goal-line X (+/-29.0)
export const FIELD_HALF_Z = 18.5; // Regulation white touchline Z (+/-18.5)

export const TIER_CONFIGS = [
  {
    key: "lower",
    prefix: 100,
    name: "Lower Bowl",
    shortName: "LOWER BOWL",
    dStart: 1.9,
    dEnd: 11.2,
    yStart: 1.4,
    yEnd: 7.4,
    rows: 9,
    seatWidth: 0.78,
    baseColor: 0x132f6b,
    perk: "Pitchside proximity, electric atmosphere",
    tierMinPrice: 85,
  },
  {
    key: "club",
    prefix: 200,
    name: "VIP Club",
    shortName: "VIP CLUB",
    dStart: 12.2,
    dEnd: 18.4,
    yStart: 9.4,
    yEnd: 13.4,
    rows: 6,
    seatWidth: 0.92,
    baseColor: 0x171d2c,
    perk: "Padded leather seats, Skybar & lounge access",
    tierMinPrice: 240,
  },
  {
    key: "upper",
    prefix: 300,
    name: "Upper Tier",
    shortName: "UPPER TIER",
    dStart: 19.6,
    dEnd: 30.2,
    yStart: 15.6,
    yEnd: 23.8,
    rows: 11,
    seatWidth: 0.8,
    baseColor: 0x132f6b,
    perk: "Panoramic Bernabéu bowl view",
    tierMinPrice: 55,
  },
];

/**
 * Exact rounded-rectangle segment definitions going CLOCKWISE from above (+Y):
 * Lateral Este (-Z) -> Fondo Norte (+X) -> Lateral Oeste (+Z) -> Fondo Sur (-X)
 * Because it winds CW from above, increasing parameter u moves LEFT-TO-RIGHT
 * when standing inside the pitch and looking outward at the stands.
 */
function buildPerimeterSegments(offset = 0) {
  const r = PITCH_RADIUS + offset;
  const arcLen = 0.5 * Math.PI * r;
  const straightX = 2 * PITCH_HALF_X;
  const straightZ = 2 * PITCH_HALF_Z;

  const segs = [
    { type: "line", x0: -PITCH_HALF_X, z0: -(PITCH_HALF_Z + r), x1: PITCH_HALF_X, z1: -(PITCH_HALF_Z + r), nx: 0, nz: -1, len: straightX },
    { type: "arc", cx: PITCH_HALF_X, cz: -PITCH_HALF_Z, r, a0: -Math.PI / 2, a1: 0, len: arcLen },
    { type: "line", x0: PITCH_HALF_X + r, z0: -PITCH_HALF_Z, x1: PITCH_HALF_X + r, z1: PITCH_HALF_Z, nx: 1, nz: 0, len: straightZ },
    { type: "arc", cx: PITCH_HALF_X, cz: PITCH_HALF_Z, r, a0: 0, a1: Math.PI / 2, len: arcLen },
    { type: "line", x0: PITCH_HALF_X, z0: PITCH_HALF_Z + r, x1: -PITCH_HALF_X, z1: PITCH_HALF_Z + r, nx: 0, nz: 1, len: straightX },
    { type: "arc", cx: -PITCH_HALF_X, cz: PITCH_HALF_Z, r, a0: Math.PI / 2, a1: Math.PI, len: arcLen },
    { type: "line", x0: -(PITCH_HALF_X + r), z0: PITCH_HALF_Z, x1: -(PITCH_HALF_X + r), z1: -PITCH_HALF_Z, nx: -1, nz: 0, len: straightZ },
    { type: "arc", cx: -PITCH_HALF_X, cz: -PITCH_HALF_Z, r, a0: Math.PI, a1: 1.5 * Math.PI, len: arcLen },
  ];

  let total = 0;
  for (const s of segs) {
    s.s0 = total;
    total += s.len;
    s.s1 = total;
  }
  return { segs, total };
}

/**
 * Sample a point on the rounded rectangle offset outward from the pitch apron edge.
 * @param {number} u Normalized position [0, 1) along the CW perimeter.
 * @param {number} offset Radial offset outward from the apron edge.
 */
export function sampleRoundedRect(u, offset = 0) {
  const { segs, total } = buildPerimeterSegments(offset);
  const uu = ((u % 1) + 1) % 1;
  const dist = uu * total;

  let seg = segs[segs.length - 1];
  for (const s of segs) {
    if (dist >= s.s0 && dist <= s.s1) {
      seg = s;
      break;
    }
  }

  const t = seg.len > 0 ? (dist - seg.s0) / seg.len : 0;

  if (seg.type === "line") {
    const x = seg.x0 + (seg.x1 - seg.x0) * t;
    const z = seg.z0 + (seg.z1 - seg.z0) * t;
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const mag = Math.hypot(dx, dz) || 1;
    return { x, z, nx: seg.nx, nz: seg.nz, tx: dx / mag, tz: dz / mag };
  }

  const a = seg.a0 + (seg.a1 - seg.a0) * t;
  const nx = Math.cos(a);
  const nz = Math.sin(a);
  return {
    x: seg.cx + seg.r * nx,
    z: seg.cz + seg.r * nz,
    nx,
    nz,
    tx: -Math.sin(a),
    tz: Math.cos(a),
  };
}

const BASE_PERIM = buildPerimeterSegments(0);
const BASE_TOTAL = BASE_PERIM.total;

function distToU(d) {
  return d / BASE_TOTAL;
}

const sNorthEnd = 2 * PITCH_HALF_X;
const sEastArc1 = 0.5 * Math.PI * PITCH_RADIUS;
const sEastStr = 2 * PITCH_HALF_Z;
const sEastEnd = sNorthEnd + sEastArc1 + sEastStr + sEastArc1;
const sSouthEnd = sEastEnd + 2 * PITCH_HALF_X;

const ESTE_U0 = 0;
const ESTE_U1 = distToU(sNorthEnd);
const NORTE_U0 = ESTE_U1;
const NORTE_U1 = distToU(sEastEnd);
const OESTE_U0 = NORTE_U1;
const OESTE_U1 = distToU(sSouthEnd);
const SUR_U0 = OESTE_U1;
const SUR_U1 = 1.0;

/**
 * 16 perimeter block descriptors for Estadio Santiago Bernabéu:
 *  - 01..04: Lateral Oeste (near/bottom side in aerial view)
 *  - 05..08: Fondo Sur (left end in aerial view; 205 & 305 highlight corner)
 *  - 09..12: Lateral Este (far/top-right side in aerial view; "BERNABEU" white seat mosaic on 309-312)
 *  - 13..16: Fondo Norte (right end in aerial view)
 */
const BLOCK_DEFS = [
  // Lateral Oeste (01 - 04)
  { num: 1, u0: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.0, u1: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.25, zone: "Lateral Oeste", zoneShort: "LATERAL OESTE", priceFactor: 1.18, endType: "side" },
  { num: 2, u0: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.25, u1: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.5, zone: "Lateral Oeste Center", zoneShort: "LATERAL OESTE CENTER", priceFactor: 1.52, endType: "center" },
  { num: 3, u0: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.5, u1: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.75, zone: "Lateral Oeste Center", zoneShort: "LATERAL OESTE CENTER", priceFactor: 1.52, endType: "center" },
  { num: 4, u0: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 0.75, u1: OESTE_U0 + (OESTE_U1 - OESTE_U0) * 1.0, zone: "Lateral Oeste", zoneShort: "LATERAL OESTE", priceFactor: 1.18, endType: "side" },

  // Fondo Sur (05 - 08) — visible left end in default aerial view
  { num: 5, u0: SUR_U0 + (SUR_U1 - SUR_U0) * 0.0, u1: SUR_U0 + (SUR_U1 - SUR_U0) * 0.25, zone: "Fondo Sur Corner", zoneShort: "FONDO SUR CORNER", priceFactor: 1.08, endType: "corner" },
  { num: 6, u0: SUR_U0 + (SUR_U1 - SUR_U0) * 0.25, u1: SUR_U0 + (SUR_U1 - SUR_U0) * 0.5, zone: "Fondo Sur", zoneShort: "FONDO SUR", priceFactor: 0.94, endType: "end" },
  { num: 7, u0: SUR_U0 + (SUR_U1 - SUR_U0) * 0.5, u1: SUR_U0 + (SUR_U1 - SUR_U0) * 0.75, zone: "Fondo Sur", zoneShort: "FONDO SUR", priceFactor: 0.94, endType: "end" },
  { num: 8, u0: SUR_U0 + (SUR_U1 - SUR_U0) * 0.75, u1: SUR_U0 + (SUR_U1 - SUR_U0) * 1.0, zone: "Fondo Sur NE", zoneShort: "FONDO SUR NE", priceFactor: 1.08, endType: "corner" },

  // Lateral Este (09 - 12) — "BERNABEU" white seat mosaic spans Upper Tier 309-312
  { num: 9, u0: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.0, u1: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.25, zone: "Lateral Este", zoneShort: "LATERAL ESTE", priceFactor: 1.18, endType: "side" },
  { num: 10, u0: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.25, u1: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.5, zone: "Lateral Este Center", zoneShort: "LATERAL ESTE CENTER", priceFactor: 1.54, endType: "center" },
  { num: 11, u0: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.5, u1: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.75, zone: "Lateral Este Center", zoneShort: "LATERAL ESTE CENTER", priceFactor: 1.54, endType: "center" },
  { num: 12, u0: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 0.75, u1: ESTE_U0 + (ESTE_U1 - ESTE_U0) * 1.0, zone: "Lateral Este", zoneShort: "LATERAL ESTE", priceFactor: 1.18, endType: "side" },

  // Fondo Norte (13 - 16)
  { num: 13, u0: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.0, u1: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.25, zone: "Fondo Norte Corner", zoneShort: "FONDO NORTE CORNER", priceFactor: 1.06, endType: "corner" },
  { num: 14, u0: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.25, u1: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.5, zone: "Fondo Norte", zoneShort: "FONDO NORTE", priceFactor: 0.92, endType: "end" },
  { num: 15, u0: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.5, u1: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.75, zone: "Fondo Norte", zoneShort: "FONDO NORTE", priceFactor: 0.92, endType: "end" },
  { num: 16, u0: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 0.75, u1: NORTE_U0 + (NORTE_U1 - NORTE_U0) * 1.0, zone: "Fondo Norte SW", zoneShort: "FONDO NORTE SW", priceFactor: 1.06, endType: "corner" },
];

function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 7-row crisp pixel bitmap spelling "BERNABEU" across Lateral Este upper deck (309-312)
// Letters: B(5) _ E(4) _ R(5) _ N(5) _ A(5) _ B(5) _ E(4) _ U(5) = 45 cols
const BERNABEU_BITMAP = [
  "111100111101111001000100111001111001111010001",
  "100010100001000101100101000101000101000010001",
  "100010100001000101010101000101000101000010001",
  "111100111001111001001101111101111001110010001",
  "100010100001010001000101000101000101000010001",
  "100010100001001001000101000101000101000010001",
  "111100111101000101000101000101111001111001110",
];

function computeSeatPrice(tier, def, rowIdx, totalRows) {
  if (tier.key === "lower") {
    const base = 85;
    const rowBump = (totalRows - 1 - rowIdx) * 6;
    return Math.round(Math.max(85, base * def.priceFactor + rowBump));
  }
  if (tier.key === "club") {
    if (def.num === 5) {
      // Hero demo section 205: Row 3 = €290, Row 5 = €265, Row 6 = €260 (matches "from €260")
      const rowPrices = [310, 300, 290, 278, 265, 260];
      return rowPrices[Math.min(rowIdx, rowPrices.length - 1)];
    }
    const base = 240;
    const factor = Math.max(1.0, def.priceFactor * 0.94);
    const rowBump = (totalRows - 1 - rowIdx) * 10;
    return Math.round(Math.max(240, base * factor + rowBump));
  }
  // Upper tier
  if (def.num === 5) {
    return 68 + (totalRows - 1 - rowIdx) * 4;
  }
  const base = 55;
  const rowBump = (totalRows - 1 - rowIdx) * 3;
  return Math.round(Math.max(55, base * def.priceFactor + rowBump));
}

export function buildArenaData() {
  const sections = [];
  const sectionMap = new Map();
  const seats = [];
  const rng = createRng(20270418);

  const uGap = 0.0042; // Crisp radial stairway aisle gap between blocks

  for (const tier of TIER_CONFIGS) {
    for (const def of BLOCK_DEFS) {
      const id = tier.prefix + def.num;
      const uInner0 = def.u0 + uGap;
      const uInner1 = def.u1 - uGap;
      const uMid = (def.u0 + def.u1) * 0.5;
      const dMid = (tier.dStart + tier.dEnd) * 0.5;
      const yMid = (tier.yStart + tier.yEnd) * 0.5;
      const midPt = sampleRoundedRect(uMid, dMid);

      const sectionSeats = [];
      let minPrice = Infinity;
      let freeCount = 0;

      const isBernabeuBlock = tier.key === "upper" && def.num >= 9 && def.num <= 12;

      for (let r = 0; r < tier.rows; r++) {
        const rowFrac = tier.rows > 1 ? r / (tier.rows - 1) : 0.5;
        const d = tier.dStart + (tier.dEnd - tier.dStart) * rowFrac;
        const y = tier.yStart + (tier.yEnd - tier.yStart) * rowFrac;

        const pStart = sampleRoundedRect(uInner0, d);
        const pEnd = sampleRoundedRect(uInner1, d);
        const pQ1 = sampleRoundedRect(uInner0 + (uInner1 - uInner0) * 0.33, d);
        const pQ2 = sampleRoundedRect(uInner0 + (uInner1 - uInner0) * 0.66, d);
        const arcApprox =
          Math.hypot(pQ1.x - pStart.x, pQ1.z - pStart.z) +
          Math.hypot(pQ2.x - pQ1.x, pQ2.z - pQ1.z) +
          Math.hypot(pEnd.x - pQ2.x, pEnd.z - pQ2.z);

        let seatCount = Math.max(8, Math.floor(arcApprox / tier.seatWidth));
        if (id === 205) {
          seatCount = 20 + r;
        }

        const price = computeSeatPrice(tier, def, r, tier.rows);

        for (let s = 0; s < seatCount; s++) {
          const seatFrac = seatCount > 1 ? (s + 0.5) / seatCount : 0.5;
          const uSeat = uInner0 + (uInner1 - uInner0) * seatFrac;
          const pt = sampleRoundedRect(uSeat, d);

          const clusterWave = Math.sin(uSeat * 42 + r * 0.75 + id * 0.13);
          const availThreshold =
            tier.key === "club" ? 0.42 : tier.key === "lower" ? 0.52 : 0.66;
          let available = rng() * 0.65 + (clusterWave * 0.5 + 0.5) * 0.35 > availThreshold - 0.16;

          if (id === 205) {
            const rowNum = r + 1;
            const seatNum = s + 1;
            available = true;
            if (rowNum === 1 && (seatNum <= 4 || seatNum >= 18)) available = false;
            if (rowNum === 2 && (seatNum <= 2 || seatNum === 12 || seatNum === 13 || seatNum >= 20)) available = false;
            if (rowNum === 3 && seatNum >= 6 && seatNum <= 11) available = false;
            if (rowNum === 4 && (seatNum === 1 || seatNum === 10 || seatNum === 11 || seatNum === 19 || seatNum === 20)) available = false;
            if (rowNum === 5 && (seatNum <= 3 || seatNum >= 21)) available = false;
            if (rowNum === 6 && (seatNum <= 2 || seatNum === 8 || seatNum === 9 || seatNum >= 15)) available = false;
            if (rowNum === 3 && seatNum === 17) available = true;
            if (rowNum === 5 && seatNum === 13) available = true;
          }

          // "BERNABEU" white seat mosaic across Lateral Este upper deck (rows 2..8)
          let isMosaicWhite = false;
          if (isBernabeuBlock && r >= 2 && r <= 8) {
            const bitmapRow = 8 - r;
            const esteFrac = (uSeat - ESTE_U0) / (ESTE_U1 - ESTE_U0);
            const padded = (esteFrac - 0.05) / 0.9;
            if (padded >= 0 && padded < 1) {
              const col = Math.floor(padded * BERNABEU_BITMAP[0].length);
              isMosaicWhite = BERNABEU_BITMAP[bitmapRow][col] === "1";
            }
          }

          const seatObj = {
            index: seats.length,
            sectionId: id,
            tierKey: tier.key,
            row: r + 1,
            seat: s + 1,
            price: id === 205 && r + 1 === 5 && s + 1 === 13 ? 260 : price,
            available,
            isMosaicWhite,
            x: pt.x,
            y,
            z: pt.z,
            nx: pt.nx,
            nz: pt.nz,
            tx: pt.tx,
            tz: pt.tz,
          };

          if (available) {
            freeCount++;
            if (seatObj.price < minPrice) minPrice = seatObj.price;
          }

          seats.push(seatObj);
          sectionSeats.push(seatObj.index);
        }
      }

      if (!Number.isFinite(minPrice)) {
        minPrice = tier.tierMinPrice;
      }

      const section = {
        id,
        blockNum: def.num,
        tierKey: tier.key,
        tierName: tier.name,
        tierShort: tier.shortName,
        zoneName: def.zone,
        zoneShort: def.zoneShort,
        perk: tier.perk,
        baseColor: tier.baseColor,
        u0: uInner0,
        u1: uInner1,
        uMid,
        dStart: tier.dStart,
        dEnd: tier.dEnd,
        dMid,
        yStart: tier.yStart,
        yEnd: tier.yEnd,
        yMid,
        center: { x: midPt.x, y: yMid, z: midPt.z },
        normal: { x: midPt.nx, z: midPt.nz },
        tangent: { x: midPt.tx, z: midPt.tz },
        rows: tier.rows,
        totalSeats: sectionSeats.length,
        freeSeats: freeCount,
        minPrice: id === 205 ? 260 : id === 305 ? 68 : minPrice,
        seatIndices: sectionSeats,
        displaySeatCount: id === 305 ? 242 : id === 205 ? 88 : freeCount,
      };

      sections.push(section);
      sectionMap.set(id, section);
    }
  }

  return {
    sections,
    sectionMap,
    seats,
    tiers: TIER_CONFIGS,
  };
}
