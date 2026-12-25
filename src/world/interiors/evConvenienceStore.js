/**
 * Highway EV Rest Area — Walk-In Travel Center & Convenience Store Interior (Aesthetic)
 *
 * Matches the resized `34 m x 14 m x 5.4 m` Travel Center shell in `src/world/facilities/evStop.js`:
 *  - Panoramic front storefront glass overlooking the 3 Semi EV charging stalls & highway
 *  - East viewing window looking straight out onto the outdoor Hoverbike Inductive Recharge Pad
 *  - Checkout Counter with animated Clerk NPC, POS registers & impulse rack (purely aesthetic)
 *  - Hot Coffee, Roller-Grill & Slushie Fountain Bar + window-side trucker café tables
 *  - 3 Stocked Double-Sided Convenience Gondola Aisles
 *  - True Walk-In Glass-Door Beverage Fridge / Cold Vault:
 *      * 6 transparent glass reach-in cooler doors with stainless handles facing the store
 *      * Walk-In Cooler sliding glass door opening into the refrigerated back-stock room
 *      * Open wire racks stocked directly behind the glass windows (visible & reachable inside)
 *      * Stacked cold-case dunnage racks & overhead stainless evaporator chiller blowers
 *  - Walkable Public Restroom, Staff Supply Closet & Rear Fire Exit
 */

import { mulberry } from '../../math.js';
import { createInteriorBuilder, PRODUCT_COLORS } from './builder.js';
import { createShopClerkNPC } from './mallShops/registry.js';

export function buildEVConvenienceStoreInterior(target) {
    const rnd = mulberry((target.seed || 73) * 41 + 19);
    const B = createInteriorBuilder(target, 1);

    const hw = target.w / 2; // 17 m (34 m wide)
    const hd = target.d / 2; // 7 m  (14 m deep)
    const h = target.h;      // 5.4 m tall
    const y0 = 0.20;
    const extT = 0.28;
    const ceilT = 0.26;
    const wallH = h - ceilT; // 5.14 m
    const inX0 = -hw + extT;
    const inX1 = hw - extT;
    const inZ0 = -hd + extT;
    const inZ1 = hd - extT;

    // 1. Bright Tiled Convenience Store Floor & Insulated Roof Deck
    B.addFloorSlab(0, y0, 0, target.w, target.d, 'tile', 0.26, true);
    B.addFloorSlab(0, y0 + h, 0, target.w, target.d, '#cbd5e1', ceilT, true);

    // Preserve Exterior Storefront Overhang Canopy & Glowing Cyan Fascia Strip while inside
    B.addBox(0, 3.65, hd + 1.0, target.w + 0.4, 0.30, 2.2, '#1e293b', false, true);
    B.addBox(0, 4.72, hd + 0.15, target.w + 0.4, 0.52, 0.35, '#38bdf8', false);

    // 2. Perimeter Walls: Panoramic Front Glass, East Hoverbike-Bay Viewing Window & Rear Fire Exit
    B.addWallX(-hw, hw, hd - 0.14, y0, wallH, extT, '#e2e8f0', [
        { uCenter: 0, width: 3.4, yBottom: 0, yTop: 2.85, glass: false },
        { uCenter: -9.4, width: 11.4, yBottom: 0.72, yTop: 3.15, glass: true },
        { uCenter: 9.4, width: 11.4, yBottom: 0.72, yTop: 3.15, glass: true }
    ]);
    B.addWallX(-hw, hw, -hd + 0.14, y0, wallH, extT, '#e2e8f0', [
        { uCenter: 14.5, width: 1.8, yBottom: 0, yTop: 2.45, glass: false }
    ]);
    B.addWallZ(inZ0, inZ1, -hw + 0.14, y0, wallH, extT, '#e2e8f0', []);
    // East wall window overlooks the outdoor Hoverbike Inductive Recharge Pad!
    B.addWallZ(inZ0, inZ1, hw - 0.14, y0, wallH, extT, '#e2e8f0', [
        { uCenter: 1.8, width: 6.4, yBottom: 0.85, yTop: 3.05, glass: true }
    ]);

    // Automatic Sliding Glass Front Entrance & Rear Service Fire Exit
    B.addDoor({
        ux: 0, y0, uz: hd - 0.14, width: 3.4, height: 2.85, wallThick: extT, alongX: true,
        label: 'Convenience Store Entrance', isSliding: true, isExterior: true
    });
    B.addDoor({
        ux: 14.5, y0, uz: -hd + 0.14, width: 1.8, height: 2.45, wallThick: extT, alongX: true,
        label: 'Service Fire Exit (Rear)', isFireExit: true, isExterior: true
    });

    // Subtle Cyan & Slate Architectural Interior Wall Trim Band
    B.addBox(0, y0 + 3.45, -hd + 0.30, target.w - 0.8, 0.18, 0.06, '#0284c7', false);
    B.addBox(-hw + 0.30, y0 + 3.45, 0, 0.06, 0.18, target.d - 0.8, '#0284c7', false);

    // 3. Rear-Left Public Restroom & Staff Supply Closet (`uz = -6.72 .. -2.6`)
    const backRoomZ = -2.6;
    B.addWallX(inX0, -6.2, backRoomZ, y0, wallH, 0.18, '#cbd5e1', [
        { uCenter: -14.0, width: 1.15, yBottom: 0, yTop: 2.35, glass: false },
        { uCenter: -8.8, width: 1.25, yBottom: 0, yTop: 2.35, glass: false }
    ]);
    B.addWallZ(inZ0, backRoomZ - 0.09, -11.4, y0, wallH, 0.18, '#cbd5e1', []);
    B.addWallZ(inZ0, backRoomZ - 0.09, -6.2, y0, wallH, 0.18, '#cbd5e1', []);

    B.addDoor({
        ux: -14.0, y0, uz: backRoomZ, width: 1.15, height: 2.35, wallThick: 0.18, alongX: true,
        label: 'Public Restroom', color: '#475569'
    });
    B.addDoor({
        ux: -8.8, y0, uz: backRoomZ, width: 1.25, height: 2.35, wallThick: 0.18, alongX: true,
        label: 'Staff Supply Closet', color: '#64748b'
    });

    // Walkable Restroom Fixtures
    B.addBathroomRoom({
        x0: inX0 + 0.08,
        x1: -11.52,
        z0: inZ0 + 0.08,
        z1: backRoomZ - 0.12,
        y0,
        doorWall: 'z1'
    });
    B.addLightPanel(-14.0, y0 + wallH - 0.06, -4.6, 1.2, 1.2);

    // Staff Supply Closet Racks & Cardboard Case Stacks
    B.addBox(-8.8, y0, inZ0 + 0.55, 4.4, 2.3, 0.80, '#475569', true, true);
    B.addBox(-10.0, y0 + 0.42, inZ0 + 0.55, 0.95, 0.65, 0.65, '#c49a6c', false);
    B.addBox(-8.4, y0 + 0.42, inZ0 + 0.55, 0.95, 0.65, 0.65, '#b5895a', false);
    B.addBox(-7.1, y0 + 1.45, inZ0 + 0.55, 0.90, 0.60, 0.60, '#d4aa7d', false);
    B.addLightPanel(-8.8, y0 + wallH - 0.06, -4.6, 1.2, 1.2);

    // 4. Checkout Counter, POS Registers & Impulse Display (Left-Center, Purely Aesthetic)
    const counterUX = -10.6;
    const counterUZ = 1.6;
    B.addCounter(counterUX, y0, counterUZ, 5.2, true, { baseColor: '#1e293b', topColor: '#e2e8f0' });
    B.addBox(counterUX, y0 + 0.88, counterUZ + 0.49, 5.1, 0.10, 0.04, '#0ea5e9', false);
    for (const rxOff of [-1.25, 1.05]) {
        B.addBox(counterUX + rxOff, y0 + 1.15, counterUZ, 0.56, 0.42, 0.08, '#0f172a', false);
        B.addBox(counterUX + rxOff, y0 + 1.17, counterUZ - 0.04, 0.48, 0.34, 0.04, '#38bdf8', false);
        B.addBox(counterUX + rxOff + 0.48, y0 + 1.14, counterUZ + 0.18, 0.24, 0.12, 0.28, '#334155', false);
    }
    B.addBox(counterUX, y0, counterUZ + 0.62, 4.2, 0.72, 0.32, '#334155', true);
    for (let sx = -1.6; sx <= 1.61; sx += 0.8) {
        const cCol = PRODUCT_COLORS[Math.floor(rnd() * PRODUCT_COLORS.length)];
        B.addBox(counterUX + sx, y0 + 0.50, counterUZ + 0.66, 0.62, 0.24, 0.24, cCol, false);
    }
    B.addBox(counterUX, y0, backRoomZ + 0.42, 4.6, 2.35, 0.52, '#334155', true);
    B.addBox(counterUX, y0 + 1.65, backRoomZ + 0.69, 4.2, 0.45, 0.04, '#f8fafc', false);

    // 5. Hot Coffee, Roller Grill & Slushie Fountain Bar (Along West Wall `ux = -16.05`)
    const barUX = -16.05;
    B.addCounter(barUX, y0, 2.0, 5.8, false, { baseColor: '#3f3f46', topColor: '#cbd5e1' });
    for (const bz of [-0.15, 0.75]) {
        B.addBox(barUX - 0.12, y0 + 1.14, bz, 0.48, 0.72, 0.56, '#1e293b', false, true);
        B.addBox(barUX + 0.14, y0 + 1.34, bz, 0.06, 0.22, 0.34, '#f59e0b', false);
    }
    B.addBox(barUX - 0.10, y0 + 1.14, 2.35, 0.52, 0.44, 1.18, '#e2e8f0', false, true);
    B.addBox(barUX - 0.06, y0 + 1.58, 1.98, 0.40, 0.42, 0.28, '#ef4444', false);
    B.addBox(barUX - 0.06, y0 + 1.58, 2.35, 0.40, 0.42, 0.28, '#38bdf8', false);
    B.addBox(barUX - 0.06, y0 + 1.58, 2.72, 0.40, 0.42, 0.28, '#84cc16', false);
    B.addBox(barUX - 0.08, y0 + 1.14, 3.95, 0.52, 0.28, 1.10, '#94a3b8', false, true);
    B.addGlass(barUX + 0.04, y0 + 1.42, 3.95, 0.46, 0.28, 1.06, false);
    B.addBox(inX0 + 0.08, y0 + 2.55, 2.0, 0.10, 0.85, 4.8, '#0f172a', false);
    B.addBox(inX0 + 0.14, y0 + 2.60, 2.0, 0.04, 0.55, 4.3, '#f59e0b', false);

    // 6. Front Window Trucker Café Seating (`uz = +5.15`)
    B.addTableAndChairs(-12.6, y0, 5.15, 1.35, 0.90, 2);
    B.addTableAndChairs(-8.6, y0, 5.15, 1.35, 0.90, 2);
    B.addPlant(-3.8, y0, 5.95);
    B.addPlant(3.8, y0, 5.95);

    // 7. Three Double-Sided Convenience Gondola Aisles (leaves generous 2.6 m rear aisle in front of fridge!)
    const gondolaXs = [-2.6, 2.4, 7.4];
    for (let gIdx = 0; gIdx < gondolaXs.length; gIdx++) {
        const gx = gondolaXs[gIdx];
        B.addBox(gx, y0, 1.65, 1.12, 1.72, 4.5, '#e2e8f0', true);
        B.addBox(gx, y0 + 1.72, 1.65, 1.18, 0.08, 4.56, '#334155', false);
        for (let seg = -1.6; seg <= 1.61; seg += 0.95) {
            for (let tier = 0; tier < 3; tier++) {
                const pCol = PRODUCT_COLORS[Math.floor(rnd() * PRODUCT_COLORS.length)];
                B.addBox(gx, y0 + 0.28 + tier * 0.48, 1.65 + seg, 1.22, 0.28, 0.78, pCol, false);
            }
        }
        B.addBox(gx, y0, 4.18, 1.08, 1.45, 0.52, '#475569', true);
        B.addBox(gx, y0 + 0.42, 4.24, 0.92, 0.28, 0.44, PRODUCT_COLORS[(gIdx + 2) % PRODUCT_COLORS.length], false);
        B.addBox(gx, y0 + 0.95, 4.24, 0.92, 0.28, 0.44, PRODUCT_COLORS[(gIdx + 5) % PRODUCT_COLORS.length], false);
    }

    // 8. TRUE WALK-IN GLASS-DOOR FRIDGE / COLD BEVERAGE VAULT (`ux = -6.2 .. +12.2`, `uz = -6.72 .. -3.2`)
    const fridgeX0 = -6.2;
    const fridgeX1 = 12.2;
    const fridgeZFront = -3.2;
    const fridgeW = fridgeX1 - fridgeX0;           // 18.4 m wide
    const fridgeD = fridgeZFront - inZ0;           // 3.52 m deep
    const fridgeCX = (fridgeX0 + fridgeX1) * 0.5;  // +3.0 m
    const fridgeCZ = (inZ0 + fridgeZFront) * 0.5;  // -4.96 m
    const fridgeCeilY = y0 + 3.15;

    // Non-slip concrete walk-in fridge floor & insulated stainless drop ceiling
    B.addFloorSlab(fridgeCX, y0 + 0.02, fridgeCZ, fridgeW - 0.16, fridgeD - 0.16, 'concrete', 0.02, false);
    B.addFloorSlab(fridgeCX, fridgeCeilY, fridgeCZ, fridgeW - 0.10, fridgeD - 0.10, '#cbd5e1', 0.18, true);

    // Insulated stainless right side wall separating Walk-In Fridge from Rear Fire Exit corridor
    B.addWallZ(inZ0, fridgeZFront, fridgeX1, y0, wallH, 0.20, '#94a3b8', []);

    // Front Glass-Door Display Wall (`uz = -3.2`): 6 Reach-In Glass Fridge Bays + Walk-In Glass Entrance Door!
    const glassBayXs = [-4.6, -2.3, 0.0, 2.3, 4.6, 6.9];
    const walkInDoorX = 10.0;
    const fridgeFrontOps = glassBayXs.map(gx => ({
        uCenter: gx,
        width: 1.82,
        yBottom: 0.34,
        yTop: 2.38,
        glass: true
    }));
    fridgeFrontOps.push({
        uCenter: walkInDoorX,
        width: 1.62,
        yBottom: 0,
        yTop: 2.46,
        glass: false
    });

    B.addWallX(fridgeX0, fridgeX1, fridgeZFront, y0, wallH, 0.20, '#334155', fridgeFrontOps);

    // Interactive Sliding Glass Walk-In Fridge Entrance Door (`[E]` to walk right inside!)
    B.addDoor({
        ux: walkInDoorX,
        y0,
        uz: fridgeZFront,
        width: 1.62,
        height: 2.46,
        wallThick: 0.20,
        alongX: true,
        label: 'Walk-In Fridge',
        isSliding: true
    });

    // Brushed aluminum vertical mullions, double-door split bars & vertical grab handles on all 6 glass fridge bays
    for (let i = 0; i < glassBayXs.length; i++) {
        const gx = glassBayXs[i];
        // Center slim glass-door divider + twin vertical stainless grab handles on each display bay
        B.addBox(gx, y0 + 0.34, fridgeZFront + 0.08, 0.07, 2.04, 0.07, '#94a3b8', false, true);
        B.addBox(gx - 0.11, y0 + 1.06, fridgeZFront + 0.15, 0.045, 0.56, 0.05, '#e2e8f0', false, true);
        B.addBox(gx + 0.11, y0 + 1.06, fridgeZFront + 0.15, 0.045, 0.56, 0.05, '#e2e8f0', false, true);
        // Bottom metallic kickplate & glowing icy-blue cooler header bar above each glass bay
        B.addBox(gx, y0, fridgeZFront + 0.11, 1.88, 0.32, 0.04, '#64748b', false, true);
        B.addBox(gx, y0 + 2.52, fridgeZFront + 0.12, 1.84, 0.12, 0.05, '#38bdf8', false);

        // Open Rear-Loaded Wire Display Rack directly behind each glass door (`uz = -3.90`)!
        // Visible straight through the glass doors from the store AND reachable from inside the walk-in fridge!
        const rackZ = fridgeZFront - 0.68;
        B.addBox(gx - 0.84, y0, rackZ, 0.06, 2.34, 0.76, '#cbd5e1', true, true);
        B.addBox(gx + 0.84, y0, rackZ, 0.06, 2.34, 0.76, '#cbd5e1', true, true);
        for (let tier = 0; tier < 4; tier++) {
            const sy = y0 + 0.36 + tier * 0.48;
            B.addBox(gx, sy, rackZ, 1.66, 0.045, 0.72, '#94a3b8', tier === 0, true);
            // Stocked chilled drinks facing straight out through the glass doors
            for (let colIdx = -1; colIdx <= 1; colIdx++) {
                const drinkCol = PRODUCT_COLORS[(i * 3 + tier * 2 + colIdx + 9) % PRODUCT_COLORS.length];
                B.addBox(gx + colIdx * 0.50, sy + 0.05, rackZ + 0.04, 0.40, 0.28, 0.52, drinkCol, false);
            }
        }
    }

    // Illuminated Overhead Signage Header spanning the full Walk-In Fridge fascia (`COLD DRINKS • WALK-IN COOLER`)
    B.addBox(fridgeCX, y0 + 2.74, fridgeZFront + 0.12, fridgeW - 0.4, 0.34, 0.08, '#0f172a', false);
    B.addBox(walkInDoorX, y0 + 2.78, fridgeZFront + 0.17, 2.2, 0.14, 0.04, '#34d399', false);

    // Inside the Walk-In Fridge: Rear Cold-Case Dunnage Stacks & Ceiling Evaporator Chiller Blowers
    // Leaves a clear ~1.55 m walking aisle (`uz = -5.85 .. -4.30`) all the way behind the glass display racks!
    for (const bx of [-4.6, -1.6, 1.4, 4.4, 7.4]) {
        B.addBox(bx, y0, inZ0 + 0.42, 2.2, 0.16, 0.76, '#64748b', true, true);
        const caseCol1 = PRODUCT_COLORS[Math.abs(Math.round(bx * 3)) % PRODUCT_COLORS.length];
        const caseCol2 = PRODUCT_COLORS[Math.abs(Math.round(bx * 5 + 2)) % PRODUCT_COLORS.length];
        B.addBox(bx - 0.52, y0 + 0.16, inZ0 + 0.42, 0.88, 0.52, 0.64, '#c49a6c', true);
        B.addBox(bx - 0.52, y0 + 0.68, inZ0 + 0.42, 0.84, 0.46, 0.60, caseCol1, false);
        B.addBox(bx + 0.52, y0 + 0.16, inZ0 + 0.42, 0.88, 0.52, 0.64, caseCol2, true);
        B.addBox(bx + 0.52, y0 + 0.68, inZ0 + 0.42, 0.84, 0.44, 0.58, '#e2e8f0', false);
    }
    // Twin overhead stainless evaporator refrigeration fan units mounted along the rear fridge ceiling
    for (const ex of [-1.5, 5.5]) {
        B.addBox(ex, fridgeCeilY - 0.64, inZ0 + 0.54, 2.1, 0.46, 0.68, '#94a3b8', false, true);
        B.addBox(ex - 0.55, fridgeCeilY - 0.42, inZ0 + 0.90, 0.42, 0.34, 0.04, '#1e293b', false);
        B.addBox(ex + 0.55, fridgeCeilY - 0.42, inZ0 + 0.90, 0.42, 0.34, 0.04, '#1e293b', false);
        B.addBox(ex, fridgeCeilY - 0.56, inZ0 + 0.90, 0.14, 0.08, 0.04, '#38bdf8', false);
    }
    // Crisp cool-white LED ceiling strips illuminating the entire Walk-In Fridge & backlit glass shelves
    for (const lx of [-3.2, 1.4, 6.0, 10.0]) {
        B.addLightPanel(lx, fridgeCeilY - 0.20, fridgeCZ + 0.15, 3.0, 0.65);
    }

    // 9. East Wall Travel Gear Rack & Ambient Charging Status Wall Screen
    B.addBox(inX1 - 0.52, y0, -3.2, 0.85, 2.05, 3.4, '#475569', true, true);
    for (let tier = 0; tier < 3; tier++) {
        B.addBox(inX1 - 0.56, y0 + 0.36 + tier * 0.54, -3.2, 0.88, 0.26, 2.9, PRODUCT_COLORS[(tier + 3) % PRODUCT_COLORS.length], false);
    }
    B.addBox(inX1 - 0.08, y0 + 1.85, 5.45, 0.12, 0.92, 1.45, '#0f172a', false);
    B.addBox(inX1 - 0.15, y0 + 1.85, 5.45, 0.04, 0.74, 1.26, '#34d399', false);

    // 10. Bright Convenience Store Overhead Ceiling Light Panels
    for (const lx of [-11.5, -3.5, 4.5, 12.5]) {
        for (const lz of [-1.2, 2.2, 5.2]) {
            B.addLightPanel(lx, y0 + wallH - 0.05, lz, 2.8, 1.2);
        }
    }

    const compiled = B.buildGroup();

    // 11. Animated Convenience Store Clerk NPC behind the Checkout Counter (purely aesthetic)
    const clerk = createShopClerkNPC({
        uniformColor: '#0284c7',
        accentColor: '#38bdf8',
        pantsColor: '#1e293b'
    });
    const [ckX, ckZ] = B.toLocal(counterUX, counterUZ - 1.05);
    clerk.position.set(ckX, y0, ckZ);
    clerk.rotation.y = 0; // faces +Z toward customers
    compiled.grp.add(clerk);

    let animTime = 0;
    const updaters = [
        (dt) => {
            animTime += dt;
            if (clerk.userData && clerk.userData.head) {
                clerk.userData.head.rotation.y = Math.sin(animTime * 0.75) * 0.24;
            }
        }
    ];

    return {
        compiled,
        elevator: null,
        stairwell: null,
        mirror: 1,
        activeFloor: 0,
        interactables: [],
        updaters,
        onUnload: []
    };
}