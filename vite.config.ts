import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function excludeGameAssetsFromBuild(): Plugin {
  return {
    name: 'exclude-game-assets-from-build',
    apply: 'build',
    closeBundle() {
      // Local extracted game assets stay dev-only so dist/ never ships Mojang files.
      rmSync(resolve(import.meta.dirname, 'dist/game-assets'), { recursive: true, force: true })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/DoYourOwnBedrock/' : '/',
  plugins: [react(), excludeGameAssetsFromBuild()],
})
