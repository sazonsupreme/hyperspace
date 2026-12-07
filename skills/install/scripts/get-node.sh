#!/bin/sh
# Puts Node.js inside this folder, for a machine that has none or an older one.
#
#   sh skills/install/scripts/get-node.sh
#
# It needs no admin rights and changes nothing outside this folder: no other
# project's Node.js is replaced, and no shell profile is edited. It downloads
# the official build for this machine from nodejs.org (about 50 MB), checks it
# against the SHA-256 that nodejs.org publishes, and unpacks it into
# .tools/node. From then on `sh pnpmw`, the preflight and the network check
# use it by themselves.
#
# The version is the one in .node-version. Where to download from can be
# changed for an organisation's own mirror of nodejs.org/dist:
#   HS_NODE_DIST_URL=https://mirror.example/node/dist sh skills/install/scripts/get-node.sh
#
# When an offline pack is in this folder (offline/, or where HS_OFFLINE_DIR
# points) and holds Node.js for this machine, it is taken from there and
# nothing is downloaded. The checksum is checked the same way.

root=$(cd "$(dirname "$0")/../../.." && pwd)
tools="$root/.tools"
want=$(tr -d ' \n\r' <"$root/.node-version" 2>/dev/null | sed 's/^v//' | cut -d. -f1)
want=${want:-24}
dist=${HS_NODE_DIST_URL:-https://nodejs.org/dist}
pack=${HS_OFFLINE_DIR:-$root/offline}

fail() {
  echo "get-node: $1" >&2
  shift
  for line in "$@"; do echo "          $line" >&2; done
  exit 1
}

# ---- already here? --------------------------------------------------------------
if [ -x "$tools/node/bin/node" ]; then
  have=$("$tools/node/bin/node" -v 2>/dev/null)
  if [ "$(printf '%s' "$have" | sed 's/^v//' | cut -d. -f1)" = "$want" ]; then
    echo "get-node: Node.js $have is already in .tools/node. Nothing to do."
    exit 0
  fi
fi

# ---- which build this machine needs --------------------------------------------
case "$(uname -s)" in
  Darwin) os="darwin" ;;
  Linux) os="linux" ;;
  *) fail "$(uname -s) is not supported. Use macOS or Linux (on Windows, use WSL2)." ;;
esac
case "$(uname -m)" in
  arm64 | aarch64) arch="arm64" ;;
  x86_64 | amd64) arch="x64" ;;
  *) fail "This processor ($(uname -m)) has no Node.js build this script knows." ;;
esac
# An Apple silicon Mac can report x86_64 from a translated terminal. Take the build made for the chip.
if [ "$os" = "darwin" ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = "1" ]; then arch="arm64"; fi

# ---- from the offline pack, when it has Node.js for this machine ----------------
from_pack=0
if [ -z "${HS_NODE_DIST_URL:-}" ] && grep -qE "  node-v[0-9.]+-$os-$arch\.tar\.gz\$" "$pack/node/latest-v$want.x/SHASUMS256.txt" 2>/dev/null; then
  dist="$pack/node"
  from_pack=1
fi
base="$dist/latest-v$want.x"

# ---- a way to get a file, and a way to check what arrived -----------------------
# From a folder: the file itself, or its pieces joined (big files are stored as <file>.part-00, .part-01...).
copy() {
  if [ -f "$1" ]; then
    cp "$1" "$2"
  elif [ -f "$1.part-00" ]; then
    cat "$1".part-* >"$2"
  else
    return 1
  fi
}
if [ "$from_pack" = "1" ]; then
  fetch() { copy "$1" "$2"; }
elif command -v curl >/dev/null 2>&1; then
  fetch() { curl -fsSL --retry 2 --connect-timeout 15 --max-time 900 -o "$2" "$1"; }
elif command -v wget >/dev/null 2>&1; then
  fetch() { wget -q --tries=3 --timeout=30 -O "$2" "$1"; }
else
  fail "Neither curl nor wget was found, so nothing can be downloaded."
fi
if command -v shasum >/dev/null 2>&1; then
  sum_of() { shasum -a 256 "$1" | cut -d' ' -f1; }
elif command -v sha256sum >/dev/null 2>&1; then
  sum_of() { sha256sum "$1" | cut -d' ' -f1; }
else
  fail "Neither shasum nor sha256sum was found, so the download could not be checked. Nothing was installed."
fi

tmp=$(mktemp -d 2>/dev/null || echo "/tmp/hs-get-node-$$")
mkdir -p "$tmp"
trap 'rm -rf "$tmp"' EXIT

blocked() {
  fail "$1" \
    "If this machine is on a company network, the site may be blocked or its certificate replaced." \
    "Ask whether there is an approved mirror of nodejs.org/dist, then run:" \
    "  HS_NODE_DIST_URL=<that address> sh skills/install/scripts/get-node.sh" \
    "Or download the file by hand in a browser and follow skills/install/SKILL.md, step 2."
}

# ---- the list of published builds, with their checksums -------------------------
if [ "$from_pack" = "1" ]; then
  echo "get-node: taking Node.js $want for $os-$arch from the offline pack. Nothing is downloaded." >&2
else
  echo "get-node: looking up the newest Node.js $want for $os-$arch at $base" >&2
fi
fetch "$base/SHASUMS256.txt" "$tmp/sums" || blocked "Could not read $base/SHASUMS256.txt."
line=$(grep -E "  node-v[0-9.]+-$os-$arch\.tar\.gz\$" "$tmp/sums" | head -n 1)
[ -n "$line" ] || fail "nodejs.org lists no Node.js $want build for $os-$arch."
expected=$(printf '%s' "$line" | cut -d' ' -f1)
file=$(printf '%s' "$line" | sed 's/^[0-9a-f]*  //')

# ---- download, check, unpack ----------------------------------------------------
[ "$from_pack" = "1" ] || echo "get-node: downloading $file" >&2
fetch "$base/$file" "$tmp/$file" || blocked "Could not download $base/$file."
actual=$(sum_of "$tmp/$file")
if [ "$actual" != "$expected" ]; then
  fail "The download does not match its published checksum, so it was thrown away. Nothing was installed." \
    "expected $expected" \
    "got      $actual" \
    "Run this again. If it happens twice, something on the network is changing the file: stop and report it."
fi
echo "get-node: checksum matches" >&2

mkdir -p "$tmp/unpacked"
tar -xzf "$tmp/$file" -C "$tmp/unpacked" --strip-components=1 || fail "Could not unpack $file."
[ -x "$tmp/unpacked/bin/node" ] || fail "The unpacked download has no bin/node in it."
got=$("$tmp/unpacked/bin/node" -v 2>/dev/null) || fail "The downloaded Node.js does not run on this machine." "A security tool may be stopping programs that run from this folder. Report this to the person."

# Only ever this script's own folder is replaced.
mkdir -p "$tools"
rm -rf "$tools/node"
mv "$tmp/unpacked" "$tools/node" || fail "Could not move Node.js into .tools/node."

echo "get-node: Node.js $got is in .tools/node, for this folder only."
echo "get-node: next, run the preflight again:   sh skills/install/scripts/preflight.sh"
