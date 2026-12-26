import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import type { EvidenceItem } from '../types'

interface ThreadSegment {
  id: string
  d: string
  dashed?: boolean
  highlighted?: boolean
  dimmed?: boolean
  startDot?: { x: number; y: number }
  endDot?: { x: number; y: number }
}

interface ThreadProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  codeViewportRef: React.RefObject<HTMLDivElement | null>
  lineElsRef: React.RefObject<Record<number, HTMLButtonElement | null>>
  selectedLine: number | null
  evidenceItems: EvidenceItem[]
  evidenceEls: React.RefObject<Record<string, HTMLElement | null>>
  verdictElRef: React.RefObject<HTMLElement | null>
  activeEvidenceId: string | null
  redrawToken: string
  layoutVersion: number
}

function buildOrthogonalPath(x1: number, y1: number, x2: number, y2: number): string {
  const dy = y2 - y1
  if (Math.abs(dy) < 4) {
    return `M ${x1} ${y1} L ${x2} ${y2}`
  }
  const midX = x1 + (x2 - x1) * 0.5
  const r = Math.min(8, Math.abs(dy) / 2, Math.abs(x2 - x1) / 4)
  const sign = dy > 0 ? 1 : -1

  return [
    `M ${x1} ${y1}`,
    `L ${midX - r} ${y1}`,
    `Q ${midX} ${y1} ${midX} ${y1 + sign * r}`,
    `L ${midX} ${y2 - sign * r}`,
    `Q ${midX} ${y2} ${midX + r} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(' ')
}

export function Thread({
  containerRef,
  codeViewportRef,
  lineElsRef,
  selectedLine,
  evidenceItems,
  evidenceEls,
  verdictElRef,
  activeEvidenceId,
  redrawToken,
  layoutVersion,
}: ThreadProps) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [segments, setSegments] = useState<ThreadSegment[]>([])

  useEffect(() => {
    const compute = () => {
      const container = containerRef.current
      if (!container) return
      const cRect = container.getBoundingClientRect()
      if (cRect.width === 0 || cRect.height === 0) return

      setSize({ width: cRect.width, height: cRect.height })

      const selectedLineEl = selectedLine != null ? lineElsRef.current[selectedLine] ?? null : null
      if (!selectedLineEl || evidenceItems.length === 0) {
        setSegments([])
        return
      }

      const lineRect = selectedLineEl.getBoundingClientRect()
      const vpRect = codeViewportRef.current?.getBoundingClientRect()

      // Keep the anchor pinned to the code viewport edges if the user scrolls past the line.
      const rawLineY = lineRect.top + lineRect.height / 2
      const clampedLineY = vpRect
        ? Math.max(vpRect.top + 10, Math.min(vpRect.bottom - 10, rawLineY))
        : rawLineY

      const startX = vpRect
        ? Math.min(lineRect.right, vpRect.right) - cRect.left
        : lineRect.right - cRect.left
      const startY = clampedLineY - cRect.top

      const nextSegments: ThreadSegment[] = []
      const firstItem = evidenceItems[0]
      const firstEl = evidenceEls.current[firstItem.id]

      if (firstEl) {
        const fRect = firstEl.getBoundingClientRect()
        const firstLeftX = fRect.left - cRect.left
        const firstMidY = fRect.top + Math.min(48, fRect.height * 0.45) - cRect.top

        nextSegments.push({
          id: `code-to-${firstItem.id}`,
          d: buildOrthogonalPath(startX, startY, firstLeftX, firstMidY),
          highlighted: activeEvidenceId === firstItem.id,
          dimmed: Boolean(activeEvidenceId && activeEvidenceId !== firstItem.id),
          startDot: { x: startX, y: startY },
          endDot: { x: firstLeftX, y: firstMidY },
        })

        // Connect verdict card horizontally from the first evidence card (matches wireframe).
        const verdictEl = verdictElRef.current
        if (verdictEl) {
          const vRect = verdictEl.getBoundingClientRect()
          const rightX = fRect.right - cRect.left
          const verdictLeftX = vRect.left - cRect.left
          const verdictY = vRect.top + 57 - cRect.top

          nextSegments.push({
            id: `${firstItem.id}-to-verdict`,
            d: buildOrthogonalPath(rightX, firstMidY, verdictLeftX, verdictY),
            highlighted: activeEvidenceId === firstItem.id,
            dimmed: Boolean(activeEvidenceId && activeEvidenceId !== firstItem.id),
            startDot: { x: rightX, y: firstMidY },
            endDot: { x: verdictLeftX, y: verdictY },
          })
        }
      }

      // Vertical connectors chaining evidence cards together.
      for (let i = 0; i < evidenceItems.length - 1; i++) {
        const curr = evidenceItems[i]
        const next = evidenceItems[i + 1]
        const currEl = evidenceEls.current[curr.id]
        const nextEl = evidenceEls.current[next.id]
        if (!currEl || !nextEl) continue

        const aRect = currEl.getBoundingClientRect()
        const bRect = nextEl.getBoundingClientRect()
        const x1 = aRect.left + aRect.width / 2 - cRect.left
        const y1 = aRect.bottom - cRect.top
        const x2 = bRect.left + bRect.width / 2 - cRect.left
        const y2 = bRect.top - cRect.top

        if (y2 <= y1) continue

        const isRelated = next.kind === 'related'
        nextSegments.push({
          id: `${curr.id}-to-${next.id}`,
          d: `M ${x1} ${y1} L ${x2} ${y2}`,
          dashed: isRelated,
          highlighted: activeEvidenceId === curr.id || activeEvidenceId === next.id,
          dimmed: Boolean(
            activeEvidenceId && activeEvidenceId !== curr.id && activeEvidenceId !== next.id,
          ),
        })
      }

      setSegments(nextSegments)
    }

    let rafId = requestAnimationFrame(compute)
    const schedule = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(compute)
    }

    // Re-measure right after card drop-in transitions settle as well.
    const t1 = window.setTimeout(schedule, 120)
    const t2 = window.setTimeout(schedule, 420)
    const t3 = window.setTimeout(schedule, 620)

    const ro = new ResizeObserver(schedule)
    if (containerRef.current) ro.observe(containerRef.current)
    window.addEventListener('resize', schedule)

    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      ro.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [
    containerRef,
    codeViewportRef,
    lineElsRef,
    selectedLine,
    evidenceItems,
    evidenceEls,
    verdictElRef,
    activeEvidenceId,
    redrawToken,
    layoutVersion,
  ])

  if (segments.length === 0 || size.width === 0) return null

  return (
    <svg
      aria-hidden="true"
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="pointer-events-none absolute inset-0 z-20 hidden overflow-visible lg:block"
    >
      {segments.map((seg, idx) => (
        <g key={`${redrawToken}-${seg.id}`}>
          {/* Soft dark halo underneath so the amber line reads cleanly over gridlines */}
          <path
            d={seg.d}
            fill="none"
            stroke="#0E1116"
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={seg.dimmed ? 0.25 : 0.65}
          />
          <motion.path
            d={seg.d}
            fill="none"
            stroke={seg.dashed ? '#9CA4B2' : '#FFB000'}
            strokeWidth={seg.highlighted ? 2.5 : 2}
            strokeDasharray={seg.dashed ? '4 4' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{
              pathLength: 1,
              opacity: seg.dimmed ? 0.35 : seg.highlighted ? 1 : 0.92,
            }}
            transition={{
              pathLength: { duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.18 },
            }}
          />
          {seg.startDot && (
            <circle
              cx={seg.startDot.x}
              cy={seg.startDot.y}
              r={3.5}
              fill="#FFB000"
              stroke="#0E1116"
              strokeWidth={1.5}
            />
          )}
          {seg.endDot && (
            <circle
              cx={seg.endDot.x}
              cy={seg.endDot.y}
              r={3}
              fill="#FFB000"
              stroke="#0E1116"
              strokeWidth={1.5}
            />
          )}
        </g>
      ))}
    </svg>
  )
}
