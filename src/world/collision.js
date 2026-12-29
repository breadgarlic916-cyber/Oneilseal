/**
 * Unified 3D Oriented-Box & Cylinder Collision + Surface/Ceiling Height Engine
 *
 * Box collider stride (8 floats): [s, z, halfW, halfD, baseH, topH, cosA, sinA]
 * Cylinder collider stride (5 floats): [s, z, radius, baseH, topH]
 *
 * Pre-filters colliders by elevation (`yFilter`) before OBB rotation math so full-height
 * multi-floor skyscrapers stay super fast on every frame.
 */

import { CONFIG } from '../config.js';
import { player, built, activeCylGroup } from '../state.js';
import { wrapAngle, groundAt } from '../math.js';
import { getLoadedInteriors } from './interiors.js';

function hitBox(s, z, pad, arr, i) {
    const dx = s - arr[i];
    const dz = z - arr[i + 1];
    const hw = arr[i + 2];
    const hd = arr[i + 3];
    const bound = hw + hd + pad;
    if (dx > bound || dx < -bound || dz > bound || dz < -bound) return false;
    const ca = arr[i + 6];
    const sa = arr[i + 7];
    const lx = dx * ca + dz * sa;
    const lz = -dx * sa + dz * ca;
    return lx > -(hw + pad) && lx < hw + pad && lz > -(hd + pad) && lz < hd + pad;
}

function hitCyl(s, z, pad, arr, i) {
    const dx = s - arr[i];
    const dz = z - arr[i + 1];
    const r = arr[i + 2] + pad;
    return dx * dx + dz * dz < r * r;
}

function isSkipped(source, idx) {
    const r = source._skipRanges;
    if (!r) return false;
    for (let k = 0; k < r.length; k += 2) {
        if (idx >= r[k] && idx < r[k + 1]) return true;
    }
    return false;
}

function forEachNearbyCollider(theta, z, pad, yFilter, onHit) {
    const grp = activeCylGroup();
    const loadedInts = getLoadedInteriors();

    // 0. All loaded nearby building & facility interiors (pre-filtered by height before OBB rotation math)
    for (let m = 0; m < loadedInts.length; m++) {
        const ent = loadedInts[m];
        if (ent.cyl !== player.cylinder) continue;
        const s = wrapAngle(theta - ent.thv) * CONFIG.RADIUS;
        const bb = ent.bb;
        if (s < bb[0] - pad || s > bb[2] + pad || z < bb[1] - pad || z > bb[3] + pad) continue;
        const arr = ent.boxes;
        for (let i = 0; i < arr.length; i += 8) {
            if (!yFilter(arr[i + 4], arr[i + 5])) continue;
            if (hitBox(s, z, pad, arr, i)) {
                if (onHit(arr[i + 4], arr[i + 5])) return true;
            }
        }
        for (const d of ent.doors) {
            if (!d.open && yFilter(d.colBox[4], d.colBox[5]) && hitBox(s, z, pad, d.colBox, 0)) {
                if (onHit(d.colBox[4], d.colBox[5])) return true;
            }
        }
    }

    // 1. Spawn plaza & trail (fountain tiers, benches, plaza/trail trees)
    const sc = grp.userData.spawnCols;
    if (sc) {
        const s = wrapAngle(theta - sc.thv) * CONFIG.RADIUS;
        const bb = sc.bb;
        if (s >= bb[0] - pad && s <= bb[2] + pad && z >= bb[1] - pad && z <= bb[3] + pad) {
            const boxes = sc.boxes;
            for (let i = 0; i < boxes.length; i += 8) {
                if (!yFilter(boxes[i + 4], boxes[i + 5])) continue;
                if (hitBox(s, z, pad, boxes, i)) {
                    if (onHit(boxes[i + 4], boxes[i + 5])) return true;
                }
            }
            const cyls = sc.cyls;
            for (let i = 0; i < cyls.length; i += 5) {
                if (!yFilter(cyls[i + 3], cyls[i + 4])) continue;
                if (hitCyl(s, z, pad, cyls, i)) {
                    if (onHit(cyls[i + 3], cyls[i + 4])) return true;
                }
            }
        }
    }

    // 2. Streamed cities (buildings, stepped roofs, supermarket, roundabout island, city & woodland trees)
    for (const c of built.cities) {
        if (c.cyl !== player.cylinder) continue;
        const s = wrapAngle(theta - c.thv) * CONFIG.RADIUS;
        const rad = (c.colRad || c.r * 3.5) + pad;
        if (Math.abs(s - c.sc) > rad || Math.abs(z - c.zc) > rad) continue;

        if (c.boxCols) {
            const arr = c.boxCols;
            for (let i = 0; i < arr.length; i += 8) {
                if (isSkipped(c, i) || !yFilter(arr[i + 4], arr[i + 5])) continue;
                if (hitBox(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 4], arr[i + 5])) return true;
                }
            }
        }
        if (c.cylCols) {
            const arr = c.cylCols;
            for (let i = 0; i < arr.length; i += 5) {
                if (!yFilter(arr[i + 3], arr[i + 4])) continue;
                if (hitCyl(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 3], arr[i + 4])) return true;
                }
            }
        }
    }

    // 3. Streamed highway segments (maglev pylons, elevated guideway, station halls/canopies/columns, EV stops)
    for (const sg of built.segs) {
        if (sg.cyl !== player.cylinder || !sg.boxCols) continue;
        const s = wrapAngle(theta - sg.thv) * CONFIG.RADIUS;
        const bb = sg.bb;
        if (s < bb[0] - pad || s > bb[2] + pad || z < bb[1] - pad || z > bb[3] + pad) continue;
        const arr = sg.boxCols;
        for (let i = 0; i < arr.length; i += 8) {
            if (isSkipped(sg, i) || !yFilter(arr[i + 4], arr[i + 5])) continue;
            if (hitBox(s, z, pad, arr, i)) {
                if (onHit(arr[i + 4], arr[i + 5])) return true;
            }
        }
    }

    // 4. Streamed Distribution Centers (expanded 240 m x 192 m warehouse, charger, gantry & dynamic trailers)
    for (const dc of built.dcs) {
        if (dc.cyl !== player.cylinder) continue;
        const s = wrapAngle(theta - dc.thv) * CONFIG.RADIUS;
        if (Math.abs(s - dc.s) > 190 + pad || Math.abs(z - dc.z) > 190 + pad) continue;
        if (dc.boxCols) {
            const arr = dc.boxCols;
            for (let i = 0; i < arr.length; i += 8) {
                if (isSkipped(dc, i) || !yFilter(arr[i + 4], arr[i + 5])) continue;
                if (hitBox(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 4], arr[i + 5])) return true;
                }
            }
        }
        if (dc.dynamicBoxes) {
            const arr = dc.dynamicBoxes;
            for (let i = 0; i < arr.length; i += 8) {
                if (!yFilter(arr[i + 4], arr[i + 5])) continue;
                if (hitBox(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 4], arr[i + 5])) return true;
                }
            }
        }
    }

    // 5. Streamed Farms (barn, grain silos, hydroponic greenhouses)
    for (const fm of built.farms) {
        if (fm.cyl !== player.cylinder) continue;
        const s = wrapAngle(theta - fm.thv) * CONFIG.RADIUS;
        if (Math.abs(s - fm.s) > 130 + pad || Math.abs(z - fm.z) > 130 + pad) continue;
        if (fm.boxCols) {
            const arr = fm.boxCols;
            for (let i = 0; i < arr.length; i += 8) {
                if (isSkipped(fm, i) || !yFilter(arr[i + 4], arr[i + 5])) continue;
                if (hitBox(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 4], arr[i + 5])) return true;
                }
            }
        }
        if (fm.cylCols) {
            const arr = fm.cylCols;
            for (let i = 0; i < arr.length; i += 5) {
                if (!yFilter(arr[i + 3], arr[i + 4])) continue;
                if (hitCyl(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 3], arr[i + 4])) return true;
                }
            }
        }
    }

    // 6. Streamed Hydro-Pump & Spillway Stations (turbine hall, dam weir, walkable footbridge)
    for (const pm of built.pumps) {
        if (pm.cyl !== player.cylinder || !pm.boxCols) continue;
        const s = wrapAngle(theta - pm.thv) * CONFIG.RADIUS;
        if (Math.abs(s - pm.s) > 70 + pad || Math.abs(z - pm.z) > 70 + pad) continue;
        const arr = pm.boxCols;
        for (let i = 0; i < arr.length; i += 8) {
            if (!yFilter(arr[i + 4], arr[i + 5])) continue;
            if (hitBox(s, z, pad, arr, i)) {
                if (onHit(arr[i + 4], arr[i + 5])) return true;
            }
        }
    }

    // 7. Streamed 32 km Greenway Trail Chunks (Cedar Arch Bridges, Rest Pavilions & Trailhead Plazas)
    for (const ch of built.greenwayChunks) {
        if (ch.cyl !== player.cylinder || (!ch.boxCols && !ch.cylCols)) continue;
        const s = wrapAngle(theta - ch.thv) * CONFIG.RADIUS;
        const bb = ch.bb;
        if (s < bb[0] - pad || s > bb[2] + pad || z < bb[1] - pad || z > bb[3] + pad) continue;
        if (ch.boxCols) {
            const arr = ch.boxCols;
            for (let i = 0; i < arr.length; i += 8) {
                if (!yFilter(arr[i + 4], arr[i + 5])) continue;
                if (hitBox(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 4], arr[i + 5])) return true;
                }
            }
        }
        if (ch.cylCols) {
            const arr = ch.cylCols;
            for (let i = 0; i < arr.length; i += 5) {
                if (!yFilter(arr[i + 3], arr[i + 4])) continue;
                if (hitCyl(s, z, pad, arr, i)) {
                    if (onHit(arr[i + 3], arr[i + 4])) return true;
                }
            }
        }
    }

    // 8. Streamed 28% Food-Secure Macro Agricultural Zones (Greenhouses, Grain Silos, Sorting Barns)
    for (const az of built.agriZones) {
        if (az.cyl !== player.cylinder || !az.boxCols) continue;
        const s = wrapAngle(theta - az.thv) * CONFIG.RADIUS;
        if (Math.abs(s - az.s) > az.wS * 0.6 + pad || Math.abs(z - az.z) > az.dZ * 0.6 + pad) continue;
        const arr = az.boxCols;
        for (let i = 0; i < arr.length; i += 8) {
            if (!yFilter(arr[i + 4], arr[i + 5])) continue;
            if (hitBox(s, z, pad, arr, i)) {
                if (onHit(arr[i + 4], arr[i + 5])) return true;
            }
        }
    }

    return false;
}

/**
 * Horizontal 3D collision check at absolute foot elevation `curElev` (above cylinder radius R).
 * Objects shorter than `curElev + 0.50` can be stepped onto; objects starting above `curElev + bodyH` can be passed under.
 */
export function isBlocked3D(theta, z, curElev, pad = 0.45, bodyH = 1.75) {
    const stepUp = 0.50;
    return forEachNearbyCollider(
        theta,
        z,
        pad,
        (baseH, topH) => curElev < topH - stepUp && curElev + bodyH > baseH + 0.05,
        () => true
    );
}

/**
 * Highest solid surface (terrain, building roof, bench, fountain rim, maglev deck, canopy) at or below `curElev + 0.55`.
 */
export function getSupportHeight(theta, z, curElev, pad = 0.42) {
    let best = groundAt(theta, z);
    const maxTop = curElev + 0.55;
    forEachNearbyCollider(
        theta,
        z,
        pad,
        (_baseH, topH) => topH <= maxTop && topH > best,
        (_baseH, topH) => {
            if (topH > best) best = topH;
            return false;
        }
    );
    return best;
}

/**
 * Lowest overhead ceiling (e.g., underside of elevated maglev guideway or station canopy) above `curElev + 0.4`.
 */
export function getCeilingHeight(theta, z, curElev, pad = 0.42) {
    let best = 1e9;
    const minBase = curElev + 0.4;
    forEachNearbyCollider(
        theta,
        z,
        pad,
        (baseH, _topH) => baseH >= minBase && baseH < best,
        (baseH, _topH) => {
            if (baseH < best) best = baseH;
            return false;
        }
    );
    return best;
}