/**
 * Doorway & Smart-Home Zone Access Control Evaluator
 */

import { home } from '../state.js';
import {
    ownsBuilding,
    isHouseForSale,
    hasApartmentUnitAccess,
    hasStarterApartmentAccess
} from './housing.js';
import { hasStorageUnitAccess } from './storage.js';

export function getDoorAccess(entry, door) {
    if (!door || !door.accessTag) return { allowed: true };

    const bKey = entry ? entry.key : '';

    if (door.accessTag === 'house_door') {
        if (ownsBuilding(bKey)) return { allowed: true, isPlayerHome: true };
        const forSale = entry && entry.target && isHouseForSale(entry.target);
        return {
            allowed: false,
            reason: forSale ? 'For Sale — Check Yard Sign' : 'Private Residence',
            toast: forSale
                ? `Locked — Inspect the Front Yard Sign to buy this ${entry.target.label}`
                : 'Locked — Private Residence (not for sale)'
        };
    }

    if (door.accessTag === 'apt_unit') {
        if (hasApartmentUnitAccess(bKey, door.unitId)) {
            return { allowed: true, isPlayerHome: true };
        }
        if (
            home.starterApt &&
            home.starterApt.buildingKey === bKey &&
            home.starterApt.unitId === door.unitId &&
            home.ownedBuildings.size > 0
        ) {
            return {
                allowed: false,
                reason: 'Suspended (House Owned)',
                toast: `Locked — ${door.label} access is suspended while you own a house`
            };
        }
        const homeHint = hasStarterApartmentAccess() && home.starterApt
            ? ` (Your home: Apt ${home.starterApt.unitNum})`
            : '';
        return {
            allowed: false,
            reason: 'Private Unit',
            toast: `Locked — ${door.label} belongs to another resident${homeHint}`
        };
    }

    if (door.accessTag === 'tower_boss') {
        return {
            allowed: false,
            reason: 'Restricted Access',
            toast: 'Locked — Executive Suite requires executive clearance'
        };
    }

    if (door.accessTag === 'storage_unit') {
        if (hasStorageUnitAccess(bKey, door.unitId)) {
            return { allowed: true, isPlayerHome: true };
        }
        const isLeasable =
            door.unitId === 'storage_t1' ||
            door.unitId === 'storage_t2' ||
            door.unitId === 'storage_t3';
        return {
            allowed: false,
            reason: isLeasable ? 'Lease at Lobby Desk' : 'Occupied Tenant Vault',
            toast: isLeasable
                ? `Locked — Visit the Floor 1 Leasing Desk to acquire ${door.label}`
                : `Locked — ${door.label} is leased to another cylinder resident`
        };
    }

    if (door.accessTag === 'mall_store_closed') {
        return {
            allowed: false,
            reason: 'Coming Soon — Vacant Retail Suite',
            toast: `${door.label} is currently vacant — future retail store coming soon!`
        };
    }

    return { allowed: true };
}

export function canAccessZone(entry, zoneId) {
    if (!entry || !entry.target) return true;
    const type = entry.target.type;
    if (type === 'house') {
        return ownsBuilding(entry.key);
    }
    if (type === 'apartment' && zoneId && zoneId.startsWith('apt_')) {
        return hasApartmentUnitAccess(entry.key, zoneId);
    }
    return true;
}