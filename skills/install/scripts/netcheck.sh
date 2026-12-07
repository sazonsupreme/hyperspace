#!/bin/sh
# Checks that this machine can download packages. It changes nothing.
#
#   sh skills/install/scripts/netcheck.sh
#
# Two steps, because the second can fail when the first works: reading a
# package's details from the registry, then downloading a small package file.
# Each step tries once more on failure and gives up after about 20 seconds, so
# a problem shows as a line here, not as an install that seems to hang.
#
# Exits 1 when a step fails, with what was tried, the error, and what to do.

# The repo's own Node.js, when it has one.
here=$(cd "$(dirname "$0")/../../.." && pwd)
if [ -x "$here/.tools/node/bin/node" ]; then
  PATH="$here/.tools/node/bin:$PATH"
  export PATH
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "MISSING  network        Node.js was not found, so downloads cannot be checked. Run: sh skills/install/scripts/get-node.sh"
  exit 1
fi

# A package that is tiny and has been published for years, so no release-age rule holds it back.
package="is-number@7.0.0"
registry=$(npm config get registry 2>/dev/null)
registry=${registry:-https://registry.npmjs.org/}
host=$(printf '%s' "$registry" | sed -e 's#^[a-z]*://##' -e 's#/.*$##')
tmp=$(mktemp -d 2>/dev/null || echo "/tmp/hs-netcheck-$$")
mkdir -p "$tmp/cache" "$tmp/out"
trap 'rm -rf "$tmp"' EXIT

# A private, empty cache: a copy saved earlier must not make a blocked download look fine.
flags="--cache $tmp/cache --prefer-online --fetch-retries=1 --fetch-retry-mintimeout=1000 --fetch-retry-maxtimeout=3000 --fetch-timeout=10000 --loglevel=error"

# The error code npm printed: E503, ENOTFOUND, SELF_SIGNED_CERT_IN_CHAIN, and so on.
code_of() { printf '%s\n' "$1" | sed -n -e 's/^npm error code \(.*\)$/\1/p' -e 's/^npm ERR! code \(.*\)$/\1/p' | head -n 1; }

advise() {
  case "$1" in
    ENOTFOUND | EAI_AGAIN)
      echo "         The name $host could not be found. Check that this machine is online. If an agent is running this in a sandbox, it needs permission to use the network." ;;
    SELF_SIGNED_CERT_IN_CHAIN | DEPTH_ZERO_SELF_SIGNED_CERT | UNABLE_TO_GET_ISSUER_CERT_LOCALLY | UNABLE_TO_VERIFY_LEAF_SIGNATURE | CERT_*)
      echo "         The network presents a certificate this machine's Node.js does not trust, which is usual behind a company proxy."
      echo "         Try the machine's own trusted certificates:   export NODE_USE_SYSTEM_CA=1"
      echo "         Or point at your organisation's certificate file:   export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem"
      echo "         Never turn certificate checking off." ;;
    E401 | E403)
      echo "         $host refused the request. The network may only allow an approved package mirror."
      echo "         Ask which registry to use, then:   export npm_config_registry=<that address>" ;;
    E5* | E429)
      echo "         $host answered but could not serve the file. Wait a minute and run this again."
      echo "         If it keeps happening, the registry or a proxy in between is unavailable: ask which approved mirror to use, then:   export npm_config_registry=<that address>" ;;
    ETIMEDOUT | ECONNRESET | ECONNREFUSED | ESOCKETTIMEDOUT | ERR_SOCKET_TIMEOUT | FETCH_ERROR | EIDLETIMEOUT)
      echo "         $host did not answer in time. Check the connection, a VPN, or a proxy setting (HTTPS_PROXY), then run this again." ;;
    *)
      printf '%s\n' "$2" | sed -n '1,3p' | sed 's/^/         > /'
      echo "         Run the command yourself to see the whole message:   npm view $package version" ;;
  esac
}

no_registry="         If packages cannot be downloaded on this network at all, the offline pack needs no registry: see \"No access to the package registry\" in skills/install/SKILL.md."

# ---- step 1: read the package's details ----------------------------------------
out=$(npm view "$package" version $flags 2>&1)
if [ $? -ne 0 ]; then
  code=$(code_of "$out")
  echo "MISSING  network        Reading package details from $host failed (${code:-no error code})."
  advise "$code" "$out"
  echo "$no_registry"
  exit 1
fi
echo "ok       network        package details can be read from $host"

# ---- step 2: download a package file -------------------------------------------
out=$(cd "$tmp/out" && npm pack "$package" $flags 2>&1)
if [ $? -ne 0 ] || ! ls "$tmp/out"/*.tgz >/dev/null 2>&1; then
  code=$(code_of "$out")
  echo "MISSING  network        Package details can be read from $host, but downloading a package file failed (${code:-no error code})."
  echo "         An install would stop part way. This is a download problem, not a problem with the repo."
  advise "$code" "$out"
  echo "$no_registry"
  exit 1
fi
echo "ok       network        package files can be downloaded from $host"
