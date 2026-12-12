/**
 * Shodh Setu AI - JournalBehaviourMonitor Component
 * Academic Concept & Direction: Dr. Rubaid Ashfaq
 * 
 * Standalone analytical component that integrates within VerificationResultView.
 * Accurately analyzes historical publication volume, issues per year, papers per issue,
 * detects sudden publication surges, calculates historical baseline, separates regular
 * and special/supplement issues (e.g., 1S-8S vs 1-2), verifies archive completeness,
 * and provides auditable issue-level data transparency.
 */

import React, { useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldCheck, 
  Calendar, 
  BookOpen, 
  FileText, 
  Layers, 
  Info, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Activity,
  ArrowUpRight,
  TrendingDown,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search,
  FileCheck,
  ListOrdered
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  Cell
} from 'recharts';
import { 
  VerificationResult, 
  PublicationBehaviourAnalysis, 
  IssueDrillDownItem 
} from '../types';
import { analyzePublicationBehaviour } from '../services/publicationVolumeEngine';
import { AEJOURNALS_PREVALIDATED_ARCHIVE } from '../services/archiveCrawler';

export interface JournalBehaviourMonitorProps {
  result?: VerificationResult;
  currentResult?: VerificationResult;
}

export const JournalBehaviourMonitor: React.FC<JournalBehaviourMonitorProps> = ({ 
  result,
  currentResult 
}) => {
  const activeResult = result || currentResult;
  
  if (!activeResult) {
    return null;
  }

  const [activeTab, setActiveTab] = useState<'charts' | 'table' | 'drilldown' | 'breakdown'>('charts');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [isCrawling, setIsCrawling] = useState<boolean>(false);
  const [crawlFeedback, setCrawlFeedback] = useState<string | null>(null);
  const [expandedIssueUrl, setExpandedIssueUrl] = useState<string | null>(null);

  // Parse historical publication behaviour from currentResult object or analyze
  const initialAnalysis: PublicationBehaviourAnalysis = 
    activeResult.publicationBehaviour || 
    analyzePublicationBehaviour(
      activeResult.journal, 
      activeResult.sources, 
      activeResult.cloneGuard, 
      activeResult.riskAnalysis
    );

  const [analysis, setAnalysis] = useState<PublicationBehaviourAnalysis>(initialAnalysis);

  const {
    historicalBaseline,
    currentPeriod,
    anomalyTier,
    flagLabels,
    explanations,
    yearlyData,
    summaryText,
    specialIssueBreakdown,
    delistedNotice,
    archiveAudit,
    allIssuesList,
    auditQuality
  } = analysis;

  const isAnomaly = anomalyTier !== 'NORMAL';
  const hasAuditedArticleCounts = analysis.dataProvenance === 'OBSERVED' && archiveAudit?.articleCountsVerified === true;
  const canShowPublicationCounts = hasAuditedArticleCounts ||
    analysis.dataProvenance === 'SYNTHETIC' ||
    analysis.dataProvenance === 'ESTIMATED';
  const hasYearlyRecords = yearlyData.length > 0;
  const archiveCoverageVerified = auditQuality?.status === 'COMPLETE' &&
    archiveAudit?.isRealTimeCrawl === true &&
    archiveAudit?.articleCountsVerified === true;

  // Filter issues for the currently selected drill-down year
  const issuesForSelectedYear: IssueDrillDownItem[] = (
    allIssuesList && allIssuesList.length > 0 
      ? allIssuesList.filter(iss => iss.year === selectedYear)
      : (yearlyData.find(y => y.year === selectedYear)?.issueList || [])
  );

  // Handle live re-scan of the journal archive
  const handleRescanArchive = async () => {
    setIsCrawling(true);
    setCrawlFeedback('Connecting to archive and scanning issue pages...');

    try {
      const archiveUrl = archiveAudit?.archiveUrl || activeResult.journal.website || 'https://aejournals.org/index.php/AEJ/issue/archive';
      const res = await fetch('/api/archive/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: archiveUrl })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.analysis) {
          setAnalysis(data.analysis);
          const coverage = data.analysis.archiveAudit;
          if (coverage?.sourceDataType !== 'LIVE' || !coverage.isRealTimeCrawl) {
            setCrawlFeedback('No live archive scan was completed; the returned data is a stored snapshot.');
          } else {
            setCrawlFeedback(`Live archive scan finished: ${coverage.issuesProcessed} issue pages processed, ${coverage.issuesFailed} failed.`);
          }
        } else {
          setCrawlFeedback('Archive scan failed: the server returned no historical analysis.');
        }
      } else {
        const errorBody = await res.json().catch(() => null);
        setCrawlFeedback(`Archive scan failed: ${errorBody?.error || 'the archive could not be analyzed.'}`);
      }
    } catch (error) {
      setCrawlFeedback(`Archive scan failed: ${error instanceof Error ? error.message : 'network error'}`);
    } finally {
      setIsCrawling(false);
      setTimeout(() => setCrawlFeedback(null), 5000);
    }
  };

  // Recharts Custom Tooltip for Bar Chart (Issues per Year)
  const IssuesCustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isSurge = data.issues >= historicalBaseline.avgIssuesPerYear * 2;
      const isElevated = data.issues > historicalBaseline.avgIssuesPerYear * 1.25;
      return (
        <div className="p-3 rounded-xl bg-slate-900 text-white text-xs shadow-xl border border-slate-700 space-y-1 select-none z-50">
          <div className="font-bold text-sm flex items-center justify-between gap-4">
            <span>Year {data.year}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
              isSurge ? 'bg-rose-500 text-white' : isElevated ? 'bg-amber-500 text-white' : 'bg-blue-500 text-white'
            }`}>
              {data.status}
            </span>
          </div>
          <div className="text-slate-300">
            Issues Published: <strong className="text-white font-mono text-sm">{data.issues}</strong>
            {data.specialIssues > 0 && (
              <span className="text-amber-400 text-[11px] block">
                ({data.regularIssues} Regular + {data.specialIssues} Special Issues)
              </span>
            )}
          </div>
          <div className="text-slate-300">
            Articles / Issue: <strong className="text-white font-mono">{canShowPublicationCounts ? data.papersPerIssue : 'unavailable'}</strong>
          </div>
          <div className="text-slate-400 text-[10px] pt-1.5 border-t border-slate-800">
            Historical Baseline: <strong className="text-slate-200">{historicalBaseline.avgIssuesPerYear} issues/yr</strong>
          </div>
        </div>
      );
    }
    return null;
  };

  // Recharts Custom Tooltip for Area Chart (Papers Published per Year)
  const PapersCustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="p-3 rounded-xl bg-slate-900 text-white text-xs shadow-xl border border-slate-700 space-y-1 select-none z-50">
          <div className="font-bold text-sm flex items-center justify-between gap-4">
            <span>Year {data.year}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
              data.status === 'Major Anomaly' ? 'bg-rose-500 text-white' : data.status === 'Significant Increase' ? 'bg-orange-500 text-white' : 'bg-emerald-500 text-white'
            }`}>
              {data.status}
            </span>
          </div>
          <div className="text-slate-300">
            Annual Research Volume: <strong className="text-emerald-400 font-mono text-sm">{data.papers.toLocaleString()}</strong> papers
          </div>
          <div className="text-slate-300">
            YoY Growth: <strong className={data.pctChangeFromPrevYear > 50 ? 'text-rose-400 font-mono' : 'text-slate-200 font-mono'}>
              {data.pctChangeFromPrevYear === 0 ? '—' : `${data.pctChangeFromPrevYear >= 0 ? '+' : ''}${data.pctChangeFromPrevYear}%`}
            </strong>
          </div>
          {data.notes && (
            <div className="text-amber-300 text-[10px] italic pt-0.5">
              • {data.notes}
            </div>
          )}
          <div className="text-slate-400 text-[10px] pt-1.5 border-t border-slate-800">
            Historical Baseline: <strong className="text-slate-200">{canShowPublicationCounts ? `${historicalBaseline.avgPapersPerYear.toLocaleString()} papers/yr` : 'unavailable'}</strong>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div 
      id="journal-behaviour-monitor"
      data-testid="journal-behaviour-monitor"
      className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-6 transition-colors"
    >
      
      {/* 1. Header & Status Badges */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 border border-indigo-200 dark:border-indigo-800">
              <Activity className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Journal Behaviour Monitor</span>
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Historical Volume &amp; Frequency Anomaly Detection
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            Journal Publication Behaviour / Volume Anomaly Monitor
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Audits the complete discovered timeline from the earliest accessible archive year through the latest record, counting issue-level articles and preserving evidence gaps.
          </p>
        </div>

        {/* Anomaly Badges */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
          {flagLabels.map((badge, idx) => (
            <span 
              key={idx}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs tracking-wide shadow-2xs flex items-center gap-1.5 ${
                badge.severity === 'critical'
                  ? 'bg-rose-600 text-white ring-2 ring-rose-200 dark:ring-rose-900'
                  : badge.severity === 'red'
                  ? 'bg-rose-500 text-white'
                  : badge.severity === 'orange'
                  ? 'bg-orange-500 text-white'
                  : 'bg-amber-500 text-white'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{analysis.dataProvenance === 'SYNTHETIC' ? `Demo only: ${badge.label}` : badge.label}</span>
            </span>
          ))}

          {!isAnomaly && archiveCoverageVerified && archiveAudit?.issuesProcessed === archiveAudit?.issuesDetected && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs">
              <ShieldCheck className="w-4 h-4" />
              <span>Publication Volume Consistent With Baseline</span>
            </span>
          )}
        </div>
      </div>

      {/* 2. Archive Completeness Check Banner */}
      <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wider uppercase flex items-center gap-1 ${
              archiveCoverageVerified ? 'bg-blue-600' : 'bg-amber-600'
            }`}>
              <CheckCircle2 className="w-3 h-3 text-white" />
              <span>{archiveCoverageVerified ? 'Archive Coverage Verified' : analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic Demo Data' : archiveAudit?.sourceDataType === 'SNAPSHOT' ? 'Stored Snapshot · Unverified' : 'Archive Coverage Unverified'}</span>
            </span>
            {analysis.dataProvenance !== 'OBSERVED' && (
              <span className="text-[10px] text-amber-200 font-semibold">
                {analysis.dataProvenance === 'SYNTHETIC'
                  ? 'Synthetic demonstration values; not observed archive evidence.'
                  : analysis.dataProvenance === 'ESTIMATED'
                    ? 'OpenAlex annual counts; issue frequency is estimated.'
                    : analysis.dataProvenance === 'SNAPSHOT'
                      ? 'Stored snapshot; not a live audit.'
                      : 'No authoritative publication counts available.'}
              </span>
            )}
            <span className="text-xs text-slate-300 font-mono">
              <strong>{archiveAudit?.issuesDetected ?? yearlyData.reduce((total, row) => total + row.issues, 0)}</strong> {archiveAudit?.sourceDataType === 'SNAPSHOT' ? 'issue records in snapshot' : archiveAudit?.isRealTimeCrawl ? 'issue pages detected' : 'issues represented'}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-emerald-400 font-mono">
              <strong>{archiveAudit?.issuesProcessed ?? yearlyData.reduce((total, row) => total + row.issues, 0)}</strong> {archiveAudit?.isRealTimeCrawl ? 'issue pages processed' : 'issue records retained'}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-purple-300 font-mono">
              {hasAuditedArticleCounts
                ? <><strong>{archiveAudit?.totalArticlesCounted?.toLocaleString() ?? 0}</strong> articles counted</>
                : archiveAudit?.sourceDataType === 'SNAPSHOT' && (archiveAudit.totalArticlesCounted ?? 0) > 0
                  ? <><strong>{archiveAudit.totalArticlesCounted.toLocaleString()}</strong> article counts recorded (unverified)</>
                  : analysis.dataProvenance === 'SYNTHETIC'
                    ? 'Synthetic publication counts'
                    : analysis.dataProvenance === 'ESTIMATED'
                      ? 'Estimated issue frequency'
                      : 'Article counts unavailable'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {archiveAudit?.statusMessage || 'No archive crawl has been completed for this journal.'}
          </p>
          <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
            <span className="rounded-full bg-white/10 px-2 py-1 text-slate-200">
              {auditQuality?.earliestYear ?? '—'}–{auditQuality?.latestYear ?? '—'} {archiveAudit?.isRealTimeCrawl ? 'audited' : 'represented'}
            </span>
            <span className={`rounded-full px-2 py-1 ${
              auditQuality?.status === 'COMPLETE'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}>
              {auditQuality?.status || 'UNVERIFIED'} · {auditQuality?.confidence ?? 0}% confidence
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {archiveAudit?.archiveUrl && (
            <a
              href={archiveAudit.archiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
            >
              <span>View Live Archive</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          )}
          <button
            onClick={handleRescanArchive}
            disabled={isCrawling}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCrawling ? 'animate-spin' : ''}`} />
            <span>{isCrawling ? 'Crawling Archive...' : 'Re-scan Archive'}</span>
          </button>
        </div>
      </div>

      {(auditQuality?.status !== 'COMPLETE' || !hasAuditedArticleCounts) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-center gap-2 font-bold">
            <Info className="h-4 w-4" />
            {analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic profile — not observed evidence' : analysis.dataProvenance === 'UNAVAILABLE' ? 'Publication counts unavailable' : 'Historical audit is incomplete'}
          </div>
          <p className="mt-1 leading-relaxed">
            {analysis.dataProvenance === 'SYNTHETIC'
              ? 'The displayed publication profile is synthetic demonstration data and must not be interpreted as a journal archive audit.'
              : 'Missing years, unverified article counts, or inaccessible issue pages are shown as data gaps rather than verified publication output.'}
          </p>
          {auditQuality?.dataGaps && auditQuality.dataGaps.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {auditQuality.dataGaps.map((gap) => <li key={gap}>{gap}</li>)}
            </ul>
          )}
        </div>
      )}

      {crawlFeedback && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{crawlFeedback}</span>
        </div>
      )}

      {/* 3. Granular Red-Flag Explanations */}
      {explanations.length > 0 && (
        <div className="space-y-3">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Red-Flag Explanations &amp; Deviations from Baseline
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {explanations.map((exp, idx) => (
              <div 
                key={idx}
                className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 space-y-2 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{exp.title}</span>
                  </span>
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100">
                    +{exp.percentageChange}%
                  </span>
                </div>
                <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                  {exp.description}
                </p>
                <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-amber-200/60 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 font-mono">
                  <span>Historical: {exp.historicalBaselineText}</span>
                  <span>Current: <strong>{exp.currentValueText}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Metric Comparison Cards (Baseline vs Current) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Metric 1: Issues Per Year */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Issues Per Year</span>
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
              currentPeriod.pctIncreaseIssues > 50 
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200' 
                : currentPeriod.pctIncreaseIssues > 20
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
            }`}>
              {hasYearlyRecords ? (currentPeriod.pctIncreaseIssues >= 0 ? `+${currentPeriod.pctIncreaseIssues}%` : `${currentPeriod.pctIncreaseIssues}%`) : '—'}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {hasYearlyRecords ? currentPeriod.issues : '—'}
              </span>
              <span className="text-xs text-slate-500 ml-1">in {currentPeriod.year}</span>
            </div>
            <div className="text-right text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Historical Avg</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {hasYearlyRecords ? `${historicalBaseline.avgIssuesPerYear} issues/yr` : '—'}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
            <span>Baseline: {historicalBaseline.baselineYears}</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {hasYearlyRecords ? (currentPeriod.issues > historicalBaseline.avgIssuesPerYear ? `+${currentPeriod.issues - historicalBaseline.avgIssuesPerYear} issues` : 'Normal') : 'Unavailable'}
            </span>
          </div>
        </div>

        {/* Metric 2: Papers Per Issue */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-purple-600" />
              <span>Papers Per Issue</span>
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
              currentPeriod.pctIncreasePapersPerIssue > 50 
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200' 
                : currentPeriod.pctIncreasePapersPerIssue > 20
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
            }`}>
              {canShowPublicationCounts ? (currentPeriod.pctIncreasePapersPerIssue >= 0 ? `+${currentPeriod.pctIncreasePapersPerIssue}%` : `${currentPeriod.pctIncreasePapersPerIssue}%`) : '—'}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {canShowPublicationCounts ? currentPeriod.papersPerIssue : '—'}
              </span>
              <span className="text-xs text-slate-500 ml-1">papers/issue</span>
            </div>
            <div className="text-right text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Historical Avg</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {canShowPublicationCounts ? `${historicalBaseline.avgPapersPerIssue} papers/issue` : '—'}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
            {hasAuditedArticleCounts ? 'Average research papers per issue' : analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic demo values; not an audited journal record' : analysis.dataProvenance === 'ESTIMATED' ? 'Annual works observed; issue-level values estimated' : 'Article counts unavailable or unverified'}
          </div>
        </div>

        {/* Metric 3: Total Annual Publications */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Total Papers Per Year</span>
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
              currentPeriod.pctIncreaseTotalPapers > 75 
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200' 
                : currentPeriod.pctIncreaseTotalPapers > 25
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
            }`}>
              {canShowPublicationCounts ? (currentPeriod.pctIncreaseTotalPapers >= 0 ? `+${currentPeriod.pctIncreaseTotalPapers}%` : `${currentPeriod.pctIncreaseTotalPapers}%`) : '—'}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {canShowPublicationCounts ? currentPeriod.papers.toLocaleString() : '—'}
              </span>
              <span className="text-xs text-slate-500 ml-1">{canShowPublicationCounts ? `papers in ${currentPeriod.year}` : 'unavailable'}</span>
            </div>
            <div className="text-right text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Historical Avg</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {canShowPublicationCounts ? `${historicalBaseline.avgPapersPerYear.toLocaleString()} papers/yr` : '—'}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
            {hasAuditedArticleCounts ? 'Total annual scientific output' : analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic demo values; not an audited journal record' : analysis.dataProvenance === 'ESTIMATED' ? 'Annual works observed; issue-level values estimated' : 'Article counts unavailable or unverified'}
          </div>
        </div>

      </div>

      {/* 5. Navigation Tab Selector */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('charts')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'charts'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Visual Trend Graphs</span>
          </button>

          <button
            onClick={() => setActiveTab('table')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'table'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Year-by-Year Comparison Table</span>
          </button>

          <button
            onClick={() => setActiveTab('drilldown')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'drilldown'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Issue-Level Audit (Data Transparency)</span>
          </button>

          <button
            onClick={() => setActiveTab('breakdown')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'breakdown'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Issue Typology ({specialIssueBreakdown.specialIssuePercentage}% Special)</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-400 hidden sm:inline">
          Archive Timeline: {yearlyData[0]?.year} – {yearlyData[yearlyData.length - 1]?.year}
        </span>
      </div>

      {/* 6. TAB A: Visual Trends (Recharts Bar Chart for Issues & Area Chart for Papers) */}
      {activeTab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          
          {/* Chart 1: Recharts Bar Chart showing Issues per Year */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                  <span>{analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic Demo Issues per Year' : 'Issues per Year (Bar Chart)'}</span>
                </h4>
                <span className="text-[11px] text-slate-500">{analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic demonstration data; not observed archive evidence' : archiveAudit?.isRealTimeCrawl ? 'Observed archive issues per year' : 'Issue records represented by available data'}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <span className="w-3 h-2 bg-blue-500 rounded-2xs inline-block" /> Annual Issues
                </span>
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <span className="w-3 h-0.5 border-t border-dashed border-rose-500 inline-block" /> Baseline ({historicalBaseline.avgIssuesPerYear})
                </span>
              </div>
            </div>

            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyData} margin={{ top: 14, right: 14, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} vertical={false} />
                  <XAxis 
                    dataKey="year" 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false} 
                  />
                  <YAxis 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    axisLine={false}
                    tickLine={false} 
                    domain={[0, (dataMax: number) => Math.max(dataMax + 2, Math.ceil(historicalBaseline.avgIssuesPerYear * 1.5))]}
                  />
                  <RechartsTooltip content={<IssuesCustomTooltip />} />
                  <ReferenceLine 
                    y={historicalBaseline.avgIssuesPerYear} 
                    stroke="#ef4444" 
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{ 
                      value: `Baseline: ${historicalBaseline.avgIssuesPerYear}/yr`, 
                      fill: '#ef4444', 
                      fontSize: 10,
                      position: 'top',
                      fontWeight: 700
                    }} 
                  />
                  <Bar dataKey="issues" radius={[6, 6, 0, 0]}>
                    {yearlyData.map((entry, index) => {
                      const isSurge = entry.issues >= historicalBaseline.avgIssuesPerYear * 2;
                      const isElevated = entry.issues > historicalBaseline.avgIssuesPerYear * 1.25;
                      return (
                        <Cell 
                          key={`cell-issue-${index}`} 
                          fill={isSurge ? '#ef4444' : isElevated ? '#f59e0b' : '#3b82f6'} 
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              {hasYearlyRecords
                ? <>Historical baseline: <strong className="text-slate-800 dark:text-slate-200">{historicalBaseline.avgIssuesPerYear} issues/yr</strong> · Current ({currentPeriod.year}): <strong className="text-slate-800 dark:text-slate-200">{currentPeriod.issues} issues</strong> ({currentPeriod.pctIncreaseIssues >= 0 ? `+${currentPeriod.pctIncreaseIssues}%` : `${currentPeriod.pctIncreaseIssues}%`})</>
                : 'No issue-frequency history is available.'}
            </p>
          </div>

          {/* Chart 2: Separate Recharts Area Chart for Papers Published per Year */}
          {canShowPublicationCounts ? (
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  <span>{analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic Demo Volume per Year' : analysis.dataProvenance === 'ESTIMATED' ? 'Estimated Issue Volume per Year' : 'Papers Published per Year (Area Chart)'}</span>
                </h4>
                <span className="text-[11px] text-slate-500">{hasAuditedArticleCounts ? 'Actual counted scientific research papers' : analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic demonstration data; not observed archive evidence' : 'OpenAlex annual counts; issue frequency estimated'}</span>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <span className="w-3 h-2 bg-emerald-500 rounded-2xs inline-block" /> Annual Volume
                </span>
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <span className="w-3 h-0.5 border-t border-dashed border-rose-500 inline-block" /> Baseline ({historicalBaseline.avgPapersPerYear})
                </span>
              </div>
            </div>

            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={yearlyData} margin={{ top: 14, right: 14, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="papersVolumeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isAnomaly ? '#f43f5e' : '#10b981'} stopOpacity={0.45} />
                      <stop offset="95%" stopColor={isAnomaly ? '#f43f5e' : '#10b981'} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} vertical={false} />
                  <XAxis 
                    dataKey="year" 
                    tick={{ fontSize: 11, fill: '#64748b' }} 
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false} 
                  />
                  <YAxis 
                    tick={{ fontSize: 10, fill: '#64748b' }} 
                    axisLine={false}
                    tickLine={false} 
                    tickFormatter={(val: number) => val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`}
                    domain={[0, (dataMax: number) => Math.max(dataMax * 1.15, Math.ceil(historicalBaseline.avgPapersPerYear * 1.35))]}
                  />
                  <RechartsTooltip content={<PapersCustomTooltip />} />
                  <ReferenceLine 
                    y={historicalBaseline.avgPapersPerYear} 
                    stroke="#ef4444" 
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{ 
                      value: `Baseline: ${historicalBaseline.avgPapersPerYear >= 1000 ? `${(historicalBaseline.avgPapersPerYear/1000).toFixed(1)}k` : historicalBaseline.avgPapersPerYear}/yr`, 
                      fill: '#ef4444', 
                      fontSize: 10,
                      position: 'top',
                      fontWeight: 700
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="papers" 
                    stroke={isAnomaly ? '#e11d48' : '#059669'} 
                    strokeWidth={2.5}
                    fillOpacity={1} 
                    fill="url(#papersVolumeGradient)"
                    dot={{ r: 4, fill: isAnomaly ? '#e11d48' : '#059669', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6, stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              {canShowPublicationCounts
                ? <>Historical baseline: <strong className="text-slate-800 dark:text-slate-200">{historicalBaseline.avgPapersPerYear} papers/yr</strong> · Current: <strong className="text-slate-800 dark:text-slate-200">{currentPeriod.papers.toLocaleString()} papers</strong> ({currentPeriod.pctIncreaseTotalPapers >= 0 ? `+${currentPeriod.pctIncreaseTotalPapers}%` : `${currentPeriod.pctIncreaseTotalPapers}%`})</>
                : 'Annual article-count trend unavailable; stored counts are not verified.'}
            </p>
          </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-500">
              Annual article-count chart is unavailable because the stored article totals have not been verified.
            </div>
          )}

        </div>
      )}

      {/* 7. TAB B: Year-by-Year Comparison Table */}
      {activeTab === 'table' && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Historical archive comparison: issue and volume counts are taken from every detected archive record. Any year-on-year change is reviewed before a journal is considered consistent.
          </p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4 text-right">Issues</th>
                <th className="py-3 px-4 text-right">Regular</th>
                <th className="py-3 px-4 text-right">Volumes</th>
                <th className="py-3 px-4 text-right">Special (S)</th>
                <th className="py-3 px-4 text-right">Papers</th>
                <th className="py-3 px-4 text-right">Papers / Issue</th>
                <th className="py-3 px-4 text-right">Issue YoY Change</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Auditable Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-xs">
              {yearlyData.map((row) => (
                <tr 
                  key={row.year} 
                  className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                    row.year === currentPeriod.year ? 'bg-blue-50/40 dark:bg-blue-950/20 font-bold' : ''
                  }`}
                >
                  <td className="py-3 px-4 text-slate-900 dark:text-slate-100 font-sans font-bold flex items-center gap-1.5">
                    <span>{row.year}</span>
                    {row.year === currentPeriod.year && (
                      <span className="text-[10px] font-sans px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    {row.issues}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-400">
                    {row.regularIssues}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-400">
                    {row.volumeCount ?? '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-amber-600 dark:text-amber-400 font-bold">
                    {row.specialIssues > 0 ? `${row.specialIssues}S` : '0'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-900 dark:text-slate-100 font-bold">
                    {canShowPublicationCounts ? row.papers.toLocaleString() : '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    {canShowPublicationCounts ? row.papersPerIssue : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {(row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear) === 0 ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span className={(row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear) > 50 || (row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear) < -25 ? 'text-rose-600 font-bold' : (row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear) > 20 ? 'text-amber-600' : 'text-slate-600 dark:text-slate-400'}>
                        {(row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear) >= 0 ? `+${row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear}%` : `${row.issuePctChangeFromPrevYear ?? row.pctChangeFromPrevYear}%`}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-sans">
                    <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                      row.status === 'Major Anomaly'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                        : row.status === 'Significant Increase'
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200'
                        : row.status === 'Moderate Increase'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                        : row.status === 'Decline'
                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-sans">
                    <button
                      onClick={() => {
                        setSelectedYear(row.year);
                        setActiveTab('drilldown');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ListOrdered className="w-3 h-3" />
                      <span>Audit {row.issues} Issues</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* 8. TAB C: Issue-Level Audit & Data Transparency (Requirement #17) */}
      {activeTab === 'drilldown' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                  Data Transparency: Issue-Level Audit
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs font-bold">
                  Year {selectedYear}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 pt-0.5">
                {archiveAudit?.isRealTimeCrawl
                  ? 'Issue pages were opened directly on the journal website to count published research papers and exclude non-article elements.'
                  : 'This is a retained issue inventory; article counts are unverified and are not represented as zero.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold">Select Year:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer shadow-2xs"
              >
                {yearlyData.map((yr) => (
                  <option key={yr.year} value={yr.year}>
                    {yr.year} ({yr.issues} Issues{canShowPublicationCounts ? ` · ${yr.papers} Papers` : ''})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Drilldown Table for Selected Year */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Issue Designation</th>
                  <th className="py-3 px-4 text-center">Issue Type</th>
                  <th className="py-3 px-4 text-right">{hasAuditedArticleCounts ? 'Counted Articles' : 'Article Count Status'}</th>
                  <th className="py-3 px-4">Source Archive Page</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {issuesForSelectedYear.length > 0 ? (
                  issuesForSelectedYear.map((iss, idx) => (
                    <React.Fragment key={iss.url || idx}>
                      <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>{iss.issueTitle}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md font-bold text-[11px] ${
                            iss.issueType === 'Special'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                              : iss.issueType === 'Supplement'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
                          }`}>
                            {iss.issueType === 'Special' ? 'Special Issue (S)' : iss.issueType}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                          <span className="text-sm text-emerald-600 dark:text-emerald-400">
                            {hasAuditedArticleCounts || analysis.dataProvenance === 'SYNTHETIC' ? iss.articlesCount : 'Unverified'}
                          </span> {hasAuditedArticleCounts ? 'articles' : analysis.dataProvenance === 'SYNTHETIC' ? 'synthetic' : ''}
                        </td>
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px] truncate max-w-xs">
                          {iss.url}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <a
                            href={iss.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                          >
                            <span>Open Issue</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        </td>
                      </tr>
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      No individual issue records found for year {selectedYear}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>
              Year {selectedYear} Total: <strong>{issuesForSelectedYear.length} Issues</strong> published.
            </span>
            <span>
              {hasAuditedArticleCounts
                ? <>Articles Sum: <strong>{issuesForSelectedYear.reduce((acc, i) => acc + i.articlesCount, 0)} scholarly papers</strong> (excluding editorials and cover pages).</>
                : 'Article total unavailable; issue-level counts have not been verified.'}
            </span>
          </div>
        </div>
      )}

      {/* 9. TAB D: Issue Typology & Special Issues Breakdown */}
      {activeTab === 'breakdown' && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/90 dark:border-slate-700 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Issue Typology &amp; Special Issue Distribution</span>
              </h4>
              <p className="text-[11px] text-slate-500">
                Distinguishes between regular scheduled issues, special issues (1S–8S), supplements, and online-first editions.
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
              specialIssueBreakdown.hasHighSpecialIssueRatio
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border border-amber-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
            }`}>
              {specialIssueBreakdown.specialIssuePercentage}% Special Issues Ratio
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-semibold">Regular Issues</span>
              <span className="text-xl font-black text-slate-800 dark:text-slate-200">
                {specialIssueBreakdown.regularIssuesCount}
              </span>
              <span className="text-[10px] text-slate-500 block">Scheduled editorial</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-semibold">Special Issues</span>
              <span className={`text-xl font-black ${specialIssueBreakdown.hasHighSpecialIssueRatio ? 'text-amber-600' : 'text-slate-800 dark:text-slate-200'}`}>
                {specialIssueBreakdown.specialIssuesCount}
              </span>
              <span className="text-[10px] text-slate-500 block">Guest-edited thematic (S/SI)</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-semibold">Supplements</span>
              <span className="text-xl font-black text-slate-800 dark:text-slate-200">
                {specialIssueBreakdown.supplementsCount}
              </span>
              <span className="text-[10px] text-slate-500 block">Conference / Proceedings</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-semibold">Continuous Pub</span>
              <span className="text-xl font-black text-emerald-600">
                Active
              </span>
              <span className="text-[10px] text-slate-500 block">Article-by-article</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/70 text-xs text-blue-900 dark:text-blue-200 leading-relaxed flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block">Academic Distinction Rule:</strong>
              Legitimate special issues and formally announced frequency expansions do not constitute predatory malpractice when accompanied by rigorous, independent peer-review and transparent guest-editor appointments.
            </div>
          </div>
        </div>
      )}

      {/* 10. Concise Summary Box */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 space-y-1.5">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
          Journal Publication Behaviour Summary
        </span>
        <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
          {summaryText}
        </p>
      </div>

      {/* 11. Important Interpretation Rule Banner */}
      {isAnomaly && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700/80 text-amber-950 dark:text-amber-200 space-y-2 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <h4 className="text-sm font-extrabold uppercase tracking-wide">
              {analysis.dataProvenance === 'SYNTHETIC' ? 'Synthetic Demo Alert — Not a Journal Finding' : 'Researcher Attention Required'}
            </h4>
          </div>
          <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200/95 leading-relaxed font-medium">
            The journal&apos;s current publication behaviour differs substantially from its historical publication pattern. Researchers should verify whether the increase is due to an officially announced change in publication frequency, special issues, supplements, or another legitimate publishing-policy change.
          </p>
        </div>
      )}

      {/* 12. Authoritative Indexing Discontinuation Notice */}
      {delistedNotice && delistedNotice.isDelisted && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200 text-xs space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[10px] uppercase">
              CONFIRMED INDEXING ACTION
            </span>
            <span className="font-bold text-sm">
              Authoritative Delisting Evidence Record
            </span>
          </div>
          <p className="text-rose-900 dark:text-rose-200 leading-relaxed">
            {delistedNotice.reason}
          </p>
          <div className="flex items-center gap-2 pt-1 font-mono text-[11px] text-rose-800 dark:text-rose-300">
            <span>Delisted From: <strong>{delistedNotice.delistedFrom?.join(', ')}</strong></span>
            <span>· Verified in Shodh Setu AI Delisted Registry</span>
          </div>
        </div>
      )}

    </div>
  );
};
