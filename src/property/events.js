/**
 * Lightweight Event Bus for Property, Housing & Storage Lease Changes
 */

const ownershipListeners = new Set();

export function registerOwnershipListener(fn) {
    if (typeof fn === 'function') ownershipListeners.add(fn);
}

export function notifyOwnershipChanged(eventInfo = {}) {
    for (const fn of ownershipListeners) {
        try {
            fn(eventInfo);
        } catch (err) {
            console.error('Ownership listener error:', err);
        }
    }
}