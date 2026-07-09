#!/usr/bin/env bash
# ============================================================
# Henry Harvin Org Chart — smart launcher
#
# Double-click behaviour:
#   • If the app is already running  -> just open it in the browser.
#   • If it is down (power cut, reboot, cancel, closed, etc.)
#       -> start MongoDB (if possible), the API + web servers,
#          wait until they respond, then open the browser.
#
# Safe to click any number of times: it never starts a 2nd copy.
# ============================================================

set -u

APP_DIR="/home/hh/Desktop/flow chart"
WEB_URL="http://localhost:5173"
API_HEALTH="http://localhost:4000/api/health"
LOG="$APP_DIR/app.log"

notify() { command -v notify-send >/dev/null 2>&1 && notify-send "Org Chart" "$1" 2>/dev/null; }

# --- is something already listening on a TCP port? ---
port_up() { ss -ltn 2>/dev/null | grep -q ":$1[[:space:]]"; }

web_up() { port_up 5173; }
api_up() { port_up 4000; }

open_browser() {
  # Prefer an "app window" in Chrome if available, else default browser.
  if command -v google-chrome >/dev/null 2>&1; then
    google-chrome --new-window "$WEB_URL" >/dev/null 2>&1 &
  else
    xdg-open "$WEB_URL" >/dev/null 2>&1 &
  fi
}

cd "$APP_DIR" || { notify "Cannot find app folder"; exit 1; }

# ---------- 1. Already running? Just open it. ----------
if web_up && api_up; then
  notify "Already running — opening…"
  open_browser
  exit 0
fi

# ---------- 2. Make sure MongoDB is up (best effort) ----------
if ! ss -ltn 2>/dev/null | grep -q ':27017[[:space:]]'; then
  notify "Starting database…"
  # Try systemd first (may prompt for password via polkit); ignore failure —
  # the app falls back to local storage if Mongo stays offline.
  systemctl start mongod  >/dev/null 2>&1 \
    || pkexec systemctl start mongod >/dev/null 2>&1 \
    || true
fi

# ---------- 3. Start the app (API + web) if not up ----------
notify "Starting the app…"
# Start via npm; nohup so it survives this launcher exiting.
nohup npm start > "$LOG" 2>&1 &

# ---------- 4. Wait until the web + API respond (up to ~40s) ----------
for _ in $(seq 1 40); do
  if web_up && api_up; then break; fi
  sleep 1
done

if web_up; then
  notify "Ready — opening browser"
  open_browser
else
  notify "App did not come up — see app.log"
  # Open the log so the user can see what went wrong.
  xdg-open "$LOG" >/dev/null 2>&1 &
  exit 1
fi
