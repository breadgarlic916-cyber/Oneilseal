/**
 * Real Estate Pricing & Orbital Vault Storage Tier Definitions
 *
 * Includes `maxMassKg` capacity metadata on each storage tier for the upcoming
 * mass-to-storage-box physical warehouse system.
 */

export const HOUSE_PRICES = {
    1: 80000,
    2: 240000
};

export const HOUSE_SELL_REFUND_RATE = 1.0;

export const STORAGE_TIERS = {
    1: {
        tier: 1,
        name: 'Tier 1 • Single-Home Vault',
        shortName: 'Single-Home Vault',
        unitId: 'storage_t1',
        unitLabel: 'Unit T1-01',
        floorLabel: 'Floor 1 (Ground)',
        wing: 'Floor 1 • West Wing',
        sizeText: '12.5 m × 9.2 m (115 m²)',
        maxMassKg: 1200,
        price: 4500,
        desc: 'Dedicated ground-floor residential vault sized to store an entire 1-story house worth of furniture and belongings during a move.'
    },
    2: {
        tier: 2,
        name: 'Tier 2 • Estate Moving Vault',
        shortName: 'Estate Moving Vault',
        unitId: 'storage_t2',
        unitLabel: 'Unit T2-01',
        floorLabel: 'Floor 2 (Freight Elevator / Stairs)',
        wing: 'Floor 2 • West Estate Bay',
        sizeText: '18.0 m × 18.7 m (336 m²)',
        maxMassKg: 3500,
        price: 18000,
        desc: 'Spacious second-floor climate-controlled vault engineered to hold an entire 2-story house plus garage gear with room to spare.'
    },
    3: {
        tier: 3,
        name: 'Tier 3 • Sovereign Penthouse Vault',
        shortName: 'Sovereign Penthouse',
        unitId: 'storage_t3',
        unitLabel: 'Penthouse T3-01',
        floorLabel: 'Floor 3 (Exclusive Top Floor)',
        wing: 'Floor 3 • Entire Top-Floor Deck',
        sizeText: '65.3 m × 37.5 m (2,450 m²)',
        maxMassKg: 15000,
        price: 95000,
        desc: 'The ultimate prestige storage tier: an entire private panoramic top-floor showroom with cylinder skyline views, owner lounge, and virtually limitless capacity.'
    }
};