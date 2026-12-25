/**
 * Distance-based streaming for cities, highway segments, Distribution Centers, and Farms
 * + bridge-aware 3D collision bridge.
 */

import { CONFIG } from '../config.js';
import { player, bike, truck, built, activeCylGroup } from '../state.js';
import { groundAt, posDist3, segDist3 } from '../math.js';
import { buildCity, disposeCity } from './cities.js';
import { buildSeg, disposeSeg, buildDC, disposeDC, buildFarm, disposeFarm } from './facilities.js';
import { buildPumpStation, disposePumpStation } from './hydrology.js';
import { isBlocked3D, getSupportHeight, getCeilingHeight } from './collision.js';

export { isBlocked3D, getSupportHeight, getCeilingHeight };

export function updateWorldStreaming() {
    const g = activeCylGroup();
    const px = Math.sin(player.theta) * CONFIG.RADIUS;
    const py = -Math.cos(player.theta) * CONFIG.RADIUS;

    // Cities
    for (let i = built.cities.length - 1; i >= 0; i--) {
        const c = built.cities[i];
        if (c.cyl !== player.cylinder || posDist3(c.thv, c.sc, c.zc, px, py) > 4500) {
            disposeCity(c);
            built.cities.splice(i, 1);
        }
    }
    for (const c of g.userData.cities) {
        if (!c.built && posDist3(c.thv, c.sc, c.zc, px, py) < 3200) {
            buildCity(c, g);
            built.cities.push(c);
            break;
        }
    }

    // Highway segments + EV Truck Stops + Maglev stations
    for (let i = built.segs.length - 1; i >= 0; i--) {
        const sg = built.segs[i];
        if (sg.cyl !== player.cylinder || segDist3(sg, px, py) > 4800) {
            disposeSeg(sg);
            built.segs.splice(i, 1);
        }
    }
    for (const sg of g.userData.segs) {
        if (!sg.built && segDist3(sg, px, py) < 3800) {
            buildSeg(sg, g);
            built.segs.push(sg);
            break;
        }
    }

    // Distribution Centers
    for (let i = built.dcs.length - 1; i >= 0; i--) {
        const dc = built.dcs[i];
        if (dc.cyl !== player.cylinder || posDist3(dc.thv, dc.s, dc.z, px, py) > 4800) {
            disposeDC(dc);
            built.dcs.splice(i, 1);
        }
    }
    for (const dc of g.userData.dcs) {
        if (!dc.built && posDist3(dc.thv, dc.s, dc.z, px, py) < 3800) {
            buildDC(dc, g);
            built.dcs.push(dc);
            break;
        }
    }

    // Farms
    for (let i = built.farms.length - 1; i >= 0; i--) {
        const fm = built.farms[i];
        if (fm.cyl !== player.cylinder || posDist3(fm.thv, fm.s, fm.z, px, py) > 4800) {
            disposeFarm(fm);
            built.farms.splice(i, 1);
        }
    }
    for (const fm of g.userData.farms) {
        if (!fm.built && posDist3(fm.thv, fm.s, fm.z, px, py) < 3800) {
            buildFarm(fm, g);
            built.farms.push(fm);
            break;
        }
    }

    // Hydro-Pump & Spillway Stations
    for (let i = built.pumps.length - 1; i >= 0; i--) {
        const pm = built.pumps[i];
        if (pm.cyl !== player.cylinder || posDist3(pm.thv, pm.s, pm.z, px, py) > 4800) {
            disposePumpStation(pm);
            built.pumps.splice(i, 1);
        }
    }
    if (g.userData.pumps) {
        for (const pm of g.userData.pumps) {
            if (!pm.built && posDist3(pm.thv, pm.s, pm.z, px, py) < 3800) {
                buildPumpStation(pm, g);
                built.pumps.push(pm);
                break;
            }
        }
    }
}

/**
 * Bridge-aware 3D horizontal movement check:
 * Tests `getSupportHeight()` at the target coordinate so walking onto 3D bridges over
 * carved rivers (-4.5 m bed) works seamlessly while unbridged deep water remains blocked.
 */
export function cityBlocked(theta, z, pad = 0.5) {
    const curG = groundAt(player.theta, player.z);
    const curElev = (bike.on ? Math.max(curG, -0.5) : curG) + player.h;
    const bodyH = truck.active ? 3.8 : 1.75;

    if (!bike.on && !truck.active) {
        const nextSup = getSupportHeight(theta, z, curElev, pad);
        if (nextSup < -0.9) return true;
    }
    return isBlocked3D(theta, z, curElev, pad, bodyH);
}