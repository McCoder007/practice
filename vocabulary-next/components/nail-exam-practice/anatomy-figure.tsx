"use client"

import { useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react"

import { useExamQuizPreferences } from "@/contexts/ExamQuizPreferencesContext"
import type { AnatomyFigureId, AnatomySpot } from "@/data/nail-anatomy/pictures"
import { anatomyFigure, nearestDot, type FindDot } from "@/lib/anatomy-pictures"

// Set at build time, so the server's HTML and the first client render agree.
const ASSET_PREFIX = process.env.NODE_ENV === "production" ? "/practice" : ""

const DOT_RADIUS_PX = 12
const TAP_RADIUS_PX = 34

type Props = {
  figure: AnatomyFigureId
  /** The part to light up. Everything else on the picture fades. */
  spot?: AnatomySpot
  /** "Find it": dots to tap. */
  dots?: readonly FindDot[]
  onPickDot?: (index: number) => void
  /** Set after an answer: which dot is right, and which one was tapped. */
  result?: { answer: number; picked: number }
  /** A shorter picture, to leave room for long questions and answers. */
  compact?: boolean
}

export function AnatomyFigurePicture({ figure: figureId, spot, dots, onPickDot, result, compact }: Props) {
  const { showChinese } = useExamQuizPreferences()
  const figure = anatomyFigure(figureId)
  const notes = [figure.note, spot?.note].filter((note) => note !== undefined)
  const [x, y, width, height] = figure.view
  const [imageX, imageY, imageWidth, imageHeight] = figure.image
  const maskId = `anatomy-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const svgRef = useRef<SVGSVGElement>(null)
  // Screen pixels per picture unit, so dots and outlines stay the same size on every picture.
  const [scale, setScale] = useState(() => Math.min(340 / width, 340 / height))

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const measure = () => {
      const box = svg.getBoundingClientRect()
      if (box.width && box.height) setScale(Math.min(box.width / width, box.height / height))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(svg)
    return () => observer.disconnect()
  }, [width, height])

  const outline = 2.5 / scale
  const canPick = Boolean(dots && onPickDot && !result)

  const pickNearest = (event: MouseEvent<SVGSVGElement>) => {
    if (!canPick) return
    const matrix = svgRef.current?.getScreenCTM()
    if (!matrix) return
    const tap = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const index = nearestDot(dots!, [tap.x, tap.y], TAP_RADIUS_PX / scale)
    if (index !== null) onPickDot!(index)
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700">
      <svg
        ref={svgRef}
        viewBox={`${x} ${y} ${width} ${height}`}
        role={dots ? "group" : "img"}
        aria-label={figure.alt}
        onClick={pickNearest}
        style={{ aspectRatio: `${width} / ${height}` }}
        className={
          dots
            ? "block max-h-[max(20rem,min(52svh,520px))] w-full touch-manipulation"
            : compact
              ? "block max-h-[max(11rem,min(27svh,340px))] w-full"
              : "block max-h-[max(13rem,min(36svh,400px))] w-full"
        }
      >
        {/* Nothing outside the view may show beside a narrow picture. */}
        <clipPath id={`${maskId}-view`}>
          <rect x={x} y={y} width={width} height={height} />
        </clipPath>
        <image
          clipPath={`url(#${maskId}-view)`}
          href={`${ASSET_PREFIX}${figure.src}`}
          x={imageX}
          y={imageY}
          width={imageWidth}
          height={imageHeight}
          preserveAspectRatio="none"
        />

        {spot?.d && (
          <>
            <mask id={maskId} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
              <rect x={x} y={y} width={width} height={height} fill="#fff" />
              {spot.width ? (
                <path d={spot.d} fill="none" stroke="#000" strokeWidth={spot.width} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d={spot.d} fill="#000" />
              )}
            </mask>
            <g mask={`url(#${maskId})`}>
              <rect x={x} y={y} width={width} height={height} fill="#fff" fillOpacity={0.55} />
              <path
                d={spot.d}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth={(spot.width ?? 0) + outline * 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </>
        )}

        {dots?.map((dot, index) => {
          const isAnswer = result?.answer === index
          const isWrongPick = result?.picked === index && !isAnswer
          const color = isAnswer ? "#059669" : isWrongPick ? "#e11d48" : "#1d4ed8"
          const [dotX, dotY] = dot.point
          const mark = DOT_RADIUS_PX * 0.42 / scale
          return (
            <g
              key={index}
              role={canPick ? "button" : undefined}
              tabIndex={canPick ? 0 : undefined}
              aria-label={isAnswer ? "Correct spot" : isWrongPick ? "Your spot" : `Spot ${index + 1}`}
              opacity={result && !isAnswer && !isWrongPick ? 0.35 : 1}
              className={canPick ? "cursor-pointer outline-none [&:focus-visible>circle]:stroke-amber-400" : undefined}
              onKeyDown={(event) => {
                if (!canPick || (event.key !== "Enter" && event.key !== " ")) return
                event.preventDefault()
                onPickDot!(index)
              }}
            >
              <circle cx={dotX} cy={dotY} r={DOT_RADIUS_PX / scale} fill={color} stroke="#fff" strokeWidth={3 / scale} />
              {/* A check or a cross, so the result does not depend on color. */}
              {isAnswer && (
                <path
                  d={`M${dotX - mark} ${dotY} l${mark * 0.75} ${mark * 0.8} l${mark * 1.25} ${-mark * 1.6}`}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2.5 / scale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {isWrongPick && (
                <path
                  d={`M${dotX - mark} ${dotY - mark} l${mark * 2} ${mark * 2} M${dotX + mark} ${dotY - mark} l${-mark * 2} ${mark * 2}`}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2.5 / scale}
                  strokeLinecap="round"
                />
              )}
            </g>
          )
        })}
      </svg>
      {notes.length > 0 && (
        <p className="px-1 pt-1.5 text-center text-sm leading-snug text-slate-600">
          {notes.map((note) => note.en).join(" ")}
          {showChinese && (
            <span className="block" lang="zh-Hans">
              {notes.map((note) => note.zh).join("")}
            </span>
          )}
        </p>
      )}
    </div>
  )
}
