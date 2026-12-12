---
name: run-reserveme
description: Build, run, launch, drive and screenshot the ReserveMe React Native app on the iOS simulator (macOS). Use when asked to run/start the app, try a change in the simulator, take a screenshot, test the Search tab or filter, skip login, or run a Maestro flow.
---

# Run ReserveMe on the iOS simulator

React Native 0.72.7 app. The agent path is `.claude/skills/run-reserveme/driver.sh`:
it builds, owns Metro, launches the app, **skips login by seeding redux-persist
state**, screenshots, and drives the UI with Maestro flows (tap/type/assert).
All paths below are relative to the repo root. Outputs go to `/tmp/reserveme-run`
(override with `OUT=`).

Verified on macOS with Xcode 27.2, iOS 26.5 simulator, Node 22, CocoaPods
(Homebrew), Maestro 2.12 (`~/.maestro/bin`). Android was not tried.

## Prerequisites

Xcode + a simulator runtime, Node, `pod` (`brew install cocoapods`), and Maestro
(`curl -Ls https://get.maestro.mobile.dev | bash`, needs Java). The driver
uses the first booted simulator, else boots "iPhone 17 Pro"; `SIM=<udid>` overrides.

## Run (agent path)

One shot - setup, build, start Metro, launch, log in, screenshot Home:

```bash
.claude/skills/run-reserveme/driver.sh all
```

Or step by step:

```bash
D=.claude/skills/run-reserveme/driver.sh
$D setup     # npm ci --ignore-scripts, node_modules patches, .env, NO_FLIPPER pod install
$D build     # xcodebuild Debug -> ios/build/dd   (first build ~5 min, then ~1 min)
$D metro     # background Metro, log /tmp/reserveme-run/metro.log
$D launch    # install + launch; waits for 'Running "reserveme"', fails on JS ERROR lines
$D login     # seed logged-in auth state + relaunch -> lands on Home tab
$D ss home   # -> /tmp/reserveme-run/home.png   (Read it to look at it)
$D flow search.yaml   # Maestro flow from .claude/skills/run-reserveme/flows/
$D logs      # JS LOG/WARN/ERROR since the last launch
$D logout    # back to the Sign-in screen
$D stop      # terminate app + stop Metro
```

Maestro screenshots (`takeScreenshot: name`) land in
`/tmp/reserveme-run/maestro/<flow-name>/takeScreenshot/<name>.png`; the view
hierarchy for each step (useful when a selector fails) is under
`/tmp/reserveme-run/maestro/<flow-name>/screen-hierarchy/`.

`flows/search.yaml` covers the Search tab: initial load, scroll-to-load-more
(`onEndReached`), a non-matching query -> "No results found.". Copy it for new
flows. Every flow must start with `launchApp` (no `clearState`, it would wipe
the seeded login).

### Admin / 3D builder flows

`flows/admin-builder/` drives the restaurant-owner area and the 3D floor-plan
builder. These flows are **segments**: each continues from the state the
previous one left, so they do not start with `launchApp`. Start from a
signed-out app with fresh mock data, then run them through `run.sh`, which
takes a simctl screenshot (`/tmp/reserveme-run/ab-<flow>.png`) after each one.
Maestro's own `takeScreenshot` can capture stale GL content in the builder.

```bash
D=.claude/skills/run-reserveme/driver.sh
$D fresh && $D launch      # signed out + admin mock data (rm.mock.*, rm.layout.*, rm.intro.*) wiped
.claude/skills/run-reserveme/flows/admin-builder/run.sh demo   # new owner -> create -> build -> save
$D fresh && $D launch
.claude/skills/run-reserveme/flows/admin-builder/run.sh roles  # owner, reservations, super admin, sign out, guest
```

The builder logs `Builder perf: first frame … ms JS; GPU per frame median …`
in `__DEV__`; read it with `$D logs | grep "Builder perf"`. Maestro cannot pinch,
so pinch zoom is not covered here.

Writing flows: on Android, Maestro sees only what is on screen (iOS also finds
views hidden behind others), and `hideKeyboard` presses Back when no soft
keyboard is up, which leaves the screen. Tap a label outside the field instead.
Wait for modal transitions (`waitForAnimationToEnd`) before tapping: iOS drops
taps while a modal slides in.

### Android (not covered by `driver.sh`)

```bash
export ANDROID_SERIAL=emulator-5554
A=$ANDROID_HOME/platform-tools/adb
# Emulator: use the host GPU. The default can pick software GL (swangle),
# which makes the 3D builder 10-100x slower and its timings meaningless.
$ANDROID_HOME/emulator/emulator -avd reserveme_api35 -gpu host -no-audio &
# Build (first time ~6 min; Gradle fetches SDK 33, build-tools and NDK 23.1):
(cd android && ./gradlew :app:assembleDebug -PreactNativeArchitectures=arm64-v8a)
$A reverse tcp:8081 tcp:8081      # reach the running Metro
$A install -r android/app/build/outputs/apk/debug/app-debug.apk
$A shell pm clear com.reserveme && $A shell am start -n com.reserveme/.MainActivity
ANDROID=1 .claude/skills/run-reserveme/flows/admin-builder/run.sh demo
$A logcat -d -s ReactNativeJS:V | grep "Builder perf"
```

`reserveme_api35` is a dedicated AVD (API 35 google_apis arm64, 8 GB data)
created for this app; other AVDs on this machine were nearly full and an
install failed with "not enough space".

To see which API pages were fetched (mock API logs each request):

```bash
.claude/skills/run-reserveme/driver.sh logs | grep -oE '"?page"?: [0-9]+'
```

## Run (human path)

`npm run ios` + `npm start`. It hits every problem below (no deployment target
override, Flipper pods), so prefer `driver.sh build`, then open the Simulator
window yourself.

## What's real and what's mocked

- Home (`homeApi`) and Search results (`/restaurant`) use `mockBaseQuery` -
  generated data, 1.5 s delay per request, no backend needed.
- Sign-in/sign-up, profile and Google Places call real services
  (`API_BASE_URL`, `GOOGLE_MAP_API_KEY` in `.env`). With the placeholder `.env`
  the city picker in the filter returns nothing and real login fails - use
  `driver.sh login` instead.

## Gotchas

- **Login bypass.** Auth lives in redux-persist under AsyncStorage key
  `persist:auth`, stored inline in
  `<app data container>/Library/Application Support/org.reactjs.native.example.reserveme/RCTAsyncLocalStorage_V1/manifest.json`.
  `driver.sh login` terminates the app, writes `isAuthenticated: "true"` plus
  a fake user (address "Yerevan"), and relaunches. Each slice field is
  itself a JSON string - keep that double encoding if you edit it.
- **Maestro backgrounds the app** when its XCTest runner starts; a flow that
  doesn't begin with `launchApp` sees the iOS home screen.
- **Tab selectors:** React Navigation labels tabs `"Search, tab, 2 of 4"` and
  Maestro matches the whole label as a regex, so `tapOn: "Search"` fails. Use
  `"Search, tab.*"`. Restaurant cards likewise expose one concatenated label
  (`"Sherp Armenian 4.4 km km 4.5 (22)"`).
- **Search input is debounced 3 s** (`Search/index.tsx`); wait for the result
  with `extendedWaitUntil`, not a fixed tap-and-assert.
- **xcodebuild starts its own Metro** (in a Terminal window, via the "Start
  Packager" build phase) unless `RCT_NO_LAUNCH_PACKAGER=1`. The driver sets it,
  so `driver.sh metro` owns Metro and the log. If `metro` says "already
  running", some other Metro holds :8081 and `logs`/launch error checks are blind:
  `lsof -t -iTCP:8081 -sTCP:LISTEN` and stop it.
- **`.env` changes need a Metro restart** (`stop`, `metro`, `launch`):
  react-native-dotenv values are baked in by babel.
- **node_modules patches** are committed in `patches/` and applied by
  `patch-package`: by the `postinstall` script on `npm install`/`npm ci`, and
  by `driver.sh setup` (which installs with `--ignore-scripts`). Re-applying is
  harmless. `react-native+0.72.7.patch` holds the boost and Yoga fixes,
  `expo-gl+13.0.1.patch` the libc++ fix. To change one, edit the file in
  `node_modules`, then `npx patch-package <package>` (for react-native add
  `--include` with the file paths, or it diffs the whole package).
- **`NO_FLIPPER=1 pod install` rewrites `ios/Podfile.lock`** (drops the Flipper
  pods). Don't commit that unless you mean to; `git checkout ios/Podfile.lock`.
- `npm test`: the single Jest suite (`__tests__/App.test.tsx`) fails on a clean
  checkout too - not a regression signal.

## Troubleshooting

| Symptom | Fix (applied by `patches/` via patch-package, or by `driver.sh build`) |
|---|---|
| `pod install`: `Error installing boost ... Verification checksum was incorrect` | boost.podspec points at jfrog, which no longer serves the tarball. Repoint to `https://archives.boost.io/release/1.76.0/source/boost_1_76_0.tar.bz2` (`patches/react-native+0.72.7.patch`). |
| Build: `IPHONEOS_DEPLOYMENT_TARGET is set to 11.0, but the range of supported deployment target versions is 15.0 to 27.2.x` | Xcode 27 rejects iOS < 15. Build with `IPHONEOS_DEPLOYMENT_TARGET=15.0` on the xcodebuild command line (no project edit). |
| Build: `YGValue.h ... identifier '_pt' preceded by whitespace in a literal operator declaration is deprecated [-Werror,...]` | Remove the space in `operator"" _pt` / `_percent` (`patches/react-native+0.72.7.patch`). |
| JS: `Error: invalid host`, then `"reserveme" has not been registered` | `.env` missing (gitignored) -> `REACTOTRON_IP` undefined -> Reactotron throws at import. Create `.env` with `REACTOTRON_IP=localhost`, restart Metro. |
| `npx tsc` prints "This is not the tsc command you are looking for" | `node_modules` not installed; run `driver.sh setup`. |
| Maestro: `Element not found: Text matching regex: Search` | Use `"Search, tab.*"`; see Gotchas. Check `screen-hierarchy/*.json` for real labels. |
