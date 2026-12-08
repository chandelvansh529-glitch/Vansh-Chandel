interface HeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'workbench', label: 'Rank Predictor' },
  { id: 'cutoff-matrix', label: 'Cutoff Matrix' },
  { id: 'exam-directory', label: 'All 59 Exams' },
  { id: 'eligibility-guide', label: 'Eligibility Routes' },
];

export function Header({ activeSection, onNavigate }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-ledger-surface border-b border-ledger-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ledger-primary rounded-[4px] whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-[4px] bg-ledger-primary text-ledger-on-primary flex items-center justify-center font-headline text-[19px] font-bold leading-none shrink-0"
          >
            R
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-headline text-[18px] font-semibold text-ledger-ink leading-tight">
              RankSetu
            </span>
            <span className="font-label text-[11px] font-medium text-ledger-ink-muted leading-tight">
              Exam &amp; Cutoff Ledger
            </span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 lg:gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={`font-label text-[14px] font-semibold whitespace-nowrap shrink-0 py-5 border-b-2 transition-colors duration-100 focus-visible:outline-none focus-visible:text-ledger-primary ${
                  isActive
                    ? 'text-ledger-primary border-ledger-primary'
                    : 'text-ledger-ink-muted border-transparent hover:text-ledger-ink'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-block font-mono text-[12px] font-medium text-ledger-ink-muted tabular-nums whitespace-nowrap shrink-0">
            Cycle 2026–27
          </span>
          <button
            type="button"
            onClick={() => onNavigate('exam-directory')}
            className="inline-flex items-center justify-center px-4 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ledger-primary transition-colors duration-100 font-label text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Exams
          </button>
        </div>
      </div>
    </header>
  );
}
