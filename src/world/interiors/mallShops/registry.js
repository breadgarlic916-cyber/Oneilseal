/**
 * Solstice Galleria — Plug-In Mall Retail Shop Registry & Shared Store Helpers
 *
 * Keeps tenant registration decoupled from `shoppingMall.js` so each future retail store
 * can live cleanly in its own file inside `src/world/interiors/mallShops/` with zero
 * circular imports and zero edits to `interiors.js`.
 *
 * Tenant Specification shape:
 *  registerMallTenant(101, {
 *      id: 'my_shop',
 *      name: 'Viceroy Mobility Boutique',
 *      accentColor: '#38bdf8',
 *      build(B, suiteCtx) {
 *          // Place static architectural fixtures, counters, shelves & lighting using `B`
 *      },
 *      postBuild(grp, ctx) {
 *          // Optional: attach custom 3D meshes, NPC clerk (`ctx.createShopClerkNPC`),
 *          // interactive checkout terminals (`ctx.addInteractable(...)`),
 *          // per-frame animations (`ctx.addUpdater(fn)`), or cleanup (`ctx.addOnUnload(fn)`).
 *      }
 *  });
 */

import * as THREE from 'three';

const MALL_TENANTS = new Map();

/**
 * Register a retail tenant into a numbered Solstice Galleria suite (`101..108`, `201..208`).
 */
export function registerMallTenant(suiteNum, tenantSpec) {
    if (!suiteNum || !tenantSpec) return;
    MALL_TENANTS.set(Number(suiteNum), {
        suiteNum: Number(suiteNum),
        ...tenantSpec
    });
}

/**
 * Retrieve the tenant registered for `suiteNum`, or `null` if the suite is currently vacant.
 */
export function getMallTenant(suiteNum) {
    return MALL_TENANTS.get(Number(suiteNum)) || null;
}

/**
 * Return a list of all currently registered mall tenants.
 */
export function getAllMallTenants() {
    return Array.from(MALL_TENANTS.values());
}

/**
 * Create a lightweight reusable Retail Shop Clerk NPC mesh for any mall store counter.
 * Local +Z faces forward toward customers. All hair, torso & arm faces are strictly offset
 * from adjacent surfaces so zero z-fighting occurs from any angle.
 */
export function createShopClerkNPC({
    uniformColor = '#1e293b',
    accentColor = '#38bdf8',
    pantsColor = '#334155',
    skinColor = '#e5b899',
    hairColor = '#1c1917'
} = {}) {
    const g = new THREE.Group();
    const uniMat = new THREE.MeshStandardMaterial({ color: uniformColor, roughness: 0.72 });
    const accMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });

    const mk = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        parent.add(m);
        return m;
    };

    // Legs & torso
    mk(g, new THREE.BoxGeometry(0.16, 0.78, 0.16), pantsMat, -0.11, 0.39, 0);
    mk(g, new THREE.BoxGeometry(0.16, 0.78, 0.16), pantsMat, 0.11, 0.39, 0);
    mk(g, new THREE.BoxGeometry(0.44, 0.56, 0.24), uniMat, 0, 1.06, 0);
    mk(g, new THREE.BoxGeometry(0.22, 0.42, 0.25), accMat, 0, 1.08, 0.01);

    // Animated head + non-coplanar hair cap & back trim (zero forehead z-fighting)
    const head = new THREE.Group();
    head.position.set(0, 1.48, 0);
    mk(head, new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat, 0, 0, 0);
    mk(head, new THREE.BoxGeometry(0.268, 0.095, 0.272), hairMat, 0, 0.128, -0.004);
    mk(head, new THREE.BoxGeometry(0.264, 0.125, 0.036), hairMat, 0, 0.018, -0.121);
    g.add(head);

    // Arms (2 mm clear of torso sides so shoulders stay crisp)
    mk(g, new THREE.BoxGeometry(0.12, 0.48, 0.12), uniMat, -0.285, 1.02, 0.04);
    mk(g, new THREE.BoxGeometry(0.12, 0.48, 0.12), uniMat, 0.285, 1.02, 0.04);

    g.userData = { head };
    return g;
}

/**
 * Helper to create a standardized `[E]` + `[Tab]+Click` interactable point inside any shop.
 * Automatically converts canonical `(ux, uz)` into interior local `(lx, lz)` and attaches
 * an invisible raycast hitbox to `grp`.
 */
export function createShopInteractable({
    B,
    grp,
    ux,
    y0,
    uz,
    label = 'Shop Counter',
    prompt = null,
    radius = 3.2,
    maxClickDist = 6.5,
    hitSize = [2.4, 1.5, 1.4],
    hitOffsetY = 1.2,
    canInteract = null,
    onInteract
}) {
    const [lx, lz] = B.toLocal(ux, uz);
    const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false
    });
    const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]),
        hitMat
    );
    hitMesh.position.set(lx, y0 + hitOffsetY, lz);
    grp.add(hitMesh);

    return {
        lx,
        lz,
        y0,
        radius,
        maxClickDist,
        label,
        prompt: prompt || `[E] / [Tab]+Click: ${label}`,
        hitMesh,
        canInteract,
        onInteract
    };
}