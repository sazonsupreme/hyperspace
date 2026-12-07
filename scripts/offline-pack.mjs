#!/usr/bin/env node
// Builds the offline pack: every file an install downloads, in one folder, so
// a machine that cannot reach the package registry can still install.
//
//   node scripts/offline-pack.mjs --out ../hyperspace-offline
//
// Run it on a machine with open network access. It needs Node.js 20 or newer
// and curl, and nothing installed in this repo. It writes, inside --out:
//
//   npm/            the package file for every entry in pnpm-lock.yaml that a
//                   Mac (either chip) or an x64 Linux machine installs, plus
//                   the pinned pnpm. Each is checked against the lockfile.
//   node/           the official Node.js build for the same machines, checked
//                   against the SHA-256 that nodejs.org publishes.
//   MANIFEST.json   which lockfile, pnpm and Node.js the pack was built for.
//
// GitHub refuses a file over 100 MB and warns over 50 MB, and a few of these
// are bigger. So a file over 45 MB is stored in pieces, `<name>.part-00`,
// `<name>.part-01` and so on, which are joined again when the pack is used.
//
// Files already in --out that still check out are kept, so a rerun only
// downloads what changed. Files in npm/ and node/ that are no longer wanted
// are removed. Nothing else in --out is touched.
//
// Options:
//   --platforms darwin-arm64,darwin-x64,linux-x64   which machines to cover
//   --registry <address>     where to download packages from
//   --node-dist <address>    a mirror of https://nodejs.org/dist, or a folder laid out like it
//   --no-node                leave Node.js out
//
// The folder is used by skills/install/scripts/offline-install.sh.

import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { copyFile, mkdir, open, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// ---- options -------------------------------------------------------------------
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const at = args.indexOf(name)
  return at >= 0 && args[at + 1] ? args[at + 1] : fallback
}
const out = option('--out')
if (!out) {
  console.error('offline-pack: say where to write the pack:   node scripts/offline-pack.mjs --out <folder>')
  process.exit(1)
}
const outDir = resolve(out)
const platforms = option('--platforms', 'darwin-arm64,darwin-x64,linux-x64')
  .split(',')
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => {
    const [os, cpu] = entry.split('-')
    return { name: entry, os, cpu }
  })
const registry = option('--registry', 'https://registry.npmjs.org').replace(/\/+$/, '')
const nodeDist = option('--node-dist', 'https://nodejs.org/dist').replace(/\/+$/, '')
const withNode = !args.includes('--no-node')

// ---- small helpers -------------------------------------------------------------
function run(command, commandArgs) {
  return new Promise((done) => {
    const child = spawn(command, commandArgs, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', (error) => done({ code: 1, stderr: String(error) }))
    child.on('close', (code) => done({ code, stderr }))
  })
}

// curl, because it honours the machine's proxy and certificate settings.
async function download(from, to) {
  await mkdir(dirname(to), { recursive: true })
  const partial = `${to}.partial`
  if (!/^https?:\/\//.test(from)) {
    await copyFile(from, partial)
  } else {
    const result = await run('curl', ['-fsSL', '--retry', '3', '--connect-timeout', '20', '--max-time', '900', '-o', partial, from])
    if (result.code !== 0) {
      await rm(partial, { force: true })
      throw new Error(`could not download ${from}: ${result.stderr.trim() || `curl exit ${result.code}`}`)
    }
  }
  return partial
}

// The hash of one file, or of several pieces read one after another.
async function hashOf(files, algorithm, encoding) {
  const hash = createHash(algorithm)
  for (const file of [files].flat()) {
    await new Promise((done, fail) => {
      createReadStream(file)
        .on('data', (chunk) => hash.update(chunk))
        .on('error', fail)
        .on('end', done)
    })
  }
  return hash.digest(encoding)
}

// An integrity value looks like `sha512-<base64>`.
async function matches(files, integrity) {
  const dash = integrity.indexOf('-')
  const algorithm = integrity.slice(0, dash)
  return (await hashOf(files, algorithm, 'base64')) === integrity.slice(dash + 1)
}

// ---- big files are stored in pieces --------------------------------------------
const PIECE = 45 * 1048576
const pieceName = (file, index) => `${file}.part-${String(index).padStart(2, '0')}`

// What is in the pack for this file now: the file itself, or its pieces in order.
function stored(file) {
  if (existsSync(file)) return [file]
  const pieces = []
  while (existsSync(pieceName(file, pieces.length))) pieces.push(pieceName(file, pieces.length))
  return pieces
}

async function clear(file) {
  for (const old of stored(file)) await rm(old, { force: true })
}

// A file that is already here and checks out, but is whole and too big, gets cut into pieces.
async function settle(here, file) {
  if (here.length !== 1 || (await stat(here[0])).size <= PIECE) return here
  const partial = `${file}.partial`
  await rename(here[0], partial)
  return put(partial, file)
}

// Puts a checked download in place, in pieces when it is big. Returns what was written.
async function put(partial, file) {
  await clear(file)
  const size = (await stat(partial)).size
  if (size <= PIECE) {
    await rename(partial, file)
    return [file]
  }
  const source = await open(partial, 'r')
  const written = []
  try {
    for (let offset = 0; offset < size; offset += PIECE) {
      const name = pieceName(file, written.length)
      await new Promise((done, fail) => {
        source
          .createReadStream({ start: offset, end: Math.min(offset + PIECE, size) - 1, autoClose: false })
          .on('error', fail)
          .pipe(createWriteStream(name))
          .on('error', fail)
          .on('finish', done)
      })
      written.push(name)
    }
  } finally {
    await source.close()
  }
  await rm(partial, { force: true })
  return written
}

async function inBatches(items, size, work) {
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await work(items[next++])
    }),
  )
}

async function filesUnder(folder) {
  if (!existsSync(folder)) return []
  const found = []
  for (const entry of await readdir(folder, { withFileTypes: true, recursive: true })) {
    if (entry.isFile()) found.push(join(entry.parentPath, entry.name))
  }
  return found
}

// ---- which packages the lockfile asks for --------------------------------------
// The `packages:` section has one entry per package: a `name@version:` line,
// then its integrity and, for packages built for one kind of machine, the
// machines it is for.
function readLockfile(text) {
  const lines = text.split('\n')
  const start = lines.indexOf('packages:')
  if (start < 0) throw new Error('pnpm-lock.yaml has no packages section')
  const packages = []
  let current = null
  for (let at = start + 1; at < lines.length; at += 1) {
    const line = lines[at]
    if (/^\S/.test(line)) break
    const key = /^ {2}'?([^'\s][^']*?)'?:$/.exec(line)
    if (key) {
      const split = key[1].lastIndexOf('@')
      current = { name: key[1].slice(0, split), version: key[1].slice(split + 1) }
      packages.push(current)
      continue
    }
    if (!current) continue
    const integrity = /^ {4}resolution: \{integrity: ([^,}\s]+)/.exec(line)
    if (integrity) current.integrity = integrity[1]
    if (/^ {4}resolution: \{.*tarball:/.test(line)) current.elsewhere = true
    const list = /^ {4}(os|cpu|libc): \[(.*)\]$/.exec(line)
    if (list) current[list[1]] = list[2].split(',').map((value) => value.trim().replace(/^'|'$/g, ''))
  }
  return packages
}

// The rule the package manager uses: a list may name what is allowed, or what is not with a leading `!`.
function allows(list, value) {
  if (!list) return true
  if (list.includes(`!${value}`)) return false
  const named = list.filter((entry) => !entry.startsWith('!'))
  return named.length === 0 || named.includes(value)
}

function wantedOn(entry, platform) {
  if (!allows(entry.os, platform.os) || !allows(entry.cpu, platform.cpu)) return false
  // Linux builds come in two kinds. The ordinary one is glibc.
  if (platform.os === 'linux' && entry.libc && !entry.libc.includes('glibc')) return false
  return true
}

const fileFor = (name, version) => join('npm', name, '-', `${name.split('/').pop()}-${version}.tgz`)
const addressFor = (name, version) => `${registry}/${name}/-/${name.split('/').pop()}-${version}.tgz`

// ---- the work ------------------------------------------------------------------
const lockText = await readFile(join(root, 'pnpm-lock.yaml'), 'utf8')
const lockfileSha256 = createHash('sha256').update(lockText).digest('hex')
const all = readLockfile(lockText)

const unusable = all.filter((entry) => !entry.integrity || entry.elsewhere)
if (unusable.length > 0) {
  console.error('offline-pack: these lockfile entries do not come from the registry with an integrity value, so they cannot be packed:')
  for (const entry of unusable) console.error(`  ${entry.name}@${entry.version}`)
  process.exit(1)
}

const wanted = all.filter((entry) => platforms.some((platform) => wantedOn(entry, platform)))

// The pinned pnpm is not in the lockfile. Its integrity comes from the registry.
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const pnpmVersion = /^pnpm@(\d[\d.]*)/.exec(manifest.packageManager ?? '')?.[1]
if (!pnpmVersion) {
  console.error('offline-pack: package.json does not pin a pnpm version.')
  process.exit(1)
}
await mkdir(outDir, { recursive: true })
const details = await download(`${registry}/pnpm/${pnpmVersion}`, join(outDir, '.pnpm-details'))
const pnpmIntegrity = JSON.parse(await readFile(details, 'utf8')).dist?.integrity
await rm(details, { force: true })
if (!pnpmIntegrity) {
  console.error(`offline-pack: the registry gave no integrity value for pnpm ${pnpmVersion}.`)
  process.exit(1)
}
wanted.push({ name: 'pnpm', version: pnpmVersion, integrity: pnpmIntegrity })

console.error(`offline-pack: ${wanted.length} package files for ${platforms.map((platform) => platform.name).join(', ')} (${all.length} in the lockfile)`)

let fetched = 0
let kept = 0
const failures = []
// Every file the pack should hold when this is done, pieces included.
const keep = new Set()
const remember = (files) => files.forEach((file) => keep.add(relative(outDir, file)))
await inBatches(wanted, 12, async (entry) => {
  const target = join(outDir, fileFor(entry.name, entry.version))
  try {
    const here = stored(target)
    if (here.length > 0 && (await matches(here, entry.integrity))) {
      kept += 1
      remember(await settle(here, target))
      return
    }
    const partial = await download(addressFor(entry.name, entry.version), target)
    if (!(await matches(partial, entry.integrity))) {
      await rm(partial, { force: true })
      throw new Error(`${entry.name}@${entry.version} does not match its integrity value, so it was thrown away`)
    }
    remember(await put(partial, target))
    fetched += 1
    if (fetched % 100 === 0) console.error(`offline-pack: ${fetched} downloaded...`)
  } catch (error) {
    failures.push(error.message)
  }
})
if (failures.length > 0) {
  console.error(`offline-pack: ${failures.length} package files could not be packed:`)
  for (const failure of failures.slice(0, 20)) console.error(`  ${failure}`)
  process.exit(1)
}
console.error(`offline-pack: packages done (${fetched} downloaded, ${kept} already here)`)

// ---- Node.js -------------------------------------------------------------------
const nodeMajor = (await readFile(join(root, '.node-version'), 'utf8')).trim().replace(/^v/, '').split('.')[0]
const nodeFolder = join('node', `latest-v${nodeMajor}.x`)
let nodeVersion = null
if (withNode) {
  const sumsPartial = await download(`${nodeDist}/latest-v${nodeMajor}.x/SHASUMS256.txt`, join(outDir, '.node-sums'))
  const sums = (await readFile(sumsPartial, 'utf8')).split('\n')
  await rm(sumsPartial, { force: true })
  const lines = []
  for (const platform of platforms) {
    const pattern = new RegExp(`^([0-9a-f]{64}) {2}(node-(v[0-9.]+)-${platform.os}-${platform.cpu}\\.tar\\.gz)$`)
    const found = sums.map((line) => pattern.exec(line)).find(Boolean)
    if (!found) {
      console.error(`offline-pack: ${nodeDist} lists no Node.js ${nodeMajor} build for ${platform.name}.`)
      process.exit(1)
    }
    const [line, sha256, file, version] = found
    nodeVersion = version
    const target = join(outDir, nodeFolder, file)
    const here = stored(target)
    if (here.length > 0 && (await hashOf(here, 'sha256', 'hex')) === sha256) {
      remember(await settle(here, target))
    } else {
      const partial = await download(`${nodeDist}/latest-v${nodeMajor}.x/${file}`, target)
      if ((await hashOf(partial, 'sha256', 'hex')) !== sha256) {
        await rm(partial, { force: true })
        console.error(`offline-pack: ${file} does not match its published checksum, so it was thrown away.`)
        process.exit(1)
      }
      remember(await put(partial, target))
      console.error(`offline-pack: Node.js ${version} for ${platform.name} downloaded`)
    }
    lines.push(line)
  }
  const sumsFile = join(outDir, nodeFolder, 'SHASUMS256.txt')
  await writeFile(sumsFile, `${lines.join('\n')}\n`)
  remember([sumsFile])
}

// ---- remove what is no longer wanted -------------------------------------------
let removed = 0
for (const folder of ['npm', 'node']) {
  for (const file of await filesUnder(join(outDir, folder))) {
    if (!keep.has(relative(outDir, file))) {
      await rm(file, { force: true })
      removed += 1
    }
  }
}

// ---- say what the pack is for ---------------------------------------------------
let bytes = 0
let largest = { bytes: 0, file: '' }
for (const file of keep) {
  const size = (await stat(join(outDir, file))).size
  bytes += size
  if (size > largest.bytes) largest = { bytes: size, file }
}
await writeFile(
  join(outDir, 'MANIFEST.json'),
  `${JSON.stringify(
    {
      format: 1,
      lockfileSha256,
      pnpm: pnpmVersion,
      node: nodeVersion,
      platforms: platforms.map((platform) => platform.name),
      packageFiles: wanted.length,
      bytes,
    },
    null,
    2,
  )}\n`,
)

const megabytes = (value) => `${(value / 1048576).toFixed(1)} MB`
console.error(`offline-pack: done. ${keep.size} files, ${megabytes(bytes)}. Largest: ${largest.file} (${megabytes(largest.bytes)}). ${removed} old files removed.`)
