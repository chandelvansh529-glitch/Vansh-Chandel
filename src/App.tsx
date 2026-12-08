/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CutoffMatrix } from './components/CutoffMatrix';
import { EligibilityGuide } from './components/EligibilityGuide';
import { ExamDirectory } from './components/ExamDirectory';
import { Header } from './components/Header';
import { HeroSearch } from './components/HeroSearch';
import { PredictorWorkbench } from './components/PredictorWorkbench';
import { ShortlistDrawer } from './components/ShortlistDrawer';
import { EXAM_MAP, EXAMS } from './data/exams';
import type {
  CategoryCode,
  ExamStream,
  PredictorMode,
  QualificationCode,
  QuotaCode,
  ShortlistItem,
} from './types/exam';
import { computePrediction } from './utils/prediction';

const SHORTLIST_STORAGE_KEY = 'ranksetu_shortlist_v1';

function loadShortlist(): ShortlistItem[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Active nav section tracking
  const [activeSection, setActiveSection] = useState<string>('workbench');

  // Global search (drives quick-jump popover + directory filter)
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Predictor state (matches Stitch initial state: JEE Main, 195/300, GEN, All India)
  const [mode, setMode] = useState<PredictorMode>('marks');
  const [qualification, setQualification] = useState<QualificationCode>('10+2 PCM');
  const [predExam, setPredExam] = useState<string>('JEE Main');
  const [scoreInput, setScoreInput] = useState<string>('195');
  const [category, setCategory] = useState<CategoryCode>('GEN');
  const [quota, setQuota] = useState<QuotaCode>('AI');

  // Cutoff Matrix state
  const [activeMatrixExam, setActiveMatrixExam] = useState<string>('JEE Main');
  const [matrixSearch, setMatrixSearch] = useState<string>('');
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(false);

  // Exam Directory filters
  const [activeStream, setActiveStream] = useState<'all' | ExamStream>('all');
  const [activeElig, setActiveElig] = useState<'all' | QualificationCode>('all');

  // Shortlist (localStorage persisted)
  const [shortlist, setShortlist] = useState<ShortlistItem[]>(() => loadShortlist());
  const [isShortlistOpen, setIsShortlistOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [shortlist]);

  // Track active section in header on scroll
  useEffect(() => {
    const ids = ['workbench', 'cutoff-matrix', 'exam-directory', 'eligibility-guide'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.25, 0.5] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const numericScore = useMemo(() => {
    const parsed = parseFloat(scoreInput);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [scoreInput]);

  const prediction = useMemo(
    () => computePrediction(predExam, mode, numericScore, category, quota),
    [predExam, mode, numericScore, category, quota],
  );

  const shortlistIds = useMemo(() => new Set(shortlist.map((item) => item.id)), [shortlist]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(sectionId);
    }
  }, []);

  const handleModeChange = useCallback(
    (nextMode: PredictorMode) => {
      setMode(nextMode);
      const maxMarks = EXAM_MAP[predExam]?.maxMarks ?? 300;
      if (nextMode === 'marks') {
        setScoreInput(String(Math.round(maxMarks * 0.65)));
      } else if (nextMode === 'score') {
        setScoreInput('98.6');
      } else {
        setScoreInput('4200');
      }
    },
    [predExam],
  );

  const handleExamChange = useCallback(
    (nextExam: string) => {
      setPredExam(nextExam);
      setActiveMatrixExam(nextExam);
      setMatrixSearch('');
      const info = EXAM_MAP[nextExam];
      if (info && info.elig !== qualification) {
        setQualification(info.elig);
      }
      if (mode === 'marks') {
        const nextMax = info?.maxMarks ?? 300;
        const current = parseFloat(scoreInput);
        if (Number.isNaN(current) || current > nextMax || current === 0) {
          setScoreInput(String(Math.round(nextMax * 0.65)));
        } else if (predExam !== nextExam) {
          // Scale score naturally to 65% of the newly chosen exam so predictions remain realistic
          setScoreInput(String(Math.round(nextMax * 0.65)));
        }
      }
    },
    [mode, predExam, qualification, scoreInput],
  );

  const handleQualificationChange = useCallback(
    (nextQual: QualificationCode) => {
      setQualification(nextQual);
      const currentInfo = EXAM_MAP[predExam];
      if (!currentInfo || currentInfo.elig !== nextQual) {
        const firstMatch = EXAMS.find((ex) => ex.elig === nextQual);
        if (firstMatch) {
          setPredExam(firstMatch.name);
          setActiveMatrixExam(firstMatch.name);
          setMatrixSearch('');
          if (mode === 'marks') {
            setScoreInput(String(Math.round((firstMatch.maxMarks ?? 300) * 0.65)));
          }
        }
      }
    },
    [mode, predExam],
  );

  const handleResetPredictor = useCallback(() => {
    setQualification('10+2 PCM');
    setPredExam('JEE Main');
    setActiveMatrixExam('JEE Main');
    setMode('marks');
    setScoreInput('195');
    setCategory('GEN');
    setQuota('AI');
    setEligibleOnly(false);
    setMatrixSearch('');
  }, []);

  const handlePredictorSubmit = useCallback(() => {
    setActiveMatrixExam(predExam);
    if (window.innerWidth < 1024) {
      scrollToSection('cutoff-matrix');
    }
  }, [predExam, scrollToSection]);

  const handleSelectExamFromDirectory = useCallback(
    (examName: string) => {
      setActiveMatrixExam(examName);
      setMatrixSearch('');
      setEligibleOnly(false);
      scrollToSection('cutoff-matrix');
    },
    [scrollToSection],
  );

  const handleSyncPredictorExam = useCallback(
    (examName: string) => {
      handleExamChange(examName);
      scrollToSection('workbench');
    },
    [handleExamChange, scrollToSection],
  );

  const handleJumpToCollege = useCallback(
    (examName: string, collegeFilter: string) => {
      setActiveMatrixExam(examName);
      setMatrixSearch(collegeFilter);
      setEligibleOnly(false);
      scrollToSection('cutoff-matrix');
    },
    [scrollToSection],
  );

  const handleViewAllEligible = useCallback(() => {
    setActiveMatrixExam(predExam);
    setEligibleOnly(true);
    setMatrixSearch('');
    scrollToSection('cutoff-matrix');
  }, [predExam, scrollToSection]);

  const handleToggleShortlist = useCallback((item: ShortlistItem) => {
    setShortlist((prev) => {
      const exists = prev.some((existing) => existing.id === item.id);
      if (exists) return prev.filter((existing) => existing.id !== item.id);
      return [...prev, item];
    });
  }, []);

  const handleMoveShortlist = useCallback((index: number, direction: -1 | 1) => {
    setShortlist((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }, []);

  const handleRemoveShortlist = useCallback((id: string) => {
    setShortlist((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearShortlist = useCallback(() => {
    setShortlist([]);
  }, []);

  const handleClearDirectoryFilters = useCallback(() => {
    setActiveStream('all');
    setActiveElig('all');
    setGlobalSearch('');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-ledger-surface text-ledger-ink">
      <Header activeSection={activeSection} onNavigate={scrollToSection} />

      <main id="top" className="flex-1">
        {/* Hero Search + Workbench + Cutoff Matrix */}
        <section id="workbench" className="border-b border-ledger-border bg-ledger-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
            <HeroSearch
              query={globalSearch}
              onQueryChange={setGlobalSearch}
              onSelectExam={handleSelectExamFromDirectory}
              onSelectCollege={handleJumpToCollege}
              onJumpToDirectory={() => scrollToSection('exam-directory')}
            />

            <PredictorWorkbench
              mode={mode}
              qualification={qualification}
              exam={predExam}
              scoreInput={scoreInput}
              category={category}
              quota={quota}
              prediction={prediction}
              onModeChange={handleModeChange}
              onQualificationChange={handleQualificationChange}
              onExamChange={handleExamChange}
              onScoreInputChange={setScoreInput}
              onCategoryChange={setCategory}
              onQuotaChange={setQuota}
              onSubmit={handlePredictorSubmit}
              onReset={handleResetPredictor}
              onViewAllEligible={handleViewAllEligible}
              onJumpToRow={handleJumpToCollege}
            />

            <CutoffMatrix
              activeExam={activeMatrixExam}
              prediction={prediction}
              category={category}
              quota={quota}
              searchQuery={matrixSearch}
              eligibleOnly={eligibleOnly}
              shortlistIds={shortlistIds}
              shortlistCount={shortlist.length}
              onSelectExam={(examName) => {
                setActiveMatrixExam(examName);
                setMatrixSearch('');
              }}
              onSyncPredictorExam={handleSyncPredictorExam}
              onSearchChange={setMatrixSearch}
              onToggleEligibleOnly={() => setEligibleOnly((prev) => !prev)}
              onToggleShortlist={handleToggleShortlist}
              onOpenShortlist={() => setIsShortlistOpen(true)}
            />
          </div>
        </section>

        {/* All 59 Competitive Exams Directory */}
        <ExamDirectory
          activeStream={activeStream}
          activeElig={activeElig}
          searchQuery={globalSearch}
          activeMatrixExam={activeMatrixExam}
          onStreamChange={setActiveStream}
          onEligChange={setActiveElig}
          onClearFilters={handleClearDirectoryFilters}
          onSelectExam={handleSelectExamFromDirectory}
        />

        {/* Eligibility & Reservation Guide */}
        <EligibilityGuide />
      </main>

      <footer className="bg-ledger-surface border-t border-ledger-border py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <span className="font-body text-[12px] text-ledger-ink-muted">
            RankSetu — All-India Competitive Exam, Eligibility &amp; Cutoff Directory
          </span>
          <span className="font-mono text-[12px] font-medium text-ledger-ink-muted tabular-nums">
            59 Exams · 8 Streams · Multi-Category Cutoffs
          </span>
        </div>
      </footer>

      <ShortlistDrawer
        isOpen={isShortlistOpen}
        items={shortlist}
        onClose={() => setIsShortlistOpen(false)}
        onMove={handleMoveShortlist}
        onRemove={handleRemoveShortlist}
        onClearAll={handleClearShortlist}
        onInspectExam={handleJumpToCollege}
      />
    </div>
  );
}
