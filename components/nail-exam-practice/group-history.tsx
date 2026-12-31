import { Check } from "lucide-react"

import { lastTakenLabel, type NailExamGroupHistoryEntry } from "@/lib/nail-exam-practice-history"
import { cn } from "@/lib/utils"

/** "3 times · 2 days ago · best 18/20", plus the same in Chinese when ZH is on. */
export function GroupStats({ entry, showChinese }: { entry: NailExamGroupHistoryEntry; showChinese: boolean }) {
  const when = entry.lastAt ? lastTakenLabel(entry.lastAt) : null
  const best = entry.attempts > 1 && entry.bestScore > entry.lastScore ? `${entry.bestScore}/${entry.total}` : null
  const en = [
    entry.attempts === 1 ? "1 time" : `${entry.attempts} times`,
    when?.en,
    best && `best ${best}`,
  ]
  const zh = [`做过 ${entry.attempts} 次`, when?.zh, best && `最高 ${best}`]
  return (
    <>
      <span className="block">{en.filter(Boolean).join(" · ")}</span>
      {showChinese && (
        <span className="block" lang="zh-Hans">
          {zh.filter(Boolean).join(" · ")}
        </span>
      )}
    </>
  )
}

/** The last score at the right of a row: "Last 18/20", or a green check when it was perfect. */
export function LastScore({ entry }: { entry: NailExamGroupHistoryEntry }) {
  const perfectLast = entry.lastScore === entry.total
  return (
    <span
      className={cn(
        "flex items-center gap-1 tabular-nums",
        perfectLast ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400",
      )}
      aria-label={`Last score ${entry.lastScore} out of ${entry.total}`}
    >
      {perfectLast ? <Check className="size-4" strokeWidth={3} aria-hidden /> : "Last"}
      <span
        className={cn(
          "text-[15px] font-semibold",
          perfectLast ? "" : "text-slate-900 dark:text-white",
        )}
      >
        {entry.lastScore}/{entry.total}
      </span>
    </span>
  )
}

/** Times taken, perfect scores and highest score, for the end of a quiz. */
export function GroupHistorySummary({ entry, showChinese }: { entry: NailExamGroupHistoryEntry; showChinese: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/70 px-4 py-2 text-center text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200">
      <p>
        Group history: {entry.attempts}{" "}
        {entry.attempts === 1 ? "attempt" : "attempts"} · {entry.perfect}{" "}
        perfect {entry.perfect === 1 ? "score" : "scores"} · Highest score:{" "}
        {entry.bestScore}/{entry.total}
      </p>
      {showChinese && (
        <p lang="zh-Hans">
          本组记录：尝试 {entry.attempts} 次 · 满分 {entry.perfect} 次 · 最高分：
          {entry.bestScore}/{entry.total}
        </p>
      )}
    </div>
  )
}
