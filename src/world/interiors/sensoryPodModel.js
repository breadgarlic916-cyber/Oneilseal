/**
 * File: src/world/interiors/sensoryPodModel.js
 * 3D Architectural Model — Sensory Deprivation Pod (Dry Type)
 *
 * Faithful spherical "orb pod" aesthetic matching the concept sheet:
 *  - Deep slate-blue armored spherical hull wrapped in off-white structural rib bands
 *  - Four shock-absorbing landing struts seated firmly onto a brushed-steel docking plinth
 *  - Recessed circular side docking discs & exterior pneumatic conduits
 *  - Top-hinged circular front hatch with glowing amber-copper viewport window & caution mark
 *  - Smooth proximity-driven hatch animation revealing the snug dark quilted acoustic interior,
 *    contour reclining seat, headrest, and warm low-light indicator strips!
 */

import * as THREE from 'three';

/**
 * Create the complete Dry-Type Sensory Deprivation Pod `THREE.Group` positioned at `(lx, floorY, lz)`,
 * oriented so its front circular hatch faces `(nx, nz)` in local interior coordinates.
 * Returns `{ podGroup, update(dt, playerLocalX, playerLocalZ), dispose() }`.
 */
export function buildSensoryDeprivationPodMesh({ lx, floorY, lz, nx = -1, nz = 0 }) {
    const podGroup = new THREE.Group();
    podGroup.position.set(lx, floorY, lz);
    podGroup.rotation.y = Math.atan2(nx, nz);

    const disposables = [];
    const trackGeo = (g) => { disposables.push(g); return g; };
    const makeMat = (params) => {
        const m = new THREE.MeshStandardMaterial(params);
        disposables.push(m);
        return m;
    };

    // Palette matching the concept art sheet
    const hullBlueMat = makeMat({ color: 0x3b546f, roughness: 0.48, metalness: 0.34 });
    const panelWhiteMat = makeMat({ color: 0xd9d5cc, roughness: 0.42, metalness: 0.22 });
    const darkMetalMat = makeMat({ color: 0x26313f, roughness: 0.46, metalness: 0.55 });
    const steelMat = makeMat({ color: 0x94a3b8, roughness: 0.32, metalness: 0.68 });
    const quiltMat = makeMat({ color: 0x373c44, roughness: 0.88, metalness: 0.04 });
    const seatMat = makeMat({ color: 0x4b4641, roughness: 0.78, metalness: 0.06 });
    const amberGlassMat = makeMat({
        color: 0xc2591a,
        emissive: 0x9a3412,
        emissiveIntensity: 0.55,
        roughness: 0.16,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82
    });
    const warmLedMat = makeMat({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.2
    });
    const cautionMat = makeMat({ color: 0xeab308, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.4 });
    const plinthStoneMat = makeMat({ color: 0xd6cfc2, roughness: 0.65, metalness: 0.05 });

    // 1. Sleek Circular Docking Plinth resting flush on Hall 1D's hardwood floor
    const plinthBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.92, 2.02, 0.10, 36)), darkMetalMat);
    plinthBase.position.y = 0.05;
    podGroup.add(plinthBase);

    const plinthTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 1.82, 0.04, 36)), plinthStoneMat);
    plinthTop.position.y = 0.12;
    podGroup.add(plinthTop);

    const dockRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.68, 0.025, 10, 48)), warmLedMat);
    dockRing.rotation.x = Math.PI / 2;
    dockRing.position.y = 0.145;
    podGroup.add(dockRing);

    // Orb center height above plinth (`R = 1.12 m`, center at `y = 1.44 m` -> 0.32 m clearance on struts)
    const R = 1.12;
    const cy = 1.44;

    // 2. Four Shock-Absorbing Landing Struts with Padded Feet (anchored cleanly to exterior hull, zero interior poke-through!)
    const strutAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
    for (const ang of strutAngles) {
        const sx = Math.cos(ang);
        const sz = Math.sin(ang);
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 14)), darkMetalMat);
        foot.position.set(sx * 0.98, 0.18, sz * 0.98);
        podGroup.add(foot);

        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.10, 0.44, 12)), steelMat);
        leg.position.set(sx * 0.86, 0.39, sz * 0.86);
        leg.lookAt(sx * 0.68, 0.68, sz * 0.68);
        leg.rotateX(Math.PI / 2);
        podGroup.add(leg);

        const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12)), panelWhiteMat);
        collar.position.set(sx * 0.79, 0.52, sz * 0.79);
        podGroup.add(collar);
    }

    // 3. Open-Front Spherical Armored Hull (Clean circular front hatch opening around +Z!)
    // SphereGeometry polar cap starts at theta = 0.66 rad -> exact 0.686 m circular opening when rotated +90° around X
    const outerHull = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(R, 32, 24, 0, Math.PI * 2, 0.66, Math.PI - 0.66)),
        hullBlueMat
    );
    outerHull.position.y = cy;
    outerHull.rotation.x = Math.PI / 2;
    podGroup.add(outerHull);

    // Inner quilted dark-gray acoustic sphere lining (R_inner = 0.98 m -> realistic 14 cm insulated wall thickness,
    // strictly inside all exterior bands, crown cap & side docking discs so ZERO interior z-fighting can occur!)
    const R_INNER = 0.98;
    const innerQuiltMat = makeMat({ color: 0x373c44, roughness: 0.90, metalness: 0.04, side: THREE.BackSide });
    const innerHull = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(R_INNER, 28, 20, 0, Math.PI * 2, 0.74, Math.PI - 0.74)),
        innerQuiltMat
    );
    innerHull.position.y = cy;
    innerHull.rotation.x = Math.PI / 2;
    podGroup.add(innerHull);

    // Off-white paneled structural meridian band wrapping top, back & bottom ONLY — cleanly stopping at the hatch collar!
    const hatchGapHalf = 0.74; // radians leaving the entire front circular doorway 100% unobstructed
    const bandVertical = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(R + 0.01, 0.075, 10, 32, Math.PI * 2 - hatchGapHalf * 2)),
        panelWhiteMat
    );
    bandVertical.position.y = cy;
    bandVertical.rotation.order = 'YXZ';
    bandVertical.rotation.y = Math.PI / 2;
    bandVertical.rotation.z = Math.PI + hatchGapHalf;
    podGroup.add(bandVertical);

    const bandEquator = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(R + 0.01, 0.070, 10, 36)), panelWhiteMat);
    bandEquator.position.y = cy;
    podGroup.add(bandEquator);

    // Top crown vent cap (strictly exterior, bottom at cy + 1.07 > R_INNER)
    const crownCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.12, 20)), panelWhiteMat);
    crownCap.position.y = cy + R + 0.01;
    podGroup.add(crownCap);

    // Side Circular Armored Docking Discs (`±X` sides — strictly outside R_INNER = 0.98 m, zero interior poke-through!)
    for (const side of [-1, 1]) {
        const discOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.52, 0.14, 24)), panelWhiteMat);
        discOuter.rotation.z = Math.PI / 2;
        discOuter.position.set(side * (R - 0.01), cy, 0);
        podGroup.add(discOuter);

        const discInner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.30, 0.12, 20)), steelMat);
        discInner.rotation.z = Math.PI / 2;
        discInner.position.set(side * (R + 0.04), cy, 0);
        podGroup.add(discInner);

        const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.10, 16)), darkMetalMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(side * (R + 0.08), cy, 0);
        podGroup.add(hub);
    }

    // 4. Snug Interior Cabin — Ergonomic Contour Reclining Seat, Headrest & Warm Low-Light Strips
    const seatBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.15, 0.52)), seatMat);
    seatBase.position.set(0, cy - 0.42, 0.12);
    podGroup.add(seatBase);

    const legRest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.11, 0.34)), seatMat);
    legRest.position.set(0, cy - 0.52, 0.48);
    legRest.rotation.x = 0.26;
    podGroup.add(legRest);

    const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.68, 0.14)), seatMat);
    seatBack.position.set(0, cy - 0.06, -0.18);
    seatBack.rotation.x = -0.26;
    podGroup.add(seatBack);

    const headrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.17, 0.12)), darkMetalMat);
    headrest.position.set(0, cy + 0.32, -0.26);
    podGroup.add(headrest);

    // Warm low-light interior strip indicators flanking the hollow cabin rim
    for (const sx of [-0.54, 0.54]) {
        const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.30, 0.06)), warmLedMat);
        strip.position.set(sx, cy + 0.14, 0.68);
        podGroup.add(strip);
    }

    // Heavy Circular Front Hatch Frame Collar bridging outer & inner acoustic walls cleanly (`z = 0.85`)
    const hatchCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.70, 0.125, 14, 32)), panelWhiteMat);
    hatchCollar.position.set(0, cy, 0.85);
    podGroup.add(hatchCollar);

    // 5. Top-Hinged Circular Hatch Door (Pivots cleanly open upward around its top hinge!)
    const hatchPivot = new THREE.Group();
    hatchPivot.position.set(0, cy + 0.74, 0.94);
    podGroup.add(hatchPivot);

    // Hinge bracket at top
    const topHinge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.30, 0.12, 0.14)), steelMat);
    topHinge.position.set(0, 0, 0.02);
    hatchPivot.add(topHinge);

    // Circular hatch outer bezel + dome viewport suspended below the top hinge (`y = -0.74`)
    const doorRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.70, 0.10, 28)), panelWhiteMat);
    doorRing.rotation.x = Math.PI / 2;
    doorRing.position.set(0, -0.74, 0.02);
    hatchPivot.add(doorRing);

    const viewportBezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.065, 12, 28)), darkMetalMat);
    viewportBezel.position.set(0, -0.74, 0.07);
    hatchPivot.add(viewportBezel);

    // Translucent Amber-Copper Tinted Circular Viewport Dome
    const viewportGlass = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.41, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45)),
        amberGlassMat
    );
    viewportGlass.rotation.x = Math.PI / 2;
    viewportGlass.position.set(0, -0.74, 0.02);
    hatchPivot.add(viewportGlass);

    // Side chrome latch handle + caution triangle
    const handleBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.34, 0.10)), steelMat);
    handleBar.position.set(0.52, -0.74, 0.08);
    hatchPivot.add(handleBar);

    const caution = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.09, 3)), cautionMat);
    caution.position.set(0.38, -0.82, 0.08);
    caution.rotation.x = Math.PI / 2;
    hatchPivot.add(caution);

    // Smooth, hysteresis-stabilized 360° proximity hatch animation (lifts cleanly outward & upward to ~116°!)
    let isOpen = false;
    let openAngle = 0;
    const OPEN_DIST = 4.6;
    const CLOSE_DIST = 5.5;
    const MAX_OPEN_ANGLE = 2.02; // ~116 deg — lifts hatch cleanly above the orb crown just like the concept art

    const update = (dt, playerLX, playerLY, playerLZ) => {
        const horizDist = Math.hypot(playerLX - lx, playerLZ - lz);
        const sameFloor = Math.abs(playerLY - floorY) < 2.6;
        if (!sameFloor) {
            isOpen = false;
        } else if (!isOpen && horizDist <= OPEN_DIST) {
            isOpen = true;
        } else if (isOpen && horizDist >= CLOSE_DIST) {
            isOpen = false;
        }

        const target = isOpen ? MAX_OPEN_ANGLE : 0.0;
        const step = Math.min(1, dt * 5.0);
        openAngle += (target - openAngle) * step;
        if (Math.abs(target - openAngle) < 0.002) openAngle = target;
        // Negative X rotation swings local `-Y` (hatch door below top hinge) OUTWARD (+Z) & UPWARD (+Y)!
        hatchPivot.rotation.x = -openAngle;
    };

    const dispose = () => {
        for (const d of disposables) {
            if (d && typeof d.dispose === 'function') d.dispose();
        }
    };

    return { podGroup, update, dispose };
}
