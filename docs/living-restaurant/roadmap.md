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
| Walls, doors, windows, zones | 1 | 2 | not started | |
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
