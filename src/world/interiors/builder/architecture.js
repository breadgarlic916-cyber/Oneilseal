/**
 * Structural Architectural Geometry Helpers (Slabs, Opening-Punched Walls, Stairs & ADA Ramps)
 *
 * Extracted from `builder.js` so walls, slabs, continuous-handrail staircases, and solid-concrete
 * accessibility ramps stay compact and easy to extend.
 */

import * as THREE from 'three';

export function createArchitectureHelpers(ctx) {
    const {
        mirror, f,
        toLocal, pushColliderLocal,
        solidBoxes, metalBoxes, floorMeshes, rampGeos,
        addBox, addGlass, addShutter,
        planLedger
    } = ctx;

    const runTagged = (category, fn) => {
        const prev = ctx.recordingCategory;
        ctx.recordingCategory = category;
        try {
            return fn();
        } finally {
            ctx.recordingCategory = prev;
        }
    };

    function addFloorSlab(ux, yTop, uz, sx, sz, style = 'tile', thickness = 0.24, collide = true) {
        if (planLedger) {
            planLedger.slabs.push({
                ux,
                uz,
                sx: Math.abs(sx),
                sz: Math.abs(sz),
                yTop,
                thickness,
                style
            });
        }
        if (ctx.isBlueprint) return;
        const [lx, lz] = toLocal(ux, uz);
        if (style === 'wood' || style === 'tile' || style === 'concrete') {
            floorMeshes.push({ x: lx, y: yTop - thickness / 2, z: lz, sx: Math.abs(sx), sy: thickness, sz: Math.abs(sz), style });
        } else {
            solidBoxes.push([lx, yTop - thickness / 2, lz, Math.abs(sx), thickness, Math.abs(sz), style]);
        }
        if (collide) pushColliderLocal(lx, lz, sx, sz, yTop - thickness, yTop);
    }

    function addFloorSlabWithHole(w, d, yTop, hx0, hx1, hz0, hz1, style = 'tile', thickness = 0.24, collide = true) {
        const hw = w / 2;
        const hd = d / 2;
        const x0 = Math.max(-hw, Math.min(hx0, hx1));
        const x1 = Math.min(hw, Math.max(hx0, hx1));
        const z0 = Math.max(-hd, Math.min(hz0, hz1));
        const z1 = Math.min(hd, Math.max(hz0, hz1));

        if (x0 > -hw + 0.05) {
            addFloorSlab((-hw + x0) / 2, yTop, 0, x0 + hw, d, style, thickness, collide);
        }
        if (hw > x1 + 0.05) {
            addFloorSlab((x1 + hw) / 2, yTop, 0, hw - x1, d, style, thickness, collide);
        }
        if (z0 > -hd + 0.05 && x1 > x0 + 0.05) {
            addFloorSlab((x0 + x1) / 2, yTop, (-hd + z0) / 2, x1 - x0, z0 + hd, style, thickness, collide);
        }
        if (hd > z1 + 0.05 && x1 > x0 + 0.05) {
            addFloorSlab((x0 + x1) / 2, yTop, (z1 + hd) / 2, x1 - x0, hd - z1, style, thickness, collide);
        }
    }

    /**
     * Build a canonical X-aligned wall from `ux0..ux1` at `uz`, cleanly punching openings
     * (doors, glass windows, and optional motorized privacy shutters) with zero z-fighting.
     */
    function addWallX(ux0, ux1, uz, y0, height, thick, col, openings = []) {
        const a = Math.min(ux0, ux1);
        const b = Math.max(ux0, ux1);
        if (b - a < 0.02 || height < 0.02) return;

        const ops = (openings || [])
            .map(op => ({
                ...op,
                s0: Math.max(a, op.uCenter - op.width / 2),
                s1: Math.min(b, op.uCenter + op.width / 2)
            }))
            .filter(op => op.s1 > op.s0 + 0.02)
            .sort((p, q) => p.s0 - q.s0);

        runTagged('wall', () => {
            let cursor = a;
            for (const op of ops) {
                if (op.s0 > cursor + 0.01) {
                    if (planLedger) {
                        planLedger.walls.push({
                            x0: cursor, z0: uz, x1: op.s0, z1: uz,
                            y0, y1: y0 + height, thick, alongX: true
                        });
                    }
                    addBox((cursor + op.s0) / 2, y0, uz, op.s0 - cursor, height, thick, col, true);
                }
                const opW = op.s1 - op.s0;
                const opC = (op.s0 + op.s1) / 2;
                const yb = Math.max(0, Math.min(height, op.yBottom || 0));
                const yt = Math.max(yb, Math.min(height, op.yTop != null ? op.yTop : height));

                if (planLedger) {
                    planLedger.openings.push({
                        x0: op.s0, z0: uz, x1: op.s1, z1: uz,
                        ux: opC, uz, width: opW,
                        y0: y0 + yb, y1: y0 + yt,
                        wallY0: y0, wallY1: y0 + height,
                        thick, alongX: true,
                        glass: Boolean(op.glass),
                        sillH: yb
                    });
                }

                if (yb > 0.02) {
                    addBox(opC, y0, uz, opW, yb, thick, col, true);
                }
                if (height - yt > 0.02) {
                    addBox(opC, y0 + yt, uz, opW, height - yt, thick, col, true);
                }
                if (op.glass && yt - yb > 0.05) {
                    addGlass(opC, y0 + yb, uz, opW, yt - yb, 0.06, true);
                    if (op.shutterZone) {
                        addShutter({
                            ux: opC,
                            y0: y0 + yb,
                            uz,
                            width: opW,
                            height: yt - yb,
                            wallThick: thick,
                            alongX: true,
                            inDir: uz >= 0 ? -1 : 1,
                            zoneId: op.shutterZone,
                            label: op.shutterLabel || 'Window Shutter'
                        });
                    }
                }
                cursor = Math.max(cursor, op.s1);
            }

            if (b > cursor + 0.01) {
                if (planLedger) {
                    planLedger.walls.push({
                        x0: cursor, z0: uz, x1: b, z1: uz,
                        y0, y1: y0 + height, thick, alongX: true
                    });
                }
                addBox((cursor + b) / 2, y0, uz, b - cursor, height, thick, col, true);
            }
        });
    }

    /**
     * Build a canonical Z-aligned wall from `uz0..uz1` at `ux`, cleanly punching openings
     * (doors, glass windows, and optional motorized privacy shutters) with zero z-fighting.
     */
    function addWallZ(uz0, uz1, ux, y0, height, thick, col, openings = []) {
        const a = Math.min(uz0, uz1);
        const b = Math.max(uz0, uz1);
        if (b - a < 0.02 || height < 0.02) return;

        const ops = (openings || [])
            .map(op => ({
                ...op,
                s0: Math.max(a, op.uCenter - op.width / 2),
                s1: Math.min(b, op.uCenter + op.width / 2)
            }))
            .filter(op => op.s1 > op.s0 + 0.02)
            .sort((p, q) => p.s0 - q.s0);

        runTagged('wall', () => {
            let cursor = a;
            for (const op of ops) {
                if (op.s0 > cursor + 0.01) {
                    if (planLedger) {
                        planLedger.walls.push({
                            x0: ux, z0: cursor, x1: ux, z1: op.s0,
                            y0, y1: y0 + height, thick, alongX: false
                        });
                    }
                    addBox(ux, y0, (cursor + op.s0) / 2, thick, height, op.s0 - cursor, col, true);
                }
                const opW = op.s1 - op.s0;
                const opC = (op.s0 + op.s1) / 2;
                const yb = Math.max(0, Math.min(height, op.yBottom || 0));
                const yt = Math.max(yb, Math.min(height, op.yTop != null ? op.yTop : height));

                if (planLedger) {
                    planLedger.openings.push({
                        x0: ux, z0: op.s0, x1: ux, z1: op.s1,
                        ux, uz: opC, width: opW,
                        y0: y0 + yb, y1: y0 + yt,
                        wallY0: y0, wallY1: y0 + height,
                        thick, alongX: false,
                        glass: Boolean(op.glass),
                        sillH: yb
                    });
                }

                if (yb > 0.02) {
                    addBox(ux, y0, opC, thick, yb, opW, col, true);
                }
                if (height - yt > 0.02) {
                    addBox(ux, y0 + yt, opC, thick, height - yt, opW, col, true);
                }
                if (op.glass && yt - yb > 0.05) {
                    addGlass(ux, y0 + yb, opC, 0.06, yt - yb, opW, true);
                    if (op.shutterZone) {
                        addShutter({
                            ux,
                            y0: y0 + yb,
                            uz: opC,
                            width: opW,
                            height: yt - yb,
                            wallThick: thick,
                            alongX: false,
                            inDir: ux >= 0 ? -1 : 1,
                            zoneId: op.shutterZone,
                            label: op.shutterLabel || 'Window Shutter'
                        });
                    }
                }
                cursor = Math.max(cursor, op.s1);
            }

            if (b > cursor + 0.01) {
                if (planLedger) {
                    planLedger.walls.push({
                        x0: ux, z0: cursor, x1: ux, z1: b,
                        y0, y1: y0 + height, thick, alongX: false
                    });
                }
                addBox(ux, y0, (cursor + b) / 2, thick, height, b - cursor, col, true);
            }
        });
    }

    function addStaircaseZ(ux, uzStart, uzEnd, yStart, yEnd, width, col = '#7c5c3e', railSide = -1, solidUnder = false) {
        if (planLedger) {
            planLedger.stairs.push({
                axis: 'z',
                ux,
                uzStart,
                uzEnd,
                yStart,
                yEnd,
                width: Math.abs(width)
            });
        }
        if (ctx.isBlueprint) return;
        runTagged('stair', () => {
            const rise = yEnd - yStart;
            const steps = Math.max(8, Math.ceil(Math.abs(rise) / 0.26));
            const stepH = rise / steps;
            const stepD = (uzEnd - uzStart) / steps;
            const absD = Math.abs(stepD);
            const railSides = railSide === 2 ? [-1, 1] : railSide !== 0 ? [railSide] : [];
            const baseFloor = Math.min(yStart, yEnd) - 0.10;

            for (let i = 0; i < steps; i++) {
                const sz = uzStart + (i + 0.5) * stepD;
                const top = yStart + (i + 1) * stepH;
                const treadThick = Math.abs(stepH) * 1.45 + 0.08;
                const bot = solidUnder
                    ? baseFloor
                    : (rise >= 0 ? Math.max(yStart, top - treadThick) : top - treadThick);
                addBox(ux, bot, sz, width, top - bot, absD + 0.05, col, true);

                if (i === 0 || i === steps - 1 || i % 3 === 0) {
                    for (const rs of railSides) {
                        const rx = ux + rs * (width / 2 - 0.04);
                        addBox(rx, top, sz, 0.045, 0.94, 0.045, '#475569', false, true);
                    }
                }
            }

            if (railSides.length) {
                const [lx, lz0] = toLocal(ux, uzStart);
                const [, lz1] = toLocal(ux, uzEnd);
                const dz = lz1 - lz0;
                const slopeLen = Math.hypot(dz, rise);
                const rotX = Math.atan2(-rise, dz);
                const midZ = (lz0 + lz1) * 0.5;
                const midY = (yStart + yEnd) * 0.5;
                for (const rs of railSides) {
                    const rxLocal = lx + mirror * rs * (width / 2 - 0.04);
                    metalBoxes.push([rxLocal, midY + 0.94, midZ, 0.06, 0.06, slopeLen + 0.08, '#334155', rotX, 0]);
                }
            }
        });
    }

    function addStaircaseX(uxStart, uxEnd, uz, yStart, yEnd, width, col = '#7c5c3e', railSide = 0, solidUnder = false) {
        if (planLedger) {
            planLedger.stairs.push({
                axis: 'x',
                uz,
                uxStart,
                uxEnd,
                yStart,
                yEnd,
                width: Math.abs(width)
            });
        }
        if (ctx.isBlueprint) return;
        runTagged('stair', () => {
            const rise = yEnd - yStart;
            const steps = Math.max(8, Math.ceil(Math.abs(rise) / 0.26));
            const stepH = rise / steps;
            const stepD = (uxEnd - uxStart) / steps;
            const absD = Math.abs(stepD);
            const railSides = railSide === 2 ? [-1, 1] : railSide !== 0 ? [railSide] : [];
            const baseFloor = Math.min(yStart, yEnd) - 0.10;

            for (let i = 0; i < steps; i++) {
                const sx = uxStart + (i + 0.5) * stepD;
                const top = yStart + (i + 1) * stepH;
                const treadThick = Math.abs(stepH) * 1.45 + 0.08;
                const bot = solidUnder
                    ? baseFloor
                    : (rise >= 0 ? Math.max(yStart, top - treadThick) : top - treadThick);
                addBox(sx, bot, uz, absD + 0.05, top - bot, width, col, true);

                if (i === 0 || i === steps - 1 || i % 3 === 0) {
                    for (const rs of railSides) {
                        const rz = uz + rs * (width / 2 - 0.04);
                        addBox(sx, top, rz, 0.045, 0.94, 0.045, '#475569', false, true);
                    }
                }
            }

            if (railSides.length) {
                const [lx0, lz] = toLocal(uxStart, uz);
                const [lx1] = toLocal(uxEnd, uz);
                const dx = lx1 - lx0;
                const slopeLen = Math.hypot(dx, rise);
                const rotZ = Math.atan2(rise, dx);
                const midX = (lx0 + lx1) * 0.5;
                const midY = (yStart + yEnd) * 0.5;
                for (const rs of railSides) {
                    const rzLocal = lz + f * rs * (width / 2 - 0.04);
                    metalBoxes.push([midX, midY + 0.94, rzLocal, slopeLen + 0.08, 0.06, 0.06, '#334155', 0, rotZ]);
                }
            }
        });
    }

    /**
     * Smooth solid concrete ADA accessibility / service ramp along the canonical X axis,
     * seated down to the yard floor (zero floating gap!) with sloped safety curbs,
     * continuous angled dual steel handrails, and fine-stepped walkable/drivable collision.
     */
    function addRampX(uxStart, uxEnd, uz, yStart, yEnd, width, col = '#94a3b8', railSide = 2) {
        if (planLedger) {
            planLedger.ramps.push({
                uz,
                uxStart,
                uxEnd,
                yStart,
                yEnd,
                width: Math.abs(width)
            });
        }
        if (ctx.isBlueprint) return;
        const [lx0, lz] = toLocal(uxStart, uz);
        const [lx1] = toLocal(uxEnd, uz);
        const xa = Math.min(lx0, lx1);
        const xb = Math.max(lx0, lx1);
        const ya = lx0 <= lx1 ? yStart : yEnd;
        const yb = lx0 <= lx1 ? yEnd : yStart;
        const hw = Math.abs(width) * 0.5;
        const zA = lz - hw;
        const zB = lz + hw;
        const yBase = Math.min(yStart, yEnd) - 0.14;

        // 1. Solid 6-face sloped concrete wedge prism
        const B0A = [xa, yBase, zA], B0B = [xa, yBase, zB];
        const B1A = [xb, yBase, zA], B1B = [xb, yBase, zB];
        const T0A = [xa, ya, zA],    T0B = [xa, ya, zB];
        const T1A = [xb, yb, zA],    T1B = [xb, yb, zB];

        const verts = [];
        const pushQuad = (a, b, c, d) => {
            verts.push(
                a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
                a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
            );
        };
        pushQuad(T0A, T0B, T1B, T1A);
        pushQuad(B0A, B1A, B1B, B0B);
        pushQuad(B0B, B1B, T1B, T0B);
        pushQuad(B1A, B0A, T0A, T1A);
        pushQuad(B0A, B0B, T0B, T0A);
        pushQuad(B1B, B1A, T1A, T1B);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.computeVertexNormals();
        rampGeos.push({ geo, col });

        // 2. Smooth micro-stepped collision along exact ramp deck slope
        const run = Math.max(0.5, xb - xa);
        const cSteps = Math.max(12, Math.ceil(run / 0.45));
        const cStepW = run / cSteps;
        for (let i = 0; i < cSteps; i++) {
            const t = (i + 0.5) / cSteps;
            const cx = xa + run * t;
            const top = ya + (yb - ya) * t;
            pushColliderLocal(cx, lz, cStepW + 0.04, Math.abs(width), yBase, top);
        }

        // 3. Sloped ADA safety curbs + continuous angled dual steel handrails + vertical stanchions
        const railSides = railSide === 2 ? [-1, 1] : railSide !== 0 ? [railSide] : [];
        if (railSides.length) {
            const dx = xb - xa;
            const dy = yb - ya;
            const slopeLen = Math.hypot(dx, dy);
            const rotZ = Math.atan2(dy, dx);
            const midX = (xa + xb) * 0.5;
            const midY = (ya + yb) * 0.5;
            const nPosts = Math.max(4, Math.round(run / 1.65) + 1);

            for (const rs of railSides) {
                const rz = lz + f * rs * (hw - 0.06);
                metalBoxes.push([midX, midY + 0.06, rz, slopeLen + 0.04, 0.12, 0.09, '#64748b', 0, rotZ]);
                metalBoxes.push([midX, midY + 0.94, rz, slopeLen + 0.08, 0.055, 0.055, '#334155', 0, rotZ]);
                metalBoxes.push([midX, midY + 0.52, rz, slopeLen + 0.06, 0.04, 0.04, '#475569', 0, rotZ]);

                for (let p = 0; p < nPosts; p++) {
                    const frac = p / (nPosts - 1);
                    const px = xa + 0.08 + (dx - 0.16) * frac;
                    const py = ya + dy * frac;
                    metalBoxes.push([px, py + 0.47, rz, 0.05, 0.94, 0.05, '#475569']);
                }
            }
        }
    }

    return {
        addFloorSlab,
        addFloorSlabWithHole,
        addWallX,
        addWallZ,
        addStaircaseZ,
        addStaircaseX,
        addRampX
    };
}