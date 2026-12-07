#!/bin/sh
# Installs the dependencies from an offline pack, with no downloads.
#
#   sh skills/install/scripts/offline-install.sh
#
# For a machine that cannot reach the package registry. The offline pack is a
# folder holding every file an install would download. Put it at `offline/`
# inside this repo (or set HS_OFFLINE_DIR to where it is). The preflight tells
# you when it has found one, and to run this.
#
# It does what `pnpm install --frozen-lockfile` does, with the repo's own pnpm
# (`sh pnpmw`), but the package files come from the pack: a small server on
# 127.0.0.1 hands them to the install and is stopped when the install ends.
# Every file is still checked against the lockfile. Nothing outside this
# folder is changed.

root=$(cd "$(dirname "$0")/../../.." && pwd)
pack=${HS_OFFLINE_DIR:-$root/offline}

fail() {
  echo "offline-install: $1" >&2
  shift
  for line in "$@"; do echo "                 $line" >&2; done
  exit 1
}

[ -f "$pack/MANIFEST.json" ] || fail "No offline pack at $pack." \
  "Put the pack folder there, or set HS_OFFLINE_DIR to where it is." \
  "With network access, the ordinary install is:   sh pnpmw install --frozen-lockfile"

# The repo's own Node.js, when it has one.
if [ -x "$root/.tools/node/bin/node" ]; then
  PATH="$root/.tools/node/bin:$PATH"
  export PATH
fi
command -v node >/dev/null 2>&1 || fail "Node.js was not found. Get the repo's own copy first:   sh skills/install/scripts/get-node.sh"

tmp=$(mktemp -d 2>/dev/null || echo "/tmp/hs-offline-$$")
mkdir -p "$tmp"
server=""
cleanup() {
  if [ -n "$server" ]; then kill "$server" 2>/dev/null; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 1' INT TERM

# Start the server. It first checks that the pack fits this repo and this machine.
node "$root/skills/install/scripts/offline-registry.mjs" "$pack" "$tmp/port" &
server=$!
port=""
tries=0
while [ "$tries" -lt 50 ]; do
  if [ -s "$tmp/port" ]; then
    port=$(head -n 1 "$tmp/port")
    break
  fi
  if ! kill -0 "$server" 2>/dev/null; then
    server=""
    fail "The offline pack cannot be used. The reason is on the lines above."
  fi
  sleep 0.2
  tries=$((tries + 1))
done
[ -n "$port" ] || fail "The local package server did not start."

echo "offline-install: installing from the offline pack. Nothing is downloaded." >&2

# A proxy setting must not send requests for this machine's own address elsewhere.
NO_PROXY="127.0.0.1,localhost${NO_PROXY:+,$NO_PROXY}"
no_proxy="$NO_PROXY"
npm_config_noproxy="$NO_PROXY"
export NO_PROXY no_proxy npm_config_noproxy

cd "$root" || exit 1
sh "$root/pnpmw" install --frozen-lockfile --registry="http://127.0.0.1:$port/" "$@"
code=$?
if [ "$code" -ne 0 ]; then
  echo "offline-install: the install stopped. A line above saying \"not in the pack\" names a file the pack does not have:" >&2
  echo "                 the pack and this repo are then different versions. Get the newest copy of both." >&2
fi
exit "$code"
