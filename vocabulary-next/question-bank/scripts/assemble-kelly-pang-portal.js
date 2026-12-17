#!/usr/bin/env node
// Builds the learner-facing Kelly Pang Exam files from the captured portal bank and its Chinese:
//   kelly-pang-portal/manicurist-questions.json  (captured English, read only)
//   kelly-pang-portal/translations-zh.json        (Chinese + tips to remember, one entry per question)
//   kelly-pang-portal/corrections.json            (our fixes to a few source items; English and Chinese)
// into
//   kelly-pang-portal/questions.json              (all questions, topic order, app format)
//   data/kelly-pang-portal/index.generated.ts     (topics and groups of 20, for menus)
// `--check` fails if the files are stale or a question is missing its Chinese.

const fs = require("node:fs")
const path = require("node:path")

const bankDir = path.resolve(__dirname, "../kelly-pang-portal")
const sourcePath = path.join(bankDir, "manicurist-questions.json")
const translationsPath = path.join(bankDir, "translations-zh.json")
const correctionsPath = path.join(bankDir, "corrections.json")
const questionsPath = path.join(bankDir, "questions.json")
const indexPath = path.resolve(__dirname, "../../data/kelly-pang-portal/index.generated.ts")
const checkOnly = process.argv.includes("--check")

const GROUP_SIZE = 20
const MERGE_UNDER = 10
const CHOICE_IDS = ["a", "b", "c", "d"]

/** Kelly Pang topic id → NIC exam topic (same 8 content areas, same order). */
const TOPICS = [
  { kellyId: "infection_control", id: "infection-control", order: 1, zh: "感染控制与安全" },
  { kellyId: "anatomy_nail_conditions", id: "anatomy-physiology", order: 2, zh: "解剖、生理与指甲状况" },
  { kellyId: "nail_chemistry", id: "chemistry", order: 3, zh: "美甲产品化学" },
  { kellyId: "client_consultation", id: "pre-service", order: 4, zh: "顾客咨询与服务前准备" },
  { kellyId: "tools_equipment", id: "tools", order: 5, zh: "工具与设备" },
  { kellyId: "manicures_pedicures", id: "manicure-pedicure", order: 6, zh: "修手、修脚与按摩" },
  { kellyId: "nail_enhancements", id: "enhancements", order: 7, zh: "人造甲增强与延长" },
  { kellyId: "post_service", id: "post-service", order: 8, zh: "服务后流程" },
]

const problems = []
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"))
const translations = JSON.parse(fs.readFileSync(translationsPath, "utf8"))
const zhById = new Map(translations.questions.map((entry) => [entry.id, entry]))
const corrections = JSON.parse(fs.readFileSync(correctionsPath, "utf8")).corrections
const correctionsById = new Map()
for (const fix of corrections) {
  if (!correctionsById.has(fix.id)) correctionsById.set(fix.id, [])
  correctionsById.get(fix.id).push(fix)
}
const appliedCorrections = new Set()

/** Applies corrections.json to one built question. `from` must match the captured English. */
function applyCorrections(built, sourceQuestion) {
  for (const fix of correctionsById.get(sourceQuestion.id) || []) {
    const label = `${sourceQuestion.id} correction`
    if (!nonEmpty(fix.to?.en) || !nonEmpty(fix.to?.zh)) problems.push(`${label}: needs to.en and to.zh`)
    if (Number.isInteger(fix.choice)) {
      const choice = built.choices[fix.choice]
      if (!choice || sourceQuestion.choices.en[fix.choice] !== fix.from) {
        problems.push(`${label}: choice ${fix.choice} no longer reads "${fix.from}"`)
        continue
      }
      choice.en = fix.to.en
      choice.zh = fix.to.zh
    } else if (fix.field === "explanation") {
      if (sourceQuestion.explanation.en !== fix.from) {
        problems.push(`${label}: explanation no longer reads "${fix.from}"`)
        continue
      }
      built.explanation = { en: fix.to.en, zh: fix.to.zh }
    } else {
      problems.push(`${label}: give a choice index or field "explanation"`)
      continue
    }
    appliedCorrections.add(fix)
  }
}

const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0
const words = (value) => (value.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g) || []).length

const questions = []
const topics = []
for (const topic of TOPICS) {
  const sourceTopic = source.topics.find((entry) => entry.id === topic.kellyId)
  if (!sourceTopic) {
    problems.push(`missing source topic ${topic.kellyId}`)
    continue
  }
  const items = source.questions.filter((q) => q.topicId === topic.kellyId)
  items.forEach((q, index) => {
    const zh = zhById.get(q.id)
    const id = `kp-${topic.order}-${String(index + 1).padStart(3, "0")}`
    if (!zh) {
      problems.push(`${q.id}: no Chinese`)
      return
    }
    if (q.choices.en.length !== 4 || zh.choices?.length !== 4) problems.push(`${q.id}: needs 4 choices`)
    for (const [field, value] of [
      ["question", zh.question],
      ["explanation", zh.explanation],
      ["lockPoint.en", zh.lockPoint?.en],
      ["lockPoint.zh", zh.lockPoint?.zh],
      ...(zh.choices || []).map((choice, i) => [`choice ${i + 1}`, choice]),
    ]) {
      if (!nonEmpty(value)) problems.push(`${q.id}: empty ${field}`)
    }
    if (nonEmpty(zh.lockPoint?.en) && words(zh.lockPoint.en) > 20) problems.push(`${q.id}: tip over 20 words`)
    const built = {
      id,
      sourceId: q.id,
      topicId: topic.id,
      question: { en: q.question.en, zh: zh.question },
      choices: q.choices.en.map((en, i) => ({ id: CHOICE_IDS[i], en, zh: zh.choices[i] })),
      correctChoice: CHOICE_IDS[q.correctIndex],
      explanation: { en: q.explanation.en, zh: zh.explanation },
      lockPoint: { en: zh.lockPoint.en, zh: zh.lockPoint.zh },
      status: "approved",
    }
    applyCorrections(built, q)
    questions.push(built)
  })
  // Groups of 20; a leftover of under 10 joins the group before it (like the Milady chapters).
  const groups = []
  for (let offset = 0; offset < items.length; ) {
    let count = Math.min(GROUP_SIZE, items.length - offset)
    const leftover = items.length - offset - count
    if (leftover > 0 && leftover < MERGE_UNDER) count += leftover
    groups.push({ offset, count })
    offset += count
  }
  topics.push({
    id: topic.id,
    order: topic.order,
    title: { en: sourceTopic.name.en, zh: topic.zh },
    questionCount: items.length,
    groups,
  })
}

for (const fix of corrections) {
  if (!appliedCorrections.has(fix)) problems.push(`${fix.id} correction was not applied`)
}
if (questions.length !== source.total) problems.push(`expected ${source.total} questions, built ${questions.length}`)

const sourceTitle = `${source.source.bank} (${source.source.site}, captured ${source.source.capturedAt})`
const questionsFile = {
  schemaVersion: "1.0.0",
  language: { source: "en", translation: "zh-Hans" },
  sourceTitle,
  statistics: { total: questions.length, topics: topics.length },
  questions,
}
const indexFile = { schemaVersion: "1.0.0", sourceTitle, groupSize: GROUP_SIZE, totalQuestions: questions.length, topics }

const questionsText = `${JSON.stringify(questionsFile, null, 2)}\n`
const indexText =
  "// Generated by question-bank/scripts/assemble-kelly-pang-portal.js. Do not edit.\n\n" +
  `export const KELLY_PANG_INDEX = ${JSON.stringify(indexFile, null, 2)} as const\n`

if (problems.length) {
  console.error(`Kelly Pang Exam: ${problems.length} problem(s)`)
  for (const problem of problems.slice(0, 50)) console.error(`  ${problem}`)
  process.exit(1)
}

if (checkOnly) {
  const stale = [
    [questionsPath, questionsText],
    [indexPath, indexText],
  ].filter(([file, text]) => !fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text)
  if (stale.length) {
    console.error(`Kelly Pang Exam files are stale: ${stale.map(([file]) => path.relative(process.cwd(), file)).join(", ")}`)
    console.error("Run: node question-bank/scripts/assemble-kelly-pang-portal.js")
    process.exit(1)
  }
  console.log(`Kelly Pang Exam: ${questions.length} questions in ${topics.length} topics, up to date`)
} else {
  fs.mkdirSync(path.dirname(indexPath), { recursive: true })
  fs.writeFileSync(questionsPath, questionsText)
  fs.writeFileSync(indexPath, indexText)
  console.log(`Kelly Pang Exam: wrote ${questions.length} questions in ${topics.length} topics`)
}
