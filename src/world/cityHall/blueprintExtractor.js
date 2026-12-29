/**
 * File: src/world/cityHall/blueprintExtractor.js
 * True 2D Architectural Floor-Plan Extractor & Horizontal Section Slicer
 *
 * Runs any building's actual interior builder (`registry.js`) in zero-GPU `_blueprintMode`
 * to capture every real structural wall, open archway, window, curtain wall, glass balustrade,
 * doorway, staircase, ramp, elevator, structural column, and interior fixture directly from
 * the 3D geometry — plus delegates Index 0 (`Site Plan • Exterior & Grounds`) to `sitePlanExtractor.js`.
 */

import { buildInteriorByType } from '../interiors/registry.js';
import { buildBuildingSitePlan } from './sitePlanExtractor.js';

const BLUEPRINT_CACHE = new Map();

/**
 * Compute exact floor elevation metadata for a building archetype,
 * starting with Index 0: `Site Plan • Exterior & Grounds` right below Floor 1.
 */
function buildFloorDefinitions(bldg, ledger) {
    const flCount = Math.max(1, bldg.floors || ledger.floors || 1);
    const fH = bldg.floorH || ledger.floorH || 3.4;
    const siteDef = {
        index: 0,
        floorLevel: -1,
        isSitePlan: true,
        y0: 0,
        floorH: 1.4,
        cutY: 1.5,
        label: 'Site Plan • Exterior & Grounds'
    };

    if (bldg.type === 'tower') {
        const yBase = 0.34;
        const defs = [siteDef];
        for (let i = 0; i < flCount; i++) {
            defs.push({
                index: i + 1,
                floorLevel: i,
                y0: yBase + i * fH,
                floorH: fH,
                cutY: yBase + i * fH + 1.45,
                label: i === 0
                    ? 'Floor 1 • Grand Lobby'
                    : `Floor ${i + 1} • ${i % 4 === 3 ? 'Executive Lounge' : 'Office Suite'}`
            });
        }
        defs.push({
            index: flCount + 1,
            floorLevel: flCount,
            y0: yBase + flCount * fH,
            floorH: 3.8,
            cutY: yBase + flCount * fH + 1.10,
            isRoof: true,
            label: 'Roof • Observation Deck'
        });
        return defs;
    }

    if (bldg.type === 'moving_storage') {
        const yBase = 0.28;
        return [
            siteDef,
            { index: 1, floorLevel: 0, y0: yBase,          floorH: fH, cutY: yBase + 1.45,          label: 'Floor 1 • Lobby & Tier 1 Vaults' },
            { index: 2, floorLevel: 1, y0: yBase + fH,     floorH: fH, cutY: yBase + fH + 1.45,     label: 'Floor 2 • Tier 2 Estate Vaults' },
            { index: 3, floorLevel: 2, y0: yBase + fH * 2, floorH: fH, cutY: yBase + fH * 2 + 1.45, label: 'Floor 3 • Sovereign Penthouse VIP' }
        ];
    }

    if (bldg.type === 'shopping_mall') {
        const yBase = 0.28;
        return [
            siteDef,
            { index: 1, floorLevel: 0, y0: yBase,      floorH: fH, cutY: yBase + 1.50,      label: 'Floor 1 • Main Concourse & Docks' },
            { index: 2, floorLevel: 1, y0: yBase + fH, floorH: fH, cutY: yBase + fH + 1.50, label: 'Floor 2 • Upper Gallery & Freight' }
        ];
    }

    if (bldg.type === 'city_hall') {
        const yBase = (bldg.terraceH || 1.20) + 0.20;
        return [
            siteDef,
            { index: 1, floorLevel: 0, y0: yBase,      floorH: fH, cutY: yBase + 1.50,      label: 'Floor 1 • Cartography & Municipal Planning' },
            { index: 2, floorLevel: 1, y0: yBase + fH, floorH: fH, cutY: yBase + fH + 1.50, label: 'Floor 2 • Council Chamber & Public Records' }
        ];
    }

    if (bldg.type === 'library') {
        const yBase = (bldg.terraceH || 0.80) + 0.20;
        return [
            siteDef,
            { index: 1, floorLevel: 0, y0: yBase,          floorH: fH, cutY: yBase + 1.50,          label: 'Floor 1 • Grand Rotunda & Halls 1A–1D' },
            { index: 2, floorLevel: 1, y0: yBase + fH,     floorH: fH, cutY: yBase + fH + 1.50,     label: 'Floor 2 • Mezzanine & Galleries 2A–2D' },
            { index: 3, floorLevel: 2, y0: yBase + fH * 2, floorH: fH, cutY: yBase + fH * 2 + 1.50, label: 'Floor 3 • Upper Rotunda & Halls 3A–3D' }
        ];
    }

    if (bldg.type === 'apartment') {
        const yBase = 0.28;
        return [
            siteDef,
            ...Array.from({ length: flCount }, (_, i) => ({
                index: i + 1,
                floorLevel: i,
                y0: yBase + i * fH,
                floorH: fH,
                cutY: yBase + i * fH + 1.45,
                label: i === 0 ? 'Floor 1 • Lobby & Suites' : `Floor ${i + 1} • Residential Suites`
            }))
        ];
    }

    if (bldg.type === 'house') {
        const yBase = 0.26;
        const yB = yBase - 2.95;
        if (bldg.customPlan && bldg.customPlan.floorPlans) {
            const defs = [siteDef];
            for (let i = 0; i < bldg.customPlan.floorPlans.length; i++) {
                const fp = bldg.customPlan.floorPlans[i];
                if (fp.level === -1) {
                    defs.push({
                        index: defs.length,
                        floorLevel: -2,
                        y0: yB,
                        floorH: 2.95,
                        cutY: yB + 1.45,
                        label: fp.label
                    });
                } else {
                    defs.push({
                        index: defs.length,
                        floorLevel: fp.level,
                        y0: yBase + fp.level * fH,
                        floorH: fH,
                        cutY: yBase + fp.level * fH + 1.45,
                        label: fp.label
                    });
                }
            }
            return defs;
        }
        const basementDef = {
            index: 1,
            floorLevel: -2,
            y0: yB,
            floorH: 2.95,
            cutY: yB + 1.45,
            label: 'Basement • Rec Lounge, Laundry & Utility'
        };
        return flCount >= 2
            ? [
                siteDef,
                basementDef,
                { index: 2, floorLevel: 0, y0: yBase,      floorH: fH, cutY: yBase + 1.45,      label: 'Floor 1 • Living, Study & Garage' },
                { index: 3, floorLevel: 1, y0: yBase + fH, floorH: fH, cutY: yBase + fH + 1.45, label: 'Floor 2 • Bedrooms & Bath' }
              ]
            : [
                siteDef,
                basementDef,
                { index: 2, floorLevel: 0, y0: yBase, floorH: fH, cutY: yBase + 1.45, label: 'Floor 1 • Residence & Attached Garage' }
              ];
    }

    const yBase = 0.28;
    return [
        siteDef,
        { index: 1, floorLevel: 0, y0: yBase, floorH: fH, cutY: yBase + 1.45, label: 'Floor 1 • Main Level' }
    ];
}

/**
 * Lightweight canonical room labels synced to each archetype's real coordinates.
 */
function getRoomAnnotations(bldg, floorIdx) {
    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const notes = [];

    if (bldg.type === 'city_hall') {
        if (floorIdx === 0) {
            notes.push(
                { ux: 0, uz: 0, label: 'CIVIC ROTUNDA', sub: '14m × 14m' },
                { ux: -20.1, uz: 4.0, label: 'CARTOGRAPHY HALL', sub: 'MAP TABLE' },
                { ux: 20.1, uz: 4.0, label: 'MUNICIPAL', sub: 'PLANNING' },
                { ux: 0, uz: 14.5, label: 'ENTRY VESTIBULE' }
            );
        } else {
            notes.push(
                { ux: 0, uz: 0, label: 'ROTUNDA WELL', sub: 'OPEN BELOW' },
                { ux: -20.1, uz: 4.0, label: 'CITY COUNCIL', sub: 'CHAMBER' },
                { ux: 20.1, uz: 4.0, label: 'PUBLIC RECORDS', sub: 'ARCHIVE' },
                { ux: 0, uz: 14.5, label: 'OVERLOOK GALLERY' }
            );
        }
    } else if (bldg.type === 'library') {
        const flNum = floorIdx + 1;
        notes.push(
            { ux: 0, uz: 0, label: floorIdx === 0 ? 'LIBRARY ROTUNDA' : 'ROTUNDA WELL', sub: floorIdx === 0 ? '16m × 16m • 3-STORY' : 'OPEN BELOW' },
            {
                ux: -20.1,
                uz: 14.6,
                label: floorIdx === 0 ? 'IMPLEMENTATION PLANS' : floorIdx === 1 ? 'PROJECT CREATION NOTES' : `SUBJECT HALL ${flNum}A`,
                sub: floorIdx === 0 ? 'HALL 1A • PLAN VISUALIZER' : floorIdx === 1 ? 'HALL 2A • DEV ARCHIVES' : 'RESERVED WING'
            },
            {
                ux: -20.1,
                uz: -3.4,
                label: floorIdx === 0 ? 'PROPOSAL ROOM' : `SUBJECT HALL ${flNum}B`,
                sub: floorIdx === 0 ? 'HALL 1B • PROPOSALS' : 'RESERVED WING'
            },
            {
                ux: 20.1,
                uz: 14.6,
                label: floorIdx === 0 ? 'TO-DO LIST' : `SUBJECT HALL ${flNum}C`,
                sub: floorIdx === 0 ? 'HALL 1C • PROJECT BOARD' : 'RESERVED WING'
            },
            {
                ux: 20.1,
                uz: -3.4,
                label: floorIdx === 0 ? 'CONCEPT LAB' : `SUBJECT HALL ${flNum}D`,
                sub: floorIdx === 0 ? 'HALL 1D • HOLODECK POD' : 'RESERVED WING'
            },
            {
                ux: 0,
                uz: 17.5,
                label: floorIdx === 0 ? 'ENTRY VESTIBULE' : floorIdx === 1 ? 'READING LOUNGE' : 'STUDY OVERLOOK',
                sub: floorIdx === 0 ? 'REFERENCE DESKS' : 'ROTUNDA GALLERY'
            }
        );
    } else if (bldg.type === 'house') {
        const hasGarage = Boolean(bldg.garage);
        if (bldg.customPlan && bldg.customPlan.floorPlans) {
            const targetLevel = floorIdx === -2 ? -1 : floorIdx;
            const fp = bldg.customPlan.floorPlans.find(f => f.level === targetLevel);
            if (fp) {
                for (let i = 0; i < fp.rooms.length; i++) {
                    const rm = fp.rooms[i];
                    notes.push({ ux: rm.cx, uz: rm.cz, label: rm.name.toUpperCase(), sub: rm.variantName });
                }
            }
            if (floorIdx === 0 && hasGarage) {
                const gW = bldg.garage.w || 3.7;
                const gD = bldg.garage.d || 6.5;
                const gFront = hd + (bldg.garage.frontProud || 0.30);
                notes.push({ ux: hw + gW * 0.5, uz: gFront - gD * 0.5, label: 'GARAGE' });
            }
        } else if (floorIdx === -2) {
            notes.push(
                { ux: -1.65, uz: 2.75, label: 'REC LOUNGE' },
                { ux: -1.85, uz: -hd + 1.55, label: 'LAUNDRY' },
                { ux: hw - 1.55, uz: -hd + 1.55, label: 'UTILITY / HVAC' },
                { ux: -hw + 1.45, uz: -0.55, label: 'STORAGE' }
            );
        } else if (floorIdx === 0) {
            notes.push(
                { ux: -1.6, uz: 2.6, label: 'LIVING' },
                { ux: -2.0, uz: -Math.max(2.1, hd * 0.40), label: 'KITCHEN & DINING' },
                { ux: 2.65, uz: (-hd + 0.24 - 3.45) * 0.5, label: (bldg.floors || 1) >= 2 ? 'STUDY' : 'BATH' }
            );
            if ((bldg.floors || 1) === 1) {
                const gDoorZ = hd - 1.55;
                const brFrontZ = Math.min(hd - 2.30, gDoorZ - 0.72);
                notes.push({ ux: 2.5, uz: (0.90 + brFrontZ) * 0.5, label: 'BEDROOM' });
            }
            if (hasGarage) {
                const gW = bldg.garage.w || 3.7;
                const gD = bldg.garage.d || 6.5;
                const gFront = hd + (bldg.garage.frontProud || 0.30);
                notes.push({ ux: hw + gW * 0.5, uz: gFront - gD * 0.5, label: 'GARAGE' });
            }
        } else {
            notes.push(
                { ux: -1.9, uz: (hd - 0.24) * 0.5, label: 'MASTER BED' },
                { ux: -1.9, uz: -(hd - 0.24) * 0.5, label: 'GUEST BED' },
                { ux: 2.2, uz: (2.8 + hd - 0.24) * 0.5, label: 'READING NOOK' },
                { ux: 2.2, uz: (-hd + 0.24 - 4.10) * 0.5, label: 'BATH' }
            );
        }
    } else if (bldg.type === 'apartment') {
        const corrHW = 1.65;
        const lobbyZ = hd - 8.6;
        const unitStartZ = -hd + 0.24;
        const unitCountSide = Math.max(2, Math.floor((lobbyZ - unitStartZ) / 10.8));
        const unitLen = (lobbyZ - unitStartZ) / unitCountSide;
        const bathOff0 = Math.max(4.35, unitLen * 0.42);
        const bathOff1 = Math.max(bathOff0 + 2.75, unitLen * 0.64);

        notes.push({ ux: 0, uz: lobbyZ + 3.8, label: floorIdx === 0 ? 'LOBBY' : `F${floorIdx + 1} LOUNGE` });
        if (floorIdx > 0) notes.push({ ux: 0, uz: hd + 1.05, label: 'GLASS BALCONY' });

        for (const side of [-1, 1]) {
            const wallUX = side * corrHW;
            const outerUX = side * (hw - 0.24);
            const uW = Math.abs(outerUX - wallUX);
            const dBath = Math.min(2.90, Math.max(2.35, uW * 0.39));
            const uxAt = (d) => wallUX + side * d;

            for (let ui = 0; ui < unitCountSide; ui++) {
                const z0 = unitStartZ + ui * unitLen;
                const z1 = z0 + unitLen;
                const uNum = (floorIdx + 1) * 100 + ui * 2 + (side > 0 ? 1 : 2);
                notes.push(
                    { ux: uxAt(uW * 0.65), uz: z0 + 1.8, label: `APT ${uNum}`, sub: 'KITCHEN' },
                    { ux: uxAt(dBath + (uW - dBath) * 0.5), uz: z0 + (bathOff0 + bathOff1) * 0.5, label: 'LIVING' },
                    { ux: uxAt(dBath * 0.5), uz: z0 + (bathOff0 + bathOff1) * 0.5, label: 'BATH' },
                    { ux: uxAt(uW * 0.5), uz: (z0 + bathOff1 + z1) * 0.5, label: 'BEDROOM' }
                );
            }
        }
    } else if (bldg.type === 'tower') {
        if (floorIdx >= (bldg.floors || 8)) {
            notes.push({ ux: 0, uz: hd * 0.45, label: 'ROOF OBSERVATION DECK' });
        } else if (floorIdx === 0) {
            notes.push({ ux: 0, uz: hd * 0.52, label: 'GRAND TOWER LOBBY' });
        } else {
            notes.push(
                { ux: (-hw - 6.2) * 0.5, uz: (5.4 + hd) * 0.5, label: 'CONFERENCE' },
                { ux: (-hw - 6.2) * 0.5, uz: (-hd - 6.4) * 0.5, label: 'EXEC SUITE', sub: 'LOCKED' },
                { ux: hw * 0.56, uz: hd * 0.46, label: floorIdx % 4 === 3 ? 'LOUNGE' : 'WORKSTATIONS' },
                { ux: hw * 0.68, uz: -hd * 0.55, label: 'BREAKROOM' }
            );
        }
    } else if (bldg.type === 'supermarket') {
        notes.push(
            { ux: 0, uz: 14.0, label: 'CHECKOUT LANES' },
            { ux: 0, uz: 1.5, label: 'GROCERY AISLES' },
            { ux: 0, uz: -15.8, label: 'REAR STOCKROOM' },
            { ux: 0, uz: -hd - 1.8, label: '2-BAY DOCK' }
        );
    } else if (bldg.type === 'moving_storage') {
        notes.push({ ux: 0, uz: 18.8, label: floorIdx === 0 ? 'LEASING LOBBY' : floorIdx === 1 ? 'F2 VESTIBULE' : 'SKY LOBBY' });
        if (floorIdx === 0) {
            const centers = [9.3, -0.1, -9.5, -18.9];
            for (const side of [-1, 1]) {
                for (let k = 0; k < centers.length; k++) {
                    const uNum = side < 0 ? k + 1 : k + 5;
                    notes.push({ ux: side * 10.2, uz: centers[k], label: `T1-0${uNum}` });
                }
            }
        } else if (floorIdx === 1) {
            const centers = [4.6, -14.2];
            for (const side of [-1, 1]) {
                for (let k = 0; k < centers.length; k++) {
                    const uNum = side < 0 ? k + 1 : k + 3;
                    notes.push({ ux: side * 13.2, uz: centers[k], label: `T2-0${uNum}` });
                }
            }
        } else {
            notes.push({ ux: 0, uz: -3.5, label: 'PENTHOUSE VAULT T3-01', sub: '2,450 m²' });
        }
    } else if (bldg.type === 'shopping_mall') {
        notes.push(
            { ux: 0, uz: 2.0, label: floorIdx === 0 ? 'SKYLIGHT ATRIUM' : 'OPEN ATRIUM WELL' },
            { ux: 0, uz: -26.8, label: floorIdx === 0 ? 'FREIGHT RECEIVING HALL' : 'F2 FREIGHT CORRIDOR' }
        );
        if (floorIdx === 0) notes.push({ ux: 0, uz: -hd - 1.8, label: '3-BAY SEMI LOADING DOCK' });
        const baseNum = (floorIdx + 1) * 100;
        const bayCenters = [17, 7, -3, -13];
        for (const side of [-1, 1]) {
            for (let k = 0; k < bayCenters.length; k++) {
                const sNum = baseNum + (side < 0 ? k + 1 : k + 5);
                notes.push(
                    { ux: side * 26.5, uz: bayCenters[k], label: sNum === 101 ? 'SUITE 101' : `${sNum}`, sub: sNum === 101 ? 'HOVERBIKES' : '' },
                    { ux: side * 40.8, uz: bayCenters[k], label: `STK ${sNum}` }
                );
            }
        }
    }

    return notes;
}

/**
 * Run the building's true interior builder in headless blueprint mode and cache its ledger.
 */
export function extractBuildingBlueprint(bldg) {
    if (!bldg) return null;
    const cacheKey = `${bldg.type}|${bldg.seed}|${bldg.w}|${bldg.d}|${bldg.floors || 1}|${bldg.facing || 1}|${bldg.garage ? bldg.garage.side : 0}|${bldg.terraceH || 0}`;
    if (BLUEPRINT_CACHE.has(cacheKey)) {
        return BLUEPRINT_CACHE.get(cacheKey);
    }

    const dryTarget = {
        ...bldg,
        originS: 0,
        originZ: 0,
        rot: 0,
        thv: 0,
        baseH: 0,
        _blueprintMode: true
    };

    let built = null;
    try {
        built = buildInteriorByType(dryTarget);
    } catch (err) {
        console.error('[BlueprintExtractor] Failed to extract', bldg.type, err);
        return null;
    }

    const ledger = built && built.compiled ? built.compiled.planLedger : null;
    if (!ledger) return null;

    const rawElevs = built.elevators || (built.elevator ? [built.elevator] : []);
    const mirror = ledger.mirror || built.mirror || 1;
    const facing = ledger.facing || bldg.facing || 1;

    const elevators = rawElevs.map(el => ({
        ux: el.ux != null ? el.ux : (el.lx != null ? el.lx * mirror : 0),
        uz: el.uz != null ? el.uz : (el.lz != null ? el.lz * facing : 0),
        halfW: el.halfW || 1.5,
        halfD: el.halfD || 1.5,
        maxFloor: el.maxFloor != null ? el.maxFloor : (bldg.floors || 1) - 1,
        label: el.label || 'ELEV'
    }));

    const floorDefs = buildFloorDefinitions(bldg, ledger);
    const data = {
        bldg,
        ledger,
        elevators,
        floorDefs,
        mirror,
        facing,
        // Horizontal screen parity so Front Entrance sits at BOTTOM and 3D Right = Blueprint Right
        xSign: facing * mirror
    };

    BLUEPRINT_CACHE.set(cacheKey, data);
    return data;
}

/**
 * Slice a building's extracted blueprint at `floorIdx` (`0 = Exterior Site Plan`, `1..N = Interior Floors`).
 */
export function sliceBuildingFloor(bpData, floorIdx = 1) {
    if (!bpData || !bpData.ledger) return null;
    const { bldg, ledger, elevators, floorDefs, xSign } = bpData;
    const clampedIdx = Math.max(0, Math.min(floorDefs.length - 1, floorIdx));
    const fDef = floorDefs[clampedIdx];

    if (fDef.isSitePlan) {
        return buildBuildingSitePlan(bpData, fDef, floorDefs.length);
    }

    const interiorLevel = fDef.floorLevel != null ? fDef.floorLevel : Math.max(0, clampedIdx - 1);
    const y0 = fDef.y0;
    const fH = fDef.floorH;
    const cutY = fDef.cutY;

    // Keep interior floor plans cleanly cropped to the building + attached porch/portico/balcony/dock
    const hw = bldg.w * 0.5;
    const hd = bldg.d * 0.5;
    const clipX = bldg.type === 'house' && bldg.garage ? hw + (bldg.garage.w || 3.7) + 1.5 : hw + 4.8;
    const clipZFront = hd + 4.8;
    const clipZBack = bldg.type === 'supermarket' || bldg.type === 'shopping_mall' ? hd + 4.8 : hd + 2.0;
    const withinInteriorCrop = (ux, uz) =>
        Math.abs(ux) <= clipX && uz <= clipZFront && uz >= -clipZBack;

    const mapX = (ux) => ux * xSign;
    const mapY = (uz) => uz;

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
    const colliders = [];

    let minX = -hw;
    let maxX = hw;
    let minY = -hd;
    let maxY = hd;
    const expandBounds = (x0, x1, yA, yB) => {
        if (x0 < minX) minX = x0;
        if (x1 > maxX) maxX = x1;
        if (yA < minY) minY = yA;
        if (yB > maxY) maxY = yB;
    };

    // 1. Floor Slabs on this level
    for (let i = 0; i < ledger.slabs.length; i++) {
        const s = ledger.slabs[i];
        const dy = s.yTop - y0;
        const isDockFloor0 = interiorLevel === 0 && dy > 0.45 && dy <= 1.15 && s.thickness >= 0.8;
        if ((dy >= -0.45 && dy <= 0.52) || isDockFloor0) {
            if (s.sx > clipX * 2 + 1.0 || s.sz > clipZFront + clipZBack + 1.0) continue;
            if (!withinInteriorCrop(s.ux, s.uz)) continue;
            const cx = mapX(s.ux);
            const cy = mapY(s.uz);
            slabs.push({ cx, cy, w: s.sx, d: s.sz, style: s.style, isOverlay: s.thickness < 0.06 });
            expandBounds(cx - s.sx * 0.5, cx + s.sx * 0.5, cy - s.sz * 0.5, cy + s.sz * 0.5);
        }
    }
    // 2. Doors on this level (record exact 3D swing orientation `swingSign` for accurate CAD arcs!)
    const swingSign = bpData.facing >= 0 ? 1 : -1;
    const floorDoors = [];
    for (let i = 0; i < ledger.doors.length; i++) {
        const d = ledger.doors[i];
        if (Math.abs(d.y0 - y0) <= 0.65) {
            const rec = { ...d, cx: mapX(d.ux), cy: mapY(d.uz), swingSign };
            floorDoors.push(rec);
            doors.push(rec);
        }
    }

    // 3. Solid Wall Segments slicing through `cutY`
    for (let i = 0; i < ledger.walls.length; i++) {
        const w = ledger.walls[i];
        if (w.y0 <= cutY && w.y1 >= cutY) {
            const ax = mapX(w.x0);
            const bx = mapX(w.x1);
            const ay = mapY(w.z0);
            const by = mapY(w.z1);
            walls.push({ x0: ax, y0: ay, x1: bx, y1: by, thick: w.thick, alongX: w.alongX });

            const cx = (ax + bx) * 0.5;
            const cy = (ay + by) * 0.5;
            const chw = w.alongX ? Math.abs(bx - ax) * 0.5 : w.thick * 0.5;
            const chd = w.alongX ? w.thick * 0.5 : Math.abs(by - ay) * 0.5;
            colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Wall' });
            expandBounds(cx - chw, cx + chw, cy - chd, cy + chd);
        }
    }

    // 4. Wall Openings -> Windows vs Open Archways (walk-through gaps without doors)
    for (let i = 0; i < ledger.openings.length; i++) {
        const op = ledger.openings[i];
        if (op.wallY0 > cutY || op.wallY1 < cutY) continue;

        const ax = mapX(op.x0);
        const bx = mapX(op.x1);
        const ay = mapY(op.z0);
        const by = mapY(op.z1);
        const cx = (ax + bx) * 0.5;
        const cy = (ay + by) * 0.5;

        if (op.glass) {
            windows.push({ x0: ax, y0: ay, x1: bx, y1: by, thick: op.thick, alongX: op.alongX });
            const chw = op.alongX ? Math.abs(bx - ax) * 0.5 : op.thick * 0.5;
            const chd = op.alongX ? op.thick * 0.5 : Math.abs(by - ay) * 0.5;
            colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Window / Glass Partition' });
        } else if (op.sillH <= 0.25 && op.y1 >= y0 + 1.6) {
            const hasDoor = floorDoors.some(
                d => d.alongX === op.alongX && Math.hypot(d.cx - cx, d.cy - cy) < Math.max(0.9, op.width * 0.35)
            );
            if (!hasDoor) {
                archways.push({
                    x0: ax, y0: ay, x1: bx, y1: by,
                    cx, cy, width: op.width, thick: op.thick, alongX: op.alongX
                });
            }
        }
    }

    // 5. Skyscraper Curtain Walls
    for (let i = 0; i < ledger.curtainWalls.length; i++) {
        const cw = ledger.curtainWalls[i];
        if (cw.y0 <= cutY && cw.y1 >= cutY) {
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
            colliders.push({ kind: 'box', cx, cy, hw: chw, hd: chd, label: 'Curtain Wall Glass' });
        }
    }

    // 6. Glass Railings & Balcony Balustrades
    for (let i = 0; i < ledger.glassRails.length; i++) {
        const gr = ledger.glassRails[i];
        if (!withinInteriorCrop(gr.ux, gr.uz)) continue;
        if (gr.y0 >= y0 - 0.15 && gr.y0 <= y0 + 0.55 && gr.sy <= 1.8) {
            const cx = mapX(gr.ux);
            const cy = mapY(gr.uz);
            glassRails.push({ cx, cy, w: gr.sx, d: gr.sz });
            if (gr.collide) {
                colliders.push({ kind: 'box', cx, cy, hw: gr.sx * 0.5, hd: gr.sz * 0.5, label: 'Glass Railing' });
            }
        }
    }

    // 7. Staircases & Ramps touching this floor
    for (let i = 0; i < ledger.stairs.length; i++) {
        const st = ledger.stairs[i];
        const midX = st.axis === 'z' ? st.ux : (st.uxStart + st.uxEnd) * 0.5;
        const midZ = st.axis === 'z' ? (st.uzStart + st.uzEnd) * 0.5 : st.uz;
        if (!withinInteriorCrop(midX, midZ)) continue;
        const sMinY = Math.min(st.yStart, st.yEnd);
        const sMaxY = Math.max(st.yStart, st.yEnd);
        if (sMaxY < y0 - 0.25 || sMinY > y0 + fH - 0.25) continue;

        const risesFromHere = Math.abs(st.yStart - y0) <= 0.75 && st.yEnd > st.yStart;
        const descendsFromHere = Math.abs(st.yEnd - y0) <= 0.75 && st.yEnd > st.yStart;
        const dirTag = risesFromHere ? 'UP' : descendsFromHere ? 'DN' : 'STAIR';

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
                dirTag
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
                dirTag
            });
        }
    }

    for (let i = 0; i < ledger.ramps.length; i++) {
        const rp = ledger.ramps[i];
        if (!withinInteriorCrop((rp.uxStart + rp.uxEnd) * 0.5, rp.uz)) continue;
        const rMinY = Math.min(rp.yStart, rp.yEnd);
        const rMaxY = Math.max(rp.yStart, rp.yEnd);
        if (rMaxY < y0 - 0.3 || rMinY > y0 + fH - 0.3) continue;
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

    // 8. Elevators serving this floor
    const floorElevators = [];
    for (let i = 0; i < elevators.length; i++) {
        const el = elevators[i];
        if (interiorLevel <= el.maxFloor) {
            floorElevators.push({
                cx: mapX(el.ux),
                cy: mapY(el.uz),
                hw: el.halfW,
                hd: el.halfD,
                label: el.label || 'ELEV'
            });
        }
    }

    // 9. Structural Columns vs Interior Fixtures
    for (let i = 0; i < ledger.fixtures.length; i++) {
        const fx = ledger.fixtures[i];
        if (!withinInteriorCrop(fx.ux, fx.uz)) continue;
        const isTallColumn = fx.y0 <= cutY && fx.y1 >= cutY && fx.sy >= 2.25;
        const isFloorFixture = fx.y0 >= y0 - 0.28 && fx.y0 <= y0 + 1.55 && fx.sy >= 0.06 && fx.y0 < y0 + fH - 0.6;
        if (!isTallColumn && !isFloorFixture) continue;

        const cx = mapX(fx.ux);
        const cy = mapY(fx.uz);
        if (isTallColumn && !fx.collide && (fx.sx > 3.0 || fx.sz > 3.0)) continue;

        if (isTallColumn) {
            const isSmallMullion = fx.kind === 'box' && fx.sx <= 0.38 && fx.sz <= 0.38 && !fx.collide;
            if (isSmallMullion) continue;
            columns.push({
                kind: fx.kind,
                cx, cy,
                w: fx.sx || (fx.r * 2),
                d: fx.sz || (fx.r * 2),
                r: fx.r || 0
            });
            if (fx.collide) {
                colliders.push(
                    fx.kind === 'cyl'
                        ? { kind: 'cyl', cx, cy, r: fx.r, label: 'Column' }
                        : { kind: 'box', cx, cy, hw: fx.sx * 0.5, hd: fx.sz * 0.5, label: 'Column / Structure' }
                );
            }
        } else {
            if (!fx.collide && fx.sy < 0.04 && (fx.sx < 0.35 || fx.sz < 0.35)) continue;
            fixtures.push({
                kind: fx.kind,
                cx, cy,
                w: fx.sx || (fx.r * 2),
                d: fx.sz || (fx.r * 2),
                r: fx.r || 0,
                col: fx.col,
                collide: fx.collide,
                isLowFloorDeco: !fx.collide && fx.sy <= 0.06
            });
            if (fx.collide && fx.y1 > y0 + 0.48) {
                colliders.push(
                    fx.kind === 'cyl'
                        ? { kind: 'cyl', cx, cy, r: fx.r, label: 'Fixture' }
                        : { kind: 'box', cx, cy, hw: fx.sx * 0.5, hd: fx.sz * 0.5, label: 'Fixture / Furniture' }
                );
            }
        }
    }

    const annotations = getRoomAnnotations(bldg, interiorLevel).map(n => ({
        ...n,
        cx: mapX(n.ux),
        cy: mapY(n.uz)
    }));

    return {
        isSitePlan: false,
        floorDef: fDef,
        floorIdx: clampedIdx,
        totalFloors: floorDefs.length,
        bounds: { minX, maxX, minY, maxY, w: maxX - minX, d: maxY - minY },
        slabs,
        walls,
        windows,
        archways,
        doors,
        curtainWalls,
        glassRails,
        stairs,
        ramps,
        elevators: floorElevators,
        columns,
        fixtures,
        annotations,
        colliders
    };
}

/**
 * Test whether a circular probe of radius `probeR` at blueprint `(px, py)` collides with any
 * wall, column, railing, or solid fixture on the sliced floor or site plan.
 */
export function testHitboxClearance(slice, px, py, probeR = 0.45) {
    if (!slice || !slice.colliders) return { blocked: false, hitLabel: '' };
    const cols = slice.colliders;
    for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.kind === 'cyl') {
            if (Math.hypot(px - c.cx, py - c.cy) < c.r + probeR) {
                return { blocked: true, hitLabel: c.label || 'Obstacle' };
            }
        } else {
            const dx = Math.max(0, Math.abs(px - c.cx) - c.hw);
            const dy = Math.max(0, Math.abs(py - c.cy) - c.hd);
            if (dx * dx + dy * dy < probeR * probeR) {
                return { blocked: true, hitLabel: c.label || 'Wall' };
            }
        }
    }
    return { blocked: false, hitLabel: '' };
}