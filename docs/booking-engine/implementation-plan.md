# Booking Engine 2.0 — implementation plan

Branch `feature/booking-engine`, cut from `main` at 6c7853b (admin builder merged, PR #4).
Status columns are updated as work lands; "done" needs a test or a simulator run to point at.

## 1. Audit: what exists

| Area | Exists | Reuse |
|---|---|---|
| Roles + mock auth | `features/access`, `features/session` (4 mock accounts, dev-only quick login) | Keep. Add a second mock guest for the double-booking check. |
| Restaurants | `features/restaurants`: `Restaurant {name, cuisine, hours{open,close}, isSample}`; `MockAdminStore` on AsyncStorage; owner checks in the store | Extend into a versioned model; keep the repository seam (`restaurants/index.ts`). |
| Layout | `features/layout-engine`: schema v1 document, immutable object ids, table config (`number, chairCount, minParty, maxParty, reservable`), placement/collision, history, `availableTables` | Keep. Schema v2 adds table attributes and combinations. |
| Builder | `features/restaurant-builder`: imperative three.js `SceneController`, `builderStore` (undo, autosave), inspector, guest preview | Keep. Reuse the viewport read-only for guests and the live floor. |
| Reservations | `sampleReservationsForDay` regenerated on every read from table order; statuses `confirmed/seated/cancelled` | Replace with persisted, table-id-seeded sample days and a real lifecycle. |
| Guest app | Home and Search read faker / `data.json` through an RTK Query mock base query; Reserved tab is a placeholder | Replace the data source with the shared repositories; keep the visual language (yellow `#F8C102`, Roboto, rounded cards). |

## 2. Defects found (Phase 1)

| # | Defect | Where |
|---|---|---|
| D1 | A failed restaurant load renders the empty "Build your first restaurant" state | `OverviewScreen` ignores `AdminContext.error` |
| D2 | Reservation load failures become `[]` ("No bookings") | `OverviewScreen`, `ReservationsScreen` (`.catch(() => set([]))`) |
| D3 | Refresh failure wipes previously loaded data (no stale state) | `AdminContext.refresh` |
| D4 | Sample bookings depend on table order and the live layout; moving/deleting a table rewrites history | `sampleReservations.ts`, `listReservations` |
| D5 | Unknown assets are silently dropped on load (and the next save deletes them for good) | `parseLayout` |
| D6 | Room size limits live only in the create form | `CreateRestaurantScreen` |
| D7 | A failed autosave keeps edits only in memory; closing the builder loses them | `builderStore`, `BuilderScreen.leave` |
| D8 | App backgrounding does not flush the builder | `BuilderScreen` |

## 3. Domain model changes

- **Restaurant v2** (`restaurants/model.ts`): `status: draft | published | archived`, `description`, `address`, `phone`, `email`, `timeZone` (IANA), `weeklyHours` (7 days × shifts, split shifts allowed), `specialDays` (closed or special shifts per date), `booking` (`durationMin`, `bufferMin`, `minNoticeMin`, `maxAdvanceDays`, `slotIntervalMin`), `schemaVersion: 2`. v1 records migrate: `hours{open,close}` → same shift every day; samples → `published`; owner-created → `draft`.
- **Layout schema v2**: `TableConfig` gains `name?`, `category`, `vip`, `accessible`, `availability: available | unavailable | maintenance`; `Floor.kind: indoor | terrace | vip`; document-level `combinations[]` (owner-defined table groups with their own party range). v1 → v2 migration fills defaults; `minParty` becomes ceil(chairs / 2), which v1 always left at 1 because there was no UI to set it.
- **Reservation v2** (`booking/types.ts`): `status: pending | confirmed | seated | completed | cancelled | noShow`, `source: sample | guest | walkIn | owner`, `tableIds` (immutable object ids) plus a `tables` snapshot (id, number, label, seats at booking time), `bufferMin`, `guestId?`, `idempotencyKey?`, `history[]` (status, at, by).
- **Hold**: `id, restaurantId, tableIds, date, start, durationMin, partySize, guestId, expiresAt, idempotencyKey`.
- **Table operations state** (live floor, not layout): `blocked` and `needsCleaning` per table id.

## 4. Booking engine (pure TypeScript, `features/booking`)

- Half-open intervals `[start, end + buffer)`; two bookings overlap iff `a.start < b.end && b.start < a.end`; adjacent bookings (end == start) do not overlap.
- Availability input: restaurant status, local timezone, weekly + special hours, notice and advance window, party size vs table/combination range, `reservable`, `availability`, live-floor blocks, existing reservations (not cancelled / no-show / completed-early), unexpired holds, duration + buffer.
- Ranking: smallest seat surplus first, single tables before combinations, then table number.
- Atomicity: every mutation runs inside a per-restaurant `async-mutex` and re-checks availability before writing. Idempotency keys map to the created hold/reservation. This is local, single-process safety only — not multi-device concurrency; the backend must enforce the same rules transactionally.
- Injectable `Clock` (`now(): Date`) everywhere; tests use a fixed clock.
- Status machine: `pending → confirmed | cancelled`; `confirmed → seated | cancelled | noShow`; `seated → completed`; terminal: `completed, cancelled, noShow`. Real reservations change only through these calls. Sample reservations show a status derived from simulated time and are labelled sample everywhere.

## 5. Repository changes

- `RestaurantRepository`: + `update`, `setStatus` (publish / unpublish / archive), `remove` (refused with future real bookings), `readiness`.
- `LayoutRepository.save`: validates room size and objects inside the room; refuses removing a table, or shrinking it below a party, that has a future real booking.
- `ReservationRepository`: `list`, `findTables`, `createHold`, `confirmHold`, `create` (owner / walk-in), `reschedule`, `assignTables`, `seat`, `complete`, `cancel`, `markNoShow`, `setTableOps`, `subscribe`.
- `GuestRepository` (new): `listPublished`, `getPublished` (restaurant + layout, no owner data), `search` (party, date, time → restaurants with availability), `tableStates` (available / reserved / unavailable only — never guest details), `createHold`, `confirmHold`, `listMine`, `cancelMine`.

## 6. Data migrations

| Key | From | To |
|---|---|---|
| `rm.mock.v1.restaurants` | v1 restaurants | `rm.mock.v2.restaurants` (v1 key left in place, unused) |
| `rm.layout.v1.<id>` | schema 1 | schema 2 on load (migration in `serialization.ts`) |
| (none) | generated on read | `rm.bookings.v1.<restaurantId>`: reservations, holds, generated sample days, idempotency map, table ops |

## 7. UI changes

- Owner: state-aware Overview and Reservations (loading / success / empty / error / refreshing / stale + retry); reservation actions; restaurant settings (details, weekly hours, split shifts, special days, booking rules, rooms, publish / archive / delete); extended table inspector; Live Floor; readiness checklist and setup missions.
- Guest: Home and Search from published restaurants; slot picker (party, date, time); restaurant details; table selection by 3D plan or list (best-table default); hold countdown; confirmation; Reserved tab with own bookings.

## 8. Tests

Unit (Jest, `@jest/globals`): failed loads, account isolation, unauthorized access, publication rules, historical stability, layout migrations, missing-asset recovery, party capacity validation, weekly and special hours, overlap, adjacency, hold expiry, duplicate confirmation, idempotency, table removal with future bookings, cancellation frees the table, status transitions, persistence across restarts.
Simulator (Maestro): owner creates → hours → tables → publish → guest searches → selects table → confirms → owner sees it → seats → completes; second guest refused for an overlapping slot.

## 9. Risks

- Hermes `Intl` time-zone support on RN 0.72: verify on device; fall back to device time zone with a visible note if missing.
- AsyncStorage is the persistence; it is per device. Owner and guest share data only because both accounts run on the same device in this build.
- The 3D guest view runs on expo-gl 13; the accessible list must stay fully usable without it.
- Photos: no image picker is installed and adding one is a native dependency — needs approval; not built.

## 10. Acceptance criteria

- No screen shows an empty state for a failed load; every failure offers retry and keeps the last good data.
- Editing or deleting tables never changes an existing reservation's table snapshot.
- Two holds or reservations can never overlap on a table (engine tests); a second guest is refused in the simulator.
- A guest booking made on the guest account appears in the owner's Reservations and Live Floor after switching accounts, and the owner can seat and complete it.
- Draft and archived restaurants never appear in guest discovery.

## 11. Status

| Phase | State | Evidence |
|---|---|---|
| 1. Error handling and data integrity | done | Unit tests (`restaurants`, `booking`, `layout-engine`); D1–D8 fixed |
| 2. Settings and table inspector | done | iOS flow `20-owner-publish` |
| 3. Booking engine | done | `booking/__tests__` (overlap, holds, idempotency, lifecycle) |
| 4. Guest app on real data | done | iOS flows `22-guest-book`, `24-second-guest` (overlap refused, 21:00 booked) |
| 5. Live Floor and reservation actions | done | iOS flow `25-owner-seat-complete` |
| 6. Builder views and setup missions | done | See below; iOS flow `26-owner-live-view` |

Phase 6 in the builder:

- **Design / Live / Guest** switch in the tool row. Only Design edits; Live and Guest are read-only and only inspect tables.
- **Live view**: one day's stored bookings (today, up to 13 days ahead). Table discs on the plan get stronger the more of the day's opening hours they are booked; a strip shows booked guests per half hour against bookable seats, with the busiest half hour named; a table list is the non-3D fallback. Cancelled and no-show bookings do not count. Sample restaurants are labelled as generated demo data. Nothing is projected and no revenue is shown.
- **Next step** card in Design view: the first unfinished item of the same readiness checklist that gates publishing. Tables jump to the Items tray; the rest open Settings.
- **Layout hints** in the Room panel: tight gaps around tables (chairs included), no accessible table, nothing bookable for two, tables closed to booking. Labelled "Layout hints only. Not a building-code, fire-safety or accessibility check."
- **Placement**: a newly placed item scales in with a small landing overshoot (0.26 s); instant with Reduce Motion. First load, room switches and model rebuilds do not animate.

Not verified on this branch: Android, and Hermes `Intl` time zones on a physical device.
