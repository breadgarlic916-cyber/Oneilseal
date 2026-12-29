/**
 * Interactive Real Estate Yard Sign Panel & Orbital Vault Moving & Storage Leasing Desk UI
 *
 * Uses the shared Free-Mouse Cursor Mode / Glassmorphic Device Panel framework (`cursorMode.js`).
 */

import { economy, home, player } from '../state.js';
import { openDevicePanel, registerClickableProvider } from '../ui/cursorMode.js';
import {
    STORAGE_TIERS,
    getBuildingKey,
    ownsBuilding,
    isHouseForSale,
    getHousePrice,
    getHouseSellValue,
    getBuildingPropertyCount,
    getStoragePropertyCount,
    hasStarterApartmentAccess,
    buyHouse,
    sellHouse,
    leaseStorageTier,
    cancelStorageLease
} from './ownership.js';
import { openPlotBlueprintUI } from './cityHall/masterArchitect/plotBlueprintUI.js';

let clickablesBound = false;

/**
 * Open the Habitat Housing Registry panel for a For-Sale or Owned house's front-yard sign.
 */
export function openHouseSignUI(bldg) {
    if (!bldg || bldg.type !== 'house') return;
    const key = getBuildingKey(bldg);
    let bodyEl = null;

    const render = () => {
        if (!bodyEl) return;
        const owned = ownsBuilding(key);
        const forSale = isHouseForSale(bldg);
        const price = getHousePrice(bldg);
        const sellVal = getHouseSellValue(bldg);
        const canAfford = economy.aero >= price;
        const propCount = getBuildingPropertyCount(key);
        const ownedCount = home.ownedBuildings.size;
        const aptNum = home.starterApt ? home.starterApt.unitNum : null;

        const statusBadge = owned
            ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/25 text-sky-200 border border-sky-400/50">OWNED BY YOU</span>'
            : forSale
                ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">FOR SALE</span>'
                : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-700 text-slate-300 border border-slate-600">PRIVATE</span>';

        const floorsText = bldg.customPlan
            ? `${bldg.customPlan.blueprintName || `${bldg.floors}-Story Blueprint`} (${bldg.customPlan.houseW}×${bldg.customPlan.houseD}m • ${bldg.customPlan.roofStyle === 'modern_parapet' ? 'Modern Roof' : 'Pitched Roof'}${bldg.customPlan.hasBasement ? ' + Basement' : ''})`
            : bldg.floors >= 2
                ? '2-Story Residence + Attached Garage (2 Bedrooms, Downstairs Study, Full Bath)'
                : '1-Story Residence + Attached Garage (1 Bedroom, Living, Kitchen & Bath)';

        let noticeHtml = '';
        if (!owned && forSale) {
            if (ownedCount === 0 && aptNum) {
                noticeHtml =
                    `<div class="text-[11px] bg-amber-500/15 border border-amber-400/35 text-amber-200 rounded-xl p-2.5 leading-snug">` +
                    `<b>Cylinder Residency Rule:</b> Buying your first house relinquishes access to your assigned starter apartment (<b>Apt ${aptNum}</b>). Selling your last house later restores it.` +
                    `</div>`;
            } else {
                noticeHtml =
                    `<div class="text-[11px] bg-sky-500/15 border border-sky-400/35 text-sky-200 rounded-xl p-2.5 leading-snug">` +
                    `You currently own <b>${ownedCount}</b> house${ownedCount === 1 ? '' : 's'}. You keep all previously purchased homes when buying another!` +
                    `</div>`;
            }
        } else if (owned) {
            const lastHouseNote = ownedCount === 1 && aptNum
                ? ` Selling this last house will restore your access to <b>Starter Apt ${aptNum}</b>.`
                : ` You will still retain ownership of your other ${ownedCount - 1} house${ownedCount - 1 === 1 ? '' : 's'}.`;
            const propColor = propCount === 0 ? 'text-emerald-300' : 'text-rose-300';
            noticeHtml =
                `<div class="text-[11px] bg-slate-900/80 border border-slate-700/70 text-slate-300 rounded-xl p-2.5 space-y-1 leading-snug">` +
                `<div>Personal Property Inside: <b class="${propColor}">${propCount} item(s)</b> ${propCount === 0 ? '(Clear to sell)' : '(Must empty before selling)'}</div>` +
                `<div class="text-slate-400">${lastHouseNote}</div>` +
                `</div>`;
        }

        let actionHtml = '';
        if (owned) {
            const disabled = propCount > 0;
            actionHtml =
                `<button type="button" data-sell-house ${disabled ? 'disabled' : ''} class="w-full py-2.5 rounded-xl text-xs font-bold ` +
                (disabled
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 border border-rose-400/50 transition cursor-pointer') +
                `">Sell Residence (+${sellVal.toLocaleString()} Aero)</button>`;
        } else if (forSale) {
            actionHtml =
                `<button type="button" data-buy-house ${!canAfford ? 'disabled' : ''} class="w-full py-2.5 rounded-xl text-xs font-bold ` +
                (canAfford
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-md shadow-emerald-500/20 transition cursor-pointer'
                    : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed') +
                `">${canAfford ? `Purchase Residence (${price.toLocaleString()} Aero)` : `Insufficient Funds (Need ${price.toLocaleString()} Aero)`}</button>`;
        }

        const architectBtnHtml = (bldg.blkKey && bldg.c)
            ? `<button type="button" data-open-plot-architect class="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500/25 to-sky-500/25 hover:from-cyan-500/40 hover:to-sky-500/40 text-cyan-100 border border-cyan-400/50 transition cursor-pointer">Master Architect — Choose House Blueprint</button>`
            : '';

        bodyEl.innerHTML =
            `<div class="bg-slate-900/75 rounded-xl p-3.5 border border-slate-700/70 space-y-2.5">` +
            `<div class="flex items-center justify-between gap-2">` +
            `<div class="text-sm font-bold text-white">${bldg.label}</div>` +
            statusBadge +
            `</div>` +
            `<div class="text-[11px] text-slate-400">${floorsText}</div>` +
            `<div class="grid grid-cols-2 gap-2 text-[11px] mono bg-slate-950/65 rounded-lg p-2.5">` +
            `<div><span class="text-slate-400">LIST PRICE:</span><br><b class="text-emerald-300 text-xs">${price.toLocaleString()} Aero</b></div>` +
            `<div><span class="text-slate-400">YOUR BALANCE:</span><br><b class="${canAfford || owned ? 'text-sky-300' : 'text-rose-300'} text-xs">${economy.aero.toLocaleString()} Aero</b></div>` +
            `</div>` +
            `</div>` +
            noticeHtml +
            `<div class="space-y-2">${architectBtnHtml}${actionHtml}</div>`;

        const archBtn = bodyEl.querySelector('[data-open-plot-architect]');
        if (archBtn) {
            archBtn.addEventListener('click', () => openPlotBlueprintUI(bldg));
        }

        const buyBtn = bodyEl.querySelector('[data-buy-house]');
        if (buyBtn) {
            buyBtn.addEventListener('click', () => {
                buyHouse(bldg);
                render();
            });
        }
        const sellBtn = bodyEl.querySelector('[data-sell-house]');
        if (sellBtn) {
            sellBtn.addEventListener('click', () => {
                sellHouse(bldg);
                render();
            });
        }
    };

    openDevicePanel({
        id: 'house_real_estate',
        title: 'Habitat Housing Registry',
        subtitle: `${bldg.label} • Front-Yard Deed Terminal`,
        widthClass: 'max-w-md',
        buildBody: (container) => {
            bodyEl = container;
            render();
        },
        onUpdate: () => {}
    });
}

/**
 * Open the Orbital Vault Moving & Storage 3-Floor Leasing Desk UI.
 */
export function openStorageKioskUI(entry) {
    if (!entry || !entry.target) return;
    const target = entry.target;
    const facKey = entry.key;
    let bodyEl = null;

    const render = () => {
        if (!bodyEl) return;
        const lease = home.storageLease;
        const storedItems = getStoragePropertyCount();

        const currentSummary = lease
            ? `<div class="bg-emerald-500/15 border border-emerald-400/40 rounded-xl p-3 flex items-center justify-between gap-2">` +
              `<div>` +
              `<div class="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">Active Storage Vault</div>` +
              `<div class="text-xs font-bold text-white mt-0.5">${STORAGE_TIERS[lease.tier].name} &bull; ${lease.unitLabel}</div>` +
              `<div class="text-[10px] text-slate-300 mt-0.5">${STORAGE_TIERS[lease.tier].floorLabel} &bull; Stored items: ${storedItems}</div>` +
              `</div>` +
              `<button type="button" data-vacate-storage class="px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-[10px] font-bold text-rose-200 cursor-pointer transition shrink-0">Vacate</button>` +
              `</div>`
            : `<div class="bg-slate-900/70 border border-slate-700/70 rounded-xl p-3 text-xs text-slate-300">` +
              `No active storage vault. Take the <b>Freight Elevator</b> (left) or <b>Stairs</b> (right) to tour all 3 dedicated tier floors!` +
              `</div>`;

        const cardsHtml = [1, 2, 3].map(tierNum => {
            const sp = STORAGE_TIERS[tierNum];
            const isActiveHere = Boolean(lease && lease.facilityKey === facKey && lease.tier === tierNum);
            const canAfford = economy.aero >= sp.price;
            const isUpgrade = Boolean(lease && tierNum > lease.tier);
            const isSwitch = Boolean(lease && !isActiveHere);

            const tierAccent = tierNum === 1
                ? 'text-sky-300'
                : tierNum === 2
                    ? 'text-amber-300'
                    : 'text-emerald-300';

            let btnLabel = `Acquire ${sp.unitLabel} (${sp.price.toLocaleString()} Aero)`;
            if (isActiveHere) btnLabel = `ACTIVE VAULT (${sp.floorLabel.toUpperCase()})`;
            else if (isUpgrade) btnLabel = `Upgrade to Tier ${tierNum} (${sp.price.toLocaleString()} Aero)`;
            else if (isSwitch) btnLabel = `Switch to Tier ${tierNum} (${sp.price.toLocaleString()} Aero)`;

            const btnClass = isActiveHere
                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45 cursor-default'
                : canAfford
                    ? 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 border border-sky-400/45 cursor-pointer transition'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed';

            return `<div class="bg-slate-900/80 rounded-xl p-3 border ${isActiveHere ? 'border-emerald-400/55' : 'border-slate-700/70'} space-y-1.5">` +
                `<div class="flex items-center justify-between gap-2">` +
                `<div class="text-xs font-bold ${tierAccent}">${sp.name}</div>` +
                `<div class="mono text-xs font-bold text-white">${sp.price.toLocaleString()} Aero</div>` +
                `</div>` +
                `<div class="flex items-center justify-between text-[10px] mono text-slate-400">` +
                `<span>${sp.floorLabel} &bull; ${sp.unitLabel}</span>` +
                `<span>${sp.sizeText}</span>` +
                `</div>` +
                `<div class="text-[11px] text-slate-300 leading-snug">${sp.desc}</div>` +
                `<button type="button" data-lease-tier="${tierNum}" ${isActiveHere || !canAfford ? 'disabled' : ''} class="mt-1.5 w-full py-1.5 rounded-lg text-[11px] font-bold ${btnClass}">${btnLabel}</button>` +
                `</div>`;
        }).join('');

        bodyEl.innerHTML =
            `<div class="flex items-center justify-between text-[11px] mono bg-slate-950/70 rounded-lg px-3 py-1.5 border border-slate-700/60">` +
            `<span class="text-slate-400">BALANCE: <b class="text-emerald-300">${economy.aero.toLocaleString()} Aero</b></span>` +
            `<span class="text-slate-400">HOUSING: <b class="text-sky-300">${home.ownedBuildings.size > 0 ? `${home.ownedBuildings.size} House(s)` : (hasStarterApartmentAccess() ? `Apt ${home.starterApt.unitNum}` : 'Resident')}</b></span>` +
            `</div>` +
            currentSummary +
            `<div class="text-[10px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-lg px-2.5 py-1.5">` +
            `<b>Single-Unit Policy:</b> Residents hold <b>1</b> vault at a time. Upgrading transfers all stored belongings automatically and locks your old unit.` +
            `</div>` +
            `<div class="space-y-2">${cardsHtml}</div>`;

        bodyEl.querySelectorAll('[data-lease-tier]').forEach(btn => {
            btn.addEventListener('click', () => {
                const t = Number(btn.getAttribute('data-lease-tier'));
                leaseStorageTier(target, t);
                render();
            });
        });

        const vacBtn = bodyEl.querySelector('[data-vacate-storage]');
        if (vacBtn) {
            vacBtn.addEventListener('click', () => {
                cancelStorageLease();
                render();
            });
        }
    };

    openDevicePanel({
        id: 'orbital_vault_leasing',
        title: 'Orbital Vault Moving & Storage',
        subtitle: '3-Story Personal & Executive Storage Leasing Desk',
        widthClass: 'max-w-lg',
        buildBody: (container) => {
            bodyEl = container;
            render();
        },
        onUpdate: () => {}
    });
}

/**
 * Wire both 3D Front-Yard Real Estate Signs and Orbital Vault Leasing Desks into Free Mouse Mode.
 */
export function initRealEstateClickables(getSignItemsFn, getKioskItemsFn) {
    if (clickablesBound) return;
    clickablesBound = true;

    registerClickableProvider(() => {
        const items = [];
        const signs = getSignItemsFn ? getSignItemsFn() : [];
        for (let i = 0; i < signs.length; i++) {
            const s = signs[i];
            if (!s || !s.hitMesh || s.cyl !== player.cylinder) continue;
            const owned = ownsBuilding(getBuildingKey(s.bldg));
            items.push({
                object3D: s.hitMesh,
                label: owned
                    ? `Manage ${s.bldg.label} (Owned)`
                    : `For Sale Sign — ${s.bldg.label} (${getHousePrice(s.bldg).toLocaleString()} Aero)`,
                maxDist: 7.5,
                onClick: () => openHouseSignUI(s.bldg)
            });
        }
        const kiosks = getKioskItemsFn ? getKioskItemsFn() : [];
        for (let i = 0; i < kiosks.length; i++) {
            const k = kiosks[i];
            if (!k || !k.hitMesh || k.cyl !== player.cylinder) continue;
            items.push({
                object3D: k.hitMesh,
                label: 'Orbital Vault Storage Leasing Desk',
                maxDist: 7.0,
                onClick: () => openStorageKioskUI(k.entry)
            });
        }
        return items;
    });
}