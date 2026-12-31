#!/bin/bash
# Render every place of the longer story and draw it in charcoal. Usage: all_places.sh <dir for the renders> [place ...]
cd "$(dirname "$0")/../.."; dir=$1; shift; mkdir -p "$dir"
all="class1 class1_hands yard queue bread bread_board class3 office living_night living_a living_b living_top class5 class5_alone office_man door door_father door_open question meeting meeting_hands class7 archive class1_photo yard_photo"
for p in ${@:-$all}; do
  [ -s "$dir/$p.png" ] || tools/render/run.sh places.py "$p" 75 20 "$dir/$p.png" > "$dir/$p.log" 2>&1
  case $p in *_photo) ;; *) taskset -c 8,9 nice "${PY:-python3}" tools/render/coal.py one "$dir/$p.png" "assets/img/$p.webp" ;; esac; echo "ready $p"
done
