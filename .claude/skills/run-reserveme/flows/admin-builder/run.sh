#!/bin/zsh
# Runs admin-builder flows in order and takes a simctl screenshot after each
# (Maestro's own screenshots can show stale GL content; simctl's do not).
#   ./run.sh 00-new-owner-create 01-add-round-table ...   or   ./run.sh demo
# Start from a signed-out app with fresh mock data: driver.sh fresh && driver.sh launch
set -u
HERE=${0:A:h}
D=$HERE/../../driver.sh
segs=("$@")
if [[ "${1:-}" == demo ]]; then
  segs=(00-new-owner-create 01-add-round-table 02-chairs-2-to-6 03-duplicate-rotate 04-move-table \
        05-decor-and-floor 06-day-night 07-undo 08-redo-and-guest-preview 09-exit-preview-and-save)
fi
for seg in "${segs[@]}"; do
  out=$($D flow "$HERE/$seg.yaml" 2>&1)
  if echo "$out" | grep -qE "FAILED|Parsing Failed"; then
    echo "$seg FAILED"; echo "$out" | grep -E "FAILED" | head -3; exit 1
  fi
  sleep 1.5
  $D ss "ab-$seg" >/dev/null 2>&1
  echo "$seg ok"
done
