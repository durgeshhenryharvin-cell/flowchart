#!/usr/bin/env bash
# ============================================================
# Henry Harvin Org Chart — database backup
#
# Saves the org data from MongoDB into ./backups as a
# timestamped file. Run it any time; keep it as a safety net
# against power cuts / accidental "Reset to default".
#
#   ./backup-db.sh            # make a backup now
#
# Each run creates:
#   backups/org-YYYY-MM-DD_HH-MM-SS.json   (readable, restorable)
# and refreshes:
#   backups/org-latest.json                (always the newest)
# ============================================================

set -u

APP_DIR="/home/hh/Desktop/flow chart"
BACKUP_DIR="$APP_DIR/backups"
DB_NAME="${DB_NAME:-henryharvin}"
COLLECTION="org"
URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"

mkdir -p "$BACKUP_DIR"

STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
OUT="$BACKUP_DIR/org-$STAMP.json"

# Is Mongo reachable?
if ! ss -ltn 2>/dev/null | grep -q ':27017[[:space:]]'; then
  echo "❌ MongoDB is not running on 27017 — start it first, then re-run."
  exit 1
fi

# Export the whole 'org' collection (the app stores one document: _id=main).
# --jsonArray + --pretty makes it human-readable and easy to re-import.
mongoexport --uri="$URI/$DB_NAME" \
  --collection="$COLLECTION" \
  --jsonArray --pretty \
  --out="$OUT" 2>/dev/null

if [ ! -s "$OUT" ]; then
  echo "❌ Backup failed or the collection is empty."
  rm -f "$OUT"
  exit 1
fi

cp -f "$OUT" "$BACKUP_DIR/org-latest.json"

# Keep the 30 most recent timestamped backups; prune older ones.
ls -1t "$BACKUP_DIR"/org-*-*.json 2>/dev/null | tail -n +31 | xargs -r rm -f

echo "✅ Backup saved:"
echo "   $OUT"
echo "   $BACKUP_DIR/org-latest.json  (newest copy)"
echo "   $(ls -1 "$BACKUP_DIR"/org-*-*.json 2>/dev/null | wc -l) timestamped backup(s) kept."
