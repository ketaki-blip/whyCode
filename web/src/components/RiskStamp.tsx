import { motion } from 'motion/react'
import type { RiskLevel } from '../types'

interface RiskStampProps {
  level: RiskLevel
  score: number
  delay?: number
}

const STAMP_STYLE: Record<RiskLevel, { label: string; classes: string; dot: string }> = {
  high: {
    label: 'High delete risk',
    classes: 'border-[#E5484D]/50 text-[#B82D33] bg-[#E5484D]/10',
    dot: 'bg-[#E5484D]',
  },
  medium: {
    label: 'Medium delete risk',
    classes: 'border-[#C97A00]/45 text-[#8A5400] bg-[#FFB000]/15',
    dot: 'bg-[#C97A00]',
  },
  low: {
    label: 'Low delete risk',
    classes: 'border-[#2B9A5F]/45 text-[#1D7445] bg-[#3DBE7A]/12',
    dot: 'bg-[#3DBE7A]',
  },
}

export function RiskStamp({ level, score, delay = 0.25 }: RiskStampProps) {
  const style = STAMP_STYLE[level]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, delay }}
      className="inline-block"
    >
      <div
        role="status"
        aria-label={`${style.label}, score ${score} out of 100`}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-semibold ${style.classes}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
        <span>{style.label}</span>
        <span className="font-mono text-[11px] font-normal opacity-75">{score}/100</span>
      </div>
    </motion.div>
  )
}
