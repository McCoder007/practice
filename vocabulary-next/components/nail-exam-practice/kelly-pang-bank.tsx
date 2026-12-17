"use client"

import { NailExamBankExperience } from "@/components/nail-exam-practice/bank-experience"
import type { BankListHeader } from "@/components/nail-exam-practice/bank-list-menu"
import { topicBadgeColor } from "@/components/nail-exam-practice/clean-list"
import { ExamQuizChineseToggle } from "@/components/ExamQuizChineseToggle"
import { useExamQuizPreferences } from "@/contexts/ExamQuizPreferencesContext"
import { KELLY_PANG_TOPICS, type NailExamBankId } from "@/data/nail-exam-practice/catalog"

/** One Kelly Pang Exam topic: its groups of 20, in the clean-list layout. */
export function KellyPangBank({ bankId }: { bankId: NailExamBankId }) {
  const { showChinese } = useExamQuizPreferences()
  const topic = KELLY_PANG_TOPICS.find((entry) => entry.bankId === bankId)
  if (!topic) throw new Error(`unknown Kelly Pang topic bank: ${bankId}`)

  const header: BankListHeader = {
    // Short English name; the full Chinese name gives Chinese readers the detail.
    title: { en: topic.shortTitle.en, zh: topic.title.zh },
    subtitle: `${topic.examWeightPercent}% of exam`,
    badge: (
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-[22px] font-bold ${topicBadgeColor(topic.order)}`}
        aria-hidden
      >
        {topic.order}
      </span>
    ),
    groupBadgeColor: topicBadgeColor(topic.order),
  }

  return (
    <NailExamBankExperience
      bankId={bankId}
      showChinese={showChinese}
      chineseToggleInline={<ExamQuizChineseToggle placement="inline" />}
      chineseToggleFixed={<ExamQuizChineseToggle />}
      shuffleQuestionOrder
      listHeader={header}
    />
  )
}
