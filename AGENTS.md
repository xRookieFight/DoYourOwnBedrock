# AGENTS.md

Instructions for coding agents working in this repository.

## Architecture

- Fixed design canvas is `1920x1080` (`DESIGN_WIDTH` and `DESIGN_HEIGHT` in `src/core/types.ts`).
- `src/core/` must remain independent of `src/ui/` React components.
- `src/core/store.ts` manages editor state, undo/redo history, and `localStorage` persistence.
- `src/core/export/` handles PNG rendering (with bottom right watermark and initial panorama pose), Ore UI bundle export (`doyourownbedrock.js`, `doyourownbedrock.css`, `design.json`, `INSTALL.txt`), and JSON round trips.
- `src/ui/MenuRenderer.tsx` renders the live menu preview, Three.js 3D panorama (`Panorama3D.tsx`), and Three.js 3D player (`Player3D.tsx`).

## Asset and Licensing Rules

- Never commit files inside `public/game-assets/`. That folder is gitignored and stripped from `dist/` by `vite.config.ts`.
- Public builds must work cleanly using only bundled open source fonts (`public/fonts/Monocraft*.otf`, SIL OFL 1.1) and assets under `public/pack-assets/`.
- All static public asset URLs must resolve through `import.meta.env.BASE_URL` so GitHub Pages subpath deployments work without broken links.

## Verification

Run these commands before finishing any change:

```bash
npm run build
npx vitest run
npm run lint
```

## Commits

Use Conventional Commits with a single lowercase title line and no body, for example `fix: handle empty texture upload`.
