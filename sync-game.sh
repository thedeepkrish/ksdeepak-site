#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_WWW="${1:-$SCRIPT_DIR/../www}"
DEST_GAME="$SCRIPT_DIR/corporate-climb"

if [ ! -d "$SRC_WWW" ]; then
  echo "Error: source www directory not found at: $SRC_WWW" >&2
  exit 1
fi

rm -rf "$DEST_GAME"
mkdir -p "$DEST_GAME"
rsync -a --exclude='.DS_Store' "$SRC_WWW/" "$DEST_GAME/"

echo "Synced game from $SRC_WWW -> $DEST_GAME"
