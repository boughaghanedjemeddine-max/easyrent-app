# EasyRent - App Icons

## Required Icon Files

Place the following icon files in this directory before building:

| File | Size | Platform | Description |
|------|------|----------|-------------|
| `icon.ico` | 256x256 | Windows | Windows installer and taskbar icon |
| `icon.icns` | 512x512 | macOS | macOS Dock and Finder icon |
| `icon.png` | 512x512 | All | General purpose PNG icon |

## Generating Icons

1. First, place a high-resolution (1024x1024) **PNG** or **SVG** as `icon-source.svg`
2. Install the icon generator:
   ```bash
   npm install --save-dev electron-icon-builder
   ```
3. Run the generation script:
   ```bash
   npm run generate-icons
   ```

## Quick Generation (Online)

You can also use these free online tools:
- **ICO**: https://convertico.com
- **ICNS**: https://cloudconvert.com/png-to-icns
- **All formats**: https://www.appicon.co

## Notes
- The icon at `public/icon.png` is used by the app at runtime (tray, title bar)
- The icons in `build/icons/` are used by electron-builder for packaging
- Minimum recommended size: 512x512 px
- All icons should have a transparent or solid background
