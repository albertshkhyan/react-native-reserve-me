# Project audit: before the admin builder

State of `main` at `1a0b15b`, read before any admin or builder code was written.

## Stack

| Area | What `main` uses |
|---|---|
| App | Bare React Native 0.72.7 (old architecture, Hermes), React 18.2 |
| Navigation | React Navigation 6: native stack + bottom tabs, custom dark tab bar |
| State | Redux Toolkit 1.9 + RTK Query, `redux-persist` on AsyncStorage (key `auth`) |
| Gestures / motion | react-native-gesture-handler 2.x, Reanimated 3 |
| Graphics | react-native-svg 14; no 3D, no GL |
| Expo | Not installed |
| Tests | Jest (RN preset), one test: `__tests__/App.test.tsx` |
| Lint | `@react-native-community` + `react-native/no-inline-styles: error` + `no-restricted-imports: @features/*/*` |

## Structure

`src/` is split into `app/` (navigation, store, theme), shared `ui/`,
`components/`, `hooks/`, `utils/`, `libs/`, and **feature folders** under
`src/features/` (`auth`, `home`, `search`, `profile`, `googlePlace`). Features
expose a root `index.ts`; the lint rule forbids importing a feature's internals
from another feature.

## Guest experience (kept as it was)

- **Sign in / sign up** call a real backend (`API_BASE_URL` in `.env`). With the
  placeholder `.env` they fail; development used the run skill's seeded login.
- **Home** and **Search** use `mockBaseQuery`: generated places with a 1.5 s delay.
- **Profile** and **Google Places** call real services.
- Auth state is `{ user, token, … }` in the persisted `auth` slice. A user is
  "logged in" when that slice holds a user.

## What was missing for the requested product

- **No concept of role.** Every signed-in person is a guest; there is no owner
  or administrator, no ownership of restaurants, and no route guarding.
- **No restaurant data model.** The guest app's places are search results, not
  restaurants that someone owns and edits.
- **No 3D or GL stack.** Rendering a floor plan required a GL context, which
  meant adding Expo modules to a bare app.
- **No layout model.** Tables, chairs, collision, snapping, undo and persistence
  all had to be built.

## Problems found (not caused by this work)

- `__tests__/App.test.tsx` fails on `main`: the RNGH TurboModule is not mocked.
  It still fails, unchanged, on this branch.
- `npx eslint src` reports errors in `features/home`, `features/search`,
  `features/auth` and `app/navigation/tabs` (inline styles, React-in-scope
  warnings). They are left alone so unrelated code is not rewritten.
- **Xcode 26+ libc++** rejects `std::set<const std::string>` in expo-gl 13
  (`EXGLNativeContext.h`). The run skill's `driver.sh setup` patches the file in
  `node_modules` (Patch 3). A plain `npm install` brings the error back; see
  [technical-architecture.md](technical-architecture.md#build-notes).
- `ios/Podfile.lock` had an uncommitted change before this work. It is kept in
  `git stash` (`stash@{0}`) and is not part of this branch.

## Decisions taken from the audit

1. **Expo modules + `expo-gl` + `three`**, driven imperatively. React Three
   Fiber was tried first and rendered a blank canvas on this setup, so it was
   removed (see the architecture doc).
2. **Roles live beside the existing auth, not inside it.** A new `session`
   slice holds the mock account and role; guests still get an `auth` user so
   the existing guest app works untouched.
3. **Everything data-shaped sits behind repository interfaces** (`AuthRepository`,
   `RestaurantRepository`, `LayoutRepository`, `ReservationRepository`), with
   mock implementations only in `__DEV__`.
4. **New code follows the existing feature-folder and lint conventions**, which
   is why the domain logic is split into small features (`access`,
   `layout-engine`, `restaurants`) instead of reaching across feature internals.
