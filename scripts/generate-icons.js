/**
 * Icon Generator Script
 * Converts public/icon.svg → all required icon formats
 *
 * Usage:
 *   npm run generate-icons
 *
 * Requirements:
 *   npm install --save-dev sharp @electron/rebuild
 */

import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..')

async function generateIcons() {
  try {
    const sharp = require('sharp')

    const svgPath = path.join(ROOT, 'public', 'icon.svg')
    const svgBuffer = fs.readFileSync(svgPath)

    const sizes = [16, 32, 48, 64, 128, 256, 512, 1024]

    console.log('Generating PNG icons...')

    // Generate PNG at all sizes into build/icons
    for (const size of sizes) {
      const outPath = path.join(ROOT, 'build', 'icons', `${size}x${size}.png`)
      await sharp(svgBuffer)
        .resize(size, size)
        .png()
        .toFile(outPath)
      console.log(`  ✓ ${size}x${size}.png`)
    }

    // Generate 512x512 PNG for public/icon.png
    await sharp(svgBuffer)
      .resize(512, 512)
      .png()
      .toFile(path.join(ROOT, 'public', 'icon.png'))
    console.log('  ✓ public/icon.png')

    // Generate icon.png (512) for build/icons
    await sharp(svgBuffer)
      .resize(512, 512)
      .png()
      .toFile(path.join(ROOT, 'build', 'icons', 'icon.png'))
    console.log('  ✓ build/icons/icon.png')

    console.log('\n✅ PNG icons generated successfully!')
    console.log('\n📝 Next steps:')
    console.log('  • Convert build/icons/256x256.png → build/icons/icon.ico (use https://convertico.com)')
    console.log('  • Convert build/icons/512x512.png → build/icons/icon.icns (use https://cloudconvert.com/png-to-icns)')
    console.log('\n  Or install toml2ice / icns tools for automated conversion.')

  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND' && err.message.includes('sharp')) {
      console.error('❌ sharp is not installed. Run: npm install --save-dev sharp')
    } else {
      throw err
    }
  }
}

generateIcons()
