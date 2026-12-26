/**
 * Instanced Interior Geometry Compiler
 *
 * Extracted from `builder.js`: bakes all accumulated primitive arrays (solid/metal boxes,
 * cylinders, glass, curtain-wall panes, zone lighting panels, EXIT signs, textured floors,
 * sloped concrete ramps, doors, shutters & LumaStats) into a single high-performance Three.js Group.
 */

import * as THREE from 'three';
import { getInteriorMaterials } from './materials.js';

const TMP_OBJ = new THREE.Object3D();
const TMP_COL = new THREE.Color();

export function compileInteriorGroup(ctx) {
    const M = getInteriorMaterials();
    const {
        solidBoxes, metalBoxes, solidCyls,
        glassPanels, curtainPanes, lightPanels, zoneLightPanels, growPanels,
        exitSigns, floorMeshes, rampGeos,
        colliders, doors, shutters, lumastats, furniture
    } = ctx;

    const grp = new THREE.Group();

    const bakeInst = (list, geo, mat, isCyl) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        im.frustumCulled = false;
        list.forEach((it, idx) => {
            if (isCyl) {
                TMP_OBJ.position.set(it[0], it[1], it[2]);
                TMP_OBJ.rotation.set(0, 0, 0);
                TMP_OBJ.scale.set(it[3] * 2, it[4], it[3] * 2);
                TMP_OBJ.updateMatrix();
                im.setMatrixAt(idx, TMP_OBJ.matrix);
                im.setColorAt(idx, TMP_COL.set(it[5]));
            } else {
                TMP_OBJ.position.set(it[0], it[1], it[2]);
                TMP_OBJ.rotation.set(it[7] || 0, 0, it[8] || 0);
                TMP_OBJ.scale.set(it[3], it[4], it[5]);
                TMP_OBJ.updateMatrix();
                im.setMatrixAt(idx, TMP_OBJ.matrix);
                if (it[6]) im.setColorAt(idx, TMP_COL.set(it[6]));
            }
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        grp.add(im);
    };

    bakeInst(solidBoxes, M.boxGeo, M.solidMat, false);
    bakeInst(metalBoxes, M.boxGeo, M.metalMat, false);
    bakeInst(solidCyls, M.cylGeo, M.solidMat, true);

    const bakePlain = (list, mat) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(M.boxGeo, mat, list.length);
        im.frustumCulled = false;
        list.forEach((g, idx) => {
            TMP_OBJ.position.set(g[0], g[1], g[2]);
            TMP_OBJ.rotation.set(0, 0, 0);
            TMP_OBJ.scale.set(g[3], g[4], g[5]);
            TMP_OBJ.updateMatrix();
            im.setMatrixAt(idx, TMP_OBJ.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
        grp.add(im);
    };

    bakePlain(glassPanels, M.glassMat);
    bakePlain(lightPanels, M.lightMat);
    bakePlain(growPanels, M.growLightMat);

    if (curtainPanes.length) {
        const cGeo = new THREE.PlaneGeometry(1, 1);
        const gridArr = new Float32Array(curtainPanes.length * 2);
        const imCurtain = new THREE.InstancedMesh(cGeo, M.curtainGlassMat, curtainPanes.length);
        imCurtain.frustumCulled = false;
        curtainPanes.forEach((cp, idx) => {
            TMP_OBJ.position.set(cp[0], cp[1], cp[2]);
            TMP_OBJ.rotation.set(0, cp[5], 0);
            TMP_OBJ.scale.set(cp[3], cp[4], 1);
            TMP_OBJ.updateMatrix();
            imCurtain.setMatrixAt(idx, TMP_OBJ.matrix);
            gridArr[idx * 2 + 0] = cp[6];
            gridArr[idx * 2 + 1] = cp[7];
        });
        cGeo.setAttribute('aPaneGrid', new THREE.InstancedBufferAttribute(gridArr, 2));
        imCurtain.instanceMatrix.needsUpdate = true;
        grp.add(imCurtain);
    }

    const zoneLightMats = {};
    for (const [zId, list] of zoneLightPanels.entries()) {
        const zMat = new THREE.MeshBasicMaterial({ color: 0xfff8e7 });
        zoneLightMats[zId] = zMat;
        bakePlain(list, zMat);
    }

    // Record exact stationary ceiling light fixture coordinates for `fixtureLighting.js`
    const lightFixtures = [];
    for (let i = 0; i < lightPanels.length; i++) {
        const lp = lightPanels[i];
        lightFixtures.push({ lx: lp[0], y: lp[1], lz: lp[2], sx: lp[3], sz: lp[5], isGrow: false, zoneId: null });
    }
    for (let i = 0; i < growPanels.length; i++) {
        const gp = growPanels[i];
        lightFixtures.push({ lx: gp[0], y: gp[1], lz: gp[2], sx: gp[3], sz: gp[5], isGrow: true, zoneId: null });
    }
    for (const [zId, list] of zoneLightPanels.entries()) {
        for (let i = 0; i < list.length; i++) {
            const zp = list[i];
            lightFixtures.push({ lx: zp[0], y: zp[1], lz: zp[2], sx: zp[3], sz: zp[5], isGrow: false, zoneId: zId });
        }
    }

    if (exitSigns.length) {
        const imExit = new THREE.InstancedMesh(M.boxGeo, M.exitSignMat, exitSigns.length);
        imExit.frustumCulled = false;
        exitSigns.forEach((es, idx) => {
            TMP_OBJ.position.set(es[0], es[1], es[2]);
            TMP_OBJ.rotation.set(0, es[3], 0);
            TMP_OBJ.scale.set(0.75, 0.28, 0.08);
            TMP_OBJ.updateMatrix();
            imExit.setMatrixAt(idx, TMP_OBJ.matrix);
        });
        imExit.instanceMatrix.needsUpdate = true;
        grp.add(imExit);
    }

    const woodFloors = [];
    const tileFloors = [];
    const concreteFloors = [];
    for (const fm of floorMeshes) {
        const entry = [fm.x, fm.y, fm.z, fm.sx, fm.sy, fm.sz];
        if (fm.style === 'wood') woodFloors.push(entry);
        else if (fm.style === 'concrete') concreteFloors.push(entry);
        else tileFloors.push(entry);
    }
    bakePlain(woodFloors, M.woodFloorMat);
    bakePlain(tileFloors, M.tileFloorMat);
    bakePlain(concreteFloors, M.concreteFloorMat);

    for (const rg of rampGeos) {
        const rMat = new THREE.MeshStandardMaterial({
            color: rg.col,
            roughness: 0.88,
            metalness: 0.05,
            side: THREE.DoubleSide
        });
        const rMesh = new THREE.Mesh(rg.geo, rMat);
        rMesh.frustumCulled = false;
        grp.add(rMesh);
    }

    for (const d of doors) grp.add(d.pivot);
    for (const s of shutters) grp.add(s.blindPivot);
    for (const ls of lumastats) grp.add(ls.group);

    return {
        grp,
        boxes: new Float32Array(colliders),
        doors,
        shutters,
        lumastats,
        zoneLightMats,
        lightFixtures,
        furniture
    };
}