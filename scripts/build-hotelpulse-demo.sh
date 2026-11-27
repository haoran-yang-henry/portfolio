#!/usr/bin/env bash
# Copies the HotelPulse dashboard screenshot used by demos/hotelpulse/ from the repository.
#
#   HOTELPULSE_DIR  checkout of hotelpulse (bi)
set -euo pipefail

portfolio="$(cd "$(dirname "$0")/.." && pwd)"
src="${HOTELPULSE_DIR:-$HOME/personal-projects/bi}"
mkdir -p "$portfolio/demos/hotelpulse/assets"
cp "$src/docs/images/website-dashboard.png" "$portfolio/demos/hotelpulse/assets/"
echo "HotelPulse assets copied into $portfolio/demos/hotelpulse/assets"
