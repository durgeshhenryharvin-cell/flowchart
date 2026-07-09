#!/usr/bin/env bash
# GUI wrapper around backup-db.sh so a desktop double-click shows a
# popup with the result (the .desktop entry runs with no terminal).

APP_DIR="/home/hh/Desktop/flow chart"
OUT="$(bash "$APP_DIR/backup-db.sh" 2>&1)"
RC=$?

command -v notify-send >/dev/null 2>&1 && notify-send "Org Chart Backup" "$OUT"

if command -v zenity >/dev/null 2>&1; then
  if [ $RC -eq 0 ]; then
    zenity --info --title="Org Chart Backup" --width=420 --text="$OUT"
  else
    zenity --error --title="Org Chart Backup" --width=420 --text="$OUT"
  fi
fi
exit $RC
