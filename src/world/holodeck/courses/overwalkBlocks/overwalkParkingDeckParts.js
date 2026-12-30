/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkParkingDeckParts.js
 * Reusable Architectural Components for Sim 3 • Module 4: Multi-Story Overwalk Parking Garage Block
 *
 * Built strictly to City Hall Room 1B Code Compliance (`INT-01..06`, `PERF-03..05`):
 *  - `addGarageDisjointDeck`: Exact zero-overlap multi-cutout structural slab mosaic
 *  - `addGarageSwitchbackFlight`: Stacked 4-story sealed Switchback Stair + Twin Glass Elevator Core
 *  - `addGarageRamp`: Micro-stepped vehicle ramp with solid base, curb barriers & deck cutout guards
 *  - `addGarageDeckInterior`: Raised Central Pedestrian Boulevard, N–S Zebra Crosswalks, color-coded
 *    structural columns strictly on painted stall lines, marked stalls, EV chargers & parked vehicles
 */

import * as THREE from 'three';

/**
 * Build a strictly disjoint horizontal structural deck slab (`yBot..yBot+thick`) covering
 * `[xMin, xMax] × [zMin, zMax]` while carving exact rectangular cutouts `{ x0, x1, z0, z1 }`.
 * All cutouts must be disjoint in X (true for West Core, Center Ramp, East Core -> 0 overlaps!).
 */
export function addGarageDisjointDeck(H, yBot, thick, xMin, xMax, zMin, zMax, color, cutouts = []) {
    const sorted = [...cutouts].sort((a, b) => a.x0 - b.x0);
    let curX = xMin;
    const addRect = (xa, xb, za, zb) => {
        const w = xb - xa, d = zb - za;
        if (w > 0.02 && d > 0.02) {
            H.addBox((xa + xb) * 0.5, yBot, (za + zb) * 0.5, w, thick, d, color, true);
        }
    };
    for (const cut of sorted) {
        if (cut.x0 > curX + 0.02) addRect(curX, cut.x0, zMin, zMax);
        if (cut.z0 > zMin + 0.02) addRect(cut.x0, cut.x1, zMin, cut.z0);
        if (cut.z1 < zMax - 0.02) addRect(cut.x0, cut.x1, cut.z1, zMax);
        curX = cut.x1;
    }
    if (xMax > curX + 0.02) addRect(curX, xMax, zMin, zMax);
}

/**
 * Build one vertical story (`yBot -> yTop`) of a stacked Glass Elevator & Switchback Stair Core.
 *  - `sideSign = -1` (West Core: `x = -33.80..-29.88, z = -6.30..-1.60`, opens South `+z` onto Boulevard)
 *  - `sideSign = +1` (East Core: `x = +29.88..+33.80, z = +1.60..+6.30`, opens North `-z` onto Boulevard)
 * Uses solid masonry base on Deck 1 (`groundSolid = true`) and clean `0.24 m` thick stringer treads
 * on Decks 2–3 (`groundSolid = false`) so stacked flights maintain `>= 3.36 m` headroom everywhere!
 */
export function addGarageSwitchbackFlight(H, sideSign, yBot, yTop, stepsPerFlight, accentCol, levelLabel, groundSolid = false) {
    const s = sideSign;
    const xInner = s * 29.88; // Inner edge facing center parking bays
    const xMid   = s * 31.80; // Center divider wall (`w = 0.16`)
    const xOuter = s * 33.80; // Outer shaft wall (`w = 0.24`)
    const xA     = s * 30.79; // Flight A center (`w = 1.82 -> 29.88..31.70`)
    const xB     = s * 32.84; // Flight B center (`w = 1.92 -> 31.88..33.80`)
    const zEntry = s * 1.60;  // Flush with Raised Central Pedestrian Boulevard edge
    const zTurn  = s * 4.68;  // `3.08 m` flight run
    const zBack  = s * 6.30;  // `1.62 m` mid-landing depth (`back wall at ±6.30..±6.54`)
    const dir    = s;
    const rise   = yTop - yBot;
    const yMid   = yBot + rise * 0.5;
    const treadD = 3.08 / stepsPerFlight;
    const stepH  = (rise * 0.5) / stepsPerFlight;
    const shaftH = rise - 0.24; // Stops strictly flush under upper deck slab (`0` overlap!)

    // Flight A: `yBot -> yMid` (from `zEntry` toward `zTurn`)
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yBot + (i + 1) * stepH;
        const cz = zEntry + dir * ((i + 0.5) * treadD);
        if (groundSolid) {
            H.addBox(xA, yBot, cz, 1.82, topY - yBot, treadD, '#d6cfc2', true);
        } else {
            H.addBox(xA, topY - 0.24, cz, 1.82, 0.24, treadD, '#d6cfc2', true);
        }
    }
    // Mid-Landing (`zTurn..zBack`)
    const zMidLand = (zTurn + zBack) * 0.5;
    H.addBox(s * 31.84, yMid - 0.24, zMidLand, 3.92, 0.24, 1.62, '#e5ded0', true);
    if (groundSolid) {
        H.addBox(s * 31.84, yBot, zMidLand, 3.88, yMid - 0.24 - yBot, 1.58, '#64748b', true);
    }

    // Center Divider Wall (`yBot..yTop-0.24`, strictly flush under upper slab!)
    const zFltMid = (zEntry + zTurn) * 0.5;
    H.addBox(xMid, yBot, zFltMid, 0.16, shaftH, 3.08, '#64748b', true);

    // Flight B: `yMid -> yTop` (from `zTurn` back to `zEntry`)
    if (groundSolid) {
        H.addBox(xB, yBot, zFltMid, 1.92, yMid - 0.24 - yBot, 3.08, '#64748b', true);
        H.addBox(xB, yMid - 0.24, zEntry - dir * 0.06, 1.92, shaftH - (yMid - 0.24 - yBot), 0.12, '#64748b', true);
    }
    for (let i = 0; i < stepsPerFlight; i++) {
        const topY = yMid + (i + 1) * stepH;
        const cz = zTurn - dir * ((i + 0.5) * treadD);
        if (groundSolid) {
            H.addBox(xB, yMid - 0.24, cz, 1.92, topY - (yMid - 0.24), treadD, '#d6cfc2', true);
        } else {
            H.addBox(xB, topY - 0.24, cz, 1.92, 0.24, treadD, '#d6cfc2', true);
        }
    }

    // Sealed Concrete Shaft Back Wall (`zBack..zBack+0.24`) & Outer Wall (`xOuter..xOuter+0.24`, disjoint!)
    H.addBox(s * 31.84, yBot, zBack + dir * 0.12, 3.92, shaftH, 0.24, '#64748b', true);
    H.addBox(xOuter + s * 0.12, yBot, (zEntry + zBack + dir * 0.24) * 0.5, 0.24, shaftH, 4.94, '#64748b', true);
    // Inner Glass Enclosure Wall (`xInner - s * 0.06`, `30 mm` clear of steps -> ZERO z-fighting & full fall protection!)
    H.addGlass(xInner - s * 0.06, yBot, (zEntry + zBack) * 0.5, 0.08, shaftH, 4.70, true, '#bae6fd');

    // Twin Side-by-Side Panoramic Glass Elevator Shafts unified right beside Stair Core (`z = s * 3.95`, facing Boulevard!)
    for (const ex of [s * 35.06, s * 37.10]) {
        const ez = s * 3.95;
        const doorZ = s * 2.76;
        H.addBox(ex, yBot, ez, 2.00, shaftH, 2.30, '#1e293b', true);
        H.addGlass(ex, yBot, doorZ, 1.38, Math.min(2.50, shaftH - 0.6), 0.08, false, '#7dd3fc');
        H.addBox(ex, yBot + Math.min(2.68, shaftH - 0.45), doorZ - s * 0.02, 1.12, 0.26, 0.08, '#0f172a', false);
        H.addBox(ex, yBot + Math.min(2.75, shaftH - 0.38), doorZ - s * 0.06, 0.72, 0.12, 0.04, accentCol, false, {
            emissive: accentCol, emissiveIntensity: 1.4
        });
    }

    const coreTitle = s < 0 ? `WEST CORE • ${levelLabel}` : `EAST CORE • ${levelLabel}`;
    H.addSign(s * 31.8, yBot + Math.min(3.05, shaftH - 0.25), zEntry - dir * 0.16, 4.8, 0.50, 0, -dir,
        coreTitle, 'STAIRS & ELEVATORS TO ALL 4 DECKS', accentCol);
}

/**
 * Build a smooth continuous sloped express vehicle ramp (`yStart -> yEnd`) using a true-slope
 * solid wedge `BufferGeometry` (zero Riemann-sum stair steps, zero under-ramp crawlspace!),
 * invisible micro-stepped colliders for silky walking/sprinting, glowing sloped lane stripe,
 * and strict disjoint upper-deck safety parapets.
 */
export function addGarageRamp(H, { xStart, xEnd, zCenter, width, yStart, yEnd, steps, accentCol, label }) {
    const dir = xEnd > xStart ? 1 : -1;
    const stepLen = Math.abs(xEnd - xStart) / steps;
    const rise = yEnd - yStart;
    const halfW = width * 0.5;
    const z0 = zCenter - halfW;
    const z1 = zCenter + halfW;

    // 1. Invisible micro-stepped physics colliders (`102/102` smooth walk & sprint climb!)
    for (let i = 0; i < steps; i++) {
        const topY = yStart + (i + 1) * (rise / steps);
        const xa = xStart + dir * (i * stepLen);
        const xb = xStart + dir * ((i + 1) * stepLen);
        H.addCollider(Math.min(xa, xb), Math.max(xa, xb), yStart, topY, z0, z1);
    }

    // 2. Single continuous true-slope solid wedge `BufferGeometry` (ZERO jagged stair steps!)
    const verts = [];
    const pushTri = (a, b, c) => {
        // Ensure outward winding automatically via `dir`
        if (dir > 0) verts.push(...a, ...b, ...c);
        else verts.push(...a, ...c, ...b);
    };
    const pushQuad = (a, b, c, d) => { pushTri(a, b, c); pushTri(a, c, d); };
    const pS0 = [xStart, yStart, z0], pS1 = [xStart, yStart, z1];
    const pE0 = [xEnd,   yEnd,   z0], pE1 = [xEnd,   yEnd,   z1];
    const pB0 = [xEnd,   yStart, z0], pB1 = [xEnd,   yStart, z1];
    // Top sloped driving deck (outward normal +Y / -dir*X)
    pushQuad(pS1, pE1, pE0, pS0);
    // Vertical high-end back wall (at xEnd)
    pushQuad(pE1, pB1, pB0, pE0);
    // North smooth triangular side wall (at z0, outward -Z)
    pushTri(pS0, pE0, pB0);
    // South smooth triangular side wall (at z1, outward +Z)
    pushTri(pS1, pB1, pE1);

    const wedgeGeo = new THREE.BufferGeometry();
    wedgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    wedgeGeo.computeVertexNormals();
    const wedgeMat = new THREE.MeshLambertMaterial({ color: '#475569' });
    const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
    const parent = (typeof H.activeParent === 'function') ? H.activeParent() : H.group;
    parent.add(wedgeMesh);

    // 3. Smooth continuous sloped glowing center guide strip (+18 mm above sloped deck!)
    const sw = 0.14;
    const yOff = 0.018;
    const stripVerts = [];
    const sA = [xStart + dir * 0.6, yStart + (0.6 / Math.abs(xEnd - xStart)) * rise + yOff, zCenter - sw];
    const sB = [xStart + dir * 0.6, yStart + (0.6 / Math.abs(xEnd - xStart)) * rise + yOff, zCenter + sw];
    const sC = [xEnd   - dir * 0.6, yEnd   - (0.6 / Math.abs(xEnd - xStart)) * rise + yOff, zCenter + sw];
    const sD = [xEnd   - dir * 0.6, yEnd   - (0.6 / Math.abs(xEnd - xStart)) * rise + yOff, zCenter - sw];
    if (dir > 0) stripVerts.push(...sB, ...sC, ...sD, ...sB, ...sD, ...sA);
    else stripVerts.push(...sB, ...sD, ...sC, ...sB, ...sA, ...sD);
    const stripGeo = new THREE.BufferGeometry();
    stripGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripVerts, 3));
    stripGeo.computeVertexNormals();
    const stripMat = new THREE.MeshLambertMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.9 });
    parent.add(new THREE.Mesh(stripGeo, stripMat));

    // Upper-Deck Safety Parapet Barriers around the 3 exposed drop-off sides of the ramp cutout
    // (`0` corner overlap! Exit end at `xEnd` stays 100% open!)
    const barH = 1.02;
    const barT = 0.24;
    const zN = zCenter - halfW - barT * 0.5;
    const zS = zCenter + halfW + barT * 0.5;
    const xDrop = xStart - dir * (barT * 0.5);
    const xLen = Math.abs(xEnd - xStart) + barT;
    const xBarMid = (xStart - dir * barT + xEnd) * 0.5;
    H.addBox(xBarMid, yEnd, zN, xLen, barH, barT, '#94a3b8', true);
    H.addBox(xBarMid, yEnd, zS, xLen, barH, barT, '#94a3b8', true);
    H.addBox(xDrop,   yEnd, zCenter, barT, barH, width, '#94a3b8', true);

    // Overhead Directional Entry Sign facing approaching drivers (`-dir` along X)
    H.addSign(xStart - dir * 0.25, yStart + 2.85, zCenter, 4.4, 0.52, -dir, 0, label, 'EXPRESS VEHICLE RAMP • ONE WAY', accentCol);
}

/**
 * Populate one complete parking deck (`yDeck`) with:
 *  - Continuous Raised Central Pedestrian Boulevard (`z = -1.6..+1.6`) + emerald edge strips + bollards
 *  - Two full North–South Painted Zebra Crosswalk Corridors (`x = ±20.0`)
 *  - Color-coded structural columns strictly on `3.0 m` painted stall divider lines (`x = -24, -12, 0, +12, +24`)
 *  - 4–6 High-Capacity Parking Rows + concrete wheel stops + parked resident/visitor EVs + EV chargers
 */
export function addGarageDeckInterior(H, {
    yDeck,
    headroom,
    xSpanBoulevard, // half-length of central boulevard (`37.2` on L1, `35.8` on L2/3/4)
    accentCol,
    hasCeilingLEDs = true,
    northOuterRow = false,
    southOuterRow = false,
    seedOffset = 0
}) {
    // 1. Overhead LED strips (covered decks L1–L3)
    if (hasCeilingLEDs) {
        const yLed = yDeck + headroom - 0.06;
        for (const lz of [-9.6, 0.0, 9.6]) {
            H.addBox(0, yLed, lz, 72.0, 0.06, 0.24, '#e0f2fe', false, { emissive: '#bae6fd', emissiveIntensity: 1.1 });
        }
    }

    // 2. Continuous `3.2 m` Raised Central Pedestrian Boulevard (`z = -1.6..+1.6`, `yDeck..yDeck+0.14`)
    H.addBox(0.0, yDeck, 0.0, xSpanBoulevard * 2, 0.14, 3.2, '#6c7788', true);
    // Glowing guidance strips along boulevard edges (clear of stair entries `|x| = 29.88..33.80`)
    H.addBox( 0.0, yDeck + 0.145, -1.52, 58.0, 0.012, 0.08, accentCol, false, { emissive: accentCol, emissiveIntensity: 0.75 });
    H.addBox( 0.0, yDeck + 0.145,  1.52, 58.0, 0.012, 0.08, accentCol, false, { emissive: accentCol, emissiveIntensity: 0.75 });
    // Protective yellow safety bollards (clear of `x = ±20.0` crosswalks & stair cores!)
    for (const bx of [-27, -16, -8, 0, 8, 16, 27]) {
        for (const bz of [-1.42, 1.42]) {
            H.addCyl(bx, yDeck + 0.14, bz, 0.08, 0.85, '#f59e0b', true, {}, 10);
        }
    }
    // Curb-Side EV Charger Pedestals along Boulevard Edges (center `2.5 m` walking spine 100% open!)
    for (const ex of [-24.0, -11.5, 11.5, 24.0]) {
        for (const ez of [-1.32, 1.32]) {
            H.addBox(ex, yDeck + 0.14, ez, 0.30, 1.36, 0.30, '#0f172a', true);
            H.addBox(ex, yDeck + 1.06, ez, 0.34, 0.20, 0.34, '#34d399', false, { emissive: '#10b981', emissiveIntensity: 1.3 });
        }
    }

    // 3. TWO NORTH–SOUTH ZEBRA CROSSWALK CORRIDORS (`x = -20.0` & `x = +20.0`)
    for (const cx of [-20.0, 20.0]) {
        for (const [z0, z1] of [[-12.2, -6.8], [6.8, 12.2]]) {
            for (let z = z0 + 0.4; z <= z1 - 0.4; z += 0.85) {
                H.addBox(cx, yDeck + 0.010, z, 2.2, 0.012, 0.36, '#f8fafc', false);
            }
        }
        H.addBox(cx, yDeck + 0.008,  -4.1, 2.6, 0.014, 4.9, '#7d8a99', false);
        H.addBox(cx, yDeck + 0.008,   4.1, 2.6, 0.014, 4.9, '#7d8a99', false);
        H.addBox(cx, yDeck + 0.008, -15.1, 2.6, 0.014, 4.9, '#7d8a99', false);
        H.addBox(cx, yDeck + 0.008,  15.1, 2.6, 0.014, 4.9, '#7d8a99', false);
    }

    // 4. COLOR-CODED STRUCTURAL COLUMNS STRICTLY ON PAINTED `3.0 m` STALL DIVIDERS (`-24, -12, 0, +12, +24`)
    if (headroom > 0) {
        for (const cx of [-24.0, -12.0, 0.0, 12.0, 24.0]) {
            for (const cz of [-15.1, 15.1]) {
                H.addBox(cx, yDeck, cz, 0.54, headroom, 0.54, '#64748b', true);
                H.addBox(cx, yDeck + 1.35, cz, 0.58, 0.28, 0.58, accentCol, false, { emissive: accentCol, emissiveIntensity: 0.5 });
            }
        }
    }

    // 5. HIGH-CAPACITY PARKING ROWS (`3.0 m` wide stalls, ~`72–96` stalls per deck!)
    const carPalette = ['#38bdf8', '#e2e8f0', '#f59e0b', '#94a3b8', '#ef4444', '#10b981', '#6366f1', '#cbd5e1'];
    let carIdx = seedOffset;
    const addRow = (xSegs, zCenter, depth, zStop, fillMask) => {
        for (const [xStart, xEnd] of xSegs) {
            const stallW = 3.0;
            const count = Math.floor((xEnd - xStart) / stallW);
            for (let i = 0; i <= count; i++) {
                H.addBox(xStart + i * stallW, yDeck + 0.008, zCenter, 0.10, 0.012, depth, '#e2e8f0', false);
            }
            H.addBox(xStart + (count * stallW) * 0.5, yDeck, zStop, count * stallW, 0.13, 0.20, '#94a3b8', true);
            for (let i = 0; i < count; i++) {
                if ((i + carIdx) % fillMask === 0) {
                    const cx = xStart + (i + 0.5) * stallW;
                    const col = carPalette[carIdx % carPalette.length];
                    H.addBox(cx, yDeck + 0.14, zCenter, 1.88, 0.68, 4.10, col, true);
                    H.addBox(cx, yDeck + 0.82, zCenter, 1.54, 0.46, 2.00, '#0f172a', false);
                }
                carIdx++;
            }
        }
    };

    // Inner Boulevard Rows (`z = ±4.1`, split around `x = ±20.0` Crosswalks & clear of `±29.88` Stair Cores -> 32 stalls!)
    const innerSegs = [[-28.0, -22.0], [-18.0, 18.0], [22.0, 28.0]];
    addRow(innerSegs, -4.1, 4.9, -1.85, 2);
    addRow(innerSegs,  4.1, 4.9,  1.85, 2);

    // Mid-Outer Rows (`z = ±15.1`, split around `x = ±20.0` Crosswalks -> columns `±24, ±12, 0` sit strictly on painted stall lines!)
    const midSegs = [[-33.0, -24.0], [-18.0, 18.0], [24.0, 33.0]];
    addRow(midSegs, -15.1, 4.9, -17.35, 3);
    addRow(midSegs,  15.1, 4.9,  17.35, 3);

    // Optional Outer Perimeter Wall Rows (where no express ramp sits on that edge -> +20 stalls!)
    if (northOuterRow) addRow([[-30.0, 30.0]], -22.9, 4.8, -25.1, 3);
    if (southOuterRow) addRow([[-30.0, 30.0]],  22.9, 4.8,  25.1, 3);
}
