/**
 * File: src/world/cityTerrace.js
 * Engineered +8.0 m City Terrace, Urban Canal Quays, Stormwater Outfalls & Bridges Coordinator
 *
 * Delegates cleanly to focused sub-builders inside `./cityTerrace/` while preserving the exact
 * `buildCityTerrace(c, grp, vxs, hys, boxCols, lamps)` export consumed by `cities.js`:
 *  - `./cityTerrace/bridges.js`  -> automatic bank-to-bank 3D city canal street bridges
 *  - `./cityTerrace/quays.js`    -> concrete canal quay seawalls, quay outfalls & perimeter wall
 *  - `./cityTerrace/outfalls.js` -> outer-embankment storm drain headwalls & curved concrete flumes
 */

import { getCityAssets, placeAt, mkInst, mkLamps } from './assets.js';
import { getCityElevationAt } from './cityStyles/registry.js';
import { buildCityCanalBridges } from './cityTerrace/bridges.js';
import { buildCityCanalQuays, buildCityPerimeterWall } from './cityTerrace/quays.js';
import { buildEmbankmentOutfalls } from './cityTerrace/outfalls.js';
import { buildCitySteppedTerraces } from './cityStyles/masterPlanner/terraceStructures.js';

export function buildCityTerrace(c, grp, vxs, hys, boxCols, lamps) {
    const A = getCityAssets();
    const baseH = c.baseH || 0;
    const terraceR = c.terraceR || c.r * 1.20;

    const boxes = [];
    const pushBox = (s, z, sx, sy, sz, yBase, head, col, collide = false) => {
        boxes.push([s, z, sx, sy, sz, yBase, head, col]);
        if (collide) {
            boxCols.push(s, z, sx * 0.5, sz * 0.5, yBase, yBase + sy, Math.cos(head), Math.sin(head));
        }
    };

    // 1 & 2. Open Urban River Canal Bridges & Quay Seawalls
    //        Skipped in `overwalk_city` where the river flows underground inside a covered sub-road culvert!
    if (c.layoutStyle !== 'overwalk_city') {
        const canalBridges = buildCityCanalBridges(c, vxs, hys, terraceR, baseH, pushBox, lamps);
        buildCityCanalQuays(c, terraceR, baseH, canalBridges, pushBox, boxCols, lamps);
    }

    // 3. Circular Full-Height Perimeter Retaining Wall, Parapet & Spawn Trail Gateway
    buildCityPerimeterWall(c, terraceR, baseH, pushBox);

    // 4. Outer-Embankment Stormwater Outfall Headwalls & Curved Downhill Concrete Flumes
    buildEmbankmentOutfalls(c, grp, terraceR, baseH, pushBox, boxCols);

    // 4B. Engineered Inter-Tier Retaining Walls, Grand Pedestrian Staircases & Vehicle Ramp Cheeks
    if (c.terraceWalls || c.terraceRamps || c.terraceStairs) {
        buildCitySteppedTerraces(c, baseH, pushBox, boxCols, lamps);
    }

    // 5. Bake all concrete terrace boxes into a single InstancedMesh + ground EVERY non-bridge lamp
    // directly onto the exact graded surface `getCityElevationAt(c, s, z)` (zero floating light posts!)
    const mTerrace = mkInst(grp, A.box, A.rMat, boxes.length);
    boxes.forEach((b, i) => placeAt(mTerrace, i, c.thv, b[0], b[1], b[5], b[2], b[3], b[4], b[6], b[7]));
    for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i];
        if (l[3] !== 'bridge') {
            l[2] = getCityElevationAt(c, l[0], l[1]);
        }
    }
    mkLamps(grp, c.thv, lamps, baseH);
}