// Serves the package files in an offline pack to the install, on this machine only.
//
//   node skills/install/scripts/offline-registry.mjs <pack folder> <port file>
//   node skills/install/scripts/offline-registry.mjs --check <pack folder>
//
// The install asks a registry for each package file by a fixed address,
// `<registry>/<name>/-/<file>.tgz`. This answers those requests from the pack
// folder, so nothing is downloaded. It listens on 127.0.0.1 only, on a free
// port that it writes to <port file>, and is stopped by offline-install.sh
// when the install ends. The install still checks every file against the
// lockfile, so a damaged pack fails loudly.
//
// `--check` only says whether the pack fits this copy of the repo and this
// machine. Exit 0: it fits. Exit 3: built for another version of the repo.
// Exit 4: it does not cover this kind of machine. Exit 1: not a pack.

import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const args = process.argv.slice(2)
const checkOnly = args[0] === '--check'
const pack = resolve(args[checkOnly ? 1 : 0] ?? join(root, 'offline'))
const portFile = checkOnly ? null : args[1]

// ---- does the pack fit? --------------------------------------------------------
let manifest
try {
  manifest = JSON.parse(readFileSync(join(pack, 'MANIFEST.json'), 'utf8'))
} catch {
  console.error(`offline: ${pack} is not an offline pack: it has no MANIFEST.json.`)
  process.exit(1)
}
const lockfile = createHash('sha256').update(readFileSync(join(root, 'pnpm-lock.yaml'))).digest('hex')
if (manifest.lockfileSha256 !== lockfile) {
  console.error('offline: the offline pack was built for a different version of this repo.')
  console.error('         Get the newest copy of both, so they match. An install from this pack would stop part way.')
  process.exit(3)
}
const machine = `${process.platform}-${process.arch}`
if (!Array.isArray(manifest.platforms) || !manifest.platforms.includes(machine)) {
  console.error(`offline: the offline pack covers ${(manifest.platforms ?? []).join(', ')}, not this machine (${machine}).`)
  process.exit(4)
}
if (checkOnly) {
  console.log(`matches this copy of the repo and covers ${machine}`)
  process.exit(0)
}
if (!portFile) {
  console.error('offline: say where to write the port:   node offline-registry.mjs <pack folder> <port file>')
  process.exit(1)
}

// ---- answer requests for package files -----------------------------------------
const store = join(pack, 'npm')

// The file itself, or its pieces in order: files over 45 MB are stored as `<file>.part-00`, `.part-01`...
function stored(file) {
  if (existsSync(file)) return [file]
  const pieces = []
  for (;;) {
    const piece = `${file}.part-${String(pieces.length).padStart(2, '0')}`
    if (!existsSync(piece)) return pieces
    pieces.push(piece)
  }
}

function send(response, pieces, at = 0) {
  if (at === pieces.length) return response.end()
  createReadStream(pieces[at])
    .on('error', () => response.destroy())
    .on('end', () => send(response, pieces, at + 1))
    .pipe(response, { end: false })
}

const server = createServer((request, response) => {
  let wanted
  try {
    wanted = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname).replace(/^\/+/, '')
  } catch {
    wanted = ''
  }
  // Only `name/-/file.tgz` or `@scope/name/-/file.tgz`, and never a path that climbs out of the pack.
  const file = resolve(store, wanted)
  const safe = /^(@[^/]+\/)?[^/]+\/-\/[^/]+\.tgz$/.test(wanted) && !wanted.includes('..') && file.startsWith(store + sep)
  const pieces = safe ? stored(file) : []
  if (pieces.length === 0) {
    console.error(`offline: not in the pack: ${request.url}`)
    response.writeHead(404, { 'content-type': 'application/json' })
    response.end('{"error":"not in the offline pack"}')
    return
  }
  const length = pieces.reduce((total, piece) => total + statSync(piece).size, 0)
  response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': length })
  if (request.method === 'HEAD') return response.end()
  send(response, pieces)
})

server.listen(0, '127.0.0.1', () => {
  writeFileSync(portFile, `${server.address().port}\n`)
})
