/** 课程进度、变体、计分与存档。纯函数，便于脚本化验证。 */

export const LEVELS = ['spec', 'bench', 'patternBuild', 'pattern', 'levels', 'current', 'delay', 'margin', 'flow'] as const
export type LevelId = (typeof LEVELS)[number]

export const VARIANTS = 4
export const POINTS = 10
export const TASKS_PER_LEVEL = 2
export const MAX_SCORE = LEVELS.length * TASKS_PER_LEVEL * POINTS
export const STORAGE_VERSION = 2

export type Draft = Record<string, string>
export type Item = { draft: Draft; solved: boolean; revealed: boolean; capped: boolean }
export type Certificate = { name: string; id: string; check: string; issuedAt: string; score: number }
export type Progress = {
  v: typeof STORAGE_VERSION
  seed: number
  explain: boolean
  items: Record<string, Item>
  certificate?: Certificate
}

export const levelIndex = (level: LevelId) => LEVELS.indexOf(level)
export const isLevel = (value: string): value is LevelId => LEVELS.some((level) => level === value)
export const itemKey = (level: LevelId, index: number) => `${level}:${index}`
export const emptyItem = (): Item => ({ draft: {}, solved: false, revealed: false, capped: false })
export const newProgress = (seed: number): Progress => ({
  v: STORAGE_VERSION,
  seed: seed >>> 0,
  explain: false,
  items: {},
})

// 新关卡使用空余位，已保存的工单继续使用原来的变体。
const VARIANT_ORDER = ['spec', 'bench', 'pattern', 'levels', 'current', 'delay', 'margin', 'flow', 'patternBuild'] as const
export const variantOf = (seed: number, level: LevelId) => (seed >>> (VARIANT_ORDER.indexOf(level) * 2)) & (VARIANTS - 1)

export const levelDone = (progress: Progress, level: LevelId) =>
  Array.from({ length: TASKS_PER_LEVEL }, (_, index) => progress.items[itemKey(level, index)]?.solved === true).every(Boolean)

export const levelScore = (progress: Progress, level: LevelId) =>
  Array.from({ length: TASKS_PER_LEVEL }, (_, index) => itemScore(progress.items[itemKey(level, index)])).reduce((a, b) => a + b, 0)

export const itemScore = (item?: Item) => (item?.solved ? (item.capped ? POINTS / 2 : POINTS) : 0)

export const courseScore = (progress: Progress) => LEVELS.reduce((sum, level) => sum + levelScore(progress, level), 0)

export const completedLevels = (progress: Progress) => LEVELS.filter((level) => levelDone(progress, level)).length

/** Pattern 实训可直接进入，其余正式关卡仍按顺序解锁。 */
export const levelUnlocked = (progress: Progress, level: LevelId, practice: boolean) =>
  practice || level === 'patternBuild' || LEVELS.slice(0, levelIndex(level)).every((prior) => levelDone(progress, prior))

export function updateDraft(progress: Progress, key: string, field: string, value: string): Progress {
  const item = progress.items[key] ?? emptyItem()
  if (item.solved) return progress
  if (!/^[a-z][a-zA-Z0-9]{0,31}$/.test(field) || value.length > 120) return progress
  return { ...progress, items: { ...progress.items, [key]: { ...item, draft: { ...item.draft, [field]: value } } } }
}

export function revealItem(progress: Progress, key: string): Progress {
  const item = progress.items[key] ?? emptyItem()
  if (!progress.explain || item.solved || item.revealed) return progress
  return { ...progress, items: { ...progress.items, [key]: { ...item, revealed: true } } }
}

export function solveItem(progress: Progress, key: string): Progress {
  const item = progress.items[key] ?? emptyItem()
  if (item.solved) return progress
  return {
    ...progress,
    certificate: undefined,
    items: { ...progress.items, [key]: { ...item, solved: true, capped: item.capped || item.revealed } },
  }
}

export function cleanName(value: string) {
  return Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim())
    .slice(0, 40)
    .join('')
}

/** 证书校验码：本地可算，用来发现编号 / 姓名 / 分数被改过。 */
export function checksum(name: string, id: string, score: number) {
  let hash = 0x811c9dc5
  for (const char of `${name}|${id}|${score}`) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6)
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

export function parseProgress(raw: string, fallback: Progress): Progress | null {
  try {
    const data: unknown = JSON.parse(raw)
    if (!isObject(data) || data.v !== STORAGE_VERSION) return null
    const seed = data.seed
    if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return null
    if (!isObject(data.items)) return null
    const items: Progress['items'] = {}
    for (const level of LEVELS) {
      for (let index = 0; index < TASKS_PER_LEVEL; index += 1) {
        const key = itemKey(level, index)
        const saved = data.items[key]
        if (saved === undefined) continue
        if (
          !isObject(saved) ||
          typeof saved.solved !== 'boolean' ||
          typeof saved.revealed !== 'boolean' ||
          typeof saved.capped !== 'boolean' ||
          !isObject(saved.draft)
        ) {
          return null
        }
        const entries = Object.entries(saved.draft)
        if (
          entries.length > 16 ||
          entries.some(
            ([field, value]) =>
              !/^[a-z][a-zA-Z0-9]{0,31}$/.test(field) || typeof value !== 'string' || value.length > 120,
          )
        ) {
          return null
        }
        items[key] = {
          solved: saved.solved,
          revealed: saved.revealed,
          capped: saved.capped,
          draft: Object.fromEntries(entries) as Draft,
        }
      }
    }
    const progress: Progress = { ...fallback, seed, explain: data.explain === true, items }
    const cert = data.certificate
    if (!isObject(cert)) return progress
    const { name, id, check, issuedAt, score } = cert
    if (
      typeof name !== 'string' || !name || cleanName(name) !== name ||
      typeof id !== 'string' || !/^ICM-[0-9A-F]{24}$/.test(id) ||
      typeof check !== 'string' || !/^[0-9A-F]{6}$/.test(check) ||
      typeof issuedAt !== 'string' || !Number.isFinite(Date.parse(issuedAt)) ||
      typeof score !== 'number' || score !== courseScore(progress) ||
      check !== checksum(name, id, score)
    ) {
      return progress
    }
    return { ...progress, certificate: { name, id, check, issuedAt, score } }
  } catch {
    return null
  }
}

/* ---------- 计数器与量测的小型仿真 ---------- */

export type CounterInput = { sr: boolean; pe: boolean; ce: boolean; d: number }

/** LS163：SR 低有效同步清零 > PE 低有效装载 > CEP/CET 同时为高才计数。 */
export function counterStep(q: number, input: CounterInput) {
  if (!input.sr) return 0
  if (!input.pe) return input.d & 15
  return input.ce ? (q + 1) & 15 : q & 15
}

export const carryOut = (q: number, cet: boolean) => cet && (q & 15) === 15
export const hex = (value: number) => `0x${(value & 15).toString(16).toUpperCase()}`

export type Verdict = 'pass' | 'fail' | 'invalid'

export const atLeast = (value: number, limit: number): Verdict => (value >= limit ? 'pass' : 'fail')
export const atMost = (value: number, limit: number): Verdict => (value <= limit ? 'pass' : 'fail')
export const inWindow = (value: number, low: number, high: number): Verdict =>
  value >= low && value <= high ? 'pass' : 'fail'

export const verdictLabel = (verdict: Verdict) =>
  verdict === 'pass' ? 'PASS' : verdict === 'fail' ? 'FAIL' : 'INVALID'
