/**
 * EasyRent — Icon Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Generates every platform icon from a single source PNG.
 *
 * SOURCE: build/icons/source.png  (≥ 1024×1024 recommended)
 *
 * Outputs:
 *   build/icons/{16,24,32,48,64,128,256,512,1024}.png   ← Linux icon cascade
 *   build/icons/icon.png                                 ← 1024×1024 master
 *   build/icons/icon.ico                                 ← Windows multi-size
 *   build/icons/icon.icns                                ← macOS (pure Node)
 *   public/icon.png                                      ← 512×512 renderer icon
 *
 * Usage:
 *   node build/generate-icons.mjs
 *   node build/generate-icons.mjs --source path/to/custom.png
 */

import sharp from 'sharp';
import fs    from 'fs';    
import path  from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(__dirname, 'icons');
const PUBLIC    = path.join(ROOT, 'public');

// ─── CLI arg: --source <file> ────────────────────────────────────────────────
const sourceArgIdx = process.argv.indexOf('--source');
const SOURCE_PNG =
  sourceArgIdx !== -1 && process.argv[sourceArgIdx + 1]
    ? path.resolve(process.cwd(), process.argv[sourceArgIdx + 1])
    : path.join(ICONS_DIR, 'source.png');

// ─── Sizes ───────────────────────────────────────────────────────────────────
const PNG_SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]; // embedded in icon.ico

// macOS ICNS OSType → size mapping
// https://en.wikipedia.org/wiki/Apple_Icon_Image_format
const ICNS_ENTRIES = [
  { size:   16, osType: 'icp4' },
  { size:   32, osType: 'icp5' },
  { size:   64, osType: 'icp6' },
  { size:  128, osType: 'ic07' },
  { size:  256, osType: 'ic08' },
  { size:  512, osType: 'ic09' },
  { size: 1024, osType: 'ic10' }, // 512@2x retina
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function ensureDirs() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC,    { recursive: true });
}

function checkSource() {
  if (!fs.existsSync(SOURCE_PNG)) {
    console.error('\n  ✗  Source icon not found:', SOURCE_PNG);
    console.error('\n  Please save your 1024×1024 PNG as:');
    console.error(`     ${SOURCE_PNG}`);
    console.error('\n  Then re-run:  npm run generate-icons\n');
    process.exit(1);
  }
}

/** Returns a sharp pipeline resized to size×size from SOURCE_PNG */
function resized(size) {
  return sharp(SOURCE_PNG)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9, adaptiveFiltering: true });
}

// ─── Step 1: PNG cascade ─────────────────────────────────────────────────────
async function generatePNGs() {
  console.log('\n  Generating PNG sizes…');

  for (const size of PNG_SIZES) {
    const dest = path.join(ICONS_DIR, `${size}.png`);
    await resized(size).toFile(dest);
    console.log(`    ✓  ${size}×${size}  →  ${path.relative(ROOT, dest)}`);
  }

  // {N}x{N}.png — electron-builder Linux directory format
  // (electron-builder scans the icon dir for files matching /^(\d+)x\1\.png$/)
  console.log('    └─ Also writing {N}x{N}.png aliases for Linux directory support…');
  for (const size of PNG_SIZES) {
    const dest = path.join(ICONS_DIR, `${size}x${size}.png`);
    await resized(size).toFile(dest);
  }
  console.log(`    ✓  ${PNG_SIZES.map(s => `${s}x${s}`).join(', ')} → build/icons/{N}x{N}.png`);

  // icon.png = 1024 master inside build/icons
  const masterDest = path.join(ICONS_DIR, 'icon.png');
  await resized(1024).toFile(masterDest);
  console.log(`    ✓  1024×1024  →  ${path.relative(ROOT, masterDest)}  (master)`);

  // public/icon.png = 512×512 used by renderer and packaging fallback
  const publicDest = path.join(PUBLIC, 'icon.png');
  await resized(512).toFile(publicDest);
  console.log(`    ✓  512×512   →  ${path.relative(ROOT, publicDest)}  (renderer)`);
}

// ─── Step 2: Windows ICO ─────────────────────────────────────────────────────
// https://en.wikipedia.org/wiki/ICO_(file_format)
async function buildICO() {
  console.log('\n  Building Windows icon.ico…');

  const pngBuffers = await Promise.all(
    ICO_SIZES.map(s =>
      sharp(SOURCE_PNG)
        .resize(s, s, { fit: 'cover', position: 'centre' })
        .png({ compressionLevel: 6 })
        .toBuffer()
    )
  );

  const HEADER_SIZE    = 6;
  const DIR_ENTRY_SIZE = 16;
  const n = ICO_SIZES.length;

  let offset = HEADER_SIZE + DIR_ENTRY_SIZE * n;
  const entries = ICO_SIZES.map((size, i) => {
    const e = { size, buf: pngBuffers[i], offset };
    offset += pngBuffers[i].length;
    return e;
  });

  // File header
  const header = Buffer.alloc(HEADER_SIZE);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(n, 4); // image count

  // Directory entries
  const dir = Buffer.alloc(DIR_ENTRY_SIZE * n);
  entries.forEach(({ size, buf, offset: off }, i) => {
    const b = i * DIR_ENTRY_SIZE;
    dir.writeUInt8(size >= 256 ? 0 : size, b);     // width  (0 = 256)
    dir.writeUInt8(size >= 256 ? 0 : size, b + 1); // height (0 = 256)
    dir.writeUInt8(0,  b + 2); // colour count
    dir.writeUInt8(0,  b + 3); // reserved
    dir.writeUInt16LE(1,  b + 4); // colour planes
    dir.writeUInt16LE(32, b + 6); // bits per pixel
    dir.writeUInt32LE(buf.length, b + 8);  // image data size
    dir.writeUInt32LE(off,        b + 12); // image data offset
  });

  const icoBuf = Buffer.concat([header, dir, ...entries.map(e => e.buf)]);
  const dest   = path.join(ICONS_DIR, 'icon.ico');
  fs.writeFileSync(dest, icoBuf);
  console.log(`    ✓  icon.ico  (${(icoBuf.length / 1024).toFixed(0)} KB, sizes: ${ICO_SIZES.join(', ')})`);
}

// ─── Step 3: macOS ICNS (pure Node.js — no iconutil required) ────────────────
// https://en.wikipedia.org/wiki/Apple_Icon_Image_format
async function buildICNS() {
  console.log('\n  Building macOS icon.icns…');

  const pngBuffers = await Promise.all(
    ICNS_ENTRIES.map(({ size }) =>
      sharp(SOURCE_PNG)
        .resize(size, size, { fit: 'cover', position: 'centre' })
        .png({ compressionLevel: 9 })
        .toBuffer()
    )
  );

  // Each chunk: 4-byte OSType + 4-byte length (BE, includes 8-byte header) + PNG data
  const chunks = ICNS_ENTRIES.map(({ osType }, i) => {
    const pngData     = pngBuffers[i];
    const chunkHeader = Buffer.alloc(8);
    chunkHeader.write(osType, 0, 'ascii');
    chunkHeader.writeUInt32BE(pngData.length + 8, 4);
    return Buffer.concat([chunkHeader, pngData]);
  });

  const body       = Buffer.concat(chunks);
  const fileHeader = Buffer.alloc(8);
  fileHeader.write('icns', 0, 'ascii');
  fileHeader.writeUInt32BE(body.length + 8, 4); // total file size

  const icnsBuf = Buffer.concat([fileHeader, body]);
  const dest    = path.join(ICONS_DIR, 'icon.icns');
  fs.writeFileSync(dest, icnsBuf);
  const sizeList = ICNS_ENTRIES.map(e => `${e.size}px`).join(', ');
  console.log(`    ✓  icon.icns  (${(icnsBuf.length / 1024).toFixed(0)} KB, sizes: ${sizeList})`);
}

// ─── Step 4: Keep source for future re-runs ───────────────────────────────────
async function archiveSource() {
  const dest = path.join(ICONS_DIR, 'source.png');
  if (path.resolve(SOURCE_PNG) !== path.resolve(dest) && fs.existsSync(SOURCE_PNG)) {
    const srcStat  = fs.statSync(SOURCE_PNG);
    const destStat = fs.existsSync(dest) ? fs.statSync(dest) : null;
    if (!destStat || srcStat.size !== destStat.size) {
      fs.copyFileSync(SOURCE_PNG, dest);
      console.log(`\n    ✓  Saved source copy  →  ${path.relative(ROOT, dest)}`);
    }
  }
}

// ─── Summary ─────────────────────────────────────────────────────────────────
function printSummary() {
  const checks = [
    { file: 'build/icons/icon.ico',   label: 'Windows  (NSIS installer, taskbar)'   },
    { file: 'build/icons/icon.icns',  label: 'macOS    (Dock, Finder, DMG)'          },
    { file: 'build/icons/512.png',    label: 'Linux    (AppImage — linux.icon file)' },
    { file: 'build/icons/512x512.png',label: 'Linux    (AppImage — dir format alt)'  },
    { file: 'public/icon.png',        label: 'Renderer (BrowserWindow + Tray icon)'  },
  ];
  console.log('\n  ─────────────────────────────────────────────────────');
  console.log('  electron-builder icon references:');
  console.log('  ─────────────────────────────────────────────────────');
  for (const { file, label } of checks) {
    const ok = fs.existsSync(path.join(ROOT, file));
    console.log(`  ${ok ? '✓' : '✗'}  ${file.padEnd(28)} ${label}`);
  }
  console.log('  ─────────────────────────────────────────────────────\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🎨  EasyRent — Icon Generator');
  console.log(`    Source : ${path.relative(ROOT, SOURCE_PNG)}`);
  console.log('    ─────────────────────────────────────────────────────');

  ensureDirs();
  checkSource();

  await generatePNGs();
  await buildICO();
  await buildICNS();
  await archiveSource();

  printSummary();
  console.log('✅  All icons generated successfully.\n');
}

main().catch(err => {
  console.error('\n✗  Icon generation failed:', err.message);
  process.exit(1);
});
