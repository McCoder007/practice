import assert from "node:assert/strict"
import test from "node:test"

import {
  NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY,
  clearNailExamBankHistory,
  nailExamGroupHistoryId,
  lastTakenLabel,
  nextNailExamGroupHistoryEntry,
  readNailExamGroupHistory,
  writeNailExamGroupHistory,
} from "./nail-exam-practice-history.ts"

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem(key) {
      return values.get(key) ?? null
    },
    setItem(key, value) {
      values.set(key, value)
    },
    removeItem(key) {
      values.delete(key)
    },
  }
}

test("group history IDs keep banks and visible ranges separate", () => {
  assert.equal(nailExamGroupHistoryId("official", 21, 40), "official:21-40")
  assert.notEqual(
    nailExamGroupHistoryId("official", 1, 20),
    nailExamGroupHistoryId("bank-a", 1, 20),
  )
})

test("completed attempts, perfect scores, and best score accumulate", () => {
  const first = nextNailExamGroupHistoryEntry(undefined, 18, 20, 1000)
  assert.deepEqual(first, { attempts: 1, perfect: 0, bestScore: 18, lastScore: 18, total: 20, lastAt: 1000 })

  const second = nextNailExamGroupHistoryEntry(first, 20, 20, 2000)
  assert.deepEqual(second, { attempts: 2, perfect: 1, bestScore: 20, lastScore: 20, total: 20, lastAt: 2000 })

  const third = nextNailExamGroupHistoryEntry(second, 17, 20, 3000)
  assert.deepEqual(third, { attempts: 3, perfect: 1, bestScore: 20, lastScore: 17, total: 20, lastAt: 3000 })
})

test("a changed group size starts a fresh compatible history", () => {
  const previous = { attempts: 4, perfect: 2, bestScore: 20, total: 20 }
  assert.deepEqual(nextNailExamGroupHistoryEntry(previous, 7, 8, 5000), {
    attempts: 1,
    perfect: 0,
    bestScore: 7,
    lastScore: 7,
    total: 8,
    lastAt: 5000,
  })
})

test("storage parsing ignores corrupt payloads and invalid entries", () => {
  const corrupt = memoryStorage({ [NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY]: "{" })
  assert.deepEqual(readNailExamGroupHistory(corrupt), {})

  const mixed = memoryStorage({
    [NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY]: JSON.stringify({
      "official:1-20": { attempts: 2, perfect: 1, bestScore: 20, lastScore: 20, total: 20 },
      invalid: { attempts: -1, perfect: 4, bestScore: 99, total: 20 },
    }),
  })
  assert.deepEqual(readNailExamGroupHistory(mixed), {
    "official:1-20": { attempts: 2, perfect: 1, bestScore: 20, lastScore: 20, total: 20 },
  })
})

test("history writes and bank-scoped clearing preserve other banks", () => {
  const storage = memoryStorage()
  const history = {
    "official:1-20": { attempts: 2, perfect: 1, bestScore: 20, lastScore: 20, total: 20 },
    "bank-a:1-20": { attempts: 3, perfect: 0, bestScore: 18, lastScore: 18, total: 20 },
  }

  assert.equal(writeNailExamGroupHistory(storage, history), true)
  const next = clearNailExamBankHistory(storage, history, "official")
  assert.deepEqual(next, {
    "bank-a:1-20": { attempts: 3, perfect: 0, bestScore: 18, lastScore: 18, total: 20 },
  })
  assert.deepEqual(readNailExamGroupHistory(storage), next)
})

test("the last-taken date reads as today, yesterday, days ago, then a date", () => {
  const now = new Date(2026, 11, 16, 9, 0).getTime()
  const at = (month, day, hour = 20) => new Date(2026, month, day, hour).getTime()
  assert.deepEqual(lastTakenLabel(new Date(2026, 11, 16, 0, 5).getTime(), now), { en: "today", zh: "今天" })
  assert.deepEqual(lastTakenLabel(at(11, 15, 23), now), { en: "yesterday", zh: "昨天" })
  assert.deepEqual(lastTakenLabel(at(11, 12), now), { en: "4 days ago", zh: "4 天前" })
  assert.deepEqual(lastTakenLabel(at(10, 3), now), { en: "Nov 3", zh: "11月3日" })
  assert.deepEqual(lastTakenLabel(new Date(2025, 0, 9).getTime(), now), { en: "Jan 9, 2025", zh: "2025年1月9日" })
})

test("saved entries keep a valid last-taken time and drop a broken one", () => {
  const storage = memoryStorage({
    [NAIL_EXAM_GROUP_HISTORY_STORAGE_KEY]: JSON.stringify({
      "a:1-20": { attempts: 1, perfect: 0, bestScore: 5, lastScore: 5, total: 20, lastAt: 1234 },
      "a:21-40": { attempts: 1, perfect: 0, bestScore: 5, lastScore: 5, total: 20, lastAt: "yesterday" },
    }),
  })
  assert.deepEqual(Object.keys(readNailExamGroupHistory(storage)), ["a:1-20"])
  assert.equal(readNailExamGroupHistory(storage)["a:1-20"].lastAt, 1234)
})
