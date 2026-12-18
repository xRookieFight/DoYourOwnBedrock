import type JSZip from 'jszip'
import type { MenuDesign } from '../types'

const locales = [
  'en_US', 'en_GB', 'de_DE', 'es_ES', 'es_MX', 'fr_FR', 'fr_CA', 'it_IT', 'ja_JP', 'ko_KR',
  'pt_BR', 'pt_PT', 'ru_RU', 'zh_CN', 'zh_TW', 'nl_NL', 'bg_BG', 'cs_CZ', 'da_DK', 'el_GR',
  'fi_FI', 'hu_HU', 'id_ID', 'nb_NO', 'pl_PL', 'sk_SK', 'sv_SE', 'tr_TR', 'uk_UA',
]

const buttons = {
  play: ['Play', 'Play', 'PLAY'],
  realms: ['Realms', 'Realms'],
  marketplace: ['Marketplace', 'Marketplace'],
  dressing_room: ['DressingRoom', 'Dressing Room', 'Dressing room'],
  friends: ['Social', '(0)', 'Social (0)'],
}

export function packLabels(pack: JSZip, design: MenuDesign) {
  const layers = design.elements.filter(el => el.visible && el.kind === 'button')
    .sort((a, b) => b.zIndex - a.zIndex)
  const lines: string[] = []
  for (const [action, [key, ...defaults]] of Object.entries(buttons)) {
    const button = layers.find(el => el.action === action)
    const label = button?.label?.replace(/[\r\n\t]+/g, ' ').replaceAll('##', '# #').trim()
    if (!label || defaults.includes(label)) continue
    const prefix = `hbui.MainMenu.${key}Button`
    if (action === 'friends') {
      const social = label.replace(/\(0\)$/, '').trim()
      if (!social) continue
      lines.push(`${prefix}.label=${social} (%1$s)`, `${prefix}.labelNarrow=${social} (%1$s)`)
    } else {
      lines.push(`${prefix}.label=${label}`)
    }
  }
  if (!lines.length) return false
  pack.file('texts/languages.json', JSON.stringify(locales))
  const content = lines.join('\n') + '\n'
  for (const locale of locales) pack.file(`texts/${locale}.lang`, content)
  return true
}
