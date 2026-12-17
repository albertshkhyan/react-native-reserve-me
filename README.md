# ReserveMe

Restaurant owners build their dining room in a 3D editor, and guests book a specific table in it.

<p align="center">
  <img src="docs/media/hero.gif" width="320" alt="A restaurant room in the 3D editor changing theme, lighting and camera view" />
</p>

ReserveMe is a React Native app with three kinds of user. **Guests** search restaurants and book a table. **Owners** design their floor plan in 3D, publish the restaurant and run the evening from a live floor. A **super admin** sees every restaurant and account.

> **Status:** work in progress. There is no backend yet: accounts are fixtures, and data lives on the device (AsyncStorage). Everything in the tour below runs in the app today, and each step is an automated Maestro flow.

## Try it as each role

Debug builds show a **Dev sign-in** panel on the sign-in screen. Each button signs in as a fixture account with its own data.

| Button | Role | What you get |
|---|---|---|
| Continue as Guest | guest | The guest app: Home, Search, Reserved, Saved |
| Second Guest | guest | A second guest, to see that one guest can't take a table another holds |
| New Restaurant Owner | owner | No restaurants yet: a short intro, then "Create restaurant" and the 3D builder |
| Existing Restaurant Owner | owner | Three sample restaurants (Aurora Dining, Verde Cafe, Skyline Terrace), with sample bookings |
| Super Admin | super admin | Every restaurant with its owner, and every account |

Sample restaurants and bookings are marked **Sample data**. The panel and the mock accounts are left out of release builds.

## A tour of the app

<table>
<tr>
<td width="300"><img src="docs/media/01-roles.gif" width="280" alt="Signing in as the restaurant owner, then switching to the super admin" /></td>
<td>

### 1. One app, three roles
The existing owner signs in and lands on the overview for **Aurora Dining** (20 tables). They check the day's reservations, then switch account to the **super admin**, who sees all restaurants and the account list. Finally the super admin signs out, and the session continues as a guest.

</td>
</tr>
<tr>
<td><img src="docs/media/02-build-a-room.gif" width="280" alt="A new owner creates a restaurant and starts placing tables" /></td>
<td>

### 2. Build a room
A new owner goes through a three-step intro, names the restaurant and lands in an empty room. They add a round table and raise its chairs from 2 to 6; the app stops them at the table's maximum. Then they duplicate and rotate the table and drag it to a free spot.

</td>
</tr>
<tr>
<td><img src="docs/media/03-furniture-and-decor.gif" width="280" alt="Adding furniture and decor from the tray; a drop on top of another item is refused" /></td>
<td>

### 3. Furniture and decor
The owner adds plants, floor lamps, a sofa and a rug from the tray and changes the floor to marble. The table, chair, sofa, plant, rug and lamp are [Kenney](https://kenney.nl) CC0 models. A dragged item shows a ghost while it moves. Dropping an item on top of a table is refused: "Overlaps another item — not placed".

</td>
</tr>
<tr>
<td><img src="docs/media/04-looks-and-camera.gif" width="280" alt="Guest preview, then themes, lighting presets and camera views" /></td>
<td>

### 4. Looks and camera
**Guest preview** lowers the camera to a guest's eye level. Then the owner tries the Luxury theme, the Sunset and Romantic dinner lighting, and the Top view. There are 10 themes and 8 lighting presets. A theme only changes how the room looks: tables, capacity and bookings stay as they were, and [a test](src/features/layout-engine/__tests__/looks.test.ts) checks this for all 10 themes. Every change is one undo step.

</td>
</tr>
<tr>
<td><img src="docs/media/05-construction.gif" width="280" alt="Adding a door, the guest entrance, a window, a kitchen zone, a column and a partition" /></td>
<td>

### 5. Construction
The owner puts a door on the back wall and the guest entrance on the right wall. Then they add a window, mark a kitchen zone, place a column and a partition, and lower the ceiling to 2.8 m. Two rules have tests: furniture can't stand in a door's swing ([openings](src/features/layout-engine/__tests__/openings.test.ts)), and a bookable table can't go in a kitchen or restroom zone ([zones](src/features/layout-engine/__tests__/zones.test.ts)).

</td>
</tr>
<tr>
<td><img src="docs/media/06-select-group-measure.gif" width="280" alt="Selecting several items, grouping, duplicating and measuring a distance" /></td>
<td>

### 6. Select, group, measure
The owner selects everything in the room and groups it. A line-up that would stack items is refused ("Table 1: overlaps another item"). After ungrouping, they duplicate the selection, which takes the room from 3 tables to 6. They undo back to the saved plan and measure a distance in metres.

</td>
</tr>
<tr>
<td><img src="docs/media/07-publish-and-book.gif" width="280" alt="The owner publishes; a guest picks a table in 3D and books it; a second guest books a later time" /></td>
<td>

### 7. Publish, then book
The owner adds an address and publishes. A guest finds the restaurant and picks Table 3 on the 3D plan, which marks tables as free, VIP, yours, taken or the wrong size for the party. They hold the table while a countdown runs, then confirm. A second guest searches for two at 19:00 and gets "Fully booked at this time": the only table for two is booked until 20:45 (a 90-minute sitting plus 15 minutes to reset). The app offers other times, and 21:00 goes through.

</td>
</tr>
<tr>
<td><img src="docs/media/08-live-floor.gif" width="280" alt="The owner seats and completes a booking, then views the live view and a layout hint" /></td>
<td>

### 8. Live floor
On the night, the owner seats the first guests and completes their booking. The Live view highlights Table 3, shows the busiest half-hour ("Busiest at 19:00: 2 of 16 bookable seats booked") and lists the day's bookings per table. Back in the Design view, a layout hint suggests marking a table as accessible.

</td>
</tr>
</table>

<sub>Recorded on an Android emulator while Maestro flows did the tapping. Tap circles were drawn in afterwards at the points Maestro tapped. Waits are cut, and some steps are sped up, at most 2×.</sub>

## Builder V2: the same room in Unreal Engine

> **Status:** in progress on the `feature/v2-modern` branch, not merged. V1 above stays the default; V2 is a switch on the owner's overview.

The next builder keeps the floor plan, the rules and the controls in React Native and hands the drawing to Unreal Engine 5.9. On Android, Unreal runs inside the ReserveMe app as library modules in its own process, and the React Native sheet and toolbar sit over it in a transparent window. Touches on the room go to the engine; touches on the controls stay in React Native.

<table>
<tr>
<td width="300"><img src="docs/media/v2-olive-house.gif" width="280" alt="Orbiting and pinching a restaurant room drawn by Unreal Engine, then selecting a table and changing its top to white marble" /></td>
<td>

### Orbit, pinch, select, recolour
Olive House, a 48-item fixture, drawn by Unreal under the React Native overlay on an Android emulator. The owner orbits and pinches, frames the room, picks a table and gives it a white marble top. A move that would land on another table is refused by the host rules: "That would overlap T03".

</td>
</tr>
<tr>
<td><img src="docs/media/v2-selected-materials.png" width="280" alt="A selected round table with table top, chair seat and chair frame finishes in the bottom sheet" /></td>
<td>

### Finishes per item
Every catalog item has its own finishes: table tops in oak, walnut, ash or white marble, chair seats in linen, sage velvet or cane, and the chair frames. A change is one edit in the document, so it goes through the same undo history as a move.

</td>
</tr>
<tr>
<td><img src="docs/media/v2-aurora-dining.png" width="280" alt="Aurora Dining, a V1 sample restaurant with 20 tables, drawn by Unreal" /></td>
<td>

### V1 plans open as they are
Aurora Dining from the sample data, opened in V2 without touching the V1 layout: 107 items, every one drawn with its own mesh. Edits are journaled per venue and come back after the app is killed or the activity is recreated.

</td>
</tr>
<tr>
<td colspan="2">
<p align="center">
<img src="docs/media/v2-olive-house-bar.jpg" width="420" alt="Olive House at eye level: the bar with stools, pendant lamps and bentwood chairs" />
<img src="docs/media/v2-olive-house-windows.jpg" width="420" alt="Olive House at eye level: a round table in front of two arched windows" />
</p>

### Eye level
The same runtime on a Mac, at a guest's eye level: the fluted bar, globe pendants, bentwood chairs and arched windows. The camera presets (3D, plan, eye level) and the lighting are the engine's; the plan they draw is the same document V1 edits.

</td>
</tr>
<tr>
<td><img src="docs/media/v2-assets.png" width="280" alt="A contact sheet of V2 furniture, kitchen and structure meshes" /></td>
<td>

### Own assets
V2 draws its 99-item catalog from 84 meshes built by Blender scripts in this project: three levels of detail and collision for each, seat sockets on the tables, and no third-party models in the Unreal build. Structure such as columns, partitions and rails is drawn by the engine from the plan. The interim three.js engine on the V2 branch still uses the Kenney models credited below.

</td>
</tr>
</table>

<sub>Prototype captures, not a release. The GIF and the three phone stills are from a development build on an Android emulator (API 35, arm64); the two wide eye-level shots are from the macOS build of the same runtime, with its debug buttons cropped out. Nothing here has run on a physical phone yet, and no frame rates are claimed.</sub>

## What's interesting under the hood

- **3D on React Native 0.72 without a game engine.** The builder drives [three.js](https://threejs.org) 0.166 directly on `expo-gl`. React Three Fiber gave a blank canvas on this setup, so it was dropped. Gestures (orbit, pan, pinch, drag to place) go through Gesture Handler. Haptics give a tick on select, a light tap on placing and a warning when a move is refused.
- **A small GLB reader.** three's `GLTFLoader` needs `TextDecoder`, which Hermes on RN 0.72 doesn't have. [`render/glb.ts`](src/features/restaurant-builder/render/glb.ts) reads the furniture models instead, and refuses files it can't draw correctly ([tests](src/features/restaurant-builder/__tests__/glbModels.test.ts)). An object keeps its simple built-in shape until its model loads, or if the model fails.
- **A pure TypeScript layout engine** ([`layout-engine`](src/features/layout-engine)). The floor-plan document is in metres, immutable and versioned with migrations. Placement, collision, snapping, openings, zones, groups and undo history are plain functions, so they run in Jest without mocks.
- **A pure TypeScript booking engine** ([`booking`](src/features/booking), [tests](src/features/booking/__tests__/engine.test.ts)). A booking is a half-open time interval that includes the turnaround. Holds expire, idempotency keys stop double submits, and a booking moves through pending, confirmed, seated, completed, cancelled and no-show. When a slot is taken, the engine suggests other times. Bookings point to tables by stable ids, so moving a table never rewrites a booking.
- **V2 keeps the engine behind a protocol.** The host owns the document, the rules, undo history and saving; Unreal only renders, picks, handles gestures and previews a move. Messages between them are versioned, every edit carries a command id and the engine answers accepted or rejected, and the host checks the rules again before it commits. The same protocol drives an interim three.js engine, so the overlay and the rules can be tested without Unreal.
- **Roles pick screens; the data layer checks ownership.** [`access/guards.ts`](src/features/access) sends each role to its own area, and the mock repositories check ownership on every read and write. A real backend will need to enforce the same rules on the server.

## Stack

| | |
|---|---|
| App | React Native 0.72 (old architecture), TypeScript, Hermes |
| 3D | three.js 0.166 on expo-gl 13 (Expo modules, SDK 49), expo-asset, expo-file-system |
| 3D, V2 (in progress) | Unreal Engine 5.9 as Android library modules in the app, Blender asset pipeline; the V2 branch runs on Expo 57 / React Native 0.86 |
| Interaction | react-native-gesture-handler, Reanimated 3, expo-haptics |
| State and data | Redux Toolkit, RTK Query, redux-persist, AsyncStorage |
| Navigation | React Navigation 6 (stack + bottom tabs) |
| Forms | react-hook-form + yup |
| Tests | Jest, Testing Library, Maestro |

## Project layout

```
src/
  app/                 store, root reducer, navigation (chooses the area for the signed-in role)
  features/
    access/            roles, session user, guards (pure TS)
    session/           sign-in state, dev quick logins, mock accounts
    restaurants/       repositories + mock store (restaurants, layouts, reservations)
    layout-engine/     floor-plan document, geometry, placement, history, assets (pure TS)
    restaurant-builder/ 3D builder: SceneController (three.js), builder store, panels, GLB models
    booking/           availability, holds, lifecycle, insights (pure TS)
    guest-booking/     guest table picker, hold and confirm
    admin/             owner and super-admin screens, live floor
    home/ search/ profile/ auth/ googlePlace/   the guest app
assets/models/kenney/  furniture models (CC0) with licence and manifest
docs/                  specs, architecture and roadmaps
```

## Getting started

You need Node 16 or newer and the React Native 0.72 toolchain: [Android Studio and a JDK, or Xcode and CocoaPods](https://reactnative.dev/docs/0.72/environment-setup).

```bash
npm install            # also applies the fixes in patches/ (patch-package)
cp .env.example .env   # placeholders are enough for everything in the tour
```

Then start Metro and the app:

```bash
npm start
npm run android        # or: cd ios && pod install && cd .. && npm run ios
```

On an Android emulator, use the host GPU, for example `emulator -avd <your-avd> -gpu host`. Without it the emulator can fall back to software rendering, and the 3D builder becomes very slow.

Sign in with the **Dev sign-in** panel.

## Tests

```bash
npm test          # Jest: layout and booking engines, access rules, repositories, GLB reader
npm run tsc       # type check
npm run lint
```

The tour is also a set of [Maestro](https://maestro.dev) flows, kept with the project's run tooling in [`.claude/skills/run-reserveme/flows/admin-builder`](.claude/skills/run-reserveme/flows/admin-builder). With the Maestro CLI installed and an emulator running, they run in order from a fresh app. **`pm clear` wipes the app's local data.**

```bash
adb shell pm clear com.reserveme && adb shell am start -n com.reserveme/.MainActivity
ANDROID=1 .claude/skills/run-reserveme/flows/admin-builder/run.sh demo      # build a restaurant
ANDROID=1 .claude/skills/run-reserveme/flows/admin-builder/run.sh booking   # publish, book, live floor
```

Without `ANDROID=1`, the same flows run on the iOS simulator; see [`run-reserveme/SKILL.md`](.claude/skills/run-reserveme/SKILL.md).

## Docs

- [Product specification](docs/admin-builder/product-specification.md): roles, owner area, builder
- [Technical architecture](docs/admin-builder/technical-architecture.md)
- [Booking engine plan](docs/booking-engine/implementation-plan.md)
- [Living Restaurant roadmap](docs/living-restaurant/roadmap.md): the feature registry with evidence, what's next, and performance budgets. So far, performance has been measured only on the iOS simulator and an Android emulator.
- Builder V2: the architecture decisions, the engine protocol and the host contract are in `docs/builder-v2/` on the `feature/v2-modern` branch.

## Credits

Furniture models: [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit) by Kenney, CC0 1.0 ([licence](assets/models/kenney/License.txt)).

## License

[MIT](LICENSE)
