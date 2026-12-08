import { Fragment, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  ListFilter,
  Search,
  X,
} from 'lucide-react';
import { getCutoffDataset } from '../data/cutoffs';
import { EXAM_MAP, QUICK_MATRIX_EXAMS } from '../data/exams';
import type {
  CategoryCode,
  ChanceStatus,
  CutoffRow,
  PredictionResult,
  QuotaCode,
  ShortlistItem,
} from '../types/exam';
import {
  adjustNumericCutoff,
  categoryLabel,
  downloadCsv,
  formatCutoffDisplay,
  formatIndianNumber,
  getChanceStatus,
  getMarginText,
  getQuotaMultiplier,
  getRowCutoffForCategory,
  getUserMetricForExam,
  parseScSt,
  quotaLabel,
} from '../utils/prediction';
import { ChanceBadge } from './ChanceBadge';

interface CutoffMatrixProps {
  activeExam: string;
  prediction: PredictionResult;
  category: CategoryCode;
  quota: QuotaCode;
  searchQuery: string;
  eligibleOnly: boolean;
  shortlistIds: Set<string>;
  shortlistCount: number;
  onSelectExam: (examName: string) => void;
  onSyncPredictorExam: (examName: string) => void;
  onSearchChange: (q: string) => void;
  onToggleEligibleOnly: () => void;
  onToggleShortlist: (item: ShortlistItem) => void;
  onOpenShortlist: () => void;
}

type SortKey = 'default' | 'inst' | 'gen' | 'obc' | 'ews';

interface EnrichedRow {
  row: CutoffRow;
  adjGen: number | string;
  adjObc: number | string;
  adjEws: number | string;
  adjScSt: string;
  refCutoff: number | string;
  status: ChanceStatus;
  quotaAdjusted: boolean;
}

export function CutoffMatrix({
  activeExam,
  prediction,
  category,
  quota,
  searchQuery,
  eligibleOnly,
  shortlistIds,
  shortlistCount,
  onSelectExam,
  onSyncPredictorExam,
  onSearchChange,
  onToggleEligibleOnly,
  onToggleShortlist,
  onOpenShortlist,
}: CutoffMatrixProps) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [showAllRows, setShowAllRows] = useState<boolean>(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const dataset = useMemo(() => getCutoffDataset(activeExam), [activeExam]);
  const examInfo = EXAM_MAP[activeExam];

  // Reset sub-filters when exam changes via derived validation
  const effectiveType =
    selectedType !== 'all' && dataset.types?.includes(selectedType) ? selectedType : 'all';
  const effectiveBranch =
    selectedBranch !== 'all' && dataset.branches?.includes(selectedBranch)
      ? selectedBranch
      : 'all';

  const { metric: userMetric, isSameExam } = useMemo(
    () => getUserMetricForExam(activeExam, dataset, prediction),
    [activeExam, dataset, prediction],
  );

  const enrichedAll = useMemo<EnrichedRow[]>(() => {
    return dataset.rows.map((row) => {
      const mult = getQuotaMultiplier(dataset, row, quota);
      const adjGen =
        typeof row.gen === 'number' ? adjustNumericCutoff(row.gen, dataset.unit, mult) : row.gen;
      const adjObc =
        typeof row.obc === 'number' ? adjustNumericCutoff(row.obc, dataset.unit, mult) : row.obc;
      const adjEws =
        typeof row.ews === 'number' ? adjustNumericCutoff(row.ews, dataset.unit, mult) : row.ews;

      let adjScSt = row.scst;
      if (mult !== 1) {
        const [sc, st] = parseScSt(row.scst);
        if (sc !== null && st !== null) {
          const aSc = adjustNumericCutoff(sc, dataset.unit, mult);
          const aSt = adjustNumericCutoff(st, dataset.unit, mult);
          adjScSt =
            dataset.unit === 'percentile'
              ? `${aSc} / ${aSt}`
              : `${formatIndianNumber(aSc)} / ${formatIndianNumber(aSt)}`;
        }
      }

      const refCutoff = getRowCutoffForCategory(row, category, dataset, quota);
      const status = getChanceStatus(refCutoff, userMetric, dataset.unit);
      return {
        row,
        adjGen,
        adjObc,
        adjEws,
        adjScSt,
        refCutoff,
        status,
        quotaAdjusted: mult !== 1,
      };
    });
  }, [dataset, quota, category, userMetric]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = enrichedAll.filter(({ row, status }) => {
      if (effectiveType !== 'all' && row.type !== effectiveType) return false;
      if (effectiveBranch !== 'all' && row.branch !== effectiveBranch) return false;
      if (eligibleOnly && status !== 'Safe' && status !== 'Target') return false;
      if (q && !row.inst.toLowerCase().includes(q) && !(row.type?.toLowerCase().includes(q) ?? false)) {
        return false;
      }
      return true;
    });

    if (sortKey !== 'default') {
      list = [...list].sort((a, b) => {
        if (sortKey === 'inst') {
          const cmp = a.row.inst.localeCompare(b.row.inst);
          return sortDir === 'asc' ? cmp : -cmp;
        }
        const aVal = sortKey === 'gen' ? a.adjGen : sortKey === 'obc' ? a.adjObc : a.adjEws;
        const bVal = sortKey === 'gen' ? b.adjGen : sortKey === 'obc' ? b.adjObc : b.adjEws;
        const numA = typeof aVal === 'number' ? aVal : Number.POSITIVE_INFINITY;
        const numB = typeof bVal === 'number' ? bVal : Number.POSITIVE_INFINITY;
        return sortDir === 'asc' ? numA - numB : numB - numA;
      });
    }
    return list;
  }, [enrichedAll, effectiveType, effectiveBranch, eligibleOnly, searchQuery, sortKey, sortDir]);

  const statusCounts = useMemo(() => {
    let safe = 0;
    let target = 0;
    let reach = 0;
    for (const item of filteredRows) {
      if (item.status === 'Safe') safe += 1;
      else if (item.status === 'Target') target += 1;
      else if (item.status === 'Reach') reach += 1;
    }
    return { safe, target, reach };
  }, [filteredRows]);

  const INITIAL_LIMIT = 20;
  const visibleRows =
    showAllRows || searchQuery.trim().length > 0
      ? filteredRows
      : filteredRows.slice(0, INITIAL_LIMIT);

  const isQuickExam = QUICK_MATRIX_EXAMS.some((q) => q.name === activeExam);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(dataset.unit === 'rank' ? 'asc' : 'desc');
    }
  }

  function handleExamSwitch(name: string) {
    setSelectedType('all');
    setSelectedBranch('all');
    setShowAllRows(false);
    setExpandedRowId(null);
    setSortKey('default');
    onSelectExam(name);
  }

  function handleExportCsv() {
    const headers = [
      'Exam',
      'Institute & Program',
      'Institute Type',
      'Marks / %ile',
      'General',
      'OBC-NCL',
      'EWS',
      'SC / ST',
      `Chance (${category} · ${quota})`,
    ];
    const rows = filteredRows.map((item) => [
      activeExam,
      item.row.inst,
      item.row.type ?? '',
      item.row.reqScore,
      formatCutoffDisplay(item.adjGen, dataset.unit),
      formatCutoffDisplay(item.adjObc, dataset.unit),
      formatCutoffDisplay(item.adjEws, dataset.unit),
      item.adjScSt,
      item.status,
    ]);
    const slug = activeExam.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsv(`ranksetu-${slug}-${category.toLowerCase()}-cutoffs.csv`, headers, rows);
  }

  const matrixHeadingSuffix =
    dataset.unit === 'percentile'
      ? 'Closing Percentiles by Category'
      : dataset.unit === 'score'
        ? 'Qualifying Scores by Category'
        : dataset.unit === 'merit'
          ? 'Selection Benchmarks by Category'
          : 'Closing Ranks by Category';

  return (
    <section
      id="cutoff-matrix"
      aria-label="Category-wise Cutoff Matrix"
      className="rounded-[4px] border border-ledger-border bg-ledger-surface-lowest p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Matrix Header & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-ledger-border pb-3">
        <div className="min-w-0">
          <h2 className="font-title text-[18px] leading-[24px] font-semibold text-ledger-ink">
            {activeExam} — {matrixHeadingSuffix}
          </h2>
          <p className="font-body text-[12px] sm:text-[13px] text-ledger-ink-muted mt-0.5">
            {dataset.subtitle}
            {quota !== 'AI' && (dataset.supportsHomeState || dataset.supportsFemaleQuota)
              ? ` · Adjusted for ${quotaLabel(quota)}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex items-center flex-1 sm:flex-initial sm:w-56">
            <Search
              className="w-4 h-4 text-ledger-ink-muted absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="matrix-search"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter college or branch..."
              className="w-full pl-8 pr-7 py-1.5 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-body text-[13px] text-ledger-ink placeholder:text-ledger-ink-muted/80 focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear table filter"
                onClick={() => onSearchChange('')}
                className="absolute right-2 p-0.5 text-ledger-ink-muted hover:text-ledger-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-pressed={eligibleOnly}
            onClick={onToggleEligibleOnly}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
              eligibleOnly
                ? 'border-ledger-primary bg-ledger-primary text-ledger-on-primary'
                : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Eligible Only</span>
          </button>

          <button
            type="button"
            onClick={onOpenShortlist}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer"
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${shortlistCount > 0 ? 'fill-ledger-primary text-ledger-primary' : 'text-ledger-ink-muted'}`}
              aria-hidden="true"
            />
            <span>
              Shortlist{shortlistCount > 0 ? ` (${shortlistCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            title="Download visible cutoff rows as CSV"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low disabled:opacity-40 disabled:cursor-not-allowed font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-ledger-ink-muted" aria-hidden="true" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Sync Prompt when browsing a different exam than predictor */}
      {!isSameExam && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[4px] bg-ledger-surface-low border border-ledger-border text-[12px] text-ledger-ink-muted">
          <span>
            Chance labels are currently estimated using your{' '}
            <strong className="font-semibold text-ledger-ink">{prediction.exam}</strong>{' '}
            prediction ({categoryLabel(category)} ·{' '}
            {dataset.unit === 'percentile'
              ? `${userMetric.toFixed(2)} %ile`
              : dataset.unit === 'score'
                ? `~${formatIndianNumber(userMetric)} pts`
                : `Rank ${formatIndianNumber(userMetric)}`}
            ).
          </span>
          <button
            type="button"
            onClick={() => onSyncPredictorExam(activeExam)}
            className="font-label text-[12px] font-semibold text-ledger-primary hover:underline whitespace-nowrap cursor-pointer"
          >
            Switch predictor to {activeExam} →
          </button>
        </div>
      )}

      {/* Quick Exam Switcher Buttons */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick exam switcher">
        {QUICK_MATRIX_EXAMS.map((item) => {
          const isActive = activeExam === item.name;
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => handleExamSwitch(item.name)}
              className={`px-3 py-1 rounded-full border font-label text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer ${
                isActive
                  ? 'border-ledger-primary bg-ledger-primary text-ledger-on-primary'
                  : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        {!isQuickExam && (
          <button
            type="button"
            onClick={() => handleExamSwitch(activeExam)}
            className="px-3 py-1 rounded-full border border-ledger-primary bg-ledger-primary text-ledger-on-primary font-label text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeExam}
          </button>
        )}
      </div>

      {/* Institute Type & Branch Sub-Filters */}
      {(dataset.types?.length || dataset.branches?.length) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {dataset.types && dataset.types.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-label text-[11px] font-semibold uppercase tracking-[0.3px] text-ledger-ink-muted mr-1">
                Filter:
              </span>
              {(['all', ...dataset.types] as string[]).map((t) => {
                const isSelected = effectiveType === t;
                const count =
                  t === 'all'
                    ? dataset.rows.length
                    : dataset.rows.filter((r) => r.type === t).length;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setSelectedType(t);
                      setShowAllRows(false);
                    }}
                    className={`px-2.5 py-1 rounded-full border font-label text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer tabular-nums ${
                      isSelected
                        ? 'border-ledger-primary bg-ledger-surface-variant text-ledger-ink'
                        : 'border-ledger-border bg-ledger-surface-lowest text-ledger-ink hover:bg-ledger-surface-low'
                    }`}
                  >
                    {t === 'all' ? `All (${count})` : `${t} (${count})`}
                  </button>
                );
              })}
            </div>
          )}

          {dataset.branches && dataset.branches.length > 0 && (
            <label className="inline-flex items-center gap-2 shrink-0">
              <span className="font-label text-[11px] font-semibold uppercase tracking-[0.3px] text-ledger-ink-muted">
                Branch:
              </span>
              <select
                value={effectiveBranch}
                onChange={(e) => {
                  setSelectedBranch(e.target.value);
                  setShowAllRows(false);
                }}
                className="px-2.5 py-1 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest font-label text-[12px] font-medium text-ledger-ink focus:border-ledger-primary focus:ring-1 focus:ring-ledger-primary focus:outline-none"
              >
                <option value="all">All Branches</option>
                {dataset.branches.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {/* Compact 7-Column Cutoff Table */}
      <div className="w-full overflow-x-auto rounded-[4px] border border-ledger-border bg-ledger-surface-lowest">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead className="bg-ledger-surface-low border-b border-ledger-border">
            <tr>
              <th scope="col" className="px-3 py-2.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('inst')}
                  className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-ledger-ink hover:text-ledger-primary cursor-pointer"
                >
                  <span>Institute &amp; Program</span>
                  <ArrowUpDown className="w-3 h-3 text-ledger-ink-muted" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-right whitespace-nowrap">
                <span className="font-label text-[12px] font-semibold text-ledger-ink">
                  Marks / %ile
                </span>
              </th>
              <th
                scope="col"
                className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                  category === 'GEN' ? 'bg-ledger-surface-variant/35' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSort('gen')}
                  className="inline-flex items-center justify-end gap-1 font-label text-[12px] font-semibold text-ledger-ink hover:text-ledger-primary cursor-pointer ml-auto"
                >
                  <span>General</span>
                  <ArrowUpDown className="w-3 h-3 text-ledger-ink-muted" aria-hidden="true" />
                </button>
              </th>
              <th
                scope="col"
                className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                  category === 'OBC' ? 'bg-ledger-surface-variant/35' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSort('obc')}
                  className="inline-flex items-center justify-end gap-1 font-label text-[12px] font-semibold text-ledger-ink hover:text-ledger-primary cursor-pointer ml-auto"
                >
                  <span>OBC-NCL</span>
                  <ArrowUpDown className="w-3 h-3 text-ledger-ink-muted" aria-hidden="true" />
                </button>
              </th>
              <th
                scope="col"
                className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                  category === 'EWS' ? 'bg-ledger-surface-variant/35' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSort('ews')}
                  className="inline-flex items-center justify-end gap-1 font-label text-[12px] font-semibold text-ledger-ink hover:text-ledger-primary cursor-pointer ml-auto"
                >
                  <span>EWS</span>
                  <ArrowUpDown className="w-3 h-3 text-ledger-ink-muted" aria-hidden="true" />
                </button>
              </th>
              <th
                scope="col"
                className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                  category === 'SC' || category === 'ST' ? 'bg-ledger-surface-variant/35' : ''
                }`}
              >
                <span className="font-label text-[12px] font-semibold text-ledger-ink">
                  SC / ST
                </span>
              </th>
              <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                <span className="font-label text-[12px] font-semibold text-ledger-ink">Chance</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-ledger-border">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center">
                  <p className="font-title text-[14px] font-semibold text-ledger-ink mb-1">
                    No matching college or branch found
                  </p>
                  <p className="font-body text-[12.5px] text-ledger-ink-muted mb-3">
                    No entries fall within your active filters and predicted {category} cutoff.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="px-3 py-1.5 rounded-[4px] border border-ledger-border bg-ledger-surface-low hover:bg-ledger-surface-mid font-label text-[12px] font-semibold text-ledger-ink cursor-pointer"
                      >
                        Clear search
                      </button>
                    )}
                    {eligibleOnly && (
                      <button
                        type="button"
                        onClick={onToggleEligibleOnly}
                        className="px-3 py-1.5 rounded-[4px] border border-ledger-primary bg-ledger-primary text-ledger-on-primary hover:bg-ledger-primary-hover font-label text-[12px] font-semibold cursor-pointer"
                      >
                        Show all targets
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              visibleRows.map((item) => {
                const isSaved = shortlistIds.has(item.row.id);
                const isExpanded = expandedRowId === item.row.id;
                return (
                  <Fragment key={item.row.id}>
                    <tr className="hover:bg-ledger-surface-low/80 transition-colors duration-100 group">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={isSaved ? `Remove ${item.row.inst} from shortlist` : `Save ${item.row.inst} to shortlist`}
                            onClick={() =>
                              onToggleShortlist({
                                id: item.row.id,
                                exam: activeExam,
                                inst: item.row.inst,
                                type: item.row.type,
                                reqScore: item.row.reqScore,
                                refCutoffDisplay: formatCutoffDisplay(item.refCutoff, dataset.unit),
                                category,
                                quota,
                                status: item.status,
                                addedAt: Date.now(),
                              })
                            }
                            className={`p-1 rounded-[2px] shrink-0 transition-colors duration-100 cursor-pointer ${
                              isSaved
                                ? 'text-ledger-primary'
                                : 'text-ledger-ink-muted/40 hover:text-ledger-primary group-hover:text-ledger-ink-muted'
                            }`}
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${isSaved ? 'fill-ledger-primary' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRowId((prev) => (prev === item.row.id ? null : item.row.id))
                            }
                            className="text-left flex items-center gap-1.5 min-w-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                          >
                            <span className="font-label text-[13.5px] font-semibold text-ledger-ink">
                              {item.row.inst}
                            </span>
                            {item.row.type && (
                              <span className="hidden xl:inline text-[11px] font-body text-ledger-ink-muted whitespace-nowrap">
                                · {item.row.type}
                              </span>
                            )}
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-ledger-ink-muted shrink-0" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-ledger-ink-muted/60 opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <span className="font-mono text-[12px] font-medium text-ledger-primary tabular-nums">
                          {item.row.reqScore || '—'}
                        </span>
                      </td>

                      <td
                        className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                          category === 'GEN' ? 'bg-ledger-surface-variant/20 font-semibold' : ''
                        }`}
                      >
                        <span className="font-mono text-[12px] text-ledger-ink tabular-nums">
                          {formatCutoffDisplay(item.adjGen, dataset.unit)}
                        </span>
                      </td>

                      <td
                        className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                          category === 'OBC' ? 'bg-ledger-surface-variant/20 font-semibold' : ''
                        }`}
                      >
                        <span className="font-mono text-[12px] text-ledger-ink tabular-nums">
                          {formatCutoffDisplay(item.adjObc, dataset.unit)}
                        </span>
                      </td>

                      <td
                        className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                          category === 'EWS' ? 'bg-ledger-surface-variant/20 font-semibold' : ''
                        }`}
                      >
                        <span className="font-mono text-[12px] text-ledger-ink tabular-nums">
                          {formatCutoffDisplay(item.adjEws, dataset.unit)}
                        </span>
                      </td>

                      <td
                        className={`px-2.5 py-2.5 text-right whitespace-nowrap ${
                          category === 'SC' || category === 'ST'
                            ? 'bg-ledger-surface-variant/20 font-semibold'
                            : ''
                        }`}
                      >
                        <span className="font-mono text-[12px] text-ledger-ink tabular-nums">
                          {item.adjScSt}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <ChanceBadge status={item.status} />
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-ledger-surface-low/70">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px]">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ledger-ink-muted">
                              <span>
                                <strong className="text-ledger-ink font-semibold">
                                  Margin ({category}):
                                </strong>{' '}
                                {getMarginText(item.refCutoff, userMetric, dataset.unit)}
                              </span>
                              <span>
                                <strong className="text-ledger-ink font-semibold">Seat Pool:</strong>{' '}
                                {item.quotaAdjusted ? quotaLabel(quota) : 'Standard All-India / Open'}
                              </span>
                              {examInfo && (
                                <span>
                                  <strong className="text-ledger-ink font-semibold">
                                    Counselling:
                                  </strong>{' '}
                                  {examInfo.counsellingBody}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onToggleShortlist({
                                  id: item.row.id,
                                  exam: activeExam,
                                  inst: item.row.inst,
                                  type: item.row.type,
                                  reqScore: item.row.reqScore,
                                  refCutoffDisplay: formatCutoffDisplay(item.refCutoff, dataset.unit),
                                  category,
                                  quota,
                                  status: item.status,
                                  addedAt: Date.now(),
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border border-ledger-border bg-ledger-surface-lowest hover:bg-ledger-surface-mid font-label text-[12px] font-semibold text-ledger-primary shrink-0 cursor-pointer"
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${isSaved ? 'fill-ledger-primary' : ''}`}
                                aria-hidden="true"
                              />
                              <span>{isSaved ? 'Saved in Shortlist' : 'Save to Shortlist'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}

            {filteredRows.length > INITIAL_LIMIT && !searchQuery.trim() && (
              <tr className="bg-ledger-surface-low/50">
                <td colSpan={7} className="px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllRows((prev) => !prev)}
                    className="font-label text-[12.5px] font-semibold text-ledger-primary hover:underline cursor-pointer"
                  >
                    {showAllRows
                      ? `Show top ${INITIAL_LIMIT} cutoffs ↑`
                      : `Show all ${filteredRows.length} college & branch cutoffs ↓`}
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Note & Status Tally */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ledger-ink-muted">
        <span>
          Positions shown: General (UR), OBC-NCL, EWS, SC, and ST closing{' '}
          {dataset.unit === 'percentile'
            ? 'percentiles'
            : dataset.unit === 'score'
              ? 'scores'
              : 'ranks'}
          . Highlighted column: <strong className="font-semibold text-ledger-ink">{categoryLabel(category)}</strong>.
        </span>
        <span className="font-mono text-[12px] text-ledger-ink-muted tabular-nums">
          {filteredRows.length} rows ·{' '}
          <span className="text-status-safe-ink font-semibold">{statusCounts.safe} Safe</span> ·{' '}
          <span className="text-status-target-ink font-semibold">{statusCounts.target} Target</span> ·{' '}
          <span className="text-status-reach-ink font-semibold">{statusCounts.reach} Reach</span>
        </span>
      </div>
    </section>
  );
}
