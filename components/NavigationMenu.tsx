"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Home, Film, Book, ListTodo, ListChecks, Scale, ArrowRightLeft, Clock, PenLine, GraduationCap, Image, Check, WifiOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useLanguage } from "@/contexts/LanguageContext"
import { cn } from "@/lib/utils"
import { OFFLINE_STUDY_ENABLED, getOfflineStatus, offlineState, savingPercent, type OfflineStatus } from "@/lib/offline-study"

interface MenuItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  hidden?: boolean
}

const getMenuItems = (language: "chinese" | "japanese"): MenuItem[] => [
  {
    title: "Main | 主页",
    href: "/",
    icon: Home,
  },
  {
    title: language === "japanese" ? "Word Reel | 単語リール" : "Word Reel | 单词卷轴",
    href: "/word-reel",
    icon: Film,
  },
  {
    title: "Nail Exam Practice | 美甲考试练习",
    href: "/nail-exam-practice",
    icon: GraduationCap,
  },
  {
    title: "Picture Vocabulary | 图片词汇",
    href: "/picture-vocabulary",
    icon: Image,
  },
  {
    title: language === "japanese" ? "Nail Technician | ネイルテクニシャン" : "Nail Technician | 美甲师",
    href: "/nail-technician-reel",
    icon: Film,
    hidden: true,
  },
  {
    title: "Verb Reel | 动词卷轴",
    href: "/irregular-verb-reel",
    icon: Film,
  },
  {
    title: language === "japanese" ? "New Words | 新単語" : "New Words | 生词",
    href: "/vocabulary",
    icon: Book,
  },
  {
    title: "-ing Spelling Quiz | -ing拼写测验",
    href: "/ing-spelling-quiz",
    icon: PenLine,
  },
  {
    title: "Capitals Quiz | 大写练习",
    href: "/capitals-quiz",
    icon: PenLine,
  },
  {
    title: "Irregular Verb Lists | 不规则动词列表",
    href: "/irregular-verb-lists",
    icon: ListTodo,
  },
  {
    title: "Irregular Verb Quiz | 不规则动词测验",
    href: "/irregular-verbs",
    icon: ListChecks,
  },
  {
    title: "Too & Enough Quiz | 太/足够 测验",
    href: "/too-enough-quiz",
    icon: Scale,
  },
  {
    title: "Preposition Quiz | 介词测验",
    href: "/prepositions",
    icon: ArrowRightLeft,
  },
  {
    title: "Verb Tense Quiz | 动词时态测验",
    href: "/verb-tenses",
    icon: Clock,
  },
]

export function NavigationMenu() {
  const pathname = usePathname()
  const { language, setLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const menuItems = getMenuItems(language).filter((item) => !item.hidden)
  const [offlineStatus, setOfflineStatus] = useState<OfflineStatus | null | undefined>(undefined)

  // Read the saved copy's status from the caches each time the menu opens.
  useEffect(() => {
    if (!open || !OFFLINE_STUDY_ENABLED) return
    let cancelled = false
    void getOfflineStatus().then((status) => {
      if (!cancelled) setOfflineStatus(status)
    })
    return () => {
      cancelled = true
    }
  }, [open])

  const offlineLabel = (() => {
    if (offlineStatus === undefined) return ""
    const state = offlineState(offlineStatus)
    if (state === "ready") return "Ready ✓"
    if (state === "saving") return `Saving ${savingPercent(offlineStatus?.saving)}%`
    if (state === "partial") return "Not finished"
    return "Not saved"
  })()
  const offlineActive = pathname === "/offline"

  const handleLinkClick = () => {
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="fixed top-4 left-4 z-50 h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm border shadow-lg hover:bg-accent"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] overflow-y-auto sm:w-[350px]">
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
        </SheetHeader>
        <div className="mt-6 flex flex-col gap-2">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.title}</span>
              </Link>
            )
          })}
        </div>

        <div className="mt-8 pt-6 border-t">
          <div className="px-4 mb-3">
            <h3 className="text-sm font-semibold mb-3">Language | 语言</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setLanguage("chinese")
                  setOpen(false)
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg px-4 py-2 text-sm font-medium transition-colors text-left",
                  language === "chinese"
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <span>Chinese | 中文</span>
                {language === "chinese" && (
                  <Check className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={() => {
                  setLanguage("japanese")
                  setOpen(false)
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg px-4 py-2 text-sm font-medium transition-colors text-left",
                  language === "japanese"
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <span>Japanese | 日本語</span>
                {language === "japanese" && (
                  <Check className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {OFFLINE_STUDY_ENABLED && (
          <div className="mt-6 pt-6 border-t">
            <div className="px-4 mb-3">
              <h3 className="text-sm font-semibold mb-3">Offline | 离线</h3>
              <Link
                href="/offline"
                onClick={handleLinkClick}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                  offlineActive
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <WifiOff className="h-5 w-5" />
                <span className="flex-1">Offline study | 离线学习</span>
                {offlineLabel && (
                  <span
                    className={cn(
                      "text-xs whitespace-nowrap",
                      offlineLabel === "Ready ✓" ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                    )}
                  >
                    {offlineLabel}
                  </span>
                )}
              </Link>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
