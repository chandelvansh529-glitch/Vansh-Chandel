import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { CUTOFF_DATA } from '../data/cutoffs';
import { EXAMS } from '../data/exams';

interface HeroSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSelectExam: (examName: string) => void;
  onSelectCollege: (examName: string, collegeFilter: string) => void;
  onJumpToDirectory: () => void;
}

interface CollegeHit {
  exam: string;
  inst: string;
  reqScore: string;
}

export function HeroSearch({
  query,
  onQueryChange,
  onSelectExam,
  onSelectCollege,
  onJumpToDirectory,
}: HeroSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { exams: [], colleges: [] as CollegeHit[] };

    const examHits = EXAMS.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        ex.stream.toLowerCase().includes(q) ||
        ex.colleges.toLowerCase().includes(q),
    ).slice(0, 5);

    const collegeHits: CollegeHit[] = [];
    const seen = new Set<string>();
    for (const [examName, dataset] of Object.entries(CUTOFF_DATA)) {
      for (const row of dataset.rows) {
        if (row.inst.toLowerCase().includes(q)) {
          const key = `${examName}::${row.inst}`;
          if (!seen.has(key)) {
            seen.add(key);
            collegeHits.push({ exam: examName, inst: row.inst, reqScore: row.reqScore });
            if (collegeHits.length >= 6) break;
          }
        }
      }
      if (collegeHits.length >= 6) break;
    }

    return { exams: examHits, colleges: collegeHits };
  }, [query]);

  const hasResults = suggestions.exams.length > 0 || suggestions.colleges.length > 0;
  const showDropdown = isOpen && query.trim().length > 0;

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-8">
      <div className="max-w-2xl flex flex-col gap-2">
        <h1 className="font-headline text-[32px] leading-[36px] tracking-[-0.25px] md:text-[44px] md:leading-[48px] md:tracking-[-0.5px] font-semibold text-ledger-ink text-balance">
          Find best-fit colleges across 59 competitive exams.
        </h1>
        <p className="font-body text-[14px] leading-[21px] md:text-[16px] md:leading-[24px] text-ledger-ink-muted text-pretty">
          Predict your rank from marks or percentile, filter by academic eligibility, and compare
          category-wise closing cutoffs across General, OBC-NCL, EWS, SC, and ST positions.
        </p>
      </div>

      <div ref={containerRef} className="w-full lg:w-[400px] xl:w-[430px] shrink-0 relative">
        <label className="flex flex-col gap-1.5 w-full">
          <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink">
            Quick jump to any exam or college
          </span>
          <div className="relative flex items-center">
            <Search
              className="w-[17px] h-[17px] text-ledger-ink-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="global-search"
              type="text"
              role="combobox"
              aria-expanded={showDropdown}
              aria-controls="global-search-listbox"
              aria-autocomplete="list"
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                onQueryChange(e.target.value);
                setIsOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsOpen(false);
                } else if (e.key === 'Enter' && query.trim()) {
                  e.preventDefault();
                  if (suggestions.exams.length > 0) {
                    onSelectExam(suggestions.exams[0].name);
                    setIsOpen(false);
                  } else if (suggestions.colleges.length > 0) {
                    const hit = suggestions.colleges[0];
                    onSelectCollege(hit.exam, hit.inst.split('—')[0].trim());
                    setIsOpen(false);
                  } else {
                    onJumpToDirectory();
                    setIsOpen(false);
                  }
                }
              }}
              placeholder="Try JEE Main, NEET UG, CLAT, NID DAT, NDA..."
              className="w-full pl-9 pr-9 py-2.5 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[14px] text-ledger-ink placeholder:text-ledger-ink-muted/80 focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none transition-colors duration-100"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onQueryChange('');
                  setIsOpen(false);
                }}
                className="absolute right-2.5 p-1 rounded-[2px] text-ledger-ink-muted hover:text-ledger-ink hover:bg-ledger-surface-low cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </label>

        {showDropdown && (
          <div
            id="global-search-listbox"
            role="listbox"
            className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest shadow-lg max-h-[360px] overflow-y-auto divide-y divide-ledger-border"
          >
            {!hasResults ? (
              <div className="px-3.5 py-4 text-[13px] text-ledger-ink-muted">
                No exams or institutes match &ldquo;{query.trim()}&rdquo;.
              </div>
            ) : (
              <>
                {suggestions.exams.length > 0 && (
                  <div className="py-1.5">
                    <div className="px-3 py-1 font-label text-[11px] font-semibold tracking-[0.3px] text-ledger-ink-muted">
                      Competitive Exams
                    </div>
                    {suggestions.exams.map((ex) => (
                      <button
                        key={ex.name}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          onSelectExam(ex.name);
                          setIsOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-ledger-surface-low flex items-center justify-between gap-2 transition-colors duration-100 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-[13px] font-semibold text-ledger-ink truncate">
                            {ex.name}
                          </div>
                          <div className="font-body text-[12px] text-ledger-ink-muted truncate">
                            {ex.stream} · {ex.elig} · {ex.colleges}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-ledger-primary whitespace-nowrap shrink-0 flex items-center gap-1">
                          Cutoffs <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {suggestions.colleges.length > 0 && (
                  <div className="py-1.5">
                    <div className="px-3 py-1 font-label text-[11px] font-semibold tracking-[0.3px] text-ledger-ink-muted">
                      Institutes &amp; Programs
                    </div>
                    {suggestions.colleges.map((hit) => (
                      <button
                        key={`${hit.exam}-${hit.inst}`}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          onSelectCollege(hit.exam, hit.inst.split('—')[0].trim());
                          setIsOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-ledger-surface-low flex items-center justify-between gap-2 transition-colors duration-100 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-label text-[13px] font-medium text-ledger-ink truncate">
                            {hit.inst}
                          </div>
                          <div className="font-body text-[11px] text-ledger-ink-muted truncate">
                            via {hit.exam} · {hit.reqScore}
                          </div>
                        </div>
                        <span className="font-label text-[11px] font-semibold text-ledger-primary whitespace-nowrap shrink-0">
                          Inspect
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onJumpToDirectory();
                    setIsOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left bg-ledger-surface-low hover:bg-ledger-surface-mid font-label text-[12px] font-semibold text-ledger-primary transition-colors duration-100 cursor-pointer"
                >
                  Filter 59-exam directory for &ldquo;{query.trim()}&rdquo; ↓
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
