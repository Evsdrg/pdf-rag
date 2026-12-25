const STORAGE_KEY = 'search_history'
const MAX_ITEMS = 10

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' || typeof window.localStorage === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function readSearchHistory(storage: StorageLike | null = defaultStorage()): string[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const out: string[] = []
    for (const item of parsed) {
      if (typeof item !== 'string') continue
      const trimmed = item.trim()
      if (trimmed && !out.includes(trimmed)) out.push(trimmed)
      if (out.length >= MAX_ITEMS) break
    }
    return out
  } catch {
    return []
  }
}

export function appendSearchHistory(
  current: readonly string[],
  query: string,
  storage: StorageLike | null = defaultStorage(),
): string[] {
  const trimmed = query.trim()
  if (!trimmed) return [...current]
  const next = [trimmed, ...current.filter((x) => x !== trimmed)].slice(0, MAX_ITEMS)
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // 忽略隐私模式或配额不足导致的写入异常，保留内存态历史。
    }
  }
  return next
}
