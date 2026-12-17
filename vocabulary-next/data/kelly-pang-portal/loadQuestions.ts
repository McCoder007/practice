import type { ExamQuestion, LocalizedText } from "@/data/exam-quiz/types"

type RawChoice = { id: string; en: string; zh: string }

type RawQuestion = {
  id: string
  topicId: string
  question: LocalizedText
  choices: RawChoice[]
  correctChoice: string
  explanation: LocalizedText
  lockPoint: LocalizedText
  status: string
}

type RawBankFile = { questions: RawQuestion[] }

function toExamQuestion(raw: RawQuestion): ExamQuestion {
  return {
    id: raw.id,
    question: raw.question,
    choices: raw.choices,
    correctChoiceId: raw.correctChoice,
    explanation: raw.explanation,
    lockPoint: raw.lockPoint,
  }
}

/** Kelly Pang Exam questions, in topic → question order (ids kp-<topic>-NNN). */
export async function loadKellyPangQuestions(): Promise<ExamQuestion[]> {
  const data = (await import("@/question-bank/kelly-pang-portal/questions.json")) as unknown as RawBankFile
  return data.questions.filter((question) => question.status === "approved").map(toExamQuestion)
}
