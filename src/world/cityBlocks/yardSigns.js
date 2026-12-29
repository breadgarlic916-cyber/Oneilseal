/**
 * 3D Front-Yard Real Estate Signs (FOR SALE / OWNED)
 *
 * Extracted from `cities.js` to keep city streaming lean and cache shared sign
 * geometries and canvas board materials across all streamed cities.
 */

import * as THREE from 'three';
import { ownsBuilding, getBuildingKey, getHousePrice } from '../ownership.js';

let yardSignRes = null;

function getYardSignResources() {
    if (yardSignRes) return yardSignRes;

    const makeBoardMat = (header, priceLine, subLine, bgHex, accentHex) => {
        const cv = document.createElement('canvas');
        cv.width = 256;
        cv.height = 192;
        const ctx = cv.getContext('2d');

        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, 256, 192);
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, 246, 182);

        ctx.fillStyle = accentHex;
        ctx.fillRect(10, 10, 236, 48);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px Inter, sans-serif';
        ctx.fillText(header, 128, 35);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 30px monospace';
        ctx.fillText(priceLine, 128, 105);

        ctx.fillStyle = '#475569';
        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillText(subLine, 128, 152);

        const tex = new THREE.CanvasTexture(cv);
        tex.anisotropy = 4;
        return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.08 });
    };

    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, metalness: 0.1 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.25 });
    const sale80Mat = makeBoardMat('FOR SALE', '80,000 AERO', '1-STORY • [E] INSPECT', '#f8fafc', '#10b981');
    const sale240Mat = makeBoardMat('FOR SALE', '240,000 AERO', '2-STORY • [E] INSPECT', '#f8fafc', '#059669');
    const ownedMat = makeBoardMat('OWNED', 'YOUR HOME', '[E] BLUEPRINT / SELL', '#f0f9ff', '#0284c7');

    const postGeo = new THREE.BoxGeometry(0.11, 1.55, 0.11);
    const armGeo = new THREE.BoxGeometry(1.18, 0.09, 0.09);
    const boardGeo = new THREE.BoxGeometry(0.98, 0.72, 0.06);
    const hitGeo = new THREE.BoxGeometry(1.4, 1.8, 0.9);
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    yardSignRes = {
        postMat, edgeMat, sale80Mat, sale240Mat, ownedMat,
        postGeo, armGeo, boardGeo, hitGeo, hitMat
    };
    return yardSignRes;
}

function getSignFaceMats(bldg) {
    const R = getYardSignResources();
    const owned = ownsBuilding(getBuildingKey(bldg));
    const face = owned
        ? R.ownedMat
        : getHousePrice(bldg) >= 200000
            ? R.sale240Mat
            : R.sale80Mat;
    return [R.edgeMat, R.edgeMat, R.edgeMat, R.edgeMat, face, face];
}

/**
 * Create a 3D Front-Yard Real Estate sign group with a clickable raycast hitbox.
 */
export function createYardSignGroup(bldg) {
    const R = getYardSignResources();
    const g = new THREE.Group();

    const post = new THREE.Mesh(R.postGeo, R.postMat);
    post.position.set(-0.52, 0.775, 0);
    const arm = new THREE.Mesh(R.armGeo, R.postMat);
    arm.position.set(0.02, 1.48, 0);
    const board = new THREE.Mesh(R.boardGeo, getSignFaceMats(bldg));
    board.position.set(0.06, 1.04, 0);
    const hitMesh = new THREE.Mesh(R.hitGeo, R.hitMat);
    hitMesh.position.set(0, 0.95, 0);

    g.add(post, arm, board, hitMesh);
    g.userData = { board, hitMesh };
    return g;
}

/**
 * Refresh all 3D yard sign board faces in streamed city `c` after buying or selling a house.
 */
export function refreshCityYardSigns(c) {
    if (!c || !c.yardSigns) return;
    for (let i = 0; i < c.yardSigns.length; i++) {
        const ys = c.yardSigns[i];
        if (ys.board) {
            ys.board.material = getSignFaceMats(ys.bldg);
        }
    }
}

/**
 * Return shared geometries & materials owned by the yard sign cache so `disposeCity` preserves them.
 */
export function getYardSignSharedAssets() {
    if (!yardSignRes) return { mats: [], geos: [] };
    return {
        mats: [
            yardSignRes.postMat,
            yardSignRes.edgeMat,
            yardSignRes.sale80Mat,
            yardSignRes.sale240Mat,
            yardSignRes.ownedMat,
            yardSignRes.hitMat
        ],
        geos: [
            yardSignRes.postGeo,
            yardSignRes.armGeo,
            yardSignRes.boardGeo,
            yardSignRes.hitGeo
        ]
    };
}