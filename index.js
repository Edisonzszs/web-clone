/**
 * Bundled `web-clone` skill provider.
 *
 * Ships the website cloning methodology skill for DeepSeek Harness:
 * a real-source-first decision tree (find the real source -> classify the
 * site -> reverse-engineer -> scaffold the project -> replace content) that
 * covers static sites, React/Vue/Next content sites and WebGL/Canvas-heavy
 * front ends, and forces every executable code block from second-hand AI
 * analyses to be verified against the real source.
 *
 * The plugin registers one provider on `ctx.skills`. The skill body lives in
 * `SKILL.md` at the package root; `references/` and `scripts/` (CDP-driven
 * recon, asset harvesting, audit and visual-diff tooling over the system
 * browser) are exposed through `resourceBase`. No keys, no network calls, no
 * side effects beyond the registration.
 *
 * @module web-clone
 */

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const PROVIDER_NAME = 'web-clone'

/** Fallback mirror of the SKILL.md frontmatter description (single line). */
const FALLBACK_DESCRIPTION =
  '网站复刻 / 克隆方法论。USE WHEN 用户说 复刻网站、克隆网站、clone website、抄个站、仿站、'
  + '照着这个站做一个、reproduce site、还原某个网页效果、把这个站搬下来改成我的、'
  + '复刻某个交互/WebGL/Canvas/Three.js 效果。提供「先拿真源码 → 判路径 → 逆向拆解 → '
  + '搭工程 → 替换内容」的可移植决策树，覆盖静态站 / React-Vue-Next 内容站 / '
  + 'WebGL-Canvas 重前端站三大分支，并强制核对任何 AI 二手分析里的可执行代码。'

const SKILL_URL = new URL('./SKILL.md', import.meta.url)
const RESOURCE_BASE_URL = new URL('./', import.meta.url)

/**
 * Read the description straight from SKILL.md frontmatter so the catalog
 * never drifts from the skill file. Falls back to the mirror above when the
 * file is unreadable or the frontmatter block is not in the folded style.
 */
async function loadDescription() {
  try {
    const raw = await readFile(SKILL_URL, 'utf8')
    const match = raw.match(/^description:\s*>[^\n]*\n((?:[ \t]+[^\n]*\n?)+)/m)
    if (match) {
      const folded = match[1].split(/\r?\n/).map(line => line.trim()).filter(Boolean).join(' ')
      if (folded.length > 0) return folded
    }
  } catch {
    // unreadable file: fall through to the mirror
  }
  return FALLBACK_DESCRIPTION
}

let cachedDescription

const provider = {
  name: PROVIDER_NAME,
  list: async () => {
    cachedDescription ??= await loadDescription()
    return [
      {
        name: 'web-clone',
        description: cachedDescription,
        invocation: { modelInvocable: true, userInvocable: true },
        provider: PROVIDER_NAME,
        source: 'bundled',
        resourceBase: {
          kind: 'directory',
          path: fileURLToPath(RESOURCE_BASE_URL),
        },
        rank: 600,
        locator: SKILL_URL,
        path: fileURLToPath(SKILL_URL),
      },
    ]
  },
  async get(candidate) {
    const raw = await readFile(candidate.locator, 'utf8')
    const content = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    return {
      name: candidate.name,
      description: candidate.description,
      invocation: candidate.invocation,
      provider: candidate.provider,
      source: candidate.source,
      resourceBase: candidate.resourceBase,
      content,
    }
  },
}

/** Cordis plugin name. */
export const name = 'web-clone'
/** Service required by the bundled provider. */
export const inject = ['skills']

/** Register the bundled skill. */
export async function apply(ctx) {
  ctx.skills.registerProvider(() => provider)
}
