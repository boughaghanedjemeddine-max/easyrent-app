/**
 * fix-wincss-cache.mjs
 * حل مشكلة winCodeSign symlinks على Windows بدون صلاحيات Admin
 * يستخرج أدوات التوقيع ويُنشئ ملفات عادية بدلاً من الروابط الرمزية
 */
import { createWriteStream, existsSync, mkdirSync, writeFileSync, readdirSync, statSync, readFileSync, copyFileSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync, spawnSync } from 'node:child_process'
import { get as httpsGet } from 'node:https'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CACHE_DIR  = join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache', 'winCodeSign')
const SIGN_URL   = 'https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z'
const SIGN_DIR   = join(CACHE_DIR, 'winCodeSign-2.6.0')
const SZ_EXE     = join(__dirname, '..', 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe')

// ✅ Already extracted?
if (existsSync(join(SIGN_DIR, 'windows'))) {
  console.log('✅ winCodeSign already cached — skipping')
  process.exit(0)
}

console.log('📦 Fixing winCodeSign cache...')
mkdirSync(CACHE_DIR, { recursive: true })
mkdirSync(SIGN_DIR,  { recursive: true })

const archivePath = join(CACHE_DIR, 'winCodeSign-2.6.0.7z')

// ── Download ──────────────────────────────────────────────────────────────────
async function download(url, dest) {
  return new Promise((resolve, reject) => {
    if (existsSync(dest)) { resolve(); return }
    console.log('⬇  Downloading winCodeSign...')
    const file = createWriteStream(dest)
    const request = (u) => httpsGet(u, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        request(res.headers.location); return
      }
      res.pipe(file)
      file.on('finish', () => { file.close(); resolve() })
      file.on('error', reject)
    })
    request(url)
  })
}

// ── Extract ignoring symlink errors ──────────────────────────────────────────
function extractIgnoreSymlinks(archive, outDir) {
  console.log('📂 Extracting (ignoring symlink errors)...')
  // Run 7za — we don't care about exit code 2 (partial errors)
  const result = spawnSync(SZ_EXE, ['x', '-snl', '-y', `-o${outDir}`, archive], {
    encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024
  })
  // exit code 2 = warnings only (symlink failures) — treat as success
  if (result.status !== 0 && result.status !== 2) {
    throw new Error(`7za failed with code ${result.status}: ${result.stderr}`)
  }
  console.log(`✅ Extracted (status=${result.status})`)
}

// ── Stub any missing symlink dylib files ──────────────────────────────────────
function stubMissingFiles(dir) {
  if (!existsSync(dir)) return
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      stubMissingFiles(full)
    } else if (!entry.isSymbolicLink() && !existsSync(full)) {
      // file is listed but doesn't exist (broken symlink) — create empty stub
      writeFileSync(full, '')
    }
  }
}

// ── Create known missing stub files ───────────────────────────────────────────
function createDylibStubs(baseDir) {
  const darwinLibs = ['libcrypto.dylib', 'libssl.dylib']
  const search = (d) => {
    if (!existsSync(d)) return
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name)
      if (entry.isDirectory()) {
        search(full)
      } else if (darwinLibs.includes(entry.name) && !existsSync(full)) {
        writeFileSync(full, '')
        console.log(`  📄 Created stub: ${full}`)
      }
    }
  }
  // Also create darwin lib dirs proactively
  const darwinLib = join(baseDir, 'darwin', '10.12', 'lib')
  if (!existsSync(darwinLib)) {
    mkdirSync(darwinLib, { recursive: true })
  }
  for (const lib of darwinLibs) {
    const fp = join(darwinLib, lib)
    if (!existsSync(fp)) {
      writeFileSync(fp, '')
      console.log(`  📄 Created stub: ${fp}`)
    }
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
try {
  await download(SIGN_URL, archivePath)
  extractIgnoreSymlinks(archivePath, SIGN_DIR)
  createDylibStubs(SIGN_DIR)
  console.log('\n✅ winCodeSign cache fixed successfully!\n')
} catch (err) {
  console.error('❌ Failed to fix winCodeSign cache:', err.message)
  console.error('   Try running as Administrator.\n')
  process.exit(1)
}
