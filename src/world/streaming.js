/**
 * Distance-based streaming for cities, highway segments, Distribution Centers, and Farms
 * + bridge-aware 3D collision bridge.
 */

import { CONFIG } from '../config.js';
import { player, bike, truck, built, activeCylGroup } from '../state.js';
import { groundAt, posDist3, segDist3, wrapAngle } from '../math.js';
import { buildCity, disposeCity } from './cities.js';
import { buildSeg, disposeSeg, buildDC, disposeDC, buildFarm, disposeFarm } from './facilities.js';
import { buildPumpStation, disposePumpStation } from './hydrology.js';
import { buildGreenwayChunk, disposeGreenwayChunk } from './macro/greenwayTrail.js';
import { buildMacroAgriZone, disposeMacroAgriZone } from './macro/macroFarmsBuilder.js';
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

    // 32 km Continuous Linear Greenway Park & Trail Chunks (+ Arch Bridges & Dual-Side Screening)
    for (let i = built.greenwayChunks.length - 1; i >= 0; i--) {
        const ch = built.greenwayChunks[i];
        if (ch.cyl !== player.cylinder || posDist3(ch.thv, ch.midS, ch.midZ, px, py) > 4600) {
            disposeGreenwayChunk(ch);
            built.greenwayChunks.splice(i, 1);
        }
    }
    if (g.userData.greenwayChunks) {
        for (const ch of g.userData.greenwayChunks) {
            if (!ch.built && posDist3(ch.thv, ch.midS, ch.midZ, px, py) < 3500) {
                buildGreenwayChunk(ch, g);
                built.greenwayChunks.push(ch);
                break;
            }
        }
    }

    // 28% Food-Secure Macro Agricultural Zones (Hydroponic Greenhouses, Orchards, Grain Silos)
    for (let i = built.agriZones.length - 1; i >= 0; i--) {
        const az = built.agriZones[i];
        if (az.cyl !== player.cylinder || posDist3(az.thv, az.s, az.z, px, py) > 4400) {
            disposeMacroAgriZone(az);
            built.agriZones.splice(i, 1);
        }
    }
    if (g.userData.agriZones) {
        for (const az of g.userData.agriZones) {
            if (!az.built && posDist3(az.thv, az.s, az.z, px, py) < 3200) {
                buildMacroAgriZone(az, g);
                built.agriZones.push(az);
                break;
            }
        }
    }

    // Update ~5-block (~560 m) City Building LOD & Yard Sign sector culling for high FPS!
    for (let ci = 0; ci < built.cities.length; ci++) {
        const c = built.cities[ci];
        const sameCyl = c.cyl === player.cylinder;
        const pS = sameCyl ? wrapAngle(player.theta - c.thv) * CONFIG.RADIUS : 1e9;
        const pZ = player.z;

        if (c.lodSectors && c.lodSectors.length) {
            const keepFullDetail = c.layoutStyle === 'overwalk_city';
            for (let si = 0; si < c.lodSectors.length; si++) {
                const sec = c.lodSectors[si];
                const d = sameCyl ? Math.hypot(pS - sec.s, pZ - sec.z) : 1e9;
                // Overwalk City: always show crisp GPU-instanced detail shells (zero giant flat grey placeholder boxes!)
                // Classic cities: hysteresis around ~5 blocks (540 m enter detail / 610 m drop to silhouette)
                const wantDetail = keepFullDetail ? sameCyl : (d < (sec.detailOn ? 610 : 540));
                const wantLod = keepFullDetail ? false : !wantDetail;
                if (wantDetail !== sec.detailOn || sec.detailGrp.visible !== wantDetail || sec.lodGrp.visible !== wantLod) {
                    sec.detailOn = wantDetail;
                    sec.detailGrp.visible = wantDetail;
                    sec.lodGrp.visible = wantLod;
                }
            }
        }
        if (c.signSectors && c.signSectors.length) {
            for (let si = 0; si < c.signSectors.length; si++) {
                const sSec = c.signSectors[si];
                const d = sameCyl ? Math.hypot(pS - sSec.s, pZ - sSec.z) : 1e9;
                sSec.grp.visible = d < 420;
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