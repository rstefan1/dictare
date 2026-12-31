#!/bin/bash
# Usage: tools/render/run.sh scene.py [arguments]. One Blender at a time, on part of the processor.
exec 9> ~/.cache/bubu-render/clock.lock; flock -w 900 9 || { echo "another render is running"; exit 1; }
free=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo); [ "$free" -ge 4500 ] || { echo "only $free MB free"; exit 1; }
cd "$(dirname "$0")" || exit 1
s=$1; shift
systemd-run --user --scope -q -p MemoryMax=3G -p MemorySwapMax=0 nice -n 19 taskset -c 0-7 \
  "${BLENDER:-$HOME/.cache/bubu-render/blender-4.5.18-linux-x64/blender}" -b -P "$s" -- "$@" 2>&1 | grep -E "Error|error|Traceback|File \"|^done" | tail -15
