---
description: Working preferences and engineering constraints for the O'Neill Cylinder ("Island Three") workspace.
---

# Workspace Working Preferences

Follow these rules in every conversation working on this repository:

- **Strictly Scoped, Surgical Edits:** When asked to fix or change one specific thing (e.g., a gap between a stairway and a wall), touch **only** that exact geometry or logic. Do **not** redesign rooms, move unrelated structures, adjust lighting, or refactor unrelated code unless explicitly asked.
- **Verify Physical & Visual Logic First:** Changes are tested in first-person and inspected closely via screenshots. Before editing, trace exact coordinates and facing signs (`mirror`, `facing`) and check for grass clipping, z-fighting, door swings vs. stairs/furniture, hitbox clearances (`0.45 m` player radius), backwards furniture/desks, floating roads, and physical realism (e.g., sunlight in space, silence in vacuum, shuttles riding atop arm rails with rotation-synchronized timing).
- **No Broken Merges or Partial Clips:** Make clean, complete surgical edits. Before finishing, verify imports, matching braces, no duplicate blocks, and clean syntax (`node --check`).
- **Respect Modularity & Registries:** Keep new files lean (~150–300 lines soft cap), follow the established subfolder and compatibility-barrel structure, and use existing plug-in registries (`registerCityBlock`, `registerInteriorType`, `registerMallTenant`, `registerFrameModel`, etc.) rather than hardcoding into core coordinators.
- **Keep Dev Tools Behind `src/devMode.js`:** Never scatter hardcoded dev cheats, warps, or starting-balance overrides outside `DEV_MODE` / `DEV_CONFIG` in `src/devMode.js`.
- **Direct, Straightforward Communication:** Be concise, practical, and honest about trade-offs or uncertainties—no fluff.
