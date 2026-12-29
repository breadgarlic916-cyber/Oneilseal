/**
 * File: src/world/library/houseDesignGuideCanvas.js
 * High-Resolution Step-by-Step Architectural Blueprint & Section Diagram Renderer
 *
 * Shared by BOTH:
 *  - The 7 physical 3D Exhibition Drafting Boards inside Library Hall 1A (`THREE.CanvasTexture`)
 *  - The interactive full-screen Library Study Guide modal (`houseDesignGuideUI.js`)
 *
 * Visually demonstrates the SAME exemplar multi-floor residence evolving cleanly through
 * Steps 1 → 7 according to true architectural first principles!
 */

const BG_NAVY = '#0b1628';
const GRID_LINE = 'rgba(56, 189, 248, 0.11)';
const TEXT_MAIN = '#f1f5f9';
const TEXT_SUB = '#94a3b8';
const ACCENT_CYAN = '#38bdf8';
const ACCENT_AMBER = '#fbbf24';
const ACCENT_EMERALD = '#34d399';
const ACCENT_ROSE = '#fb7185';
const ACCENT_INDIGO = '#818cf8';

function drawBlueprintBackdrop(ctx, W, H, stepObj, compact) {
    ctx.fillStyle = BG_NAVY;
    ctx.fillRect(0, 0, W, H);

    // Subtle engineering drafting grid
    const gStep = compact ? 28 : 32;
    ctx.strokeStyle = GRID_LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < W; x += gStep) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += gStep) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // Crisp outer architectural title-block frame
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Top Header Banner
    const hdrH = compact ? 72 : 66;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(14, 14, W - 28, hdrH);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, 14 + hdrH);
    ctx.lineTo(W - 14, 14 + hdrH);
    ctx.stroke();

    // Principle Number Pill
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(28, 26, compact ? 98 : 90, 30);
    ctx.fillStyle = '#07111f';
    ctx.font = compact ? 'bold 15px monospace' : 'bold 13.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PART 0${stepObj.step}`, 28 + (compact ? 49 : 45), 41);

    // Title & Caption
    ctx.textAlign = 'left';
    ctx.fillStyle = TEXT_MAIN;
    ctx.font = compact ? 'bold 21px Inter, system-ui, sans-serif' : 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillText(stepObj.title.replace(/^(?:Step|Principle) \d+\s*[—-]\s*/, ''), compact ? 140 : 130, 36);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = compact ? '600 13.5px monospace' : '600 12px monospace';
    ctx.fillText(stepObj.diagramCaption, compact ? 140 : 130, 60);

    return { topY: 14 + hdrH + 14, botY: H - 26, leftX: 28, rightX: W - 28 };
}

function drawRoomRect(ctx, x, y, w, h, { fill, label, sub, openEdges = [], door = null, stroke = '#cbd5e1' }) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);

    const openSet = new Set(openEdges);
    const edges = [
        { s: 'top',    x1: x,     y1: y,     x2: x + w, y2: y },
        { s: 'bottom', x1: x,     y1: y + h, x2: x + w, y2: y + h },
        { s: 'left',   x1: x,     y1: y,     x2: x,     y2: y + h },
        { s: 'right',  x1: x + w, y1: y,     x2: x + w, y2: y + h }
    ];
    for (const e of edges) {
        if (openSet.has(e.s)) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 5]);
        } else {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 2.4;
            ctx.setLineDash([]);
        }
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.lineTo(e.x2, e.y2);
        ctx.stroke();
    }
    ctx.setLineDash([]);

    if (door) {
        const dx = door.x, dy = door.y, dw = door.w || 22;
        ctx.strokeStyle = BG_NAVY;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        if (door.horiz) { ctx.moveTo(dx - dw / 2, dy); ctx.lineTo(dx + dw / 2, dy); }
        else { ctx.moveTo(dx, dy - dw / 2); ctx.lineTo(dx, dy + dw / 2); }
        ctx.stroke();
        ctx.strokeStyle = ACCENT_AMBER;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dx, dy, dw * 0.45, 0, Math.PI * 1.5);
        ctx.stroke();
    }

    if (label) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = TEXT_MAIN;
        ctx.font = 'bold 13.5px Inter, system-ui, sans-serif';
        ctx.fillText(label, x + w * 0.5, y + h * 0.5 - (sub ? 8 : 0));
    }
    if (sub) {
        ctx.fillStyle = '#bae6fd';
        ctx.font = '600 11px monospace';
        ctx.fillText(sub, x + w * 0.5, y + h * 0.5 + 10);
    }
}

function drawStairBox(ctx, x, y, w, h, label, accentCol = ACCENT_AMBER, treads = 9) {
    ctx.fillStyle = 'rgba(51, 65, 85, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < treads; i++) {
        const ty = y + (h * i) / treads;
        ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke();
    }
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = accentCol;
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, y + h * 0.5);
}

/**
 * Render one exhibit panel (`1..7`) of the Hand-Crafted Blueprints vs. Procedural Design Guide onto `canvas`.
 */
export function renderHouseDesignStepDiagram(canvas, stepObj, { compact = false } = {}) {
    if (!canvas || !stepObj) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const box = drawBlueprintBackdrop(ctx, W, H, stepObj, compact);
    const aw = box.rightX - box.leftX;
    const ah = box.botY - box.topY;
    const step = stepObj.step;

    // ==================== STEP 1: SITE SETBACKS, ORIENTATION & 1.2 m STRUCTURAL GRID ====================
    if (step === 1) {
        const lotW = Math.min(aw * 0.58, 470);
        const lotH = ah - 36;
        const lx = box.leftX + 20;
        const ly = box.topY + 12;

        // Grass Parcel + Sidewalk + Street
        ctx.fillStyle = 'rgba(20, 83, 45, 0.35)';
        ctx.fillRect(lx, ly, lotW, lotH - 54);
        ctx.fillStyle = '#475569';
        ctx.fillRect(lx, ly + lotH - 68, lotW, 14);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx, ly + lotH - 54, lotW, 54);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.setLineDash([16, 12]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, ly + lotH - 27); ctx.lineTo(lx + lotW, ly + lotH - 27);
        ctx.stroke();
        ctx.setLineDash([]);

        // Neighboring House Setback Reference Line!
        const setbackY = ly + lotH - 160;
        ctx.strokeStyle = ACCENT_EMERALD;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(lx - 10, setbackY); ctx.lineTo(lx + lotW + 10, setbackY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ACCENT_EMERALD;
        ctx.font = 'bold 11.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('◄ MATCHED NEIGHBORHOOD FRONT SETBACK LINE ►', lx + 12, setbackY + 16);

        // Buildable House Footprint + 1.2 m Structural Framing Grid
        const hx = lx + 42, hy = ly + 36, hw = lotW - 178, hh = setbackY - hy;
        ctx.fillStyle = 'rgba(30, 58, 95, 0.55)';
        ctx.fillRect(hx, hy, hw, hh);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1;
        const cols = 8, rows = 10;
        for (let i = 1; i < cols; i++) {
            const gx = hx + (hw * i) / cols;
            ctx.beginPath(); ctx.moveTo(gx, hy); ctx.lineTo(gx, hy + hh); ctx.stroke();
        }
        for (let j = 1; j < rows; j++) {
            const gy = hy + (hh * j) / rows;
            ctx.beginPath(); ctx.moveTo(hx, gy); ctx.lineTo(hx + hw, gy); ctx.stroke();
        }
        ctx.strokeStyle = ACCENT_AMBER;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(hx, hy, hw, hh);

        // Attached Garage + Driveway crossing front setback
        const gx = hx + hw, gy = setbackY - 96, gw = 88, gh = 104;
        ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
        ctx.fillRect(gx + 6, setbackY + 8, gw - 12, (ly + lotH - 54) - (setbackY + 8));
        drawRoomRect(ctx, gx, gy, gw, gh, { fill: 'rgba(51, 65, 85, 0.72)', label: 'GARAGE', sub: '3.7×6.5m' });

        // Safe Yard Tree strictly outside house + porch!
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(lx + 72, setbackY + 56, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dcfce7';
        ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText('TREE', lx + 72, setbackY + 56);

        ctx.fillStyle = TEXT_MAIN;
        ctx.font = 'bold 15px Inter, sans-serif';
        ctx.fillText('1.2 m STRUCTURAL MODULE', hx + hw * 0.5, hy + hh * 0.5 - 10);
        ctx.fillStyle = '#fde68a';
        ctx.font = '600 12px monospace';
        ctx.fillText('ALIGNED ACROSS B1 • F1 • F2 • F3', hx + hw * 0.5, hy + hh * 0.5 + 12);

        // Side Annotation Panel
        drawLegendBox(ctx, lx + lotW + 24, ly + 16, box.rightX - (lx + lotW + 34), ah - 60, 'SITE RULES', [
            '• Front facade aligns to',
            '  block neighbors (zero',
            '  road hugging).',
            '',
            '• 1.2 m framing grid lets',
            '  bearing walls & joists',
            '  stack across 3 floors.',
            '',
            '• Trees & signs placed',
            '  STRICTLY outside the',
            '  solved house + porch',
            '  + garage footprint.'
        ]);
        return;
    }

    // ==================== STEP 2: PUBLIC MACRO-ZONING & OPEN-PLAN GREAT SPACE ====================
    if (step === 2) {
        const pw = Math.min(aw * 0.58, 470);
        const ph = ah - 40;
        const px = box.leftX + 20;
        const py = box.topY + 16;

        // Main House Shell
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.fillRect(px, py, pw, ph);

        const socialW = pw * 0.58;
        const hallW = pw * 0.16;
        const eastW = pw - socialW - hallW;

        // Open-Plan Kitchen (Rear-West) + Open Living Great Room (Front-West) — NO dividing wall or door!
        drawRoomRect(ctx, px, py, socialW, ph * 0.44, {
            fill: 'rgba(245, 158, 11, 0.22)',
            label: 'OPEN KITCHEN & DINING',
            sub: '4.8 × 5.4 m • NO DOOR',
            openEdges: ['bottom', 'right']
        });
        drawRoomRect(ctx, px, py + ph * 0.44, socialW, ph * 0.56, {
            fill: 'rgba(56, 189, 248, 0.22)',
            label: 'OPEN LIVING GREAT ROOM',
            sub: '4.8 × 6.8 m • FLOWS TO FOYER',
            openEdges: ['top', 'right']
        });
        // Open Entry Foyer + Gallery
        drawRoomRect(ctx, px + socialW, py, hallW, ph, {
            fill: 'rgba(226, 232, 240, 0.12)',
            label: 'FOYER',
            sub: 'OPEN',
            openEdges: ['left']
        });
        // East Private/Service Zone
        drawRoomRect(ctx, px + socialW + hallW, py, eastW, ph * 0.55, {
            fill: 'rgba(148, 163, 184, 0.16)',
            label: 'STAIR /',
            sub: 'SERVICE',
            stroke: '#94a3b8'
        });
        drawRoomRect(ctx, px + socialW + hallW, py + ph * 0.55, eastW, ph * 0.45, {
            fill: 'rgba(129, 140, 248, 0.16)',
            label: 'STUDY /',
            sub: 'POWDER',
            door: { x: px + socialW + hallW, y: py + ph * 0.76, horiz: false }
        });

        // Sightline / Flow Arrows showing open circulation!
        ctx.strokeStyle = ACCENT_EMERALD;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px + socialW + hallW * 0.5, py + ph + 14);
        ctx.lineTo(px + socialW + hallW * 0.5, py + ph * 0.72);
        ctx.lineTo(px + socialW * 0.55, py + ph * 0.72);
        ctx.lineTo(px + socialW * 0.55, py + ph * 0.28);
        ctx.stroke();
        ctx.fillStyle = ACCENT_EMERALD;
        ctx.font = 'bold 11.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('▲ FRONT ENTRY (OPEN SIGHTLINE)', px + socialW + hallW * 0.5, py + ph + 28);

        // Outer border
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3;
        ctx.strokeRect(px, py, pw, ph);

        drawLegendBox(ctx, px + pw + 24, py, box.rightX - (px + pw + 34), ph, 'OPEN-PLAN LAW', [
            '• Living Room & Kitchen',
            '  NEVER boxed behind',
            '  closed interior doors.',
            '',
            '• Foyer flows directly',
            '  into Living, which flows',
            '  straight into Kitchen.',
            '',
            '• 2 Living Rooms?',
            '  Split Front Great Room',
            '  + Rear Family Room',
            '  flanking the Kitchen!'
        ]);
        return;
    }

    // ==================== STEP 3: VERTICAL STAIRS & STACKED PLUMBING CORE FIRST ====================
    if (step === 3) {
        // Left: Plan View of Separated Upper & Basement Stairs + Stacked Wet Core
        // Right: Side Section showing FULL Basement Headroom vs 0.87 m Combined Body Span!
        const halfW = (aw - 24) * 0.48;
        const ph = ah - 32;
        const lx = box.leftX + 6, ly = box.topY + 12;
        const rx = lx + halfW + 24, ry = ly;

        // Left Plan View
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(lx, ly, halfW, ph);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.5;
        ctx.strokeRect(lx, ly, halfW, ph);

        const sw = halfW * 0.52, hw = halfW * 0.19, ew = halfW - sw - hw;
        drawRoomRect(ctx, lx, ly, sw, ph * 0.44, { fill: 'rgba(245,158,11,0.18)', label: 'KITCHEN', sub: 'WET WALL', openEdges: ['bottom', 'right'] });
        drawRoomRect(ctx, lx, ly + ph * 0.44, sw, ph * 0.56, { fill: 'rgba(56,189,248,0.18)', label: 'LIVING', sub: '2-STORY ATRIUM', openEdges: ['top', 'right'] });
        // Wet-wall vertical pipe highlight!
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(lx + 4, ly + 10, 8, ph * 0.36);

        // Dedicated Rear-East Basement Stair + Front-East Open Feature Upper Stair (ZERO OVERLAP!)
        drawStairBox(ctx, lx + sw + hw, ly + 42, ew - 4, ph * 0.36, 'BASE ▼', ACCENT_EMERALD, 8);
        // Single Basement Door
        ctx.strokeStyle = ACCENT_EMERALD; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lx + sw + hw, ly + 14); ctx.lineTo(lx + sw + hw, ly + 38); ctx.stroke();
        drawStairBox(ctx, lx + sw + hw, ly + ph * 0.50, ew - 4, ph * 0.38, 'UP ▲', ACCENT_AMBER, 9);

        ctx.fillStyle = ACCENT_EMERALD; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
        ctx.fillText('BASEMENT DOOR', lx + sw + hw * 0.5, ly + 26);

        // Right: Side Section Elevation Diagram proving 100% Basement Headroom!
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(rx, ry, halfW, ph);
        ctx.strokeStyle = ACCENT_CYAN; ctx.lineWidth = 1.8;
        ctx.strokeRect(rx, ry, halfW, ph);

        ctx.fillStyle = TEXT_MAIN; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
        ctx.fillText('SECTION CUTAWAY — REAL HEADROOM MATH', rx + halfW * 0.5, ry + 24);

        const yF2 = ry + ph * 0.28;
        const yF1 = ry + ph * 0.58;
        const yB1 = ry + ph * 0.88;
        // Slabs
        ctx.fillStyle = '#64748b';
        ctx.fillRect(rx + 18, yF2, halfW * 0.34, 12);
        ctx.fillRect(rx + 18, yF1, halfW * 0.24, 14);
        ctx.fillRect(rx + halfW * 0.72, yF1, halfW * 0.24, 14);
        ctx.fillRect(rx + 18, yB1, halfW - 36, 14);

        // Full Basement Stair descending inside FULL cutout (`0.24..0.72`)!
        ctx.strokeStyle = ACCENT_EMERALD; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(rx + halfW * 0.24 + 18, yF1);
        ctx.lineTo(rx + halfW * 0.68, yB1);
        ctx.stroke();

        // Player silhouette showing 0.42 m rear heel + 0.45 m front forehead clearance!
        const pxS = rx + halfW * 0.52, pyS = (yF1 + yB1) * 0.52;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(pxS - 18, pyS - 54, 36, 54);
        ctx.strokeStyle = ACCENT_CYAN; ctx.lineWidth = 2;
        ctx.strokeRect(pxS - 18, pyS - 54, 36, 54);

        ctx.fillStyle = ACCENT_EMERALD; ctx.font = 'bold 11.5px monospace';
        ctx.fillText('FULL OPEN CUTOUT (>= 2.25 m CLEAR!)', rx + halfW * 0.5, yF1 - 16);
        ctx.fillStyle = '#fde68a'; ctx.font = '600 11px monospace';
        ctx.fillText('0.42m heel lag + 0.45m head reach = 0.87m span', rx + halfW * 0.5, ry + ph - 14);
        return;
    }

    // ==================== STEP 4: PROPORTIONAL ROOM SIZING & ASPECT-RATIO ENVELOPES ====================
    if (step === 4) {
        // Left: Ideal Floor 2 with Aspect-Bounded Bedrooms + Atrium Overlook!
        // Right: Ratio Comparison (Good 1:1.15 Bedrooms vs Bad 1:3 Skinny Strip Anti-Pattern!)
        const pw = Math.min(aw * 0.54, 430);
        const ph = ah - 32;
        const px = box.leftX + 14, py = box.topY + 12;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(px, py, pw, ph);

        const westW = pw * 0.48;
        const hallW = pw * 0.16;
        const eastW = pw - westW - hallW;

        // Master Suite (Rear-West, 4.4 x 4.2 m -> 1.05:1!)
        drawRoomRect(ctx, px, py, westW, ph * 0.48, {
            fill: 'rgba(129, 140, 248, 0.26)',
            label: 'MASTER SUITE',
            sub: '4.4×4.2m (1.05:1)',
            door: { x: px + westW, y: py + ph * 0.28, horiz: false }
        });
        // Two-Story Atrium Overlook (Front-West, looking down onto Living Room!)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(px, py + ph * 0.48, westW, ph * 0.52);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.setLineDash([7, 5]); ctx.lineWidth = 1.6;
        ctx.strokeRect(px + 6, py + ph * 0.48 + 6, westW - 12, ph * 0.52 - 12);
        ctx.beginPath();
        ctx.moveTo(px + 6, py + ph * 0.48 + 6); ctx.lineTo(px + westW - 6, py + ph - 6);
        ctx.moveTo(px + westW - 6, py + ph * 0.48 + 6); ctx.lineTo(px + 6, py + ph - 6);
        ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
        ctx.fillText('2-STORY ATRIUM', px + westW * 0.5, py + ph * 0.72);
        ctx.fillText('(OPEN TO LIVING)', px + westW * 0.5, py + ph * 0.78);

        // Compact Upper Gallery
        drawRoomRect(ctx, px + westW, py + ph * 0.16, hallW, ph * 0.74, {
            fill: 'rgba(226, 232, 240, 0.12)',
            label: 'HALL',
            openEdges: ['top', 'bottom']
        });

        // Full Bath (Rear-East, compact 2.8 x 2.6 m -> 1.08:1!)
        drawRoomRect(ctx, px + westW + hallW, py, eastW, ph * 0.30, {
            fill: 'rgba(45, 212, 191, 0.24)',
            label: 'FULL BATH',
            sub: '2.8×2.6m (1.08:1)',
            door: { x: px + westW + hallW, y: py + ph * 0.19, horiz: false }
        });
        // Guest Bedroom (Mid-East, 3.6 x 3.6 m -> 1.00:1!)
        drawRoomRect(ctx, px + westW + hallW, py + ph * 0.30, eastW, ph * 0.36, {
            fill: 'rgba(129, 140, 248, 0.24)',
            label: 'BEDROOM 2',
            sub: '3.6×3.6m (1.00:1)',
            door: { x: px + westW + hallW, y: py + ph * 0.48, horiz: false }
        });
        // Open Stair Landing
        drawStairBox(ctx, px + westW + hallW, py + ph * 0.66, eastW, ph * 0.34, 'STAIR ▼', ACCENT_AMBER, 8);

        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.8;
        ctx.strokeRect(px, py, pw, ph);

        // Right Comparison Panel: Aspect Ratio Law!
        const rx = px + pw + 22, rw = box.rightX - rx;
        drawLegendBox(ctx, rx, py, rw, ph * 0.50, '✓ PROPORTIONAL (<= 1.45:1)', [
            '• Master: 4.4 × 4.2 m',
            '• Bedroom: 3.6 × 3.5 m',
            '• Bath: 2.8 × 2.6 m',
            '• Every bedroom touches',
            '  an exterior window wall.'
        ], ACCENT_EMERALD);

        drawLegendBox(ctx, rx, py + ph * 0.54, rw, ph * 0.46, '✕ AVOID SKINNY STRIPS', [
            '• Never stretch leftover',
            '  wings into 2.2 × 7.5 m',
            '  bowling-alley rooms.',
            '• Expand footprint OR',
            '  cap program honestly.'
        ], ACCENT_ROSE);
        return;
    }

    // ==================== STEP 5: MULTI-FLOOR STACKING (B1 -> F1 -> F2) ====================
    if (step === 5) {
        const gap = 16;
        const cardW = (aw - gap * 2) / 3;
        const cardH = ah - 24;
        const titles = [
            { tag: 'B1 • BASEMENT', col: ACCENT_EMERALD, rooms: [['REC ROOM', 0, 0, 0.48, 0.55], ['GYM', 0, 0.55, 0.48, 0.45], ['UTILITY', 0.66, 0, 0.34, 0.34], ['STORAGE', 0.66, 0.68, 0.34, 0.32]] },
            { tag: 'F1 • OPEN SOCIAL', col: ACCENT_CYAN, rooms: [['KITCHEN (OPEN)', 0, 0, 0.54, 0.44, true], ['LIVING GREAT RM', 0, 0.44, 0.54, 0.56, true]] },
            { tag: 'F2 • PRIVATE SUITES', col: ACCENT_INDIGO, rooms: [['MASTER SUITE', 0, 0, 0.50, 0.48], ['OPEN ATRIUM', 0, 0.48, 0.50, 0.52, false, true], ['BATH', 0.66, 0, 0.34, 0.30], ['BEDROOM 2', 0.66, 0.30, 0.34, 0.36]] }
        ];
        for (let i = 0; i < 3; i++) {
            const cx = box.leftX + i * (cardW + gap);
            const cy = box.topY + 12;
            const t = titles[i];
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.fillRect(cx, cy, cardW, cardH);
            ctx.fillStyle = t.col;
            ctx.font = 'bold 12.5px monospace'; ctx.textAlign = 'center';
            ctx.fillText(t.tag, cx + cardW * 0.5, cy + 20);

            const ix = cx + 14, iy = cy + 38, iw = cardW - 28, ih = cardH - 56;
            ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
            ctx.fillRect(ix, iy, iw, ih);
            for (const rm of t.rooms) {
                const [lbl, rx0, ry0, rw0, rh0, isOpen, isVoid] = rm;
                if (isVoid) {
                    ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.setLineDash([5, 4]);
                    ctx.strokeRect(ix + rx0 * iw + 4, iy + ry0 * ih + 4, rw0 * iw - 8, rh0 * ih - 8);
                    ctx.setLineDash([]);
                    ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 10.5px monospace';
                    ctx.fillText(lbl, ix + (rx0 + rw0 * 0.5) * iw, iy + (ry0 + rh0 * 0.5) * ih);
                } else {
                    drawRoomRect(ctx, ix + rx0 * iw, iy + ry0 * ih, rw0 * iw, rh0 * ih, {
                        fill: isOpen ? 'rgba(56,189,248,0.20)' : 'rgba(129,140,248,0.22)',
                        label: lbl,
                        openEdges: isOpen ? ['right', 'top', 'bottom'] : []
                    });
                }
            }
            // Aligned stair shaft across all 3 levels!
            drawStairBox(ctx, ix + iw * 0.70, iy + ih * (i === 0 ? 0.36 : 0.68), iw * 0.28, ih * 0.28, i === 0 ? 'UP ▲' : 'STAIR', i === 0 ? ACCENT_EMERALD : ACCENT_AMBER, 6);
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
            ctx.strokeRect(ix, iy, iw, ih);
        }
        return;
    }

    // ==================== STEP 6: INCREMENTAL PLACE -> ROUTE -> 3D PHYSICS LOOP ====================
    if (step === 6) {
        // Left: Walkable BFS & 3D Player Path Trace (0.45 m radius emerald spline through every room!)
        // Right: Recursive Feedback Flowchart
        const pw = Math.min(aw * 0.54, 440);
        const ph = ah - 32;
        const px = box.leftX + 14, py = box.topY + 12;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(px, py, pw, ph);
        const sw = pw * 0.52, hw = pw * 0.18, ew = pw - sw - hw;
        drawRoomRect(ctx, px, py, sw, ph * 0.45, { fill: 'rgba(245,158,11,0.16)', label: 'KITCHEN', openEdges: ['bottom', 'right'] });
        drawRoomRect(ctx, px, py + ph * 0.45, sw, ph * 0.55, { fill: 'rgba(56,189,248,0.16)', label: 'LIVING', openEdges: ['top', 'right'] });
        drawRoomRect(ctx, px + sw + hw, py, ew, ph * 0.42, { fill: 'rgba(45,212,191,0.16)', label: 'BATH', door: { x: px + sw + hw, y: py + ph * 0.24, horiz: false } });
        drawStairBox(ctx, px + sw + hw, py + ph * 0.46, ew, ph * 0.44, 'STAIR ▲▼', ACCENT_AMBER, 8);
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.4; ctx.strokeRect(px, py, pw, ph);

        // Verified 0.45 m Player Path Branches!
        const hx = px + sw + hw * 0.5;
        ctx.strokeStyle = ACCENT_EMERALD; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(hx, py + ph + 8);
        ctx.lineTo(hx, py + ph * 0.24);
        ctx.lineTo(px + sw + hw + ew * 0.48, py + ph * 0.24); // Into Bath
        ctx.moveTo(hx, py + ph * 0.72);
        ctx.lineTo(px + sw * 0.48, py + ph * 0.72); // Into Living
        ctx.lineTo(px + sw * 0.48, py + ph * 0.24); // Into Kitchen
        ctx.moveTo(hx, py + ph * 0.86);
        ctx.lineTo(px + sw + hw + ew * 0.45, py + ph * 0.86); // Onto Stairs
        ctx.lineTo(px + sw + hw + ew * 0.45, py + ph * 0.52);
        ctx.stroke();

        // Player radius disc samples
        for (const [cx, cy] of [[hx, py + ph * 0.72], [px + sw * 0.48, py + ph * 0.72], [px + sw * 0.48, py + ph * 0.24], [px + sw + hw + ew * 0.48, py + ph * 0.24]]) {
            ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
            ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ACCENT_EMERALD; ctx.lineWidth = 2; ctx.stroke();
        }

        // Right: Recursive Step-by-Step Verification Loop
        const rx = px + pw + 24, rw = box.rightX - rx;
        const nodes = [
            { y: py + 12,  c: ACCENT_CYAN,    t: '1. PLACE NEXT ROOM',        s: 'Honest target proportions' },
            { y: py + 94,  c: ACCENT_AMBER,   t: '2. ROUTE ACCESS',           s: 'Open passage or 1.16m door' },
            { y: py + 176, c: ACCENT_EMERALD, t: '3. SIMULATE 0.45m PLAYER',  s: 'Walk ALL rooms + ALL stairs' },
            { y: py + 258, c: ACCENT_ROSE,    t: 'BLOCKED? RECONFIGURE!',     s: 'Adapt corridor/stair & re-test' }
        ];
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.fillRect(rx, n.y, rw, 64);
            ctx.strokeStyle = n.c; ctx.lineWidth = 2;
            ctx.strokeRect(rx, n.y, rw, 64);
            ctx.fillStyle = n.c; ctx.font = 'bold 12.5px monospace'; ctx.textAlign = 'center';
            ctx.fillText(n.t, rx + rw * 0.5, n.y + 24);
            ctx.fillStyle = TEXT_SUB; ctx.font = '600 11px Inter, sans-serif';
            ctx.fillText(n.s, rx + rw * 0.5, n.y + 45);
            if (i < nodes.length - 1) {
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(rx + rw * 0.5, n.y + 64); ctx.lineTo(rx + rw * 0.5, nodes[i + 1].y); ctx.stroke();
            }
        }
        return;
    }

    // ==================== STEP 7: MINDFUL FURNISHING & FINAL-PASS WALL FIXTURES ====================
    const halfW = (aw - 24) * 0.5;
    const ph = ah - 32;
    const lx = box.leftX + 6, ly = box.topY + 12;
    const rx = lx + halfW + 24;

    // Left: Mindful Bathroom Spatial Map (Door Keep-Out Cone + Recessed Toilet!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fillRect(lx, ly, halfW, ph);
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.6;
    ctx.strokeRect(lx + 24, ly + 40, halfW - 48, ph - 68);
    ctx.fillStyle = TEXT_MAIN; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
    ctx.fillText('MINDFUL BATHROOM ETIQUETTE', lx + halfW * 0.5, ly + 22);

    const bx = lx + 24, by = ly + 40, bw = halfW - 48, bh = ph - 68;
    // Entry Keep-Out Zone (Amber hatched clear space inside doorway!)
    ctx.fillStyle = 'rgba(251, 191, 36, 0.20)';
    ctx.fillRect(bx + bw - 95, by + bh * 0.34, 95, bh * 0.42);
    ctx.strokeStyle = ACCENT_AMBER; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
    ctx.strokeRect(bx + bw - 95, by + bh * 0.34, 95, bh * 0.42);
    ctx.setLineDash([]);
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 10.5px monospace';
    ctx.fillText('1.35m DOOR', bx + bw - 48, by + bh * 0.52);
    ctx.fillText('KEEP-OUT', bx + bw - 48, by + bh * 0.60);

    // Tub along Far Wall
    drawRoomRect(ctx, bx + 8, by + bh * 0.42, 64, bh * 0.52, { fill: 'rgba(186, 230, 253, 0.28)', label: 'TUB' });
    // Toilet tucked in FAR RECESSED CORNER strictly away from door!
    drawRoomRect(ctx, bx + 12, by + 12, 54, 48, { fill: 'rgba(52, 211, 153, 0.28)', label: 'WC', stroke: ACCENT_EMERALD });
    // Vanity along clear bottom wall
    drawRoomRect(ctx, bx + 92, by + bh - 56, 94, 46, { fill: 'rgba(226, 232, 240, 0.24)', label: 'VANITY' });

    // Right: Final-Pass Smart LumaStat Placement Rules
    drawLegendBox(ctx, rx, ly, halfW, ph, 'FINAL PASS: WALL FIXTURES', [
        'Placed STRICTLY LAST after:',
        '  1. All walls & openings',
        '  2. All stairs & railings',
        '  3. All room furniture',
        '',
        '• Scans real solid wall',
        '  segments on every floor.',
        '',
        '• Subtracts ±0.70 m around',
        '  every door, archway,',
        '  window & corner.',
        '',
        '• Verifies clear standing',
        '  spot directly in front!'
    ], ACCENT_CYAN);
}

function drawLegendBox(ctx, x, y, w, h, heading, lines, borderCol = ACCENT_CYAN) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = borderCol;
    ctx.font = 'bold 13.5px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(heading, x + 16, y + 16);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 13px Inter, system-ui, sans-serif';
    let cy = y + 46;
    for (const line of lines) {
        ctx.fillText(line, x + 16, cy);
        cy += line === '' ? 10 : 21;
    }
}
