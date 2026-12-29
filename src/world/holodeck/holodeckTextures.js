/**
 * File: src/world/holodeck/holodeckTextures.js
 * Seamless World-Scale Tessellated Procedural Textures for Concept Lab / Holodeck Surfaces
 *
 * Generates tileable CanvasTextures (`THREE.RepeatWrapping`) tuned specifically for
 * The Overwalk's warm limestone, brushed street concrete, fluted stair stone, cedar decking,
 * board-formed retaining walls, and fine-aggregate asphalt—keeping luminance grounded so
 * architectural decks never blow out to solid white and tessellating cleanly across slab seams.
 */

import * as THREE from 'three';

const textureCache = new Map();

function seededNoise(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function makeCanvasTexture(size, drawFn) {
    if (typeof document === 'undefined') return null;
    const cvs = document.createElement('canvas');
    cvs.width = size;
    cvs.height = size;
    const ctx = cvs.getContext('2d');
    if (!ctx) return null;
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

/**
 * Resolve a hex color string to an architectural tessellation preset (or null for flat accent/sign/tree colors).
 */
export function resolveHolodeckTextureSpec(colorHex, w = 1, h = 1, d = 1) {
    if (typeof colorHex !== 'string') return null;
    const c = colorHex.toLowerCase();
    // Skip tiny trim/mullion/lane-marking strips so only real architectural surfaces get tessellated
    const maxDim = Math.max(w, d);
    if (maxDim < 0.36 && h < 0.36) return null;

    // Level 2 Overwalk Decks, Sky-Bridges, Civic Plazas & Park Promenades -> Warm Travertine Running-Bond Pavers
    if (c === '#e5ded0' || c === '#f5f0e6' || c === '#ede7da' || c === '#f1ece1') {
        return { kind: 'travertine', tileSize: 2.4, tint: '#ffffff', rough: 0.84, metal: 0.04 };
    }
    // Level 1 Roadside Sidewalks & Roundabout Walkways -> Brushed Concrete Sidewalk Grid
    if (c === '#cbd5e1') {
        return { kind: 'concrete_sidewalk', tileSize: 2.4, tint: '#ffffff', rough: 0.86, metal: 0.04 };
    }
    // Stair Treads -> Fluted Granite / Stone Stair Treads with subtle anti-slip nosing
    if (c === '#d6cfc2') {
        return { kind: 'stair_stone', tileSize: 1.6, tint: '#ffffff', rough: 0.85, metal: 0.04 };
    }
    // Cedar Waterfront Boardwalks, Overlook Deck & Townhouse Porches -> Seamless Warm Cedar Planks
    if (c === '#b48a60') {
        return { kind: 'cedar_deck', tileSize: 1.8, tint: '#ffffff', rough: 0.80, metal: 0.04 };
    }
    // Retaining Walls & Culvert Concrete -> Board-Formed Architectural Concrete Panels
    if ((c === '#64748b' || c === '#475569') && (h >= 1.2 || maxDim >= 2.0)) {
        return { kind: 'concrete_wall', tileSize: 3.2, tint: c === '#475569' ? '#d8e0ea' : '#ffffff', rough: 0.84, metal: 0.06 };
    }
    // Sunken Roadways & Under-Block Parking Garage Floors -> Fine Aggregate Asphalt / Concrete
    if ((c === '#1e293b' || c === '#334155') && maxDim >= 3.0 && h <= 0.45) {
        return { kind: 'asphalt', tileSize: 3.0, tint: c === '#334155' ? '#d6dee8' : '#a8b3c2', rough: 0.90, metal: 0.05 };
    }
    return null;
}

/**
 * Retrieve (or lazily synthesize & cache) a seamless procedural CanvasTexture for the given kind.
 */
export function getHolodeckTexture(kind) {
    if (textureCache.has(kind)) return textureCache.get(kind);
    let tex = null;

    if (kind === 'travertine') {
        // Warm Limestone / Travertine Running-Bond Pavers (4 rows × 2 cols = 1.20 m × 0.60 m flagstones per 2.4 m tile!)
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(104729);
            ctx.fillStyle = '#978f82'; // recessed warm mortar joint color
            ctx.fillRect(0, 0, S, S);
            const rows = 4;
            const cols = 2;
            const rowH = S / rows;
            const colW = S / cols;
            const gap = 5;
            const tones = ['#c8bfb1', '#bfb6a7', '#cfc7ba', '#b7ae9f', '#c4bba9'];

            for (let r = 0; r < rows; r++) {
                const stagger = (r % 2) * (colW * 0.5);
                for (let c = -1; c <= cols; c++) {
                    const x0 = c * colW + stagger + gap * 0.5;
                    const y0 = r * rowH + gap * 0.5;
                    const pw = colW - gap;
                    const ph = rowH - gap;
                    const base = tones[Math.floor(rand() * tones.length)];
                    ctx.fillStyle = base;
                    ctx.fillRect(x0, y0, pw, ph);
                    // Subtle warm top-left chamfer sheen + bottom-right shadow lip
                    ctx.fillStyle = 'rgba(255,250,240,0.14)';
                    ctx.fillRect(x0, y0, pw, 3);
                    ctx.fillRect(x0, y0, 3, ph);
                    ctx.fillStyle = 'rgba(70,60,48,0.14)';
                    ctx.fillRect(x0, y0 + ph - 3, pw, 3);
                    ctx.fillRect(x0 + pw - 3, y0, 3, ph);
                }
            }
            // Fine subtle sedimentary travertine mineral grain
            for (let i = 0; i < 4200; i++) {
                const gx = rand() * S;
                const gy = rand() * S;
                const gw = 1 + rand() * 3;
                ctx.fillStyle = rand() < 0.5 ? 'rgba(255,252,245,0.065)' : 'rgba(80,70,58,0.065)';
                ctx.fillRect(gx, gy, gw, 1.5);
            }
        });
    } else if (kind === 'concrete_sidewalk') {
        // Brushed Urban Concrete Sidewalk Slabs (2 × 2 expansion-joint squares = 1.20 m × 1.20 m per 2.4 m tile!)
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(224737);
            ctx.fillStyle = '#737d8c'; // crisp saw-cut control joint
            ctx.fillRect(0, 0, S, S);
            const cells = 2;
            const cellS = S / cells;
            const gap = 5;
            const tones = ['#a4aeb9', '#9da7b3', '#aab3be', '#a0aab6'];
            for (let r = 0; r < cells; r++) {
                for (let c = 0; c < cells; c++) {
                    const x0 = c * cellS + gap * 0.5;
                    const y0 = r * cellS + gap * 0.5;
                    const sw = cellS - gap;
                    ctx.fillStyle = tones[(r * 2 + c) % tones.length];
                    ctx.fillRect(x0, y0, sw, sw);
                    // Subtle troweled border frame around each concrete slab
                    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
                    ctx.lineWidth = 4;
                    ctx.strokeRect(x0 + 5, y0 + 5, sw - 10, sw - 10);
                }
            }
            // Fine brushed concrete broom grain
            for (let i = 0; i < 4800; i++) {
                const gx = rand() * S;
                const gy = rand() * S;
                ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(30,41,59,0.065)';
                ctx.fillRect(gx, gy, 3 + rand() * 5, 1.2);
            }
        });
    } else if (kind === 'stair_stone') {
        // Fluted Granite / Limestone Stair Treads with subtle anti-slip nosing stripes
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(350377);
            ctx.fillStyle = '#b6aea0';
            ctx.fillRect(0, 0, S, S);
            // Cut stone block joints every 256 px
            ctx.fillStyle = 'rgba(72,64,54,0.28)';
            ctx.fillRect(0, 0, 4, S);
            ctx.fillRect(S / 2, 0, 4, S);
            // Subtle fluted anti-slip tread grooves
            for (let y = 0; y < S; y += 32) {
                ctx.fillStyle = 'rgba(72,64,54,0.16)';
                ctx.fillRect(0, y, S, 3);
                ctx.fillStyle = 'rgba(255,250,242,0.12)';
                ctx.fillRect(0, y + 3, S, 2);
            }
            for (let i = 0; i < 3200; i++) {
                ctx.fillStyle = rand() < 0.5 ? 'rgba(255,252,245,0.06)' : 'rgba(65,58,48,0.07)';
                ctx.fillRect(rand() * S, rand() * S, 2, 2);
            }
        });
    } else if (kind === 'cedar_deck') {
        // Seamless Warm Cedar Timber Planks (8 planks per 1.8 m tile = 22.5 cm wide boards!)
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(479909);
            ctx.fillStyle = '#563c24';
            ctx.fillRect(0, 0, S, S);
            const planks = 8;
            const pH = S / planks;
            const tones = ['#9d744c', '#916943', '#a67d54', '#8b633e', '#997049'];
            for (let p = 0; p < planks; p++) {
                const y0 = p * pH + 2;
                const h = pH - 4;
                ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
                ctx.fillRect(0, y0, S, h);
                // Staggered butt-joint per plank
                const jx = Math.floor(((p * 0.37 + 0.15) % 1) * S);
                ctx.fillStyle = '#563c24';
                ctx.fillRect(jx, y0, 3, h);
                // Longitudinal warm wood grain fibers
                for (let g = 0; g < 22; g++) {
                    const gy = y0 + rand() * h;
                    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,235,205,0.07)' : 'rgba(62,38,18,0.10)';
                    ctx.fillRect(0, gy, S, 1.5);
                }
            }
        });
    } else if (kind === 'concrete_wall') {
        // Architectural Panelized / Board-Formed Retaining Wall Concrete
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(611953);
            ctx.fillStyle = '#6c7c91';
            ctx.fillRect(0, 0, S, S);
            const rows = 4;
            const cols = 2;
            const rH = S / rows;
            const cW = S / cols;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const shade = rand() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.045)';
                    ctx.fillStyle = shade;
                    ctx.fillRect(c * cW + 2, r * rH + 2, cW - 4, rH - 4);
                    // Architectural formwork reveal joints
                    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(c * cW + 1.5, r * rH + 1.5, cW - 3, rH - 3);
                    // Subtle recessed tie-rod form holes
                    ctx.fillStyle = 'rgba(15,23,42,0.34)';
                    for (const dx of [0.22, 0.78]) {
                        ctx.beginPath();
                        ctx.arc(c * cW + cW * dx, r * rH + rH * 0.5, 3.2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
            for (let i = 0; i < 3600; i++) {
                ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.05)';
                ctx.fillRect(rand() * S, rand() * S, 2.5, 1.5);
            }
        });
    } else if (kind === 'asphalt') {
        // Fine Aggregate Urban Asphalt / Brushed Concrete Road & Garage Deck
        tex = makeCanvasTexture(512, (ctx, S) => {
            const rand = seededNoise(746773);
            ctx.fillStyle = '#364152';
            ctx.fillRect(0, 0, S, S);
            for (let i = 0; i < 9000; i++) {
                const v = rand();
                ctx.fillStyle = v < 0.5 ? 'rgba(203,213,225,0.07)' : 'rgba(10,15,26,0.14)';
                ctx.fillRect(rand() * S, rand() * S, 2.2, 2.2);
            }
        });
    }

    textureCache.set(kind, tex);
    return tex;
}

/**
 * Apply exact world-metric seamless UVs to a BoxGeometry(w, h, d) centered at (cx, cy, cz)
 * so tessellated pavers align continuously across adjacent slabs with zero stretching!
 */
export function applyWorldBoxUVs(geo, cx, cy, cz, w, h, d, tileSize) {
    const uv = geo.attributes.uv;
    if (!uv || uv.count < 24) return;
    const inv = 1 / tileSize;
    // Standard Three.js BoxGeometry 6-face layout (4 verts/face):
    // 0:+X (z,y), 1:-X (z,y), 2:+Y TOP (x,z), 3:-Y BOT (x,z), 4:+Z (x,y), 5:-Z (x,y)
    const setFace = (base, u0, u1, v0, v1) => {
        uv.setXY(base + 0, u0, v1);
        uv.setXY(base + 1, u1, v1);
        uv.setXY(base + 2, u0, v0);
        uv.setXY(base + 3, u1, v0);
    };
    const x0 = (cx - w * 0.5) * inv;
    const x1 = (cx + w * 0.5) * inv;
    const y0 = (cy - h * 0.5) * inv;
    const y1 = (cy + h * 0.5) * inv;
    const z0 = (cz - d * 0.5) * inv;
    const z1 = (cz + d * 0.5) * inv;

    setFace(0, z0, z1, y0, y1);   // +X
    setFace(4, z0, z1, y0, y1);   // -X
    setFace(8, x0, x1, z0, z1);   // +Y (TOP — world-aligned across adjacent slabs!)
    setFace(12, x0, x1, z0, z1);  // -Y
    setFace(16, x0, x1, y0, y1);  // +Z
    setFace(20, x0, x1, y0, y1);  // -Z
    uv.needsUpdate = true;
}

/**
 * Scale an ExtrudeGeometry's world-meter UVs by `1 / tileSize` for seamless curved tessellation.
 */
export function applyExtrudeTileUVs(geo, tileSize) {
    const uv = geo.attributes.uv;
    if (!uv) return;
    const inv = 1 / tileSize;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * inv, uv.getY(i) * inv);
    }
    uv.needsUpdate = true;
}
