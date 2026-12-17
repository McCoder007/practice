export const NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY = "nail-exam-practice-group-history:v1"

export type NailExamGroupHistoryEntry = {
  attempts: number
  perfect: number
  bestScore: number
  lastScore: number
  total: number
  /** When the last quiz on this group finished (ms since 1970). Missing on older saved entries. */
  lastAt?: number
}

export type NailExamGroupHistory = Record<string, NailExamGroupHistoryEntry>

type StorageReader = Pick<Storage, "getItem">
type StorageWriter = Pick<Storage, "setItem" | "removeItem">

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0
}

function isLegacyHistoryEntry(value: unknown): value is Omit<NailExamGroupHistoryEntry, "lastScore"> {
  if (!value || typeof value !== "object") return false
  const entry = value as Partial<NailExamGroupHistoryEntry>
  const total = entry.total
  return (
    isNonNegativeInteger(entry.attempts) &&
    isNonNegativeInteger(entry.perfect) &&
    isNonNegativeInteger(entry.bestScore) &&
    typeof total === "number" &&
    Number.isInteger(total) &&
    total > 0 &&
    entry.perfect <= entry.attempts &&
    entry.bestScore <= total
  )
}

function isHistoryEntry(value: unknown): value is NailExamGroupHistoryEntry {
  if (!isLegacyHistoryEntry(value)) return false
  const lastScore = (value as Partial<NailExamGroupHistoryEntry>).lastScore
  const lastAt = (value as Partial<NailExamGroupHistoryEntry>).lastAt
  return (
    (lastScore === undefined || (isNonNegativeInteger(lastScore) && lastScore <= value.total)) &&
    (lastAt === undefined || (isNonNegativeInteger(lastAt) && lastAt > 0))
  )
}

// Older stored entries predate `lastScore`; fall back to `bestScore` so existing history keeps working.
function migrateHistoryEntry(value: NailExamGroupHistoryEntry): NailExamGroupHistoryEntry {
  return value.lastScore === undefined ? { ...value, lastScore: value.bestScore } : value
}

export function nailExamGroupHistoryId(bankId: string, start: number, end: number): string {
  return `${bankId}:${start}-${end}`
}

export function readNailExamGroupHistory(storage: StorageReader): NailExamGroupHistory {
  try {
    const raw = storage.getItem(NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {}

    return Object.fromEntries(
      Object.entries(parsed)
        .filter((entry): entry is [string, NailExamGroupHistoryEntry] => isHistoryEntry(entry[1]))
        .map(([key, value]) => [key, migrateHistoryEntry(value)]),
    )
  } catch {
    return {}
  }
}

export function nextNailExamGroupHistoryEntry(
  previous: NailExamGroupHistoryEntry | undefined,
  correct: number,
  total: number,
  completedAt: number = Date.now(),
): NailExamGroupHistoryEntry {
  const safeTotal = Math.max(1, Math.floor(total))
  const safeCorrect = Math.min(safeTotal, Math.max(0, Math.floor(correct)))
  const compatiblePrevious = previous?.total === safeTotal ? previous : undefined

  return {
    attempts: (compatiblePrevious?.attempts ?? 0) + 1,
    perfect: (compatiblePrevious?.perfect ?? 0) + (safeCorrect === safeTotal ? 1 : 0),
    bestScore: Math.max(compatiblePrevious?.bestScore ?? 0, safeCorrect),
    lastScore: safeCorrect,
    total: safeTotal,
    lastAt: Math.floor(completedAt),
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "today", "yesterday", "3 days ago", then "Dec 14" (with the year once it's a different year). */
export function lastTakenLabel(lastAt: number, now: number = Date.now()): { en: string; zh: string } {
  const then = new Date(lastAt)
  const today = new Date(now)
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((startOf(today) - startOf(then)) / 86_400_000)
  if (days <= 0) return { en: "today", zh: "今天" }
  if (days === 1) return { en: "yesterday", zh: "昨天" }
  if (days < 7) return { en: `${days} days ago`, zh: `${days} 天前` }
  const sameYear = then.getFullYear() === today.getFullYear()
  return {
    en: `${MONTHS[then.getMonth()]} ${then.getDate()}${sameYear ? "" : `, ${then.getFullYear()}`}`,
    zh: `${sameYear ? "" : `${then.getFullYear()}年`}${then.getMonth() + 1}月${then.getDate()}日`,
  }
}

export function writeNailExamGroupHistory(
  storage: StorageWriter,
  history: NailExamGroupHistory,
): boolean {
  try {
    storage.setItem(NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY, JSON.stringify(history))
    return true
  } catch {
    return false
  }
}

export function clearNailExamBankHistory(
  storage: StorageWriter,
  history: NailExamGroupHistory,
  bankId: string,
): NailExamGroupHistory {
  const prefix = `${bankId}:`
  const next = Object.fromEntries(Object.entries(history).filter(([key]) => !key.startsWith(prefix)))

  try {
    if (Object.keys(next).length === 0) {
      storage.removeItem(NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY)
    } else {
      storage.setItem(NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // The in-memory reset still applies when browser storage is unavailable.
  }

  return next
}
