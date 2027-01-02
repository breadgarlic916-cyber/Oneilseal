/**
 * Shared Interior Procedural Textures, Materials, Skyscraper Curtain-Wall Glass Shader
 * and Safe Group Disposal
 *
 * Extracted from `builder.js` so shader/material tuning never bloats geometry builders.
 */

import * as THREE from 'three';

let sharedMats = null;
const TMP_SUN_DIR = new THREE.Vector3(0.5, 0.72, 0.35).normalize();

/**
 * One-way architectural skyscraper curtain-wall glass shader (Three.js r128 + logdepthbuf safe):
 *  - Exterior Front Face (`gl_FrontFacing`):
 *      * Daytime: bright upright sky & drifting cloud reflection with subtle per-pane glass bow
 *        and Fresnel opacity (0.76 -> 0.94), making towers look sleek and mirror-reflective outside.
 *      * Nighttime: sky reflection fades away; interior-loaded towers turn transparent so real
 *        lit offices shine through, while city-wide exterior shells (`enableExtNightGlow = true`)
 *        bloom with realistic multi-pane illuminated office suites.
 *  - Interior Back Face (`!gl_FrontFacing`):
 *      * Day & Night: crystal-clear low-glare viewing glass (0.08 -> 0.19 opacity) so looking out
 *        at the O'Neill Cylinder valleys from inside offices stays effortless.
 */
function createCurtainWallMaterial(enableExtNightGlow = false) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uDay: { value: 1.0 },
            uCloud: { value: 0.0 },
            uTime: { value: 0.0 },
            uSunDir: { value: TMP_SUN_DIR.clone() },
            uExtNightCap: { value: enableExtNightGlow ? 1.0 : 0.0 }
        },
        vertexShader: `
            #include <common>
            #include <logdepthbuf_pars_vertex>
            attribute vec2 aPaneGrid;
            varying vec2 vUv;
            varying vec2 vPaneGrid;
            varying vec3 vWorldPos;
            varying vec3 vWorldNormal;
            varying vec3 vLocalRight;
            varying vec3 vLocalUp;
            varying vec3 vLocalFwd;
            varying float vInstSeed;

            void main() {
                vUv = uv;
                vPaneGrid = aPaneGrid;

                vec4 localPos = vec4(position, 1.0);
                vec3 localN = normal;
                vInstSeed = 0.0;

                #ifdef USE_INSTANCING
                    localPos = instanceMatrix * localPos;
                    localN = normalize(mat3(instanceMatrix) * localN);
                    vInstSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
                #endif

                vec4 worldPosition = modelMatrix * localPos;
                vWorldPos = worldPosition.xyz;
                vWorldNormal = normalize(mat3(modelMatrix) * localN);

                // Building upright gravity basis in world space (keeps cylinder sky reflections
                // upright across ALL 3 valleys for both batched city exteriors & walk-in interiors!)
                #ifdef USE_INSTANCING
                    mat3 basisM3 = mat3(modelMatrix) * mat3(instanceMatrix);
                #else
                    mat3 basisM3 = mat3(modelMatrix);
                #endif
                vLocalRight = normalize(basisM3 * vec3(1.0, 0.0, 0.0));
                vLocalUp = normalize(basisM3 * vec3(0.0, 1.0, 0.0));
                vLocalFwd = normalize(cross(vLocalRight, vLocalUp));

                vec4 mvPosition = viewMatrix * worldPosition;
                gl_Position = projectionMatrix * mvPosition;
                #include <logdepthbuf_vertex>
            }
        `,
        fragmentShader: `
            #include <common>
            #include <logdepthbuf_pars_fragment>
            uniform float uDay;
            uniform float uCloud;
            uniform float uTime;
            uniform vec3 uSunDir;
            uniform float uExtNightCap;

            varying vec2 vUv;
            varying vec2 vPaneGrid;
            varying vec3 vWorldPos;
            varying vec3 vWorldNormal;
            varying vec3 vLocalRight;
            varying vec3 vLocalUp;
            varying vec3 vLocalFwd;
            varying float vInstSeed;

            float hash21(vec2 p) {
                p = fract(p * vec2(234.34, 435.345));
                p += dot(p, p + 34.23);
                return fract(p.x * p.y);
            }

            float vnoise2(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                float a = hash21(i);
                float b = hash21(i + vec2(1.0, 0.0));
                float c = hash21(i + vec2(0.0, 1.0));
                float d = hash21(i + vec2(1.0, 1.0));
                return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
            }

            float fbmClouds(vec2 p) {
                float v = 0.0;
                float a = 0.52;
                for (int i = 0; i < 3; i++) {
                    v += a * vnoise2(p);
                    p = p * 2.08 + vec2(13.7, 7.3);
                    a *= 0.5;
                }
                return v;
            }

            void main() {
                vec3 V = normalize(cameraPosition - vWorldPos);
                vec3 N = normalize(vWorldNormal);
                if (!gl_FrontFacing) N = -N;

                // Synchronized individual skyscraper glass pane coordinates
                vec2 grid = max(vPaneGrid, vec2(1.0));
                vec2 paneCoord = vUv * grid;
                vec2 paneId = floor(paneCoord);
                vec2 paneUv = fract(paneCoord);

                // Thin dark anodized inner gasket border around each individual glass pane
                float borderX = min(paneUv.x, 1.0 - paneUv.x);
                float borderY = min(paneUv.y, 1.0 - paneUv.y);
                float edgeMask = 1.0 - smoothstep(0.015, 0.042, min(borderX, borderY));

                float ndotv = clamp(dot(N, V), 0.0, 1.0);
                float fresnel = pow(1.0 - ndotv, 2.8);

                if (gl_FrontFacing) {
                    // Subtle per-pane glass bow/oil-canning tilt
                    float hA = hash21(paneId + vec2(vInstSeed * 31.0, 3.7)) - 0.5;
                    float hB = hash21(paneId + vec2(11.3, vInstSeed * 47.0)) - 0.5;
                    vec3 paneN = normalize(N + vLocalRight * (hA * 0.065) + vLocalUp * (hB * 0.055));

                    vec3 R = reflect(-V, paneN);
                    vec3 locR = normalize(vec3(
                        dot(R, vLocalRight),
                        dot(R, vLocalUp),
                        dot(R, vLocalFwd)
                    ));

                    // Architectural sky gradient (horizon mist -> rich azure zenith)
                    float skyElev = clamp(locR.y * 0.55 + 0.45, 0.0, 1.0);
                    vec3 skyHorizon = mix(vec3(0.56, 0.75, 0.90), vec3(0.45, 0.54, 0.64), uCloud);
                    vec3 skyZenith  = mix(vec3(0.18, 0.41, 0.66), vec3(0.24, 0.33, 0.44), uCloud);
                    vec3 skyCol = mix(skyHorizon, skyZenith, smoothstep(0.10, 0.92, skyElev));

                    // Soft billowing reflected clouds sliding across the curtain wall
                    vec2 cloudUv = locR.xz / (abs(locR.y) + 0.42) * 1.45
                        + vec2(uTime * 0.014, uTime * 0.006)
                        + vec2(hA * 0.45, hB * 0.35);
                    float cNoise = fbmClouds(cloudUv);
                    float cloudAmt = smoothstep(0.44 - uCloud * 0.12, 0.78, cNoise);
                    vec3 cloudCol = mix(vec3(0.92, 0.96, 1.0), vec3(0.68, 0.74, 0.82), uCloud * 0.85);
                    vec3 reflCol = mix(skyCol, cloudCol, cloudAmt * (0.72 - 0.15 * uCloud));

                    reflCol *= (0.93 + 0.13 * hash21(paneId + 19.1));
                    float sunSpec = pow(max(dot(R, normalize(uSunDir)), 0.0), 42.0) * (1.0 - 0.75 * uCloud);
                    reflCol += vec3(1.0, 0.98, 0.92) * sunSpec * 0.55;

                    float dayVis = smoothstep(0.06, 0.82, uDay);
                    vec3 nightTint = mix(vec3(0.07, 0.12, 0.20), vec3(0.18, 0.28, 0.42), fresnel);
                    vec3 glassCol = mix(nightTint, reflCol, dayVis);
                    glassCol = mix(glassCol, vec3(0.14, 0.19, 0.25), edgeMask * 0.68);

                    float dayAlpha = mix(0.75, 0.93, fresnel) - uCloud * 0.05;
                    float nightAlpha = mix(0.13, 0.29, fresnel);
                    float alpha = mix(nightAlpha, dayAlpha, dayVis);
                    alpha = max(alpha, edgeMask * mix(0.32, 0.88, dayVis));

                    // Warm multi-suite illuminated office glow on exterior skyscraper shells at night!
                    float nightGlow = (1.0 - dayVis) * uExtNightCap;
                    if (nightGlow > 0.01) {
                        vec2 suiteId = vec2(floor(paneId.x * 0.5), paneId.y);
                        float suiteRand = hash21(suiteId + vec2(vInstSeed * 71.0, 17.3));
                        float isLit = step(0.36, suiteRand);
                        float warmMix = hash21(suiteId + vec2(3.1, vInstSeed * 53.0));
                        vec3 officeCol = mix(vec3(1.0, 0.84, 0.55), vec3(0.84, 0.92, 1.0), smoothstep(0.55, 0.95, warmMix));
                        float vertGrad = mix(0.68, 1.16, smoothstep(0.08, 0.90, paneUv.y));
                        vec3 litOffice = officeCol * vertGrad * (0.78 + 0.28 * hash21(paneId + 7.1));
                        glassCol = mix(glassCol, litOffice, nightGlow * isLit * (1.0 - edgeMask * 0.85));
                        alpha = mix(alpha, max(alpha, 0.88 * isLit), nightGlow);
                    }

                    gl_FragColor = vec4(glassCol, clamp(alpha, 0.08, 0.96));
                } else {
                    // Interior looking OUT: always crystal clear, crisp, low-glare view of the habitat
                    vec3 intCol = mix(vec3(0.14, 0.20, 0.28), vec3(0.64, 0.80, 0.92), uDay * 0.65);
                    intCol = mix(intCol, vec3(0.16, 0.21, 0.27), edgeMask * 0.55);
                    float intAlpha = mix(0.08, 0.19, fresnel);
                    intAlpha = max(intAlpha, edgeMask * 0.24);
                    gl_FragColor = vec4(intCol, intAlpha);
                }

                #include <logdepthbuf_fragment>
            }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
    });
}

/**
 * Sync shared skyscraper curtain-wall glass reflections & day/night opacity with orbital clock.
 */
export function updateInteriorGlassUniforms(dayFactor, cloudCover, sunPos, dt = 0) {
    if (!sharedMats) return;
    if (sunPos) TMP_SUN_DIR.copy(sunPos).normalize();
    const list = [sharedMats.curtainGlassMat, sharedMats.extCurtainGlassMat];
    for (let i = 0; i < list.length; i++) {
        const mat = list[i];
        if (!mat || !mat.uniforms) continue;
        const u = mat.uniforms;
        u.uDay.value = dayFactor;
        u.uCloud.value = cloudCover;
        u.uTime.value = (u.uTime.value + dt) % 10000;
        if (sunPos) u.uSunDir.value.copy(TMP_SUN_DIR);
    }
}

/**
 * Cached procedural textures & materials shared across all interiors.
 */
export function getInteriorMaterials() {
    if (sharedMats) return sharedMats;

    // 1. Hardwood plank floor
    const wc = document.createElement('canvas');
    wc.width = wc.height = 128;
    const wx = wc.getContext('2d');
    wx.fillStyle = '#9c744c';
    wx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
        wx.fillStyle = y % 32 === 0 ? '#a87f55' : '#8f6842';
        wx.fillRect(0, y, 128, 15);
        wx.fillStyle = '#6b4c2e';
        wx.fillRect(0, y + 15, 128, 1);
        const jx = ((y * 3) % 96) + 16;
        wx.fillRect(jx, y, 1, 16);
    }
    const woodTex = new THREE.CanvasTexture(wc);
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.repeat.set(4, 4);

    // 2. Clean tile / marble floor
    const tc = document.createElement('canvas');
    tc.width = tc.height = 128;
    const tx = tc.getContext('2d');
    tx.fillStyle = '#cfd8e3';
    tx.fillRect(0, 0, 128, 128);
    tx.strokeStyle = '#b4c0ce';
    tx.lineWidth = 2;
    for (let i = 0; i <= 128; i += 32) {
        tx.beginPath(); tx.moveTo(i, 0); tx.lineTo(i, 128); tx.stroke();
        tx.beginPath(); tx.moveTo(0, i); tx.lineTo(128, i); tx.stroke();
    }
    const tileTex = new THREE.CanvasTexture(tc);
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(6, 6);

    // 3. Industrial concrete floor
    const cc = document.createElement('canvas');
    cc.width = cc.height = 128;
    const cx = cc.getContext('2d');
    cx.fillStyle = '#94a3b8';
    cx.fillRect(0, 0, 128, 128);
    for (let q = 0; q < 240; q++) {
        cx.fillStyle = q % 2 ? '#8795a8' : '#a1aebf';
        cx.fillRect((q * 37) % 128, (q * 71) % 128, 3, 3);
    }
    cx.strokeStyle = '#64748b';
    cx.lineWidth = 2;
    cx.strokeRect(1, 1, 126, 126);
    const concreteTex = new THREE.CanvasTexture(cc);
    concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
    concreteTex.repeat.set(8, 8);

    // 4. Glowing green EXIT sign
    const ec = document.createElement('canvas');
    ec.width = 128;
    ec.height = 48;
    const ex = ec.getContext('2d');
    ex.fillStyle = '#064e3b';
    ex.fillRect(0, 0, 128, 48);
    ex.strokeStyle = '#34d399';
    ex.lineWidth = 4;
    ex.strokeRect(2, 2, 124, 44);
    ex.fillStyle = '#6ee7b7';
    ex.font = 'bold 28px monospace';
    ex.textAlign = 'center';
    ex.textBaseline = 'middle';
    ex.fillText('EXIT', 64, 25);
    const exitTex = new THREE.CanvasTexture(ec);

    // 5. Futuristic louvered privacy window shutter slats
    const sc = document.createElement('canvas');
    sc.width = 128;
    sc.height = 128;
    const sx = sc.getContext('2d');
    sx.fillStyle = '#d8e1ec';
    sx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
        sx.fillStyle = '#e7edf5';
        sx.fillRect(4, y, 120, 5);
        sx.fillStyle = '#8b9ab0';
        sx.fillRect(4, y + 5, 120, 2);
        sx.fillStyle = '#64748b';
        sx.fillRect(4, y + 7, 120, 1);
    }
    sx.fillStyle = '#475569';
    sx.fillRect(0, 0, 4, 128);
    sx.fillRect(124, 0, 4, 128);
    const shutterTex = new THREE.CanvasTexture(sc);
    shutterTex.wrapS = THREE.ClampToEdgeWrapping;
    shutterTex.wrapT = THREE.RepeatWrapping;

    sharedMats = {
        boxGeo: new THREE.BoxGeometry(1, 1, 1),
        cylGeo: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
        solidMat: new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 }),
        woodFloorMat: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.05 }),
        tileFloorMat: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55, metalness: 0.1 }),
        concreteFloorMat: new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9, metalness: 0.05 }),
        metalMat: new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.65 }),
        glassMat: new THREE.MeshStandardMaterial({
            color: 0xbfe6ff,
            transparent: true,
            opacity: 0.24,
            roughness: 0.1,
            metalness: 0.15,
            side: THREE.DoubleSide,
            depthWrite: false
        }),
        curtainGlassMat: createCurtainWallMaterial(false),
        extCurtainGlassMat: createCurtainWallMaterial(true),
        lightMat: new THREE.MeshBasicMaterial({ color: 0xfff8e7 }),
        growLightMat: new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
        exitSignMat: new THREE.MeshBasicMaterial({ map: exitTex }),
        screenMat: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        shutterMat: new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.62, metalness: 0.18 }),
        shutterValanceMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.5 }),
        lumastatBezelMat: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.78 }),
        lumastatFaceMat: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.18, metalness: 0.35 }),
        lumastatHitMat: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
        doorHandleMat: new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.2 }),
        doorTrackFrameMat: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.4 }),
        doorMatCache: new Map()
    };
    return sharedMats;
}

export function getCachedDoorMat(color, isFireExit) {
    const M = getInteriorMaterials();
    const key = color + '|' + (isFireExit ? '1' : '0');
    let mat = M.doorMatCache.get(key);
    if (!mat) {
        mat = new THREE.MeshStandardMaterial({
            color,
            roughness: isFireExit ? 0.5 : 0.72,
            metalness: isFireExit ? 0.35 : 0.08
        });
        M.doorMatCache.set(key, mat);
    }
    return mat;
}

/**
 * Dispose all non-shared geometries and materials inside an unloaded interior group.
 */
export function disposeInteriorGroup(grp) {
    if (!grp) return;
    if (grp.parent) grp.parent.remove(grp);
    const M = getInteriorMaterials();
    const sharedSet = new Set([
        M.solidMat, M.woodFloorMat, M.tileFloorMat, M.concreteFloorMat,
        M.metalMat, M.glassMat, M.curtainGlassMat, M.extCurtainGlassMat,
        M.lightMat, M.growLightMat, M.exitSignMat, M.screenMat,
        M.shutterMat, M.shutterValanceMat, M.lumastatBezelMat, M.lumastatFaceMat, M.lumastatHitMat,
        M.doorHandleMat, M.doorTrackFrameMat,
        ...M.doorMatCache.values()
    ]);
    grp.traverse(o => {
        if (o.isInstancedMesh) {
            if (o.geometry && o.geometry !== M.boxGeo && o.geometry !== M.cylGeo) o.geometry.dispose();
            o.dispose && o.dispose();
        } else if (o.isMesh) {
            if (o.geometry && o.geometry !== M.boxGeo && o.geometry !== M.cylGeo) o.geometry.dispose();
            if (o.material && !sharedSet.has(o.material) && !(o.material.userData && o.material.userData.shared)) {
                o.material.dispose();
            }
        }
    });
}