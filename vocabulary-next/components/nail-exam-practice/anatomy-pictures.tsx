"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { CheckCircle2, Crosshair, Layers, ListChecks, Sparkles, Trash2, XCircle } from "lucide-react"

import { ExamQuizChineseToggle } from "@/components/ExamQuizChineseToggle"
import { NavigationMenu } from "@/components/NavigationMenu"
import { AnatomyFigurePicture } from "@/components/nail-exam-practice/anatomy-figure"
import {
  CleanListBackLink,
  CleanListBadge,
  CleanListButtonRow,
  CleanListGroup,
  CleanListPage,
  CleanListSection,
  CleanListTitle,
} from "@/components/nail-exam-practice/clean-list"
import { GroupHistorySummary, GroupStats, LastScore } from "@/components/nail-exam-practice/group-history"
import { speak } from "@/components/nail-exam-practice/look-alike-drill"
import { useExamQuizPreferences } from "@/contexts/ExamQuizPreferencesContext"
import type { ExamQuestion, LocalizedText } from "@/data/exam-quiz/types"
import { loadKellyPangQuestions } from "@/data/kelly-pang-portal/loadQuestions"
import {
  ANATOMY_SETS,
  ANATOMY_TITLE,
  PICTURE_QUESTIONS,
  type AnatomyTerm,
  type PictureQuestion,
} from "@/data/nail-anatomy/pictures"
import { NAIL_EXAM_PRACTICE_HREF, NAIL_EXAM_PRACTICE_TITLE } from "@/data/nail-exam-practice/catalog"
import {
  anatomyTerm,
  buildFindRound,
  buildLearnRound,
  buildNamePrompt,
  buildNameRound,
  dotsOn,
  ANATOMY_HISTORY_ID,
  anatomyHistoryId,
  findableTerms,
  missedPartName,
  pictureQuestionsFor,
  spotOn,
  termsFor,
  type AnatomyFilter,
  type NamePrompt,
  type TermCard,
} from "@/lib/anatomy-pictures"
import {
  clearNailExamBankHistory,
  nextNailExamGroupHistoryEntry,
  readNailExamGroupHistory,
  writeNailExamGroupHistory,
  type NailExamGroupHistory,
  type NailExamGroupHistoryEntry,
} from "@/lib/nail-exam-practice-history"
import { anatomySourceId, type AnatomyMode } from "@/lib/nail-exam-practice-sessions"
import { fisherYatesShuffle } from "@/lib/nail-technician-qa-reel"
import { clearAudioQueue } from "@/lib/tts"
import { usePracticeSession } from "@/lib/use-practice-session"
import { cn } from "@/lib/utils"

type Mode = AnatomyMode

const MODES: readonly { id: Mode; title: LocalizedText; icon: ReactNode; color: string }[] = [
  { id: "learn", title: { en: "Learn", zh: "学习" }, icon: <Layers />, color: "bg-violet-700" },
  { id: "name", title: { en: "Pick the name", zh: "选名称" }, icon: <ListChecks />, color: "bg-blue-700" },
  { id: "find", title: { en: "Find it", zh: "找位置" }, icon: <Crosshair />, color: "bg-emerald-700" },
  { id: "kelly", title: { en: "Kelly Pang questions", zh: "Kelly Pang 考题" }, icon: <Sparkles />, color: "bg-pink-600" },
]

const SET_LABEL = { en: "Topic", zh: "主题" } as const
const MODE_LABEL = { en: "How to practice", zh: "练习方式" } as const
const FILTERS: readonly { id: AnatomyFilter; title: LocalizedText }[] = [
  { id: "all", title: { en: "All", zh: "全部" } },
  ...ANATOMY_SETS,
]

type KellyItem = { picture: PictureQuestion; question: ExamQuestion }
type Item =
  | { kind: "learn"; card: TermCard }
  | { kind: "name"; prompt: NamePrompt }
  | { kind: "find"; card: TermCard }
  | { kind: "kelly"; item: KellyItem }

type Phase =
  | { kind: "setup" }
  /** `picked` is a choice or dot index. A flipped Learn card uses 0. */
  /** `scoreId` is where a full quiz round saves its score. Learn and redoing missed ones have none. */
  | { kind: "card"; items: Item[]; at: number; picked: number | null; missed: Item[]; scoreId: string | null }
  | { kind: "done"; total: number; missed: Item[]; history: NailExamGroupHistoryEntry | null }

function itemKey(item: Item): string {
  if (item.kind === "kelly") return item.item.question.id
  return item.kind === "name" ? item.prompt.term.id : item.card.term.id
}

/** The same question again with its choices in a new order. */
function reshuffled(item: Item): Item {
  if (item.kind === "name") return { kind: "name", prompt: buildNamePrompt(item.prompt, Math.random) }
  if (item.kind === "kelly") return withShuffledChoices(item.item)
  return item
}

function withShuffledChoices({ picture, question }: KellyItem): Item {
  const choices = fisherYatesShuffle([...question.choices], Math.random)
  return { kind: "kelly", item: { picture, question: { ...question, choices } } }
}

export function AnatomyPictures() {
  const { showChinese } = useExamQuizPreferences()
  // "English | 中文" when Chinese is on, English only when it is off.
  const bi = (en: string, zh: string) => (showChinese ? `${en} | ${zh}` : en)

  const [filter, setFilter] = useState<AnatomyFilter>("all")
  const [mode, setMode] = useState<Mode | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: "setup" })
  const [kelly, setKelly] = useState<ReadonlyMap<string, ExamQuestion> | null>(null)
  const [kellyFailed, setKellyFailed] = useState(false)

  // Scores stay in this browser, like the other quizzes.
  const [history, setHistory] = useState<NailExamGroupHistory>({})
  useEffect(() => setHistory(readNailExamGroupHistory(window.localStorage)), [])

  const modeTitle = MODES.find((entry) => entry.id === mode)?.title
  const tracker = usePracticeSession(
    mode && modeTitle
      ? {
          kind: mode === "learn" ? "study-cards" : "look-alike",
          sourceId: anatomySourceId(mode),
          title: `${ANATOMY_TITLE.en}: ${modeTitle.en}`,
        }
      : null,
  )

  useEffect(() => {
    let current = true
    loadKellyPangQuestions()
      .then((questions) => {
        if (current) setKelly(new Map(questions.map((question) => [question.id, question])))
      })
      .catch((error) => {
        console.warn("Failed to load the Kelly Pang questions:", error)
        if (current) setKellyFailed(true)
      })
    return () => {
      current = false
    }
  }, [])

  // Stop any speech when the learner moves to another card or leaves.
  const screenKey = phase.kind === "card" ? `card-${phase.at}` : phase.kind
  useEffect(() => {
    if (phase.kind === "card") window.scrollTo({ top: 0 })
    return () => clearAudioQueue()
    // Only when the screen changes, not on every answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenKey])

  // Kelly Pang answers are long, so bring the right answer and the tip into view.
  const feedbackRef = useRef<HTMLDivElement>(null)
  const answeredNow = phase.kind === "card" && phase.picked !== null
  useEffect(() => {
    if (answeredNow) feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [answeredNow])

  const countFor = (id: Mode) =>
    id === "kelly" ? pictureQuestionsFor(filter).length : id === "find" ? findableTerms(filter).length : termsFor(filter).length

  const buildItems = (id: Mode): Item[] => {
    if (id === "learn") return buildLearnRound(filter, Math.random).map((card) => ({ kind: "learn", card }))
    if (id === "name") return buildNameRound(filter, Math.random).map((prompt) => ({ kind: "name", prompt }))
    if (id === "find") return buildFindRound(filter, Math.random).map((card) => ({ kind: "find", card }))
    return fisherYatesShuffle([...pictureQuestionsFor(filter)], Math.random).flatMap((picture) => {
      const question = kelly?.get(picture.questionId)
      return question ? [withShuffledChoices({ picture, question })] : []
    })
  }

  const start = (items: Item[], scoreId: string | null) => {
    if (items.length > 0) setPhase({ kind: "card", items, at: 0, picked: null, missed: [], scoreId })
  }
  const startMode = (id: Mode) => {
    setMode(id)
    start(buildItems(id), id === "learn" ? null : anatomyHistoryId(id, filter))
  }
  const saveScore = (scoreId: string, correct: number, total: number) => {
    // Read again first, so scores saved in another tab are kept.
    const saved = readNailExamGroupHistory(window.localStorage)
    const entry = nextNailExamGroupHistoryEntry(saved[scoreId], correct, total)
    const updated = { ...saved, [scoreId]: entry }
    setHistory(updated)
    writeNailExamGroupHistory(window.localStorage, updated)
    return entry
  }
  const clearScores = () => {
    if (!window.confirm("Clear your Anatomy Pictures scores?\n清除解剖图的成绩吗？")) return
    setHistory(clearNailExamBankHistory(window.localStorage, readNailExamGroupHistory(window.localStorage), ANATOMY_HISTORY_ID))
  }
  const backToSetup = () => {
    setPhase({ kind: "setup" })
    setMode(null)
  }

  const page = (children: ReactNode) => (
    <>
      <NavigationMenu />
      <ExamQuizChineseToggle />
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-4 pb-6 pt-16 dark:from-slate-900 dark:to-slate-800">
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">{children}</div>
      </div>
    </>
  )

  if (phase.kind === "card") {
    const item = phase.items[phase.at]
    const answered = phase.picked !== null
    const isLast = phase.at === phase.items.length - 1
    const score = phase.at + (answered ? 1 : 0) - phase.missed.length

    const answer = (picked: number, correct: boolean, missedWord: string) => {
      if (answered) return
      tracker.seeCard(itemKey(item))
      tracker.answer(correct, correct ? undefined : missedWord)
      setPhase({ ...phase, picked, missed: correct ? phase.missed : [...phase.missed, item] })
    }
    const next = () => {
      if (isLast) {
        tracker.reachEnd()
        const total = phase.items.length
        const entry = phase.scoreId ? saveScore(phase.scoreId, total - phase.missed.length, total) : null
        setPhase({ kind: "done", total, missed: phase.missed, history: entry })
      } else setPhase({ ...phase, at: phase.at + 1, picked: null })
    }

    const header = (
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={backToSetup}
          className="min-h-11 text-lg font-medium text-slate-600 underline-offset-2 hover:underline dark:text-slate-300"
        >
          ← {ANATOMY_TITLE.en}
        </button>
        <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-600 tabular-nums shadow-sm dark:bg-slate-800 dark:text-slate-300">
          {phase.at + 1} / {phase.items.length}
          {item.kind !== "learn" && ` · ✓ ${score}`}
        </span>
      </div>
    )
    const nextButton = (
      <div className="sticky bottom-3 z-10">
        <button
          type="button"
          onClick={next}
          className="min-h-14 w-full rounded-2xl bg-sky-600 px-4 py-3 text-lg font-semibold text-white shadow-lg hover:bg-sky-700"
        >
          {!isLast
            ? bi("Next", item.kind === "learn" ? "下一张" : "下一题")
            : item.kind === "learn"
              ? bi("Finish", "完成")
              : bi("See my score", "查看成绩")}
        </button>
      </div>
    )

    if (item.kind === "learn") {
      const { term, spot } = item.card
      const flip = () => {
        if (answered) return
        tracker.seeCard(term.id)
        setPhase({ ...phase, picked: 0 })
      }
      return page(
        <>
          {header}
          <AnatomyFigurePicture figure={spot.figure} spot={spot} />
          {answered ? (
            <>
              <TermDetails term={term} showChinese={showChinese} kelly={kelly} />
              {nextButton}
            </>
          ) : (
            <>
              <PromptLine term={term} showChinese={showChinese} />
              <button
                type="button"
                onClick={flip}
                className="min-h-14 rounded-2xl bg-sky-600 px-4 py-3 text-lg font-semibold text-white shadow-sm hover:bg-sky-700"
              >
                {bi("Show the name", "显示名称")}
              </button>
            </>
          )}
        </>,
      )
    }

    if (item.kind === "name") {
      const { term, spot, choices } = item.prompt
      const answerIndex = choices.findIndex((choice) => choice.id === term.id)
      return page(
        <>
          {header}
          <AnatomyFigurePicture figure={spot.figure} spot={spot} />
          <PromptLine term={term} showChinese={showChinese} />
          <div className="grid grid-cols-2 gap-2.5">
            {choices.map((choice, index) => (
              <ChoiceButton
                key={choice.id}
                text={choice.name}
                showChinese={showChinese}
                state={choiceState(index, answerIndex, phase.picked)}
                onPick={() => answer(index, index === answerIndex, term.name.en)}
              />
            ))}
          </div>
          {answered && (
            <>
              <Verdict correct={phase.picked === answerIndex} name={term.name} showChinese={showChinese} />
              <TermDetails term={term} showChinese={showChinese} kelly={kelly} />
              {nextButton}
            </>
          )}
        </>,
      )
    }

    if (item.kind === "find") {
      const { term, spot } = item.card
      const dots = dotsOn(spot.figure, term.id)
      const answerIndex = dots.findIndex((dot) => dot.termId === term.id)
      const wrongId = answered && phase.picked !== answerIndex ? dots[phase.picked!].termId : undefined
      const wrongTerm = wrongId ? anatomyTerm(wrongId) : undefined
      return page(
        <>
          {header}
          <div className="rounded-2xl bg-white px-4 py-3 shadow-sm dark:bg-slate-900">
            <p className="text-base text-slate-600 dark:text-slate-300">{bi("Tap the dot on the:", "点出这个部位：")}</p>
            <Spoken text={term.name.en}>
              <span className="block text-2xl font-bold text-slate-900 dark:text-white">{term.name.en}</span>
              {showChinese && (
                <span className="block text-lg text-slate-600 dark:text-slate-300" lang="zh-Hans">
                  {term.name.zh}
                </span>
              )}
            </Spoken>
          </div>
          <AnatomyFigurePicture
            figure={spot.figure}
            spot={answered ? spot : undefined}
            dots={dots}
            onPickDot={(index) => answer(index, index === answerIndex, term.name.en)}
            result={answered ? { answer: answerIndex, picked: phase.picked! } : undefined}
          />
          {answered && (
            <>
              <Verdict
                correct={phase.picked === answerIndex}
                name={term.name}
                wrongName={wrongTerm?.name}
                showChinese={showChinese}
              />
              <TermDetails term={term} showChinese={showChinese} kelly={kelly} />
              {nextButton}
            </>
          )}
        </>,
      )
    }

    const { picture, question } = item.item
    const answerIndex = question.choices.findIndex((choice) => choice.id === question.correctChoiceId)
    const correctChoice = question.choices[answerIndex]
    return page(
      <>
        {header}
        <AnatomyFigurePicture
          figure={picture.figure}
          spot={picture.termId ? spotOn(picture.termId, picture.figure) : undefined}
          compact
        />
        <Spoken text={question.question.en}>
          <span className="block text-xl leading-snug font-bold text-slate-900 dark:text-white">{question.question.en}</span>
          {showChinese && (
            <span className="mt-0.5 block text-base text-slate-600 dark:text-slate-300" lang="zh-Hans">
              {question.question.zh}
            </span>
          )}
        </Spoken>
        <div className="flex flex-col gap-2.5">
          {question.choices.map((choice, index) => (
            <ChoiceButton
              key={choice.id}
              text={choice}
              showChinese={showChinese}
              state={choiceState(index, answerIndex, phase.picked)}
              onPick={() => answer(index, index === answerIndex, missedPartName(picture))}
            />
          ))}
        </div>
        {answered && (
          <>
            <div ref={feedbackRef} className="flex scroll-mb-24 flex-col gap-3">
              <Verdict correct={phase.picked === answerIndex} showChinese={showChinese} />
              <InfoBox>
                <Spoken text={correctChoice.en}>
                  <span className="block text-xl leading-snug font-bold text-emerald-800 dark:text-emerald-400">
                    {correctChoice.en}
                  </span>
                  {showChinese && (
                    <span className="block text-base text-slate-600 dark:text-slate-300" lang="zh-Hans">
                      {correctChoice.zh}
                    </span>
                  )}
                </Spoken>
                {question.lockPoint && (
                  <Spoken text={question.lockPoint.en} className="mt-2">
                    <span className="block text-lg leading-snug text-slate-900 dark:text-white">{question.lockPoint.en}</span>
                    {showChinese && (
                      <span className="mt-1 block text-base text-slate-600 dark:text-slate-300" lang="zh-Hans">
                        {question.lockPoint.zh}
                      </span>
                    )}
                  </Spoken>
                )}
              </InfoBox>
            </div>
            {nextButton}
          </>
        )}
      </>,
    )
  }

  if (phase.kind === "done") {
    const learned = mode === "learn"
    const missedCount = phase.missed.length
    return page(
      <>
        <h1 className="mt-6 text-center text-3xl font-bold text-slate-900 tabular-nums dark:text-white">
          {learned ? bi("Finished!", "学完了！") : `${phase.total - missedCount} / ${phase.total}`}
        </h1>
        <p className="text-center text-lg text-slate-600 dark:text-slate-300">
          {learned
            ? bi(`You studied ${phase.total} cards.`, `你学了 ${phase.total} 张卡片。`)
            : missedCount === 0
              ? bi("Perfect!", "全对！")
              : bi(`You missed ${missedCount}.`, `错了 ${missedCount} 题。`)}
        </p>
        {phase.history && <GroupHistorySummary entry={phase.history} showChinese={showChinese} />}
        {missedCount > 0 && (
          <button
            type="button"
            onClick={() => start(fisherYatesShuffle(phase.missed.map(reshuffled), Math.random), null)}
            className="min-h-14 rounded-2xl bg-rose-600 px-4 py-3 text-lg font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            {bi("Try the missed ones again", "再练错题")}
          </button>
        )}
        <button
          type="button"
          onClick={() => mode && startMode(mode)}
          className="min-h-14 rounded-2xl bg-sky-600 px-4 py-3 text-lg font-semibold text-white shadow-sm hover:bg-sky-700"
        >
          {bi("New round", "再来一轮")}
        </button>
        <button
          type="button"
          onClick={backToSetup}
          className="min-h-12 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-lg font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {bi("Choose another practice", "选择其他练习")}
        </button>
      </>,
    )
  }

  return (
    <>
      <NavigationMenu />
      <ExamQuizChineseToggle />
      <CleanListPage>
        <CleanListBackLink href={NAIL_EXAM_PRACTICE_HREF} title={NAIL_EXAM_PRACTICE_TITLE} showChinese={showChinese} />
        <CleanListTitle
          title={ANATOMY_TITLE}
          subtitle={showChinese ? "Kelly Pang 考到的部位" : "The parts Kelly Pang asks about"}
          showChinese={showChinese}
        />

        <CleanListSection label={SET_LABEL} showChinese={showChinese}>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={filter === entry.id}
                onClick={() => setFilter(entry.id)}
                className={cn(
                  "min-h-11 rounded-full px-4 text-base font-semibold transition-colors",
                  filter === entry.id
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-white text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
                )}
              >
                {entry.title.en}
                {showChinese && (
                  <span className="ml-1.5 text-sm font-normal" lang="zh-Hans">
                    {entry.title.zh}
                  </span>
                )}
              </button>
            ))}
          </div>
        </CleanListSection>

        <CleanListSection label={MODE_LABEL} showChinese={showChinese}>
          <CleanListGroup>
            {MODES.map((entry) => {
              const scores = entry.id === "learn" ? undefined : history[anatomyHistoryId(entry.id, filter)]
              const notTaken = entry.id === "learn" ? undefined : bi("Not taken yet", "还没做过")
              return (
                <CleanListButtonRow
                  key={entry.id}
                  onClick={() => startMode(entry.id)}
                  disabled={entry.id === "kelly" && !kelly}
                  badge={<CleanListBadge className={cn(entry.color, "text-white")}>{entry.icon}</CleanListBadge>}
                  title={entry.title}
                  showChinese={showChinese}
                  meta={scores ? <GroupStats entry={scores} showChinese={showChinese} /> : notTaken}
                  trailing={scores ? <LastScore entry={scores} /> : countFor(entry.id)}
                />
              )
            })}
          </CleanListGroup>
          {kellyFailed && (
            <p role="alert" className="px-1 text-sm text-rose-700 dark:text-rose-400">
              {bi("Kelly Pang questions did not load. Reload the page to try again.", "Kelly Pang 考题没有加载成功，请刷新页面。")}
            </p>
          )}
        </CleanListSection>

        {Object.keys(history).some((key) => key.startsWith(`${ANATOMY_HISTORY_ID}:`)) && (
          <button
            type="button"
            onClick={clearScores}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-center px-3 text-sm font-medium text-slate-600 underline-offset-2 hover:text-rose-700 hover:underline dark:text-slate-300"
          >
            <Trash2 className="size-3.5" aria-hidden />
            {bi("Clear my scores", "清除成绩")}
          </button>
        )}
      </CleanListPage>
    </>
  )
}

/** Text that reads its English aloud when touched. */
function Spoken({ text, className, children }: { text: string; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className={cn(
        "block w-full min-w-0 touch-manipulation rounded-lg text-left transition-colors active:bg-sky-100 dark:active:bg-sky-900/50",
        className,
      )}
    >
      {children}
    </button>
  )
}

/** The cards write "palm UP" and "sub = under", which a voice would misread. */
function toSpeech(text: string): string {
  return text.replace(/\b[A-Z]{2,}\b/g, (word) => word.toLowerCase()).replaceAll(" = ", " means ")
}

/** What to ask about a marked part. Muscles also say what they do, as the exam does. */
function PromptLine({ term, showChinese }: { term: AnatomyTerm; showChinese: boolean }) {
  const ask = term.clue ? { en: "What is the name?", zh: "叫什么名称？" } : { en: "What is the marked part called?", zh: "标出的部位叫什么？" }
  const question = term.clue ? `${term.clue.en} ${ask.en}` : ask.en
  return (
    <Spoken text={question} className="px-1">
      <span className="block text-xl leading-snug font-bold text-slate-900 dark:text-white">{question}</span>
      {showChinese && (
        <span className="block text-base text-slate-600 dark:text-slate-300" lang="zh-Hans">
          {term.clue ? `${term.clue.zh}${ask.zh}` : ask.zh}
        </span>
      )}
    </Spoken>
  )
}

type ChoiceState = "open" | "answer" | "wrong" | "other"

function choiceState(index: number, answer: number, picked: number | null): ChoiceState {
  if (picked === null) return "open"
  if (index === answer) return "answer"
  return index === picked ? "wrong" : "other"
}

function ChoiceButton({
  text,
  showChinese,
  state,
  onPick,
}: {
  text: LocalizedText
  showChinese: boolean
  state: ChoiceState
  onPick: () => void
}) {
  return (
    <div
      className={cn(
        "flex items-stretch rounded-2xl border-2 transition-colors",
        state === "open" && "border-slate-200 bg-white hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900",
        state === "answer" && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40",
        state === "wrong" && "border-rose-400 bg-rose-50 dark:bg-rose-950/40",
        state === "other" && "border-slate-200 bg-white opacity-70 dark:border-slate-700 dark:bg-slate-900",
      )}
    >
      <button
        type="button"
        disabled={state !== "open"}
        onClick={onPick}
        className="min-h-14 min-w-0 flex-1 rounded-l-2xl py-2 pl-3 text-left"
      >
        <span className="block text-lg leading-tight font-semibold break-words text-slate-900 dark:text-white">{text.en}</span>
        {showChinese && (
          <span className="block text-sm text-slate-600 dark:text-slate-300" lang="zh-Hans">
            {text.zh}
          </span>
        )}
      </button>
      <span className="flex shrink-0 flex-col items-center justify-center">
        {state === "answer" && <CheckCircle2 className="mr-2 size-6 text-emerald-600" aria-label="Correct answer" />}
        {state === "wrong" && <XCircle className="mr-2 size-6 text-rose-500" aria-label="Your answer" />}
      </span>
    </div>
  )
}

function Verdict({
  correct,
  name,
  wrongName,
  showChinese,
}: {
  correct: boolean
  /** Leave out when the box below already starts with the answer. */
  name?: LocalizedText
  /** "Find it": the part the learner tapped instead. */
  wrongName?: LocalizedText
  showChinese: boolean
}) {
  return (
    <p
      role="status"
      className={cn(
        "text-center text-xl font-bold",
        correct ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400",
      )}
    >
      {correct ? "Correct!" : wrongName ? `You tapped the ${wrongName.en}.` : name ? `Answer: ${name.en}` : "Not quite."}
      {showChinese && (
        <span className="block text-base font-semibold" lang="zh-Hans">
          {correct ? "答对了！" : wrongName ? `你点的是${wrongName.zh}。` : name ? `答案：${name.zh}` : "不对。"}
        </span>
      )}
    </p>
  )
}

function InfoBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
      {children}
    </div>
  )
}

/** The name, how to say it, what it is, and how Kelly Pang asks about it. */
function TermDetails({
  term,
  showChinese,
  kelly,
}: {
  term: AnatomyTerm
  showChinese: boolean
  kelly: ReadonlyMap<string, ExamQuestion> | null
}) {
  const asked = PICTURE_QUESTIONS.filter((entry) => entry.termId === term.id)
    .map((entry) => kelly?.get(entry.questionId))
    .find((question) => question !== undefined)
  const askedAnswer = asked?.choices.find((choice) => choice.id === asked.correctChoiceId)

  return (
    <InfoBox>
      <Spoken text={term.name.en}>
        <span className="block text-2xl leading-tight font-bold text-slate-900 dark:text-white">{term.name.en}</span>
        {showChinese && (
          <span className="block text-lg text-slate-700 dark:text-slate-200" lang="zh-Hans">
            {term.name.zh}
          </span>
        )}
        <span className="block text-base text-slate-600 dark:text-slate-300">
          {term.sayIt}
          {term.also && ` · also: ${term.also.en}`}
          {term.also && showChinese && <span lang="zh-Hans"> {term.also.zh}</span>}
        </span>
      </Spoken>
      <Spoken text={toSpeech(term.meaning.en)} className="mt-2">
        <span className="block text-lg leading-snug text-slate-900 dark:text-white">{term.meaning.en}</span>
        {showChinese && (
          <span className="block text-base text-slate-600 dark:text-slate-300" lang="zh-Hans">
            {term.meaning.zh}
          </span>
        )}
      </Spoken>
      {asked && askedAnswer && (
        <div className="mt-3 border-t border-amber-200 pt-3 dark:border-amber-900/50">
          <p className="text-sm font-semibold text-pink-700 dark:text-pink-400">
            Kelly Pang asks{showChinese && <span lang="zh-Hans"> 考题</span>}
          </p>
          <Spoken text={asked.question.en} className="py-1">
            <span className="block text-base text-slate-900 dark:text-white">{asked.question.en}</span>
            {showChinese && (
              <span className="block text-sm text-slate-600 dark:text-slate-300" lang="zh-Hans">
                {asked.question.zh}
              </span>
            )}
          </Spoken>
          <Spoken text={askedAnswer.en} className="py-1">
            <span className="block text-base font-semibold text-emerald-800 dark:text-emerald-400">{askedAnswer.en}</span>
            {showChinese && (
              <span className="block text-sm text-slate-600 dark:text-slate-300" lang="zh-Hans">
                {askedAnswer.zh}
              </span>
            )}
          </Spoken>
        </div>
      )}
    </InfoBox>
  )
}
