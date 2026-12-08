const GUIDE_CARDS = [
  {
    kicker: 'Engineering & Arch',
    title: '75% Board Criteria',
    body: 'IITs, NITs & IIITs require 75% in 10+2 (65% for SC/ST) or top 20 percentile. State CETs (MHT, KCET, WBJEE) require 45% (40% reserved).',
  },
  {
    kicker: 'Medical & Dental',
    title: 'PCB Aggregate & Age',
    body: 'NEET UG requires 50% in PCB (40% OBC/SC/ST) and min age 17 years. NEET PG / INI-CET require MBBS with 1-year rotatory internship.',
  },
  {
    kicker: 'Law, Mgmt & Design',
    title: 'Stream-Open Routes',
    body: "CLAT, AILET, CUET UG, UCEED, NID & NIFT accept any 10+2 stream. CAT, XAT, SNAP & NMAT accept any 3-year bachelor's degree (50%).",
  },
  {
    kicker: 'Defence & NCC',
    title: 'SSB + Medical Standards',
    body: "NDA (16.5–19.5 yrs) and CDS/AFCAT (20–24 yrs) combine written merit with 5-day SSB interview. NCC 'C' Certificate grants direct SSB entry.",
  },
];

const RESERVATION_QUOTAS = [
  { code: 'GEN / UR', share: '40.5%', note: 'Open to all candidates on merit' },
  { code: 'OBC-NCL', share: '27.0%', note: 'Central list non-creamy layer' },
  { code: 'EWS', share: '10.0%', note: 'Gen-EWS annual income < ₹8L' },
  { code: 'SC', share: '15.0%', note: 'Scheduled Caste category rank' },
  { code: 'ST', share: '7.5%', note: 'Scheduled Tribe category rank' },
  { code: 'PwD', share: '5.0%', note: 'Horizontal across all categories' },
];

export function EligibilityGuide() {
  return (
    <section id="eligibility-guide" className="bg-ledger-surface-low py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <h2 className="font-headline text-[24px] leading-[30px] md:text-[28px] md:leading-[34px] font-semibold text-ledger-ink text-balance">
            Eligibility &amp; Reservation Position Guide
          </h2>
          <p className="font-body text-[14px] leading-[20px] text-ledger-ink-muted">
            Key qualifying thresholds and category relaxations across Indian counselling bodies
            (JoSAA, MCC, CLAT, DTE, UPSC).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
          {GUIDE_CARDS.map((card) => (
            <article
              key={card.title}
              className="p-4 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest flex flex-col gap-2"
            >
              <span className="font-label text-[11px] font-semibold tracking-[0.3px] text-ledger-primary uppercase">
                {card.kicker}
              </span>
              <h3 className="font-title text-[15px] leading-[22px] font-semibold text-ledger-ink">
                {card.title}
              </h3>
              <p className="font-body text-[12.5px] leading-[18px] text-ledger-ink-muted text-pretty">
                {card.body}
              </p>
            </article>
          ))}
        </div>

        {/* Central Institution Seat Share Reference */}
        <div className="rounded-[4px] border border-ledger-border bg-ledger-surface-lowest p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-ledger-border">
            <h3 className="font-title text-[14px] font-semibold text-ledger-ink">
              Central Counselling Seat Allocation Benchmarks (CEI Act)
            </h3>
            <span className="font-body text-[12px] text-ledger-ink-muted">
              JoSAA · MCC AIQ · CUET Central Universities · Female Supernumerary: 20% at IITs/NITs
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3">
            {RESERVATION_QUOTAS.map((q) => (
              <div key={q.code} className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] font-semibold text-ledger-ink-muted">
                  {q.code}
                </span>
                <span className="font-mono text-[16px] font-semibold text-ledger-ink tabular-nums">
                  {q.share}
                </span>
                <span className="font-body text-[11px] leading-[15px] text-ledger-ink-muted">
                  {q.note}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
