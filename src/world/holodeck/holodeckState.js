/**
 * File: src/world/holodeck/holodeckState.js
 * Shared runtime state & plug-in course registry for the Sensory Deprivation Pod Holodeck.
 */

const holodeckCourses = new Map();

export const holodeck = {
    active: false,
    courseId: null,
    stageIdx: 0,
    scene: null,
    stageGroup: null,
    colliders: [],
    triggers: [],
    disposables: [],
    stageController: null, // optional per-stage interactive hooks (e.g. live lighting layer toggle)

    // Flat Cartesian first-person avatar inside the Holodeck (Y-up, meters)
    player: {
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        yaw: 0,
        pitch: 0,
        onGround: true
    },

    // Saved O'Neill Cylinder player state restored verbatim on course exit
    savedWorldState: null,

    // Active dialogue & trigger state
    dialogueIdx: 0,
    firedTriggers: new Set(),
    flashAlpha: 0
};

/**
 * Register a walkable Holodeck course selectable inside the Sensory Deprivation Pod.
 */
export function registerHolodeckCourse(course) {
    if (!course || !course.id) return;
    holodeckCourses.set(course.id, course);
}

export function getHolodeckCourse(courseId) {
    return holodeckCourses.get(courseId) || null;
}

export function listHolodeckCourses() {
    return Array.from(holodeckCourses.values());
}
