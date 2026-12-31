#!/bin/bash
# Renders every street layer into a work folder: all_streets.sh <dir> [samples] [place ...]
# 70% is enough: the charcoal pass redraws the detail at full size.
cd "$(dirname "$0")" || exit 1; D=$1; N=${2:-16}; shift 2; mkdir -p "$D"
for p in ${@:-fence school square morning}; do
  for l in far near front; do [ $p$l = morningfront ] || [ -f "$D/${p}_$l.png" ] || ./run.sh street.py $p $l 70 $N "$D/${p}_$l.png"; done
done
[ $# -gt 0 ] || [ -f "$D/window.png" ] || ./run.sh street.py square window 100 24 "$D/window.png"
