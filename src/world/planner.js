/**
 * Deterministic Macro-Layout Planner for all 3 valleys per O'Neill Cylinder
 *
 * Uses SpatialRegistry (`./spatial.js`) for zero-clip placement of Cities, Highways,
 * Lakes, Distribution Centers, Farms, EV Rest Areas, River Bridges, and Hydro-Pump Stations.
 *  - Cities stay strictly clear of cylinder windows with dry-land downtowns
 *  - Maglev stations sit safely clear of the +8.0 m city embankment ramps (t = 175 m)
 *  - Distribution Centers & Farms strictly prefer the direct non-Maglev (-lat) highway side
 *    so semis always have unobstructed direct driveway access to the highway
 */
import { VALLEY_W, CROPS, FARM_NAMES, TRAILER_COLORS } from '../config.js';
import { mulberry, riverS, segDist, segAt, corridorDist, facToWorld } from '../math.js';
import { SpatialRegistry } from './spatial.js';
import { DATUM } from './terrain.js';
import { planValleyHydrology } from './hydrologyPlan.js';
import { planCityBlocks } from './cityPlan.js';
import { planCitySupermarket } from './citySupermarket.js';

export function planPath(cs, rs) {
    const C = [0, 26];
    const c = cs.reduce((a, b) =>
        Math.hypot(b.sc - C[0], b.zc - C[1]) < Math.hypot(a.sc - C[0], a.zc - C[1]) ? b : a
    );
    const dx = c.sc - C[0];
    const dz = c.zc - C[1];
    const D = Math.hypot(dx, dz);
    const ux = dx / D;
    const uz = dz / D;
    const P0 = [C[0] + ux * 27, C[1] + uz * 27];
    const rimDist = (c.terraceR || c.r * 1.20) - 12;
    const P1 = [c.sc - ux * rimDist, c.zc - uz * rimDist];
    const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
    const rnd = mulberry(rs * 13 + 7);
    const p1 = rnd() * 6.283;
    const p2 = rnd() * 6.283;
    const a1 = 0.07 * L;
    const a2 = 0.02 * L;
    const n = Math.ceil(L / 4);
    const pts = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const env = Math.pow(Math.sin(Math.PI * t), 0.7);
        const off = env * (a1 * Math.sin(2 * Math.PI * 1.3 * t + p1) + a2 * Math.sin(2 * Math.PI * 3.3 * t + p2));
        pts.push([
            Math.max(-2000, Math.min(2000, P0[0] + (P1[0] - P0[0]) * t - uz * off)),
            P0[1] + (P1[1] - P0[1]) * t + ux * off
        ]);
    }
    return pts;
}

/**
 * Check if wilderness point (s, z) is occupied by any river, road, city terrace/embankment,
 * facility, EV rest area, bridge, hydro-pump station, or trail.
 */
export function wildBlocked(V, s, z) {
    if (Math.abs(s - riverS(z, V.rs)) < 38) return true;
    if (corridorDist(V, s, z) < 48) return true;
    for (const q of V.cs) {
        const limR = (q.terraceR || q.r * 1.20) + DATUM.CITY_SHELF_PAD + DATUM.CITY_SLOPE_LEN + 10;
        if (Math.hypot(s - q.sc, z - q.zc) < limR) return true;
    }
    if (V.dcs) for (const dc of V.dcs) if (Math.hypot(s - dc.s, z - dc.z) < 190) return true;
    if (V.farms) for (const fm of V.farms) if (Math.hypot(s - fm.s, z - fm.z) < 145) return true;
    if (V.stops) {
        for (const st of V.stops) {
            const dStop = st.rampA && st.rampB
                ? segDist(s, z, st.rampA[0], st.rampA[1], st.rampB[0], st.rampB[1])
                : Math.hypot(s - st.s, z - st.z);
            if (dStop < 88) return true;
        }
    }
    if (V.hydro && V.hydro.pumps) {
        for (const pm of V.hydro.pumps) {
            if (Math.hypot(s - pm.s, z - pm.z) < 62) return true;
        }
    }
    if (V.shuttleSites) {
        for (const st of V.shuttleSites) {
            if (Math.hypot(s - st.s, z - st.z) < 118) return true;
        }
    }
    if (V.pathC) for (const p of V.pathC) if (Math.hypot(s - p[0], z - p[1]) < 16) return true;
    return false;
}

/**
 * Pick a zero-clip roadside site along highway segment `seg` for a Distribution Center or Farm.
 * Strictly prioritizes the direct non-Maglev `-lat` side of the highway (+50,000 score) so
 * semi-trucks ALWAYS have a direct, unobstructed driveway straight onto the highway!
 */
function pickClearFacilitySite(spatial, seg, rs, preferredFrac, latDist, obbHW, obbHD, obbLocalZOff) {
    const limS = VALLEY_W / 2 - 140;
    const minStartClear = (seg.leadA || 0) + 235; // stay cleanly past Tier 3 growth envelope + Maglev station!
    const minEndClear = (seg.leadB || 0) + 235;
    const fracs = [
        preferredFrac,
        preferredFrac + 0.06, preferredFrac - 0.06,
        preferredFrac + 0.12, preferredFrac - 0.12,
        preferredFrac + 0.18, preferredFrac - 0.18,
        preferredFrac + 0.25, preferredFrac - 0.25,
        preferredFrac + 0.32, preferredFrac - 0.32
    ].filter(f => f > 0.10 && f < 0.90);

    let bestCandidate = null;
    let bestScore = -1e9;

    for (let fi = 0; fi < fracs.length; fi++) {
        const t = seg.L * fracs[fi];
        if (t < minStartClear || t > seg.L - minEndClear) continue;

        // Always test the clean highway-direct `-lat` side FIRST (zero Maglev pylons in the way!)
        const qL = segAt(seg, t, -latDist);
        if (Math.abs(qL[0]) <= limS) {
            const head = qL[2] + Math.PI;
            const cs = Math.cos(head);
            const sn = Math.sin(head);
            const centerS = qL[0] - obbLocalZOff * sn;
            const centerZ = qL[1] + obbLocalZOff * cs;

            const isClear = spatial.isClearOBB(centerS, centerZ, obbHW, obbHD, head, 8);
            const rivClear = Math.abs(centerS - riverS(centerZ, rs));
            const score = (isClear ? 60000 : 5000) + Math.min(300, rivClear) - fi * 20;

            if (score > bestScore) {
                bestScore = score;
                bestCandidate = {
                    s: qL[0], z: qL[1], head, t, seg,
                    sideSign: -1, latDist, centerS, centerZ, isClear
                };
            }
            if (isClear && fi === 0 && rivClear > 110) {
                return bestCandidate;
            }
        }
    }

    if (bestCandidate && bestCandidate.isClear) return bestCandidate;

    // Fallback to `-lat` closest to preferredFrac even if tight near river (better than blocking with Maglev!)
    if (bestCandidate) return bestCandidate;

    const t = Math.max(minStartClear, Math.min(seg.L - minEndClear, seg.L * preferredFrac));
    const q = segAt(seg, t, -latDist);
    const head = q[2] + Math.PI;
    return {
        s: q[0], z: q[1], head, t, seg,
        sideSign: -1, latDist, centerS: q[0], centerZ: q[1], isClear: false
    };
}

export function planValleys(seed, cyl) {
    const out = [];

    for (let v = 0; v < 3; v++) {
        const rnd = mulberry(seed * 977 + v * 131 + 7);
        const rs = seed + v * 7;
        const thv = (v * 2 * Math.PI) / 3;
        const spatial = new SpatialRegistry();
        spatial.setRiver(rs, 28);

        if (v === 0) {
            spatial.addCircle('spawn', 0, 26, 60);
        }
        // 1. Plan 8 Spacious Full-Scale Cities per valley (+8.0 m engineered Tier-3 terraces)
        const cs = [];
        const CITY_COUNT = 8;
        const CITY_PITCH = 3900;
        for (let k = 0; k < CITY_COUNT; k++) {
            const t1R = Math.round(455 + rnd() * 75);
            const t2R = t1R + 155;
            const t3R = t1R + 310;                               // Full Tier 3: 765..840 m (~95-115 blocks)
            const terraceR = t3R;
            const maxTerraceR = t3R;
            const r = terraceR / 1.20;

            let zc = -13650 + k * CITY_PITCH + (rnd() - 0.5) * 900;
            if (v === 0 && Math.abs(zc) < maxTerraceR + 340) zc = maxTerraceR + 380;

            // Keep full Tier 3 embankment strictly clear of cylinder window strips!
            const lim = VALLEY_W / 2 - (maxTerraceR + DATUM.CITY_SHELF_PAD + DATUM.CITY_SLOPE_LEN + 24);
            let sc = (rnd() * 2 - 1) * lim;

            // Keep central downtown & roundabout on dry land
            const rivCenter = riverS(zc, rs);
            const minCoreClear = 128;
            if (Math.abs(sc - rivCenter) < minCoreClear) {
                const pushDir = sc >= rivCenter ? 1 : -1;
                let pushed = rivCenter + pushDir * minCoreClear;
                if (Math.abs(pushed) > lim) {
                    pushed = rivCenter - pushDir * minCoreClear;
                }
                sc = Math.max(-lim, Math.min(lim, pushed));
            }

            const city = {
                cyl, v, rs, r,
                tier: 3,
                tierRadii: [t1R, t2R, t3R],
                terraceR,
                maxTerraceR,
                zc, sc,
                a: rnd() - 0.5,
                seed: seed * 31 + v * 7 + k,
                thv,
                baseH: DATUM.CITY_H,
                targetBaseH: DATUM.TARGET_CITY_H,
                built: null,
                decalMats: null,
                boxCols: null,
                cylCols: null,
                colRad: maxTerraceR * 1.55 + 160,
                links: [],
                mkt: null,
                blocks: null,
                blockList: null,
                reservedBlocks: null,
                districts: null,
                outfalls: [],
                canalOutfalls: []
            };
            cs.push(city);
            spatial.addCircle('city', sc, zc, maxTerraceR + 40, city);
        }

        cs.sort((a, b) => a.zc - b.zc);
        cs.forEach((c, i) => { c.links = [cs[i - 1], cs[i + 1]].filter(Boolean); });

        cs.forEach((c, idx) => {
            const dir = o => {
                const d = Math.hypot(o.sc - c.sc, o.zc - c.zc);
                return [(o.sc - c.sc) / d, (o.zc - c.zc) / d];
            };
            const nx_ = c.links.find(l => l.zc > c.zc);
            const pv = c.links.find(l => l.zc < c.zc);
            let ux = 0;
            let uz = 0;
            if (nx_) { const d = dir(nx_); ux += d[0]; uz += d[1]; }
            if (pv) { const d = dir(pv); ux -= d[0]; uz -= d[1]; }
            c.a = Math.atan2(uz, ux);

            // Anchor Supermarket along the Commercial Boulevard via dedicated supermarket module
            c.mkt = planCitySupermarket(c, idx, v, rs);

            // Pre-plan full Tier-3 city districts & empty Civic / Infrastructure / Commercial plots
            planCityBlocks(c);
        });

        // 2. Valley 0 Spawn Trail
        let path = null;
        let pathC = null;
        if (v === 0) {
            path = planPath(cs, rs);
            pathC = path.filter((q, i) => i % 5 === 0 || i === path.length - 1);
            spatial.addCorridor('trail', pathC, 16);
        }

        // 3. Highway & Elevated Maglev Corridors
        const lakes = [];
        const segs = [];
        const dcs = [];
        const farms = [];
        const stops = [];

        for (let i = 0; i < cs.length - 1; i++) {
            const A = cs[i];
            const B = cs[i + 1];

            const dirTo = (c, o) => {
                const u = [Math.cos(c.a), Math.sin(c.a)];
                const sgn = Math.sign(u[0] * (o.sc - c.sc) + u[1] * (o.zc - c.zc)) || 1;
                return [u[0] * sgn, u[1] * sgn];
            };
            const uA = dirTo(A, B);
            const uB = dirTo(B, A);

            // Smooth C1 Hermite highway connecting full Tier-3 city terrace gates cleanly
            const p0 = [A.sc + uA[0] * A.terraceR, A.zc + uA[1] * A.terraceR];
            const p1 = [B.sc + uB[0] * B.terraceR, B.zc + uB[1] * B.terraceR];
            const ch = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            const kk = ch * 0.9;
            const nn = Math.max(8, Math.ceil(ch / 12));
            const pts = [];
            const cum = [0];

            for (let j = 0; j <= nn; j++) {
                const t = j / nn;
                const t2 = t * t;
                const t3 = t2 * t;
                const h00 = 2 * t3 - 3 * t2 + 1;
                const h10 = t3 - 2 * t2 + t;
                const h01 = -2 * t3 + 3 * t2;
                const h11 = t3 - t2;
                const ps = h00 * p0[0] + h10 * uA[0] * kk + h01 * p1[0] - h11 * uB[0] * kk;
                const pz = h00 * p0[1] + h10 * uA[1] * kk + h01 * p1[1] - h11 * uB[1] * kk;
                if (j > 0) {
                    const prev = pts[j - 1];
                    cum.push(cum[j - 1] + Math.hypot(ps - prev[0], pz - prev[1]));
                }
                pts.push([ps, pz]);
            }

            const L = cum[cum.length - 1];
            const pc = pts.filter((q, j) => j % 6 === 0 || j === pts.length - 1);
            const bb = [
                Math.min(...pts.map(q => q[0])) - 180,
                Math.min(...pts.map(q => q[1])) - 180,
                Math.max(...pts.map(q => q[0])) + 180,
                Math.max(...pts.map(q => q[1])) + 180
            ];
            const seg = {
                cyl, v, thv, A, B,
                p0, p1,
                leadA: 0, leadB: 0,
                tStart: 0,
                tEnd: L,
                pts, cum, pc, bb, L,
                baseH: DATUM.VALLEY_H,
                built: null,
                boxCols: null,
                st: [],
                stops: [],
                driveways: [],
                bridges: []
            };

            const stMargin = Math.min(175, L * 0.25);
            const sa = segAt(seg, stMargin, 24);
            const sb = segAt(seg, L - stMargin, 24);
            seg.st = [
                { seg, end: 0, t: stMargin, p: [sa[0], sa[1]], head: sa[2], interiorTarget: null },
                { seg, end: 1, t: L - stMargin, p: [sb[0], sb[1]], head: sb[2], interiorTarget: null }
            ];
            segs.push(seg);
            spatial.addCorridor('highway', pc, 36, seg);

            // 4. Optional Scenic Lake off to one side of the highway corridor
            const lr = 140 + rnd() * 130;
            const off = 650 + rnd() * 300;
            const sgDir = rnd() < 0.5 ? -1 : 1;
            const limL = VALLEY_W / 2 - lr - 120;
            const zm = (A.zc + B.zc) * 0.5;
            const sm = (A.sc + B.sc) * 0.5;
            let ls = sm + sgDir * off;
            if (Math.abs(ls) > limL) ls = sm - sgDir * off;
            if (
                rnd() < 0.4 &&
                Math.abs(ls) < limL &&
                spatial.isClearCircle(ls, zm, lr, 75)
            ) {
                const lake = { s: ls, z: zm, r: lr };
                lakes.push(lake);
                spatial.addCircle('lake', ls, zm, lr + 30, lake);
            }
        }

        // 5. Place 1 Expanded Regional Distribution Center per valley (240 m x 192 m, direct non-Maglev `-lat` side!)
        let dcSegIdx = 0;
        let bestZ = 1e9;
        segs.forEach((sg, idx) => {
            const mid = segAt(sg, sg.L * 0.5, 0);
            if (Math.abs(mid[1]) < bestZ) { bestZ = Math.abs(mid[1]); dcSegIdx = idx; }
        });
        const dcSite = pickClearFacilitySite(spatial, segs[dcSegIdx], rs, 0.48, 116, 122, 98, 0);
        const dc = {
            id: 'DC-' + cyl + '-' + (v + 1),
            name: 'Sector ' + cyl + '-' + (v + 1) + ' Distribution Center',
            cyl, v, thv,
            s: dcSite.s, z: dcSite.z, head: dcSite.head,
            seg: dcSite.seg, t: dcSite.t,
            sideSign: dcSite.sideSign,
            latDist: dcSite.latDist,
            baseH: DATUM.VALLEY_H,
            targetBaseH: DATUM.TARGET_VALLEY_H,
            built: null,
            boxCols: null,
            dynamicBoxes: null,
            homeLot: null,
            yardDogLot: null,
            dockBay: null,
            yardSlots: [],
            yardStalls: [],
            docks: [],
            parkedSemiMesh: null
        };

        // Electric Semi Home Lot (West Yard, easy pull-through right off the open highway entrance)
        const hlW = facToWorld(dc, -84, -62);
        dc.homeLot = { s: hlW[0], z: hlW[1], head: dc.head };

        // Yard Dog (Terminal Tractor) Fleet Apron & EV Charging Bays
        const ydW = facToWorld(dc, -54, -62);
        dc.yardDogLot = { s: ydW[0], z: ydW[1], head: dc.head + Math.PI * 0.5 };

        // Semi Receiving / Dispatch Apron right beside the West side of the warehouse
        const dbW = facToWorld(dc, -46, 10);
        dc.dockBay = { s: dbW[0], z: dbW[1], head: dc.head };

        // 16 Numbered Trailer Parking Stalls across two opposing yard rows (Y-01..Y-08 North, Y-09..Y-16 South)
        // Stalls Y-01..Y-04 also serve seamlessly as `dc.yardSlots` for existing Electric Semi Dispatch!
        for (let row = 0; row < 2; row++) {
            const rowLz = row === 0 ? -71.2 : -27.2; // kingpin offset so 16 m trailer centers cleanly in stall
            const rowHead = dc.head + Math.PI * 0.5; // noses point +Z into maneuvering aisle / dock avenue
            for (let k = 0; k < 8; k++) {
                const idx = row * 8 + k;
                const lx = 12 + k * 12;
                const slW = facToWorld(dc, lx, rowLz);
                const code = 'Y-' + String(idx + 1).padStart(2, '0');
                dc.yardStalls.push({
                    idx,
                    code,
                    lx,
                    lz: rowLz,
                    s: slW[0],
                    z: slW[1],
                    head: rowHead,
                    semiSlotIdx: idx < 4 ? idx : -1
                });
                if (idx < 4) {
                    dc.yardSlots.push({
                        idx,
                        s: slW[0],
                        z: slW[1],
                        head: rowHead,
                        occupied: true,
                        color: TRAILER_COLORS[(idx + v) % TRAILER_COLORS.length],
                        mesh: null
                    });
                }
            }
        }

        // 6 Active Numbered Loading/Unloading Dock Doors (D-01..D-03 Inbound, D-04..D-06 Outbound)
        const dockXs = [-25, -13, -1, 11, 23, 35];
        for (let k = 0; k < dockXs.length; k++) {
            const dW = facToWorld(dc, dockXs[k], 24.0);
            dc.docks.push({
                idx: k,
                code: 'D-0' + (k + 1),
                kind: k < 3 ? 'INBOUND' : 'OUTBOUND',
                lx: dockXs[k],
                s: dW[0],
                z: dW[1],
                head: dc.head - Math.PI * 0.5 // trailer nose points -Z out into yard, rear doors flush at lz = +24
            });
        }

        dcs.push(dc);
        dc.seg.driveways.push({ t: dc.t, sideSign: dc.sideSign, halfW: 54 });
        spatial.addOBB('dc', dcSite.centerS, dcSite.centerZ, 126, 100, dc.head, dc);

        // 6. Place 3 Farm Areas per valley (strictly on the direct non-Maglev `-lat` highway side!)
        const farmSegChoices = [1, 5, 7, 2, 6, 0]
            .filter(idx => idx < segs.length && idx !== dcSegIdx)
            .slice(0, 3);
        farmSegChoices.forEach((sIdx, fIdx) => {
            const fSite = pickClearFacilitySite(spatial, segs[sIdx], rs, 0.52, 86, 86, 76, 18);
            const fm = {
                id: 'FARM-' + cyl + '-' + (v + 1) + '-' + (fIdx + 1),
                name: FARM_NAMES[(fIdx + v) % FARM_NAMES.length] + ' #' + (fIdx + 1),
                cyl, v, thv,
                s: fSite.s, z: fSite.z, head: fSite.head,
                seg: fSite.seg, t: fSite.t,
                sideSign: fSite.sideSign,
                latDist: fSite.latDist,
                baseH: DATUM.VALLEY_H,
                targetBaseH: DATUM.TARGET_VALLEY_H,
                cropIdx: (fIdx + v) % CROPS.length,
                built: null,
                boxCols: null,
                cylCols: null,
                loadBay: null
            };
            const lbW = facToWorld(fm, 0, -32);
            fm.loadBay = { s: lbW[0], z: lbW[1], head: fm.head };
            farms.push(fm);
            fm.seg.driveways.push({ t: fm.t, sideSign: fm.sideSign, halfW: 24 });
            spatial.addOBB('farm', fSite.centerS, fSite.centerZ, 90, 80, fm.head, fm);
        });

        // 7. Electric Truck Rest Areas (EV SuperStops)
        segs.forEach((sg, idx) => {
            const hasFacility = idx === dcSegIdx || farmSegChoices.includes(idx);
            const openMid = sg.L - (sg.leadA || 0) - (sg.leadB || 0);
            if (openMid < (hasFacility ? 1100 : 620)) return;

            const minT = (sg.leadA || 0) + 245;
            const maxT = sg.L - (sg.leadB || 0) - 245;
            if (maxT <= minT + 80) return;

            const tryFracs = hasFacility ? [0.22, 0.78, 0.16, 0.84] : [0.50, 0.35, 0.65];
            const limS = VALLEY_W / 2 - 105;
            let chosen = null;

            for (let fi = 0; fi < tryFracs.length; fi++) {
                const t = minT + (maxT - minT) * tryFracs[fi];
                const q = segAt(sg, t, -40.5);
                const qA = segAt(sg, t - 175, -36);
                const qB = segAt(sg, t + 175, -36);
                if (Math.abs(q[0]) > limS || Math.abs(qA[0]) > limS || Math.abs(qB[0]) > limS) continue;

                const plazaCheck = segAt(sg, t, -49.5);
                if (spatial.isClearOBB(plazaCheck[0], plazaCheck[1], 110, 26, q[2], 6, ['highway'])) {
                    chosen = { t, q, qA, qB, plazaCheck };
                    break;
                }
            }
            if (!chosen) return;

            const { t, q, qA, qB, plazaCheck } = chosen;
            const evStop = {
                id: 'EV-' + cyl + '-' + (v + 1) + '-' + (idx + 1),
                name: 'EV Rest Area ' + cyl + (v + 1) + '-' + (idx + 1),
                cyl, v, thv,
                s: q[0], z: q[1],
                head: q[2],
                seg: sg, t,
                baseH: DATUM.VALLEY_H,
                targetBaseH: DATUM.TARGET_VALLEY_H,
                rampA: [qA[0], qA[1]],
                rampB: [qB[0], qB[1]],
                stalls: []
            };
            for (const lz of [9.5, 0, -9.5]) {
                const stW = facToWorld(evStop, 0, lz);
                evStop.stalls.push({ s: stW[0], z: stW[1] });
            }
            sg.stops.push(evStop);
            stops.push(evStop);
            spatial.addOBB('ev_stop', plazaCheck[0], plazaCheck[1], 115, 28, q[2], evStop);
        });

        // 7b. Valley 0 North & South End-Cap Shuttle Sites + Paved Shuttle Access Highways from End Cities
        const shuttleSites = [];
        const spurVirtualEnds = [];
        if (v === 0 && cs.length >= 2) {
            const endConfigs = [
                { endKey: 'S', endSign: -1, city: cs[0] },
                { endKey: 'N', endSign: 1,  city: cs[cs.length - 1] }
            ];

            for (let ei = 0; ei < endConfigs.length; ei++) {
                const { endKey, endSign, city: endCity } = endConfigs[ei];
                const stZ = endSign * 15840;
                const sRiv = riverS(stZ, rs);
                const stS = sRiv >= 0 ? Math.max(-1650, sRiv - 210) : Math.min(1650, sRiv + 210);
                const site = { endKey, endSign, s: stS, z: stZ };
                shuttleSites.push(site);
                spatial.addOBB('shuttle', stS, stZ - endSign * 22, 54, 72, 0, site);

                // Smooth C1 Hermite 2-lane highway spur from the end city's outer gate straight into
                // the front mouth of the Shuttle Terminal's 24-stall Parking Lot (`stZ - endSign * 65`)!
                const uCity = [Math.cos(endCity.a), Math.sin(endCity.a)];
                const sgnOut = Math.sign(uCity[0] * (stS - endCity.sc) + uCity[1] * (stZ - endCity.zc)) || endSign;
                const uA = [uCity[0] * sgnOut, uCity[1] * sgnOut];
                const uB = [0, -endSign]; // enters the parking lot mouth straight along Z
                const p0 = [endCity.sc + uA[0] * endCity.terraceR, endCity.zc + uA[1] * endCity.terraceR];
                const p1 = [stS, stZ - endSign * 65];

                const ch = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
                const kk = ch * 0.85;
                const nn = Math.max(8, Math.ceil(ch / 12));
                const pts = [];
                const cum = [0];

                for (let j = 0; j <= nn; j++) {
                    const t = j / nn;
                    const t2 = t * t;
                    const t3 = t2 * t;
                    const h00 = 2 * t3 - 3 * t2 + 1;
                    const h10 = t3 - 2 * t2 + t;
                    const h01 = -2 * t3 + 3 * t2;
                    const h11 = t3 - t2;
                    const ps = h00 * p0[0] + h10 * uA[0] * kk + h01 * p1[0] - h11 * uB[0] * kk;
                    const pz = h00 * p0[1] + h10 * uA[1] * kk + h01 * p1[1] - h11 * uB[1] * kk;
                    if (j > 0) {
                        const prev = pts[j - 1];
                        cum.push(cum[j - 1] + Math.hypot(ps - prev[0], pz - prev[1]));
                    }
                    pts.push([ps, pz]);
                }

                const L = cum[cum.length - 1];
                const pc = pts.filter((q, j) => j % 6 === 0 || j === pts.length - 1);
                const bb = [
                    Math.min(...pts.map(q => q[0])) - 180,
                    Math.min(...pts.map(q => q[1])) - 180,
                    Math.max(...pts.map(q => q[0])) + 180,
                    Math.max(...pts.map(q => q[1])) + 180
                ];
                const virtualB = {
                    sc: stS,
                    zc: stZ,
                    r: 0,
                    terraceR: 0,
                    baseH: DATUM.VALLEY_H,
                    V: null
                };
                spurVirtualEnds.push(virtualB);

                const spurSeg = {
                    cyl, v, thv,
                    A: endCity,
                    B: virtualB,
                    p0, p1,
                    leadA: 0, leadB: 0,
                    tStart: 0,
                    tEnd: L,
                    pts, cum, pc, bb, L,
                    baseH: DATUM.VALLEY_H,
                    built: null,
                    boxCols: null,
                    st: [],
                    stops: [],
                    driveways: [],
                    bridges: [],
                    noMaglev: true,
                    isShuttleSpur: true,
                    shuttleEndKey: endKey
                };
                segs.push(spurSeg);
                spatial.addCorridor('highway', pc, 30, spurSeg);
            }
        }

        const Vo = {
            cyl, v, thv, rs,
            cs, lakes, segs, dcs, farms, stops,
            shuttleSites,
            path, pathC,
            spatial,
            hydro: null
        };
        cs.forEach(c => { c.V = Vo; });
        spurVirtualEnds.forEach(vb => { vb.V = Vo; });

        // 8. Plan Approach B Hydrology (6 terraced reaches, clip-free pump stations, bridges & outfalls)
        Vo.hydro = planValleyHydrology(Vo);
        out.push(Vo);
    }
    return out;
}