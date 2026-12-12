# Implementation roadmap

## Phase 1: foundations and first playable builder (this branch)

Done, on `feature/admin-builder`:

- Roles (`user`, `admin`, `superAdmin`), mock accounts, persistent sessions, a
  dev sign-in available only in debug builds, account switching, sign out.
- Repository interfaces for auth, restaurants, layouts and reservations, with
  mock implementations and per-account isolation.
- An owner area with five tabs and a raised Build button. A super-admin area
  with three tabs.
- Sample restaurants (20 / 12 / 25 tables), generated bookings relative to
  today, and a reset action.
- The layout engine: the document model, chairs, collision with a comfort-gap
  hint, snapping, undo history, versioned serialization, an availability
  helper, and templates.
- The 3D builder on expo-gl + three.js:
  - Orbit, pan and zoom; tap or drag-up placement.
  - Chair count, rotate, duplicate, delete.
  - Floor materials, day/night.
  - Undo/redo, autosave, guest preview.
- Tests: 34 unit tests (engine, guards, mock store, builder store). Maestro
  flows for the demo and the roles.

## Phase 2: make it trustworthy on devices

1. **Measure on a physical iPhone and an Android phone.** Record first frame,
   GPU time per frame and memory. Set targets only after that.
2. **Android on real hardware.** The debug build runs on an API 35 emulator and
   passes the demo and role flows; a phone and a release build are untested.
3. **Plan an Expo SDK upgrade.** The expo-gl libc++ fix is pinned with
   `patch-package` (`patches/expo-gl+13.0.1.patch`); an SDK whose expo-gl
   ships the fix would let that patch go. It changes dependencies, so it
   needs approval first.
4. **Automate pinch zoom** with Detox or an XCUITest, since Maestro cannot pinch.
5. **Fix the existing `App.test.tsx`** by mocking RNGH, so the whole suite is green.
6. **Accessibility pass on the builder:**
   - Add a list view of objects, with actions, for screen-reader users.
   - Check the contrast of the placement colours.

## Phase 3: a real backend

1. Implement `AuthRepository` against the real auth service. The server
   returns the role, and the client never decides it.
2. Implement `RestaurantRepository` and `LayoutRepository` against an API.
   - The server enforces ownership on every request.
   - Layouts are saved with a version number, so two devices cannot overwrite each other silently.
3. Connect `ReservationRepository` to real bookings. Show the table states from
   `availability.ts` in the builder, which is already written and tested.
4. Remove the sample-data fallback from release builds.

## Phase 4: richer building

- Multiple floors or areas (the document already holds `floors[]`).
- Walls, doors, windows and a bar counter as placeable structure.
- More assets: stools, booths, partitions, bar.
  - Either procedural, or commercially licensed glTF models recorded in the asset manifest.
- Box select and multi-select; align and distribute.
- Table groups for large parties, linked to booking rules.
- Snapshot images of the layout for the guest app's table picker.

## Phase 5: guest-facing

- Guests choose a table on a simplified floor plan when booking. Only tables
  marked `reservable` and free at that time are offered.
- Owner analytics, computed only from real bookings and never from generated data.

## Risks

| Risk | Mitigation |
|---|---|
| GPU cost on low-end Android | On-demand rendering and Lambert materials are already in place. Add a quality setting (render scale 0.5 and no glow) if measurements need it |
| expo-gl on future Xcode | Fix pinned with `patch-package`; plan an Expo SDK upgrade |
| Client-side role checks mistaken for security | Documented here and in the code. The backend phase must enforce them |
