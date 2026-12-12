# Living Restaurant 3D: audit and roadmap

Branch `feature/living-restaurant`, cut from `feature/booking-engine` (163cad0). That branch holds the owner-to-guest booking flow, verified end to end on the iOS simulator (20/20 Maestro segments, 2026-12-12).

This document is the plan and the feature registry for the "Living Restaurant 3D" spec. A row is marked **done** only when it has evidence: a test, a flow, a screenshot or a measurement.

## 1. Audit

### What exists

| System (spec §15) | Where it lives today | State |
|---|---|---|
| Layout Engine | `features/layout-engine` | Plain serialisable document (schema v2), meters. Floors (indoor / terrace / VIP), rectangular rooms, objects, table configs, combinations, placement and collision, snapping, undo history, layout hints |
| Asset Registry | `layout-engine/assets/registry.ts` | 8 assets: 4 tables, a sofa, a plant, a rug, a floor lamp. Stable ids, footprints, clearance, placement rules. No version, licence, LOD or animation metadata |
| Material Engine | `MATERIALS` (7 entries) + `render/models.ts` | Colour per material. Roughness and metalness are stored but not rendered (Lambert). Floor and wall material per room; `PlacedObject.material` exists, but nothing in the UI sets it |
| Rendering Engine | `render/SceneController.ts` | Imperative three.js 0.166 on expo-gl 13, renders on demand. Lambert only, no shadow maps, no point lights, glow discs for lamps, contact-shadow discs, rendered at 0.6× resolution |
| Camera Engine | `SceneController` rig | Orbit, pan, pinch zoom, eased transitions, framing the room, focus on an object, guest-preview pose, Reduce Motion |
| Interaction Engine | `restaurant-builder/ui/interaction.ts`, `Viewport.tsx` | Tap select, drag to move, drag from tray, ghost with valid / tight / invalid, haptics, read-only viewer mode |
| Environment Engine | `environment.timeOfDay` | Day or night only |
| Booking Engine | `features/booking` | Pure TypeScript: hours, availability, holds, lifecycle, insights |
| Live Operations | `admin/screens/LiveFloorScreen.tsx`, builder Live view | Table states from real bookings and table operations; seat, complete, block, clean |
| Analytics Engine | `booking/insights.ts` | Per-table occupancy and half-hour capacity from stored bookings |
| Construction, Animation, Character, Simulation, Navigation, AI Layout | none | Not started |

### Constraints that shape every phase

1. **GPU cost is the bottleneck, not JS.** On the iOS simulator, the first renderer used standard materials, shadow maps and point lights, and it took about 1.5 s of GPU time per frame. Today's cheap renderer takes 40–56 ms per frame on the simulator (`docs/admin-builder/technical-architecture.md`). These numbers come from a Mac GPU. **No phone has been measured.** PBR materials, real shadows, characters and particles all add GPU cost. None of them can be judged without a physical device.
2. **React Three Fiber gave a blank canvas** on this expo-gl setup and was removed. Keep driving three.js imperatively; don't re-add R3F without a working proof on this stack.
3. **Old architecture, RN 0.72.7, Expo SDK 49.** Native AR libraries and recent physics or navigation packages target newer React Native. Each one needs a compatibility check, plus your approval.
4. **Models are procedural primitives.** There is no GLB pipeline yet. `three/examples` GLTFLoader can read a GLB from an ArrayBuffer, and `expo-asset` and `expo-file-system` are already installed, so loading needs no new native dependency. What's missing is the assets and their licences.
5. **Persistence is local** (AsyncStorage, per device). Nothing in this spec changes that.

## 2. Rules carried into every phase

- Real data and simulation never mix. Real booking data drives operational states. Simulated guests, staff and traffic appear only in a clearly labelled Simulation mode. Every metric says whether it is actual, historical, simulated or AI-suggested.
- Themes and materials change looks only. They never touch tables, capacity or bookings.
- Hints are not compliance. Navigation, accessibility and congestion checks are labelled as hints.
- AI never writes published data. Generated layouts come with a preview, a validation report (the existing placement and collision checks) and an explicit apply step, and they land as one undoable change.
- No performance claim without a measurement on a named device.
- Assets must be CC0 or commercially licensed, with the licence recorded per asset.
- Every 3D view keeps a working non-3D alternative.

## 3. Roadmap

The phases follow spec §18. Each one ships independently and ends with tsc, lint, Jest, iOS Maestro flows, screenshots and a registry update.

### Phase 1: Visual Foundation (done on the simulator, no new dependencies)

- **Environment presets.** Morning, Lunch, Sunset, Romantic dinner, Rainy evening, Winter night, Grand opening and Special event, built from lighting only: sun angle and colour, sky, ambient light and lamp glow. Each is one undoable change. Day/night becomes a quick toggle between two presets, and old documents keep working.
- **Material presets.** Add stone, glass, fabric, leather and ceramic. Add a per-item finish picker in the Inspector, and a wall material picker in the Room panel.
- **Themes.** Japanese, Scandinavian, Italian, Luxury, Industrial, Armenian traditional, Mediterranean, Cyberpunk, Minimalist and Outdoor garden. Each theme sets the floor, walls, furniture finishes and an environment preset in one undoable step, with a live preview. Booking data is untouched, and tests check that.
- **Camera presets.** Isometric, Top-down and Orbit, plus the existing focus and framing. Transitions are eased and can be interrupted by any gesture; with Reduce Motion they are instant.
- **Placement animation.** Done in spec 1 (`163cad0`).
- **Asset pipeline groundwork.** Asset metadata gets a version, licence, attribution and an optional GLB source, and the registry validates them. A GLB loader and cache follow once there are licensed GLBs (decision D1).

### Phase 2: Advanced Construction

Rooms get wall segments with doors, windows and openings. Room kinds become zones (kitchen, bar, reception, restrooms, entrance). Columns, partitions, ceiling height, multi-select, group, mirror, alignment guides and a measuring tool also come here, along with wall cut-away while editing interiors. "Multiple floors" with stairs means levels with elevation. Today's "floors" are separate rooms, so this needs a schema v3 migration.

Phase 2 is built in steps. Each step ships with unit tests, a Maestro flow and a full iOS run before the next one starts.

| Step | Scope | Acceptance |
|---|---|---|
| 2A | Doors, windows, openings and the main entrance in the outer walls | Add, slide along a wall, move to another wall, resize, flip, delete; each is one undo step. Openings can't overlap each other or the wall ends. Furniture can't stand in a door's swing or its approach area, and the reason is shown. Walls are built around the openings; doors open with an animation (instant under Reduce Motion). Resizing a room is refused if an opening would no longer fit. Old documents load with no openings. Booking data is untouched. |
| 2B | Functional zones: kitchen, bar, reception, restrooms, entrance area | Zones are rectangles on the floor with a label. Reservable tables in a kitchen or restroom zone are refused. Zones never change table availability. |
| 2C | Columns, partitions and ceiling height | Columns and partitions collide like furniture. The ceiling height setting is limited to a sensible range. |
| 2D | Multi-select, group, mirror, alignment guides and a measuring tool | A group moves as one undo step. Guides show when edges or centres line up. The measuring tool shows the distance in meters and is labelled as a layout aid. |
| 2E | Levels with elevation and stairs (schema v3) | v2 documents migrate without loss. Tables keep their ids, so bookings still match. |
| 2F | Furniture library | Waits on D1. |

### Phase 3: Living Restaurant (needs D1, D2)

- A navigation grid built from the layout (walkable cells around the collision footprints), with A* and path smoothing. It's pure TypeScript and unit-tested. The same grid gives "blocked entrance", "unreachable table" and "narrow passage" hints, shown in the editor.
- A character engine: skinned GLB characters with an `AnimationMixer`, an interruptible state machine, and a cap on how many characters animate at once.
- Simulation mode: fictional guests and staff, clearly labelled, never written to bookings.

### Phase 4: Live Operations in 3D

The Live Floor in 3D: real table states (available, reserved, awaiting arrival, occupied, awaiting cleaning, blocked, maintenance), and action panels that reuse the existing repository calls. When a booking is seated, representative characters walk to the table; this visualises the event and doesn't claim to track real people.

### Phase 5: Immersive Guest Experience

First-person walkthrough and "View from your seat": camera moves to a chair's eye point and returns to booking. Availability still comes only from the booking engine. Previews carry a label saying they are a digital representation.

### Phase 6: Intelligence (needs D3)

- A time slider over the Live view.
- Historical utilisation across a date range.
- Simulated traffic and waiter routes on the navigation grid, labelled as simulated.
- AI Restaurant Architect: a structured layout generator that produces alternatives, validated by the existing placement checks, previewed and applied only with confirmation.

### Phase 7: Experimental (needs D1, D4)

3D food menu (owner-entered dish data only; nothing inferred from models), AR preview, and rain, snow and water effects.

## 4. Decisions needed

| # | Decision | Why it blocks | Proposal |
|---|---|---|---|
| D1 | Asset source for furniture and characters | Spec §17 rejects primitives as final assets; characters need rigged, animated GLBs | CC0 packs (e.g. Kenney, Quaternius), checked with assetseeker and optimised in Blender. Licences recorded per asset. Free, but it adds binary assets to the repo |
| D2 | Physical test devices | Spec §16 requires on-device measurement; simulator numbers say nothing about phones | One iPhone and one mid-range Android connected by cable for the performance probe |
| D3 | AI provider for the Architect | Needs a model API, a key on a backend (never in the app) and running cost | Rule-based generator first (no cost); an LLM front end later, behind a backend you choose |
| D4 | AR | Needs a native AR module; most target the new architecture or newer React Native | Investigate in Phase 7; no dependency until a compatible option is proven |

## 5. Performance budgets (to be measured, not claimed)

Budgets are set per device once the probe has run on real phones (D2). The probe in `Viewport.tsx` already logs first-frame JS time and GPU time per frame. Phase 1 adds draw calls and triangle count (`renderer.info`).

| Metric | Measured on simulator | Phone target | Status |
|---|---|---|---|
| GPU time per frame, Aurora Dining (20 tables) | median 56 ms (iOS sim) | set after D2 | not measured on device |
| Draw calls, triangles | not yet logged | set after D2 | Phase 1 adds the probe |
| Animated characters at once | n/a | set after D2 | Phase 3 |

## 6. Feature registry

\* Verified on the iOS simulator only. Lighting and material looks were judged by eye on simulator screenshots; no phone has been measured.

| Feature | Spec § | Phase | Status | Evidence |
|---|---|---|---|---|
| Placement scale-in animation | 1, 8 | 1 | done | `SceneController.stepGrowth`; flow 10 |
| Day / night | 7 | 1 | done (spec 1) | flow 06 |
| Environment presets (8, lighting only) | 7 | 1 | done* | `looks.test.ts`; flows 13–15 |
| Materials (21) + per-item finish + walls | 3 | 1 | done* | `looks.test.ts`; flow 15 |
| Themes (10), booking data untouched | 3 | 1 | done* | `looks.test.ts` (booking facts equal for all 10); flows 13, 15 |
| Camera presets (Free / Iso / Top) + framing to the visible area | 8 | 1 | done* | flows 13–15; simulator screenshots |
| Asset metadata (version, licence) | 2 | 1 | done | `looks.test.ts` |
| Render stats probe (draw calls, triangles) | 16 | 1 | done | `Builder perf` log line (`__DEV__`) |
| GLB loader + cache | 2, 16 | 1 | blocked on D1 | |
| Occupancy heatmap, capacity by time | 11 | 6 | done (spec 1) | flow 26 |
| Layout hints (not compliance) | 5 | 6 | done (spec 1) | flow 26 |
| Doors, double doors, windows, open passages, guest entrance (2A) | 1 | 2 | done* | `openings.test.ts` (12 tests); flow 16; simulator screenshots |
| Door opening animation | 1 | 2 | done* | `SceneController.stepDoors`; judged by eye |
| Functional zones: kitchen, bar, reception, restrooms, entrance area (2B) | 1 | 2 | done* | `zones.test.ts` (10 tests); flow 17; simulator screenshots |
| Columns, partitions (adjustable length), ceiling height 2.4–6 m (2C) | 1 | 2 | done* | `structures.test.ts` (9 tests); flow 18; simulator screenshots |
| Multi-select, groups, group move/turn/mirror/line-up/duplicate (2D) | 1 | 2 | done* | `selection.test.ts`; `builderStore.test.ts`; flow 19 |
| Alignment guides and object snapping (2D) | 1 | 2 | done* | `selection.test.ts`; flows 04, 10 (drags still pass); guides judged by eye: not yet |
| Measuring tool, labelled as a layout aid (2D) | 1 | 2 | done* | `selection.test.ts`; flow 19; simulator screenshot |
| Levels with stairs | 1 | 2 | not started | |
| Navigation grid + A* | 5 | 3 | not started | |
| Characters + state machine | 4 | 3 | blocked on D1 | |
| Simulation mode | 4 | 3 | not started | |
| 3D Live Floor | 6 | 4 | not started | |
| View from your seat | 9 | 5 | not started | |
| Time slider | 11 | 6 | not started | |
| AI Architect | 12 | 6 | blocked on D3 | |
| 3D food menu | 10 | 7 | blocked on D1 | |
| AR preview | 14 | 7 | blocked on D4 | |

## 7. Phase 1 notes

- The renderer stays Lambert, so roughness and metalness are stored but not drawn. Glass is see-through, and neon glows when the lamps are on. Lighting presets use near-neutral light colours: under Lambert shading the light colour multiplies into every material, so strongly tinted light turned marble brown on screen.
- **Framing.** The camera centres its image on the part of the screen that the top bars and the bottom panel leave visible, and fits the room into that area. When a panel changes height, the camera eases to the new area. Before this, a tall panel hid half the room in Top view. With the Style panel open, the visible area is only about a fifth of the screen height. Fitting a 20 m room into it needs the camera about 140 m away, so the Top preset may go up to 180 m (gestures stop at 70 m, and the far plane is 300 m).
- **Floor is tiled in 1 m squares.** With the camera farther back, the iOS simulator's GL stopped drawing one of the two room-sized floor triangles, so half the floor showed the sky colour. A/B tests ruled out the view offset and the sun position; the trigger was the camera distance. 2 m tiles still lost one triangle at the screen edge, and 1 m tiles (about 600 triangles for 15 × 20 m) fixed it in screenshots. It isn't known whether phones do the same. Walls are still single boxes; watch for the same fault on long walls.
- **Undo.** Themes and lighting presets are each one undo step. Day/night still works and clears any preset.
- **Not built in Phase 1:** custom colours, and real-time PBR material previews (these need a PBR renderer and a device budget, D2). There is still no GLB loader or cache (D1).

## 8. Phase 2 notes

- **2A, openings.** A room's outer walls carry doors, double doors, windows and open passages. They are stored per room as `openings` (optional, so older documents load with none and the schema stays v2). An unknown kind from a newer app is kept and drawn as a passage. Each opening sits at an offset from the middle of its wall, snapped to 0.1 m, and keeps 0.3 m of wall to the corners and to the next opening.
- Doors and passages keep a clear area inside the room: 1 m deep, or the leaf length if that is longer. Furniture can't be placed there, and a door can't be moved onto furniture; both show the reason. Rugs don't collide, so they may lie there. This is a layout aid, not an egress or accessibility rule.
- A room resize is refused if an opening would no longer fit. Openings keep their offset from the wall's middle, so a centred door stays centred.
- New openings go on the wall the camera faces across the room, so they appear in view. In Design view the selected door swings open (instantly under Reduce Motion); in Guest view the entrance stands open. Every inspector control (wall, position, width, hinge, entrance, delete) works without dragging.
- Not built in 2A: dragging a door along the walls in a Maestro flow (Maestro can't target a wall reliably; the drag shares its code path with the inspector's position control), custom room shapes, and inner walls (2C).
- **2B, zones.** Each room can have kitchen, bar, reception, restroom and entrance areas. They are stored per room as `zones` (optional; schema stays v2). Each is an axis-aligned rectangle, 1–20 m a side in 0.5 m steps, moved on the 0.25 m grid, inside the walls and not overlapping another zone. An unknown kind from a newer app is kept and drawn grey with no rules.
- Kitchen and restrooms are staff-only. A bookable table (chairs included) is refused there, with the reason. A kitchen can't be placed over a bookable table, and a table standing in one can't be made bookable. A staff table (not bookable) may stand in a kitchen. Bar, reception and entrance areas take tables.
- Zones never change a table's settings or availability (tested). A room resize that would leave a zone outside is refused.
- Zones are drawn as tinted floor areas with an outline. Their names are native labels laid over the 3D view and moved without re-rendering React. Labels show in every view, so guests see where the bar and restrooms are.
- Rebuilding the room or the zones now frees the old GPU geometry. Before 2A the room was rebuilt rarely; dragging a door rebuilds it every 0.1 m.
- Not built in 2B: rotated or non-rectangular zones, and hints such as "reception far from the entrance" (these need the navigation grid, Phase 3).
- **Found while verifying 2B:** flows 25 and 26 assumed the guest's 19:00 booking falls tomorrow, which only holds when the suite runs after 19:00. They now look at today first. Refusal and warning toasts stay 4 s (info stays 2.4 s): 2.4 s was short for reading a reason, and one run missed the "seats at most 6" toast.
- **2C, structure.** A new Structure tray holds a square column, a round column, a low partition (1.2 m) and a partition wall. They are ordinary placed items with new asset entries, so they move, rotate, duplicate, undo and save like furniture. Schema stays v2: the only new field is an optional `length` on a placed item.
- They collide like furniture: they can't overlap items, leave the room or stand in a door's clear area, and the reasons are the same. Like the room's walls, they never raise the "less than 0.6 m to walk" warning or a tight-gap layout hint (a divider beside a booth is the point of it).
- Partitions are 0.5–6 m long in 0.25 m steps, set in the inspector. They grow from the middle, and a length that would hit something or a wall is refused with the reason ("No room for 3 m here (overlaps another item)").
- The room panel's Ceiling stepper sets the wall height, 2.4–6 m in 0.2 m steps (the engine accepts 0.1 m). It is refused if a door or window would no longer fit, or if an item is taller than the ceiling. Columns and partition walls are drawn up to the ceiling and are rebuilt when it changes.
- Not built in 2C: partitions joined into L or T shapes (two pieces can be placed touching), curved walls, and a drawn ceiling (the ceiling height only sets the wall height). Full-height columns and partition walls are not cut away like the front walls, so they can hide items behind them in Iso view.
- **Found while verifying 2C:** flow 05 tapped the floor swatches without scrolling; they sat at the panel's fold and fell below it with the new Ceiling row. The flow now swipes inside the panel first. One run used a stale bundle (Metro missed the file changes after a watchman recrawl); the result was discarded. Flow 18 first assumed a new partition had room to grow. It lands beside the tables, so lengthening was correctly refused ("No room for 2.25 m here (overlaps another item)", seen on the simulator); the flow now shortens it first.
- **2D, several items.** "Select more" in the inspector makes taps add or remove items; "Select all in room" takes everything. Items can be grouped: a group is stored as an optional `groupId` on each item (schema stays v2; booking never reads it). Tapping a grouped item selects the group; tapping one of its items again picks that item alone.
- A selection of several items moves as one drag and one undo step. It can turn a quarter turn, mirror left to right, line up in a row or a column, space evenly, duplicate (copies get new table numbers and a new group) and delete (refused while a selected table has upcoming bookings). Each action is refused as a whole, naming the item and the reason, if anything would not fit.
- Dragging a single item shows alignment guides when one of its edges or its centre comes within 12 cm of another item's, and snaps onto it. Moves are no longer re-snapped to the 0.25 m grid when they are committed, so a guide-aligned position is kept.
- Measuring: the Measure button (Design view) turns taps into two floor points. The distance shows on a label in the view and in the panel, which says it is a layout aid, not a survey. Points snap to walls and item centres within 20 cm, otherwise to 5 cm. Measurements are never saved with the plan.
- Not built in 2D: alignment guides while dragging a group, mirroring front to back from the panel (the engine supports it), and box (lasso) selection. Guides are not covered by a Maestro flow (Maestro can't drag precisely enough to land near an edge); unit tests cover the snapping.
- **Found while verifying 2D:** one run lost flow 05's tap on the Lighting tray tab while the inspector was closing (the tray re-mounts then). It had passed in four earlier runs. Flow 05 now retries that tab tap, at most twice, until the lamp shows. The measuring line was drawn 4 cm wide and looked dashed at the 0.6 render scale; it is now 8 cm.
