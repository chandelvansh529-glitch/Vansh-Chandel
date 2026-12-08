import { useEffect } from 'react';
import { ArrowDown, ArrowUp, Bookmark, Download, Trash2, X } from 'lucide-react';
import type { ShortlistItem } from '../types/exam';
import { downloadCsv, quotaLabel } from '../utils/prediction';
import { ChanceBadge } from './ChanceBadge';

interface ShortlistDrawerProps {
  isOpen: boolean;
  items: ShortlistItem[];
  onClose: () => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onInspectExam: (examName: string, instName: string) => void;
}

export function ShortlistDrawer({
  isOpen,
  items,
  onClose,
  onMove,
  onRemove,
  onClearAll,
  onInspectExam,
}: ShortlistDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleExport() {
    const headers = [
      'Preference',
      'Exam',
      'Institute & Program',
      'Category',
      'Quota',
      'Closing Cutoff',
      'Marks / %ile',
      'Chance',
    ];
    const rows = items.map((item, idx) => [
      idx + 1,
      item.exam,
      item.inst,
      item.category,
      quotaLabel(item.quota),
      item.refCutoffDisplay,
      item.reqScore,
      item.status,
    ]);
    downloadCsv('ranksetu-counselling-shortlist.csv', headers, rows);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Counselling choice shortlist"
    >
      <div
        className="fixed inset-0 bg-ledger-ink/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-ledger-surface border-l border-ledger-border h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-ledger-border bg-ledger-surface-lowest flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="w-4 h-4 text-ledger-primary fill-ledger-primary shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-title text-[16px] font-semibold text-ledger-ink leading-tight">
                Counselling Shortlist ({items.length})
              </h2>
              <p className="font-body text-[12px] text-ledger-ink-muted truncate">
                Order preferences for mock choice filling · Saved locally
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortlist"
            className="p-1.5 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-ledger-ink-muted hover:text-ledger-ink hover:bg-ledger-surface-low cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
          {items.length === 0 ? (
            <div className="my-auto p-6 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-center">
              <Bookmark className="w-6 h-6 text-ledger-ink-muted/60 mx-auto mb-2" aria-hidden="true" />
              <p className="font-title text-[14px] font-semibold text-ledger-ink mb-1">
                No colleges bookmarked yet
              </p>
              <p className="font-body text-[12.5px] text-ledger-ink-muted">
                Click the bookmark icon next to any row in the Cutoff Matrix to assemble your
                priority choice list.
              </p>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={item.id}
                className="p-3 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-ledger-ink-muted tabular-nums pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onInspectExam(item.exam, item.inst.split('—')[0].trim());
                          onClose();
                        }}
                        className="text-left font-label text-[13px] font-semibold text-ledger-ink hover:text-ledger-primary hover:underline cursor-pointer"
                      >
                        {item.inst}
                      </button>
                      <div className="font-body text-[11.5px] text-ledger-ink-muted mt-0.5">
                        {item.exam} · {item.category} · {item.quota} · Cutoff{' '}
                        <span className="font-mono tabular-nums text-ledger-ink">
                          {item.refCutoffDisplay}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChanceBadge status={item.status} compact />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-ledger-border/60">
                  <span className="font-mono text-[11px] text-ledger-primary tabular-nums">
                    {item.reqScore}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMove(idx, -1)}
                      aria-label={`Move ${item.inst} up`}
                      className="p-1 rounded-[2px] border border-ledger-border text-ledger-ink-muted hover:text-ledger-ink hover:bg-ledger-surface-low disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => onMove(idx, 1)}
                      aria-label={`Move ${item.inst} down`}
                      className="p-1 rounded-[2px] border border-ledger-border text-ledger-ink-muted hover:text-ledger-ink hover:bg-ledger-surface-low disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.inst}`}
                      className="p-1 rounded-[2px] border border-ledger-border text-ledger-ink-muted hover:text-status-reach hover:bg-status-reach-bg/40 cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="px-4 py-3 border-t border-ledger-border bg-ledger-surface-lowest flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-2 rounded-[4px] border border-ledger-border text-ledger-ink-muted hover:text-status-reach hover:bg-ledger-surface-low font-label text-[12px] font-semibold cursor-pointer"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-ledger-primary text-ledger-on-primary hover:bg-ledger-primary-hover font-label text-[12px] font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Choice List (CSV)</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
