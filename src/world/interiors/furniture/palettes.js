/**
 * Shared Furniture Color Palettes, Floor Styles, Door Presets & Metadata Helper
 *
 * Central place to customize wall, ceiling, floor, door, and furniture color schemes
 * without touching individual 3D furniture geometry files.
 */

export const WALL_PALETTES = [
    ['#f5f1e8', '#e5dfd3', '#d4c8b4', '#475569'],
    ['#f1f5f9', '#dce4ec', '#cbd5e1', '#334155'],
    ['#f4f2eb', '#dbe3d8', '#c6d2c1', '#3f4f42'],
    ['#faf3eb', '#eadbc8', '#d7c0a5', '#5c4b3c']
];

export const SOFA_COLORS = ['#3b5978', '#5b6b58', '#7c4d3a', '#4b5563', '#6b4c5a', '#2f5d62'];
export const RUG_COLORS = ['#9a3412', '#1e40af', '#3f6212', '#7c2d12', '#334155', '#854d0e'];
export const BED_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#e11d48', '#d97706', '#0ea5e9'];
export const PRODUCT_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#14b8a6', '#f97316'];

export const FLOOR_STYLES = {
    wood: 'wood',
    tile: 'tile',
    concrete: 'concrete',
    slate: '#475569',
    warmCarpet: '#9a8c7a',
    terrazzo: '#d5dde6'
};

export const DOOR_TYPES = {
    standard:   { color: '#8b5e3c', frameColor: '#334155', isSliding: false, isFireExit: false },
    modern:     { color: '#e2e8f0', frameColor: '#1e293b', isSliding: false, isFireExit: false },
    walnut:     { color: '#5c3a21', frameColor: '#292524', isSliding: false, isFireExit: false },
    glass:      { color: '#64748b', frameColor: '#334155', isSliding: true,  isFireExit: false },
    industrial: { color: '#475569', frameColor: '#1e293b', isSliding: false, isFireExit: false },
    barn:       { color: '#7c2d12', frameColor: '#451a03', isSliding: true,  isFireExit: false },
    clinic:     { color: '#bae6fd', frameColor: '#475569', isSliding: true,  isFireExit: false },
    fire:       { color: '#b91c1c', frameColor: '#334155', isSliding: false, isFireExit: true }
};

/**
 * Create a bespoke room customization theme (custom wall, ceiling, floor, trim, door & furniture colors)
 */
export function createRoomTheme(overrides = {}) {
    return {
        wallColor: '#f5f1e8',
        accentColor: '#e5dfd3',
        ceilingColor: '#f8fafc',
        floorStyle: 'wood',
        trimColor: '#334155',
        doorType: 'standard',
        sofaColor: SOFA_COLORS[0],
        rugColor: RUG_COLORS[0],
        bedColor: BED_COLORS[0],
        woodColor: '#6b4c32',
        ...overrides
    };
}

/**
 * Record lightweight furniture & interaction metadata on the active interior builder `B`
 */
export function recordFurniture(B, type, ux, y0, uz, meta = {}) {
    const [lx, lz] = B.toLocal(ux, uz);
    B.furniture.push({ type, lx, lz, y0, ...meta });
}