import { useMemo } from 'react';
import { EXAMS, QUALIFICATION_OPTIONS, STREAM_OPTIONS } from '../data/exams';
import type { ExamStream, QualificationCode } from '../types/exam';

interface ExamDirectoryProps {
  activeStream: 'all' | ExamStream;
  activeElig: 'all' | QualificationCode;
  searchQuery: string;
  activeMatrixExam: string;
  onStreamChange: (stream: 'all' | ExamStream) => void;
  onEligChange: (elig: 'all' | QualificationCode) => void;
  onClearFilters: () => void;
  onSelectExam: (examName: string) => void;
}

export function ExamDirectory({
  activeStream,
  activeElig,
  searchQuery,
  activeMatrixExam,
  onStreamChange,
  onEligChange,
  onClearFilters,
  onSelectExam,
}: ExamDirectoryProps) {
  const streamCounts = useMemo(() => {
    const counts: Record<string, number> = { all: EXAMS.length };
    for (const ex of EXAMS) {
      counts[ex.stream] = (counts[ex.stream] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXAMS.filter((ex) => {
      const matchStream = activeStream === 'all' || ex.stream === activeStream;
      const matchElig = activeElig === 'all' || ex.elig === activeElig;
      const matchSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.colleges.toLowerCase().includes(q) ||
        ex.stream.toLowerCase().includes(q) ||
        ex.req.toLowerCase().includes(q) ||
        ex.counsellingBody.toLowerCase().includes(q);
      return matchStream && matchElig && matchSearch;
    });
  }, [activeStream, activeElig, searchQuery]);

  const hasActiveFilter =
    activeStream !== 'all' || activeElig !== 'all' || searchQuery.trim().length > 0;

  return (
    <section
      id="exam-directory"
      className="bg-ledger-surface py-8 sm:py-10 border-b border-ledger-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-5">
        {/* Heading Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="max-w-2xl">
            <h2 className="font-headline text-[26px] leading-[32px] md:text-[32px] md:leading-[38px] tracking-[-0.25px] font-semibold text-ledger-ink text-balance">
              All Competitive Exams by Stream &amp; Eligibility
            </h2>
            <p className="font-body text-[14px] leading-[20px] text-ledger-ink-muted mt-1 text-pretty">
              Filter by academic stream or minimum qualification to discover every eligible entrance
              route, participating colleges, and cutoff benchmarks.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-[12px] font-medium text-ledger-ink-muted tabular-nums">
              Showing {filteredExams.length} of {EXAMS.length} exams
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onClearFilters}
                className="font-label text-[12px] font-semibold text-ledger-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Stream & Eligibility Filter Panel */}
        <div className="flex flex-col gap-3 p-4 rounded-[4px] border border-ledger-border bg-ledger-surface-low">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by stream">
            <span className="font-label text-[11px] font-semibold uppercase tracking-[0.3px] text-ledger-ink-muted mr-1">
              Stream:
            </span>
            {STREAM_OPTIONS.map((opt) => {
              const isSelected = activeStream === opt.value;
              const count = streamCounts[opt.value] ?? 0;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onStreamChange(opt.value)}
                  className={`px-3 py-1.5 rounded-full border font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer tabular-nums ${
                    isSelected
                      ? 'border-ledger-primary bg-ledger-primary text-ledger-on-primary'
                      : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-mid'
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-ledger-border"
            role="group"
            aria-label="Filter by eligibility qualification"
          >
            <span className="font-label text-[11px] font-semibold uppercase tracking-[0.3px] text-ledger-ink-muted mr-1">
              Eligibility:
            </span>
            <button
              type="button"
              aria-pressed={activeElig === 'all'}
              onClick={() => onEligChange('all')}
              className={`px-3 py-1 rounded-full border font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
                activeElig === 'all'
                  ? 'border-ledger-primary bg-ledger-surface-variant text-ledger-ink'
                  : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-mid'
              }`}
            >
              Any Qualification
            </button>
            {QUALIFICATION_OPTIONS.map((opt) => {
              const isSelected = activeElig === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onEligChange(opt.value)}
                  className={`px-3 py-1 rounded-full border font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
                    isSelected
                      ? 'border-ledger-primary bg-ledger-surface-variant text-ledger-ink'
                      : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-mid'
                  }`}
                >
                  {opt.chipLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exam Cards Grid */}
        {filteredExams.length === 0 ? (
          <div className="p-8 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-center">
            <p className="font-title text-[15px] font-semibold text-ledger-ink mb-1">
              No matching exams found
            </p>
            <p className="font-body text-[13px] text-ledger-ink-muted mb-4">
              Try clearing your search query or switching to &ldquo;Any Qualification&rdquo;.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="px-4 py-2 rounded-[4px] bg-ledger-primary text-ledger-on-primary hover:bg-ledger-primary-hover font-label text-[12px] font-semibold cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
            {filteredExams.map((ex) => {
              const isLoaded = activeMatrixExam === ex.name;
              return (
                <article
                  key={ex.name}
                  className={`p-4 rounded-[4px] border bg-ledger-surface-lowest flex flex-col justify-between gap-3 h-full transition-colors duration-100 ${
                    isLoaded
                      ? 'border-ledger-primary ring-1 ring-ledger-primary/20'
                      : 'border-ledger-border hover:border-ledger-primary'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <h3 className="font-title text-[15px] leading-[21px] font-semibold text-ledger-ink">
                          {ex.name}
                        </h3>
                        <span className="font-body text-[12px] leading-[16px] text-ledger-ink-muted">
                          {ex.req}
                        </span>
                      </div>
                      <span className="font-label text-[11px] font-semibold text-ledger-ink-muted shrink-0 text-right leading-[16px]">
                        {ex.stream}
                      </span>
                    </div>
                    <p className="font-body text-[13px] leading-[18px] text-ledger-ink">
                      {ex.colleges}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-ledger-border">
                    <span className="font-mono text-[12px] font-medium text-ledger-ink-muted tabular-nums">
                      Cutoff: {ex.cutoff}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectExam(ex.name)}
                      className="font-label text-[12px] font-semibold text-ledger-primary hover:underline focus-visible:outline-none focus-visible:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isLoaded ? 'Loaded in Matrix ✓' : 'View Cutoffs →'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
