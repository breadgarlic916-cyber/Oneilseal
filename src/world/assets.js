/**
 * Shared procedural textures, geometries, materials, and cylinder-surface placement helpers
 */

import * as THREE from 'three';
import { CONFIG, LEAVES, PINES } from '../config.js';
import { h2 } from '../math.js';

let CA = null;
let waterMat = null;

const PD = new THREE.Object3D();
const PC = new THREE.Color();

export function getWaterMat() {
    if (!waterMat) {
        waterMat = new THREE.MeshStandardMaterial({
            color: 0x2b7fd0,
            transparent: true,
            opacity: 0.78,
            roughness: 0.15,
            metalness: 0.2,
            side: THREE.DoubleSide,
            depthWrite: false
        });
    }
    return waterMat;
}

export function createWindowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(135, 206, 250, 0.16)';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(180, 200, 220, 0.55)';
    ctx.lineWidth = 6;
    for (let x = 0; x <= 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
    }
    ctx.lineWidth = 10;
    for (let y = 0; y <= 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 24);
    return tex;
}

export function getCachedCityAssets() {
    return CA;
}

export function getCityAssets() {
    if (CA) return CA;

    const f = document.createElement('canvas');
    f.width = f.height = 64;
    const x = f.getContext('2d');
    x.fillStyle = '#f1f1f4'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#3b5878'; x.fillRect(12, 22, 40, 26);
    x.fillStyle = '#9aa3ad'; x.fillRect(12, 48, 40, 3);
    const ft = new THREE.CanvasTexture(f);
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
    ft.anisotropy = 8;

    const e = document.createElement('canvas');
    e.width = e.height = 64;
    const ex = e.getContext('2d');
    ex.fillStyle = '#000'; ex.fillRect(0, 0, 64, 64);
    ex.fillStyle = '#ffd9a0'; ex.fillRect(12, 22, 40, 26);
    const et = new THREE.CanvasTexture(e);
    et.wrapS = et.wrapT = THREE.RepeatWrapping;

    const bMat = new THREE.MeshStandardMaterial({
        map: ft,
        roughness: 0.8,
        metalness: 0.05,
        emissive: 0xffffff,
        emissiveMap: et,
        emissiveIntensity: 0
    });
    bMat.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vSeed;')
            .replace(
                '#include <uv_vertex>',
                `#include <uv_vertex>
                vec3 isz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                float fu = abs(normal.x) > 0.5 ? position.z * isz.z : position.x * isz.x;
                vUv = abs(normal.y) > 0.5 ? vec2(0.03) : vec2(fu / 4.0, position.y * isz.y / 3.6);
                vSeed = instanceMatrix[3].xz * 0.013;`
            );
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vSeed;')
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                totalEmissiveRadiance *= step(0.5, fract(sin(dot(floor(vUv) + vSeed, vec2(12.9898, 78.233))) * 43758.5453));`
            );
    };
    bMat.customProgramCacheKey = () => 'facade';

    // Modern Reflective Skyscraper Curtain-Wall Material (for distant/unloaded downtown towers)
    // 256x256 tile = 2 vertical glass bays (1.85 m each -> 3.7 m) x 1 office floor (4.0 m)
    const tw = document.createElement('canvas');
    tw.width = tw.height = 256;
    const twx = tw.getContext('2d');
    const te = document.createElement('canvas');
    te.width = te.height = 256;
    const texE = te.getContext('2d');

    // Dark anodized aluminum mullions & floor spandrel framing
    twx.fillStyle = '#25303d';
    twx.fillRect(0, 0, 256, 256);
    texE.fillStyle = '#000000';
    texE.fillRect(0, 0, 256, 256);

    // Subtle dark slate roof swatch in corner (uv = 0.008) so tower roofs look crisp concrete, not glass
    twx.fillStyle = '#475569';
    twx.fillRect(0, 0, 6, 6);

    // Horizontal floor spandrel bands (top & bottom) and slim metallic highlight lines
    twx.fillStyle = '#1e293b';
    twx.fillRect(0, 0, 256, 24);
    twx.fillRect(0, 218, 256, 38);
    twx.fillStyle = '#475569';
    twx.fillRect(0, 24, 256, 4);
    twx.fillRect(0, 214, 256, 4);

    // Draw 2 tightly divided sky-reflecting skyscraper glass panes + upper transom panes
    for (let p = 0; p < 2; p++) {
        const px0 = p * 128 + 9;
        const pw = 110;
        const gSky = twx.createLinearGradient(px0, 28, px0 + pw, 214);
        if (p === 0) {
            gSky.addColorStop(0.0, '#6ba4cf');
            gSky.addColorStop(0.35, '#a9cfe8');
            gSky.addColorStop(0.62, '#5c93bf');
            gSky.addColorStop(1.0, '#3a6a96');
        } else {
            gSky.addColorStop(0.0, '#5a92bf');
            gSky.addColorStop(0.42, '#8ebbe0');
            gSky.addColorStop(0.68, '#bfdcf0');
            gSky.addColorStop(1.0, '#3e709c');
        }
        twx.fillStyle = gSky;
        twx.fillRect(px0, 28, pw, 186);

        // Soft wispy cloud reflection streaks across glass panes
        twx.fillStyle = 'rgba(240, 249, 255, 0.34)';
        twx.beginPath();
        twx.ellipse(px0 + pw * (p === 0 ? 0.42 : 0.62), 94 + p * 30, 44, 18, -0.18, 0, Math.PI * 2);
        twx.fill();
        twx.fillStyle = 'rgba(224, 242, 254, 0.24)';
        twx.beginPath();
        twx.ellipse(px0 + pw * (p === 0 ? 0.66 : 0.34), 156 - p * 22, 38, 14, 0.14, 0, Math.PI * 2);
        twx.fill();

        // Slim intermediate horizontal clerestory transom
        twx.fillStyle = '#334155';
        twx.fillRect(px0, 74, pw, 5);

        // Inner dark glass frame bevel
        twx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        twx.lineWidth = 3;
        twx.strokeRect(px0 + 1.5, 29.5, pw - 3, 183);

        // Nighttime warm glowing office interior strictly inside the glass cutout
        const gLit = texE.createLinearGradient(0, 28, 0, 214);
        gLit.addColorStop(0.0, '#fff4dc');
        gLit.addColorStop(0.28, '#ffe0a8');
        gLit.addColorStop(1.0, '#c89b62');
        texE.fillStyle = gLit;
        texE.fillRect(px0 + 3, 30, pw - 6, 42);
        texE.fillRect(px0 + 3, 81, pw - 6, 131);
    }

    const towerTex = new THREE.CanvasTexture(tw);
    towerTex.wrapS = towerTex.wrapT = THREE.RepeatWrapping;
    towerTex.anisotropy = 8;

    const towerEmTex = new THREE.CanvasTexture(te);
    towerEmTex.wrapS = towerEmTex.wrapT = THREE.RepeatWrapping;

    const towerMat = new THREE.MeshStandardMaterial({
        map: towerTex,
        roughness: 0.16,
        metalness: 0.42,
        emissive: 0xffffff,
        emissiveMap: towerEmTex,
        emissiveIntensity: 0
    });
    towerMat.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vTSeed;')
            .replace(
                '#include <uv_vertex>',
                `#include <uv_vertex>
                vec3 tsz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                float tfu = abs(normal.x) > 0.5 ? position.z * tsz.z : position.x * tsz.x;
                vUv = abs(normal.y) > 0.5 ? vec2(0.008) : vec2(tfu / 3.7, position.y * tsz.y / 4.0);
                vTSeed = instanceMatrix[3].xz * 0.017;`
            );
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vTSeed;')
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                vec2 suiteCell = vec2(floor(vUv.x * 0.5), floor(vUv.y));
                totalEmissiveRadiance *= step(0.42, fract(sin(dot(suiteCell + vTSeed, vec2(12.9898, 78.233))) * 43758.5453));`
            );
    };
    towerMat.customProgramCacheKey = () => 'towerCurtain';

    const gc = document.createElement('canvas');
    gc.width = gc.height = 64;
    const gx = gc.getContext('2d');
    const gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,255,255,1)');
    gg.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = gg;
    gx.fillRect(0, 0, 64, 64);

    // Highway texture (sidewalks, curbs, asphalt, edge lines, dashed centerline)
    const rc = document.createElement('canvas');
    rc.width = rc.height = 128;
    const rx = rc.getContext('2d');
    const lp = m => ((m + 12) / 24) * 128;
    rx.fillStyle = '#a7acb4'; rx.fillRect(0, 0, 128, 128);
    rx.fillStyle = '#8d9097'; rx.fillRect(lp(-8.6), 0, lp(8.6) - lp(-8.6), 128);
    rx.fillStyle = '#2f3237'; rx.fillRect(lp(-8), 0, lp(8) - lp(-8), 128);
    rx.fillStyle = '#d8d8d8'; rx.fillRect(lp(-7.4), 0, 2, 128); rx.fillRect(lp(7.4) - 2, 0, 2, 128);
    rx.fillStyle = '#d9c24a'; rx.fillRect(lp(0) - 1, 0, 2, 64);
    rx.fillStyle = '#9aa0a8'; rx.fillRect(0, 0, lp(-8.6), 1); rx.fillRect(lp(8.6), 0, 128 - lp(8.6), 1);
    const rt = new THREE.CanvasTexture(rc);
    rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    rt.anisotropy = 8;

    // Clean dark asphalt texture matched directly to highway asphalt (#2f3237) for seamless EV slip ramps
    const ac = document.createElement('canvas');
    ac.width = ac.height = 128;
    const ax = ac.getContext('2d');
    ax.fillStyle = '#2f3237'; ax.fillRect(0, 0, 128, 128);
    for (let q = 0; q < 220; q++) {
        ax.fillStyle = q % 2 ? '#2b2e33' : '#34383f';
        ax.fillRect((q * 41) % 128, (q * 67) % 128, 2, 2);
    }
    ax.fillStyle = '#d8d8d8';
    ax.fillRect(3, 0, 2, 128);
    ax.fillRect(123, 0, 2, 128);
    const atTex = new THREE.CanvasTexture(ac);
    atTex.wrapS = atTex.wrapT = THREE.RepeatWrapping;
    atTex.anisotropy = 8;

    const pc = document.createElement('canvas');
    pc.width = pc.height = 64;
    const pq = pc.getContext('2d');
    pq.fillStyle = '#a9aeb6'; pq.fillRect(0, 0, 64, 64);
    pq.fillStyle = '#9aa0a8'; pq.fillRect(0, 0, 64, 1); pq.fillRect(0, 0, 1, 64); pq.fillRect(63, 0, 1, 64);
    const pt = new THREE.CanvasTexture(pc);
    pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
    pt.anisotropy = 8;

    const tc = document.createElement('canvas');
    tc.width = tc.height = 64;
    const tq = tc.getContext('2d');
    tq.fillStyle = '#cdbd91'; tq.fillRect(0, 0, 64, 64);
    for (let q = 0; q < 160; q++) {
        tq.fillStyle = q % 2 ? '#b8a878' : '#dccda2';
        tq.fillRect((q * 37) % 64, (q * 53) % 64, 2, 2);
    }
    tq.fillStyle = '#8f8466'; tq.fillRect(0, 0, 4, 64); tq.fillRect(60, 0, 4, 64);
    const tt = new THREE.CanvasTexture(tc);
    tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
    tt.anisotropy = 8;

    CA = {
        bMat,
        towerMat,
        box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        roof: new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
        trunk: new THREE.CylinderGeometry(0.5, 0.7, 1, 5, 1, true).translate(0, 0.5, 0),
        pine: new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0),
        cyl: new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0),
        canopy: new THREE.IcosahedronGeometry(1, 0),
        rMat: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
        tMat: new THREE.MeshStandardMaterial({ roughness: 1 }),
        cMat: new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
        metalMat: new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.75 }),
        glassMat: new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0.1 }),
        glow: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        poleMat: new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7 }),
        headMat: new THREE.MeshBasicMaterial({ color: 0x555555 }),
        glowMat: new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(gc),
            color: 0xffcf8a,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }),
        roadMat: new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9, side: THREE.DoubleSide }),
        apronMat: new THREE.MeshStandardMaterial({ map: atTex, roughness: 0.92, side: THREE.DoubleSide }),
        padMat: new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.DoubleSide }),
        trailMat: new THREE.MeshStandardMaterial({ map: tt, roughness: 1, side: THREE.DoubleSide }),
        disc: new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
        cyanGlow: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        greenGlow: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
        orangeGlow: new THREE.MeshBasicMaterial({ color: 0xfb923c }),
        limeGlow: new THREE.MeshBasicMaterial({ color: 0xa3e635 })
    };
    return CA;
}

export function placeAt(mesh, idx, thv, s, z, bs, sx, sy, sz, head, color) {
    if (!mesh) return;
    const th = thv + s / CONFIG.RADIUS;
    const rr = CONFIG.RADIUS - bs;
    PD.position.set(Math.sin(th) * rr, -Math.cos(th) * rr, z);
    PD.rotation.set(0, -head, th, 'ZYX');
    PD.scale.set(sx, sy, sz);
    PD.updateMatrix();
    mesh.setMatrixAt(idx, PD.matrix);
    if (color) mesh.setColorAt(idx, PC.set(color));
}

export function positionOnCylinder(obj, theta, z, h, head) {
    const rr = CONFIG.RADIUS - h;
    obj.position.set(Math.sin(theta) * rr, -Math.cos(theta) * rr, z);
    obj.rotation.set(0, -head, theta, 'ZYX');
}

export function mkInst(grp, geo, mat, n) {
    if (n <= 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.count = n;
    im.frustumCulled = false;
    grp.add(im);
    return im;
}

/**
 * Place instanced street lamps. Each item in `list` can be `[s, z]` or `[s, z, baseH]`.
 * Falls back to `defaultH` when a per-lamp elevation is omitted.
 */
export function mkLamps(grp, thv, list, defaultH = 0) {
    if (!list || list.length === 0) return;
    const A = getCityAssets();
    const n = list.length;
    const p = mkInst(grp, A.trunk, A.poleMat, n);
    const h = mkInst(grp, A.canopy, A.headMat, n);
    const g = mkInst(grp, A.glow, A.glowMat, n);
    list.forEach((item, i) => {
        const s = item[0];
        const z = item[1];
        const g0 = item.length > 2 && item[2] != null ? item[2] : defaultH;
        placeAt(p, i, thv, s, z, g0, 0.25, 5.6, 0.25, 0);
        placeAt(h, i, thv, s, z, g0 + 5.5, 0.4, 0.3, 0.4, 0);
        placeAt(g, i, thv, s, z, g0 + 0.25, 18, 1, 18, 0);
    });
}

export function addTrees(grp, thv, list) {
    if (!list || list.length === 0) return;
    const A = getCityAssets();
    const nP = list.filter(t => t[3] === 1).length;
    const nC = list.length - nP;
    const mT = mkInst(grp, A.trunk, A.tMat, list.length);
    const mC = nC > 0 ? mkInst(grp, A.canopy, A.cMat, nC) : null;
    const mP = nP > 0 ? mkInst(grp, A.pine, A.cMat, nP) : null;
    let i = 0;
    let b = 0;
    let p = 0;
    for (const t of list) {
        const s = t[0];
        const z = t[1];
        const h = t[2];
        const g0 = t[4] || 0;
        const pine = t[3] === 1;
        const th = pine ? h * 0.18 : h * 0.35;
        const cr = h * 0.28;
        const hv = h2(s * 7 | 0, z * 7 | 0, 3);
        placeAt(mT, i++, thv, s, z, g0, 0.5, th, 0.5, 0, '#5c4033');
        if (pine) placeAt(mP, p++, thv, s, z, g0 + th, cr * 0.9, h - th, cr * 0.9, 0, PINES[hv * PINES.length | 0]);
        else placeAt(mC, b++, thv, s, z, g0 + th + cr * 0.6, cr, cr * 1.15, cr, 0, LEAVES[hv * LEAVES.length | 0]);
    }
}

/**
 * Curved polyline ribbon on the cylinder surface.
 * Optional `heightFn(s, z)` elevates each vertex cleanly over graded terrain or ramps.
 */
export function polyRibbon(grp, thv, pts, hw, mat, vl, heightFn = null) {
    const R = CONFIG.RADIUS;
    const Pp = [];
    const Nm = [];
    const UV = [];
    const IDX = [];
    let cum = 0;
    pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        const dx = q[0] - o[0];
        const dz = q[1] - o[1];
        const dl = Math.hypot(dx, dz) || 1;
        const nx = -dz / dl;
        const nz = dx / dl;
        if (i) cum += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
        [-hw, hw].forEach((lat, k) => {
            const s = p[0] + nx * lat;
            const z = p[1] + nz * lat;
            const th = thv + s / R;
            const yOff = (heightFn ? heightFn(s, z) : 0) + 0.12;
            const rr = R - yOff;
            Pp.push(Math.sin(th) * rr, -Math.cos(th) * rr, z);
            Nm.push(-Math.sin(th), Math.cos(th), 0);
            UV.push(k, cum / vl);
        });
        if (i) {
            const a = (i - 1) * 2;
            IDX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(IDX);
    grp.add(new THREE.Mesh(geo, mat));
}