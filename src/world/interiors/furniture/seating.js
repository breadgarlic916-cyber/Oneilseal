/**
 * Seating Furniture Module: Chairs, Sofas & Benches
 *
 * Completely independent from beds so chairs/sofas can be richly detailed
 * and carry exact sitting camera/pose metadata (`interact.kind === 'sit'`).
 */

import { recordFurniture } from './palettes.js';

/**
 * Standalone Chair (used directly, around tables, and at office/study desks)
 * facingAxis: '+z' | '-z' | '+x' | '-x'
 */
export function addChair(B, ux, y0, uz, facingAxis = '+z', opts = {}) {
    const isOffice = opts.style === 'office';
    const seatW = opts.width || (isOffice ? 0.52 : 0.46);
    const seatD = opts.depth || (isOffice ? 0.52 : 0.46);
    const seatH = opts.seatHeight || (isOffice ? 0.48 : 0.46);
    const backH = opts.backHeight || (isOffice ? 0.52 : 0.42);
    const seatCol = opts.color || (isOffice ? '#1e293b' : '#475569');
    const backCol = opts.backColor || '#334155';
    const collide = Boolean(opts.collide);

    B.addBox(ux, y0, uz, seatW, seatH, seatD, seatCol, collide);

    const backOff = seatD / 2 - 0.04;
    if (facingAxis === '+z') {
        B.addBox(ux, y0 + seatH, uz - backOff, seatW, backH, 0.08, backCol, false);
    } else if (facingAxis === '-z') {
        B.addBox(ux, y0 + seatH, uz + backOff, seatW, backH, 0.08, backCol, false);
    } else if (facingAxis === '+x') {
        B.addBox(ux - backOff, y0 + seatH, uz, 0.08, backH, seatW, backCol, false);
    } else {
        B.addBox(ux + backOff, y0 + seatH, uz, 0.08, backH, seatW, backCol, false);
    }

    recordFurniture(B, 'chair', ux, y0, uz, {
        style: isOffice ? 'office' : 'standard',
        facingAxis,
        color: seatCol,
        interact: {
            kind: 'sit',
            label: isOffice ? 'Sit in Desk Chair' : 'Sit in Chair',
            seatY: y0 + seatH,
            eyeOffsetY: 0.72,
            facingAxis
        }
    });
}

/**
 * Upholstered Sofa (facingAxis: '+z' | '-z' | '+x' | '-x')
 */
export function addSofa(B, ux, y0, uz, facingAxis, col, len = 2.2, opts = {}) {
    const alongX = facingAxis === '+z' || facingAxis === '-z';
    const w = alongX ? len : 0.92;
    const d = alongX ? 0.92 : len;
    const baseCol = opts.color || col;
    const cushionCol = opts.cushionColor || baseCol;

    B.addBox(ux, y0, uz, w, 0.44, d, cushionCol, true);
    if (facingAxis === '+z') B.addBox(ux, y0 + 0.44, uz - 0.33, w, 0.46, 0.25, baseCol, false);
    else if (facingAxis === '-z') B.addBox(ux, y0 + 0.44, uz + 0.33, w, 0.46, 0.25, baseCol, false);
    else if (facingAxis === '+x') B.addBox(ux - 0.33, y0 + 0.44, uz, 0.25, 0.46, d, baseCol, false);
    else B.addBox(ux + 0.33, y0 + 0.44, uz, 0.25, 0.46, d, baseCol, false);

    if (alongX) {
        B.addBox(ux - w / 2 + 0.11, y0 + 0.44, uz, 0.22, 0.24, d, baseCol, false);
        B.addBox(ux + w / 2 - 0.11, y0 + 0.44, uz, 0.22, 0.24, d, baseCol, false);
    } else {
        B.addBox(ux, y0 + 0.44, uz - d / 2 + 0.11, w, 0.24, 0.22, baseCol, false);
        B.addBox(ux, y0 + 0.44, uz + d / 2 - 0.11, w, 0.24, 0.22, baseCol, false);
    }

    recordFurniture(B, 'sofa', ux, y0, uz, {
        facingAxis,
        len,
        color: baseCol,
        interact: {
            kind: 'sit',
            label: 'Sit on Sofa',
            seatY: y0 + 0.46,
            eyeOffsetY: 0.70,
            facingAxis
        }
    });
}

/**
 * Waiting / Hallway / Lobby Bench
 */
export function addBench(B, ux, y0, uz, len = 2.2, alongX = true, opts = {}) {
    const col = opts.color || '#64748b';
    B.addBox(ux, y0, uz, alongX ? len : 0.62, 0.46, alongX ? 0.62 : len, col, true);

    recordFurniture(B, 'bench', ux, y0, uz, {
        len,
        alongX,
        color: col,
        interact: {
            kind: 'sit',
            label: 'Sit on Bench',
            seatY: y0 + 0.46,
            eyeOffsetY: 0.72,
            facingAxis: alongX ? '+z' : '+x'
        }
    });
}