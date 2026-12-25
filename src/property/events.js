/**
 * Lightweight Event Bus for Property, Housing & Storage Lease Changes
 */

const ownershipListeners = new Set();

/**
 * Subscribe to ownership, lease, or storage-crate updates.
 * Returns an unsubscribe callback for clean interior unload disposal.
 */
export function registerOwnershipListener(fn) {
    if (typeof fn !== 'function') return () => {};
    ownershipListeners.add(fn);
    return () => ownershipListeners.delete(fn);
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