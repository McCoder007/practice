"use client"

import { ExamQuizChineseToggle } from "@/components/ExamQuizChineseToggle"
import { NavigationMenu } from "@/components/NavigationMenu"
import {
  CleanListBackLink,
  CleanListBadge,
  CleanListGroup,
  CleanListLinkRow,
  CleanListPage,
  CleanListSection,
  CleanListTitle,
  topicBadgeColor,
} from "@/components/nail-exam-practice/clean-list"
import { useExamQuizPreferences } from "@/contexts/ExamQuizPreferencesContext"
import {
  KELLY_PANG_QUESTION_COUNT,
  KELLY_PANG_TITLE,
  KELLY_PANG_TOPICS,
  NAIL_EXAM_PRACTICE_HREF,
  NAIL_EXAM_PRACTICE_TITLE,
} from "@/data/nail-exam-practice/catalog"

const TOPICS_LABEL = { en: "Topics", zh: "主题" } as const

/** Kelly Pang Exam: the 8 exam topics, each opening its groups of 20. */
export function KellyPangList() {
  const { showChinese } = useExamQuizPreferences()

  return (
    <>
      <NavigationMenu />
      <ExamQuizChineseToggle />
      <CleanListPage>
        <CleanListBackLink href={NAIL_EXAM_PRACTICE_HREF} title={NAIL_EXAM_PRACTICE_TITLE} showChinese={showChinese} />
        <CleanListTitle
          title={KELLY_PANG_TITLE}
          subtitle={showChinese ? `${KELLY_PANG_QUESTION_COUNT} 道题` : `${KELLY_PANG_QUESTION_COUNT} questions`}
          showChinese={showChinese}
        />

        <CleanListSection
          label={TOPICS_LABEL}
          showChinese={showChinese}
          aside={<span className="text-xs font-semibold text-slate-600 dark:text-slate-300">% of exam</span>}
        >
          <CleanListGroup>
            {KELLY_PANG_TOPICS.map((topic) => (
              <CleanListLinkRow
                key={topic.id}
                href={topic.href}
                badge={<CleanListBadge className={topicBadgeColor(topic.order)}>{topic.order}</CleanListBadge>}
                title={topic.shortTitle}
                showChinese={showChinese}
                trailing={`${topic.examWeightPercent}%`}
              />
            ))}
          </CleanListGroup>
        </CleanListSection>
      </CleanListPage>
    </>
  )
}
