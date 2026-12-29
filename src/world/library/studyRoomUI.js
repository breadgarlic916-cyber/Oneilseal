/**
 * File: src/world/library/studyRoomUI.js
 * Central Library — Interactive Multi-Part Study Hall Reader & Dedicated Assessment UI
 *
 * Designed for calm, uninterrupted study and scalable subject expansion:
 *  - Top Part Switcher (e.g., Part I: Design Pipeline, Part II: Spatial Craft, Part III: Typologies, Part IV: Toolkit)
 *  - Chapter tabs inside the active Part + a separate dedicated "Part Assessment" page at the end
 *  - ZERO quiz questions interrupting reading pages — lessons stay pure, visual, and actionable
 *  - Supports inline SVG architectural plates, metric reference tables, Do/Avoid design cards,
 *    glossary vocabulary, Island Three observation notes, and scored end-of-part assessments
 */

import { openDevicePanel } from '../../ui/cursorMode.js';
import {
    getStudyCourse,
    getAllCourseUnits,
    getCourseProgress,
    markUnitRead,
    savePartAssessmentScore
} from './studyRegistry.js';

export function openStudyCourseUI(courseId) {
    const course = getStudyCourse(courseId);
    if (!course) return;

    const parts = Array.isArray(course.parts) && course.parts.length
        ? course.parts
        : [{ id: 'main', label: 'Course', title: course.title, subtitle: course.subtitle, units: course.units || [] }];

    let activePartIdx = 0;
    let activeMode = 'unit'; // 'unit' | 'assessment'
    let activeUnitIdx = 0;
    let draftAnswers = {}; // { [qIdx]: optionIdx }
    let submitted = false;
    let rootEl = null;

    const resetAssessmentState = () => {
        draftAnswers = {};
        submitted = false;
    };

    const renderUnitBody = (unit) => {
        const sectionsHtml = (unit.sections || []).map(sec => (
            `<div class="bg-slate-950/75 rounded-xl px-4 py-3 border border-slate-800/90 space-y-1">` +
                `<div class="text-xs font-bold text-amber-200">${sec.heading}</div>` +
                `<p class="text-[11.5px] text-slate-200/95 leading-relaxed">${sec.body}</p>` +
            `</div>`
        )).join('');

        const tableHtml = unit.table && Array.isArray(unit.table.rows)
            ? `<div class="bg-slate-950/80 rounded-xl p-3 border border-slate-800 space-y-2">` +
                  (unit.table.caption
                      ? `<div class="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">${unit.table.caption}</div>`
                      : '') +
                  `<div class="overflow-x-auto">` +
                      `<table class="w-full text-left border-collapse text-[11px]">` +
                          `<thead><tr class="border-b border-slate-800 text-slate-400">` +
                              (unit.table.headers || []).map(h => `<th class="py-1.5 pr-3 font-bold">${h}</th>`).join('') +
                          `</tr></thead>` +
                          `<tbody class="divide-y divide-slate-800/70">` +
                              unit.table.rows.map(row => (
                                  `<tr>` +
                                      row.map((cell, ci) =>
                                          `<td class="py-1.5 pr-3 ${ci === 0 ? 'font-semibold text-slate-100' : 'text-slate-300'}">${cell}</td>`
                                      ).join('') +
                                  `</tr>`
                              )).join('') +
                          `</tbody>` +
                      `</table>` +
                  `</div>` +
              `</div>`
            : '';

        const doAvoidHtml = unit.doAvoid
            ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-2">` +
                  `<div class="bg-emerald-950/30 rounded-xl px-3.5 py-2.5 border border-emerald-500/35 space-y-0.5">` +
                      `<div class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">Do This</div>` +
                      `<p class="text-[11px] text-emerald-100/90 leading-relaxed">${unit.doAvoid.doText}</p>` +
                  `</div>` +
                  `<div class="bg-rose-950/30 rounded-xl px-3.5 py-2.5 border border-rose-500/35 space-y-0.5">` +
                      `<div class="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">Avoid This</div>` +
                      `<p class="text-[11px] text-rose-100/90 leading-relaxed">${unit.doAvoid.avoidText}</p>` +
                  `</div>` +
              `</div>`
            : '';

        const glossaryHtml = (unit.glossary && unit.glossary.length)
            ? `<div class="space-y-1.5">` +
                  `<div class="text-[10.5px] font-bold uppercase tracking-wider text-sky-300 px-0.5">Key Vocabulary</div>` +
                  `<div class="grid grid-cols-1 md:grid-cols-2 gap-1.5">` +
                      unit.glossary.map(g => (
                          `<div class="bg-slate-900/80 rounded-lg px-3 py-2 border border-slate-800">` +
                              `<span class="text-[11px] font-bold text-white">${g.term}: </span>` +
                              `<span class="text-[11px] text-slate-300">${g.def}</span>` +
                          `</div>`
                      )).join('') +
                  `</div>` +
              `</div>`
            : '';

        const habitatHtml = unit.habitatNote
            ? `<div class="bg-sky-950/35 rounded-xl px-3.5 py-2.5 border border-sky-500/35 space-y-0.5">` +
                  `<div class="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">Island Three Application</div>` +
                  `<p class="text-[11.5px] text-sky-100/90 leading-relaxed">${unit.habitatNote}</p>` +
              `</div>`
            : '';

        return (
            `<div class="flex items-baseline justify-between gap-2 flex-wrap px-0.5">` +
                `<div>` +
                    `<div class="text-base font-extrabold text-white">Chapter ${unit.number}: ${unit.title}</div>` +
                    `<div class="text-xs text-amber-300/90 font-medium">${unit.subtitle}</div>` +
                `</div>` +
                `<span class="text-[10.5px] font-mono text-slate-400">${unit.readTime || '4 min'}</span>` +
            `</div>` +
            `<div class="bg-amber-950/30 rounded-xl px-3.5 py-2.5 border border-amber-500/35">` +
                `<div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 mb-0.5">Why It Matters</div>` +
                `<p class="text-[11.5px] text-amber-100/95 leading-relaxed">${unit.whyItMatters}</p>` +
            `</div>` +
            (unit.diagramSvg ? `<div>${unit.diagramSvg}</div>` : '') +
            `<div class="space-y-2">${sectionsHtml}</div>` +
            tableHtml +
            doAvoidHtml +
            glossaryHtml +
            habitatHtml
        );
    };

    const renderAssessmentBody = (part, savedResult) => {
        const assess = part.assessment;
        const qs = assess.questions || [];
        const answeredCount = Object.keys(draftAnswers).length;

        let score = 0;
        if (submitted) {
            qs.forEach((q, qi) => {
                if (draftAnswers[qi] === q.correctIndex) score++;
            });
        }
        const passed = submitted && score >= Math.ceil(qs.length * 0.7);

        const bannerHtml = submitted
            ? `<div class="rounded-xl px-4 py-3 border flex items-center justify-between gap-3 flex-wrap ${
                  passed
                      ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-100'
                      : 'bg-amber-950/50 border-amber-400/60 text-amber-100'
              }">` +
                  `<div>` +
                      `<div class="text-sm font-extrabold">${passed ? 'Segment Assessment Passed ✓' : 'Review Explanations & Try Again'}</div>` +
                      `<div class="text-xs opacity-90">You scored ${score} / ${qs.length} on ${part.label} (${part.title}).</div>` +
                  `</div>` +
                  `<button type="button" data-assess-reset class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white cursor-pointer">Retake Assessment</button>` +
              `</div>`
            : `<div class="bg-slate-900/80 rounded-xl px-4 py-2.5 border border-slate-800 flex items-center justify-between gap-2 flex-wrap">` +
                  `<div>` +
                      `<div class="text-sm font-extrabold text-white">${assess.title}</div>` +
                      `<div class="text-[11px] text-slate-400">${assess.subtitle}</div>` +
                  `</div>` +
                  (savedResult
                      ? `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/50">Best Score: ${savedResult.score}/${savedResult.total}</span>`
                      : `<span class="text-[10.5px] font-mono text-slate-400">${qs.length} questions</span>`) +
              `</div>`;

        const questionsHtml = qs.map((q, qi) => {
            const picked = draftAnswers[qi];
            const optsHtml = q.options.map((opt, oi) => {
                let cls = 'bg-slate-950/80 hover:bg-slate-800 border-slate-800 text-slate-200';
                if (submitted) {
                    if (oi === q.correctIndex) {
                        cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                    } else if (oi === picked) {
                        cls = 'bg-rose-500/20 border-rose-400 text-rose-100';
                    } else {
                        cls = 'bg-slate-950/50 border-slate-800/60 text-slate-500';
                    }
                } else if (oi === picked) {
                    cls = 'bg-sky-500/25 border-sky-400 text-white';
                }
                return (
                    `<button type="button" data-q-idx="${qi}" data-opt-idx="${oi}" class="w-full text-left px-3 py-2 rounded-lg text-[11.5px] border transition cursor-pointer ${cls}">` +
                        `<span class="font-mono font-bold mr-2">${String.fromCharCode(65 + oi)}.</span>${opt}` +
                    `</button>`
                );
            }).join('');

            const expHtml = submitted
                ? `<div class="rounded-lg px-3 py-2 text-[11px] leading-relaxed border ${
                      picked === q.correctIndex
                          ? 'bg-emerald-950/45 border-emerald-500/45 text-emerald-100'
                          : 'bg-amber-950/45 border-amber-500/45 text-amber-100'
                  }">${picked === q.correctIndex ? '✓ ' : 'Explanation: '}${q.explanation}</div>`
                : '';

            return (
                `<div class="bg-slate-950/75 rounded-xl p-3.5 border border-slate-800 space-y-2">` +
                    `<div class="text-xs font-bold text-slate-100 leading-relaxed">` +
                        `<span class="text-amber-300 font-mono mr-1.5">Q${qi + 1}.</span>${q.question}` +
                    `</div>` +
                    `<div class="space-y-1.5">${optsHtml}</div>` +
                    expHtml +
                `</div>`
            );
        }).join('');

        const submitBarHtml = !submitted
            ? `<div class="flex items-center justify-between gap-2 pt-1">` +
                  `<span class="text-[11px] text-slate-400">Answered ${answeredCount} of ${qs.length}</span>` +
                  `<button type="button" data-assess-submit ${answeredCount < qs.length ? 'disabled' : ''} class="px-4 py-2 rounded-lg text-xs font-extrabold border transition ${
                      answeredCount < qs.length
                          ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-emerald-500/25 hover:bg-emerald-500/35 border-emerald-400 text-emerald-100 cursor-pointer'
                  }">Submit ${part.label} Assessment</button>` +
              `</div>`
            : '';

        return `${bannerHtml}<div class="space-y-2.5">${questionsHtml}</div>${submitBarHtml}`;
    };

    const render = () => {
        if (!rootEl) return;
        const part = parts[activePartIdx] || parts[0];
        const units = part.units || [];
        if (activeMode === 'unit' && units[activeUnitIdx]) {
            markUnitRead(course.id, units[activeUnitIdx].id);
        }

        const progress = getCourseProgress(course.id);
        const allUnits = getAllCourseUnits(course);
        const readCount = progress.read.filter(id => allUnits.some(u => u.id === id)).length;
        const assessableParts = parts.filter(p => p.assessment && p.assessment.questions?.length);
        const passedParts = assessableParts.filter(p => progress.assessments[p.id]?.passed).length;

        // 1. Top Part Switcher
        const partTabsHtml = parts.map((p, idx) => {
            const isAct = idx === activePartIdx;
            const pPassed = p.assessment && progress.assessments[p.id]?.passed;
            return (
                `<button type="button" data-part-idx="${idx}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                    isAct
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
                }">` +
                    `<span>${p.label}: ${p.title}</span>` +
                    (pPassed ? '<span class="text-emerald-300">✓</span>' : '') +
                `</button>`
            );
        }).join('');

        // 2. Chapter Pills + Separate Dedicated Assessment Tab at the end of the Part
        const unitPillsHtml = units.map((u, idx) => {
            const isAct = activeMode === 'unit' && idx === activeUnitIdx;
            const isRead = progress.read.includes(u.id);
            return (
                `<button type="button" data-unit-idx="${idx}" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition cursor-pointer ${
                    isAct
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : isRead
                            ? 'bg-slate-950/75 hover:bg-slate-800 border-slate-700 text-slate-200'
                            : 'bg-slate-950/60 hover:bg-slate-800 border-slate-800 text-slate-400'
                }">${u.number}. ${u.title}</button>`
            );
        }).join('');

        const assessPillHtml = part.assessment && part.assessment.questions?.length
            ? `<button type="button" data-open-assess class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border transition cursor-pointer ${
                  activeMode === 'assessment'
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-slate-950/80 hover:bg-slate-800 border-emerald-500/40 text-emerald-300'
              }">${part.label} Assessment${progress.assessments[part.id]?.passed ? ' ✓' : ''}</button>`
            : '';

        // 3. Body Content (Pure Reading Chapter OR Dedicated End-of-Part Assessment Page)
        const mainContentHtml = activeMode === 'assessment' && part.assessment
            ? renderAssessmentBody(part, progress.assessments[part.id])
            : renderUnitBody(units[activeUnitIdx]);

        // 4. Clean Footer Navigation
        let prevBtnHtml = '<span></span>';
        let nextBtnHtml = '<span></span>';
        if (activeMode === 'unit') {
            if (activeUnitIdx > 0) {
                const prev = units[activeUnitIdx - 1];
                prevBtnHtml = `<button type="button" data-nav-prev class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer">← Ch ${prev.number}: ${prev.title}</button>`;
            }
            if (activeUnitIdx < units.length - 1) {
                const nxt = units[activeUnitIdx + 1];
                nextBtnHtml = `<button type="button" data-nav-next class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-100 cursor-pointer">Next: Ch ${nxt.number} — ${nxt.title} →</button>`;
            } else if (part.assessment && part.assessment.questions?.length) {
                nextBtnHtml = `<button type="button" data-open-assess class="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400 text-emerald-100 cursor-pointer">Proceed to ${part.label} Assessment →</button>`;
            } else if (activePartIdx < parts.length - 1) {
                const nxtPart = parts[activePartIdx + 1];
                nextBtnHtml = `<button type="button" data-part-idx="${activePartIdx + 1}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-100 cursor-pointer">Continue to ${nxtPart.label}: ${nxtPart.title} →</button>`;
            }
        } else {
            const lastUnit = units[units.length - 1];
            if (lastUnit) {
                prevBtnHtml = `<button type="button" data-unit-idx="${units.length - 1}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer">← Back to Ch ${lastUnit.number}</button>`;
            }
            if (activePartIdx < parts.length - 1) {
                const nxtPart = parts[activePartIdx + 1];
                nextBtnHtml = `<button type="button" data-part-idx="${activePartIdx + 1}" class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-100 cursor-pointer">Continue to ${nxtPart.label}: ${nxtPart.title} →</button>`;
            }
        }

        rootEl.innerHTML =
            `<div class="space-y-3">` +
                `<div class="flex items-center justify-between gap-2 flex-wrap bg-slate-900/80 rounded-xl px-3.5 py-2 border border-slate-800">` +
                    `<div class="text-[11px] text-slate-300 leading-snug max-w-2xl">${course.overview}</div>` +
                    `<div class="flex items-center gap-1.5 shrink-0">` +
                        `<span class="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-sky-300">Read ${readCount}/${allUnits.length}</span>` +
                        `<span class="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-emerald-300">Tests ${passedParts}/${assessableParts.length}</span>` +
                    `</div>` +
                `</div>` +
                `<div class="flex flex-wrap items-center gap-1.5 bg-slate-950/75 rounded-xl p-2 border border-slate-800">${partTabsHtml}</div>` +
                `<div class="bg-slate-900/75 rounded-xl px-3 py-2 border border-slate-800 space-y-1.5">` +
                    `<div class="text-[11px] text-slate-400"><span class="font-bold text-slate-200">${part.label} — ${part.title}:</span> ${part.subtitle}</div>` +
                    `<div class="flex flex-wrap items-center gap-1.5">${unitPillsHtml}${assessPillHtml}</div>` +
                `</div>` +
                `<div class="space-y-3 max-h-[50vh] overflow-y-auto pr-1">${mainContentHtml}</div>` +
                `<div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">${prevBtnHtml}${nextBtnHtml}</div>` +
            `</div>`;

        // Bindings
        rootEl.querySelectorAll('[data-part-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                activePartIdx = Number(btn.getAttribute('data-part-idx'));
                activeMode = 'unit';
                activeUnitIdx = 0;
                resetAssessmentState();
                render();
            });
        });
        rootEl.querySelectorAll('[data-unit-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeMode = 'unit';
                activeUnitIdx = Number(btn.getAttribute('data-unit-idx'));
                render();
            });
        });
        rootEl.querySelectorAll('[data-open-assess]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeMode = 'assessment';
                resetAssessmentState();
                render();
            });
        });
        const prevBtn = rootEl.querySelector('[data-nav-prev]');
        if (prevBtn) prevBtn.addEventListener('click', () => { activeUnitIdx = Math.max(0, activeUnitIdx - 1); render(); });
        const nextBtn = rootEl.querySelector('[data-nav-next]');
        if (nextBtn) nextBtn.addEventListener('click', () => { activeUnitIdx = Math.min(units.length - 1, activeUnitIdx + 1); render(); });

        rootEl.querySelectorAll('[data-q-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (submitted) return;
                const qi = Number(btn.getAttribute('data-q-idx'));
                const oi = Number(btn.getAttribute('data-opt-idx'));
                draftAnswers[qi] = oi;
                render();
            });
        });

        const submitBtn = rootEl.querySelector('[data-assess-submit]');
        if (submitBtn) {
            submitBtn.addEventListener('click', () => {
                const qs = part.assessment?.questions || [];
                if (Object.keys(draftAnswers).length < qs.length) return;
                submitted = true;
                let score = 0;
                qs.forEach((q, qi) => { if (draftAnswers[qi] === q.correctIndex) score++; });
                savePartAssessmentScore(course.id, part.id, score, qs.length);
                render();
            });
        }

        const resetBtn = rootEl.querySelector('[data-assess-reset]');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                resetAssessmentState();
                render();
            });
        }
    };

    openDevicePanel({
        id: `library_study_${course.id}`,
        title: `Central Library • ${course.hallCode} — ${course.title}`,
        subtitle: course.subtitle,
        widthClass: 'max-w-4xl',
        buildBody: (container) => {
            rootEl = container;
            render();
        }
    });
}
