# Cozy workspace: cat cursor — acceptance & release checkpoint

2026-12-26 · owner request · baseline ffc286ea17fca61cd9ce515b34c91d86021bdb26

**Outcome:** In the Cozy home interface, a small original, shaded 2.5D black cat follows the desktop pointer with eased movement, turns left/right, walks/runs, pounces on click, sits, blinks and sleeps. The native pointer remains exact and visible. No external model, network call or dependency.

**Scope:** index.html, workspace.css, cat-cursor.js; focused test and existing CI/browser harness. Legacy Clarity, Office and Garden pages are unchanged. Task storage, drafts, backup v1, scene characters and all learning data are out of scope.

**Acceptance**
- Fine mouse with full motion: cat appears; movement and click animate; sleep stops the animation frame loop.
- No hit interception; native cursor remains visible. Hide on text entry/selection, dragging, keyboard, touch, reduced motion, focus pane, light/off motion, scroll, window blur or hidden page.
- Separate Cat/Off setting persists across reload; task and appearance keys untouched.
- No horizontal overflow or console errors; test desktop, 320/390px, existing tasks and import/export.

**Evidence:** Node syntax checks, 21 core checks + Daily Workflow regression tests, 10 additional season/workspace/world/PixelFX checks, and deterministic cat event/frame test passed in the local harness. Browser smoke added to CI but not run locally (Chromium executable absent). No actual device QA. PM/BA/Dev/QA checks done sequentially; no independent sign-off claimed. HOLD production until CI, preview and browser evidence pass. Rollback: revert this small isolated commit; UI preference key is harmless.
