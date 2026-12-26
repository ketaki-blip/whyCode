import { motion } from 'motion/react'
import { ExternalLink, GitCommitHorizontal, GitPullRequest, CircleDot, FileSearch, SearchX } from 'lucide-react'
import type { EvidenceItem, EvidenceKind, SearchedScope } from '../types'

interface EvidenceCardProps {
  item: EvidenceItem
  index: number
  isActive: boolean
  isDimmed: boolean
  tiltEnabled?: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
  registerRef: (id: string, el: HTMLElement | null) => void
}

const KIND_META: Record<
  EvidenceKind,
  { label: string; Icon: typeof GitCommitHorizontal; badgeClass: string }
> = {
  commit: {
    label: 'Change',
    Icon: GitCommitHorizontal,
    badgeClass: 'text-[#3D3930] bg-[#E8E0CF]',
  },
  pr: {
    label: 'Review',
    Icon: GitPullRequest,
    badgeClass: 'text-[#3D3930] bg-[#E8E0CF]',
  },
  issue: {
    label: 'Issue',
    Icon: CircleDot,
    badgeClass: 'text-[#3D3930] bg-[#E8E0CF]',
  },
  related: {
    label: 'Related · not proof',
    Icon: FileSearch,
    badgeClass: 'text-[#5A5F69] bg-[#E7E5DF]',
  },
}

export function EvidenceCard({
  item,
  index,
  isActive,
  isDimmed,
  onHover,
  onSelect,
  registerRef,
}: EvidenceCardProps) {
  const meta = KIND_META[item.kind]
  const Icon = meta.Icon
  const isRelated = item.kind === 'related'

  return (
    <motion.article
      ref={(el) => registerRef(item.id, el)}
      tabIndex={0}
      role="button"
      aria-pressed={isActive}
      aria-label={`${meta.label} ${item.ref}: ${item.title}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: isDimmed ? 0.52 : 1, y: 0 }}
      transition={{
        opacity: { duration: 0.24, delay: index * 0.08 },
        y: { duration: 0.28, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] },
      }}
      onMouseEnter={() => onHover(item.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(item.id)}
      onBlur={() => onHover(null)}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(item.id)
        }
      }}
      className={`paper-card cursor-pointer border p-4 text-left transition-colors ${
        isActive
          ? 'border-[#FFB000] ring-2 ring-[#FFB000]/35'
          : isRelated
            ? 'border-dashed border-[#BFB6A2] bg-[#ECE6DA]'
            : 'border-[#DDD3BE] hover:border-[#B8AE98]'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
        >
          <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
          {meta.label}
        </span>

        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Open ${item.ref} on GitHub`}
          className="inline-flex items-center gap-1 text-[12px] text-[#666156] transition-colors hover:text-[#16181D]"
        >
          <span>GitHub</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      <p className="text-[14px] font-semibold text-[#16181D]">
        {item.ref} · {item.title}
      </p>

      <p className="mt-1 text-[13px] leading-[1.48] text-[#4B473F]">{item.summary}</p>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#6E685D]">
        <span>{item.author}</span>
        <span>{item.date}</span>
      </div>
    </motion.article>
  )
}

interface UnsolvedCardProps {
  searched: SearchedScope
  file: string
  line: number
}

export function UnsolvedCard({ searched, file, line }: UnsolvedCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-[6px] border border-[#343D4D] bg-[#202631] p-5 text-[#E3E7EE]"
    >
      <div className="mb-3 flex items-center gap-2.5">
        <SearchX className="h-5 w-5 text-[#9AA4B5]" aria-hidden="true" />
        <div>
          <h3 className="font-display text-[19px] font-medium text-[#ECEFF4]">
            No clear answer found
          </h3>
          <p className="font-mono text-[11px] text-[#8B94A3]">
            {file}:{line}
          </p>
        </div>
      </div>

      <p className="mb-4 text-[13px] leading-[1.5] text-[#B8C0CE]">
        Nothing in the past changes, reviews, or issues clearly explains this line.
      </p>

      <dl className="grid grid-cols-2 gap-2 text-[12px]">
        <div className="rounded-[4px] bg-[#171C24] px-3 py-2">
          <dt className="text-[#8B94A3]">Changes</dt>
          <dd className="font-medium text-[#ECEFF4]">{searched.commits}</dd>
        </div>
        <div className="rounded-[4px] bg-[#171C24] px-3 py-2">
          <dt className="text-[#8B94A3]">Reviews</dt>
          <dd className="font-medium text-[#ECEFF4]">{searched.prs}</dd>
        </div>
        <div className="rounded-[4px] bg-[#171C24] px-3 py-2">
          <dt className="text-[#8B94A3]">Issues</dt>
          <dd className="font-medium text-[#ECEFF4]">{searched.issues}</dd>
        </div>
        <div className="rounded-[4px] bg-[#171C24] px-3 py-2">
          <dt className="text-[#8B94A3]">Related notes</dt>
          <dd className="font-medium text-[#ECEFF4]">{searched.vectorDocs}</dd>
        </div>
      </dl>
    </motion.article>
  )
}
