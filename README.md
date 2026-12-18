# DoYourOwnBedrock

Web editor for redesigning the Minecraft Bedrock Edition main menu, featuring a live 3D Overworld panorama, rotatable 3D character preview, drag and drop layout controls, high resolution PNG export, JSON project save/load, and an Ore UI manual export bundle.

**Live Editor:** https://xrookiefight.github.io/DoYourOwnBedrock/

> Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.

## Preview

### New 2026 Preset
![DoYourOwnBedrock New 2026 Editor](docs/screenshots/editor-new-2026.png)

### Classic Preset
![DoYourOwnBedrock Classic Editor](docs/screenshots/editor-classic.png)

## Features

- **Presets:** Switch between New 2026, Classic, and Blank starting layouts.
- **Visual Editor:** Drag, resize from 8 handles, snap to grid or alignment guides, multi select, reorder layers, and undo/redo with keyboard shortcuts.
- **3D Preview:** Live rotating 3D Overworld cubemap panorama and interactive 3D character model with custom skin upload.
- **Custom Branding:** Upload any logo image from your device in one click, or upload your own 6 face panorama or single background image.
- **Compare Mode:** View your redesign side by side against the stock 2026 layout.
- **Exports:**
  - **PNG (1x 1920x1080 and 2x 3840x2160):** Captures the 3D panorama at its initial angle with a subtle bottom right project signature.
  - **Ore UI Bundle (`.zip`):** Exports `doyourownbedrock.js`, `doyourownbedrock.css`, `design.json`, and `INSTALL.txt` with manual installation instructions for `data/gui/dist/hbui/`.
  - **Project JSON:** Save and reload editable designs.

## Local Development

```bash
npm install
npm run dev
```

### Optional Local Game Assets (Dev Only)

During local development, you can optionally mirror assets from a local Bedrock installation into `public/game-assets/`:

```bash
npm run extract-assets
# Prefer Preview channel:
npm run extract-assets -- --preview
```

`public/game-assets/` is gitignored and automatically removed from production `dist/` builds so public deployments never distribute Mojang game files.

## Scripts

- `npm run dev`: start the Vite development server
- `npm run build`: typecheck and build production output into `dist/`
- `npx vitest run`: run unit tests
- `npm run lint`: run Oxlint

## Contributing and Security

- See [CONTRIBUTING.md](CONTRIBUTING.md) for development workflow and commit rules.
- See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community standards.
- See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License and Attribution

- Project code is licensed under the [MIT License](LICENSE).
- Bundled pixel font: [Monocraft](https://github.com/IdreesInc/Monocraft) (SIL Open Font License 1.1, see `public/fonts/Monocraft-LICENSE.txt`).
- Bundled Overworld panorama derived from [skinview3d](https://github.com/bs-community/skinview3d) (MIT License).
