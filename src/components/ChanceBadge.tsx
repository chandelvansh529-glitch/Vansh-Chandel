import type { ChanceStatus } from '../types/exam';

interface ChanceBadgeProps {
  status: ChanceStatus;
  compact?: boolean;
}

const STATUS_STYLES: Record<ChanceStatus, string> = {
  Safe: 'bg-status-safe-bg text-status-safe-ink',
  Target: 'bg-status-target-bg text-status-target-ink',
  Reach: 'bg-status-reach-bg text-status-reach-ink',
  Check: 'bg-ledger-surface-low text-ledger-ink-muted',
};

export function ChanceBadge({ status, compact = false }: ChanceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[2px] font-label text-[11px] leading-[14px] tracking-[0.2px] font-semibold whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5' : 'px-2 py-0.5'
      } ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
