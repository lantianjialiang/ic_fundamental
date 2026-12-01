import { useSyncExternalStore } from 'react'
import { type ModuleId } from '../modules/catalog'

/** 本地学习进度：只记录浏览器本机，不上传、不跨设备同步。 */
export type ProgressState = {
  visited: Record<string, number>
  done: Record<string, number>
}

const KEY = 'ic-fundamental-progress-v1'
const EMPTY: ProgressState = { visited: {}, done: {} }
const listeners = new Set<() => void>()

function read(): ProgressState {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<ProgressState>
    const clean = (value: unknown): Record<string, number> => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
      const out: Record<string, number> = {}
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
        if (typeof item === 'number' && Number.isFinite(item)) out[key] = item
      }
      return out
    }
    return { visited: clean(parsed.visited), done: clean(parsed.done) }
  } catch {
    return EMPTY
  }
}

let state: ProgressState = read()
let currentLesson: ModuleId | null = null

function commit(next: ProgressState) {
  state = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // 隐私模式或存储被禁用：进度只在本次会话内有效，不影响学习。
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return state
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY)
}

/** LabShell 在切课时调用：让课内测验知道该给哪一课记完成。 */
export function setCurrentLesson(id: ModuleId) {
  currentLesson = id
}

export function getCurrentLesson(): ModuleId | null {
  return currentLesson
}

export function markVisited(id: ModuleId) {
  if (state.visited[id]) return
  commit({ ...state, visited: { ...state.visited, [id]: Date.now() } })
}

export function isDone(progress: ProgressState, id: ModuleId): boolean {
  return Boolean(progress.done[id])
}

export function markDone(id: ModuleId) {
  if (state.done[id]) return
  commit({ ...state, done: { ...state.done, [id]: Date.now() } })
}

export function toggleDone(id: ModuleId) {
  const done = { ...state.done }
  if (done[id]) delete done[id]
  else done[id] = Date.now()
  commit({ ...state, done })
}

export function countDone(progress: ProgressState, ids: readonly ModuleId[]): number {
  return ids.reduce((sum, id) => sum + (progress.done[id] ? 1 : 0), 0)
}
