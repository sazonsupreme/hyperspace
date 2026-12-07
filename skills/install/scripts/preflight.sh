#!/bin/sh
# Checks what the Hyperspace stack needs on this machine. It changes nothing.
#
#   sh skills/install/scripts/preflight.sh
#
# One line per requirement:
#   ok       fine
#   note     fine, with something to know
#   MISSING  must be fixed first; the line says how
#
# The last lines are the exact commands to run next on this machine. Exits 1
# when something is MISSING.
#
# Set HS_SKIP_NETCHECK=1 to leave out the download check.

missing=0

ok() { printf 'ok       %-14s %s\n' "$1" "$2"; }
bad() {
  printf 'MISSING  %-14s %s\n' "$1" "$2"
  missing=1
}
note() { printf 'note     %-14s %s\n' "$1" "$2"; }

major() { printf '%s' "$1" | sed 's/^v//' | cut -d. -f1; }

# ---- where this is being run ---------------------------------------------------
if [ -f pnpm-workspace.yaml ] && [ -d apps/web ] && [ -f package.json ]; then
  ok "folder" "the repo root"
else
  bad "folder" "Run this from the root of the Hyperspace repo."
  echo
  echo "Fix the MISSING line above, then run this again."
  exit 1
fi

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

# ---- Node.js: 24 is the tested version ----------------------------------------
tested_node=24
have_node=0
if command -v node >/dev/null 2>&1; then
  node_version=$(node -v)
  node_major=$(major "$node_version")
  if [ "$node_major" -eq "$tested_node" ] 2>/dev/null; then
    ok "Node.js" "$node_version"
    have_node=1
  elif [ "$node_major" -gt "$tested_node" ] 2>/dev/null; then
    note "Node.js" "$node_version is newer than the tested version, $tested_node. It is expected to work. If a later step fails, switch to Node.js $tested_node (skills/install/SKILL.md, step 2) and say so in the report."
    have_node=1
  else
    bad "Node.js" "Found $node_version; this repo needs Node.js $tested_node. Install it into the home folder, no admin rights needed: skills/install/SKILL.md, step 2."
  fi
else
  bad "Node.js" "Not found. Install Node.js $tested_node into the home folder, no admin rights needed: skills/install/SKILL.md, step 2."
fi

# ---- pnpm: the version pinned in package.json ---------------------------------
# What matters is the version that runs inside this folder, so ask from here.
pin=$(sed -n 's/.*"packageManager": *"pnpm@\([0-9][0-9.]*\)".*/\1/p' package.json | head -n 1)
pin_major=$(major "$pin")
# `pnpm` when this machine's pnpm is right; `sh pnpmw` when the repo's own copy must be used.
run="pnpm"
found=""
if command -v pnpm >/dev/null 2>&1; then
  found=$(pnpm --version 2>/dev/null | tail -n 1)
  case "$found" in
    [0-9]*.[0-9]*.[0-9]*) ;;
    *) found="a version that will not run here" ;;
  esac
fi
if [ "$found" = "$pin" ]; then
  ok "pnpm" "$found"
elif [ -n "$found" ] && [ "$(major "$found")" = "$pin_major" ] 2>/dev/null; then
  ok "pnpm" "$found (the repo is pinned to $pin; the same major version is fine)"
else
  run="sh pnpmw"
  if [ -z "$found" ]; then
    note "pnpm" "Not found on this machine. Not a problem: use the repo's own copy by writing \`sh pnpmw\` wherever the instructions say \`pnpm\`."
  else
    note "pnpm" "This machine has $found; this repo needs $pin and will not install with another major version. Use the repo's own copy by writing \`sh pnpmw\` wherever the instructions say \`pnpm\`. Your pnpm is left as it is."
  fi
  if [ "$have_node" = "1" ] && ! command -v npm >/dev/null 2>&1; then
    bad "npm" "Not found. \`sh pnpmw\` needs npm, which comes with Node.js: reinstall Node.js $tested_node."
  fi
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

# ---- are the dependencies really there? ----------------------------------------
# The folder alone proves nothing: an install that stopped part way leaves it
# behind. pnpm writes .modules.yaml only when an install finishes, and these
# three are what the stack cannot start without.
case "$os-$arch" in
  Darwin-arm64) pg="darwin-arm64" ;;
  Darwin-x86_64) pg="darwin-x64" ;;
  Linux-aarch64 | Linux-arm64) pg="linux-arm64" ;;
  *) pg="linux-x64" ;;
esac
installed=0
if [ -f node_modules/.modules.yaml ] && [ -e node_modules/.bin/tsx ] && [ -e apps/web/node_modules/.bin/next ] && ls -d node_modules/.pnpm/@embedded-postgres+"$pg"@* >/dev/null 2>&1; then
  installed=1
  ok "dependencies" "installed"
elif [ -d node_modules ]; then
  note "dependencies" "The dependency folder exists, but the installation is incomplete. Run: $run install --frozen-lockfile"
else
  note "dependencies" "Not installed yet."
fi

# ---- room on the disk ----------------------------------------------------------
# A running copy takes about 1.5 GB: dependencies, the build and the database.
# With the dependencies in place, the build and the database still need room.
free_kb=$(df -Pk . 2>/dev/null | awk 'NR==2 {print $4}')
case "$free_kb" in
  '' | *[!0-9]*) ;;
  *)
    free_gb=$((free_kb / 1048576))
    if [ "$installed" = "1" ]; then need_kb=524288; need="0.5 GB for the build and the database"; else need_kb=2097152; need="2 GB to install and run a copy"; fi
    if [ "$free_kb" -ge "$need_kb" ]; then
      ok "disk" "${free_gb} GB free"
    else
      bad "disk" "Only ${free_gb} GB free here. It needs $need. Ask the person to free some space."
    fi
    ;;
esac

# ---- can packages be downloaded? ----------------------------------------------
# Only matters when there is still something to download.
if [ "$installed" = "0" ] && [ "$have_node" = "1" ] && [ "${HS_SKIP_NETCHECK:-0}" != "1" ]; then
  if ! sh "$(dirname "$0")/netcheck.sh"; then missing=1; fi
fi

echo
if [ "$missing" != "0" ]; then
  echo "Fix the MISSING lines above, then run this again."
  exit 1
fi
if [ "$installed" = "1" ]; then
  echo "Ready. Next:"
else
  echo "Ready to install. Next:"
  echo "  $run install --frozen-lockfile"
fi
echo "  $run stack up"
echo "  $run stack seed"
echo "  $run smoke"
