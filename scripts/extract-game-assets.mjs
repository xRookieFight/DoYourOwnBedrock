import { copyFileSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, parse, resolve, sep } from 'node:path'

const share = join(homedir(), '.local/share')
const output = resolve(import.meta.dirname, '../public/game-assets')
const preview = process.argv.includes('--preview')
const override = process.env.BEDROCK_DATA

function list(path) {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ? readdirSync(path) : []
}

function* installations() {
  if (override) {
    const source = resolve(override)
    const isPreview = /\bpreview\b/i.test(source) || (preview && !/\brelease\b/i.test(source))
    yield { source, channel: isPreview ? 'Preview' : 'Release' }
    return
  }
  const channels = preview ? ['Preview', 'Release'] : ['Release', 'Preview']
  const roots = channels.map(channel => [join(share, 'bedrock-on-linux/games', channel.toLowerCase()), 'data', channel])
  roots.push([join(share, 'mcpelauncher/versions'), 'assets', 'Release'])
  for (const [root, folder, channel] of roots) {
    const versions = list(root).filter(name => folder === 'assets' || /^\d+(\.\d+)+$/.test(name))
    versions.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    for (const version of versions) yield { source: join(root, version, folder), channel }
  }
}

function assets(source) {
  const paths = { 'skins/steve.png': join(source, 'skin_packs/vanilla/steve.png') }
  const fonts = join(source, 'gui/dist/hbui/fonts')
  const names = list(fonts)
  for (const family of ['Seven', 'Ten', 'Five', 'Five-Bold']) {
    const pattern = new RegExp(`^Minecraft-${family}-[a-zA-Z0-9_]+\\.otf$`)
    const name = names.find(file => pattern.test(file))
    paths[`fonts/Minecraft${family.replace('-', '')}.otf`] = name && join(fonts, name)
  }
  const hbuiAssets = join(source, 'gui/dist/hbui/assets')
  const assetNames = list(hbuiAssets)
  const logoName = assetNames.find(file => /^minecraft-logo-[a-zA-Z0-9_]+\.png$/.test(file))
  paths['logo/title.png'] = logoName && join(hbuiAssets, logoName)
  const iconMap = {
    settings: 'settings',
    mail: 'invite',
    users: 'friends',
    party: 'party',
    hanger: 'hanger',
    bell: 'bell',
    achievements: 'achievements',
  }
  for (const [target, prefix] of Object.entries(iconMap)) {
    const pattern = new RegExp(`^${prefix}@0\\.5x\\.icon-[a-zA-Z0-9_]+\\.png$`)
    const name = assetNames.find(file => pattern.test(file))
    paths[`icons/${target}.png`] = name && join(hbuiAssets, name)
  }
  for (let i = 0; i < 6; i++) {
    for (const file of [`panoramahdr_${i}.hdr`, `panorama_${i}.png`]) {
      paths[`panorama/${file}`] = join(source, 'resource_packs/vanilla/textures/ui', file)
    }
  }
  return Object.entries(paths).map(([target, path]) => [
    target, path && statSync(path, { throwIfNoEntry: false })?.isFile() ? path : null,
  ])
}

function prepareOutput(source) {
  const data = realpathSync(source)
  if (output === data || output.startsWith(data + sep)) throw new Error('Output must be outside the game directory.')
  const folders = ['fonts', 'icons', 'logo', 'panorama', 'skins'].map(name => join(output, name))
  for (const dir of [dirname(output), output, ...folders]) {
    if (lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`Refusing to write through ${dir}`)
    mkdirSync(dir, { recursive: true })
  }
}

function extract() {
  for (const { source, channel } of installations()) {
    if (!statSync(source, { throwIfNoEntry: false })?.isDirectory()) continue
    const entries = assets(source)
    if (!entries.some(([, path]) => path)) continue

    prepareOutput(source)
    const files = {}
    for (const [target, path] of entries) {
      const destination = join(output, target)
      rmSync(destination, { force: true })
      if (!path) continue
      copyFileSync(path, destination)
      files[parse(target).name] = target
    }
    const version = basename(dirname(source)).match(/(?:^|\D)(?:1\.)?(\d+\.\d+)/)
    const gameVersion = version ? `v${version[1]}` : 'v26.71'
    const manifest = join(output, 'manifest.json')
    rmSync(manifest, { force: true })
    writeFileSync(manifest, JSON.stringify({ gameVersion, channel, source, files }, null, 2) + '\n')
    console.log(`Bedrock ${gameVersion} ${channel} from ${source}`)
    console.log(`Copied ${Object.keys(files).length} files to ${output}`)
    return
  }
  throw new Error(`No supported Bedrock assets found in ${override || share}. Set BEDROCK_DATA to the game data directory.`)
}

try {
  extract()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
