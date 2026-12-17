import assert from "node:assert/strict"
import test from "node:test"
import { readFileSync } from "node:fs"

import { PRACTICE_SOURCES } from "../data/exam-quiz/catalog.ts"
import {
  LEARNER_FACING_QUESTION_COUNT,
  LEGACY_EXAM_PRACTICE_REDIRECTS,
  MIXED_PRACTICE,
  NAIL_EXAM_BANKS,
  NAIL_EXAM_PRACTICE_HREF,
  NAIL_EXAM_PRACTICE_TITLE,
  STUDY_FORMATS,
  bankGroupCards,
  bankHrefForPracticeSource,
  getNailExamBank,
} from "../data/nail-exam-practice/catalog.ts"

test("public catalog uses approved learner-facing names and routes", () => {
  assert.equal(NAIL_EXAM_PRACTICE_TITLE.en, "Nail Exam Practice")
  assert.equal(NAIL_EXAM_PRACTICE_HREF, "/nail-exam-practice")
  assert.deepEqual(
    NAIL_EXAM_BANKS.map((bank) => [bank.id, bank.publicName.en, bank.href]),
    [
      ["official", "Official Practice", "/nail-exam-practice/official"],
      ["bank-a", "Practice Bank A", "/nail-exam-practice/bank-a"],
      ["bank-b", "Practice Bank B", "/nail-exam-practice/bank-b"],
      ["bank-c", "Practice Bank C", "/nail-exam-practice/bank-c"],
      ["kelly-nail-school", "Kelly Nail School", "/nail-exam-practice/kelly-nail-school"],
    ],
  )
  assert.deepEqual(
    STUDY_FORMATS.map((format) => format.title.en),
    ["Multiple Choice", "Study Cards"],
  )
  assert.equal(
    STUDY_FORMATS.some((format) => format.title.en === "Study Mode" || format.title.en === "Flash Cards"),
    false,
  )
})

test("public banks map to unchanged internal pools and group counts", () => {
  const official = getNailExamBank("official")
  const bankA = getNailExamBank("bank-a")
  const bankB = getNailExamBank("bank-b")
  const bankC = getNailExamBank("bank-c")
  const kelly = getNailExamBank("kelly-nail-school")

  assert.equal(official.internalSourceName, "Official Practice pool")
  assert.equal(official.idPrefix, "official-practice-")
  assert.equal(official.approvedCount, 100)
  assert.equal(official.groupCount, 5)
  assert.deepEqual(official.randomOptions.map((option) => option.count), [10, 25])

  assert.equal(bankA.internalSourceName, "Nail Test")
  assert.equal(bankA.practiceSourceId, PRACTICE_SOURCES[0].id)
  assert.equal(bankA.approvedCount, 156)
  assert.equal(bankA.groupCount, 8)

  assert.equal(bankB.internalSourceName, "Theory Update")
  assert.equal(bankB.practiceSourceId, PRACTICE_SOURCES[1].id)
  assert.equal(bankB.approvedCount, 28)
  assert.equal(bankB.groupCount, 2)

  assert.equal(bankC.internalSourceName, "Milady Comprehensive")
  assert.equal(bankC.practiceSourceId, PRACTICE_SOURCES[2].id)
  assert.equal(bankC.approvedCount, 164)
  assert.equal(bankC.groupCount, 9)

  assert.equal(kelly.internalSourceName, "Kelly Nail School — NAILS (EN) 2026")
  assert.equal(kelly.pool, "kelly")
  assert.equal(kelly.idPrefix, "kelly-")
  assert.equal(kelly.approvedCount, 89)
  assert.equal(kelly.groupCount, 5)

  assert.equal(
    NAIL_EXAM_BANKS.reduce((sum, bank) => sum + bank.approvedCount, 0),
    LEARNER_FACING_QUESTION_COUNT,
  )
})

test("calculated group boundaries cover each bank exactly once", () => {
  assert.deepEqual(bankGroupCards(getNailExamBank("official")).at(-1), {
    offset: 80,
    start: 81,
    end: 100,
    count: 20,
  })
  assert.deepEqual(bankGroupCards(getNailExamBank("bank-a")).at(-1), {
    offset: 140,
    start: 141,
    end: 156,
    count: 16,
  })
  assert.deepEqual(bankGroupCards(getNailExamBank("bank-b")).at(-1), {
    offset: 20,
    start: 21,
    end: 28,
    count: 8,
  })
  assert.deepEqual(bankGroupCards(getNailExamBank("bank-c")).at(-1), {
    offset: 160,
    start: 161,
    end: 164,
    count: 4,
  })
  assert.deepEqual(bankGroupCards(getNailExamBank("kelly-nail-school")).at(-1), {
    offset: 80,
    start: 81,
    end: 89,
    count: 9,
  })
})

test("legacy exam-practice routes map into the hub instead of textbook sections", () => {
  assert.deepEqual(
    LEGACY_EXAM_PRACTICE_REDIRECTS.map((entry) => [entry.from, entry.to]),
    [
      ["/exam-quiz", "/nail-exam-practice"],
      ["/official-exam-quiz", "/nail-exam-practice/official"],
      ["/nail-technician-qa-reel", "/nail-exam-practice/bank-a"],
    ],
  )
  assert.equal(bankHrefForPracticeSource("nail-test"), "/nail-exam-practice/bank-a")
  assert.equal(bankHrefForPracticeSource("theory-update"), "/nail-exam-practice/bank-b")
  assert.equal(bankHrefForPracticeSource("comprehensive"), "/nail-exam-practice/bank-c")
})

test("mixed practice stays secondary and preserves random sizes", () => {
  assert.equal(MIXED_PRACTICE.href, "/nail-exam-practice/mixed")
  assert.deepEqual(
    MIXED_PRACTICE.randomOptions.map((option) => option.count),
    [10, 30],
  )
  assert.equal(
    NAIL_EXAM_BANKS.some((bank) => bank.publicName.en === MIXED_PRACTICE.title.en),
    false,
  )
})

test("Study by Exam Topic lists NIC topics in exam order with named set groups", async () => {
  const {
    EXAM_TOPICS,
    EXAM_TOPIC_BANKS,
    EXAM_TOPICS_HREF,
    EXAM_TOPICS_PRACTICE_TEST_BANK,
    EXAM_TOPICS_QUESTION_COUNT,
  } = await import("../data/nail-exam-practice/catalog.ts")

  assert.equal(EXAM_TOPICS_HREF, "/nail-exam-practice/exam-topics")
  const orders = EXAM_TOPICS.map((topic) => topic.order)
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b))
  assert.equal(
    EXAM_TOPICS.reduce((sum, topic) => sum + topic.questionCount, 0),
    EXAM_TOPICS_QUESTION_COUNT,
  )

  for (const bank of EXAM_TOPIC_BANKS) {
    assert.equal(getNailExamBank(bank.id), bank)
    assert.equal(bank.pool, "exam-topics")
    assert.equal(bank.backHref, EXAM_TOPICS_HREF)
    const groups = bankGroupCards(bank)
    assert.ok(groups.length > 0)
    assert.ok(groups.every((group) => group.label?.en && group.label?.zh))
    assert.equal(groups.reduce((sum, group) => sum + group.count, 0), bank.approvedCount)
  }

  assert.equal(getNailExamBank(EXAM_TOPICS_PRACTICE_TEST_BANK.id), EXAM_TOPICS_PRACTICE_TEST_BANK)
  assert.deepEqual(
    EXAM_TOPICS_PRACTICE_TEST_BANK.randomOptions.map((option) => [option.count, option.weighted]),
    [
      [100, true],
      [50, true],
    ],
  )
  assert.equal(bankGroupCards(EXAM_TOPICS_PRACTICE_TEST_BANK).length, 0)
})

test("Kelly Pang Exam splits every question into its exam topic, in groups of 20", async () => {
  const { KELLY_PANG_TOPICS, KELLY_PANG_BANKS, KELLY_PANG_HREF, KELLY_PANG_QUESTION_COUNT, EXAM_TOPICS } = await import(
    "../data/nail-exam-practice/catalog.ts"
  )
  const release = JSON.parse(readFileSync(new URL("../question-bank/kelly-pang-portal/questions.json", import.meta.url), "utf8"))

  assert.equal(KELLY_PANG_HREF, "/nail-exam-practice/kelly-pang")
  assert.equal(KELLY_PANG_QUESTION_COUNT, 566)
  assert.equal(release.questions.length, KELLY_PANG_QUESTION_COUNT)
  assert.deepEqual(
    KELLY_PANG_TOPICS.map((topic) => [topic.id, topic.examWeightPercent]),
    EXAM_TOPICS.map((topic) => [topic.id, topic.examWeightPercent]),
  )

  const seen = new Set()
  for (const bank of KELLY_PANG_BANKS) {
    assert.equal(getNailExamBank(bank.id), bank)
    assert.equal(bank.pool, "kelly-pang")
    assert.equal(bank.backHref, KELLY_PANG_HREF)
    const questions = release.questions.filter((question) => question.id.startsWith(bank.idPrefix))
    assert.equal(questions.length, bank.approvedCount)
    const groups = bankGroupCards(bank)
    // Groups of 20; only the last may differ (a leftover under 10 is folded into it).
    assert.ok(groups.every((group, index) => group.count === 20 || index === groups.length - 1))
    assert.ok(groups.at(-1).count >= 10 && groups.at(-1).count < 30)
    assert.equal(groups.reduce((sum, group) => sum + group.count, 0), bank.approvedCount)
    for (const question of questions) {
      assert.equal(seen.has(question.id), false)
      seen.add(question.id)
      assert.ok(question.question.zh && question.explanation.zh && question.lockPoint.en && question.lockPoint.zh)
      assert.equal(question.choices.length, 4)
      assert.ok(question.choices.every((choice) => choice.en && choice.zh))
      assert.ok(question.choices.some((choice) => choice.id === question.correctChoice))
    }
  }
  assert.equal(seen.size, KELLY_PANG_QUESTION_COUNT)

  // The usage page labels Kelly Pang quizzes so they aren't confused with Prov Exam Topics.
  const { bankReportName, withReportPrefix, EXAM_TOPIC_BANKS } = await import("../data/nail-exam-practice/catalog.ts")
  const tools = KELLY_PANG_BANKS.find((bank) => bank.id === "kelly-pang-tools")
  assert.equal(bankReportName(tools), "Kelly Pang · Tools and Equipment")
  assert.equal(withReportPrefix(tools, "Tools and Equipment Q1–20"), "Kelly Pang · Tools and Equipment Q1–20")
  assert.equal(bankReportName(EXAM_TOPIC_BANKS[0]), EXAM_TOPIC_BANKS[0].publicName.en)
  assert.equal(withReportPrefix(EXAM_TOPIC_BANKS[0], "Mix all groups"), "Mix all groups")

  // corrections.json fixes ship in place of the captured text.
  const bySource = new Map(release.questions.map((question) => [question.sourceId, question]))
  assert.equal(bySource.get("M26-144").choices[0].en, "Inflammation around the nail")
  assert.doesNotMatch(bySource.get("M26-269").explanation.en, /no-light/)
  assert.match(bySource.get("M26-516").explanation.en, /crack/)
})
