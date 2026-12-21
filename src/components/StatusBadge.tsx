import { STATUS_LABELS, type StudentStatus } from '../types/anamnesis'

const STATUS_DOT_STYLES: Record<StudentStatus, string> = {
  NEW: 'bg-mk-gold',
  ACTIVE: 'bg-mk-emerald',
  INACTIVE: 'bg-mk-muted/60 dark:bg-mk-dark-muted/60',
}

interface StatusBadgeProps {
  status: StudentStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-mk-rule bg-white px-2.5 py-0.5 text-xs font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_STYLES[status]}`}
        aria-hidden="true"
      />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  )
}
