/**
 * Interactive Interior Openings & Smart Hardware Helpers
 *
 * Extracted from `builder.js`:
 *  - `addShutter`: Motorized louvered window privacy blinds
 *  - `addLumaStat`: Clickable wall-mounted LumaStat lighting/shutter controllers
 *  - `addDoor`: Swing doors, automatic sliding glass doors, overhead sectional garage doors,
 *               fire exits with glowing EXIT signs, electrochromic privacy glass doors,
 *               and access-control tags (`accessTag`, `unitId`, `unitNum`)
 */

import * as THREE from 'three';
import { DOOR_TYPES } from '../furniture/index.js';
import { getInteriorMaterials, getCachedDoorMat } from './materials.js';

export function createOpeningsHelpers(ctx) {
    const M = getInteriorMaterials();
    const {
        target, ca, sa, targetBaseH,
        toLocal, targetToWorld,
        solidBoxes, metalBoxes, doors, shutters, lumastats,
        addExitSign
    } = ctx;

    function addShutter({
        ux, y0, uz, width, height,
        wallThick = 0.24, alongX = true, inDir = -1,
        zoneId = 'house', label = 'Window Shutter'
    }) {
        if (ctx.isBlueprint) return;
        const off = Math.min(Math.max(0.055, wallThick * 0.5 - 0.035), 0.075) * inDir;
        const sUx = alongX ? ux : ux + off;
        const sUz = alongX ? uz + off : uz;
        const [lx, lz] = toLocal(sUx, sUz);

        const sw = Math.max(0.25, width - 0.04);
        const sh = Math.max(0.25, height - 0.08);

        if (alongX) {
            metalBoxes.push([lx, y0 + height - 0.045, lz, sw + 0.04, 0.09, 0.075, '#334155']);
        } else {
            metalBoxes.push([lx, y0 + height - 0.045, lz, 0.075, 0.09, sw + 0.04, '#334155']);
        }

        const blindPivot = new THREE.Group();
        blindPivot.position.set(lx, y0 + height - 0.08, lz);
        const blindMesh = new THREE.Mesh(M.boxGeo, M.shutterMat);
        blindMesh.scale.set(alongX ? sw : 0.028, sh, alongX ? 0.028 : sw);
        blindMesh.position.set(0, -sh / 2, 0);
        blindPivot.add(blindMesh);
        blindPivot.scale.y = 0.04;

        shutters.push({
            zoneId,
            lx, lz,
            y0,
            height,
            alongX,
            label,
            blindPivot,
            anim: 0
        });
    }

    function addLumaStat({ zoneId, label, ux, y0, uz, faceDir = '+z', roomBounds = null }) {
        if (ctx.isBlueprint) return;
        const alongX = faceDir === '+z' || faceDir === '-z';
        const step = faceDir === '+z' || faceDir === '+x' ? 0.022 : -0.022;
        const cy = y0 + 1.38;

        const [bx, bz] = toLocal(ux, uz);
        const [fx, fz] = toLocal(alongX ? ux : ux + step, alongX ? uz + step : uz);
        const [rx, rz] = toLocal(alongX ? ux : ux + step * 1.45, alongX ? uz + step * 1.45 : uz);

        const group = new THREE.Group();

        const bezel = new THREE.Mesh(M.boxGeo, M.lumastatBezelMat);
        bezel.scale.set(alongX ? 0.28 : 0.036, 0.34, alongX ? 0.036 : 0.28);
        bezel.position.set(bx, cy, bz);
        group.add(bezel);

        const face = new THREE.Mesh(M.boxGeo, M.lumastatFaceMat);
        face.scale.set(alongX ? 0.23 : 0.014, 0.28, alongX ? 0.014 : 0.23);
        face.position.set(fx, cy, fz);
        group.add(face);

        const statusMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const dial = new THREE.Mesh(M.boxGeo, statusMat);
        dial.scale.set(alongX ? 0.14 : 0.010, 0.12, alongX ? 0.010 : 0.14);
        dial.position.set(rx, cy + 0.045, rz);
        group.add(dial);

        const shutterIndMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
        const sBar = new THREE.Mesh(M.boxGeo, shutterIndMat);
        sBar.scale.set(alongX ? 0.16 : 0.010, 0.026, alongX ? 0.010 : 0.16);
        sBar.position.set(rx, cy - 0.075, rz);
        group.add(sBar);

        const hitMesh = new THREE.Mesh(M.boxGeo, M.lumastatHitMat);
        hitMesh.scale.set(alongX ? 0.48 : 0.18, 0.54, alongX ? 0.18 : 0.48);
        hitMesh.position.set(fx, cy, fz);
        group.add(hitMesh);

        let localBounds = null;
        if (roomBounds) {
            const [ax, az] = toLocal(roomBounds.ux0, roomBounds.uz0);
            const [cx, cz] = toLocal(roomBounds.ux1, roomBounds.uz1);
            localBounds = {
                minX: Math.min(ax, cx),
                maxX: Math.max(ax, cx),
                minZ: Math.min(az, cz),
                maxZ: Math.max(az, cz),
                y0: roomBounds.y0,
                y1: roomBounds.y1
            };
        }

        lumastats.push({
            zoneId,
            label,
            lx: fx,
            lz: fz,
            y0,
            group,
            hitMesh,
            statusMat,
            shutterIndMat,
            roomBounds: localBounds
        });
    }

    /**
     * Zero-Z-Fighting Interactive Doorway (supports optional `doorType` preset, sliding glass,
     * overhead sectional garage doors, fire exits, electrochromic privacy glass, and access locks).
     */
    function addDoor({
        ux, y0, uz, width, height = 2.35, wallThick, alongX = true,
        label = 'Door', doorType = null, color = null, frameColor = null,
        isFireExit = null, isSliding = null, isOverhead = false, isExterior = false,
        shutterZone = null, accessTag = null, unitId = null, unitNum = null
    }) {
        const preset = (doorType && DOOR_TYPES[doorType]) || DOOR_TYPES.standard;
        const resolvedFire = isFireExit !== null ? isFireExit : preset.isFireExit;
        const resolvedSliding = !isOverhead && (isSliding !== null ? isSliding : preset.isSliding);
        const doorCol = resolvedFire ? '#b91c1c' : (color || preset.color);
        const resolvedFrameCol = frameColor || preset.frameColor;
        const [lx, lz] = toLocal(ux, uz);
        const wT = wallThick || (isExterior ? 0.30 : 0.20);

        if (ctx.planLedger) {
            ctx.planLedger.doors.push({
                ux, uz, y0, width, height, wallThick: wT, alongX, label,
                isOverhead,
                isSliding: resolvedSliding,
                isFireExit: resolvedFire,
                isExterior,
                accessTag,
                unitId,
                unitNum
            });
        }
        if (ctx.isBlueprint) {
            doors.push({
                lx, lz, ux, uz, y0, width, height, alongX, label,
                isOverhead, isSliding: resolvedSliding, isFireExit: resolvedFire,
                isExterior, accessTag, unitId, unitNum
            });
            return;
        }

        const frameT = 0.08;
        const frameDepth = wT + 0.08;

        const innerW = Math.max(0.45, width - frameT * 2 - 0.008);
        const innerH = Math.max(1.5, height - frameT - 0.006);
        const jambOff = width / 2 - frameT / 2 - 0.002;
        const lintelY = y0 + height - frameT / 2 - 0.002;

        if (alongX) {
            solidBoxes.push([lx - jambOff, y0 + height / 2, lz, frameT, height - 0.004, frameDepth, resolvedFrameCol]);
            solidBoxes.push([lx + jambOff, y0 + height / 2, lz, frameT, height - 0.004, frameDepth, resolvedFrameCol]);
            solidBoxes.push([lx, lintelY, lz, innerW, frameT, frameDepth, resolvedFrameCol]);
        } else {
            solidBoxes.push([lx, y0 + height / 2, lz - jambOff, frameDepth, height - 0.004, frameT, resolvedFrameCol]);
            solidBoxes.push([lx, y0 + height / 2, lz + jambOff, frameDepth, height - 0.004, frameT, resolvedFrameCol]);
            solidBoxes.push([lx, lintelY, lz, frameDepth, frameT, innerW, resolvedFrameCol]);
        }

        if (resolvedFire) {
            const signOff = frameDepth / 2 + 0.06;
            const signY = y0 + height + 0.24;
            if (alongX) {
                addExitSign(ux, signY, uz + signOff, true);
                addExitSign(ux, signY, uz - signOff, true);
            } else {
                addExitSign(ux + signOff, signY, uz, false);
                addExitSign(ux - signOff, signY, uz, false);
            }
        }

        const pivot = new THREE.Group();
        let privacyMat = null;
        if (resolvedSliding && shutterZone) {
            privacyMat = new THREE.MeshStandardMaterial({
                color: 0xbfe6ff,
                transparent: true,
                opacity: 0.24,
                roughness: 0.1,
                metalness: 0.15,
                side: THREE.DoubleSide,
                depthWrite: false
            });
        }
        const leafMat = privacyMat || (resolvedSliding ? M.glassMat : getCachedDoorMat(doorCol, resolvedFire));
        const handleMat = M.doorHandleMat;

        let slideL = null;
        let slideR = null;
        let slideTravel = width * 0.44;
        const overheadTravel = Math.max(0.5, innerH - 0.18);

        if (isOverhead) {
            pivot.position.set(lx, y0, lz);
            const panelMat = getCachedDoorMat(doorCol || '#e2e8f0', false);
            const panelW = innerW - 0.02;
            const panelH = innerH - 0.02;
            const panel = new THREE.Mesh(M.boxGeo, panelMat);
            panel.scale.set(alongX ? panelW : 0.07, panelH, alongX ? 0.07 : panelW);
            panel.position.set(0, panelH * 0.5 + 0.01, 0);
            pivot.add(panel);
            const trimMat = M.doorTrackFrameMat;
            for (const frac of [0.25, 0.50, 0.75]) {
                const rib = new THREE.Mesh(M.boxGeo, trimMat);
                rib.scale.set(alongX ? panelW - 0.06 : 0.09, 0.04, alongX ? 0.09 : panelW - 0.06);
                rib.position.set(0, panelH * frac, 0);
                pivot.add(rib);
            }
            const winStrip = new THREE.Mesh(M.boxGeo, M.glassMat);
            winStrip.scale.set(alongX ? panelW * 0.84 : 0.095, 0.34, alongX ? 0.095 : panelW * 0.84);
            winStrip.position.set(0, panelH * 0.86, 0);
            pivot.add(winStrip);
        } else if (resolvedSliding) {
            pivot.position.set(lx, y0, lz);
            const pw = Math.max(0.32, innerW * 0.5 - 0.015);
            const railH = 0.08;
            const glassH = Math.max(1.2, innerH - 0.16);
            const frameM = M.doorTrackFrameMat;
            slideTravel = pw * 0.88;

            const makeLeaf = (sgn) => {
                const grpLeaf = new THREE.Group();
                const off = sgn * (pw * 0.5 + 0.006);
                const mGlass = new THREE.Mesh(M.boxGeo, leafMat);
                mGlass.scale.set(alongX ? pw : 0.05, glassH, alongX ? 0.05 : pw);
                mGlass.position.set(alongX ? off : 0, 0.08 + glassH / 2, alongX ? 0 : off);
                const mTop = new THREE.Mesh(M.boxGeo, frameM);
                mTop.scale.set(alongX ? pw : 0.08, railH, alongX ? 0.08 : pw);
                mTop.position.set(alongX ? off : 0, 0.08 + glassH + railH / 2, alongX ? 0 : off);
                const mBot = new THREE.Mesh(M.boxGeo, frameM);
                mBot.scale.set(alongX ? pw : 0.08, 0.06, alongX ? 0.08 : pw);
                mBot.position.set(alongX ? off : 0, 0.05, alongX ? 0 : off);
                grpLeaf.add(mGlass, mTop, mBot);
                return grpLeaf;
            };

            slideL = makeLeaf(-1);
            slideR = makeLeaf(1);
            pivot.add(slideL, slideR);
        } else {
            const leafW = innerW - 0.03;
            const leafH = innerH - 0.04;
            const leafThick = 0.07;

            if (alongX) {
                pivot.position.set(lx - leafW / 2, y0 + 0.02, lz);
                const leaf = new THREE.Mesh(M.boxGeo, leafMat);
                leaf.scale.set(leafW, leafH, leafThick);
                leaf.position.set(leafW / 2, leafH / 2, 0);
                pivot.add(leaf);
                const hw = resolvedFire ? leafW * 0.72 : 0.14;
                const bar = new THREE.Mesh(M.boxGeo, handleMat);
                bar.scale.set(hw, 0.07, leafThick + 0.08);
                bar.position.set(resolvedFire ? leafW * 0.5 : leafW - 0.18, 1.0, 0);
                pivot.add(bar);
            } else {
                pivot.position.set(lx, y0 + 0.02, lz - leafW / 2);
                const leaf = new THREE.Mesh(M.boxGeo, leafMat);
                leaf.scale.set(leafThick, leafH, leafW);
                leaf.position.set(0, leafH / 2, leafW / 2);
                pivot.add(leaf);
                const hw = resolvedFire ? leafW * 0.72 : 0.14;
                const bar = new THREE.Mesh(M.boxGeo, handleMat);
                bar.scale.set(leafThick + 0.08, 0.07, hw);
                bar.position.set(0, 1.0, resolvedFire ? leafW * 0.5 : leafW - 0.18);
                pivot.add(bar);
            }
        }

        const [ws, wz] = targetToWorld(target, lx, lz);
        const colBox = [
            ws, wz,
            (alongX ? width : wT + 0.06) / 2,
            (alongX ? wT + 0.06 : width) / 2,
            targetBaseH + y0,
            targetBaseH + y0 + height,
            ca, sa
        ];

        doors.push({
            lx, lz, y0, width, height, alongX, label,
            open: false,
            anim: 0,
            pivot,
            isOverhead,
            overheadBaseY: y0,
            overheadTravel,
            isSliding: resolvedSliding,
            slideL,
            slideR,
            slideTravel,
            isExterior,
            shutterZone,
            accessTag,
            unitId,
            unitNum,
            privacyMat,
            privacyAnim: 0,
            colBox
        });
    }

    return { addShutter, addLumaStat, addDoor };
}