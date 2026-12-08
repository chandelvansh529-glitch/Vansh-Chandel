import { EXAM_MAP, MARKS_RANK_CURVES } from '../data/exams';
import type {
  CategoryCode,
  ChanceStatus,
  CutoffRow,
  ExamCutoffDataset,
  PredictionResult,
  PredictorMode,
  QuotaCode,
} from '../types/exam';

export function formatIndianNumber(val: number | string): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return String(val);
  return val.toLocaleString('en-IN');
}

export function interpolateMarksToRank(exam: string, marks: number): number | null {
  const curve = MARKS_RANK_CURVES[exam];
  if (!curve) return null;
  const clamped = Math.max(0, Math.min(curve[0][0], marks));
  for (let i = 0; i < curve.length - 1; i++) {
    const [mHigh, rHigh] = curve[i];
    const [mLow, rLow] = curve[i + 1];
    if (clamped <= mHigh && clamped >= mLow) {
      const t = (mHigh - clamped) / (mHigh - mLow || 1);
      return Math.max(1, Math.round(rHigh + t * (rLow - rHigh)));
    }
  }
  return curve[curve.length - 1][1];
}

export function computePrediction(
  exam: string,
  mode: PredictorMode,
  rawVal: number,
  category: CategoryCode,
  quota: QuotaCode,
): PredictionResult {
  const examInfo = EXAM_MAP[exam];
  const pool = examInfo?.poolSize ?? 1450000;
  const maxMarks = examInfo?.maxMarks ?? 300;
  const val = Number.isNaN(rawVal) ? 0 : Math.max(0, rawVal);

  let predictedAir = 1;
  let derivedPercentile = 98.6;
  let inputDisplayBadge = '';

  if (mode === 'rank') {
    predictedAir = Math.max(1, Math.round(val || 1));
    derivedPercentile = Math.max(0, Math.min(99.99, 100 - ((predictedAir - 1) / pool) * 100));
    const topPct = Math.max(0.01, 100 - derivedPercentile);
    inputDisplayBadge = `AIR ${formatIndianNumber(predictedAir)} · Top ${topPct.toFixed(2)}%`;
  } else if (mode === 'marks') {
    const clampedMarks = Math.min(maxMarks, val);
    const curveRank = interpolateMarksToRank(exam, clampedMarks);
    if (curveRank !== null) {
      predictedAir = curveRank;
      derivedPercentile = Math.max(0, Math.min(99.99, 100 - ((predictedAir - 1) / pool) * 100));
    } else {
      const ratio = clampedMarks / (maxMarks || 1);
      derivedPercentile = Math.min(99.98, Math.max(1, 100 * (1 - Math.pow(1 - ratio, 2.1))));
      predictedAir = Math.max(1, Math.round(((100 - derivedPercentile) / 100) * pool) + 1);
    }
    const marksLabel = Number.isInteger(clampedMarks)
      ? clampedMarks
      : clampedMarks.toFixed(1);
    inputDisplayBadge = `${marksLabel}/${maxMarks} Marks → ${derivedPercentile.toFixed(2)} %ile`;
  } else {
    derivedPercentile = Math.min(100, Math.max(0, val));
    predictedAir = Math.max(1, Math.round(((100 - derivedPercentile) / 100) * pool) + 1);
    const poolLabel =
      pool >= 100000
        ? `${(pool / 100000).toFixed(1)}L Pool`
        : `${Math.round(pool / 1000)}K Pool`;
    inputDisplayBadge = `${derivedPercentile.toFixed(2)} %ile (${poolLabel})`;
  }

  const predictedAirUpper = Math.max(predictedAir + 1, Math.round(predictedAir * 1.06));
  const catFactor =
    category === 'GEN'
      ? 1
      : category === 'OBC'
        ? 0.32
        : category === 'EWS'
          ? 0.14
          : category === 'SC'
            ? 0.11
            : 0.055;
  const categoryRank = Math.max(1, Math.round(predictedAir * catFactor));

  return {
    exam,
    mode,
    category,
    quota,
    predictedAir,
    predictedAirUpper,
    categoryRank,
    derivedPercentile,
    inputDisplayBadge,
    poolSize: pool,
    maxMarks,
    rawInputValue: val,
  };
}

export function getQuotaMultiplier(
  dataset: ExamCutoffDataset,
  row: CutoffRow,
  quota: QuotaCode,
): number {
  if (quota === 'AI') return 1;
  if (quota === 'HS') {
    if (!dataset.supportsHomeState) return 1;
    // Home state quota typically applies to NITs, state colleges, NLUs, state MBBS (not IIITs / Deemed / AIIMS)
    if (row.type === 'IIIT' || row.type === 'AIIMS / INI' || row.type === 'Deemed MBBS') return 1;
    return dataset.unit === 'rank' ? 1.32 : dataset.unit === 'score' ? 0.94 : 0.985;
  }
  if (quota === 'FEM') {
    if (!dataset.supportsFemaleQuota) return 1;
    return dataset.unit === 'rank' ? 1.52 : dataset.unit === 'score' ? 0.96 : 0.98;
  }
  return 1;
}

export function adjustNumericCutoff(
  base: number,
  unit: ExamCutoffDataset['unit'],
  multiplier: number,
): number {
  if (multiplier === 1) return base;
  if (unit === 'percentile') {
    const delta = multiplier < 1 ? (1 - multiplier) * 100 : 0;
    return Math.max(40, Number((base - delta * 0.65).toFixed(2)));
  }
  if (unit === 'score') {
    return Math.max(1, Math.round(base * multiplier));
  }
  return Math.max(1, Math.round(base * multiplier));
}

export function parseScSt(scst: string): [number | null, number | null] {
  const parts = String(scst)
    .split('/')
    .map((s) => {
      const cleaned = s.replace(/,/g, '').trim();
      const num = parseFloat(cleaned);
      return Number.isNaN(num) ? null : num;
    });
  return [parts[0] ?? null, parts[1] ?? parts[0] ?? null];
}

export function getRowCutoffForCategory(
  row: CutoffRow,
  category: CategoryCode,
  dataset: ExamCutoffDataset,
  quota: QuotaCode,
): number | string {
  const mult = getQuotaMultiplier(dataset, row, quota);
  let raw: number | string = row.gen;
  if (category === 'OBC') raw = row.obc;
  else if (category === 'EWS') raw = row.ews;
  else if (category === 'SC' || category === 'ST') {
    const [sc, st] = parseScSt(row.scst);
    const picked = category === 'SC' ? sc : st;
    if (picked !== null) raw = picked;
    else return row.scst;
  }
  if (typeof raw !== 'number') return raw;
  return adjustNumericCutoff(raw, dataset.unit, mult);
}

export function formatCutoffDisplay(
  value: number | string,
  unit: ExamCutoffDataset['unit'],
): string {
  if (typeof value !== 'number') return String(value);
  if (unit === 'percentile') return `${value.toFixed(value % 1 === 0 ? 1 : 2).replace(/\.00$/, '.0')}%`;
  if (unit === 'score') return `${formatIndianNumber(value)} pts`;
  return formatIndianNumber(value);
}

export function getUserMetricForExam(
  examName: string,
  dataset: ExamCutoffDataset,
  prediction: PredictionResult,
): { metric: number; isSameExam: boolean } {
  const isSameExam = prediction.exam === examName;
  if (dataset.unit === 'percentile') {
    const pct =
      prediction.mode === 'score'
        ? Math.min(100, Math.max(0, prediction.rawInputValue))
        : prediction.derivedPercentile;
    return { metric: pct, isSameExam };
  }
  if (dataset.unit === 'score') {
    if (isSameExam && prediction.mode === 'marks') {
      return { metric: prediction.rawInputValue, isSameExam };
    }
    const examMax = EXAM_MAP[examName]?.maxMarks ?? 300;
    // Estimate equivalent score from derived percentile
    const estScore = Math.round(examMax * Math.pow(prediction.derivedPercentile / 100, 1.35));
    return { metric: estScore, isSameExam };
  }
  // Rank unit
  const userRank =
    prediction.category === 'GEN' ? prediction.predictedAir : prediction.categoryRank;
  return { metric: userRank, isSameExam };
}

export function getChanceStatus(
  cutoffVal: number | string,
  userMetric: number,
  unit: ExamCutoffDataset['unit'],
): ChanceStatus {
  if (typeof cutoffVal !== 'number' || unit === 'merit') return 'Check';

  if (unit === 'percentile') {
    const diff = userMetric - cutoffVal;
    if (diff >= 0.5) return 'Safe';
    if (diff >= -1.0) return 'Target';
    return 'Reach';
  }
  if (unit === 'score') {
    if (userMetric >= cutoffVal * 1.04) return 'Safe';
    if (userMetric >= cutoffVal * 0.93) return 'Target';
    return 'Reach';
  }
  // Rank (lower is better)
  if (userMetric <= cutoffVal * 0.9) return 'Safe';
  if (userMetric <= cutoffVal * 1.18) return 'Target';
  return 'Reach';
}

export function getMarginText(
  cutoffVal: number | string,
  userMetric: number,
  unit: ExamCutoffDataset['unit'],
): string {
  if (typeof cutoffVal !== 'number' || unit === 'merit') {
    return 'Direct selection / interview benchmark';
  }
  if (unit === 'percentile') {
    const diff = userMetric - cutoffVal;
    if (diff >= 0) return `+${diff.toFixed(2)} %ile above closing cutoff`;
    return `${Math.abs(diff).toFixed(2)} %ile below closing cutoff`;
  }
  if (unit === 'score') {
    const diff = Math.round(userMetric - cutoffVal);
    if (diff >= 0) return `+${formatIndianNumber(diff)} marks above cutoff`;
    return `${formatIndianNumber(Math.abs(diff))} marks below cutoff`;
  }
  const diff = Math.round(cutoffVal - userMetric);
  if (diff >= 0) return `${formatIndianNumber(diff)} ranks safer than closing rank`;
  return `${formatIndianNumber(Math.abs(diff))} ranks beyond closing rank`;
}

export function quotaLabel(quota: QuotaCode): string {
  if (quota === 'HS') return 'Home State (HS)';
  if (quota === 'FEM') return 'Female-Only Supernumerary';
  return 'All India / Other State (OS)';
}

export function categoryLabel(category: CategoryCode): string {
  if (category === 'GEN') return 'General (UR)';
  if (category === 'OBC') return 'OBC-NCL';
  return category;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
