import { useMemo } from 'react';
import { BarChart3, Calculator, RotateCcw } from 'lucide-react';
import { getCutoffDataset } from '../data/cutoffs';
import { EXAM_MAP, EXAMS, PREDICTOR_FEATURED_EXAMS, QUALIFICATION_OPTIONS } from '../data/exams';
import type {
  CategoryCode,
  PredictionResult,
  PredictorMode,
  QualificationCode,
  QuotaCode,
} from '../types/exam';
import {
  formatCutoffDisplay,
  formatIndianNumber,
  getChanceStatus,
  getRowCutoffForCategory,
  getUserMetricForExam,
  quotaLabel,
} from '../utils/prediction';
import { ChanceBadge } from './ChanceBadge';

interface PredictorWorkbenchProps {
  mode: PredictorMode;
  qualification: QualificationCode;
  exam: string;
  scoreInput: string;
  category: CategoryCode;
  quota: QuotaCode;
  prediction: PredictionResult;
  onModeChange: (mode: PredictorMode) => void;
  onQualificationChange: (qual: QualificationCode) => void;
  onExamChange: (examName: string) => void;
  onScoreInputChange: (value: string) => void;
  onCategoryChange: (cat: CategoryCode) => void;
  onQuotaChange: (quota: QuotaCode) => void;
  onSubmit: () => void;
  onReset: () => void;
  onViewAllEligible: () => void;
  onJumpToRow: (examName: string, instName: string) => void;
}

const MODE_TABS: { id: PredictorMode; label: string }[] = [
  { id: 'marks', label: 'Marks → Rank' },
  { id: 'score', label: 'Percentile → Rank' },
  { id: 'rank', label: 'Rank → Colleges' },
];

export function PredictorWorkbench({
  mode,
  qualification,
  exam,
  scoreInput,
  category,
  quota,
  prediction,
  onModeChange,
  onQualificationChange,
  onExamChange,
  onScoreInputChange,
  onCategoryChange,
  onQuotaChange,
  onSubmit,
  onReset,
  onViewAllEligible,
  onJumpToRow,
}: PredictorWorkbenchProps) {
  const examInfo = EXAM_MAP[exam];
  const maxMarks = examInfo?.maxMarks ?? 300;
  const dataset = useMemo(() => getCutoffDataset(exam), [exam]);

  const { matchingExams, otherExams } = useMemo(() => {
    const featuredSet = new Set(PREDICTOR_FEATURED_EXAMS);
    const matching = EXAMS.filter((ex) => ex.elig === qualification);
    const other = EXAMS.filter(
      (ex) => ex.elig !== qualification && (featuredSet.has(ex.name) || ex.name === exam),
    );
    return { matchingExams: matching, otherExams: other };
  }, [qualification, exam]);

  const matchSummary = useMemo(() => {
    const { metric } = getUserMetricForExam(exam, dataset, prediction);
    const scored = dataset.rows.map((row) => {
      const cutoff = getRowCutoffForCategory(row, category, dataset, quota);
      const status = getChanceStatus(cutoff, metric, dataset.unit);
      return {
        id: row.id,
        inst: row.inst,
        cutoff,
        cutoffLabel:
          dataset.unit === 'rank' && typeof cutoff === 'number'
            ? `Rank ${formatIndianNumber(cutoff)}`
            : formatCutoffDisplay(cutoff, dataset.unit),
        status,
      };
    });

    const eligible = scored.filter((r) => r.status === 'Safe' || r.status === 'Target');
    const preview = eligible.length > 0 ? eligible.slice(0, 8) : scored.slice(-5);

    return {
      totalRows: dataset.rows.length,
      eligibleCount: eligible.length,
      safeCount: scored.filter((r) => r.status === 'Safe').length,
      targetCount: scored.filter((r) => r.status === 'Target').length,
      preview,
      hasEligible: eligible.length > 0,
    };
  }, [exam, dataset, prediction, category, quota]);

  const quotaActiveOnExam =
    (quota === 'HS' && dataset.supportsHomeState) ||
    (quota === 'FEM' && dataset.supportsFemaleQuota);

  const scoreLabel =
    mode === 'marks'
      ? `3. Marks (out of ${maxMarks})`
      : mode === 'score'
        ? '3. Percentile (0–100)'
        : '3. All India Rank';

  const inputMax = mode === 'marks' ? maxMarks : mode === 'score' ? 100 : prediction.poolSize;
  const inputStep = mode === 'score' ? '0.01' : '1';

  return (
    <section
      aria-label="Rank and College Predictor"
      className="rounded-[4px] border border-ledger-border bg-ledger-surface-lowest p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 border-b border-ledger-border pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Calculator className="w-5 h-5 text-ledger-primary shrink-0" aria-hidden="true" />
          <h2 className="font-title text-[18px] leading-[24px] font-semibold text-ledger-ink truncate">
            Rank &amp; Eligibility Predictor
          </h2>
        </div>
        <button
          id="reset-predictor"
          type="button"
          onClick={onReset}
          aria-label="Reset predictor to defaults"
          title="Reset predictor"
          className="inline-flex items-center justify-center w-8 h-8 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-ledger-ink-muted hover:text-ledger-ink hover:bg-ledger-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ledger-primary transition-colors duration-100 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Two-Column Workbench Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left: Mode Tabs & Step-by-Step Form */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div role="tablist" aria-label="Predictor input mode" className="flex border-b border-ledger-border gap-4 sm:gap-6 overflow-x-auto">
            {MODE_TABS.map((tab) => {
              const isActive = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onModeChange(tab.id)}
                  className={`pb-2.5 border-b-2 font-label text-[12px] sm:text-[13px] font-semibold tracking-[0.15px] whitespace-nowrap shrink-0 transition-colors duration-100 focus-visible:outline-none focus-visible:text-ledger-primary cursor-pointer ${
                    isActive
                      ? 'border-ledger-primary text-ledger-primary'
                      : 'border-transparent text-ledger-ink-muted hover:text-ledger-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <form
            id="predictor-form"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-3.5"
          >
            {/* Row 1: Qualification & Exam */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink">
                  1. Qualification
                </span>
                <select
                  id="pred-qualification"
                  value={qualification}
                  onChange={(e) => onQualificationChange(e.target.value as QualificationCode)}
                  className="w-full px-3 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[14px] text-ledger-ink focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
                >
                  {QUALIFICATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink">
                  2. Competitive Exam
                </span>
                <select
                  id="pred-exam"
                  value={exam}
                  onChange={(e) => onExamChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[14px] text-ledger-ink focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
                >
                  <optgroup label={`Eligible for ${qualification} (${matchingExams.length})`}>
                    {matchingExams.map((ex) => (
                      <option key={ex.name} value={ex.name}>
                        {ex.predictorLabel ?? ex.name}
                      </option>
                    ))}
                  </optgroup>
                  {otherExams.length > 0 && (
                    <optgroup label="Other Popular Exams">
                      {otherExams.map((ex) => (
                        <option key={ex.name} value={ex.name}>
                          {ex.predictorLabel ?? ex.name} ({ex.elig})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
            </div>

            {/* Row 2: Marks/Percentile/Rank + Category + Quota */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink whitespace-nowrap">
                  {scoreLabel}
                </span>
                <input
                  id="pred-score"
                  type="number"
                  min={mode === 'rank' ? 1 : 0}
                  max={inputMax}
                  step={inputStep}
                  value={scoreInput}
                  onChange={(e) => onScoreInputChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-mono text-[13px] font-medium text-ledger-ink tabular-nums focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink whitespace-nowrap">
                  Category / Position
                </span>
                <select
                  id="pred-category"
                  value={category}
                  onChange={(e) => onCategoryChange(e.target.value as CategoryCode)}
                  className="w-full px-3 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[14px] text-ledger-ink focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
                >
                  <option value="GEN">General (UR)</option>
                  <option value="OBC">OBC-NCL</option>
                  <option value="EWS">EWS</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold tracking-[0.2px] text-ledger-ink whitespace-nowrap">
                  Quota / Seat
                </span>
                <select
                  id="pred-quota"
                  value={quota}
                  onChange={(e) => onQuotaChange(e.target.value as QuotaCode)}
                  className="w-full px-3 py-2 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[14px] text-ledger-ink focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
                >
                  <option value="AI">All India (OS)</option>
                  <option value="HS">Home State (HS)</option>
                  <option value="FEM">Female-Only</option>
                </select>
              </label>
            </div>

            {examInfo && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ledger-ink-muted font-body">
                <span>Counselling: {examInfo.counsellingBody}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] tabular-nums">
                  Pool: ~{formatIndianNumber(prediction.poolSize)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{examInfo.req}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[4px] bg-ledger-primary text-ledger-on-primary hover:bg-ledger-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ledger-primary transition-colors duration-100 font-label text-[14px] font-semibold cursor-pointer"
            >
              <BarChart3 className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Predict Rank &amp; Match Colleges</span>
            </button>
          </form>
        </div>

        {/* Right: Live Prediction Output Box */}
        <div className="lg:col-span-6 rounded-[4px] border border-ledger-border bg-ledger-surface-low p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-[11px] font-semibold tracking-[0.4px] uppercase text-ledger-ink-muted">
              Rank &amp; Matched Colleges
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] bg-status-safe-bg text-status-safe-ink font-mono text-[11px] font-semibold tabular-nums">
              {prediction.inputDisplayBadge}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 border-t border-ledger-border pt-3">
            <div className="flex flex-col min-w-0">
              <span className="font-body text-[12px] text-ledger-ink-muted">Predicted AIR</span>
              <span className="font-mono text-[12px] sm:text-[14px] font-semibold text-ledger-primary tabular-nums leading-snug">
                {formatIndianNumber(prediction.predictedAir)} –{' '}
                {formatIndianNumber(prediction.predictedAirUpper)}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-body text-[12px] text-ledger-ink-muted">Category Rank</span>
              <span className="font-mono text-[12px] sm:text-[14px] font-semibold text-ledger-ink tabular-nums leading-snug">
                {category} {formatIndianNumber(prediction.categoryRank)}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-body text-[12px] text-ledger-ink-muted">Matched Colleges</span>
              <span className="font-mono text-[12px] sm:text-[14px] font-semibold text-ledger-ink tabular-nums leading-snug">
                {matchSummary.eligibleCount} / {matchSummary.totalRows} Eligible
              </span>
            </div>
          </div>

          {quota !== 'AI' && (
            <div className="text-[11px] font-body text-ledger-ink-muted border-t border-ledger-border/60 pt-2">
              {quotaActiveOnExam
                ? `Adjusted for ${quotaLabel(quota)} seat relaxation on applicable institutes.`
                : `${quotaLabel(quota)} does not alter closing ranks for ${exam} (showing standard merit cutoffs).`}
            </div>
          )}

          <div className="border-t border-ledger-border pt-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11px] font-semibold text-ledger-ink-muted">
                {matchSummary.hasEligible
                  ? `Top Eligible Branches (${matchSummary.eligibleCount} total for ${category}):`
                  : `Closest Cutoff Targets (${category}):`}
              </span>
              {matchSummary.hasEligible && (
                <span className="font-mono text-[11px] text-ledger-ink-muted tabular-nums">
                  {matchSummary.safeCount} Safe · {matchSummary.targetCount} Target
                </span>
              )}
            </div>

            <div className="flex flex-col divide-y divide-ledger-border/40">
              {matchSummary.preview.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onJumpToRow(exam, item.inst.split('—')[0].trim())}
                  className="py-1.5 flex items-center justify-between gap-2 text-left hover:bg-ledger-surface-mid/70 -mx-1.5 px-1.5 rounded-[2px] transition-colors duration-100 cursor-pointer"
                >
                  <span className="font-body text-[12.5px] sm:text-[13px] text-ledger-ink truncate">
                    {item.inst}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11.5px] sm:text-[12px] text-ledger-ink-muted tabular-nums whitespace-nowrap">
                      {item.cutoffLabel}
                    </span>
                    <ChanceBadge status={item.status} compact />
                  </div>
                </button>
              ))}
            </div>

            {matchSummary.eligibleCount > 8 && (
              <button
                type="button"
                onClick={onViewAllEligible}
                className="mt-1.5 text-left font-label text-[12px] font-semibold text-ledger-primary hover:underline focus-visible:outline-none focus-visible:underline cursor-pointer"
              >
                View all {matchSummary.eligibleCount} eligible branches in Cutoff Matrix ↓
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
