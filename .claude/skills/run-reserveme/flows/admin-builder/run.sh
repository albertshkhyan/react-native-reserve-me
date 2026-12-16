#!/bin/zsh
# Runs admin-builder flows in order and takes a screenshot after each.
#   ./run.sh 00-new-owner-create 01-add-round-table ...   or   ./run.sh demo
#
# iOS (default): start from a signed-out app with fresh mock data:
#   driver.sh fresh && driver.sh launch
#   Screenshots: /tmp/reserveme-run/ab-<flow>.png (simctl; Maestro's own
#   screenshots can show stale GL content).
#
# Android: ANDROID=1 ./run.sh demo
#   Uses $ANDROID_SERIAL (default emulator-5554). Start from a cleared app:
#   adb shell pm clear com.reserveme && adb shell am start -n com.reserveme/.MainActivity
#   The flows name the iOS app id; they are copied with appId com.reserveme.
#   Screenshots: /tmp/reserveme-run/android-<flow>.png (adb screencap).
set -u
HERE=${0:A:h}
D=$HERE/../../driver.sh
OUT=/tmp/reserveme-run
mkdir -p $OUT
segs=("$@")
if [[ "${1:-}" == demo ]]; then
  segs=(00-new-owner-create 01-add-round-table 02-chairs-2-to-6 03-duplicate-rotate 04-move-table \
        05-decor-and-floor 06-day-night 07-undo 08-redo-and-guest-preview 09-exit-preview-and-save \
        10-drag-from-tray 11-refused-drop 12-orbit 13-theme-luxury-iso 14-sunset-top 15-undo-style 16-doors-windows 17-zones 18-structure 19-select-group-measure)
fi
if [[ "${1:-}" == booking ]]; then
  # Continues from `demo`: publish, guest books, second guest, owner seats and completes.
  segs=(20-owner-publish 21-owner-sign-out 22-guest-book 23-guest-sign-out 24-second-guest 25-owner-seat-complete 26-owner-live-view)
fi

if [[ "${ANDROID:-0}" == 1 ]]; then
  SERIAL=${ANDROID_SERIAL:-emulator-5554}
  ADB=${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb
  command -v maestro >/dev/null || PATH="$HOME/.maestro/bin:$PATH"
  TMP=$(mktemp -d)
  for f in $HERE/*.yaml; do sed 's/^appId: .*/appId: com.reserveme/' $f > $TMP/${f:t}; done
fi

for seg in "${segs[@]}"; do
  if [[ "${ANDROID:-0}" == 1 ]]; then
    out=$(maestro --device $SERIAL test --debug-output $OUT/maestro-android --flatten-debug-output "$TMP/$seg.yaml" 2>&1)
  else
    # Maestro can leave the app in the background after a segment; launching a
    # running app only brings it forward (state is kept).
    xcrun simctl launch booted org.reactjs.native.example.reserveme >/dev/null 2>&1
    sleep 1
    out=$($D flow "$HERE/$seg.yaml" 2>&1)
  fi
  if echo "$out" | grep -qE "FAILED|Parsing Failed"; then
    echo "$seg FAILED"; echo "$out" | grep -E "FAILED" | head -3; exit 1
  fi
  sleep 1.5
  if [[ "${ANDROID:-0}" == 1 ]]; then
    $ADB -s $SERIAL exec-out screencap -p > $OUT/android-$seg.png
  else
    $D ss "ab-$seg" >/dev/null 2>&1
  fi
  echo "$seg ok"
done
