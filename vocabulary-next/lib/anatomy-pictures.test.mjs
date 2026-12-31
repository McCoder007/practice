import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"

import { ANATOMY_FIGURES, ANATOMY_SETS, ANATOMY_TERMS, PICTURE_QUESTIONS } from "../data/nail-anatomy/pictures.ts"
import {
  buildFindRound,
  buildLearnRound,
  buildNameRound,
  dotsOn,
  ANATOMY_HISTORY_ID,
  anatomyHistoryId,
  findableTerms,
  missedPartName,
  nearestDot,
  pictureQuestionsFor,
  spotOn,
  termsFor,
} from "./anatomy-pictures.ts"
import { clearNailExamBankHistory } from "./nail-exam-practice-history.ts"

function seeded(seed) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
}

const bank = JSON.parse(
  fs.readFileSync(new URL("../question-bank/kelly-pang-portal/questions.json", import.meta.url), "utf8"),
).questions
const ids = new Set(ANATOMY_TERMS.map((term) => term.id))
const inside = ([x, y], [bx, by, w, h]) => x >= bx && x <= bx + w && y >= by && y <= by + h

test("term ids are unique, and every mix-up is a real, different part of the same set", () => {
  assert.equal(ids.size, ANATOMY_TERMS.length)
  for (const term of ANATOMY_TERMS) {
    assert.ok(new Set(term.mixUps).size >= 3, term.id)
    for (const other of term.mixUps) {
      assert.ok(ids.has(other), `${term.id}: ${other}`)
      assert.notEqual(other, term.id)
      assert.equal(ANATOMY_TERMS.find((entry) => entry.id === other).set, term.set, `${term.id}: ${other}`)
    }
  }
})

test("every picture file exists", () => {
  for (const figure of Object.values(ANATOMY_FIGURES)) {
    assert.ok(fs.existsSync(new URL(`../public${figure.src}`, import.meta.url)), figure.src)
  }
})

test("every part has English and Chinese, and muscles have a clue that does not give the name away", () => {
  for (const term of ANATOMY_TERMS) {
    for (const text of [term.name, term.meaning, term.also, term.clue].filter(Boolean)) {
      assert.ok(text.en && /[\u4e00-\u9fff]/.test(text.zh), term.id)
    }
    assert.equal(Boolean(term.clue), term.set === "muscles", term.id)
    if (term.clue) assert.ok(!term.clue.en.toLowerCase().includes(term.name.en.toLowerCase()), term.id)
  }
})

test("every picture question is an approved Kelly Pang question, and its part is on its picture", () => {
  const seen = new Set()
  for (const { questionId, figure, termId } of PICTURE_QUESTIONS) {
    assert.ok(!seen.has(questionId), questionId)
    seen.add(questionId)
    assert.equal(bank.find((question) => question.id === questionId)?.status, "approved", questionId)
    assert.ok(ANATOMY_FIGURES[figure], figure)
    if (termId) assert.ok(spotOn(termId, figure), `${questionId}: ${termId} on ${figure}`)
  }
})

test("every part is there because a Kelly Pang question uses it", () => {
  const asked = new Set(PICTURE_QUESTIONS.map((question) => question.termId))
  // The heel bone is named inside a question about the tarsals (kp-2-126).
  for (const term of ANATOMY_TERMS) if (term.id !== "calcaneus") assert.ok(asked.has(term.id), term.id)
})

test("the radius is on the thumb side (the printed Milady figure has it wrong)", () => {
  // The thumb is on the left of this picture.
  assert.ok(spotOn("radius", "forearm").dot[0] < spotOn("ulna", "forearm").dot[0])
})

test("Find it pictures have at least 3 dots, inside the picture and far enough apart to tap", () => {
  const figures = new Set(findableTerms("all").flatMap((term) => term.spots.filter((s) => s.dot).map((s) => s.figure)))
  for (const id of figures) {
    const { view } = ANATOMY_FIGURES[id]
    const dots = dotsOn(id)
    for (const { termId } of dots) if (termId) assert.ok(dotsOn(id, termId).length >= 3, `${id}: ${termId}`)
    // Pixels per unit on a small phone: 340 wide, 400 tall at most.
    const scale = Math.min(340 / view[2], 400 / view[3])
    dots.forEach((dot, i) => {
      assert.ok(inside(dot.point, view), `${id} dot ${i}`)
      for (const other of dots.slice(i + 1)) {
        const gap = Math.hypot(dot.point[0] - other.point[0], dot.point[1] - other.point[1]) * scale
        assert.ok(gap >= 26, `${id}: ${dot.termId} and ${other.termId} are ${gap.toFixed(0)}px apart`)
      }
    })
  }
})

test("Pick the name shows 4 different choices with the answer once", () => {
  for (let seed = 1; seed < 40; seed++) {
    const round = buildNameRound("all", seeded(seed))
    assert.equal(round.length, termsFor("all").length)
    assert.equal(new Set(round.map((prompt) => prompt.term.id)).size, round.length)
    for (const prompt of round) {
      assert.equal(new Set(prompt.choices.map((choice) => choice.id)).size, 4)
      assert.equal(prompt.choices.filter((choice) => choice.id === prompt.term.id).length, 1)
    }
  }
})

test("rounds stay inside the chosen set", () => {
  for (const { id } of ANATOMY_SETS) {
    assert.ok(buildLearnRound(id, seeded(2)).every((card) => card.term.set === id))
    assert.equal(buildLearnRound(id, seeded(2)).length, termsFor(id).length)
    const find = buildFindRound(id, seeded(3))
    assert.ok(find.every((card) => card.term.set === id && card.spot.dot))
    assert.equal(new Set(find.map((card) => card.term.id)).size, findableTerms(id).length)
    assert.ok(pictureQuestionsFor(id).length > 0)
  }
  const total = ANATOMY_SETS.reduce((sum, { id }) => sum + pictureQuestionsFor(id).length, 0)
  assert.equal(total, PICTURE_QUESTIONS.length)
})

test("a tap picks the closest dot, and a tap far from every dot picks none", () => {
  const dots = [{ point: [0, 0] }, { point: [100, 0] }]
  assert.equal(nearestDot(dots, [60, 0], 80), 1)
  assert.equal(nearestDot(dots, [10, 10], 80), 0)
  assert.equal(nearestDot(dots, [50, 500], 80), null)
})

test("a part is never a wrong answer for something it belongs to, or the other way around", () => {
  const byId = new Map(ANATOMY_TERMS.map((term) => [term.id, term]))
  for (const term of ANATOMY_TERMS) {
    for (const whole of term.within ?? []) {
      assert.ok(byId.has(whole), `${term.id}: ${whole}`)
      assert.ok(!term.mixUps.includes(whole), `${term.id} offers ${whole}`)
      for (const spot of byId.get(whole).spots) {
        assert.ok(!dotsOn(spot.figure, whole).some((dot) => dot.termId === term.id), `${whole}: ${term.id} dot`)
      }
    }
  }
})

test("the picture notes never name the part", () => {
  for (const term of ANATOMY_TERMS) {
    for (const spot of term.spots) {
      for (const note of [spot.note, ANATOMY_FIGURES[spot.figure].note].filter(Boolean)) {
        assert.ok(!note.en.toLowerCase().includes(term.name.en), term.id)
        assert.ok(!note.zh.includes(term.name.zh), term.id)
      }
    }
  }
})

test("the exam question on a part's card names that part", () => {
  for (const term of ANATOMY_TERMS) {
    const shown = PICTURE_QUESTIONS.find((question) => question.termId === term.id)
    if (!shown) continue
    const question = bank.find((entry) => entry.id === shown.questionId)
    const answer = question.choices.find((choice) => choice.id === question.correctChoice)
    const text = `${question.question.en} ${answer.en}`.toLowerCase()
    assert.ok(text.includes(term.name.en.toLowerCase().replace(/s$/, "")), `${term.id}: ${text}`)
  }
})

test("a missed picture question is listed by its body part, short enough to save whole", () => {
  for (const question of PICTURE_QUESTIONS) {
    const name = missedPartName(question)
    assert.ok(name.length > 0 && name.length <= 40, `${question.questionId}: ${name}`)
  }
  assert.equal(missedPartName(PICTURE_QUESTIONS.find((question) => question.questionId === "kp-2-130")), "tibialis anterior")
})

test("each quiz and topic keeps its own score, and all of them clear together", () => {
  const filters = ["all", ...ANATOMY_SETS.map((set) => set.id)]
  const ids = ["name", "find", "kelly"].flatMap((quiz) => filters.map((filter) => anatomyHistoryId(quiz, filter)))
  assert.equal(new Set(ids).size, ids.length)
  const entry = { attempts: 1, perfect: 0, bestScore: 5, lastScore: 5, total: 10 }
  const history = Object.fromEntries([...ids, "official:1-20"].map((id) => [id, entry]))
  const storage = { setItem() {}, removeItem() {} }
  assert.deepEqual(Object.keys(clearNailExamBankHistory(storage, history, ANATOMY_HISTORY_ID)), ["official:1-20"])
})
