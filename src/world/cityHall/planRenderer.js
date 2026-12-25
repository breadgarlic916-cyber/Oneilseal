/**
 * File: src/world/cityHall/planRenderer.js
 * Interactive 2D CAD Architectural Blueprint & Site Plan Canvas Controller
 *
 * Manages pan/zoom transforms, pointer/wheel interaction, hitbox clearance queries, and
 * sheet switching while delegating drawing to `./planDraw.js` and HUD chrome to `./planOverlays.js`.
 */

import {
    extractBuildingBlueprint,
    sliceBuildingFloor,
    testHitboxClearance
} from './blueprintExtractor.js';
import {
    drawCadGrid,
    drawBuildingBlueprint,
    drawParkSitePlan,
    drawLotSurvey
} from './planDraw.js';
import {
    PLAYER_HITBOX_R,
    BIKE_HITBOX_R,
    drawPlanOverlays
} from './planOverlays.js';

/**
 * Return ordered sheet/floor labels for any city entity (building, park, or planned empty lot).
 */
export function getEntityFloorLabels(entity) {
    if (!entity) return ['Main Level'];
    if (entity.kind === 'park') return ['Site Plan • Urban Park'];
    if (entity.kind === 'plot') return ['Survey Plan • Reserved Lot'];
    if (entity.kind === 'building' && entity.bldg) {
        const bp = extractBuildingBlueprint(entity.bldg);
        if (bp && bp.floorDefs && bp.floorDefs.length) {
            return bp.floorDefs.map(f => f.label);
        }
    }
    return ['Floor 1 • Main Level'];
}

/**
 * Create an interactive 2D CAD Blueprint & Site Plan controller bound to `canvas`.
 */
export function createPlanCanvasController(canvas, { onTelemetry } = {}) {
    const ctx = canvas.getContext('2d');

    const state = {
        entity: null,
        bpData: null,
        slice: null,
        floorIdx: 0,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        options: {
            fixtures: true,
            labels: true,
            grid: true,
            hitboxMode: 'player', // 'player' | 'bike' | 'off'
            measureMode: false
        },
        hoverPt: null,
        clearance: null,
        measureA: null,
        measureB: null,
        draggingPan: false,
        draggingMeasure: false,
        lastClientX: 0,
        lastClientY: 0,
        destroyed: false
    };

    function getActiveBounds() {
        if (state.slice && state.slice.bounds) return state.slice.bounds;
        if (state.entity) {
            const w = state.entity.w || 80;
            const d = state.entity.d || 100;
            return { minX: -w * 0.5, maxX: w * 0.5, minY: -d * 0.5, maxY: d * 0.5, w, d };
        }
        return { minX: -20, maxX: 20, minY: -20, maxY: 20, w: 40, d: 40 };
    }

    function getTransform() {
        const cw = canvas.width;
        const ch = canvas.height;
        const b = getActiveBounds();
        const padX = 56;
        const padTop = 44;
        const padBot = 50;
        const availW = Math.max(120, cw - padX * 2);
        const availH = Math.max(120, ch - padTop - padBot);
        const baseScale = Math.min(availW / Math.max(4, b.w), availH / Math.max(4, b.d));
        const scale = baseScale * state.zoom;
        const midX = (b.minX + b.maxX) * 0.5;
        const midY = (b.minY + b.maxY) * 0.5;
        const ox = cw * 0.5 - (midX + state.panX) * scale;
        const oy = padTop + availH * 0.5 - (midY + state.panY) * scale;
        return { scale, ox, oy, b };
    }

    function screenToPlan(sx, sy) {
        const { scale, ox, oy } = getTransform();
        return { x: (sx - ox) / scale, y: (sy - oy) / scale };
    }

    function computeProbeClearance() {
        if (!state.slice || !state.hoverPt || state.options.hitboxMode === 'off') return null;
        const r = state.options.hitboxMode === 'bike' ? BIKE_HITBOX_R : PLAYER_HITBOX_R;
        return testHitboxClearance(state.slice, state.hoverPt.x, state.hoverPt.y, r);
    }

    function emitTelemetry() {
        if (!onTelemetry) return;
        let measureDist = null;
        if (state.measureA && state.measureB) {
            measureDist = Math.hypot(state.measureB.x - state.measureA.x, state.measureB.y - state.measureA.y);
        }
        onTelemetry({
            floorDef: state.slice ? state.slice.floorDef : null,
            zoom: state.zoom,
            hoverPt: state.hoverPt,
            clearance: state.clearance,
            hitboxMode: state.options.hitboxMode,
            measureDist
        });
    }

    function render() {
        if (state.destroyed) return;
        const tf = getTransform();
        drawCadGrid(ctx, canvas.width, canvas.height, tf, state.options);

        if (state.entity) {
            if (state.entity.kind === 'building' && state.slice) {
                drawBuildingBlueprint(ctx, state.slice, tf, state.options);
            } else if (state.entity.kind === 'park') {
                drawParkSitePlan(ctx, state.entity, tf, state.options);
            } else if (state.entity.kind === 'plot') {
                drawLotSurvey(ctx, state.entity, tf);
            }
        }

        drawPlanOverlays(ctx, canvas.width, canvas.height, state, tf);
    }

    /* ========================================================================
     * POINTER & WHEEL INTERACTION (ZOOM-TO-CURSOR, PAN, HITBOX PROBE & RULER)
     * ======================================================================== */
    const getCanvasXY = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
            sx: (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
            sy: (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
        };
    };

    const onMouseDown = (e) => {
        if (e.button !== 0) return;
        const { sx, sy } = getCanvasXY(e);
        const pt = screenToPlan(sx, sy);
        if (state.options.measureMode || e.shiftKey) {
            state.draggingMeasure = true;
            state.measureA = pt;
            state.measureB = pt;
            render();
            emitTelemetry();
            return;
        }
        state.draggingPan = true;
        state.lastClientX = e.clientX;
        state.lastClientY = e.clientY;
        canvas.style.cursor = 'grabbing';
    };

    const onMouseMove = (e) => {
        const { sx, sy } = getCanvasXY(e);
        if (state.draggingPan) {
            const dx = e.clientX - state.lastClientX;
            const dy = e.clientY - state.lastClientY;
            state.lastClientX = e.clientX;
            state.lastClientY = e.clientY;
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / Math.max(1, rect.width);
            const { scale } = getTransform();
            state.panX -= (dx * scaleX) / scale;
            state.panY -= (dy * scaleX) / scale;
            render();
            emitTelemetry();
            return;
        }

        const pt = screenToPlan(sx, sy);
        if (state.draggingMeasure) {
            state.measureB = pt;
            state.hoverPt = pt;
            render();
            emitTelemetry();
            return;
        }

        state.hoverPt = pt;
        state.clearance = computeProbeClearance();
        canvas.style.cursor = state.options.measureMode ? 'crosshair' : 'grab';
        render();
        emitTelemetry();
    };

    const onMouseUp = () => {
        state.draggingPan = false;
        state.draggingMeasure = false;
        canvas.style.cursor = state.options.measureMode ? 'crosshair' : 'grab';
    };

    const onMouseLeave = () => {
        if (!state.draggingPan && !state.draggingMeasure) {
            state.hoverPt = null;
            state.clearance = null;
            render();
            emitTelemetry();
        }
    };

    const onWheel = (e) => {
        e.preventDefault();
        const { sx, sy } = getCanvasXY(e);
        const before = screenToPlan(sx, sy);
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        state.zoom = Math.max(0.65, Math.min(12.0, state.zoom * factor));
        const after = screenToPlan(sx, sy);
        state.panX += before.x - after.x;
        state.panY += before.y - after.y;
        render();
        emitTelemetry();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return {
        setEntity(entity, floorIdx = 0, resetViewFlag = true) {
            state.entity = entity;
            state.floorIdx = floorIdx;
            state.bpData = entity && entity.kind === 'building' && entity.bldg
                ? extractBuildingBlueprint(entity.bldg)
                : null;
            state.slice = state.bpData ? sliceBuildingFloor(state.bpData, floorIdx) : null;
            state.measureA = null;
            state.measureB = null;
            if (resetViewFlag) {
                state.zoom = 1.0;
                state.panX = 0;
                state.panY = 0;
            }
            render();
            emitTelemetry();
        },
        setFloor(floorIdx) {
            state.floorIdx = floorIdx;
            state.slice = state.bpData ? sliceBuildingFloor(state.bpData, floorIdx) : null;
            state.clearance = computeProbeClearance();
            render();
            emitTelemetry();
        },
        setOption(key, val) {
            state.options[key] = val;
            if (key === 'measureMode' && !val) {
                state.measureA = null;
                state.measureB = null;
            }
            state.clearance = computeProbeClearance();
            render();
            emitTelemetry();
        },
        zoomBy(factor) {
            state.zoom = Math.max(0.65, Math.min(12.0, state.zoom * factor));
            render();
            emitTelemetry();
        },
        resetView() {
            state.zoom = 1.0;
            state.panX = 0;
            state.panY = 0;
            state.measureA = null;
            state.measureB = null;
            render();
            emitTelemetry();
        },
        destroy() {
            state.destroyed = true;
            canvas.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            canvas.removeEventListener('mouseleave', onMouseLeave);
            canvas.removeEventListener('wheel', onWheel);
        }
    };
}