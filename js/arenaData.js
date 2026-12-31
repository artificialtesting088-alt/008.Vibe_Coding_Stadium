/**
 * Norden Ice Hall — Parametric Arena Geometry, Sections, Pricing & Mosaic Data
 */

export const ICE_HALF_X = 21.0; // Straightaway half-length
export const ICE_HALF_Z = 5.5;  // End straight half-width
export const ICE_RADIUS = 8.5;  // Corner radius -> total ice = 59 x 28

export const TIER_CONFIGS = [
  {
    key: "lower",
    prefix: 100,
    name: "Lower Tier",
    shortName: "LOWER TIER",
    dStart: 1.85,
    dEnd: 10.55,
    yStart: 1.35,
    yEnd: 6.55,
    rows: 9,
    seatWidth: 0.72,
    baseColor: 0x7a1322,
    perk: "Close to the glass, direct ice view",
    tierMinPrice: 51,
  },
  {
    key: "club",
    prefix: 200,
    name: "Club Level",
    shortName: "CLUB LEVEL",
    dStart: 11.45,
    dEnd: 17.35,
    yStart: 8.55,
    yEnd: 12.25,
    rows: 6,
    seatWidth: 0.86,
    baseColor: 0x261e20,
    perk: "Padded seats, lounge access",
    tierMinPrice: 190,
  },
  {
    key: "upper",
    prefix: 300,
    name: "Upper Tier",
    shortName: "UPPER TIER",
    dStart: 18.45,
    dEnd: 28.55,
    yStart: 14.35,
    yEnd: 21.75,
    rows: 11,
    seatWidth: 0.76,
    baseColor: 0x7a1322,
    perk: "Panoramic full-rink sightline",
    tierMinPrice: 32,
  },
];

/**
 * Exact rounded-rectangle segment definitions going CLOCKWISE from above (+Y):
 * North (-Z) -> East (+X) -> South (+Z) -> West (-X)
 * Because it winds CW from above, increasing parameter u moves LEFT-TO-RIGHT
 * when standing inside the rink and looking outward at the bowl.
 */
function buildPerimeterSegments(offset = 0) {
  const r = ICE_RADIUS + offset;
  const arcLen = 0.5 * Math.PI * r;
  const straightX = 2 * ICE_HALF_X;
  const straightZ = 2 * ICE_HALF_Z;

  const segs = [
    { type: "line", x0: -ICE_HALF_X, z0: -(ICE_HALF_Z + r), x1: ICE_HALF_X, z1: -(ICE_HALF_Z + r), nx: 0, nz: -1, len: straightX },
    { type: "arc", cx: ICE_HALF_X, cz: -ICE_HALF_Z, r, a0: -Math.PI / 2, a1: 0, len: arcLen },
    { type: "line", x0: ICE_HALF_X + r, z0: -ICE_HALF_Z, x1: ICE_HALF_X + r, z1: ICE_HALF_Z, nx: 1, nz: 0, len: straightZ },
    { type: "arc", cx: ICE_HALF_X, cz: ICE_HALF_Z, r, a0: 0, a1: Math.PI / 2, len: arcLen },
    { type: "line", x0: ICE_HALF_X, z0: ICE_HALF_Z + r, x1: -ICE_HALF_X, z1: ICE_HALF_Z + r, nx: 0, nz: 1, len: straightX },
    { type: "arc", cx: -ICE_HALF_X, cz: ICE_HALF_Z, r, a0: Math.PI / 2, a1: Math.PI, len: arcLen },
    { type: "line", x0: -(ICE_HALF_X + r), z0: ICE_HALF_Z, x1: -(ICE_HALF_X + r), z1: -ICE_HALF_Z, nx: -1, nz: 0, len: straightZ },
    { type: "arc", cx: -ICE_HALF_X, cz: -ICE_HALF_Z, r, a0: Math.PI, a1: 1.5 * Math.PI, len: arcLen },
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
 * Sample a point on the rounded rectangle offset outward from the ice edge.
 * @param {number} u Normalized position [0, 1) along the CW perimeter.
 * @param {number} offset Radial offset outward from the ice edge.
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
    // Tangent along CW traversal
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

/**
 * Base perimeter length used to keep block boundaries aligned vertically across all 3 tiers.
 * We define the 16 perimeter slices using fixed fractions of the base perimeter (offset = 0).
 */
const BASE_PERIM = buildPerimeterSegments(0);
const BASE_TOTAL = BASE_PERIM.total;

function distToU(d) {
  return d / BASE_TOTAL;
}

const sNorthEnd = 2 * ICE_HALF_X;
const sEastArc1 = 0.5 * Math.PI * ICE_RADIUS;
const sEastStr = 2 * ICE_HALF_Z;
const sEastEnd = sNorthEnd + sEastArc1 + sEastStr + sEastArc1;
const sSouthEnd = sEastEnd + 2 * ICE_HALF_X;

const NORTH_U0 = 0;
const NORTH_U1 = distToU(sNorthEnd);
const EAST_U0 = NORTH_U1;
const EAST_U1 = distToU(sEastEnd);
const SOUTH_U0 = EAST_U1;
const SOUTH_U1 = distToU(sSouthEnd);
const WEST_U0 = SOUTH_U1;
const WEST_U1 = 1.0;

/**
 * 16 perimeter block descriptors:
 *  - 09..12: North straightaway (where "NORDEN" mosaic sits on Upper Tier 309-312)
 *  - 13..16: West/Far end curve (labeled West End / North-West Corner / South-West Corner)
 *  - 01..04: South straightaway
 *  - 05..08: East/Home end curve (section 205 & 305 sit on the visible left corner in aerial view)
 */
const BLOCK_DEFS = [
  // South straightaway (01 - 04)
  { num: 1, u0: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.0, u1: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.25, zone: "South Lower Corner", zoneShort: "SOUTH SIDE", priceFactor: 1.15, endType: "side" },
  { num: 2, u0: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.25, u1: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.5, zone: "South Center Ice", zoneShort: "SOUTH CENTER", priceFactor: 1.48, endType: "center" },
  { num: 3, u0: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.5, u1: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.75, zone: "South Center Ice", zoneShort: "SOUTH CENTER", priceFactor: 1.48, endType: "center" },
  { num: 4, u0: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 0.75, u1: SOUTH_U0 + (SOUTH_U1 - SOUTH_U0) * 1.0, zone: "South Side Corner", zoneShort: "SOUTH CORNER", priceFactor: 1.15, endType: "side" },

  // East Corner / West End curve (05 - 08) — visible left corner in default aerial view
  { num: 5, u0: WEST_U0 + (WEST_U1 - WEST_U0) * 0.0, u1: WEST_U0 + (WEST_U1 - WEST_U0) * 0.25, zone: "East Corner", zoneShort: "EAST CORNER", priceFactor: 1.08, endType: "corner" },
  { num: 6, u0: WEST_U0 + (WEST_U1 - WEST_U0) * 0.25, u1: WEST_U0 + (WEST_U1 - WEST_U0) * 0.5, zone: "East Goal End", zoneShort: "EAST END", priceFactor: 0.94, endType: "end" },
  { num: 7, u0: WEST_U0 + (WEST_U1 - WEST_U0) * 0.5, u1: WEST_U0 + (WEST_U1 - WEST_U0) * 0.75, zone: "East Goal End", zoneShort: "EAST END", priceFactor: 0.94, endType: "end" },
  { num: 8, u0: WEST_U0 + (WEST_U1 - WEST_U0) * 0.75, u1: WEST_U0 + (WEST_U1 - WEST_U0) * 1.0, zone: "North-East Corner", zoneShort: "NE CORNER", priceFactor: 1.08, endType: "corner" },

  // North straightaway (09 - 12) — "NORDEN" mosaic spans Upper Tier 309-312
  { num: 9, u0: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.0, u1: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.25, zone: "North Side", zoneShort: "NORTH CORNER", priceFactor: 1.16, endType: "side" },
  { num: 10, u0: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.25, u1: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.5, zone: "North Center Ice", zoneShort: "NORTH CENTER", priceFactor: 1.5, endType: "center" },
  { num: 11, u0: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.5, u1: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.75, zone: "North Center Ice", zoneShort: "NORTH CENTER", priceFactor: 1.5, endType: "center" },
  { num: 12, u0: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 0.75, u1: NORTH_U0 + (NORTH_U1 - NORTH_U0) * 1.0, zone: "North Side", zoneShort: "NORTH CORNER", priceFactor: 1.16, endType: "side" },

  // Far/West End curve (13 - 16)
  { num: 13, u0: EAST_U0 + (EAST_U1 - EAST_U0) * 0.0, u1: EAST_U0 + (EAST_U1 - EAST_U0) * 0.25, zone: "West Corner", zoneShort: "WEST CORNER", priceFactor: 1.06, endType: "corner" },
  { num: 14, u0: EAST_U0 + (EAST_U1 - EAST_U0) * 0.25, u1: EAST_U0 + (EAST_U1 - EAST_U0) * 0.5, zone: "West Goal End", zoneShort: "WEST END", priceFactor: 0.92, endType: "end" },
  { num: 15, u0: EAST_U0 + (EAST_U1 - EAST_U0) * 0.5, u1: EAST_U0 + (EAST_U1 - EAST_U0) * 0.75, zone: "West Goal End", zoneShort: "WEST END", priceFactor: 0.92, endType: "end" },
  { num: 16, u0: EAST_U0 + (EAST_U1 - EAST_U0) * 0.75, u1: EAST_U0 + (EAST_U1 - EAST_U0) * 1.0, zone: "South-West Corner", zoneShort: "SW CORNER", priceFactor: 1.06, endType: "corner" },
];

// Deterministic PRNG (Mulberry32) so availability clusters look authentic and stay reproducible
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

// 7-row crisp pixel bitmap spelling "NORDEN" across the North upper deck (309-312)
const NORDEN_BITMAP = [
  "10001001110011110011110011111010001",
  "11001010001010001010001010000011001",
  "10101010001010001010001011110010101",
  "10011010001011110010001010000010011",
  "10001010001010100010001010000010001",
  "10001010001010010010001010000010001",
  "10001001110010001011110011111010001",
];

function computeSeatPrice(tier, def, rowIdx, totalRows) {
  if (tier.key === "lower") {
    const base = 51;
    const endMult = def.priceFactor;
    const rowBump = (totalRows - 1 - rowIdx) * 4;
    return Math.round(Math.max(51, base * endMult + rowBump) / 1) * 1;
  }
  if (tier.key === "club") {
    if (def.num === 5) {
      // Exact match with reference: front rows higher ($230), row 5 = $205
      const rowPrices = [245, 238, 230, 218, 205, 195];
      return rowPrices[Math.min(rowIdx, rowPrices.length - 1)];
    }
    const base = 190;
    const factor = Math.max(1.0, def.priceFactor * 0.92);
    const rowBump = (totalRows - 1 - rowIdx) * 8;
    return Math.round(Math.max(190, base * factor + rowBump));
  }
  // Upper tier
  if (def.num === 5) {
    return 49 + (totalRows - 1 - rowIdx) * 3;
  }
  const base = 32;
  const rowBump = (totalRows - 1 - rowIdx) * 2;
  return Math.round(Math.max(32, base * def.priceFactor + rowBump));
}

export function buildArenaData() {
  const sections = [];
  const sectionMap = new Map();
  const seats = [];
  const rng = createRng(20270313);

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

      // Track North Upper deck normalized position for "NORDEN" mosaic
      const isNordenBlock = tier.key === "upper" && def.num >= 9 && def.num <= 12;

      for (let r = 0; r < tier.rows; r++) {
        const rowFrac = tier.rows > 1 ? r / (tier.rows - 1) : 0.5;
        const d = tier.dStart + (tier.dEnd - tier.dStart) * rowFrac;
        const y = tier.yStart + (tier.yEnd - tier.yStart) * rowFrac;

        // Compute physical arc length of this row inside the block
        const pStart = sampleRoundedRect(uInner0, d);
        const pEnd = sampleRoundedRect(uInner1, d);
        const pQ1 = sampleRoundedRect(uInner0 + (uInner1 - uInner0) * 0.33, d);
        const pQ2 = sampleRoundedRect(uInner0 + (uInner1 - uInner0) * 0.66, d);
        const arcApprox =
          Math.hypot(pQ1.x - pStart.x, pQ1.z - pStart.z) +
          Math.hypot(pQ2.x - pQ1.x, pQ2.z - pQ1.z) +
          Math.hypot(pEnd.x - pQ2.x, pEnd.z - pQ2.z);

        let seatCount = Math.max(8, Math.floor(arcApprox / tier.seatWidth));
        // Keep Section 205 neat and full with at least 20 seats per row so Row 3 Seat 17 & Row 5 Seat 13 exist cleanly
        if (id === 205) {
          seatCount = 20 + r;
        }

        const price = computeSeatPrice(tier, def, r, tier.rows);

        for (let s = 0; s < seatCount; s++) {
          const seatFrac = seatCount > 1 ? (s + 0.5) / seatCount : 0.5;
          const uSeat = uInner0 + (uInner1 - uInner0) * seatFrac;
          const pt = sampleRoundedRect(uSeat, d);

          // Cluster-based availability so blocks look realistically populated
          const clusterWave = Math.sin(uSeat * 42 + r * 0.75 + id * 0.13);
          const availThreshold =
            tier.key === "club" ? 0.42 : tier.key === "lower" ? 0.52 : 0.68;
          let available = rng() * 0.65 + (clusterWave * 0.5 + 0.5) * 0.35 > availThreshold - 0.16;

          // Guarantee Section 205 signature reference layout & seats
          if (id === 205) {
            const rowNum = r + 1;
            const seatNum = s + 1;
            // Cluster some occupied seats along the edges & middle strip like the reference
            available = true;
            if (rowNum === 1 && (seatNum <= 4 || seatNum >= 18)) available = false;
            if (rowNum === 2 && (seatNum <= 2 || seatNum === 12 || seatNum === 13 || seatNum >= 20)) available = false;
            if (rowNum === 3 && (seatNum >= 6 && seatNum <= 11)) available = false;
            if (rowNum === 4 && (seatNum === 1 || seatNum === 10 || seatNum === 11 || seatNum === 19 || seatNum === 20)) available = false;
            if (rowNum === 5 && (seatNum <= 3 || seatNum >= 21)) available = false;
            if (rowNum === 6 && (seatNum <= 2 || seatNum === 8 || seatNum === 9 || seatNum >= 15)) available = false;
            // Ensure hero demo seats are always free
            if (rowNum === 3 && seatNum === 17) available = true;
            if (rowNum === 5 && seatNum === 13) available = true;
          }

          // Check "NORDEN" white mosaic (maps across 309-312, rows 2..8 top-to-bottom from upper to lower)
          let isMosaicWhite = false;
          if (isNordenBlock && r >= 2 && r <= 8) {
            // Top of letter is at highest row (r = 8), bottom at r = 2
            const bitmapRow = 8 - r;
            const northFrac = (uSeat - NORTH_U0) / (NORTH_U1 - NORTH_U0);
            const padded = (northFrac - 0.08) / 0.84;
            if (padded >= 0 && padded < 1) {
              const col = Math.floor(padded * NORDEN_BITMAP[0].length);
              isMosaicWhite = NORDEN_BITMAP[bitmapRow][col] === "1";
            }
          }

          const seatObj = {
            index: seats.length,
            sectionId: id,
            tierKey: tier.key,
            row: r + 1,
            seat: s + 1,
            price: id === 205 && r + 1 === 5 && s + 1 === 13 ? 205 : price,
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
        minPrice: id === 205 ? 205 : id === 305 ? 49 : minPrice,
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
