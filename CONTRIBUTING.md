# Contributing to DoYourOwnBedrock

Thanks for your interest in contributing. Follow the guidelines below to keep changes clean, testable, and easy to review.

## Local Setup

```bash
npm install
npm run dev
```

Before opening a pull request, make sure all checks pass locally:

```bash
npm run build
npx vitest run
npm run lint
```

## Project Structure

- `src/core/`: State store, presets, types, and export pipelines (PNG, Ore UI zip, JSON).
- `src/ui/`: Menu renderer, 3D panorama and player canvases, editor panels, and modals.
- `scripts/extract-game-assets.mjs`: Optional dev helper for loading local Bedrock assets into `public/game-assets/`.

## Pull Requests and Commits

- Keep pull requests focused on a single topic or fix.
- Use Conventional Commits with a single lowercase title line, for example `fix: keep panorama at initial angle on export` or `feat: add logo upload button`.
- Never commit copyrighted game assets under `public/game-assets/`. Production builds exclude that folder automatically.
- Add or update unit tests in `src/core/` when changing store logic, presets, or exporters.

## Reporting Bugs and Ideas

Use the GitHub issue templates for bug reports and feature requests. For bugs, include your browser, OS, and reproduction steps.
