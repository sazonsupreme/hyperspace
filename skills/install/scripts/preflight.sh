#!/bin/sh
# Checks what the Hyperspace stack needs on this machine. It changes nothing.
#
#   sh skills/install/scripts/preflight.sh
#
# One line per requirement: ok, or MISSING with the fix. Exits 1 when
# something a person has to install or change is missing.

missing=0

ok() { printf 'ok       %-14s %s\n' "$1" "$2"; }
bad() {
  printf 'MISSING  %-14s %s\n' "$1" "$2"
  missing=1
}
note() { printf 'note     %-14s %s\n' "$1" "$2"; }

major() { printf '%s' "$1" | sed 's/^v//' | cut -d. -f1; }

# ---- the machine --------------------------------------------------------------
os=$(uname -s)
arch=$(uname -m)
case "$os" in
  Darwin | Linux) ok "system" "$os $arch" ;;
  *) bad "system" "$os is not supported. Use macOS or Linux (on Windows, use WSL2)." ;;
esac

if [ "$(id -u)" = "0" ]; then
  bad "user" "Running as root. Postgres refuses to run as root: switch to a normal user."
else
  ok "user" "$(id -un), not root"
fi

# ---- what a person installs ---------------------------------------------------
if command -v node >/dev/null 2>&1; then
  node_version=$(node -v)
  if [ "$(major "$node_version")" -ge 24 ] 2>/dev/null; then
    ok "Node.js" "$node_version"
  else
    bad "Node.js" "Found $node_version; version 24 or newer is needed. See skills/install/SKILL.md, step 2."
  fi
else
  bad "Node.js" "Not found. Install Node.js 24 (no admin rights needed: see skills/install/SKILL.md, step 2)."
fi

if command -v pnpm >/dev/null 2>&1; then
  pnpm_version=$(pnpm -v 2>/dev/null)
  if [ "$(major "$pnpm_version")" -ge 10 ] 2>/dev/null; then
    ok "pnpm" "$pnpm_version"
  else
    bad "pnpm" "Found $pnpm_version; version 10 or newer is needed. Run: corepack enable"
  fi
else
  bad "pnpm" "Not found. Run: corepack enable   (or: npm install -g pnpm@10)"
fi

if command -v git >/dev/null 2>&1; then
  ok "git" "$(git --version | cut -d' ' -f3)"
else
  note "git" "Not found. Not needed if the repo was downloaded as a zip."
fi

# ---- the ports the stack uses, all on 127.0.0.1 --------------------------------
setting() {
  # The value from .env when there is one, else the default.
  value=""
  if [ -f .env ]; then value=$(grep -E "^$1=" .env | tail -n 1 | cut -d= -f2-); fi
  printf '%s' "${value:-$2}"
}

port_busy() {
  if command -v node >/dev/null 2>&1; then
    node -e "const s=require('net').createConnection({port:$1,host:'127.0.0.1'});s.on('connect',()=>{s.destroy();process.exit(0)});s.on('error',()=>process.exit(1))" 2>/dev/null
  elif command -v nc >/dev/null 2>&1; then
    nc -z 127.0.0.1 "$1" >/dev/null 2>&1
  else
    return 1
  fi
}

stack_running=0
if [ -d .data/run ] && ls .data/run/*.pid >/dev/null 2>&1; then stack_running=1; fi

check_port() {
  port=$(setting "$2" "$3")
  if port_busy "$port"; then
    if [ "$stack_running" = "1" ]; then
      note "port $port" "In use, most likely by this stack, which looks to be running ($1)."
    else
      bad "port $port" "In use by another program ($1). Stop it, or set $2 in .env."
    fi
  else
    ok "port $port" "free ($1)"
  fi
}

check_port "the app" HS_WEB_PORT 3000
check_port "the mocks" HS_MOCKS_PORT 4010
check_port "Postgres" HS_PG_PORT 5440

# ---- where this is being run ---------------------------------------------------
if [ -f pnpm-workspace.yaml ] && [ -d apps/web ]; then
  ok "folder" "the repo root"
else
  bad "folder" "Run this from the root of the Hyperspace repo."
fi

if [ -d node_modules ]; then
  ok "dependencies" "installed"
else
  note "dependencies" "Not installed yet. Next step: pnpm install"
fi

# ---- room on the disk ----------------------------------------------------------
# A running copy takes about 1.5 GB: dependencies, the build and the database.
free_kb=$(df -Pk . 2>/dev/null | awk 'NR==2 {print $4}')
case "$free_kb" in
  '' | *[!0-9]*) ;;
  *)
    free_gb=$((free_kb / 1048576))
    if [ -d node_modules ] || [ "$free_kb" -ge 2097152 ]; then
      ok "disk" "${free_gb} GB free"
    else
      bad "disk" "Only ${free_gb} GB free here. A copy needs about 1.5 GB: free up to 2 GB first."
    fi
    ;;
esac

echo
if [ "$missing" = "0" ]; then
  echo "Ready. Next: pnpm install, pnpm stack up, pnpm stack seed, pnpm smoke."
else
  echo "Fix the MISSING lines above, then run this again."
  exit 1
fi
