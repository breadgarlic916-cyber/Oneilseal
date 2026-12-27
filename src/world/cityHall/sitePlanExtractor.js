/**
 * File: src/world/cityHall/sitePlanExtractor.js
 * True 2D Architectural Exterior Site Plan Extractor
 *
 * Combines real exterior geometry captured by `blueprintExtractor.js` (`planLedger` terraces,
 * stairs, ramps, balustrades, portico columns, planters, benches, obelisks, loading docks,
 * exterior walls, windows, and doors) with each building's exact city parcel layout (lot lines,
 * street frontage, sidewalks, plazas, reflecting pools, parking lots, driveways, trees & lamps)
 * so City Hall displays accurate, measurable 2D Exterior Site Plans for every structure!
 */

import { CITY_GRID } from '../cityPlan.js';
import { isHouseForSale, ownsBuilding, getBuildingKey } from '../ownership.js';

/**
 * Build a complete 2D CAD Exterior Site Plan slice (`isSitePlan: true`) for any building,
 * fully compatible with `planRenderer.js` (pan, zoom, 1:1 Player/Hoverbike hitbox probe & ruler).
 */
export function buildBuildingSitePlan(bpData, floorDef, totalFloors) {
    const { bldg, ledger, xSign } = bpData;
    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;

    // Canonical (ux, uz) -> 2D blueprint meters (Front Entrance / Street at BOTTOM = +py)
    const mapX = (ux) => ux * xSign;
    const mapY = (uz) => uz;
    // City-block relative (dx, dy from bldg center) -> blueprint meters (always right-handed!)
    const f = bldg.facing || 1;
    const mapCityRel = (dx, dy) => ({ x: dx * f, y: dy * f });

    const groundZones = []; // { kind: 'turf'|'plaza'|'asphalt'|'sidewalk'|'street'|'water'|'concrete'|'dock_zone', cx, cy, w, d, r? }
    const siteLines = [];   // { kind: 'lot'|'stall'|'lane'|'bay'|'curb'|'medallion', x0, y0, x1, y1, cx?, cy?, r? }
    const siteTrees = [];   // { cx, cy, r }
    const siteLamps = [];   // { cx, cy }
    const slabs = [];
    const walls = [];
    const windows = [];
    const archways = [];
    const doors = [];
    const curtainWalls = [];
    const glassRails = [];
    const stairs = [];
    const ramps = [];
    const columns = [];
    const fixtures = [];
    const annotations = [];
    const colliders = [];

    let minX = -hw - 6;
    let maxX = hw + 6;
    let minY = -hd - 6;
    let maxY = hd + 6;
    const expandBounds = (x0, x1, y0, y1) => {
        if (x0 < minX) minX = x0;
        if (x1 > maxX) maxX = x1;
        if (y0 < minY) minY = y0;
        if (y1 > maxY) maxY = y1;
    };

    const addRectZone = (kind, cx, cy, w, d) => {
        groundZones.push({ kind, cx, cy, w, d });
        expandBounds(cx - w * 0.5, cx + w * 0.5, cy - d * 0.5, cy + d * 0.5);
    };

    const addLotOutline = (cx, cy, w, d) => {
        const x0 = cx - w * 0.5;
        const x1 = cx + w * 0.5;
        const y0 = cy - d * 0.5;
        const y1 = cy + d * 0.5;
        siteLines.push(
            { kind: 'lot', x0, y0, x1, y1: y0 },
            { kind: 'lot', x0: x1, y0, x1, y1 },
            { kind: 'lot', x0: x1, y0: y1, x1: x0, y1 },
            { kind: 'lot', x0, y0: y1, x1: x0, y1: y0 }
        );
        expandBounds(x0 - 2, x1 + 2, y0 - 2, y1 + 2);
    };

    // Detect exterior cut height (lowest floor + 1.45 m) for capturing the building's true exterior footprint
    const baseY = bldg.type === 'city_hall'
        ? (bldg.terraceH || 1.20) + 0.20
        : bldg.type === 'library'
            ? (bldg.terraceH || 0.80) + 0.20
            : bldg.type === 'tower'
                ? 0.34
                : bldg.type === 'house'
                    ? 0.26
                    : 0.28;
    const extCutY = baseY + 1.45;
    const isInsideMainBody = (ux, uz, pad = 0.45) =>
        Math.abs(ux) < hw - pad && Math.abs(uz) < hd - pad;

    /* ========================================================================
     * 1. ARCHETYPE-SPECIFIC PARCEL, STREETS, HARDSCAPE, POOLS & PARKING LAYOUT
     * ======================================================================== */
    const bw = CITY_GRID.BW; // 90 m
    const bh = CITY_GRID.BH; // 114 m

    if (bldg.type === 'city_hall') {
        // City Hall sits at `bldgY = by + sgn * 12`, `facing = -sgn`, so block center `(bx, by)` is at `uz = +12`!
        const blkCY = 12.0;
        addRectZone('street', 0, blkCY + bh * 0.5 + 4.5, bw + 14, 9.0);
        addRectZone('street', 0, blkCY - bh * 0.5 - 4.5, bw + 14, 9.0);
        addRectZone('sidewalk', 0, blkCY, bw, bh);
        addRectZone('turf', 0, blkCY, bw - 6, bh - 6);
        addRectZone('plaza', 0, blkCY, 72, bh - 12);
        // Grand central boulevard approach walkway
        addRectZone('plaza', 0, blkCY + bh * 0.5 - 12.5, 22, 25);
        addLotOutline(0, blkCY, bw, bh);

        // Twin Symmetrical Forecourt Reflecting Pools (`uz = +45 .. +59`, `ux = ±21`)
        for (const side of [-1, 1]) {
            const px = mapX(side * 21.0);
            const py = 52.0; // `by - sgn * 40` -> relative to bldgY (`by + sgn * 12`), uz = +52!
            addRectZone('concrete', px, py, 17.6, 15.6);
            addRectZone('water', px, py, 16.0, 14.0);
            colliders.push({ kind: 'box', cx: px, cy: py, hw: 8.4, hd: 7.4, label: 'Reflecting Pool' });
            annotations.push({ cx: px, cy: py, label: 'REFLECTING', sub: 'POOL' });
        }
        // Central Forecourt Medallion
        groundZones.push({ kind: 'concrete', cx: 0, cy: 52.0, r: 5.6 });
        siteLines.push({ kind: 'medallion', cx: 0, cy: 52.0, r: 4.2 });

        // Perimeter Civic Plaza lamps matching `cityBlocks/cityHall.js`
        for (const [lx, ly] of [[-30, 63], [-11, 63], [11, 63], [30, 63], [-36, -34], [36, -34]]) {
            siteLamps.push({ cx: mapX(lx), cy: ly });
        }

        annotations.push(
            { cx: 0, cy: 0, label: 'CITY HALL', sub: '2-STORY • +1.40m' },
            { cx: 0, cy: 28.0, label: 'CIVIC TERRACE', sub: 'ELEV +1.20m' },
            { cx: 0, cy: 33.4, label: 'GRAND STAIRS', sub: '+0.00m → +1.20m' },
            { cx: mapX(-15.6), cy: 32.2, label: 'ADA RAMP' },
            { cx: mapX(15.6), cy: 32.2, label: 'ADA RAMP' },
            { cx: 0, cy: -27.2, label: 'REAR STAIRS' },
            { cx: 0, cy: 52.0, label: 'FORECOURT', sub: 'ELEV +0.00m' },
            { cx: 0, cy: blkCY + bh * 0.5 + 4.5, label: 'CIVIC BOULEVARD (STREET)' }
        );
    } else if (bldg.type === 'library') {
        // Library sits at `bldgY = by + sgn * 10`, `facing = -sgn`, so block center `(bx, by)` is at `uz = +10`
        const blkCY = 10.0;
        addRectZone('street', 0, blkCY + bh * 0.5 + 4.5, bw + 14, 9.0);
        addRectZone('street', 0, blkCY - bh * 0.5 - 4.5, bw + 14, 9.0);
        addRectZone('sidewalk', 0, blkCY, bw, bh);
        addRectZone('turf', 0, blkCY, bw - 6, bh - 6);
        addRectZone('plaza', 0, blkCY, 68, bh - 12);
        // Central sandstone promenade leading straight to the grand front stairs
        addRectZone('plaza', 0, blkCY + bh * 0.5 - 12.5, 20, 25);
        addLotOutline(0, blkCY, bw, bh);

        // Twin symmetrical Reading Garden botanical beds (`uz = +49`, `ux = ±20.5`)
        for (const side of [-1, 1]) {
            const px = mapX(side * 20.5);
            const py = 49.0;
            addRectZone('concrete', px, py, 17.6, 15.6);
            addRectZone('turf', px, py, 16.0, 14.0);
            groundZones.push({ kind: 'plaza', cx: px, cy: py, r: 3.4 });
            annotations.push({ cx: px, cy: py, label: 'READING', sub: 'GARDEN' });
        }
        // Central Forecourt Medallion
        groundZones.push({ kind: 'concrete', cx: 0, cy: 49.0, r: 5.2 });
        siteLines.push({ kind: 'medallion', cx: 0, cy: 49.0, r: 3.9 });

        // Perimeter garden lamps matching `cityBlocks/library.js`
        for (const [lx, ly] of [[-30, 60], [-11, 60], [11, 60], [30, 60], [-35, -35], [35, -35]]) {
            siteLamps.push({ cx: mapX(lx), cy: ly });
        }

        annotations.push(
            { cx: 0, cy: 0, label: 'CENTRAL LIBRARY', sub: '3-STORY • +1.00m' },
            { cx: 0, cy: 27.2, label: 'READING TERRACE', sub: 'ELEV +0.80m' },
            { cx: 0, cy: 31.25, label: 'GRAND STAIRS', sub: '+0.00m → +0.80m' },
            { cx: mapX(-13.45), cy: 30.65, label: 'ADA RAMP' },
            { cx: mapX(13.45), cy: 30.65, label: 'ADA RAMP' },
            { cx: 0, cy: -27.85, label: 'REAR STAIRS' },
            { cx: 0, cy: 49.0, label: 'GARDEN COURT', sub: 'ELEV +0.00m' },
            { cx: 0, cy: blkCY + bh * 0.5 + 4.5, label: 'CIVIC AVENUE (STREET)' }
        );
    } else if (bldg.type === 'shopping_mall') {
        const superBW = 194;
        // Mall sits at `bldgY = cy - sgn * 11`, `facing = -sgn`, so super-plot center is at `uz = -11`!
        const blkCY = -11.0;
        addRectZone('street', 0, blkCY + bh * 0.5 + 5.0, superBW + 12, 10.0);
        addRectZone('street', 0, blkCY - bh * 0.5 - 4.5, superBW + 12, 9.0);
        addRectZone('sidewalk', 0, blkCY, superBW, bh);
        addRectZone('asphalt', 0, blkCY, superBW - 4, bh - 4);
        addRectZone('plaza', 0, blkCY + 49.0, 84, 12);
        addRectZone('concrete', 0, blkCY - 38.1, 60, 27);
        addRectZone('dock_zone', 0, blkCY - 36.7, 48, 23);
        addLotOutline(0, blkCY, superBW, bh);

        // West & East Customer Parking Court Stall Markings
        for (const side of [-1, 1]) {
            const wx = mapX(side * 58);
            addRectZone('plaza', wx, 26.8, 12, 8);
            for (const rowOff of [-22, -6, 10]) {
                const ry = blkCY - rowOff;
                siteLines.push({ kind: 'stall', x0: mapX(side * 58), y0: ry, x1: mapX(side * 90), y1: ry });
                for (let k = 0; k < 7; k++) {
                    const px = mapX(side * (59 + k * 4.8));
                    siteLines.push({ kind: 'stall', x0: px, y0: ry - 4.2, x1: px, y1: ry + 4.2 });
                }
            }
        }
        // 3 Semi-Trailer Bay Guide Stripes in Rear Freight Yard
        for (const dx of [-16, 0, 16]) {
            for (const s of [-2.1, 2.1]) {
                const bx = mapX(dx + s);
                siteLines.push({ kind: 'bay', x0: bx, y0: blkCY - 47.4, x1: bx, y1: blkCY - 25.2 });
            }
        }
        annotations.push(
            { cx: 0, cy: 0, label: 'SOLSTICE GALLERIA', sub: '2-STORY MALL • 104m × 64m' },
            { cx: 0, cy: blkCY + 49.0, label: 'GRAND BOULEVARD PLAZA' },
            { cx: mapX(-74), cy: blkCY, label: 'WEST PARKING' },
            { cx: mapX(74), cy: blkCY, label: 'EAST PARKING' },
            { cx: 0, cy: blkCY - 39.5, label: '3-BAY SEMI FREIGHT YARD' },
            { cx: 0, cy: blkCY + bh * 0.5 + 5.0, label: 'MAIN BOULEVARD' }
        );
    } else if (bldg.type === 'supermarket') {
        // Supermarket sits at `bldgY = by - sgn * 8`, `facing = -sgn`, so block center is at `uz = -8`!
        const blkCY = -8.0;
        addRectZone('street', 0, blkCY + bh * 0.5 + 5.0, bw + 12, 10.0);
        addRectZone('street', 0, blkCY - bh * 0.5 - 4.5, bw + 12, 9.0);
        addRectZone('sidewalk', 0, blkCY, bw, bh);
        addRectZone('asphalt', 0, blkCY, bw - 4, bh - 4);
        addRectZone('concrete', 0, blkCY - 28.6, 30, 24);
        addRectZone('dock_zone', 0, blkCY - 28.2, 23, 22);
        addLotOutline(0, blkCY, bw, bh);

        // Front Customer Parking Stalls
        for (let px = -30; px <= 24; px += 4.5) {
            if (Math.abs(px) < 9.5) continue;
            const sx = mapX(px);
            siteLines.push({ kind: 'stall', x0: sx, y0: blkCY + 41, x1: sx, y1: blkCY + 48 });
        }
        // Rear 2-Bay Trailer Guide Lines
        for (const dx of [-5.5, 5.5]) {
            for (const s of [-2.1, 2.1]) {
                const bx = mapX(dx + s);
                siteLines.push({ kind: 'bay', x0: bx, y0: blkCY - 38.5, x1: bx, y1: blkCY - 17.2 });
            }
        }
        annotations.push(
            { cx: 0, cy: 0, label: bldg.label.toUpperCase(), sub: '64m × 42m' },
            { cx: 0, cy: blkCY + 44, label: 'CUSTOMER PARKING LOT' },
            { cx: 0, cy: blkCY - 30, label: '2-BAY RECEIVING YARD' },
            { cx: 0, cy: blkCY + bh * 0.5 + 5.0, label: 'MAIN BOULEVARD' }
        );
    } else if (bldg.type === 'moving_storage') {
        // Storage sits at `bldgY = by + sgn * 16`, `facing = -sgn`, so block center is at `uz = +16`!
        const blkCY = 16.0;
        addRectZone('street', 0, blkCY + bh * 0.5 + 5.0, bw + 12, 10.0);
        addRectZone('sidewalk', 0, blkCY, bw, bh);
        addRectZone('asphalt', 0, blkCY, bw - 4, bh - 4);
        addRectZone('concrete', mapX(22), blkCY + 21, 22, 22);
        addRectZone('dock_zone', mapX(22), blkCY + 21, 20, 20);
        addLotOutline(0, blkCY, bw, bh);

        for (let px = -34; px <= -14; px += 4.5) {
            const sx = mapX(px);
            siteLines.push({ kind: 'stall', x0: sx, y0: blkCY + 38, x1: sx, y1: blkCY + 46 });
        }
        annotations.push(
            { cx: 0, cy: 0, label: 'ORBITAL VAULT', sub: '3-STORY STORAGE • 66m × 48m' },
            { cx: mapX(-24), cy: blkCY + 42, label: 'CUSTOMER PARKING' },
            { cx: mapX(22), cy: blkCY + 21, label: 'MOVING VAN BAY' },
            { cx: 0, cy: blkCY + bh * 0.5 + 5.0, label: 'MAIN BOULEVARD' }
        );
    } else if (bldg.type === 'house') {
        const hasGarage = Boolean(bldg.garage);
        const gW = hasGarage ? (bldg.garage.w || 3.70) : 0;
        const gFrontZ = hasGarage ? (hd + (bldg.garage.frontProud || 0.30)) : hd;
        const lotW = 16.2;
        const lotD = 48.0;
        // Center lot cleanly on the house + attached garage footprint
        const lotCX = mapX(hasGarage ? gW * 0.5 : 0);
        const frontCurbY = hd + 14.5;
        const rearEdgeY = frontCurbY - lotD;
        const lotCY = (frontCurbY + rearEdgeY) * 0.5;

        addRectZone('street', lotCX, frontCurbY + 4.5, lotW + 6, 9.0);
        addRectZone('sidewalk', lotCX, frontCurbY - 1.75, lotW + 6, 3.5);
        addRectZone('turf', lotCX, lotCY - 1.75, lotW, lotD - 3.5);
        addLotOutline(lotCX, lotCY, lotW, lotD);

        if (hasGarage) {
            const drvX = mapX(hw + gW * 0.5);
            const drvLen = Math.max(4.0, (frontCurbY - 3.5) - gFrontZ);
            addRectZone('concrete', drvX, gFrontZ + drvLen * 0.5, 3.8, drvLen);
            addRectZone('concrete', drvX, frontCurbY - 1.75, 4.4, 3.5);
            // Front porch walkway linking porch to driveway
            const walkY = hd + 3.0;
            addRectZone('plaza', 0, hd + 2.55, 1.24, 1.1);
            addRectZone('plaza', (0 + drvX) * 0.5, walkY, Math.abs(drvX) + 1.24, 1.24);
            annotations.push({ cx: drvX, cy: gFrontZ + drvLen * 0.5, label: 'DRIVEWAY' });
        }

        // Front-yard Real Estate Sign (if For Sale or Owned)
        if (isHouseForSale(bldg) || ownsBuilding(getBuildingKey(bldg))) {
            const signX = mapX(-3.05);
            const signY = hd + 3.65;
            fixtures.push({ kind: 'box', cx: signX, cy: signY, w: 1.1, d: 0.35, collide: false });
            annotations.push({
                cx: signX,
                cy: signY + 1.35,
                label: ownsBuilding(getBuildingKey(bldg)) ? 'OWNED SIGN' : 'FOR SALE'
            });
        }
        siteTrees.push({ cx: mapX(-2.2), cy: hd + 7.2, r: 2.3 });
        annotations.push(
            { cx: 0, cy: 0, label: bldg.label.toUpperCase(), sub: `${bldg.floors}F RESIDENCE` },
            { cx: lotCX, cy: frontCurbY + 4.5, label: 'RESIDENTIAL STREET' }
        );
    } else {
        // Apartment or High-Rise Tower parcel
        const padSide = bldg.type === 'tower' ? 6.0 : 5.0;
        const frontPad = bldg.type === 'tower' ? 11.0 : 9.5;
        const rearPad = 7.5;
        const lotW = bldg.w + padSide * 2;
        const lotD = bldg.d + frontPad + rearPad;
        const lotCY = (frontPad - rearPad) * 0.5;
        const frontCurbY = hd + frontPad;

        addRectZone('street', 0, frontCurbY + 4.5, lotW + 8, 9.0);
        addRectZone('sidewalk', 0, frontCurbY - 1.75, lotW + 8, 3.5);
        addRectZone('plaza', 0, lotCY, lotW, lotD);
        addLotOutline(0, lotCY, lotW, lotD);

        if (bldg.type === 'apartment') {
            siteTrees.push({ cx: -hw * 0.65, cy: hd + 4.8, r: 2.0 }, { cx: hw * 0.65, cy: hd + 4.8, r: 2.0 });
        }
        annotations.push(
            { cx: 0, cy: 0, label: (bldg.label || bldg.type).toUpperCase(), sub: `${bldg.floors || 1} FLOORS • ${Math.round(bldg.w)}m × ${Math.round(bldg.d)}m` },
            { cx: 0, cy: frontCurbY + 4.5, label: bldg.type === 'tower' ? 'DOWNTOWN AVENUE' : 'FRONT STREET' }
        );
    }

    /* ========================================================================
     * 2. EXTRACT REAL EXTERIOR ARCHITECTURE FROM `bpData.ledger`
     * ======================================================================== */
    // 2A. Exterior Slabs (Terraces, Porticos, Porches, Ramp Landings, Loading Docks)
    for (let i = 0; i < ledger.slabs.length; i++) {
        const s = ledger.slabs[i];
        // Include ground/terrace/dock level slabs (`yTop <= baseY + 0.35`)
        if (s.yTop > baseY + 0.35 || s.thickness < 0.06) continue;
        const cx = mapX(s.ux);
        const cy = mapY(s.uz);
        slabs.push({ cx, cy, w: s.sx, d: s.sz, style: s.style, isOverlay: false });
        expandBounds(cx - s.sx * 0.5, cx + s.sx * 0.5, cy - s.sz * 0.5, cy + s.sz * 0.5);
    }

    // 2B. Exterior Staircases & ADA Ramps (outside the main building walls!)
    for (let i = 0; i < ledger.stairs.length; i++) {
        const st = ledger.stairs[i];
        const midX = st.axis === 'z' ? st.ux : (st.uxStart + st.uxEnd) * 0.5;
        const midZ = st.axis === 'z' ? (st.uzStart + st.uzEnd) * 0.5 : st.uz;
        if (isInsideMainBody(midX, midZ, 0.25)) continue;

        if (st.axis === 'z') {
            const cx = mapX(st.ux);
            const yA = mapY(st.uzStart);
            const yB = mapY(st.uzEnd);
            stairs.push({
                axis: 'z',
                x0: cx - st.width * 0.5,
                x1: cx + st.width * 0.5,
                y0: Math.min(yA, yB),
                y1: Math.max(yA, yB),
                fromY: yA,
                toY: yB,
                dirTag: 'UP'
            });
        } else {
            const cy = mapY(st.uz);
            const xA = mapX(st.uxStart);
            const xB = mapX(st.uxEnd);
            stairs.push({
                axis: 'x',
                x0: Math.min(xA, xB),
                x1: Math.max(xA, xB),
                y0: cy - st.width * 0.5,
                y1: cy + st.width * 0.5,
                fromX: xA,
                toX: xB,
                dirTag: 'UP'
            });
        }
    }

    for (let i = 0; i < ledger.ramps.length; i++) {
        const rp = ledger.ramps[i];
        const midX = (rp.uxStart + rp.uxEnd) * 0.5;
        if (isInsideMainBody(midX, rp.uz, 0.25)) continue;
        const cy = mapY(rp.uz);
        const xA = mapX(rp.uxStart);
        const xB = mapX(rp.uxEnd);
        ramps.push({
            x0: Math.min(xA, xB),
            x1: Math.max(xA, xB),
            y0: cy - rp.width * 0.5,
            y1: cy + rp.width * 0.5,
            fromX: xA,
            toX: xB
        });
    }

    // 2C. Exterior Glass Balustrades & Terrace Railings
    for (let i = 0; i < ledger.glassRails.length; i++) {
        const gr = ledger.glassRails[i];
        if (gr.y0 > baseY + 0.55 || isInsideMainBody(gr.ux, gr.uz, 0.25)) continue;
        const cx = mapX(gr.ux);
        const cy = mapY(gr.uz);
        glassRails.push({ cx, cy, w: gr.sx, d: gr.sz });
        if (gr.collide) {
            colliders.push({ kind: 'box', cx, cy, hw: gr.sx * 0.5, hd: gr.sz * 0.5, label: 'Terrace Balustrade' });
        }
    }

    // 2D. Exterior Building Shell Walls, Windows, Curtain Walls & Exterior Doors
    for (let i = 0; i < ledger.doors.length; i++) {
        const d = ledger.doors[i];
        if (!d.isExterior || Math.abs(d.y0 - baseY) > 0.75) continue;
        doors.push({ ...d, cx: mapX(d.ux), cy: mapY(d.uz) });
    }

    for (let i = 0; i < ledger.walls.length; i++) {
        const w = ledger.walls[i];
        if (w.y0 > extCutY || w.y1 < extCutY) continue;
        const midX = (w.x0 + w.x1) * 0.5;
        const midZ = (w.z0 + w.z1) * 0.5;
        // Keep perimeter walls (including attached house garage walls!), skip deep interior partitions
        const onPerimeter =
            !isInsideMainBody(midX, midZ, 0.65) ||
            (bldg.type === 'house' && bldg.garage && midX > hw - 0.5);
        if (!onPerimeter) continue;

        const ax = mapX(w.x0);
        const bx = mapX(w.x1);
        const ay = mapY(w.z0);
        const by = mapY(w.z1);
        walls.push({ x0: ax, y0: ay, x1: bx, y1: by, thick: w.thick, alongX: w.alongX });

        const cx = (ax + bx) * 0.5;
        const cy = (ay + by) * 0.5;
        const chw = w.alongX ? Math.abs(bx - ax) * 0.5 : w.thick * 0.5;
        const chd = w.alongX ? w.thick * 0.5 : Math.abs(by - ay) * 0.5;
        colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Exterior Wall' });
    }

    for (let i = 0; i < ledger.openings.length; i++) {
        const op = ledger.openings[i];
        if (!op.glass || op.wallY0 > extCutY || op.wallY1 < extCutY) continue;
        if (isInsideMainBody(op.ux, op.uz, 0.65)) continue;
        const ax = mapX(op.x0);
        const bx = mapX(op.x1);
        const ay = mapY(op.z0);
        const by = mapY(op.z1);
        windows.push({ x0: ax, y0: ay, x1: bx, y1: by, thick: op.thick, alongX: op.alongX });
        const cx = (ax + bx) * 0.5;
        const cy = (ay + by) * 0.5;
        const chw = op.alongX ? Math.abs(bx - ax) * 0.5 : op.thick * 0.5;
        const chd = op.alongX ? op.thick * 0.5 : Math.abs(by - ay) * 0.5;
        colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Exterior Window' });
    }

    for (let i = 0; i < ledger.curtainWalls.length; i++) {
        const cw = ledger.curtainWalls[i];
        if (cw.y0 > extCutY || cw.y1 < extCutY) continue;
        const cx = mapX(cw.ux);
        const cy = mapY(cw.uz);
        const chw = cw.alongX ? cw.width * 0.5 : 0.14;
        const chd = cw.alongX ? 0.14 : cw.width * 0.5;
        curtainWalls.push({
            x0: cw.alongX ? cx - chw : cx,
            y0: cw.alongX ? cy : cy - chd,
            x1: cw.alongX ? cx + chw : cx,
            y1: cw.alongX ? cy : cy + chd,
            alongX: cw.alongX,
            paneCols: cw.paneCols
        });
        colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Curtain Wall' });
    }

    // 2E. Exterior Columns, Planters, Benches, Obelisks, Bollards, Cheek Walls & Dock Bumpers
    for (let i = 0; i < ledger.fixtures.length; i++) {
        const fx = ledger.fixtures[i];
        if (isInsideMainBody(fx.ux, fx.uz, 0.25)) continue;
        // Ignore high roof signs, canopies & sky fascia far above ground/terrace walking level
        if (fx.y0 > baseY + 2.6) continue;
        // Ignore thin decorative side trim strips on terrace plinths
        if (!fx.collide && (fx.sx > 30 || fx.sz > 30)) continue;

        const cx = mapX(fx.ux);
        const cy = mapY(fx.uz);
        const isTallCol = fx.sy >= 2.2 && fx.y0 <= baseY + 1.2;

        if (isTallCol && fx.collide) {
            columns.push({
                kind: fx.kind,
                cx, cy,
                w: fx.sx || (fx.r * 2),
                d: fx.sz || (fx.r * 2),
                r: fx.r || 0
            });
            colliders.push(
                fx.kind === 'cyl'
                    ? { kind: 'cyl', cx, cy, r: fx.r, label: 'Exterior Column / Mast' }
                    : { kind: 'box', cx, cy, hw: fx.sx * 0.5, hd: fx.sz * 0.5, label: 'Exterior Column' }
            );
        } else {
            // Ornamental planter tree canopies render cleanly as site trees!
            if (fx.kind === 'cyl' && !fx.collide && fx.col && fx.col.startsWith('#3d')) {
                siteTrees.push({ cx, cy, r: fx.r });
                continue;
            }
            if (!fx.collide && fx.y0 > baseY + 1.6) continue;
            fixtures.push({
                kind: fx.kind,
                cx, cy,
                w: fx.sx || (fx.r * 2),
                d: fx.sz || (fx.r * 2),
                r: fx.r || 0,
                col: fx.col,
                collide: fx.collide,
                isLowFloorDeco: !fx.collide && fx.sy <= 0.12
            });
            if (fx.collide) {
                colliders.push(
                    fx.kind === 'cyl'
                        ? { kind: 'cyl', cx, cy, r: fx.r, label: 'Site Feature' }
                        : { kind: 'box', cx, cy, hw: fx.sx * 0.5, hd: fx.sz * 0.5, label: 'Exterior Structure' }
                );
            }
        }
    }

    // Add tree trunk colliders
    for (let i = 0; i < siteTrees.length; i++) {
        colliders.push({ kind: 'cyl', cx: siteTrees[i].cx, cy: siteTrees[i].cy, r: 0.42, label: 'Tree Trunk' });
    }

    // Building footprint hatch rectangle (helps immediately distinguish the building mass from open exterior grounds!)
    const buildingFootprints = [{ cx: 0, cy: 0, w: bldg.w, d: bldg.d }];
    if (bldg.type === 'house' && bldg.garage) {
        const gW = bldg.garage.w || 3.70;
        const gD = bldg.garage.d || 6.50;
        const gFront = hd + (bldg.garage.frontProud || 0.30);
        buildingFootprints.push({ cx: mapX(hw + gW * 0.5), cy: gFront - gD * 0.5, w: gW, d: gD });
    }

    return {
        isSitePlan: true,
        floorDef,
        floorIdx: 0,
        totalFloors,
        bounds: { minX, maxX, minY, maxY, w: maxX - minX, d: maxY - minY },
        groundZones,
        siteLines,
        siteTrees,
        siteLamps,
        buildingFootprints,
        slabs,
        walls,
        windows,
        archways,
        doors,
        curtainWalls,
        glassRails,
        stairs,
        ramps,
        elevators: [],
        columns,
        fixtures,
        annotations,
        colliders
    };
}