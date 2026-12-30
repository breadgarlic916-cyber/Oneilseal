/**
 * File: src/world/interiors/mallShops/hoverbikeWorkshop.js
 * Solstice Galleria — Suite 101: Apex Grav-Craft Hoverbike Workshop
 *
 * Self-contained mall retail showroom & workshop module:
 *  - Occupies Suite 101 (Floor 1, West Promenade right beside the Grand Main Entrance)
 *  - Features all 7 illuminated showroom display pedestals filled with live 3D hoverbikes:
 *      * Bay 01 (Hero Turntable): **Kestrel Dynamics — The Courier** (3,800 Aero, 360 Wh cargo variant)
 *      * Bay 02 (Expedition Plinth): **Ridgeline Works — The Pathfinder** (5,200 Aero, 38 mph / 240 m adventure step-up)
 *      * Bay 03 (Heavy Hauler Plinth): **Bastion Heavy — The Workhorse** (11,500 Aero, 64 mph / 640 Wh / 180 L flatbed hauler)
 *      * Bay 04 (Executive Plinth): **Aurelia Motors — The Envoy** (10,800 Aero, 68 mph / 420 Wh / 62% regen luxury commuter)
 *      * Bay 05 (Track Racer Plinth): **Velox Motorsport — The Redline** (13,400 Aero, 90 mph / 46.2 kg carbon track racer)
 *      * Bay 06 (Top-Tier Cruiser Plinth): **Meridian Grand — The Monarch** (42,000 Aero, 360 mph / 1,100 Wh flagship cruiser)
 *      * Bay 07 (Limited Edition Trophy Plinth): **Verona Atelier — The Zenith** (68,000 Aero, 380 mph / 1,200 Wh N° 01/50 hyperbike)
 *  - Interactive Sales & Workshop Counter + per-bay pedestal inspection ([E] or [Tab]+Click)
 *  - Grounded Purchase Delivery: Equip to empty Back slot, load into equipped bike's Cargo Mod slots,
 *    or crate-deliver directly to your Orbital Vault or Owned House Garage!
 */

import * as THREE from 'three';
import { economy, equipment, home, bike, player } from '../../../state.js';
import { openDevicePanel } from '../../../ui/cursorMode.js';
import { showToast, updateEconomyHud } from '../../../ui/hud.js';
import {
    HOVERBIKE_MODELS,
    createHoverbikeItem,
    computeHoverbikeStats,
    makeHoverbikeMesh,
    disposeHoverbikeMesh
} from '../../../vehicles/hoverbike.js';
import {
    initPlayerEquipment,
    addCarriedItem,
    getHoverbikeFreeCargoSlots
} from '../../../player/equipment.js';
import { depositItemToStorage, canFitInStorageTarget } from '../../../property/storageBoxes.js';
import { registerMallTenant } from './registry.js';

const WORKSHOP_SUITE = 101;

const DISPLAY_BAYS = [
    {
        bay: 1,
        kind: 'hero',
        ux: -24.4,
        uz: 17.0,
        modelId: 'kestrel_courier',
        shortLabel: 'Courier',
        accentHex: '#f97316',
        theme: 'orange',
        badgeText: 'Commercial Entry',
        tagline: 'Safety Orange & Charcoal Commercial Cargo Variant • 360 Wh Extended-Range Core',
        highlightLabel: 'CARGO MOD',
        highlightValue: '1 Slot • 45 L / 40 kg',
        rotY: 0.42,
        spin: true
    },
    {
        bay: 2,
        kind: 'side',
        ux: -20.8,
        uz: 20.65,
        modelId: 'ridgeline_pathfinder',
        shortLabel: 'Pathfinder',
        accentHex: '#84cc16',
        theme: 'lime',
        badgeText: 'Wilderness Adventure',
        tagline: 'Olive & Sand Armored Expedition Variant • High-Lift TrailCore Drive & Tall Rally Screen',
        highlightLabel: 'ALTITUDE / LIFT',
        highlightValue: '240 m • 13.5 m/s',
        rotY: -0.14,
        spin: false
    },
    {
        bay: 3,
        kind: 'side',
        ux: -24.4,
        uz: 20.65,
        modelId: 'bastion_workhorse',
        shortLabel: 'Workhorse',
        accentHex: '#eab308',
        theme: 'amber',
        badgeText: 'Mid-Tier Heavy Hauler',
        tagline: 'Gunmetal & Amber Heavy Freight Hauler • 64 mph ForgeThrust Drive, 640 Wh Vault & Flatbed Tow Rig',
        highlightLabel: 'FLATBED CARGO',
        highlightValue: '4 Slots • 180 L / 180 kg',
        rotY: -0.10,
        spin: false
    },
    {
        bay: 4,
        kind: 'side',
        ux: -28.0,
        uz: 20.65,
        modelId: 'aurelia_envoy',
        shortLabel: 'Envoy',
        accentHex: '#22d3ee',
        theme: 'cyan',
        badgeText: 'Mid-Tier Executive',
        tagline: 'Pearl White & Cyan Luxury Commuter • 68 mph SilkLift Drive, 260 m Ceiling & 62% Regen Braking',
        highlightLabel: 'AGILITY / REGEN',
        highlightValue: '2.30 rad/s • 62%',
        rotY: -0.06,
        spin: false
    },
    {
        bay: 5,
        kind: 'side',
        ux: -20.8,
        uz: 13.35,
        modelId: 'velox_redline',
        shortLabel: 'Redline',
        accentHex: '#ef4444',
        theme: 'crimson',
        badgeText: 'Mid-Tier Track Racer',
        tagline: 'Matte Black & Crimson Carbon Racer (#07) • 90 mph ApexJet Drive, MotoGP Winglets & Track Drift Tuning',
        highlightLabel: 'ACCEL / DRIFT',
        highlightValue: '19.5 m/s² • 2.8 Grip',
        rotY: 0.14,
        spin: false
    },
    {
        bay: 6,
        kind: 'side',
        ux: -24.4,
        uz: 13.35,
        modelId: 'meridian_monarch',
        shortLabel: 'Monarch',
        accentHex: '#60a5fa',
        theme: 'royal',
        badgeText: 'Top-Tier Cruiser',
        tagline: 'Navy & Silver Flagship Grand-Tourer • 360 mph Parallel Casimir Drive, 1,100 Wh Solid-State Vault & 74% Regen',
        highlightLabel: 'CEILING / BRAKE',
        highlightValue: '480 m • 52 m/s²',
        rotY: 0.10,
        spin: false
    },
    {
        bay: 7,
        kind: 'side',
        ux: -28.0,
        uz: 13.35,
        modelId: 'verona_zenith',
        shortLabel: 'Zenith',
        accentHex: '#d9ae46',
        theme: 'trophy',
        badgeText: 'Limited N° 01/50',
        tagline: 'Royal Purple & 24K Gold Trophy Hyperbike • 380 mph Singularity Drive, 1,200 Wh Gold-State Vault & 34 m/s² Launch',
        highlightLabel: 'LAUNCH / DRIFT',
        highlightValue: '34 m/s² • 2.6 Grip',
        rotY: 0.06,
        spin: false
    }
];

function getThemeClasses(theme) {
    if (theme === 'lime') {
        return {
            cardBorder: 'border-lime-400/45',
            pill: 'bg-lime-500/20 text-lime-200 border-lime-400/50',
            baySelected: 'bg-lime-500/25 border-lime-300 text-lime-100 shadow-sm cursor-pointer',
            buyGrad: 'from-lime-500 to-emerald-500 hover:from-lime-400 hover:to-emerald-400 shadow-lime-500/20',
            textAccent: 'text-lime-300',
            modText: 'text-lime-200/90'
        };
    }
    if (theme === 'amber') {
        return {
            cardBorder: 'border-amber-400/50',
            pill: 'bg-amber-500/25 text-amber-200 border-amber-400/55',
            baySelected: 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-sm cursor-pointer',
            buyGrad: 'from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 shadow-amber-500/20',
            textAccent: 'text-amber-300',
            modText: 'text-amber-200/90'
        };
    }
    if (theme === 'cyan') {
        return {
            cardBorder: 'border-cyan-400/50',
            pill: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/55',
            baySelected: 'bg-cyan-500/25 border-cyan-300 text-cyan-100 shadow-sm cursor-pointer',
            buyGrad: 'from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 shadow-cyan-500/20',
            textAccent: 'text-cyan-300',
            modText: 'text-cyan-200/90'
        };
    }
    if (theme === 'crimson') {
        return {
            cardBorder: 'border-rose-500/55',
            pill: 'bg-rose-500/25 text-rose-200 border-rose-400/60',
            baySelected: 'bg-rose-500/25 border-rose-300 text-rose-100 shadow-sm cursor-pointer',
            buyGrad: 'from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 shadow-rose-500/25',
            textAccent: 'text-rose-300',
            modText: 'text-rose-200/90'
        };
    }
    if (theme === 'royal') {
        return {
            cardBorder: 'border-blue-400/60',
            pill: 'bg-blue-500/25 text-blue-100 border-blue-400/65',
            baySelected: 'bg-blue-500/25 border-blue-300 text-blue-100 shadow-sm cursor-pointer',
            buyGrad: 'from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 shadow-blue-500/25',
            textAccent: 'text-blue-300',
            modText: 'text-blue-200/90'
        };
    }
    if (theme === 'trophy') {
        return {
            cardBorder: 'border-purple-400/65',
            pill: 'bg-purple-500/25 text-amber-200 border-amber-400/65',
            baySelected: 'bg-purple-500/30 border-amber-300 text-amber-100 shadow-sm cursor-pointer',
            buyGrad: 'from-purple-600 via-fuchsia-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 shadow-purple-500/30',
            textAccent: 'text-amber-300',
            modText: 'text-purple-200/90'
        };
    }
    return {
        cardBorder: 'border-orange-400/45',
        pill: 'bg-orange-500/25 text-orange-200 border-orange-400/50',
        baySelected: 'bg-orange-500/25 border-orange-300 text-orange-100 shadow-sm cursor-pointer',
        buyGrad: 'from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 shadow-orange-500/20',
        textAccent: 'text-orange-300',
        modText: 'text-orange-200/90'
    };
}

export function openHoverbikeWorkshopUI(initialModelId = 'kestrel_courier') {
    initPlayerEquipment();
    const occupiedBays = DISPLAY_BAYS.filter(b => Boolean(b.modelId));
    let selectedBay = occupiedBays.find(b => b.modelId === initialModelId) || occupiedBays[0];
    let bodyEl = null;

    const getDeliveryTargets = () => {
        const targets = [];
        if (home.storageLease) {
            targets.push({
                id: 'vault',
                kind: 'vault',
                label: `Orbital Vault (${home.storageLease.unitLabel})`
            });
        }
        for (const key of home.ownedBuildings) {
            const det = home.ownedHomeDetails.get(key);
            targets.push({
                id: `house:${key}`,
                kind: 'house',
                buildingKey: key,
                floors: det && det.label && det.label.includes('2-Story') ? 2 : 1,
                label: `${det ? det.label : 'Owned House'} Garage`
            });
        }
        return targets;
    };

    const handlePurchase = (mode, deliveryTarget = null) => {
        const model = HOVERBIKE_MODELS[selectedBay.modelId];
        if (!model) return;
        const price = model.price || 3800;

        if (economy.aero < price) {
            const short = (price - economy.aero).toLocaleString();
            showToast(`Insufficient funds — need ${short} more Aero`);
            render();
            return;
        }

        const freshBike = createHoverbikeItem(selectedBay.modelId);

        if (mode === 'back') {
            if (equipment.back) {
                showToast('Your Back slot is already occupied — store your current bike or deliver to storage!');
                return;
            }
            economy.aero -= price;
            updateEconomyHud();
            addCarriedItem(freshBike, { autoEquipBack: true });
            showToast(`Purchased & equipped ${freshBike.makeName} — ${freshBike.modelName}! Press [B] outside to place it down.`);
        } else if (mode === 'cargo') {
            if (!equipment.back || !bike.deployed || bike.cyl !== player.cylinder) {
                showToast('Place your hoverbike down ([B]) before loading a new hoverbike into its cargo slots!');
                render();
                return;
            }
            const cargo = getHoverbikeFreeCargoSlots(equipment.back);
            if (cargo.freeSlots <= 0) {
                showToast('No free cargo mod slots on your equipped hoverbike!');
                return;
            }
            economy.aero -= price;
            updateEconomyHud();
            addCarriedItem(freshBike, { loadToBikeCargo: true });
            showToast(`Purchased ${freshBike.makeName} — ${freshBike.modelName} and loaded into ${equipment.back.modelName} cargo!`);
        } else if (mode === 'deliver' && deliveryTarget) {
            if (!canFitInStorageTarget(deliveryTarget, freshBike)) {
                showToast(`${deliveryTarget.label} does not have enough weight capacity!`);
                return;
            }
            economy.aero -= price;
            updateEconomyHud();
            depositItemToStorage(deliveryTarget, freshBike);
            showToast(`Purchased ${freshBike.makeName} — ${freshBike.modelName}! Crated & delivered to ${deliveryTarget.label}.`);
        }

        render();
    };

    const render = () => {
        if (!bodyEl || !selectedBay) return;
        const model = HOVERBIKE_MODELS[selectedBay.modelId];
        const previewItem = createHoverbikeItem(selectedBay.modelId);
        const stats = computeHoverbikeStats(previewItem);
        const price = model.price || 3800;
        const canAfford = economy.aero >= price;
        const { nullDrive, shear, inertialDampener, battery, frame } = stats.parts;
        const builtInMod = stats.builtInMods[0] || null;
        const tc = getThemeClasses(selectedBay.theme);

        const backEmpty = !equipment.back;
        const bikeCargo = getHoverbikeFreeCargoSlots(equipment.back);
        const bikeDeployedHere = Boolean(equipment.back && bike.deployed && bike.cyl === player.cylinder);
        const deliveryTargets = getDeliveryTargets();
        const primaryDelivery = deliveryTargets[0] || null;
        const noModDesc = selectedBay.modelId === 'verona_zenith'
            ? 'Coachbuilt N° 01/50 Royal Purple & 24K Gold Trophy Hyperbike — zero cargo bags, featherweight 62.0 kg chassis engineered for sheer speed, agility & prestige.'
            : selectedBay.modelId === 'velox_redline'
                ? 'Stripped-down carbon track frame — zero cargo slots, ultra-lightweight 46.2 kg chassis built for pure speed & cornering.'
                : 'Pure Executive Commuter Frame — zero cargo slots, tuned for lightweight speed, comfort & efficiency.';

        const baysStrip = DISPLAY_BAYS.map(b => {
            const active = Boolean(b.modelId);
            const isSel = b.bay === selectedBay.bay;
            const bTc = getThemeClasses(b.theme);
            const cls = !active
                ? 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-default'
                : isSel
                    ? bTc.baySelected
                    : 'bg-slate-900/90 hover:bg-slate-800 border-slate-600/80 text-slate-200 cursor-pointer';

            return (
                `<button type="button" data-select-bay="${b.bay}" ${active ? '' : 'disabled'} class="rounded-lg px-1.5 py-1.5 text-center border transition ${cls}">` +
                    `<div class="text-[9px] font-bold uppercase">Bay 0${b.bay}</div>` +
                    `<div class="text-[10px] font-semibold truncate">${active ? b.shortLabel : 'Empty'}</div>` +
                `</button>`
            );
        }).join('');

        bodyEl.innerHTML =
            `<div class="space-y-3 max-h-[68vh] overflow-y-auto pr-1">` +
                `<div class="flex items-center justify-between text-[11px] mono bg-slate-950/70 rounded-lg px-3 py-1.5 border border-slate-700/60">` +
                    `<span class="text-slate-400">AERO CARD: <b class="text-emerald-300">${economy.aero.toLocaleString()} Aero</b></span>` +
                    `<span class="text-slate-400">SHOWROOM: <b class="text-sky-300">${occupiedBays.length} / 7 Display Bays</b></span>` +
                `</div>` +

                `<div class="bg-slate-900/70 rounded-xl p-2.5 border border-slate-700/70 space-y-1.5">` +
                    `<div class="flex items-center justify-between">` +
                        `<span class="text-[10px] font-bold uppercase tracking-wider text-slate-300">Select Showroom Bay</span>` +
                        `<span class="text-[10px] ${occupiedBays.length === 7 ? 'text-amber-300 font-semibold' : 'text-slate-400'}">${occupiedBays.length === 7 ? 'Full 7-Bay Collection Online' : `${7 - occupiedBays.length} Bays Reserved for Future Models`}</span>` +
                    `</div>` +
                    `<div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">${baysStrip}</div>` +
                `</div>` +

                `<div class="bg-slate-900/85 rounded-xl p-3.5 border ${tc.cardBorder} space-y-2.5">` +
                    `<div class="flex flex-wrap items-start justify-between gap-2">` +
                        `<div>` +
                            `<div class="flex items-center gap-2">` +
                                `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${tc.pill}">Bay 0${selectedBay.bay} • ${selectedBay.badgeText}</span>` +
                                `<span class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">${model.role}</span>` +
                            `</div>` +
                            `<div class="text-base font-extrabold text-white mt-1">${previewItem.makeName} — ${previewItem.modelName}</div>` +
                            `<div class="text-[11px] text-slate-300 mt-0.5">${selectedBay.tagline}</div>` +
                        `</div>` +
                        `<div class="text-right mono shrink-0">` +
                            `<div class="text-sm font-extrabold text-emerald-300">${price.toLocaleString()} Aero</div>` +
                            `<div class="text-[10px] text-slate-400">${stats.massKg} kg &bull; ${stats.volumeL} L</div>` +
                        `</div>` +
                    `</div>` +

                    `<div class="grid grid-cols-3 gap-2 text-[10px] mono bg-slate-950/70 rounded-lg p-2 border border-slate-800">` +
                        `<div><span class="text-slate-400">TOP SPEED</span><br><b class="text-sky-300">${stats.maxSpeedMph} mph</b></div>` +
                        `<div><span class="text-slate-400">BATTERY</span><br><b class="text-emerald-300">${stats.capacityWh} Wh (${stats.chargeRateW} W)</b></div>` +
                        `<div><span class="text-slate-400">${selectedBay.highlightLabel}</span><br><b class="${tc.textAccent}">${selectedBay.highlightValue}</b></div>` +
                    `</div>` +

                    `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">` +
                        `<div class="bg-slate-950/65 rounded-lg p-2 border ${nullDrive.tier > 1 ? 'border-sky-500/35' : 'border-slate-800'}">` +
                            `<div class="flex items-center justify-between"><span class="text-sky-300 font-bold uppercase">Null Drive</span><span class="mono text-slate-500">T${nullDrive.tier}</span></div>` +
                            `<div class="text-xs font-semibold text-white">${nullDrive.name}</div>` +
                            `<div class="mono text-slate-400 mt-0.5">SPD ${stats.maxSpeedMph} mph &bull; LIFT ${stats.liftSpeedMs} m/s &bull; MAX ${stats.maxAltitudeM} m</div>` +
                        `</div>` +
                        `<div class="bg-slate-950/65 rounded-lg p-2 border ${shear.tier > 1 ? 'border-cyan-500/35' : 'border-slate-800'}">` +
                            `<div class="flex items-center justify-between"><span class="text-cyan-300 font-bold uppercase">Shear</span><span class="mono text-slate-500">T${shear.tier}</span></div>` +
                            `<div class="text-xs font-semibold text-white">${shear.name}</div>` +
                            `<div class="mono text-slate-400 mt-0.5">TURN ${stats.turnRateRad.toFixed(2)} rad/s &bull; GRIP ${stats.grip.toFixed(1)}</div>` +
                        `</div>` +
                        `<div class="bg-slate-950/65 rounded-lg p-2 border ${inertialDampener.tier > 1 ? 'border-amber-500/35' : 'border-slate-800'}">` +
                            `<div class="flex items-center justify-between"><span class="text-amber-300 font-bold uppercase">Inertial Dampener</span><span class="mono text-slate-500">T${inertialDampener.tier}</span></div>` +
                            `<div class="text-xs font-semibold text-white">${inertialDampener.name}</div>` +
                            `<div class="mono text-slate-400 mt-0.5">BRAKE ${stats.brakeForceMs2} m/s² &bull; REGEN ${Math.round(stats.energyRecovery * 100)}%</div>` +
                        `</div>` +
                        `<div class="bg-slate-950/65 rounded-lg p-2 border border-emerald-500/35">` +
                            `<div class="flex items-center justify-between"><span class="text-emerald-300 font-bold uppercase">Battery</span><span class="mono text-slate-500">T${battery.tier}</span></div>` +
                            `<div class="text-xs font-semibold text-white">${battery.name}</div>` +
                            `<div class="mono text-emerald-200/90 mt-0.5">CAP ${stats.capacityWh} Wh &bull; CHG ${stats.chargeRateW} W</div>` +
                        `</div>` +
                        `<div class="sm:col-span-2 bg-slate-950/65 rounded-lg p-2 border ${tc.cardBorder}">` +
                            `<div class="flex items-center justify-between">` +
                                `<span class="${tc.textAccent} font-bold uppercase">Frame &amp; Configuration (T${frame.tier})</span>` +
                                `<span class="mono text-slate-400">${frame.massKg} kg &bull; ${frame.volumeL} L</span>` +
                            `</div>` +
                            `<div class="text-xs font-semibold text-white mt-0.5">${frame.name}</div>` +
                            (builtInMod
                                ? `<div class="text-[11px] ${tc.modText} mt-1"><b>${builtInMod.label}:</b> ${builtInMod.desc}</div>`
                                : `<div class="text-[11px] text-slate-400 mt-1">${noModDesc}</div>`) +
                        `</div>` +
                    `</div>` +

                    `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">` +
                        (backEmpty
                            ? `<button type="button" data-buy-back ${!canAfford ? 'disabled' : ''} class="py-2 rounded-xl text-xs font-bold transition ${
                                canAfford
                                    ? `bg-gradient-to-r ${tc.buyGrad} text-white shadow-md cursor-pointer`
                                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              }">${canAfford ? `Buy &amp; Equip to Back (${price.toLocaleString()} Aero)` : `Need ${price.toLocaleString()} Aero`}</button>`
                            : bikeCargo.freeSlots > 0
                                ? (bikeDeployedHere
                                    ? `<button type="button" data-buy-cargo ${!canAfford ? 'disabled' : ''} class="py-2 rounded-xl text-xs font-bold transition ${
                                        canAfford
                                            ? `bg-gradient-to-r ${tc.buyGrad} text-white shadow-md cursor-pointer`
                                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                      }">${canAfford ? `Load to ${equipment.back.modelName} Cargo (${bikeCargo.usedSlots}/${bikeCargo.maxSlots})` : `Need ${price.toLocaleString()} Aero`}</button>`
                                    : `<button type="button" disabled class="py-2 rounded-xl text-xs font-bold bg-slate-800 text-amber-200/80 border border-amber-400/35 cursor-not-allowed">Place ${equipment.back.modelName} ([B]) to Load Cargo</button>`)
                                : `<button type="button" disabled class="py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed">Back Slot Full (Store Bike First)</button>`) +
                        (primaryDelivery
                            ? `<button type="button" data-buy-deliver ${!canAfford ? 'disabled' : ''} class="py-2 rounded-xl text-xs font-bold transition ${
                                canAfford
                                    ? 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 border border-sky-400/45 cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              }">Deliver to ${primaryDelivery.label}</button>`
                            : `<button type="button" disabled class="py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed">No Storage Vault / House Garage</button>`) +
                    `</div>` +
                `</div>` +
            `</div>`;

        bodyEl.querySelectorAll('[data-select-bay]').forEach(btn => {
            btn.addEventListener('click', () => {
                const bayNum = Number(btn.getAttribute('data-select-bay'));
                const found = DISPLAY_BAYS.find(b => b.bay === bayNum && b.modelId);
                if (found) {
                    selectedBay = found;
                    render();
                }
            });
        });

        const buyBackBtn = bodyEl.querySelector('[data-buy-back]');
        if (buyBackBtn) buyBackBtn.addEventListener('click', () => handlePurchase('back'));
        const buyCargoBtn = bodyEl.querySelector('[data-buy-cargo]');
        if (buyCargoBtn) buyCargoBtn.addEventListener('click', () => handlePurchase('cargo'));
        const buyDeliverBtn = bodyEl.querySelector('[data-buy-deliver]');
        if (buyDeliverBtn && primaryDelivery) {
            buyDeliverBtn.addEventListener('click', () => handlePurchase('deliver', primaryDelivery));
        }
    };

    openDevicePanel({
        id: 'mall_hoverbike_workshop',
        title: 'Apex Grav-Craft Hoverbike Workshop',
        subtitle: 'Solstice Galleria • Suite 101 Showroom & Parts Counter',
        widthClass: 'max-w-xl',
        buildBody: (container) => {
            bodyEl = container;
            render();
        },
        onUpdate: () => {}
    });
}

registerMallTenant(WORKSHOP_SUITE, {
    id: 'hoverbike_workshop',
    name: 'Apex Grav-Craft Workshop',
    accentColor: '#f97316',

    build(B, ctx) {
        const { y0, innerH, xMin, xMax, zMin, zMax } = ctx;
        const cx = (xMin + xMax) * 0.5;
        const cz = (zMin + zMax) * 0.5;
        const w = xMax - xMin;
        const d = zMax - zMin;

        // 1. Sleek Dark-Slate Epoxy Showroom Floor Inlay & Safety-Orange Accent Runners
        B.addFloorSlab(cx, y0 + 0.018, cz, w - 0.12, d - 0.12, '#3b434f', 0.018, false);
        B.addBox(cx, y0 + 0.024, zMax - 0.55, w - 1.2, 0.014, 0.14, '#f97316', false);
        B.addBox(cx, y0 + 0.024, zMin + 0.55, w - 1.2, 0.014, 0.14, '#f97316', false);

        B.addBox(cx, y0 + 0.10, zMax - 0.06, w - 0.6, 3.6, 0.10, '#262d38', false);
        B.addBox(cx, y0 + 0.10, zMin + 0.06, w - 0.6, 3.6, 0.10, '#262d38', false);
        B.addBox(cx, y0 + 3.45, zMax - 0.12, w - 1.4, 0.14, 0.06, '#f97316', false);
        B.addBox(cx, y0 + 3.45, zMin + 0.12, w - 1.4, 0.14, 0.06, '#f97316', false);

        // 2. 7 Illuminated Showroom Display Pedestals (Bays 01–07)
        for (let i = 0; i < DISPLAY_BAYS.length; i++) {
            const bay = DISPLAY_BAYS[i];
            const isOccupied = Boolean(bay.modelId);
            const trimCol = isOccupied ? (bay.accentHex || '#f97316') : '#38bdf8';

            if (bay.kind === 'hero') {
                B.addCyl(bay.ux, y0, bay.uz, 1.48, 0.14, '#1e293b', true);
                B.addCyl(bay.ux, y0 + 0.14, bay.uz, 1.34, 0.12, '#475569', true);
                B.addCyl(bay.ux, y0 + 0.255, bay.uz, 1.24, 0.025, trimCol, false);
                B.addCyl(bay.ux, y0 + 0.272, bay.uz, 1.12, 0.018, '#334155', false);
                B.addLightPanel(bay.ux, y0 + innerH - 0.05, bay.uz, 2.4, 2.4);
            } else {
                B.addBox(bay.ux, y0, bay.uz, 2.68, 0.14, 1.42, '#1e293b', true, true);
                B.addBox(bay.ux, y0 + 0.14, bay.uz, 2.50, 0.10, 1.26, '#475569', true, true);
                B.addBox(bay.ux, y0 + 0.24, bay.uz, 2.40, 0.02, 1.16, trimCol, false);
                B.addBox(bay.ux, y0 + 0.255, bay.uz, 2.24, 0.018, 1.02, '#2d3542', false);

                const standZ = bay.uz > cz ? bay.uz - 0.88 : bay.uz + 0.88;
                B.addBox(bay.ux + 0.92, y0, standZ, 0.10, 0.92, 0.10, '#334155', false, true);
                B.addBox(bay.ux + 0.92, y0 + 0.92, standZ, 0.42, 0.24, 0.06, '#1e293b', false, true);
                B.addBox(bay.ux + 0.92, y0 + 0.94, standZ + (bay.uz > cz ? -0.035 : 0.035), 0.34, 0.16, 0.02, isOccupied ? trimCol : '#64748b', false);
                B.addLightPanel(bay.ux, y0 + innerH - 0.05, bay.uz, 1.8, 1.0);
            }
        }

        // 3. Rear North-West Sales & Workshop Service Counter
        const counterUX = -32.2;
        const counterUZ = 19.7;
        B.addCounter(counterUX, y0, counterUZ, 3.4, false, { baseColor: '#1e293b', topColor: '#cbd5e1' });
        B.addBox(counterUX + 0.50, y0 + 0.86, counterUZ, 0.06, 0.10, 3.3, '#f97316', false);
        B.addBox(counterUX + 0.08, y0 + 1.15, counterUZ - 0.65, 0.08, 0.46, 0.72, '#0f172a', false);
        B.addBox(counterUX + 0.03, y0 + 1.17, counterUZ - 0.65, 0.04, 0.36, 0.62, '#38bdf8', false);
        B.addBox(counterUX + 0.08, y0 + 1.15, counterUZ + 0.65, 0.08, 0.46, 0.72, '#0f172a', false);
        B.addBox(counterUX + 0.03, y0 + 1.17, counterUZ + 0.65, 0.04, 0.36, 0.62, '#f97316', false);
        B.addBox(xMin + 0.10, y0 + 2.35, counterUZ, 0.12, 1.15, 3.2, '#0f172a', false);
        B.addBox(xMin + 0.18, y0 + 2.55, counterUZ, 0.04, 0.22, 2.6, '#f97316', false);
        B.addBox(xMin + 0.18, y0 + 2.15, counterUZ, 0.04, 0.14, 2.1, '#38bdf8', false);

        // 4. Rear South-West Hoverbike Tuning & Service Workbench Bay
        const benchUX = -33.9;
        const benchUZ = 14.0;
        B.addBox(benchUX, y0, benchUZ, 1.1, 0.94, 3.2, '#334155', true, true);
        B.addBox(benchUX, y0 + 0.94, benchUZ, 1.16, 0.08, 3.26, '#8c6239', false);
        B.addBox(benchUX + 0.15, y0, benchUZ - 2.1, 0.72, 1.05, 0.85, '#ea580c', true, true);
        B.addBox(benchUX + 0.52, y0 + 0.22, benchUZ - 2.1, 0.04, 0.72, 0.70, '#1e293b', false);
        B.addBox(xMin + 0.08, y0 + 1.25, benchUZ, 0.08, 1.55, 3.1, '#1e293b', false, true);
        for (let k = -1; k <= 1; k++) {
            B.addCyl(xMin + 0.24, y0 + 1.72, benchUZ + k * 0.75, 0.14, 0.18, '#c47c47', false);
            B.addBox(xMin + 0.24, y0 + 2.25, benchUZ + k * 0.75, 0.18, 0.22, 0.42, '#475569', false, true);
        }

        // Gallery Entry & Rear Workshop Overhead Lighting
        B.addLightPanel(-20.4, y0 + innerH - 0.05, 17.0, 2.2, 2.4);
        B.addLightPanel(-31.8, y0 + innerH - 0.05, 19.7, 2.0, 3.0);
        B.addLightPanel(-31.8, y0 + innerH - 0.05, 14.0, 2.0, 2.8);
    },

    postBuild(grp, ctx) {
        const { B, y0 } = ctx;
        const displayedBikes = [];

        // 1. Spawn live 3D hovering display bikes on every occupied showroom pedestal (Bays 01–07)
        for (let i = 0; i < DISPLAY_BAYS.length; i++) {
            const bay = DISPLAY_BAYS[i];
            if (!bay.modelId) continue;

            const model = HOVERBIKE_MODELS[bay.modelId];
            if (!model) continue;

            const previewItem = createHoverbikeItem(bay.modelId);
            const previewStats = computeHoverbikeStats(previewItem);
            const bikeMesh = makeHoverbikeMesh(previewStats);

            const [bLx, bLz] = B.toLocal(bay.ux, bay.uz);
            const baseBikeY = y0 + (bay.kind === 'hero' ? 0.34 : 0.32);
            bikeMesh.position.set(bLx, baseBikeY, bLz);
            bikeMesh.rotation.y = bay.rotY != null ? bay.rotY : 0;
            grp.add(bikeMesh);

            displayedBikes.push({
                mesh: bikeMesh,
                baseY: baseBikeY,
                spin: Boolean(bay.spin),
                phase: i * 1.35
            });

            const fullName = `${previewItem.makeName} — ${previewItem.modelName}`;
            const priceText = (model.price || 0).toLocaleString();
            ctx.addInteractable(ctx.createShopInteractable({
                ux: bay.ux,
                y0,
                uz: bay.uz,
                label: `Inspect ${fullName} (Bay 0${bay.bay})`,
                prompt: `[E] / [Tab]+Click: Inspect & Buy ${fullName} (${priceText} Aero)`,
                radius: 3.1,
                maxClickDist: 7.5,
                hitSize: [2.5, 1.6, 1.45],
                hitOffsetY: 0.95,
                onInteract: () => openHoverbikeWorkshopUI(bay.modelId)
            }));
        }

        // 2. Animated Workshop Technician / Sales Specialist NPC behind the counter
        const clerk = ctx.createShopClerkNPC({
            uniformColor: '#1e293b',
            accentColor: '#f97316',
            pantsColor: '#111827'
        });
        const [cLx, cLz] = B.toLocal(-33.4, 19.7);
        clerk.position.set(cLx, y0, cLz);
        clerk.rotation.y = Math.PI * 0.5;
        grp.add(clerk);

        // 3. Register Counter Interactable (opens full multi-bay showroom catalog)
        ctx.addInteractable(ctx.createShopInteractable({
            ux: -32.2,
            y0,
            uz: 19.7,
            label: 'Apex Grav-Craft Workshop Counter',
            prompt: '[E] / [Tab]+Click: Apex Grav-Craft Hoverbike Workshop Catalog',
            radius: 3.4,
            maxClickDist: 7.0,
            hitSize: [1.4, 1.6, 3.4],
            hitOffsetY: 1.25,
            onInteract: () => openHoverbikeWorkshopUI('kestrel_courier')
        }));

        // 4. Gentle showroom hover, Bay 01 turntable rotation, pulsing Casimir rings & spinning copper Dampeners
        let animTime = 0;
        ctx.addUpdater((dt) => {
            animTime += dt;
            for (let i = 0; i < displayedBikes.length; i++) {
                const entry = displayedBikes[i];
                entry.mesh.position.y = entry.baseY + Math.sin(animTime * 2.4 + entry.phase) * 0.026;
                if (entry.spin) {
                    entry.mesh.rotation.y += dt * 0.22;
                }
                const ud = entry.mesh.userData;
                if (ud) {
                    const pulse = 0.85 + 0.25 * Math.sin(animTime * 3.2 + entry.phase);
                    if (ud.nullGlowMat) ud.nullGlowMat.emissiveIntensity = pulse;
                    if (ud.nullAuraMat) ud.nullAuraMat.opacity = 0.16 + 0.10 * pulse;
                    if (ud.dampenerCore) {
                        ud.dampenerCore.rotation.z += dt * 1.05;
                        ud.dampenerCore.rotation.x += dt * 0.45;
                    }
                }
            }
            if (clerk.userData && clerk.userData.head) {
                clerk.userData.head.rotation.y = Math.sin(animTime * 0.8) * 0.22;
            }
        });

        ctx.addOnUnload(() => {
            for (let i = 0; i < displayedBikes.length; i++) {
                disposeHoverbikeMesh(displayedBikes[i].mesh);
            }
        });
    }
});