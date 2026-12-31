import {
  ANATOMY_FIGURES,
  ANATOMY_TERMS,
  PICTURE_QUESTIONS,
  type AnatomyFigure,
  type AnatomyFigureId,
  type AnatomySetId,
  type AnatomySpot,
  type AnatomyTerm,
  type PictureQuestion,
  type Point,
} from "../data/nail-anatomy/pictures.ts"
import { fisherYatesShuffle } from "./nail-technician-qa-reel.ts"

type Random = () => number
export type AnatomyFilter = AnatomySetId | "all"

const TERM_BY_ID = new Map(ANATOMY_TERMS.map((term) => [term.id, term]))

export function anatomyTerm(id: string): AnatomyTerm {
  const term = TERM_BY_ID.get(id)
  if (!term) throw new Error(`Unknown anatomy term: ${id}`)
  return term
}

export function anatomyFigure(id: AnatomyFigureId): AnatomyFigure {
  return ANATOMY_FIGURES[id]
}

export function termsFor(filter: AnatomyFilter): readonly AnatomyTerm[] {
  return filter === "all" ? ANATOMY_TERMS : ANATOMY_TERMS.filter((term) => term.set === filter)
}

/** A question about a whole picture belongs to the set its picture shows. */
function questionSet(question: PictureQuestion): AnatomySetId {
  return question.termId ? anatomyTerm(question.termId).set : "bones"
}

export function pictureQuestionsFor(filter: AnatomyFilter): readonly PictureQuestion[] {
  return filter === "all" ? PICTURE_QUESTIONS : PICTURE_QUESTIONS.filter((question) => questionSet(question) === filter)
}

/** Anatomy Pictures scores are saved beside the other quizzes' scores, under this name. */
export const ANATOMY_HISTORY_ID = "anatomy-pictures"

/** Each quiz keeps a separate score for each topic, since the number of questions differs. */
export function anatomyHistoryId(quiz: "name" | "find" | "kelly", filter: AnatomyFilter): string {
  return `${ANATOMY_HISTORY_ID}:${quiz}-${filter}`
}

/** What the insights page lists when a picture question is missed: the part it is about. */
export function missedPartName(question: PictureQuestion): string {
  // The one question about a whole picture asks about all the bones of the hand.
  return question.termId ? anatomyTerm(question.termId).name.en : "hand bones"
}

/** The spot to mark for a part on one picture. */
export function spotOn(termId: string, figure: AnatomyFigureId): AnatomySpot | undefined {
  return anatomyTerm(termId).spots.find((spot) => spot.figure === figure)
}

export type TermCard = { term: AnatomyTerm; spot: AnatomySpot }

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]
}

/** Flip cards: every part once, in random order. */
export function buildLearnRound(filter: AnatomyFilter, random: Random): TermCard[] {
  return fisherYatesShuffle([...termsFor(filter)], random).map((term) => ({ term, spot: pick(term.spots, random) }))
}

export type NamePrompt = TermCard & { choices: AnatomyTerm[] }

/** The answer and three names learners confuse with it, in random order. */
export function buildNamePrompt(card: TermCard, random: Random): NamePrompt {
  const wrong = fisherYatesShuffle([...card.term.mixUps], random).slice(0, 3).map(anatomyTerm)
  return { ...card, choices: fisherYatesShuffle([card.term, ...wrong], random) }
}

/** "Pick the name": every part once, in random order. */
export function buildNameRound(filter: AnatomyFilter, random: Random): NamePrompt[] {
  return buildLearnRound(filter, random).map((card) => buildNamePrompt(card, random))
}

export type FindDot = { point: Point; termId?: string }

/**
 * The dots on a picture in "Find it": the named parts and the extra ones.
 * Leaves out parts that lie on the one asked for, because tapping them would also be right.
 */
export function dotsOn(figure: AnatomyFigureId, askedId?: string): FindDot[] {
  const shown = ANATOMY_TERMS.filter((term) => !askedId || !term.within?.includes(askedId))
  const named = shown.flatMap((term) =>
    term.spots.filter((spot) => spot.figure === figure && spot.dot).map((spot) => ({ point: spot.dot!, termId: term.id })),
  )
  return [...named, ...(anatomyFigure(figure).decoys ?? []).map((point) => ({ point }))]
}

export function findableTerms(filter: AnatomyFilter): readonly AnatomyTerm[] {
  return termsFor(filter).filter((term) => term.spots.some((spot) => spot.dot))
}

/** "Find it": every part that has a dot once, in random order. */
export function buildFindRound(filter: AnatomyFilter, random: Random): TermCard[] {
  return fisherYatesShuffle([...findableTerms(filter)], random).map((term) => ({
    term,
    spot: pick(term.spots.filter((spot) => spot.dot), random),
  }))
}

/** The dot closest to a tap, or null when the tap is too far from all of them. */
export function nearestDot(dots: readonly FindDot[], tap: Point, maxDistance: number): number | null {
  let best: number | null = null
  let bestDistance = maxDistance
  dots.forEach((dot, index) => {
    const distance = Math.hypot(dot.point[0] - tap[0], dot.point[1] - tap[1])
    if (distance <= bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}
