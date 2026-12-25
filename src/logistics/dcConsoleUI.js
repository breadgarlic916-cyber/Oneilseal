/**
 * Shipping & Receiving Paperwork + Yard Management Console UI (YMS)
 *
 * Extracted from `dcOps.js` to keep DOM/modal presentation and 3D monitor raycasting
 * cleanly separated from the core logistics & paperwork simulation.
 */

import { player } from '../state.js';
import { registerClickableProvider, openDevicePanel, closeDevicePanel } from '../ui/cursorMode.js';

let openOpsDcId = null;
let terminalClickRegistered = false;

function statusBadge(st) {
    if (st === 'LOCKED_WORK') {
        return '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 border border-rose-400/40 text-[10px] font-bold">LOCKED • WORK</span>';
    }
    if (st === 'ASSIGNED') {
        return '<span class="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 border border-amber-400/40 text-[10px] font-bold">PAPERWORK / MOVE</span>';
    }
    if (st === 'READY_PULL') {
        return '<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 text-[10px] font-bold">GREEN • PULL</span>';
    }
    return '<span class="px-1.5 py-0.5 rounded bg-slate-700/70 text-slate-300 border border-slate-600 text-[10px] font-bold">OPEN BAY</span>';
}

export function closeDCConsoleIfOpen(dcId) {
    if (openOpsDcId === dcId) {
        closeDevicePanel(true);
    }
}

export function openDCConsolePanel(dc, ops, { advanceDockPallet, getOpenYardMoves, getYardDogStatuses }) {
    if (!dc || !ops) return;
    openOpsDcId = dc.id;

    let clerkPhaseEl = null;
    let clerkStepEl = null;
    let clerkBarEl = null;
    let clerkCountEl = null;
    let docksGridEl = null;
    let yardStatsEl = null;
    let logListEl = null;

    const syncUI = () => {
        const ck = ops.clerk;
        if (clerkPhaseEl) {
            clerkPhaseEl.textContent =
                ck.phase === 'IDLE' ? 'STANDBY' : ck.phase === 'AUDIT_INBOUND' ? 'INBOUND AUDIT' : 'BOL SIGN-OFF';
        }
        if (clerkStepEl) clerkStepEl.textContent = ck.stepLabel;
        if (clerkBarEl) clerkBarEl.style.width = `${Math.round(ck.progress)}%`;
        if (clerkCountEl) clerkCountEl.textContent = `${ck.completedBols} BOLs Processed`;

        if (docksGridEl) {
            docksGridEl.innerHTML = ops.docks.map((dk, idx) => {
                const tr = dk.trailerId ? ops.trailers.find(t => t.id === dk.trailerId) : null;
                const accent = dk.kind === 'INBOUND' ? 'text-sky-300' : 'text-amber-300';
                const detail = tr
                    ? `<div class="text-[11px] font-semibold text-white mt-1">${tr.id} &bull; ${tr.manifest.bolNumber}</div>
                       <div class="text-[10px] text-slate-300 truncate">${tr.manifest.cargoName} (${tr.manifest.weightTons}t)</div>
                       <div class="flex items-center justify-between text-[10px] mono text-slate-400 mt-1">
                         <span>Seal: ${tr.manifest.sealNumber}</span>
                         <span class="text-emerald-300">Pallets: ${tr.manifest.palletsDone}/${tr.manifest.palletTarget}</span>
                       </div>`
                    : `<div class="text-[11px] text-slate-500 mt-1">Awaiting next ${dk.kind.toLowerCase()} trailer...</div>`;
                const actionBtn = tr && tr.state === 'DOCK_WORKING'
                    ? `<button type="button" data-work-dock="${idx}" class="mt-2 w-full py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/40 text-[10px] font-bold text-sky-100 cursor-pointer transition">Log Pallet Complete (+1)</button>`
                    : '';
                return `<div class="bg-slate-900/75 rounded-xl p-2.5 border border-slate-700/60">
                    <div class="flex items-center justify-between gap-1">
                        <span class="text-xs font-bold ${accent}">${dk.code} <span class="text-[10px] text-slate-400 font-normal">${dk.kind === 'INBOUND' ? 'IN' : 'OUT'}</span></span>
                        ${statusBadge(dk.status)}
                    </div>
                    ${detail}
                    ${actionBtn}
                </div>`;
            }).join('');

            docksGridEl.querySelectorAll('[data-work-dock]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = Number(btn.getAttribute('data-work-dock'));
                    advanceDockPallet(ops, idx, 0);
                    syncUI();
                });
            });
        }

        if (yardStatsEl) {
            const occCount =
                ops.stalls.filter(s => s.trailerId).length +
                (dc.yardSlots ? dc.yardSlots.filter(s => s.occupied).length : 0);
            const waitCount = ops.trailers.filter(t => t.state === 'YARD_INBOUND').length;
            const dogs = getYardDogStatuses ? getYardDogStatuses(dc.id) : [];
            const dogSummary = dogs.length
                ? dogs.map(d => `<span class="text-cyan-200">${d.code}:</span> <span class="text-slate-300">${d.status}</span>`).join(' &bull; ')
                : '3 Yard Dogs Online';
            yardStatsEl.innerHTML =
                `<div class="w-full flex flex-wrap items-center justify-between gap-2">` +
                `<span>TRAILER YARD: <b class="text-white">${occCount}/16 Stalls</b></span>` +
                `<span>PENDING CHECK-IN: <b class="text-amber-300">${waitCount}</b></span>` +
                `<span>OPEN SHUNTS: <b class="text-emerald-300">${getOpenYardMoves(ops).length}</b></span>` +
                `</div>` +
                `<div class="w-full text-[10px] text-slate-400 border-t border-slate-800 pt-1 truncate">${dogSummary}</div>`;
        }

        if (logListEl) {
            logListEl.innerHTML = ops.logs.slice(0, 7).map(line =>
                `<div class="text-[10px] mono text-slate-300 leading-snug truncate">${line}</div>`
            ).join('');
        }
    };

    openDevicePanel({
        id: 'dc_paperwork',
        title: `${dc.name} • Paperwork & YMS`,
        subtitle: 'Shipping & Receiving Office — Live Bill of Lading Desk',
        widthClass: 'max-w-2xl',
        buildBody: (body) => {
            const clerkCard = document.createElement('div');
            clerkCard.className = 'bg-slate-900/80 rounded-xl p-3 border border-cyan-400/30 space-y-2';
            clerkCard.innerHTML =
                '<div class="flex items-center justify-between gap-2">' +
                '<div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>' +
                '<span class="text-xs font-bold text-cyan-200">NPC Logistics Clerk Desk</span></div>' +
                '<div class="flex items-center gap-2">' +
                '<span data-ck-phase class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40">STANDBY</span>' +
                '<span data-ck-cnt class="text-[10px] mono text-slate-400">0 BOLs</span>' +
                '</div></div>' +
                '<div data-ck-step class="text-xs text-slate-200 truncate">Monitoring gate...</div>' +
                '<div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">' +
                '<div data-ck-bar class="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-100" style="width:0%"></div>' +
                '</div>';
            clerkPhaseEl = clerkCard.querySelector('[data-ck-phase]');
            clerkStepEl = clerkCard.querySelector('[data-ck-step]');
            clerkBarEl = clerkCard.querySelector('[data-ck-bar]');
            clerkCountEl = clerkCard.querySelector('[data-ck-cnt]');
            body.appendChild(clerkCard);

            yardStatsEl = document.createElement('div');
            yardStatsEl.className =
                'flex flex-wrap items-center justify-between gap-2 text-[11px] mono bg-slate-950/60 rounded-lg px-3 py-1.5 border border-slate-700/60 text-slate-400';
            body.appendChild(yardStatsEl);

            docksGridEl = document.createElement('div');
            docksGridEl.className = 'grid grid-cols-1 sm:grid-cols-3 gap-2';
            body.appendChild(docksGridEl);

            const logWrap = document.createElement('div');
            logWrap.className = 'bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 space-y-1';
            logWrap.innerHTML =
                '<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Live BOL & Yard Audit Log</div><div data-logs class="space-y-0.5"></div>';
            logListEl = logWrap.querySelector('[data-logs]');
            body.appendChild(logWrap);
        },
        onUpdate: syncUI,
        onClose: () => {
            openOpsDcId = null;
        }
    });
}

/**
 * Register every loaded Paperwork Office computer monitor with Free Mouse Mode raycasting.
 */
export function initDCConsoleClickables(getAllOpsFn, onOpenDcFn) {
    if (terminalClickRegistered) return;
    terminalClickRegistered = true;

    registerClickableProvider(() => {
        const items = [];
        for (const ops of getAllOpsFn()) {
            if (ops.dc.cyl !== player.cylinder || !ops.intTerminalHit) continue;
            items.push({
                object3D: ops.intTerminalHit,
                label: 'BOL Paperwork & Yard Console',
                maxDist: 6.5,
                onClick: () => onOpenDcFn(ops.dc)
            });
        }
        return items;
    });
}