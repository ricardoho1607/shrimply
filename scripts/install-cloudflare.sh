#!/usr/bin/env bash
# Each project has a separate lockfile and node_modules tree.
set -euo pipefail
npm ci --prefer-offline &
root=$!
npm --prefix web ci --prefer-offline &
web=$!
npm --prefix functions ci --prefer-offline &
functions=$!

# A bare wait would hide failures in background installs.
status=0
for pid in "$root" "$web" "$functions"; do
  wait "$pid" || status=$?
done
exit "$status"
