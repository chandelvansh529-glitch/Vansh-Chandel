export type ExamStream =
  | 'Engineering'
  | 'Medical'
  | 'CUET & UG'
  | 'Law'
  | 'Management'
  | 'Design & Arch'
  | 'Science & PG'
  | 'Defence';

export type QualificationCode =
  | '10+2 PCM'
  | '10+2 PCB'
  | '10+2 Any'
  | 'Graduate'
  | 'School';

export type PredictorMode = 'marks' | 'score' | 'rank';

export type CategoryCode = 'GEN' | 'OBC' | 'EWS' | 'SC' | 'ST';

export type QuotaCode = 'AI' | 'HS' | 'FEM';

export type ChanceStatus = 'Safe' | 'Target' | 'Reach' | 'Check';

export interface ExamInfo {
  name: string;
  stream: ExamStream;
  elig: QualificationCode;
  req: string;
  colleges: string;
  cutoff: string;
  counsellingBody: string;
  maxMarks?: number;
  poolSize?: number;
  isPercentileCutoff?: boolean;
  isScoreCutoff?: boolean;
  supportsHomeState?: boolean;
  supportsFemaleQuota?: boolean;
  predictorLabel?: string;
}

export interface CutoffRow {
  id: string;
  inst: string;
  type?: string;
  branch?: string;
  reqScore: string;
  gen: number | string;
  obc: number | string;
  ews: number | string;
  scst: string;
  quotaNote?: string;
}

export interface ExamCutoffDataset {
  subtitle: string;
  unit: 'rank' | 'percentile' | 'score' | 'merit';
  types?: string[];
  branches?: string[];
  supportsHomeState?: boolean;
  supportsFemaleQuota?: boolean;
  rows: CutoffRow[];
}

export interface PredictionResult {
  exam: string;
  mode: PredictorMode;
  category: CategoryCode;
  quota: QuotaCode;
  predictedAir: number;
  predictedAirUpper: number;
  categoryRank: number;
  derivedPercentile: number;
  inputDisplayBadge: string;
  poolSize: number;
  maxMarks: number;
  rawInputValue: number;
}

export interface ShortlistItem {
  id: string;
  exam: string;
  inst: string;
  type?: string;
  reqScore: string;
  refCutoffDisplay: string;
  category: CategoryCode;
  quota: QuotaCode;
  status: ChanceStatus;
  addedAt: number;
}
