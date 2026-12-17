import { notFound } from "next/navigation"

import { KellyPangBank } from "@/components/nail-exam-practice/kelly-pang-bank"
import { KELLY_PANG_TOPICS } from "@/data/nail-exam-practice/catalog"

export function generateStaticParams() {
  return KELLY_PANG_TOPICS.map((topic) => ({ topic: topic.id }))
}

export default async function KellyPangTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params
  const match = KELLY_PANG_TOPICS.find((entry) => entry.id === topic)
  if (!match) notFound()
  return <KellyPangBank bankId={match.bankId} />
}
