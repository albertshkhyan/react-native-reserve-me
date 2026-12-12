# Product specification: owner area and 3D restaurant builder

## Roles

| Role | Who | Lands on | Can |
|---|---|---|---|
| `user` | Guests booking a table | Existing guest app (Home, Search, Reserved, Saved) | Everything the guest app already did |
| `admin` | A restaurant owner | Owner area (5 tabs) | See and edit **only restaurants they own** |
| `superAdmin` | Platform operator | Super-admin area (3 tabs) | See every restaurant and account |

Rules live in `src/features/access/guards.ts`: `rootAreaFor` picks the area,
`canEditRestaurant` allows the owner or a super admin. The mock repositories
enforce the same rules on every read and write. **In production this must be
enforced by the backend**; client checks only shape the UI.

## Development accounts (debug builds only)

The sign-in screen shows a small **Dev sign-in** panel in `__DEV__` only. It is
loaded with a `__DEV__`-guarded `require`, so release builds contain neither the
panel nor the mock repository.

| Button | Account | Starts with |
|---|---|---|
| Continue as Guest | guest@test.com | The existing guest app |
| New Restaurant Owner | new-admin@test.com | No restaurants: intro, then "Create restaurant" |
| Existing Restaurant Owner | admin@test.com | 3 sample restaurants |
| Super Admin | superadmin@test.com | All restaurants + accounts |

Sessions persist across app restarts (`persist:session`). Each account's data
is isolated: a new owner never sees the sample restaurants.

## Sample data

Owned by `admin@test.com`, marked **Sample data** wherever shown:

| Restaurant | Room | Tables |
|---|---|---|
| Aurora Dining | 15 × 20 m | 20 |
| Verde Cafe | 12 × 14 m | 12 |
| Skyline Terrace | 18 × 24 m | 25 |

Bookings are **generated** at read time for dates relative to today (seeded per
restaurant and day, so a day always shows the same list). Guests are labelled
"Sample guest NNN". New restaurants have no bookings, and say that guest booking
is not connected in this build. Nothing presents generated figures as real
revenue or real guests. **Reset mock data** (Management → Development) restores
the samples.

## Owner area

Tabs: **Overview · Restaurants · Build · Reservations · Management**. Build is a
raised amber button in the middle; it opens the 3D editor for the active
restaurant, or "Create restaurant" when there is none. The editor is a
full-screen stack route, so the tab bar is hidden while building.

- **Overview**: greeting, restaurant switcher chips, "Open floor plan", tables
  and seats (from the layout), bookings and guests today, next bookings.
- **Restaurants**: each owned restaurant with tables and seats; "New restaurant".
- **Reservations**: day chips from yesterday to six days ahead; time, guest
  label, table, party size and status.
- **Management**: account, sign out; in debug builds, account switching and
  reset mock data.
- **Create restaurant**: name, cuisine, hours, room width and length (6–30 m and
  6–40 m, default 15 × 20), start from an empty room or a 6-table starter.
- **Intro**: three short steps, shown once per new owner, skippable.

Super admin: **All restaurants** (with owner email), **Accounts**, **Manage**.

## 3D builder

| Capability | Behaviour |
|---|---|
| Room | Floor, 1 m grid, walls 3 m high; walls facing the camera drop to a low stub so the room stays visible |
| Camera | One finger orbits; two fingers pan; pinch zooms; framing fits the whole room on open |
| Inventory | Tables (round, large round, square, long), Seating (sofa), Decor (plant, rug), Lighting (floor lamp). Tap to add at a free spot, or drag up from the tray into the room |
| Chairs | Generated around each table from its shape; − / + changes the count within what fits (round small: up to 6) |
| Edit | Select by tap; drag the selected object to move; rotate left/right in 15° steps; duplicate; delete |
| Snapping | Positions snap to 0.25 m, rotation to 15° |
| Feedback | Green: fine. Amber: "Less than 0.6 m to walk between items". Red: outside the room or overlapping. A red drop is refused with a notice and a warning haptic |
| Room panel | Floor material: light oak, dark walnut, marble, concrete, terracotta |
| Day / night | Lighting and sky change; lamps glow at night |
| Undo / redo | Every change is one step, including a whole drag |
| Save | Autosaves 1.2 s after the last change, saves on leaving; badge shows Saved / Unsaved / Saving / Error; manual save button |
| Guest preview | Lower camera, editing hidden; tap a table to see its card (number, seats, whether it can be booked); "Return to editing" keeps everything and restores the exact view the owner was editing from |

The 0.6 m gap is a **layout hint, not a building-code, fire-safety or
accessibility check**, and the UI never says otherwise.

## First playable demo: acceptance status

Verified on the iOS simulator (iPhone 17 Pro, iOS 26.5) and an Android 15
emulator (API 35, arm64, host GPU), with the same Maestro flows in
`.claude/skills/run-reserveme/flows/admin-builder/` and a screenshot after
every step. Each row below holds on both platforms.

| # | Step | Status |
|---|---|---|
| 1 | New owner signs in, enters the owner area, creates a restaurant | Verified |
| 2 | Empty 15 × 20 m room; rotate and zoom | Orbit verified; pinch zoom implemented, **not automated** (Maestro cannot pinch) |
| 3 | Open inventory, add a round table; chairs placed automatically | Verified (tap and drag-up) |
| 4 | Chairs 2 → 6 | Verified; a 7th is refused with a notice |
| 5 | Duplicate, rotate, reposition, snapping, collision feedback | Verified; overlapping drop refused |
| 6 | Plants and decor, floor material, day/night | Verified |
| 7 | Undo / redo | Verified |
| 8 | Save, relaunch, layout restored | Verified (tables, seats, decor, floor and night mode restored) |
| 9 | Guest preview and back without losing work | Verified |

No physical phone has been tested yet.
