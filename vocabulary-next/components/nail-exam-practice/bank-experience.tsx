"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"

import Link from "next/link"

import { CheckCircle2, Layers, ListChecks, Trash2 } from "lucide-react"

import { NailExamBankListMenu, type BankListHeader } from "@/components/nail-exam-practice/bank-list-menu"
import { NailExamMultipleChoiceSession } from "@/components/nail-exam-practice/multiple-choice-session"
import { NailExamStudyCardsSession } from "@/components/nail-exam-practice/study-cards-session"
import { NavigationMenu } from "@/components/NavigationMenu"
import { OMITTED_PRACTICE_IDS } from "@/data/exam-quiz/catalog"
import { loadPracticeQuestions, loadQuestionsToReview } from "@/data/exam-quiz/loadChapter"
import type { ExamQuestion, LocalizedText } from "@/data/exam-quiz/types"
import {
  EXAM_TOPIC_WEIGHTS,
  NAIL_EXAM_PRACTICE_HREF,
  NAIL_EXAM_PRACTICE_TITLE,
  STUDY_FORMATS,
  bankGroupCards,
  bankReportName,
  bankSummaryLine,
  getNailExamBank,
  groupLabel,
  sessionGroupLabel,
  sliceBankGroup,
  withReportPrefix,
  type NailExamBank,
  type NailExamBankId,
  type NailExamRandomOption,
  type StudyFormatId,
} from "@/data/nail-exam-practice/catalog"
import { loadPracticeQuestions as loadOfficialQuestions } from "@/data/official-exam-quiz/loadChapter"
import { loadMiladyReviewQuestions } from "@/data/milady-review/loadChapter"
import { loadKellyNailSchoolQuestions } from "@/data/kelly-nail-school/loadQuestions"
import { loadKellyPangQuestions } from "@/data/kelly-pang-portal/loadQuestions"
import { loadExamTopicQuestions, type ExamTopicQuestion } from "@/data/nic-domain-practice/loadQuestions"
import { assertPlayablePool, drawPracticeSession, fisherYatesShuffle, shuffleQuestionChoices } from "@/lib/exam-quiz-reel"
import {
  clearNailExamBankHistory,
  nailExamGroupHistoryId,
  nextNailExamGroupHistoryEntry,
  readNailExamGroupHistory,
  writeNailExamGroupHistory,
  type NailExamGroupHistory,
} from "@/lib/nail-exam-practice-history"
import { createId } from "@/lib/nail-exam-usage"
import { drawWeightedTest } from "@/lib/nic-weighted-test"
import { sliceStudyCardsRange, type QaCard } from "@/lib/nail-technician-qa-reel"
import { cn } from "@/lib/utils"

const ACCENT = {
  violet: "border-violet-200 bg-violet-50 text-violet-950 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-50",
  rose: "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-50",
  cyan: "border-cyan-200 bg-cyan-50 text-cyan-950 dark:border-cyan-900/50 dark:bg-cyan-950/30 dark:text-cyan-50",
  amber: "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-50",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-50",
} as const

const STUDY_FORMAT_ICONS: Record<StudyFormatId, typeof ListChecks> = {
  "multiple-choice": ListChecks,
  "study-cards": Layers,
}

async function loadBankPool(bank: NailExamBank): Promise<ExamQuestion[]> {
  if (bank.pool === "official") {
    return loadOfficialQuestions()
  }
  if (bank.pool === "milady-review") {
    return loadMiladyReviewQuestions()
  }
  if (bank.pool === "kelly") {
    return loadKellyNailSchoolQuestions()
  }
  if (bank.pool === "exam-topics") {
    return loadExamTopicQuestions()
  }
  if (bank.pool === "kelly-pang") {
    return loadKellyPangQuestions()
  }
  const [questions, held] = await Promise.all([loadPracticeQuestions(), loadQuestionsToReview()])
  assertPlayablePool(questions, [
    ...held.questions.map((question) => question.id),
    ...OMITTED_PRACTICE_IDS,
  ])
  return questions
}

function drawRandomOption(pool: ExamQuestion[], bank: NailExamBank, option: NailExamRandomOption): ExamQuestion[] {
  const bankPool = sliceBankGroup(pool, bank, 0, bank.approvedCount)
  if (option.weighted) {
    return drawWeightedTest(bankPool as ExamTopicQuestion[], EXAM_TOPIC_WEIGHTS, option.count)
  }
  return drawPracticeSession(bankPool, option.count)
}

type ActiveSession =
  | {
      format: "multiple-choice"
      title: LocalizedText
      questions: ExamQuestion[]
      isRandom: boolean
      groupHistoryId?: string
      attemptId: string
      restart: () => Promise<void>
    }
  | {
      format: "study-cards"
      title: LocalizedText
      cards: QaCard[]
      restart: () => Promise<void>
    }

export function NailExamBankExperience({
  bankId,
  showChinese,
  chineseToggleInline,
  chineseToggleFixed,
  shuffleQuestionOrder = false,
  topSlot,
  listHeader,
}: {
  bankId: NailExamBankId
  showChinese: boolean
  chineseToggleInline: ReactNode
  chineseToggleFixed: ReactNode
  /** Reshuffle the question order every time a quiz starts or restarts. */
  shuffleQuestionOrder?: boolean
  /** Shown under the bank title, above the study options (e.g. a word reel card). */
  topSlot?: ReactNode
  /** When set, the bank screen uses the clean-list layout with this title. */
  listHeader?: BankListHeader
}) {
  const bank = getNailExamBank(bankId)
  const groups = bankGroupCards(bank)
  const summary = bankSummaryLine(bank)
  const backHref = bank.backHref ?? NAIL_EXAM_PRACTICE_HREF
  const backTitle = bank.backTitle ?? NAIL_EXAM_PRACTICE_TITLE
  const hasGroups = groups.length > 0
  const [selectedFormat, setFormat] = useState<StudyFormatId>("multiple-choice")
  // Banks without groups (the practice test) only offer Multiple Choice.
  const format: StudyFormatId = hasGroups ? selectedFormat : "multiple-choice"
  const [loading, setLoading] = useState(false)
  const [session, setSession] = useState<ActiveSession | null>(null)
  const [groupHistory, setGroupHistory] = useState<NailExamGroupHistory>({})

  useEffect(() => {
    setGroupHistory(readNailExamGroupHistory(window.localStorage))
  }, [])

  const changeFormat = useCallback((next: StudyFormatId) => {
    setFormat(next)
  }, [])

  const beginMultipleChoice = useCallback(
    async (
      title: LocalizedText,
      select: (pool: ExamQuestion[]) => ExamQuestion[],
      isRandom: boolean,
      groupHistoryId?: string,
    ) => {
      setLoading(true)
      try {
        const pool = await loadBankPool(bank)
        const prepare = (source: ExamQuestion[]) => {
          const picked = select(source)
          return shuffleQuestionChoices(shuffleQuestionOrder ? fisherYatesShuffle(picked) : picked)
        }
        const selected = prepare(pool)
        if (selected.length === 0) return
        async function start() {
          const nextPool = await loadBankPool(bank)
          openSession(prepare(nextPool))
        }
        const openSession = (questions: ExamQuestion[]) => {
          const attemptId = createId()
          void import("@/lib/nail-exam-usage-store").then(({ reportNailExamStarted }) =>
            reportNailExamStarted({
              attemptId,
              bankId: bank.id,
              bankName: bankReportName(bank),
              sessionTitle: withReportPrefix(bank, title.en),
              isRandom,
              questionCount: questions.length,
            }),
          )
          setSession({
            format: "multiple-choice",
            title,
            questions,
            isRandom,
            groupHistoryId,
            attemptId,
            restart: () => start(),
          })
        }
        openSession(selected)
      } finally {
        setLoading(false)
      }
    },
    [bank, shuffleQuestionOrder],
  )

  const beginStudyCards = useCallback(
    async (title: LocalizedText, offset: number) => {
      setLoading(true)
      try {
        const pool = await loadBankPool(bank)
        const cards = sliceStudyCardsRange(pool, bank, offset)
        if (cards.length === 0) return
        const start = async () => {
          const nextPool = await loadBankPool(bank)
          setSession({
            format: "study-cards",
            title,
            cards: sliceStudyCardsRange(nextPool, bank, offset),
            restart: start,
          })
        }
        setSession({
          format: "study-cards",
          title,
          cards,
          restart: start,
        })
      } finally {
        setLoading(false)
      }
    },
    [bank],
  )

  const startGroup = useCallback(
    (offset: number, start: number, end: number, label?: LocalizedText) => {
      const title = sessionGroupLabel(bank, start, end, label)
      if (format === "study-cards") {
        void beginStudyCards(title, offset)
        return
      }
      void beginMultipleChoice(
        title,
        (pool) => sliceBankGroup(pool, bank, offset),
        false,
        nailExamGroupHistoryId(bank.id, start, end),
      )
    },
    [bank, beginMultipleChoice, beginStudyCards, format],
  )

  if (session?.format === "multiple-choice") {
    return (
      <NailExamMultipleChoiceSession
        title={session.title}
        questions={session.questions}
        showChinese={showChinese}
        chineseToggle={chineseToggleInline}
        chineseToggleFixed={chineseToggleFixed}
        isRandom={session.isRandom}
        onProgress={({ answered, correct }) => {
          void import("@/lib/nail-exam-usage-store").then(({ reportNailExamProgress }) =>
            reportNailExamProgress({
              attemptId: session.attemptId,
              answered,
              correctSoFar: correct,
              questionCount: session.questions.length,
            }),
          )
        }}
        onComplete={({ correct, total, skipped, missed }) => {
          void import("@/lib/nail-exam-usage-store").then(({ reportNailExamCompleted }) =>
            reportNailExamCompleted({
              attemptId: session.attemptId,
              bankId: bank.id,
              bankName: bankReportName(bank),
              sessionTitle: withReportPrefix(bank, session.title.en),
              isRandom: session.isRandom,
              questionCount: total,
              correct,
              skipped,
              missed,
            }),
          )
          if (!session.groupHistoryId) return
          const nextEntry = nextNailExamGroupHistoryEntry(
            groupHistory[session.groupHistoryId],
            correct,
            total,
          )
          const nextHistory = { ...groupHistory, [session.groupHistoryId]: nextEntry }
          setGroupHistory(nextHistory)
          writeNailExamGroupHistory(window.localStorage, nextHistory)
          return nextEntry
        }}
        onRestart={() => {
          void session.restart()
        }}
        onExit={() => setSession(null)}
      />
    )
  }

  if (session?.format === "study-cards") {
    return (
      <NailExamStudyCardsSession
        trackingSourceId={bank.id}
        title={session.title}
        cards={session.cards}
        showChinese={showChinese}
        chineseToggle={chineseToggleInline}
        chineseToggleFixed={chineseToggleFixed}
        onRestart={() => {
          void session.restart()
        }}
        onExit={() => setSession(null)}
      />
    )
  }

  if (listHeader) {
    return (
      <>
        <NavigationMenu />
        {chineseToggleFixed}
        <NailExamBankListMenu
          bank={bank}
          header={listHeader}
          backHref={backHref}
          backTitle={backTitle}
          groups={groups}
          groupHistory={groupHistory}
          format={format}
          onFormatChange={changeFormat}
          loading={loading}
          showChinese={showChinese}
          topSlot={topSlot}
          onStartGroup={(range) => startGroup(range.offset, range.start, range.end, range.label)}
          onStartRandom={(option) =>
            void beginMultipleChoice(option.title, (pool) => drawRandomOption(pool, bank, option), true)
          }
          onClearHistory={() => {
            const confirmed = window.confirm("Clear your Quiz scores for this topic?\n清除此主题的选择题成绩吗？")
            if (!confirmed) return
            setGroupHistory(clearNailExamBankHistory(window.localStorage, groupHistory, bank.id))
          }}
        />
      </>
    )
  }

  return (
    <>
      <NavigationMenu />
      {chineseToggleFixed}
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-4 pb-10 pt-20 dark:from-slate-900 dark:to-slate-800">
        <div className="mx-auto flex w-full max-w-md flex-col gap-7">
          <Link
            href={backHref}
            className="text-lg font-medium text-slate-600 underline-offset-2 hover:underline dark:text-slate-300"
          >
            ← {backTitle.en}
            {showChinese && <> | {backTitle.zh}</>}
          </Link>
          <div>
            <h1 className="text-4xl leading-tight font-bold text-slate-900 dark:text-white">
              {bank.publicName.en}
            </h1>
            {showChinese && (
              <p className="mt-1 text-xl font-semibold text-slate-400 dark:text-slate-500">
                {bank.publicName.zh}
              </p>
            )}
            <p className="mt-2.5 text-lg text-slate-600 dark:text-slate-300">
              {summary.en}
              {showChinese && <> | {summary.zh}</>}
            </p>
          </div>

          {topSlot}

          {hasGroups && (
          <div>
            <p className="mb-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
              Study format{showChinese && " | 学习方式"}
            </p>
            <div className="flex gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
              {STUDY_FORMATS.map((option) => {
                const selected = format === option.id
                const Icon = STUDY_FORMAT_ICONS[option.id]
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => changeFormat(option.id)}
                    className={cn(
                      "flex flex-1 flex-col items-center gap-1.5 rounded-xl px-2 py-3 transition-colors",
                      selected
                        ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={selected ? 2.25 : 2} aria-hidden />
                    <span className={cn("text-base leading-tight", selected ? "font-bold" : "font-medium")}>
                      {option.title.en}
                      {showChinese && (
                        <>
                          <br />
                          <span className="text-sm" lang="zh-Hans">
                            {option.title.zh}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          )}

          {hasGroups && (
          <div>
            <p className="mb-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
              Question groups{showChinese && " | 题目分组"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {groups.map((range) => {
                const label = range.label ?? groupLabel(range.start, range.end)
                const historyEntry = groupHistory[nailExamGroupHistoryId(bank.id, range.start, range.end)]
                const perfect = format === "multiple-choice" && (historyEntry?.perfect ?? 0) > 0
                return (
                  <button
                    key={range.offset}
                    type="button"
                    disabled={loading}
                    onClick={() => startGroup(range.offset, range.start, range.end, range.label)}
                    className={cn(
                      "relative min-h-[7.75rem] rounded-2xl border px-3 py-2 text-left font-semibold shadow-sm transition-shadow hover:shadow-md disabled:opacity-60",
                      range.label ? "pr-8 text-base leading-snug" : "text-lg",
                      ACCENT[bank.accent],
                    )}
                  >
                    {perfect && (
                      <span className="absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500">
                        <CheckCircle2 className="size-3.5" aria-hidden />
                      </span>
                    )}
                    {label.en}
                    {range.label && showChinese && (
                      <span className="block text-sm font-medium opacity-80" lang="zh-Hans">
                        {label.zh}
                      </span>
                    )}
                    <span className="mt-1 block min-h-12 text-xs leading-4 font-medium opacity-80">
                      {format === "multiple-choice" && (
                        historyEntry ? (
                          <>
                            <span className="flex flex-wrap gap-x-1.5">
                              <span className="whitespace-nowrap">
                                {historyEntry.attempts} {historyEntry.attempts === 1 ? "attempt" : "attempts"}
                              </span>
                              <span className="whitespace-nowrap">· {historyEntry.perfect} perfect</span>
                            </span>
                            <span className="flex flex-wrap gap-x-1.5">
                              <span className="whitespace-nowrap">
                                Last {historyEntry.lastScore}/{historyEntry.total}
                              </span>
                              <span className="whitespace-nowrap">
                                · Best {historyEntry.bestScore}/{historyEntry.total}
                              </span>
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="block">Not attempted yet</span>
                            {showChinese && (
                              <span className="block" lang="zh-Hans">尚未尝试</span>
                            )}
                          </>
                        )
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          )}

          {format === "multiple-choice" && bank.randomOptions.length > 0 && (
            <div>
              <p className="mb-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
                {hasGroups ? "Random practice" : "Choose a test"}
                {showChinese && (hasGroups ? " | 随机练习" : " | 选择测试")}
              </p>
              <div className="flex flex-col gap-2">
                {bank.randomOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      void beginMultipleChoice(
                        option.title,
                        (pool) => drawRandomOption(pool, bank, option),
                        true,
                      )
                    }
                    className="min-h-12 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left disabled:opacity-60 dark:border-emerald-900/50 dark:bg-emerald-950/30"
                  >
                    <span className="block text-lg font-semibold text-slate-900 dark:text-white">
                      {option.title.en}
                      {showChinese && <> | {option.title.zh}</>}
                    </span>
                    <span className="text-base text-slate-600 dark:text-slate-300">
                      {option.description ? (
                        <>
                          {option.description.en}
                          {showChinese && ` | ${option.description.zh}`}
                        </>
                      ) : (
                        <>
                          {option.count} random questions
                          {showChinese && ` | ${option.count} 道随机题目`}
                        </>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <details className="rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-lg dark:border-slate-700 dark:bg-slate-900/40">
            <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-200">
              Source information{showChinese && " | 来源说明"}
            </summary>
            <p className="mt-2 text-slate-600 dark:text-slate-300">{bank.internalSourceName}</p>
            {bank.originalViewerHref && (
              <Link
                href={bank.originalViewerHref}
                className="mt-1 inline-block font-medium text-slate-800 underline dark:text-slate-100"
              >
                Original / 原文
              </Link>
            )}
            {Object.keys(groupHistory).some((key) => key.startsWith(`${bank.id}:`)) && (
              <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Practice history stays in this browser only.
                  {showChinese && <> | 练习记录仅保存在此浏览器中。</>}
                </p>
                <button
                  type="button"
                  className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60"
                  onClick={() => {
                    const confirmed = window.confirm(
                      "Clear the Multiple Choice history for this bank?\n清除此题库的选择题练习记录吗？",
                    )
                    if (!confirmed) return
                    setGroupHistory(clearNailExamBankHistory(window.localStorage, groupHistory, bank.id))
                  }}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Clear this bank’s history{showChinese && " | 清除此题库记录"}
                </button>
              </div>
            )}
          </details>
        </div>
      </div>
    </>
  )
}
