/**
 * File: src/world/cityStyles/masterPlanner/terraceStructures.js
 * Stage 4: 3D Engineered Inter-Tier Retaining Walls, Upper Overlook Promenade Decks,
 * Monumental Walkable Pedestrian Staircases, Flanking ADA Switchback Ramps & Vehicle Ramp Cheeks
 *
 * Uses `cityTerrace.js`'s single-instanced `pushBox` + `boxCols` + `lamps` pipeline so the entire
 * city's multi-tier masonry engineering renders in ONE draw call with full player collision!
 */

import { CITY_LAWS } from './laws.js';

/**
 * Emit all 3D retaining walls, solid overlook promenade decks, pedestrian staircases, ADA ramps,
 * and vehicle ramp cheek/wing walls for a Master-Terrace city `c`.
 */
export function buildCitySteppedTerraces(c, baseH, pushBox, boxCols, lamps) {
    const walls = c.terraceWalls || [];
    const ramps = c.terraceRamps || [];
    const stairs = c.terraceStairs || [];
    if (!walls.length && !ramps.length && !stairs.length) return;

    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const toWorld = (lx, ly) => [c.sc + lx * ca - ly * sa, c.zc + lx * sa + ly * ca];

    // Architectural sandstone & architectural-concrete palette
    const WALL_BASE_COL = '#64748b';
    const WALL_BODY_COL = '#cfc7b8';
    const PILASTER_COL  = '#b8afa0';
    const DECK_COL      = '#d6cfc0';
    const PARAPET_COL   = '#e2dcd0';
    const CAP_COL       = '#475569';
    const STAIR_COL     = '#d8d0c0';
    const LANTERN_COL   = '#f59e0b';

    /* ========================================================================
     * 1. BUTTRESSED RETAINING WALLS + UPPER OVERLOOK PROMENADE DECKS + PARAPETS
     * ======================================================================== */
    for (let wi = 0; wi < walls.length; wi++) {
        const w = walls[wi];
        const dx = w.bx - w.ax;
        const dy = w.by - w.ay;
        const totalLen = Math.hypot(dx, dy);
        if (totalLen < 2.0) continue;

        const tx = dx / totalLen;
        const ty = dy / totalLen;
        const head = c.a + Math.atan2(ty, tx);
        // Inward normal pointing onto the upper terrace plateau (opposite of outward normal)
        const inX = -w.nxOut;
        const inY = -w.nyOut;

        const yLow = baseH + w.lowerH;
        const yHigh = baseH + w.upperH;
        const wallH = (yHigh + 0.14) - (yLow - 1.20);

        // Segment into clean ~12 m bays so curved terrace arcs stay tight to the cylinder surface
        const nSegs = Math.max(1, Math.ceil(totalLen / 12.0));
        const segLen = totalLen / nSegs;

        for (let s = 0; s < nSegs; s++) {
            const fMid = (s + 0.5) / nSegs;
            const mx = w.ax + dx * fMid;
            const my = w.ay + dy * fMid;

            // Main full-height vertical Retaining Wall seated right along the scarp face (`0..1.4 m` inward)
            const [wS, wZ] = toWorld(mx + inX * 0.70, my + inY * 0.70);
            pushBox(wS, wZ, segLen + 0.45, wallH, 1.45, yLow - 1.20, head, WALL_BODY_COL, true);

            // Lower recessed plinth course at toe for clean visual grounding
            const [bS, bZ] = toWorld(mx + inX * 0.55, my + inY * 0.55);
            pushBox(bS, bZ, segLen + 0.48, 0.85, 1.70, yLow - 0.35, head, WALL_BASE_COL, false);

            // Solid 14.6 m-wide Upper Overlook Promenade Deck (`d = 0..14.6 m`) completely sealing the
            // hidden `d = 7.2 m` analytical terrain step and meeting the upper road curb at `d = 14.5 m` flush!
            const deckW = CITY_LAWS.PROMENADE_DECK_W; // 14.6 m
            const [dS, dZ] = toWorld(mx + inX * (deckW * 0.5), my + inY * (deckW * 0.5));
            pushBox(dS, dZ, segLen + 0.55, 0.84, deckW + 0.25, yHigh - 0.71, head, DECK_COL, true);

            // Upper Pedestrian Safety Parapet & Dark Slate Capstone along the overlook edge
            const [pS, pZ] = toWorld(mx + inX * 0.34, my + inY * 0.34);
            pushBox(pS, pZ, segLen + 0.42, 0.96, 0.44, yHigh + 0.13, head, PARAPET_COL, true);
            pushBox(pS, pZ, segLen + 0.46, 0.13, 0.54, yHigh + 1.09, head, CAP_COL, false);

            // Architectural vertical buttress pilasters & overlook streetlamps every 2 bays (~24 m)
            if (s % 2 === 0) {
                const [pilS, pilZ] = toWorld(mx - inX * 0.20, my - inY * 0.20);
                pushBox(pilS, pilZ, 1.35, wallH + 0.96, 0.95, yLow - 1.15, head, PILASTER_COL, true);
                pushBox(pilS, pilZ, 1.55, 0.18, 1.15, yHigh + 1.10, head, CAP_COL, false);
            }
            if (s % 3 === 1) {
                const [lS, lZ] = toWorld(mx + inX * 1.15, my + inY * 1.15);
                lamps.push([lS, lZ, yHigh + 0.13, 'bridge']); // 'bridge' tag preserves exact deck height!
            }
        }
    }

    /* ========================================================================
     * 2. MONUMENTAL WALKABLE PEDESTRIAN STAIRCASES + FLANKING ADA RAMPS
     * ======================================================================== */
    for (let si = 0; si < stairs.length; si++) {
        const st = stairs[si];
        const yLow = baseH + st.lowerH;
        const yHigh = baseH + st.upperH;
        const rise = yHigh - yLow; // 4.0 m
        const dir = st.hemSign;    // +1 climbs North (+Y), -1 climbs South (-Y)
        const head = c.a;          // Stair width along local X, climb along local Y

        const totalSteps = Math.max(12, Math.ceil(rise / CITY_LAWS.STAIR_MAX_RISER)); // 16 steps @ 0.25 m rise
        const halfSteps = Math.floor(totalSteps / 2); // 8 lower + 8 upper
        const stepH = rise / totalSteps;
        const tread = CITY_LAWS.STAIR_TREAD;          // 0.48 m
        const midLandingD = 2.60;
        const stairW = st.width;                      // 10.0 m

        // Upper step top meets the Retaining Wall crest (`wallY + dir * 0.40`) cleanly!
        const yTopCrest = st.wallY + dir * 0.40;
        const totalRun = totalSteps * tread + midLandingD;
        const yBotStart = yTopCrest - dir * totalRun;

        // Solid upper bridge apron connecting top step seamlessly across the full 14.6 m Promenade Deck
        const deckW = CITY_LAWS.PROMENADE_DECK_W;
        const [apS, apZ] = toWorld(st.cx, yTopCrest + dir * (deckW * 0.5 - 0.2));
        pushBox(apS, apZ, stairW + 13.0, 0.84, deckW + 0.4, yHigh - 0.71, head, DECK_COL, true);

        // Lower stone arrival apron connecting bottom step smoothly to Tier Lower Promenade
        const [lbS, lbZ] = toWorld(st.cx, yBotStart - dir * 1.6);
        pushBox(lbS, lbZ, stairW + 13.0, 0.22, 3.2, yLow - 0.09, head, DECK_COL, false);

        // Emit lower 8 steps + mid-height resting landing + upper 8 steps (solid-backed to seal slope!)
        let cursorY = yBotStart;
        for (let k = 0; k < totalSteps; k++) {
            if (k === halfSteps) {
                const midY = cursorY + dir * (midLandingD * 0.5);
                const midTop = yLow + halfSteps * stepH + 0.12;
                const [mS, mZ] = toWorld(st.cx, midY);
                pushBox(mS, mZ, stairW, midTop - (yLow - 0.80), midLandingD + 0.08, yLow - 0.80, head, DECK_COL, true);
                cursorY += dir * midLandingD;
            }
            const stepTop = yLow + (k + 1) * stepH + 0.12;
            const stepMidY = cursorY + dir * (tread * 0.5);
            const [sS, sZ] = toWorld(st.cx, stepMidY);
            // Solid-backed step block -> zero hollow gaps, crisp <= 0.25 m step-up collision!
            pushBox(sS, sZ, stairW, stepTop - (yLow - 0.80), tread + 0.06, yLow - 0.80, head, STAIR_COL, true);
            cursorY += dir * tread;
        }

        // Flanking Monumental Cheek Walls + Warm Lantern Pedestals + Stepped ADA Access Track
        const midRunY = (yBotStart + yTopCrest) * 0.5;
        for (const side of [-1, 1]) {
            const cheekX = st.cx + side * (stairW * 0.5 + 0.45);
            const [cS, cZ] = toWorld(cheekX, midRunY);
            pushBox(cS, cZ, 0.90, rise + 1.15, totalRun + 0.8, yLow - 0.60, head, WALL_BODY_COL, true);
            pushBox(cS, cZ, 1.02, 0.14, totalRun + 0.9, yHigh + 0.55, head, CAP_COL, false);

            // Warm Amber Lantern Pillars at Top & Bottom of the Grand Staircase
            for (const [py, pBase] of [[yBotStart - dir * 0.5, yLow], [yTopCrest + dir * 0.3, yHigh]]) {
                const [pS, pZ] = toWorld(cheekX, py);
                pushBox(pS, pZ, 1.05, 1.25, 1.05, pBase, head, PARAPET_COL, true);
                pushBox(pS, pZ, 0.64, 0.34, 0.64, pBase + 1.25, head, LANTERN_COL, false);
                pushBox(pS, pZ, 0.82, 0.10, 0.82, pBase + 1.59, head, CAP_COL, false);
            }

            // Flanking Walkable Side Ramp Track (2.4 m wide, gentle 0.16 m micro-steps running alongside cheek wall)
            const rampX = st.cx + side * (stairW * 0.5 + 2.25);
            const rSteps = 24;
            const rStepH = rise / rSteps;
            const rTread = (totalRun + 1.2) / rSteps;
            const rStart = yTopCrest - dir * (totalRun + 1.2);
            for (let rk = 0; rk < rSteps; rk++) {
                const rTop = yLow + (rk + 1) * rStepH + 0.12;
                const rMidY = rStart + dir * ((rk + 0.5) * rTread);
                const [rsS, rsZ] = toWorld(rampX, rMidY);
                pushBox(rsS, rsZ, 2.50, rTop - (yLow - 0.80), rTread + 0.08, yLow - 0.80, head, DECK_COL, true);
            }
            // Outer guardrail wall enclosing the flanking ramp cleanly against the main retaining wall
            const outX = st.cx + side * (stairW * 0.5 + 3.85);
            const [oS, oZ] = toWorld(outX, midRunY);
            pushBox(oS, oZ, 0.70, rise + 1.25, totalRun + 2.0, yLow - 0.60, head, WALL_BODY_COL, true);
            pushBox(oS, oZ, 0.82, 0.14, totalRun + 2.1, yHigh + 0.65, head, CAP_COL, false);
        }

        // Overlook lamp at top center of the stair plaza
        const [tlS, tlZ] = toWorld(st.cx, yTopCrest + dir * 2.4);
        lamps.push([tlS, tlZ, yHigh + 0.13, 'bridge']);
    }

    /* ========================================================================
     * 3. PARALLEL SLIP-RAMP RETAINING WALLS & 90° PORTAL ABUTMENTS
     *    (Strictly clear of BOTH lower & upper boulevard lanes — ZERO road blocking!)
     * ======================================================================== */
    for (let ri = 0; ri < ramps.length; ri++) {
        const r = ramps[ri];
        const yLow = baseH + r.lowerH;
        const yHigh = baseH + r.upperH;
        const dirX = r.dirX || (r.bx >= r.ax ? 1 : -1);
        const hem = r.hemSign || 1;
        const hw = r.width * 0.5; // 7.0 m
        const headX = c.a;
        const headY = c.a + Math.PI * 0.5;

        // 3A. Outer Cheek/Parapet Wall running strictly PARALLEL along the slip-ramp's lower-facing edge
        // (`y = ySlip - hem * (hw + 0.65)` -> 7.0 m CLEAR of lower boulevard north curb!)
        // Starts past the bottom 90° turn (`ax + dirX * 7.5`) and ends flush at the top turn (`bx + dirX * 7.6`).
        const xWall0 = r.ax + dirX * (hw + 0.5);
        const xWall1 = r.bx + dirX * (hw + 0.6);
        const climbStartX = r.ax + dirX * 8.5;
        const climbEndX   = r.bx - dirX * 8.5;
        const climbDenom  = (climbEndX - climbStartX) || 1;
        const outerY = r.ySlip - hem * (hw + 0.65);

        const nSegs = 8;
        const segDX = (xWall1 - xWall0) / nSegs;
        const segLen = Math.abs(segDX);
        for (let s = 0; s < nSegs; s++) {
            const mx = xWall0 + (s + 0.5) * segDX;
            const t = Math.max(0, Math.min(1, (mx - climbStartX) / climbDenom));
            const roadH = yLow + t * (yHigh - yLow);
            const wallTop = roadH + 0.94;
            const wallBot = yLow - 1.20;
            const [wS, wZ] = toWorld(mx, outerY);
            pushBox(wS, wZ, segLen + 0.35, wallTop - wallBot, 1.10, wallBot, headX, WALL_BODY_COL, true);
            pushBox(wS, wZ, segLen + 0.38, 0.13, 1.22, wallTop, headX, CAP_COL, false);

            if (s === 2 || s === 5) {
                lamps.push([wS, wZ, wallTop + 0.13, 'bridge']);
            }
        }

        // 3B. Top-Corner End Cap Wall sealing the outer end of the flat +upperH turning plaza (`x = bx + dirX * (hw + 0.65)`)
        const endCapX = r.bx + dirX * (hw + 0.65);
        const endY0 = outerY;
        const endY1 = r.wallY + hem * (CITY_LAWS.PROMENADE_DECK_W - 0.3); // Stops strictly AT upper road curb!
        const endMidY = (endY0 + endY1) * 0.5;
        const endLen = Math.abs(endY1 - endY0);
        const [ecS, ecZ] = toWorld(endCapX, endMidY);
        pushBox(ecS, ecZ, endLen + 0.35, (yHigh + 1.08) - (yLow - 1.20), 1.15, yLow - 1.20, headY, WALL_BODY_COL, true);
        pushBox(ecS, ecZ, endLen + 0.38, 0.13, 1.26, yHigh + 1.08, headY, CAP_COL, false);

        // 3C. Opposite 90° Portal Cheek Wall (`x = bx - dirX * (hw + 0.65)`) joining the main retaining wall
        // flush at `r.wallY - hem * 0.6` and stopping strictly at the upper street curb (`wallY + hem * 17.9`)!
        const innerCheekX = r.bx - dirX * (hw + 0.65);
        const icY0 = r.wallY - hem * 0.6;
        const icY1 = r.wallY + hem * (CITY_LAWS.PROMENADE_DECK_W - 0.3);
        const icMidY = (icY0 + icY1) * 0.5;
        const icLen = Math.abs(icY1 - icY0);
        const [icS, icZ] = toWorld(innerCheekX, icMidY);
        pushBox(icS, icZ, icLen + 0.35, (yHigh + 1.08) - (yLow - 1.20), 1.15, yLow - 1.20, headY, WALL_BODY_COL, true);
        pushBox(icS, icZ, icLen + 0.38, 0.13, 1.26, yHigh + 1.08, headY, CAP_COL, false);

        // Twin Portal Gateway Lantern Pillars flanking the upper terrace entrance (strictly clear of upper road!)
        for (const px of [endCapX, innerCheekX]) {
            const [pS, pZ] = toWorld(px, icY1 - hem * 0.6);
            pushBox(pS, pZ, 1.35, 1.45, 1.35, yHigh, headX, PARAPET_COL, true);
            pushBox(pS, pZ, 0.78, 0.36, 0.78, yHigh + 1.45, headX, LANTERN_COL, false);
            pushBox(pS, pZ, 0.96, 0.10, 0.96, yHigh + 1.81, headX, CAP_COL, false);
        }
    }
}
