#!/usr/bin/env bash
# ============================================================
# Henry Harvin Org Chart — restore the database from a backup
#
#   ./restore-db.sh                       # restore backups/org-latest.json
#   ./restore-db.sh backups/org-2026-....json   # restore a specific one
#
# Replaces the current org document with the one in the backup.
# ============================================================

set -u

APP_DIR="/home/hh/Desktop/flow chart"
BACKUP_DIR="$APP_DIR/backups"
DB_NAME="${DB_NAME:-henryharvin}"
COLLECTION="org"
URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"

FILE="${1:-$BACKUP_DIR/org-latest.json}"

if [ ! -s "$FILE" ]; then
  echo "❌ Backup file not found: $FILE"
  echo "   Available backups:"
  ls -1t "$BACKUP_DIR"/org-*.json 2>/dev/null || echo "   (none)"
  exit 1
fi

if ! ss -ltn 2>/dev/null | grep -q ':27017[[:space:]]'; then
  echo "❌ MongoDB is not running on 27017 — start it first."
  exit 1
fi

echo "About to OVERWRITE the '$COLLECTION' data in '$DB_NAME' with:"
echo "   $FILE"
read -r -p "Continue? [y/N] " ans
[ "$ans" = "y" ] || [ "$ans" = "Y" ] || { echo "Aborted."; exit 0; }

# --mode=upsert + --upsertFields=_id replaces the matching document(s).
mongoimport --uri="$URI/$DB_NAME" \
  --collection="$COLLECTION" \
  --jsonArray \
  --mode=upsert --upsertFields=_id \
  --file="$FILE"

echo "✅ Restore complete. Reload the app in your browser to see it."
