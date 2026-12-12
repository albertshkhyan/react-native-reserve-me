#!/usr/bin/env bash
# Driver for running ReserveMe (React Native 0.72) on the iOS simulator.
# Run from the repo root:  .claude/skills/run-reserveme/driver.sh <command> [args]
#
# Commands:
#   setup             npm deps (no scripts), local node_modules patches, .env, pods
#   build             xcodebuild Debug for the simulator (iOS 15 target override)
#   metro             start Metro in the background (log: $OUT/metro.log)
#   launch            install + (re)launch the app, wait for JS to run, print errors
#   login             seed a logged-in redux-persist auth state and relaunch
#   logout            seed a logged-out auth state and relaunch
#   ss <name>         screenshot to $OUT/<name>.png
#   flow <file.yaml>  run a Maestro flow (tap/type/assert) against the simulator
#   logs              show JS LOG/WARN/ERROR lines from Metro since last launch
#   stop              stop Metro and terminate the app
#   all               setup + build + metro + launch + login + ss home
#
# Env: SIM=<udid> picks a simulator (default: first booted, else boots "iPhone 17 Pro").
#      OUT=<dir> output dir (default /tmp/reserveme-run).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
SKILL_DIR="$ROOT/.claude/skills/run-reserveme"
OUT="${OUT:-/tmp/reserveme-run}"
DD="$ROOT/ios/build/dd"
BUNDLE_ID="org.reactjs.native.example.reserveme"
mkdir -p "$OUT"
cd "$ROOT"

log() { printf '\033[1;34m[driver]\033[0m %s\n' "$*" >&2; }
die() { printf '\033[1;31m[driver]\033[0m %s\n' "$*" >&2; exit 1; }

sim() {
  if [ -n "${SIM:-}" ]; then echo "$SIM"; return; fi
  local u
  u=$(xcrun simctl list devices booted | grep -Eo '\([0-9A-F-]{36}\)' | head -1 | tr -d '()')
  if [ -z "$u" ]; then
    u=$(xcrun simctl list devices available | grep -E '^\s+iPhone 17 Pro \(' | grep -Eo '[0-9A-F-]{36}' | head -1)
    [ -n "$u" ] || die "no simulator found; set SIM=<udid>"
    log "booting simulator $u"
    xcrun simctl boot "$u"
    xcrun simctl bootstatus "$u" -b >/dev/null
  fi
  echo "$u"
}

cmd_setup() {
  if [ ! -d node_modules ]; then
    log "npm ci (install scripts off; the project has none it needs)"
    npm ci --ignore-scripts --no-audit --no-fund
  fi

  # Patch 1: boost 1.76 tarball moved off jfrog (checksum mismatch in pod install).
  local boost=node_modules/react-native/third-party-podspecs/boost.podspec
  if grep -q boostorg.jfrog.io "$boost"; then
    log "patching boost.podspec source URL -> archives.boost.io"
    sed -i '' 's#https://boostorg.jfrog.io/artifactory/main/release/1.76.0/source/boost_1_76_0.tar.bz2#https://archives.boost.io/release/1.76.0/source/boost_1_76_0.tar.bz2#' "$boost"
  fi

  # Patch 2: newer clang rejects `operator"" _pt` under -Werror in Yoga.
  local yg=node_modules/react-native/ReactCommon/yoga/yoga/YGValue.h
  if grep -q 'operator"" _' "$yg"; then
    log "patching YGValue.h literal operators"
    sed -i '' -E 's/operator"" _(pt|percent)/operator""_\1/' "$yg"
  fi

  # Patch 3: expo-gl 13 (Expo SDK 49) declares std::set<const std::string>,
  # which the libc++ in Xcode 26+ rejects ("std::allocator does not support const types").
  local glctx=node_modules/expo-gl/common/EXGLNativeContext.h
  if [ -f "$glctx" ] && grep -q 'std::set<const std::string>' "$glctx"; then
    log "patching expo-gl EXGLNativeContext.h const std::string set"
    sed -i '' 's/std::set<const std::string>/std::set<std::string>/g' "$glctx"
  fi

  # .env is gitignored and required: react-native-dotenv leaves values undefined
  # and Reactotron throws "invalid host" at module load without REACTOTRON_IP.
  if [ ! -f .env ]; then
    log "writing placeholder .env (replace with real values for backend calls)"
    cat > .env <<'EOF'
# Local placeholders for running on the iOS simulator. Replace with real values.
API_BASE_URL=http://localhost:3000
PROJECT_DISPLAY_NAME=ReserveMe
GOOGLE_IOS_REVERSED_CLIENT_ID=
GOOGLE_ANDROID_WEB_CLIENT_ID=
DEFAULT_AVATAR_URL=
GOOGLE_MAP_API_KEY=
REACTOTRON_IP=localhost
EOF
  fi

  if [ ! -d ios/Pods ] || [ ios/Podfile.lock -nt ios/Pods/Manifest.lock ]; then
    log "pod install (NO_FLIPPER=1)"
    (cd ios && NO_FLIPPER=1 pod install)
  fi
  log "setup done"
}

cmd_build() {
  local u; u=$(sim)
  log "xcodebuild -> $DD (log: $OUT/build.log)"
  # RCT_NO_LAUNCH_PACKAGER: otherwise the "Start Packager" build phase opens Metro
  # in a Terminal window whose log we can't read; `driver.sh metro` owns Metro instead.
  if ! RCT_NO_LAUNCH_PACKAGER=1 xcodebuild -workspace ios/reserveme.xcworkspace -scheme reserveme \
      -configuration Debug -destination "id=$u" -derivedDataPath "$DD" \
      IPHONEOS_DEPLOYMENT_TARGET=15.0 build >"$OUT/build.log" 2>&1; then
    grep -E 'error:' "$OUT/build.log" | sort -u | head -20 >&2
    die "build failed (full log: $OUT/build.log)"
  fi
  log "BUILD SUCCEEDED"
}

cmd_metro() {
  if curl -s localhost:8081/status | grep -q running; then
    log "metro already running on :8081"; return
  fi
  log "starting metro (log: $OUT/metro.log)"
  nohup npx react-native start --reset-cache >"$OUT/metro.log" 2>&1 &
  echo $! >"$OUT/metro.pid"
  for _ in $(seq 1 60); do
    curl -s localhost:8081/status | grep -q running && { log "metro ready"; return; }
    sleep 1
  done
  die "metro did not start; see $OUT/metro.log"
}

app_path() {
  ls -d "$DD"/Build/Products/Debug-iphonesimulator/reserveme.app 2>/dev/null || die "no build; run: driver.sh build"
}

cmd_launch() {
  local u; u=$(sim)
  curl -s localhost:8081/status | grep -q running || die "metro not running; run: driver.sh metro"
  # metro.log only exists if this driver started Metro; otherwise we cannot watch it.
  local mlog="$OUT/metro.log" start=0
  [ -f "$mlog" ] && start=$(wc -l <"$mlog")
  echo "$start" >"$OUT/launch.offset"
  xcrun simctl install "$u" "$(app_path)"
  xcrun simctl terminate "$u" "$BUNDLE_ID" 2>/dev/null || true
  xcrun simctl launch "$u" "$BUNDLE_ID" >/dev/null
  log "launched; waiting for JS to run"
  if [ -f "$mlog" ]; then
    for _ in $(seq 1 90); do
      tail -n +"$((start + 1))" "$mlog" | grep -q 'Running "reserveme"' && break
      sleep 1
    done
    sleep 3 # let first render + rehydrate settle
    cmd_logs | grep -E 'ERROR' >&2 && die "JS errors after launch (see above)" || true
  else
    sleep 15
  fi
  log "app running"
}

seed_auth() { # $1 = true|false
  local u data f; u=$(sim)
  data=$(xcrun simctl get_app_container "$u" "$BUNDLE_ID" data) || die "app not installed; run: driver.sh launch"
  f="$data/Library/Application Support/$BUNDLE_ID/RCTAsyncLocalStorage_V1/manifest.json"
  xcrun simctl terminate "$u" "$BUNDLE_ID" 2>/dev/null || true
  mkdir -p "$(dirname "$f")"
  # redux-persist stores each slice key as its own JSON string inside the entry.
  FRESH="${FRESH:-0}" AUTHED="$1" python3 -I - "$f" <<'PY'
import json, os, sys
path = sys.argv[1]
authed = os.environ["AUTHED"] == "true"
user = {} if not authed else {
    "id": 1, "email": "dev@example.com", "username": "dev", "provider": "local",
    "address": "Yerevan", "avatar": "", "phone": "", "isPhoneVerified": False,
    "location": {"latitude": 40.1792, "longitude": 44.4991}, "bio": "",
    "birthDate": "", "firstName": "Dev", "lastName": "User",
}
state = {
    "isAuthenticated": json.dumps(authed),
    "user": json.dumps(user),
    "accessToken": json.dumps("dev-token" if authed else ""),
    "refreshToken": json.dumps("dev-refresh" if authed else ""),
    "_persist": json.dumps({"version": 1, "rehydrated": True}),
}
try:
    manifest = json.load(open(path))
except (OSError, ValueError):
    manifest = {}
manifest["persist:auth"] = json.dumps(state)
# Role sessions (admin builder) start fresh with every seed.
manifest.pop("persist:session", None)
if os.environ.get("FRESH") == "1":
    # Also drop the admin mock data, floor plans and intro flags.
    for k in [k for k in manifest if k.startswith(("rm.mock.", "rm.layout.", "rm.intro."))]:
        manifest.pop(k)
json.dump(manifest, open(path, "w"))
PY
  log "seeded auth isAuthenticated=$1"
  cmd_launch
}

cmd_ss() {
  local name="${1:-shot}" u; u=$(sim)
  xcrun simctl io "$u" screenshot "$OUT/$name.png" >/dev/null 2>&1
  echo "$OUT/$name.png"
}

cmd_flow() {
  local f="${1:?flow file}" u; u=$(sim)
  [ -f "$f" ] || f="$SKILL_DIR/flows/$1"
  [ -f "$f" ] || die "flow not found: $1"
  command -v maestro >/dev/null || PATH="$HOME/.maestro/bin:$PATH"
  # Maestro 2.x writes takeScreenshot files under its debug dir, not the cwd.
  log "maestro test $f (screenshots + debug: $OUT/maestro)"
  maestro --device "$u" test --debug-output "$OUT/maestro" --flatten-debug-output "$f"
}

cmd_logs() {
  local start=0
  [ -f "$OUT/launch.offset" ] && start=$(cat "$OUT/launch.offset")
  [ -f "$OUT/metro.log" ] && tail -n +"$((start + 1))" "$OUT/metro.log" | grep -E '^ (LOG|WARN|ERROR) ' || true
}

cmd_stop() {
  local u; u=$(sim)
  xcrun simctl terminate "$u" "$BUNDLE_ID" 2>/dev/null || true
  if [ -f "$OUT/metro.pid" ]; then
    pkill -P "$(cat "$OUT/metro.pid")" 2>/dev/null || true
    kill "$(cat "$OUT/metro.pid")" 2>/dev/null || true
    rm -f "$OUT/metro.pid"
  fi
  log "stopped"
}

case "${1:-}" in
  setup) cmd_setup ;;
  build) cmd_build ;;
  metro) cmd_metro ;;
  launch) cmd_launch ;;
  login) seed_auth true ;;
  logout) seed_auth false ;;
  fresh) FRESH=1 seed_auth false ;; # signed out + admin mock data reset
  ss) cmd_ss "${2:-}" ;;
  flow) cmd_flow "${2:-}" ;;
  logs) cmd_logs ;;
  stop) cmd_stop ;;
  all) cmd_setup; cmd_build; cmd_metro; cmd_launch; seed_auth true; cmd_ss home ;;
  *) sed -n '2,22p' "$0"; exit 1 ;;
esac
