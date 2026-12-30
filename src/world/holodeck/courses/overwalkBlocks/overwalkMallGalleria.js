/**
 * File: src/world/holodeck/courses/overwalkBlocks/overwalkMallGalleria.js
 * 2-Story Skylight Galleria Retail Floors, 24 Modular Shop Suites (with Flagship Hoverbike
 * Dealership in Suites 101–102), Private Stockrooms, Hidden Service Corridors & Central Atrium
 * for Sim 3 • Module 5: Tier L Overwalk Indoor Mall (`92 × 60 m`)
 *
 * Strictly built to City Hall Room 1B Code Compliance (`INT-01..06`, `PERF-03..05`):
 *  - 24 modular retail bays (`12` per floor: 6 North `12 × 12 m` + 6 South `10.67 × 12 m`)
 *  - Flagship Suites 101–102 (`24 × 12 m` = `288 m²`!) showcasing live 3D hoverbikes via
 *    `makeHoverbikeMesh()` on illuminated display plinths + hero turntable + tuning counter
 *  - Every suite has glass storefront display bays, open walk-in entrance, private rear stockroom
 *    with steel racks, and rear freight doorway into the hidden Back-of-House Service Corridor
 *  - 100% wall-to-wall floor finishes & doorway thresholds (`INT-06`), zero coplanar overlaps (`INT-05`)
 */

import * as THREE from 'three';
import { HOVERBIKE_MODELS, createHoverbikeItem, computeHoverbikeStats, makeHoverbikeMesh } from '../../../../vehicles/hoverbike.js';
import { addServiceSwitchbackFlight } from './overwalkMallFreight.js';
import { buildPublicRestroom } from '../../../architecture/prefabs/publicRestroom.js';

/**
 * Bake a static multi-part display prop (such as a showroom hoverbike) into one merged
 * BufferGeometry per unique material so 7 full-detail 3D hoverbikes render in ~15 draw calls
 * instead of ~1,300 draw calls (`PERF-05` zero-lag compliance).
 */
function appendMergedDisplayGroup(targetGroup, displayGroup) {
    displayGroup.updateMatrixWorld(true);
    const byMat = new Map();
    displayGroup.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry || !obj.material || Array.isArray(obj.material)) return;
        const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
        g.applyMatrix4(obj.matrixWorld);
        if (!g.attributes.normal) g.computeVertexNormals();
        const key = `${obj.material.type}|${obj.material.color?.getHex?.() ?? 0}|${obj.material.emissive?.getHex?.() ?? 0}|${Math.round((obj.material.roughness ?? 0.5) * 10)}|${Math.round((obj.material.metalness ?? 0) * 10)}|${obj.material.transparent ? 1 : 0}|${Math.round((obj.material.opacity ?? 1) * 10)}`;
        let bucket = byMat.get(key);
        if (!bucket) { bucket = { mat: obj.material, geos: [] }; byMat.set(key, bucket); }
        bucket.geos.push(g);
    });
    for (const { mat, geos } of byMat.values()) {
        let totalVerts = 0;
        for (const g of geos) totalVerts += g.attributes.position.count;
        const pos = new Float32Array(totalVerts * 3);
        const norm = new Float32Array(totalVerts * 3);
        let off = 0;
        for (const g of geos) {
            const pa = g.attributes.position.array;
            const na = g.attributes.normal.array;
            pos.set(pa, off);
            norm.set(na, off);
            off += pa.length;
            g.dispose();
        }
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
        targetGroup.add(new THREE.Mesh(merged, mat));
    }
}

const SHOP_ACCENTS = [
    '#f97316', '#38bdf8', '#10b981', '#a78bfa', '#ec4899', '#f59e0b',
    '#22d3ee', '#84cc16', '#f43f5e', '#6366f1', '#14b8a6', '#eab308'
];

/**
 * Build one complete row of modular walk-in retail suites along either:
 *  - North Bank (`sideZ = -1`, `zFront = -10.50, zMid = -19.00, zRear = -22.50`, `6` suites of `12.0 m`)
 *  - South Bank (`sideZ = +1`, `zFront = +10.50, zMid = +19.00, zRear = +22.50`, `6` suites of `10.67 m` split around `x = -4..+4` Main Entrance)
 * Every partition is strictly trimmed between parallel walls (`0` corner overlaps!), and every
 * doorway receives a flush threshold finish panel (`INT-06`).
 */
function buildRetailRow(H, zoneGroup, { yBase, innerH, floorIdx, sideZ, segments }) {
    const zFront = sideZ * 10.50; // Storefront glass & entrance facing Customer Promenade (`d = 0.22 -> ±10.39..±10.61`)
    const zMid   = sideZ * 19.00; // Showroom <-> Private Stockroom partition (`d = 0.18 -> ±18.91..±19.09`)
    const zRear  = sideZ * 22.50; // Private Stockroom <-> Hidden Back-of-House Freight Corridor (`d = 0.20 -> ±22.40..±22.60`)
    const frontT = 0.22, midT = 0.18, rearT = 0.20, divT = 0.18;

    const showZ0 = Math.min(zFront + sideZ * (frontT * 0.5), zMid - sideZ * (midT * 0.5));
    const showZ1 = Math.max(zFront + sideZ * (frontT * 0.5), zMid - sideZ * (midT * 0.5));
    const stockZ0 = Math.min(zMid + sideZ * (midT * 0.5), zRear - sideZ * (rearT * 0.5));
    const stockZ1 = Math.max(zMid + sideZ * (midT * 0.5), zRear - sideZ * (rearT * 0.5));
    const showZC = (showZ0 + showZ1) * 0.5;
    const showD  = showZ1 - showZ0;
    const stockZC = (stockZ0 + stockZ1) * 0.5;
    const stockD  = stockZ1 - stockZ0;
    // Continuous full-depth demising wall span (`zFrontInner .. zRearOuter` -> ZERO `18 × 18 cm` T-corner gaps!)
    const divZ0 = Math.min(zFront + sideZ * (frontT * 0.5), zRear + sideZ * (rearT * 0.5));
    const divZ1 = Math.max(zFront + sideZ * (frontT * 0.5), zRear + sideZ * (rearT * 0.5));
    const divZC = (divZ0 + divZ1) * 0.5;
    const divD  = divZ1 - divZ0;

    for (const seg of segments) {
        const { x0, x1, suiteNum, accent, title, isHoverbikeFlagship } = seg;
        const w = x1 - x0;
        const cx = (x0 + x1) * 0.5;
        const doorW = isHoverbikeFlagship ? 3.8 : 2.6;
        const pierW = 0.16;
        const endW  = 0.14;
        const winSideW = (w - doorW - pierW * 2 - endW * 2) * 0.5;

        // 1. Storefront Wall (`zFront`) spanning 100% flush `x0..x1` (`0` seam between adjacent suites!)
        H.addBox(cx, yBase + 3.05, zFront, w, innerH - 3.05, frontT, '#e2e8f0', true);
        for (const sx of [-1, 1]) {
            const wx = cx + sx * (doorW * 0.5 + pierW + winSideW * 0.5);
            // Low knee-wall sill under storefront glass (`0..0.46`) + glass pane (`0.46..3.05`) + flush piers (`0` gap!)
            H.addBox(wx, yBase, zFront, winSideW, 0.46, frontT, '#cbd5e1', true);
            H.addGlass(wx, yBase + 0.46, zFront, winSideW, 2.59, 0.06, true, '#bae6fd');
            H.addBox(cx + sx * (doorW * 0.5 + pierW * 0.5), yBase, zFront, pierW, 3.05, frontT, '#94a3b8', true);
            H.addBox(cx + sx * (w * 0.5 - endW * 0.5), yBase, zFront, endW, 3.05, frontT, '#cbd5e1', true);
        }
        // Illuminated Tenant Fascia Signboard mounted 0.000 m flush to storefront lintel (35 mm proud sign, zero gap & zero clip!)
        const fasciaZ = zFront - sideZ * (frontT * 0.5 + 0.06);
        H.addBox(cx, yBase + 3.26, fasciaZ, w - 0.60, 0.96, 0.12, '#0f172a', false);
        H.addBox(cx, yBase + 3.30, fasciaZ - sideZ * 0.08, w - 1.10, 0.07, 0.04, accent, false, {
            emissive: accent, emissiveIntensity: 0.95
        });
        H.addSign(cx, yBase + 3.78, fasciaZ - sideZ * 0.095, Math.min(w - 1.2, 6.6), 0.52, 0, -sideZ,
            title, isHoverbikeFlagship ? 'FLAGSHIP DEALERSHIP • 288 M² (2 BAYS)' : `RETAIL SUITE ${suiteNum} • ${Math.round(w * 12)} M² + STOCKROOM`, accent);

        // 2. Showroom <-> Private Stockroom Partition (`zMid`), strictly flush between demising wall inner faces (`x0+0.09..x1-0.09`)!
        const innerSpanW = w - divT;
        const midSideW = (innerSpanW - 1.60) * 0.5;
        H.addBox(cx, yBase + 2.55, zMid, innerSpanW, innerH - 2.55, midT, '#cbd5e1', true);
        H.addBox(cx - (0.80 + midSideW * 0.5), yBase, zMid, midSideW, 2.55, midT, '#cbd5e1', true);
        H.addBox(cx + (0.80 + midSideW * 0.5), yBase, zMid, midSideW, 2.55, midT, '#cbd5e1', true);

        // 3. Private Stockroom <-> Hidden Back-of-House Service Corridor Wall (`zRear`), strictly flush `x0+0.09..x1-0.09`!
        const rearSideW = (innerSpanW - 2.20) * 0.5;
        H.addBox(cx, yBase + 2.68, zRear, innerSpanW, innerH - 2.68, rearT, '#94a3b8', true);
        H.addBox(cx - (1.10 + rearSideW * 0.5), yBase, zRear, rearSideW, 2.68, rearT, '#94a3b8', true);
        H.addBox(cx + (1.10 + rearSideW * 0.5), yBase, zRear, rearSideW, 2.68, rearT, '#94a3b8', true);

        // 4. Right-hand Continuous Full-Depth Demising Wall (`x1`, `zFrontInner..zRearOuter` — zero corner gaps!)
        if (!seg.skipRightWall) {
            H.addBox(x1, yBase, divZC, divT, innerH, divD, '#cbd5e1', true);
        }

        // 5. Full Wall-to-Wall Flooring & Threshold Finishes (`INT-06`: showroom + stockroom + doorways!)
        const showFloorCol = isHoverbikeFlagship ? '#1e293b' : (floorIdx === 0 ? '#d8d2c6' : '#d2d8e0');
        H.addBox(cx, yBase + 0.014, showZC, innerSpanW, 0.016, showD, showFloorCol, false);
        H.addBox(cx, yBase + 0.014, stockZC, innerSpanW, 0.016, stockD, '#64748b', false);
        // Threshold finish strips under all 3 doorways
        H.addBox(cx, yBase + 0.014, zFront, doorW, 0.016, frontT, '#94a3b8', false);
        H.addBox(cx, yBase + 0.014, zMid, 1.60, 0.016, midT, '#64748b', false);
        H.addBox(cx, yBase + 0.014, zRear, 2.20, 0.016, rearT, '#475569', false);

        // 6. Private Back-of-House Stockroom Steel Shelving Racks (seated cleanly at yBase + 0.03 on stockroom floor, flush to wall!)
        for (const sx of [-1, 1]) {
            const rx = cx + sx * (innerSpanW * 0.5 - 0.425);
            H.addBox(rx, yBase + 0.03, stockZC, 0.85, 2.62, stockD - 0.60, '#475569', true);
            H.addBox(rx, yBase + 1.20, stockZC, 0.88, 0.09, stockD - 0.56, '#f97316', false);
            H.addBox(rx, yBase + 2.25, stockZC, 0.88, 0.09, stockD - 0.56, '#f97316', false);
        }
        // Overhead showroom & stockroom ceiling light panels
        H.addBox(cx, yBase + innerH - 0.05, showZC, Math.min(w - 3.0, 7.0), 0.05, 1.4, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.9 });
        H.addBox(cx, yBase + innerH - 0.05, stockZC, Math.min(w - 3.0, 5.0), 0.05, 0.8, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.7 });

        // 7. Showroom Fit-Out: Flagship Hoverbike Dealership (Suites 101–102) OR Concept Display Fixtures
        if (isHoverbikeFlagship) {
            // 7 Illuminated Hoverbike Display Plinths + Live 3D Hoverbike Models (`>= 1.9 m` clear walkways around every bike!)
            const bikeSpecs = [
                { id: 'kestrel_courier',      bx: cx,       bz: showZC + 1.25, col: '#f97316', rot:  0.35 },
                { id: 'ridgeline_pathfinder', bx: cx - 7.8, bz: showZC - 2.45, col: '#84cc16', rot:  0.20 },
                { id: 'bastion_workhorse',    bx: cx - 3.2, bz: showZC - 2.45, col: '#eab308', rot:  0.10 },
                { id: 'aurelia_envoy',        bx: cx + 3.2, bz: showZC - 2.45, col: '#22d3ee', rot: -0.10 },
                { id: 'velox_redline',        bx: cx + 7.8, bz: showZC - 2.45, col: '#ef4444', rot: -0.20 },
                { id: 'meridian_monarch',     bx: cx - 7.0, bz: showZC + 1.75, col: '#a855f7', rot:  0.40 },
                { id: 'verona_zenith',        bx: cx + 7.0, bz: showZC + 1.75, col: '#f43f5e', rot: -0.40 }
            ];
            const bikeRoot = new THREE.Group();
            for (const sp of bikeSpecs) {
                H.addCyl(sp.bx, yBase + 0.03, sp.bz, 1.22, 0.24, '#334155', true, {}, 16);
                H.addCyl(sp.bx, yBase + 0.27, sp.bz, 1.12, 0.03, sp.col, false, { emissive: sp.col, emissiveIntensity: 0.9 }, 16);
                // Full-height display collider wrapping the pedestal & 3D hoverbike so player cannot walk through bikes (`INT-07`)!
                H.addCollider(sp.bx - 1.20, sp.bx + 1.20, yBase, yBase + 1.75, sp.bz - 0.88, sp.bz + 0.88);
                if (HOVERBIKE_MODELS[sp.id]) {
                    const previewItem = createHoverbikeItem(sp.id);
                    const previewStats = computeHoverbikeStats(previewItem);
                    const bikeMesh = makeHoverbikeMesh(previewStats);
                    bikeMesh.position.set(sp.bx, yBase + 0.36, sp.bz);
                    bikeMesh.rotation.y = sp.rot;
                    bikeRoot.add(bikeMesh);
                }
            }
            appendMergedDisplayGroup(zoneGroup, bikeRoot);
            // Sales & Grav-Drive Tuning Counter tucked cleanly to the West side (`clear of entrance & rear staff door!`)
            H.addBox(cx - 10.6, yBase + 0.03, showZC, 0.95, 1.02, 4.4, '#0f172a', true);
            H.addBox(cx - 10.6, yBase + 1.05, showZC, 1.05, 0.08, 4.5, '#38bdf8', false, { emissive: '#0284c7', emissiveIntensity: 0.55 });
        } else {
            // Clean architectural retail fixture preview (sidewall display shelving flush against demising walls + checkout counter!)
            H.addBox(cx - (innerSpanW * 0.5 - 0.275), yBase + 0.03, showZC, 0.55, 2.20, 4.4, '#64748b', true);
            H.addBox(cx + (innerSpanW * 0.5 - 0.275), yBase + 0.03, showZC, 0.55, 2.20, 4.4, '#64748b', true);
            H.addBox(cx + 2.4, yBase + 0.03, showZC + sideZ * 1.4, 2.4, 0.98, 0.72, '#334155', true);
            H.addBox(cx + 2.4, yBase + 1.01, showZC + sideZ * 1.4, 2.5, 0.07, 0.80, accent, false, { emissive: accent, emissiveIntensity: 0.45 });
        }
    }

    // Left & Right Continuous Full-Depth End-Cap Demising Walls closing the row cleanly (`0` corner slits!)
    if (segments.length > 0) {
        const xFirst = segments[0].x0;
        const xLast  = segments[segments.length - 1].x1;
        H.addBox(xFirst, yBase, divZC, divT, innerH, divD, '#cbd5e1', true);
        H.addBox(xLast,  yBase, divZC, divT, innerH, divD, '#cbd5e1', true);
    }
}

/**
 * Populate ONE complete Galleria Retail Level (`floorIdx = 0` Floor 1 `y = 5.00`, `floorIdx = 1` Floor 2 `y = 10.20`):
 *  - 12 Retail Bays (6 North + 6 South, with Floor 1 Suites 101–102 merged into the 288 m² Hoverbike Flagship)
 *  - Hidden North & South Back-of-House Service Corridors + Heavy Freight Elevators + Service Stairwells
 *  - Sunlit Promenades, Atrium Fountain / Mezzanine Overlook, Grand Atrium Staircases & Panoramic Customer Elevators
 */
export function buildMallGalleriaFloor(H, zoneGroup, { floorIdx, yBase, floorH }) {
    const innerH = floorH - 0.24; // Strictly flush under upper deck/roof slab (`4.96 m`!)
    const baseNum = (floorIdx + 1) * 100;

    // 1. NORTH RETAIL BANK (`z = -22.5..-10.5`, `x = -36..+36` = 72 m)
    const northSegs = [];
    if (floorIdx === 0) {
        // Flagship Double-Bay Hoverbike Dealership (`24 × 12 m` = `288 m²`, Suites 101–102!)
        northSegs.push({
            x0: -36.0, x1: -12.0, suiteNum: 101, accent: '#f97316',
            title: 'APEX GRAV-CRAFT HOVERBIKES • 101–102', isHoverbikeFlagship: true
        });
        const names = ['ATELIER APPAREL • 103', 'ORBITAL OPTICS • 104', 'SOLSTICE BOOKS • 105', 'VERDANT HOME • 106'];
        for (let i = 0; i < 4; i++) {
            northSegs.push({
                x0: -12.0 + i * 12.0, x1: 0.0 + i * 12.0, suiteNum: 103 + i,
                accent: SHOP_ACCENTS[i + 1], title: names[i], skipRightWall: i === 3
            });
        }
    } else {
        const names = ['SKYLINE TECH • 201', 'CYBERNETICS LAB • 202', 'GALLERIA CAFÉ • 203', 'AERO FITNESS • 204', 'CYLINDER CRAFTS • 205', 'HORIZON LOUNGE • 206'];
        for (let i = 0; i < 6; i++) {
            northSegs.push({
                x0: -36.0 + i * 12.0, x1: -24.0 + i * 12.0, suiteNum: baseNum + 1 + i,
                accent: SHOP_ACCENTS[i], title: names[i], skipRightWall: i === 5
            });
        }
    }
    buildRetailRow(H, zoneGroup, { yBase, innerH, floorIdx, sideZ: -1, segments: northSegs });

    // 2. SOUTH RETAIL BANK (`z = +10.5..+22.5`, split around `x = -4.0..+4.0` Main Entrance / Overlook Lounge!)
    const southWSegs = [];
    const southESegs = [];
    const wNames = floorIdx === 0
        ? ['GRAV-GEAR OUTPOST • 107', 'SOLAR BAKERY • 108', 'LUMEN JEWELERS • 109']
        : ['ARTISAN STUDIO • 207', 'ORBITAL RECORDS • 208', 'SILK & THREAD • 209'];
    const eNames = floorIdx === 0
        ? ['BOTANICA TEA • 110', 'NOVA ELECTRONICS • 111', 'TERRACE MARKET • 112']
        : ['ZENITH WATCHES • 210', 'AURORA GALLERY • 211', 'SKYLINE BISTRO • 212'];
    const sw = 32.0 / 3; // `10.667 m` per suite (`128 m²`!)
    for (let i = 0; i < 3; i++) {
        southWSegs.push({
            x0: -36.0 + i * sw, x1: -36.0 + (i + 1) * sw, suiteNum: baseNum + 7 + i,
            accent: SHOP_ACCENTS[6 + i], title: wNames[i], skipRightWall: i === 2
        });
        southESegs.push({
            x0: 4.0 + i * sw, x1: 4.0 + (i + 1) * sw, suiteNum: baseNum + 10 + i,
            accent: SHOP_ACCENTS[9 + i], title: eNames[i], skipRightWall: i === 2
        });
    }
    buildRetailRow(H, zoneGroup, { yBase, innerH, floorIdx, sideZ: 1, segments: southWSegs });
    buildRetailRow(H, zoneGroup, { yBase, innerH, floorIdx, sideZ: 1, segments: southESegs });

    // 3. HIDDEN BACK-OF-HOUSE SERVICE CORRIDORS (North `z = -25.66..-22.50` & South `z = +22.50..+25.66`)
    // Slate industrial floor finish strictly trimmed flush to `±22.61..±25.55` (zero overlap with `±22.50` thresholds!)
    H.addBox(0.0, yBase + 0.014, -24.08, 72.4, 0.016, 2.94, '#475569', false);
    H.addBox(0.0, yBase + 0.032, -24.08, 71.0, 0.010, 0.16, '#facc15', false);
    for (let lx = -30; lx <= 30; lx += 12) {
        H.addBox(lx, yBase + innerH - 0.05, -24.08, 3.6, 0.05, 0.36, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.9 });
    }
    for (const sx of [-1, 1]) {
        H.addBox(sx * 20.0, yBase + 0.014, 24.08, 31.8, 0.016, 2.94, '#475569', false);
        H.addBox(sx * 20.0, yBase + 0.032, 24.08, 30.0, 0.010, 0.16, '#facc15', false);
        for (const lx of [10, 22, 32]) {
            H.addBox(sx * lx, yBase + innerH - 0.05, 24.08, 3.2, 0.05, 0.36, '#f8fafc', false, { emissive: '#e0f2fe', emissiveIntensity: 0.9 });
        }
        // Wall closing South Service Corridor off from the South Main Entrance Vestibule (`x = ±4.0, z = +22.60..+25.66`, 0 mm flush!)
        H.addBox(sx * 4.0, yBase, 24.13, 0.18, innerH, 3.06, '#cbd5e1', true);
    }

    // 4. BACK-OF-HOUSE VERTICAL FREIGHT CORES (West & East Service Stairs + North/South Freight Elevators)
    if (floorIdx === 0) {
        addServiceSwitchbackFlight(H, -1, yBase, yBase + floorH, 12, false);
        addServiceSwitchbackFlight(H,  1, yBase, yBase + floorH, 12, false);
    } else {
        // Floor 2 Service Stairwell Safety Enclosure: full-height South & Back shaft walls + flush L-corner capped pony wall (`INT-08`!)
        for (const s of [-1, 1]) {
            H.addBox(s * 38.795, yBase, -22.42, 5.41, innerH, 0.16, '#475569', true);
            H.addBox(s * 41.58, yBase, -24.00, 0.16, innerH, 3.32, '#475569', true);
            // Flush L-corner pony wall: X-leg spans full `-25.66..-23.96` (covers outer corner!), Z-leg butts flush at `±36.38..±39.90`!
            H.addBox(s * 36.30, yBase, -24.81, 0.16, 1.02, 1.70, '#e5dfd4', true);
            H.addBox(s * 38.14, yBase, -24.04, 3.52, 1.02, 0.16, '#e5dfd4', true);
            // Seamless mitered-flush wood cap rails (0 gap, 0 notch, 0 overlap!)
            H.addBox(s * 36.30, yBase + 1.02, -24.80, 0.20, 0.06, 1.72, '#78350f', false);
            H.addBox(s * 38.15, yBase + 1.02, -24.04, 3.50, 0.06, 0.20, '#78350f', false);
        }
    }
    for (const s of [-1, 1]) {
        // North Heavy-Duty Freight Elevator Shaft (`±38.80..±41.66`, 0 mm flush against exterior wall!)
        // + South Freight Lift (`±38.80..±41.66, +23.30..+25.66`, 0 mm flush against both exterior walls!)
        H.addBox(s * 40.23, yBase, -19.80, 2.86, innerH, 3.00, '#1e293b', true);
        H.addBox(s * 38.76, yBase, -19.80, 0.08, 2.65, 2.20, '#475569', true);
        H.addBox(s * 38.70, yBase + 2.82, -19.80, 0.06, 0.18, 1.60, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.2 });

        H.addBox(s * 40.23, yBase, 24.48, 2.86, innerH, 2.36, '#1e293b', true);
        H.addBox(s * 38.76, yBase, 24.48, 0.08, 2.65, 1.60, '#475569', true);
        H.addBox(s * 38.70, yBase + 2.82, 24.48, 0.06, 0.16, 1.20, '#f59e0b', false, { emissive: '#f59e0b', emissiveIntensity: 1.2 });

        // Concealed Staff Partition (North `z = -10.50`) & Public Restroom Entrance Wall (South `z = +10.50`)
        // Sealed strictly flush from retail storefront end (`±36.00`) to exterior wall (`±41.66`) with `1.80 m` portal (`±36.30..±38.10`)!
        for (const sz of [-1, 1]) {
            H.addBox(s * 36.15, yBase, sz * 10.50, 0.30, innerH, 0.22, '#cbd5e1', true);
            H.addBox(s * 37.20, yBase + 2.55, sz * 10.50, 1.80, innerH - 2.55, 0.22, '#cbd5e1', true);
            H.addBox(s * 39.88, yBase, sz * 10.50, 3.56, innerH, 0.22, '#cbd5e1', true);
        }
        // Flush `INT-06` doorway threshold for South Public Restroom entrance (`z = +10.50`) + Rear Restroom Separation Wall (`z = +18.80`, `±36.09..±41.66`)
        H.addBox(s * 37.20, yBase + 0.014, 10.50, 1.80, 0.016, 0.22, '#94a3b8', false);
        H.addBox(s * 38.875, yBase, 18.80, 5.57, innerH, 0.18, '#cbd5e1', true);

        // Full 1:1 Bottom-Up Public Restroom (`5.57 × 8.10 m`, `4` stalls incl. accessible + `4` sinks + privacy vestibule!)
        const rx0 = s < 0 ? -41.66 : 36.09;
        const rx1 = s < 0 ? -36.09 : 41.66;
        buildPublicRestroom(H, {
            label: `Mall F${floorIdx + 1} ${s < 0 ? 'West' : 'East'} Public Restroom`,
            x0: rx0,
            x1: rx1,
            z0: 10.61,
            z1: 18.71,
            yBase,
            height: innerH,
            stallSide: s < 0 ? '-x' : '+x',
            stallCount: 4,
            sinkCount: 4,
            includeAccessibleStall: true,
            vestibuleDepth: 1.90,
            concourseSign: {
                along: s * 38.88,
                frontFaceZ: 10.39,
                title: s < 0 ? 'WEST RESTROOMS' : 'EAST RESTROOMS',
                subtitle: `FLOOR ${floorIdx + 1} • 4 STALLS • ACCESSIBLE • SINKS`,
                accent: '#38bdf8'
            }
        });

        // Twin Panoramic Glass Customer Elevators flanking West & East Concourses (`x = ±30.5, z = 0.0`)
        H.addBox(s * 30.5, yBase, 0.0, 2.60, innerH, 2.60, '#1e293b', true);
        H.addGlass(s * 29.16, yBase, 0.0, 0.08, 2.65, 1.80, true, '#7dd3fc');
        H.addBox(s * 29.12, yBase + 2.85, 0.0, 0.06, 0.18, 1.40, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 1.3 });
    }

    // 5. PROMENADE LIGHTING & FLOOR-SPECIFIC ATRIUM AMENITIES
    for (const sz of [-1, 1]) {
        for (let lx = -30; lx <= 30; lx += 12) {
            H.addBox(lx, yBase + innerH - 0.05, sz * 8.25, 3.4, 0.05, 1.4, '#f8fafc', false, { emissive: '#fef3c7', emissiveIntensity: 0.85 });
        }
    }

    if (floorIdx === 0) {
        // CENTRAL SUNLIT LIMESTONE FOUNTAIN COURT (`x = 0, z = 0`) + Planters + Mall Directory + Seating
        H.addBox(0.0, yBase + 0.014, 0.0, 16.0, 0.016, 10.6, '#c9d2de', false);
        H.addCyl(0.0, yBase + 0.03, 0.0, 3.20, 0.54, '#cbd5e1', true, {}, 24);
        H.addCyl(0.0, yBase + 0.54, 0.0, 2.75, 0.08, '#38bdf8', false, { emissive: '#0ea5e9', emissiveIntensity: 0.45 }, 24);
        H.addCyl(0.0, yBase + 0.57, 0.0, 0.78, 1.25, '#e2e8f0', true, {}, 18);
        H.addCyl(0.0, yBase + 1.82, 0.0, 1.35, 0.22, '#cbd5e1', false, {}, 20);
        H.addCyl(0.0, yBase + 2.04, 0.0, 0.20, 1.15, '#bae6fd', false, { emissive: '#7dd3fc', emissiveIntensity: 0.7 }, 14);
        // Sculptural planters flanking the fountain court
        for (const px of [-6.2, 6.2]) {
            for (const pz of [-3.6, 3.6]) {
                H.addBox(px, yBase + 0.03, pz, 1.3, 0.65, 1.3, '#64748b', true);
                H.addCyl(px, yBase + 0.68, pz, 0.14, 1.2, '#78350f', true, {}, 8);
                H.addCyl(px, yBase + 1.78, pz, 0.85, 1.25, '#15803d', false, {}, 10);
            }
        }
        // Mall Directory Kiosk tucked cleanly to West side of South Main Entrance (`x = -2.5, z = +17.5`, center lane 100% open!)
        H.addBox(-2.5, yBase, 17.5, 2.2, 2.20, 0.34, '#1e293b', true);
        H.addSign(-2.5, yBase + 1.55, 17.71, 2.0, 0.88, 0, 1, 'SOLSTICE GALLERIA', '24 RETAIL SUITES • HOVERBIKES NW', '#38bdf8');

        // SYMMETRICAL WEST & EAST GRAND ATRIUM STAIRCASES (`5.00 -> 10.20`, 26 steps, `4.20 m` wide!)
        // Grounded solidly down to Floor 1 (`yBase..topY`) so players can NEVER walk under or clip through the stairs (`INT-02/07`)!
        const steps = 26;
        const treadL = 10.0 / steps;
        const stepH  = floorH / steps;
        for (let i = 0; i < steps; i++) {
            const topY = yBase + (i + 1) * stepH;
            // West Grand Stair (`x = -12.0 -> -22.0`)
            H.addBox(-12.0 - (i + 0.5) * treadL, yBase, 0.0, treadL, topY - yBase, 4.20, '#d8d0c0', true);
            // East Grand Stair (`x = +12.0 -> +22.0`)
            H.addBox( 12.0 + (i + 0.5) * treadL, yBase, 0.0, treadL, topY - yBase, 4.20, '#d8d0c0', true);
        }
    } else {
        // FLOOR 2 CONTINUOUS MITERED GLASS ATRIUM & GRAND STAIR BALUSTRADES (`60 mm` clear of steps & slab cutouts!)
        const y2 = yBase;
        H.addGuardrailPath([
            [-12.00, 5.00, -2.16], [-22.06, y2, -2.16], [-22.06, y2, -6.06],
            [ 22.06, y2,   -6.06], [ 22.06, y2, -2.16], [ 12.00, 5.00, -2.16]
        ], y2, 1.02, true);
        H.addGuardrailPath([
            [-12.00, 5.00,  2.16], [-22.06, y2,  2.16], [-22.06, y2,  6.06],
            [ 22.06, y2,    6.06], [ 22.06, y2,  2.16], [ 12.00, 5.00,  2.16]
        ], y2, 1.02, true);

        // Floor 2 South Boulevard Overlook Café & Lounge (`x = -3.8..+3.8, z = +12.5..+24.5`)
        H.addBox(0.0, yBase + 0.014, 18.0, 7.2, 0.016, 11.4, '#334155', false);
        for (const tz of [14.5, 19.0, 23.0]) {
            H.addBox(-1.8, yBase + 0.03, tz, 1.2, 0.76, 1.2, '#78350f', true);
            H.addBox( 1.8, yBase + 0.03, tz, 1.2, 0.76, 1.2, '#78350f', true);
        }
    }
}
