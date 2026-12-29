/**
 * File: src/world/library/studyRegistry.js
 * Central Library — Extensible Study Hall Curriculum Registry & Progress Persistence
 *
 * Supports structured multi-part courses with dedicated end-of-part assessment pages
 * (never interrupting reading chapters), saving read chapters and segment test scores
 * cleanly to localStorage.
 */

const PROGRESS_STORAGE_KEY = 'island_three_study_progress_v2';
const courseRegistry = new Map();

/**
 * Register a study course for a Library Study Hall.
 * Course shape:
 *   {
 *     id, hallCode, title, subtitle, discipline, accent, overview,
 *     parts: [
 *       {
 *         id, label, title, subtitle,
 *         units: [{ id, number, title, subtitle, readTime, whyItMatters, diagramSvg, sections, table, doAvoid, glossary, habitatNote }],
 *         assessment?: { title, subtitle, questions: [{ question, options, correctIndex, explanation }] }
 *       }
 *     ]
 *   }
 */
export function registerStudyCourse(course) {
    if (!course || !course.id) return;
    courseRegistry.set(course.id, course);
}

export function getStudyCourse(courseId) {
    return courseRegistry.get(courseId) || null;
}

export function listStudyCourses() {
    return Array.from(courseRegistry.values());
}

export function getAllCourseUnits(course) {
    if (!course) return [];
    if (Array.isArray(course.parts)) {
        return course.parts.flatMap(p => p.units || []);
    }
    return Array.isArray(course.units) ? course.units : [];
}

function loadAllProgress() {
    if (typeof localStorage === 'undefined') return {};
    try {
        const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function saveAllProgress(data) {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
    } catch {
        // Ignore storage quota errors in restricted environments
    }
}

export function getCourseProgress(courseId) {
    const all = loadAllProgress();
    const entry = all[courseId] || {};
    return {
        read: Array.isArray(entry.read) ? entry.read : [],
        assessments: entry.assessments && typeof entry.assessments === 'object' ? entry.assessments : {}
    };
}

export function markUnitRead(courseId, unitId) {
    if (!courseId || !unitId) return;
    const all = loadAllProgress();
    const cur = all[courseId] || { read: [], assessments: {} };
    if (!Array.isArray(cur.read)) cur.read = [];
    if (!cur.read.includes(unitId)) cur.read.push(unitId);
    all[courseId] = cur;
    saveAllProgress(all);
}

export function savePartAssessmentScore(courseId, partId, score, total) {
    if (!courseId || !partId) return;
    const all = loadAllProgress();
    const cur = all[courseId] || { read: [], assessments: {} };
    if (!cur.assessments || typeof cur.assessments !== 'object') cur.assessments = {};
    const prev = cur.assessments[partId];
    const best = prev && typeof prev.score === 'number' ? Math.max(prev.score, score) : score;
    cur.assessments[partId] = {
        score: best,
        lastScore: score,
        total,
        passed: best >= Math.ceil(total * 0.7)
    };
    all[courseId] = cur;
    saveAllProgress(all);
}
