# Technical architecture

## Features and dependencies

```
access            pure TS: Role, SessionUser, AuthRepository, guards
  ▲      ▲
  │      └──────────────┐
session                 restaurants       repositories + mock store (AsyncStorage)
(redux slice, thunks,     ▲    │
 dev sign-in, auth repo)  │    ▼
  ▲                       │  layout-engine   pure TS: document model, geometry,
  │                       │    ▲             chairs, placement, snapping, history,
  │                       │    │             serialization, availability, templates,
admin ────────────────────┴────┤             asset registry
(owner + super-admin           │
 navigators and screens)  restaurant-builder
  │                         (SceneController on expo-gl + three, builder store,
  └────────────────────────▶ gestures, panels, BuilderScreen)
```

`access` and `layout-engine` import nothing from React Native, so they run in
Jest without mocks. `restaurants` depends on `access`, never on `session`,
which pulls in the `auth` UI. Cross-feature imports go through each feature's
`index.ts`, as the existing lint rule requires.

`src/app` changes are small:

- `rootReducer.ts` adds the persisted `session` slice.
- `navigation/index.tsx` chooses the area with `rootAreaFor(sessionUser, isAuthenticated)`.
- `SignInScreen.tsx` mounts `DevQuickLogin` only in `__DEV__`.

## Session and roles

- `session` slice: `{ user: SessionUser | null }`, persisted under `persist:session`.
- `signInWithAccount(email)` asks the `AuthRepository` for the account.
  - For a `user` it also sets the existing `auth` user, so the guest app runs unchanged.
  - Admins get no `auth` user.
- `signOut` clears both slices.
- `authRepository` is the mock in `__DEV__`. In release it is
  `UnavailableAuthRepository`, which refuses every sign-in. A real
  implementation should replace it, backed by a server that issues the role and
  enforces ownership.

## Data: repositories

Interfaces live in `restaurants/types.ts`:

| Interface | Methods |
|---|---|
| `RestaurantRepository` | `list(user)`, `get(user, id)`, `create(user, input)` |
| `LayoutRepository` | `load(user, restaurantId)`, `save(user, doc)` |
| `ReservationRepository` | `list(user, restaurantId, from, to)` |
| `MockDataAdmin` | `reset()` |

One `MockAdminStore` backs all four in development, through thin adapters.

- **Storage keys:** `rm.mock.v1.restaurants` holds the restaurant list. `rm.layout.v1.<restaurantId>` holds each layout as serialized JSON.
- **Ownership checks:** every method calls `canEditRestaurant`. It throws `ForbiddenError` ("You don't have access…") or `NotFoundError`.
- **Sample reservations** are not stored. They are generated per restaurant and day with mulberry32, seeded by a hash of `restaurantId:date`.

Replacing the mock means implementing these interfaces against an API. No
screen imports `MockAdminStore`.

## Layout engine

**Units and axes.** Meters are authoritative. x runs across the room, z along
it, y up. The room is centred on the origin. Rotation is in radians about y and
follows three.js `rotation.y`: `rotate(p, a) = { x: x·cos a + z·sin a, z: −x·sin a + z·cos a }`.

**Document.**

```
LayoutDocument { schemaVersion: 1, restaurantId, floors[], nextTableNumber, timeOfDay, updatedAt }
Floor          { id, name, room: { width, length, wallHeight, floorMaterial, wallMaterial }, objects[] }
PlacedObject   { id, assetId, position {x,z}, rotation, material?, table?: TableConfig }
TableConfig    { number, chairCount, minParty, maxParty, reservable }
```

Every operation is immutable and returns a new document:

- `addObject`, `moveObject`, `rotateObject`, `transformObject`
- `setChairCount`, `duplicateObject`, `deleteObject`
- `setFloorMaterial`, `setTimeOfDay`

Chairs are not stored as objects. They are derived from the table's shape and
`chairCount` (`chairsForTable`), so they can never drift from their table.

**Placement.** `checkPlacement(floor, candidate)` builds the candidate's shapes
(its footprint plus one circle per chair) and tests them against the room
bounds and every other object, using SAT for rectangles and circles. Results:

| Result | Condition |
|---|---|
| `invalid` | "Outside the room" or "Overlaps another item" |
| `warning` | Less than `COMFORT_GAP` (0.6 m) between items |
| `valid` | Neither of the above |

Rugs have `collides: false`. The comfort gap is a hint, not a compliance check.

**Snapping.** Positions snap to 0.25 m (`GRID_STEP`) and rotation to 15°.

**History.** `History<T>` holds full document snapshots, up to 100. Documents
are small and immutable, so a snapshot is cheap and undo is exact.

**Serialization.** `parseLayout` validates the shape, then runs `migrations[v]`
for each older version. It refuses documents newer than the app knows and drops
unknown asset ids instead of crashing. There are no migrations yet, because v1
is the first version.

## Builder runtime

```
BuilderScreen ─ loads restaurant + layout via repositories
   │
   ├─ builderStore (useSyncExternalStore)
   │    doc, floorId, selectedId, mode, canUndo/Redo, save state, feedback, panel …
   │    commit(doc) = one undo step + schedule autosave (1.2 s); dispose() flushes
   │
   ├─ BuilderInteraction  (plain class, no React)
   │    gesture + panel actions → validate → store.commit; haptics; notices
   │
   └─ Viewport
        GLView (expo-gl) ─▶ SceneController (three.js, imperative)
        RNGH gestures (runOnJS) ─▶ BuilderInteraction / SceneController camera
        store.subscribe ─▶ scene.setFloor / setSelected / setPreview / setTimeOfDay
```

- **No three.js objects live in persistent state.** The store holds plain
  documents. `SceneController` owns every mesh, and `setFloor` diffs the
  document against the meshes it has, using `modelKey`.
- **No React render per frame.** The render loop belongs to
  `SceneController`, and React never sees a frame.
  - Gesture moves update a ghost mesh directly.
  - Only the drop goes through `commit`, so a whole drag is **one undo step**.
  - Panels subscribe to narrow selectors.
- **Rendering is on demand.** A frame is drawn only while the camera is easing
  or after a change, plus 2 settle frames. An idle builder draws nothing.

### expo-gl findings (simulator, Xcode 27 / iOS 26.5)

These shaped the renderer and are worth knowing before changing it:

1. **`gl.flush()` must come before `gl.endFrameEXP()`.** Without it, nothing is presented.
2. **React Three Fiber rendered a blank canvas** in this setup even after
   fixes, probably a GL context swap. It was removed. three.js is driven
   directly by `SceneController`.
3. **GPU time is the bottleneck, not JS.** The first version used
   `MeshStandardMaterial`, shadow maps, 4× MSAA and point lights.
   - It took about 1.5 s of GPU time per frame.
   - When frames were queued back to back the view stayed blank, because the queue never drained.
   - Changes that fixed it:
     - `msaaSamples={0}`.
     - **No point lights.** Lamps are additive glow discs using a generated radial texture.
     - **No shadow maps.** Each object has a soft contact-shadow disc.
     - `MeshLambertMaterial` everywhere.
     - The GL view renders at **0.6× resolution** (`RENDER_SCALE`) and is scaled up.
     - `NeutralToneMapping`, because ACES washed out the light floors.
4. Maestro's `takeScreenshot` can capture stale GL content. Use `driver.sh ss` (simctl) for evidence.
5. expo-gl 13 does not implement `getParameter(36006)`. Avoid it in debug code.

### Measured performance (simulator and emulator only)

Measured with the `__DEV__` probe in `Viewport.tsx`.

- **First frame:** JS time from context creation to the first presented frame.
- **GPU per frame:** median and max of 10 frames, each forced to finish with a 1-pixel `readPixels`.

| Scene | First frame (JS) | GPU per frame |
|---|---|---|
| First version (Standard material, shadows, 8 point lights) | 5.4 s | ~1.5 s |
| After switching to Lambert only | 956 ms | – |
| Final, new restaurant with 2 tables | 81–271 ms | median 40–53 ms |
| Final, Aurora Dining (20 tables, 80 chairs) | 441 ms | median 56 ms, max 66 ms |

Android emulator (API 35, arm64, on the same Mac):

| Scene | GL mode | First frame (JS) | GPU per frame |
|---|---|---|---|
| New restaurant, 2–3 tables | software (`swangle`, the emulator's default here) | 2,918 ms | median 50 ms, max 114 ms |
| Aurora Dining | software | 7,635 ms | median 252 ms, max 404 ms (n=3) |
| New restaurant, 3 tables | host GPU (`-gpu host`) | 423 ms | median 2 ms, max 8 ms |
| Aurora Dining, two runs | host GPU | 172 ms and 1,918 ms | median 2 and 5 ms, max 4 and 17 ms |

These are **simulator and emulator numbers** on a Mac GPU. They show the
relative cost of scenes, not phone performance. Software GL is CPU-bound and
much slower, so always start the emulator with `-gpu host` before measuring.
First-frame time varied ~10× between two identical Aurora runs, so treat
single readings with care. **No physical device has been measured**, so no
frame-rate target is claimed. The next step is measuring on an iPhone and an
Android phone.

## Persistence

| What | Where |
|---|---|
| Session | redux-persist, `persist:session` |
| Restaurants | `rm.mock.v1.restaurants` |
| Layouts | `rm.layout.v1.<id>`, written by autosave, on leaving the builder, and by the save button |
| Intro seen | `rm.intro.v1.<userId>` |

`driver.sh fresh` wipes all four for testing.

## Build notes

- Expo SDK 49 modules in a bare app: `expo`, `expo-gl`, `expo-asset`,
  `expo-file-system`, `expo-haptics`. Versions match SDK 49's bundled set
  (`expo-gl ~13.0.1`, `expo-haptics ~12.4.0`).
- `three ^0.166.1`, `@types/three`.
- Native changes:
  - iOS: `Podfile` uses `use_expo_modules!`; `AppDelegate` subclasses `EXAppDelegateWrapper`.
  - Android: `MainActivity`, `MainApplication`, `settings.gradle`. Builds (debug, arm64) and runs on an API 35 emulator; Gradle fetches SDK 33, build-tools and NDK 23.1 on first build.
- **expo-gl and Xcode 26+:** `EXGLNativeContext.h` declares
  `std::set<const std::string>`, which the newer libc++ rejects.
  The fix is a one-line patch, `patches/expo-gl+13.0.1.patch`, applied by
  `patch-package` (dev dependency) from the `postinstall` script on every
  `npm install` / `npm ci`. `driver.sh setup` installs with `--ignore-scripts`,
  so it runs `npx patch-package` itself.
  - If expo-gl's version changes, the patch file is named for 13.0.1 and
    `patch-package` warns. Re-check whether the new version still needs it.
  - The lasting fix is an Expo SDK whose expo-gl ships the change, which
    needs a dependency decision.
- **React Native 0.72.7 with current tooling:** `patches/react-native+0.72.7.patch`
  points `boost.podspec` at archives.boost.io (the jfrog URL no longer serves
  the tarball) and removes the space in Yoga's `operator"" _pt` / `_percent`,
  which newer clang rejects under `-Werror`. Both were in place before this
  work as local fixes in the run skill; they are now committed the same way.

## Security notes

- Dev sign-in, the mock auth repository and account switching are reachable
  only through `__DEV__`-guarded `require`s and branches. Metro strips them from
  release bundles.
- Every role check on the client is UX only. Production authorization must
  happen on the backend, keyed by the authenticated user. Never trust the
  client's `role`.
- No real personal data is stored. Sample guests are generated labels.
