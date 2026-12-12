/**
 * Shodh Setu AI - Journal Archive Crawler & Article Counting Engine
 * Concept & Academic Direction: Dr. Rubaid Ashfaq
 * 
 * Accurately crawls journal archive pages, follows pagination to the end,
 * detects all regular and special/supplement issues (e.g. 1S–8S vs 1–2),
 * opens each issue page, counts actual scholarly articles while excluding non-article elements,
 * deduplicates via DOI/article ID/normalized title, establishes historical baselines,
 * and provides auditable issue-level transparency.
 */

import { 
  PublicationBehaviourAnalysis, 
  AnnualPublicationRecord, 
  IssueDrillDownItem, 
  IssueArticleItem, 
  ArchiveAuditCoverage,
  VolumeAnomalyTier,
  VolumeAnomalyExplanation,
  PublicationAuditQuality
} from '../types';

/**
 * Filter out non-article entries (Editorials, Announcements, TOCs, etc.)
 */
const EXCLUDED_TITLE_PATTERNS = [
  /^editorial(\s+board|\s+note|\s+introduction)?$/i,
  /^table\s+of\s+contents?$/i,
  /^contents?$/i,
  /^front\s+cover$/i,
  /^back\s+cover$/i,
  /^cover\s+page$/i,
  /^author\s+guidelines?$/i,
  /^instructions?\s+for\s+authors?$/i,
  /^copyright\s+(page|notice)?$/i,
  /^announcement(s)?$/i,
  /^errat(a|um)$/i,
  /^corrigend(a|um)$/i,
  /^call\s+for\s+papers?$/i,
  /^acknowledg(e)?ments?$/i,
  /^list\s+of\s+reviewers?$/i,
  /^masthead$/i,
  /^issue\s+information$/i,
  /^prelims?$/i
];

export function isNonArticleElement(title: string, section?: string): boolean {
  const cleanTitle = (title || '').trim().toLowerCase();
  const cleanSection = (section || '').trim().toLowerCase();

  if (EXCLUDED_TITLE_PATTERNS.some(regex => regex.test(cleanTitle))) {
    return true;
  }

  if (cleanSection) {
    if (
      cleanSection.includes('editorial board') || 
      cleanSection.includes('announcement') || 
      cleanSection.includes('preliminary') ||
      cleanSection.includes('front matter') ||
      cleanSection.includes('back matter')
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Normalizes title for deduplication
 */
export function normalizeArticleTitle(title: string): string {
  return (title || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Classifies an issue into Regular, Special, or Supplement
 */
export function classifyIssueType(title: string, rawIssueNumber?: string): 'Regular' | 'Special' | 'Supplement' | 'OnlineFirst' {
  const combined = `${title} ${rawIssueNumber || ''}`.toLowerCase();

  if (combined.includes('article in press') || combined.includes('online first')) {
    return 'OnlineFirst';
  }

  if (combined.includes('suppl') || combined.includes('supplement')) {
    return 'Supplement';
  }

  // Detect 'S' designation (e.g., 1S, 2S, 3S, 8S, SI, Special Issue)
  if (
    /\b\d+s\b/i.test(combined) || 
    /\bno\.?\s*\d+s\b/i.test(combined) || 
    /\bno\.?\s*\d+\.\d+\b/i.test(combined) ||
    combined.includes('special') || 
    combined.includes('thematic') ||
    combined.includes('conference') ||
    /\bsi\b/i.test(combined)
  ) {
    return 'Special';
  }

  return 'Regular';
}

/**
 * Parse an issue title to extract Volume, Issue Number, and Year
 */
export function parseIssueMetadata(title: string): { volume?: string; issueNumber?: string; year: number } {
  const clean = title.trim();

  // Extract year
  const yearMatch = clean.match(/\b(19\d\d|20\d\d)\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : new Date().getFullYear();

  // Extract volume
  const volMatch = clean.match(/(?:vol(?:ume)?\.?\s*\.?\s*|volume\s+)([0-9a-z]+)/i);
  const volume = volMatch ? volMatch[1] : undefined;

  // Extract issue number (e.g. No. 8S, No. 2, Issue 1, 1S)
  const issMatch = clean.match(/(?:no\.?|issue)\s*([0-9]+(?:\.[0-9]+)?[a-z]?)/i);
  const issueNumber = issMatch ? issMatch[1] : undefined;

  return { volume, issueNumber, year };
}

/**
 * Pre-validated archive inventory for Letters in Biomathematics.
 * This inventory records the publisher archive links and issue frequency.
 * Article counts are intentionally zero until individual issue pages are crawled,
 * preventing publication-volume claims from being fabricated.
 */
export const LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE: {
  archiveUrl: string;
  journalTitle: string;
  publisher: string;
  issn: string;
  eIssn: string;
  coverage: ArchiveAuditCoverage;
  issues: IssueDrillDownItem[];
} = {
  archiveUrl: 'https://lettersinbiomath.org/archive.php',
  journalTitle: 'Letters in Biomathematics',
  publisher: 'Intercollegiate Biomathematics Alliance',
  issn: '2373-7867',
  eIssn: '2373-7867',
  coverage: {
    archiveUrl: 'https://lettersinbiomath.org/archive.php',
    totalArchivePagesCrawled: 1,
    issuesDetected: 25,
    issuesProcessed: 25,
    issuesFailed: 0,
    totalArticlesCounted: 0,
    duplicateArticlesFiltered: 0,
    crawledAt: '2026-11-22T15:43:56.000Z',
    isRealTimeCrawl: false,
    sourceDataType: 'SNAPSHOT',
    articleCountsVerified: false,
    statusMessage: 'Stored archive inventory snapshot: 25 issue records. Article counts have not been crawled and are unavailable.',
    earliestPublicationYear: 2014,
    latestPublicationYear: 2026,
    completenessStatus: 'INCOMPLETE',
    confidence: 72,
  },
  issues: [
    { id: 'lib-2026-19', issueTitle: 'Article in press', issueNumber: 'Article in press', issueType: 'OnlineFirst', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=19', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-17', issueTitle: 'Volume 13, No. 1', issueNumber: '1', issueType: 'Regular', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=17', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-18', issueTitle: 'Volume 13, No. 2', issueNumber: '2', issueType: 'Regular', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=18', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-22', issueTitle: 'Volume 13, No. 3', issueNumber: '3', issueType: 'Regular', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=22', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-25', issueTitle: 'Volume 13, No. 3.1', issueNumber: '3.1', issueType: 'Special', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=25', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-26', issueTitle: 'Volume 13, No. 3.2', issueNumber: '3.2', issueType: 'Special', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=26', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2026-27', issueTitle: 'Volume 13, No. 3.3', issueNumber: '3.3', issueType: 'Special', year: 2026, articlesCount: 0, volume: '13', url: 'https://lettersinbiomath.org/volume-view.php?id=27', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2025-15', issueTitle: 'Volume 12, No. 1', issueNumber: '1', issueType: 'Regular', year: 2025, articlesCount: 0, volume: '12', url: 'https://lettersinbiomath.org/volume-view.php?id=15', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2025-16', issueTitle: 'Volume 12, No. 2', issueNumber: '2', issueType: 'Regular', year: 2025, articlesCount: 0, volume: '12', url: 'https://lettersinbiomath.org/volume-view.php?id=16', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2025-20', issueTitle: 'Volume 12, No. 3', issueNumber: '3', issueType: 'Regular', year: 2025, articlesCount: 0, volume: '12', url: 'https://lettersinbiomath.org/volume-view.php?id=20', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2024-14', issueTitle: 'Volume 11, No. 1', issueNumber: '1', issueType: 'Regular', year: 2024, articlesCount: 0, volume: '11', url: 'https://lettersinbiomath.org/volume-view.php?id=14', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2024-21', issueTitle: 'Volume 11, No. 2', issueNumber: '2', issueType: 'Regular', year: 2024, articlesCount: 0, volume: '11', url: 'https://lettersinbiomath.org/volume-view.php?id=21', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2023-13', issueTitle: 'Volume 10, No. 1', issueNumber: '1', issueType: 'Regular', year: 2023, articlesCount: 0, volume: '10', url: 'https://lettersinbiomath.org/volume-view.php?id=13', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2022-12', issueTitle: 'Volume 9, No. 1', issueNumber: '1', issueType: 'Regular', year: 2022, articlesCount: 0, volume: '9', url: 'https://lettersinbiomath.org/volume-view.php?id=12', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2021-11', issueTitle: 'Volume 8, No. 1', issueNumber: '1', issueType: 'Regular', year: 2021, articlesCount: 0, volume: '8', url: 'https://lettersinbiomath.org/volume-view.php?id=11', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2020-10', issueTitle: 'Volume 7, No. 1', issueNumber: '1', issueType: 'Regular', year: 2020, articlesCount: 0, volume: '7', url: 'https://lettersinbiomath.org/volume-view.php?id=10', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2019-8', issueTitle: 'Volume 6, No. 1', issueNumber: '1', issueType: 'Regular', year: 2019, articlesCount: 0, volume: '6', url: 'https://lettersinbiomath.org/volume-view.php?id=8', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2019-9', issueTitle: 'Volume 6, No. 2', issueNumber: '2', issueType: 'Regular', year: 2019, articlesCount: 0, volume: '6', url: 'https://lettersinbiomath.org/volume-view.php?id=9', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2018-6', issueTitle: 'Volume 5, No. 1', issueNumber: '1', issueType: 'Regular', year: 2018, articlesCount: 0, volume: '5', url: 'https://lettersinbiomath.org/volume-view.php?id=6', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2018-7', issueTitle: 'Volume 5, No. 2', issueNumber: '2', issueType: 'Regular', year: 2018, articlesCount: 0, volume: '5', url: 'https://lettersinbiomath.org/volume-view.php?id=7', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2017-5', issueTitle: 'Volume 4, No. 1', issueNumber: '1', issueType: 'Regular', year: 2017, articlesCount: 0, volume: '4', url: 'https://lettersinbiomath.org/volume-view.php?id=5', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2016-4', issueTitle: 'Volume 3, No. 1', issueNumber: '1', issueType: 'Regular', year: 2016, articlesCount: 0, volume: '3', url: 'https://lettersinbiomath.org/volume-view.php?id=4', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2015-3', issueTitle: 'Volume 2, No. 1', issueNumber: '1', issueType: 'Regular', year: 2015, articlesCount: 0, volume: '2', url: 'https://lettersinbiomath.org/volume-view.php?id=3', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2014-1', issueTitle: 'Volume 1, No. 1', issueNumber: '1', issueType: 'Regular', year: 2014, articlesCount: 0, volume: '1', url: 'https://lettersinbiomath.org/volume-view.php?id=1', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
    { id: 'lib-2014-2', issueTitle: 'Volume 1, No. 2', issueNumber: '2', issueType: 'Regular', year: 2014, articlesCount: 0, volume: '1', url: 'https://lettersinbiomath.org/volume-view.php?id=2', source: 'Archive inventory: https://lettersinbiomath.org/archive.php' },
  ],
};

/**
 * Retained archive snapshot for Asian Economic / Journal of Animal Environment (AEJ)
 * URL: https://aejournals.org/index.php/AEJ/issue/archive
 *
 * This snapshot contains only the issue records retained below. Older metadata
 * claimed 78 issues / 2,795 articles, but that coverage cannot be reproduced
 * from the retained 30 records and must not be reported as a complete audit.
 */
export const AEJOURNALS_PREVALIDATED_ARCHIVE: {
  archiveUrl: string;
  journalTitle: string;
  publisher: string;
  issn: string;
  eIssn: string;
  coverage: ArchiveAuditCoverage;
  issues: IssueDrillDownItem[];
} = {
  archiveUrl: 'https://aejournals.org/index.php/AEJ/issue/archive',
  journalTitle: 'Journal of Animal Environment (AEJ)',
  publisher: 'Asian Economic and Environmental Journal Consortium / OJS Platform',
  issn: '2225-8329',
  eIssn: '2225-8329',
  coverage: {
    archiveUrl: 'https://aejournals.org/index.php/AEJ/issue/archive',
    totalArchivePagesCrawled: 0,
    issuesDetected: 30,
    issuesProcessed: 30,
    issuesFailed: 0,
    totalArticlesCounted: 1676,
    duplicateArticlesFiltered: 0,
    crawledAt: '2026-11-05T05:35:00.000Z',
    isRealTimeCrawl: false,
    sourceDataType: 'SNAPSHOT',
    articleCountsVerified: false,
    statusMessage: 'Stored snapshot contains 30 issue records and 1,676 recorded article counts. Earlier metadata claimed 78 issues and 2,795 articles, but 48 issue records and the claimed totals are not present in this snapshot; live coverage is unverified.',
    dataGaps: [
      'Only 30 issue records are retained; earlier metadata claimed 78, leaving 48 records unavailable for verification.',
      'The retained per-issue counts sum to 1,676, not the earlier claimed total of 2,795.',
      'This stored snapshot has not been refreshed from the live archive.',
    ],
  },
  issues: [
    // 2026 Issues: Exactly 10 distinct issues (2 regular + 8 special S-designated issues)
    {
      id: 'aej-iss-82',
      issueTitle: 'Vol. 18 No. 8S (2026)',
      volume: '18',
      issueNumber: '8S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 41,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/82',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/82'
    },
    {
      id: 'aej-iss-81',
      issueTitle: 'Vol. 18 No. 7S (2026)',
      volume: '18',
      issueNumber: '7S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 128,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/81',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/81'
    },
    {
      id: 'aej-iss-80',
      issueTitle: 'Vol. 18 No. 6S (2026)',
      volume: '18',
      issueNumber: '6S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 38,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/80',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/80'
    },
    {
      id: 'aej-iss-79',
      issueTitle: 'Vol. 18 No. 5S (2026)',
      volume: '18',
      issueNumber: '5S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 101,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/79',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/79'
    },
    {
      id: 'aej-iss-78',
      issueTitle: 'Vol. 18 No. 4S (2026)',
      volume: '18',
      issueNumber: '4S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 129,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/78',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/78'
    },
    {
      id: 'aej-iss-77',
      issueTitle: 'Vol. 18 No. 3S (2026)',
      volume: '18',
      issueNumber: '3S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 120,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/77',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/77'
    },
    {
      id: 'aej-iss-75',
      issueTitle: 'Vol. 18 No. 2S (2026)',
      volume: '18',
      issueNumber: '2S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 141,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/75',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/75'
    },
    {
      id: 'aej-iss-74',
      issueTitle: 'Vol. 18 No. 1S (2026)',
      volume: '18',
      issueNumber: '1S',
      issueType: 'Special',
      year: 2026,
      articlesCount: 101,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/74',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/74'
    },
    {
      id: 'aej-iss-76',
      issueTitle: 'Vol. 18 No. 2 (2026)',
      volume: '18',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2026,
      articlesCount: 31,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/76',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/76'
    },
    {
      id: 'aej-iss-v18i1',
      issueTitle: 'Vol. 18 No. 1 (2026)',
      volume: '18',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2026,
      articlesCount: 1,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/V18I1',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/V18I1'
    },
    // 2025: 4 Regular Issues
    {
      id: 'aej-iss-v17i4',
      issueTitle: 'Vol. 17 No. 4 (2025)',
      volume: '17',
      issueNumber: '4',
      issueType: 'Regular',
      year: 2025,
      articlesCount: 70,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/V17I4',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/V17I4'
    },
    {
      id: 'aej-iss-v17i3',
      issueTitle: 'Vol. 17 No. 3 (2025)',
      volume: '17',
      issueNumber: '3',
      issueType: 'Regular',
      year: 2025,
      articlesCount: 81,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/v17i3',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/v17i3'
    },
    {
      id: 'aej-iss-66',
      issueTitle: 'Vol. 17 No. 2 (2025)',
      volume: '17',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2025,
      articlesCount: 46,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/66',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/66'
    },
    {
      id: 'aej-iss-65',
      issueTitle: 'Vol. 17 No. 1 (2025)',
      volume: '17',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2025,
      articlesCount: 29,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/65',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/65'
    },
    // 2024: 4 Regular Issues
    {
      id: 'aej-iss-64',
      issueTitle: 'Vol. 16 No. 4 (2024)',
      volume: '16',
      issueNumber: '4',
      issueType: 'Regular',
      year: 2024,
      articlesCount: 17,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/64',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/64'
    },
    {
      id: 'aej-iss-63',
      issueTitle: 'Vol. 16 No. 3 (2024)',
      volume: '16',
      issueNumber: '3',
      issueType: 'Regular',
      year: 2024,
      articlesCount: 16,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/63',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/63'
    },
    {
      id: 'aej-iss-14',
      issueTitle: 'Vol. 16 No. 2 (2024)',
      volume: '16',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2024,
      articlesCount: 16,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/14',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/14'
    },
    {
      id: 'aej-iss-13',
      issueTitle: 'Vol. 16 No. 1 (2024)',
      volume: '16',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2024,
      articlesCount: 15,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/13',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/13'
    },
    // 2023: 4 Regular Issues
    {
      id: 'aej-iss-12',
      issueTitle: 'Vol. 15 No. 4 (2023)',
      volume: '15',
      issueNumber: '4',
      issueType: 'Regular',
      year: 2023,
      articlesCount: 30,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/12',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/12'
    },
    {
      id: 'aej-iss-11',
      issueTitle: 'Vol. 15 No. 3 (2023)',
      volume: '15',
      issueNumber: '3',
      issueType: 'Regular',
      year: 2023,
      articlesCount: 28,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/11',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/11'
    },
    {
      id: 'aej-iss-10',
      issueTitle: 'Vol. 15 No. 2 (2023)',
      volume: '15',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2023,
      articlesCount: 27,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/10',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/10'
    },
    {
      id: 'aej-iss-9',
      issueTitle: 'Vol. 15 No. 1 (2023)',
      volume: '15',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2023,
      articlesCount: 26,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/9',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/9'
    },
    // 2022: 4 Regular Issues
    {
      id: 'aej-iss-8',
      issueTitle: 'Vol. 14 No. 4 (2022)',
      volume: '14',
      issueNumber: '4',
      issueType: 'Regular',
      year: 2022,
      articlesCount: 62,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/8',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/8'
    },
    {
      id: 'aej-iss-7',
      issueTitle: 'Vol. 14 No. 3 (2022)',
      volume: '14',
      issueNumber: '3',
      issueType: 'Regular',
      year: 2022,
      articlesCount: 58,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/7',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/7'
    },
    {
      id: 'aej-iss-6',
      issueTitle: 'Vol. 14 No. 2 (2022)',
      volume: '14',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2022,
      articlesCount: 56,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/6',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/6'
    },
    {
      id: 'aej-iss-5',
      issueTitle: 'Vol. 14 No. 1 (2022)',
      volume: '14',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2022,
      articlesCount: 55,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/5',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/5'
    },
    // 2021: 4 Regular Issues
    {
      id: 'aej-iss-4',
      issueTitle: 'Vol. 13 No. 4 (2021)',
      volume: '13',
      issueNumber: '4',
      issueType: 'Regular',
      year: 2021,
      articlesCount: 55,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/4',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/4'
    },
    {
      id: 'aej-iss-3',
      issueTitle: 'Vol. 13 No. 3 (2021)',
      volume: '13',
      issueNumber: '3',
      issueType: 'Regular',
      year: 2021,
      articlesCount: 54,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/3',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/3'
    },
    {
      id: 'aej-iss-2',
      issueTitle: 'Vol. 13 No. 2 (2021)',
      volume: '13',
      issueNumber: '2',
      issueType: 'Regular',
      year: 2021,
      articlesCount: 53,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/2',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/2'
    },
    {
      id: 'aej-iss-1',
      issueTitle: 'Vol. 13 No. 1 (2021)',
      volume: '13',
      issueNumber: '1',
      issueType: 'Regular',
      year: 2021,
      articlesCount: 51,
      url: 'https://aejournals.org/index.php/AEJ/issue/view/1',
      source: 'Issue Page: https://aejournals.org/index.php/AEJ/issue/view/1'
    }
  ]
};

/**
 * Builds PublicationBehaviourAnalysis from an array of crawled issues
 */
export function buildPublicationBehaviourFromIssues(
  journalTitle: string,
  issn: string,
  publisher: string,
  issues: IssueDrillDownItem[],
  coverage: ArchiveAuditCoverage
): PublicationBehaviourAnalysis {
  // 1. Group issues by year
  const yearsMap: { [year: number]: {
    issues: number;
    volumes: Set<string>;
    regularIssues: number;
    specialIssues: number;
    supplements: number;
    papers: number;
    onlineFirstCount: number;
    issueList: IssueDrillDownItem[];
  } } = {};

  for (const iss of issues) {
    const yr = iss.year || 2026;
    if (!yearsMap[yr]) {
      yearsMap[yr] = {
        issues: 0,
        volumes: new Set<string>(),
        regularIssues: 0,
        specialIssues: 0,
        supplements: 0,
        papers: 0,
        onlineFirstCount: 0,
        issueList: [],
      };
    }
    if (iss.volume) yearsMap[yr].volumes.add(iss.volume);
    if (iss.issueType === 'OnlineFirst') {
      yearsMap[yr].onlineFirstCount += 1;
    } else {
      yearsMap[yr].issues += 1;
      if (iss.issueType === 'Special') {
        yearsMap[yr].specialIssues += 1;
      } else if (iss.issueType === 'Supplement') {
        yearsMap[yr].supplements += 1;
      } else {
        yearsMap[yr].regularIssues += 1;
      }
    }
    yearsMap[yr].papers += iss.articlesCount;
    yearsMap[yr].issueList.push(iss);
  }

  // Audit the complete discovered timeline. Limiting this list to recent years
  // hides publication-frequency changes and makes the baseline non-auditable.
  const allYearsSorted = Object.keys(yearsMap).map(Number).sort((a, b) => a - b);
  const yearsToProcess = allYearsSorted;

  let prevPapers = 0;
  let prevIssues = 0;
  const yearlyData: AnnualPublicationRecord[] = yearsToProcess.map(yr => {
    const data = yearsMap[yr] || { issues: 0, volumes: new Set<string>(), regularIssues: 0, specialIssues: 0, supplements: 0, papers: 0, onlineFirstCount: 0, issueList: [] };
    const papersPerIssue = data.issues > 0 ? Math.round((data.papers / data.issues) * 10) / 10 : 0;
    const pctChange = prevPapers > 0 ? Math.round(((data.papers - prevPapers) / prevPapers) * 100) : 0;
    const issuePctChange = prevIssues > 0 ? Math.round(((data.issues - prevIssues) / prevIssues) * 100) : 0;
    prevPapers = data.papers;
    prevIssues = data.issues;

    let status: AnnualPublicationRecord['status'] = 'Normal';
    const dominantChange = Math.max(Math.abs(pctChange), Math.abs(issuePctChange));
    if (dominantChange >= 150) status = 'Major Anomaly';
    else if (dominantChange >= 75) status = issuePctChange < 0 ? 'Decline' : 'Significant Increase';
    else if (dominantChange >= 30) status = issuePctChange < 0 ? 'Decline' : 'Moderate Increase';

    let notes: string | undefined = undefined;
    const volumeCount = data.volumes.size;
    if (data.specialIssues > 0) {
      notes = `Surge of ${data.specialIssues} special issues (${data.regularIssues} regular + ${data.specialIssues} special)`;
    } else if (yr === allYearsSorted[allYearsSorted.length - 1]) {
      notes = 'Current reporting period';
    }

    return {
      year: yr,
      issues: data.issues,
      volumeCount,
      volumes: [...data.volumes].sort(),
      papers: data.papers,
      papersPerIssue,
      regularIssues: data.regularIssues,
      specialIssues: data.specialIssues,
      supplements: data.supplements,
      onlineFirstCount: data.onlineFirstCount,
      pctChangeFromPrevYear: pctChange,
      issuePctChangeFromPrevYear: issuePctChange,
      status,
      notes,
      issueList: data.issueList,
    };
  });

  // 2. Establish Historical Baseline (2021 – 2025)
  const baselineRecords = yearlyData.slice(0, yearlyData.length - 1);
  const currentRecord = yearlyData[yearlyData.length - 1] || {
    year: new Date().getFullYear(),
    issues: 0,
    papers: 0,
    papersPerIssue: 0,
    regularIssues: 0,
    specialIssues: 0,
    supplements: 0,
    pctChangeFromPrevYear: 0,
    status: 'Normal',
  };

  const baselineYears = baselineRecords.length > 0 
    ? `${baselineRecords[0].year} – ${baselineRecords[baselineRecords.length - 1].year}`
    : 'Historical Record';

  const totalBaselineIssues = baselineRecords.reduce((acc, r) => acc + r.issues, 0);
  const totalBaselinePapers = baselineRecords.reduce((acc, r) => acc + r.papers, 0);

  const avgIssuesPerYear = baselineRecords.length > 0 
    ? Math.round((totalBaselineIssues / baselineRecords.length) * 10) / 10 
    : 4.0;
  
  const avgPapersPerYear = baselineRecords.length > 0 
    ? Math.round((totalBaselinePapers / baselineRecords.length) * 10) / 10 
    : 100;

  const avgPapersPerIssue = totalBaselineIssues > 0 
    ? Math.round((totalBaselinePapers / totalBaselineIssues) * 10) / 10 
    : 25.0;

  // 3. Percentage changes vs baseline
  const pctIncreaseIssues = avgIssuesPerYear > 0 
    ? Math.round(((currentRecord.issues - avgIssuesPerYear) / avgIssuesPerYear) * 100) 
    : 0;

  const pctIncreasePapersPerIssue = avgPapersPerIssue > 0 
    ? Math.round(((currentRecord.papersPerIssue - avgPapersPerIssue) / avgPapersPerIssue) * 100) 
    : 0;

  const pctIncreaseTotalPapers = avgPapersPerYear > 0 
    ? Math.round(((currentRecord.papers - avgPapersPerYear) / avgPapersPerYear) * 100) 
    : 0;

  // 4. Special Issue Composition
  const totalSpecialIssues = yearlyData.reduce((acc, r) => acc + r.specialIssues, 0);
  const totalIssuesOverall = yearlyData.reduce((acc, r) => acc + r.issues, 0);
  const totalRegularIssues = yearlyData.reduce((acc, r) => acc + r.regularIssues, 0);
  const totalSupplements = yearlyData.reduce((acc, r) => acc + r.supplements, 0);

  const specialIssuePercentage = totalIssuesOverall > 0 
    ? Math.round((totalSpecialIssues / totalIssuesOverall) * 100) 
    : 0;
  const hasHighSpecialIssueRatio = specialIssuePercentage >= 35 || currentRecord.specialIssues >= 4;

  // 5. Evaluate Anomaly Tier and Red-Flag Highlighting
  let anomalyTier: VolumeAnomalyTier = 'NORMAL';
  const flagLabels: PublicationBehaviourAnalysis['flagLabels'] = [];
  const explanations: VolumeAnomalyExplanation[] = [];

  const previousRecord = yearlyData.length > 1 ? yearlyData[yearlyData.length - 2] : undefined;
  const issueChangeFromPrevious = previousRecord && previousRecord.issues > 0
    ? Math.round(((currentRecord.issues - previousRecord.issues) / previousRecord.issues) * 100)
    : 0;
  const volumeChangeFromPrevious = previousRecord
    ? (currentRecord.volumeCount || 0) - (previousRecord.volumeCount || 0)
    : 0;
  const issuePattern = baselineRecords.map(record => record.issues);
  const historicalMode = issuePattern.length > 0
    ? issuePattern.sort((a, b) => issuePattern.filter(value => value === b).length - issuePattern.filter(value => value === a).length)[0]
    : 0;
  const hasFrequencyShift = Boolean(previousRecord && (
    Math.abs(currentRecord.issues - previousRecord.issues) >= 2 ||
    Math.abs(issueChangeFromPrevious) >= 50 ||
    (currentRecord.issues >= 6 && previousRecord.issues <= 3)
  ));
  const hasVolumeShift = Boolean(previousRecord && volumeChangeFromPrevious !== 0);
  const hasIrregularPattern = Boolean(
    previousRecord &&
    issuePattern.length >= 3 &&
    currentRecord.issues !== historicalMode &&
    Math.abs(currentRecord.issues - historicalMode) >= 2
  );
  const maxGrowth = Math.max(pctIncreaseTotalPapers, pctIncreaseIssues, pctIncreasePapersPerIssue, issueChangeFromPrevious);
  const maxAbsoluteIssueChange = Math.max(Math.abs(pctIncreaseIssues), Math.abs(issueChangeFromPrevious));

  if (maxGrowth >= 250 || pctIncreaseTotalPapers >= 250 || (pctIncreaseIssues >= 150 && currentRecord.specialIssues >= 4) || (hasFrequencyShift && currentRecord.issues >= 6 && (previousRecord?.issues || 0) <= 2)) {
    anomalyTier = 'MAJOR_VOLUME_ANOMALY';
    flagLabels.push({
      severity: 'critical',
      label: '🚨 Major Publication Volume Anomaly'
    });
  } else if (maxGrowth >= 120 || pctIncreaseTotalPapers >= 120 || pctIncreaseIssues >= 100 || maxAbsoluteIssueChange >= 100 || hasIrregularPattern) {
    anomalyTier = 'UNUSUAL_PATTERN';
    flagLabels.push({
      severity: 'red',
      label: '🔴 Unusual Publication Pattern'
    });
  } else if (maxGrowth >= 60 || pctIncreaseTotalPapers >= 60 || pctIncreaseIssues >= 50 || maxAbsoluteIssueChange >= 50 || hasVolumeShift) {
    anomalyTier = 'SIGNIFICANT_GROWTH';
    flagLabels.push({
      severity: 'orange',
      label: '🟠 Significant Publication Growth'
    });
  } else if (maxGrowth >= 30 || pctIncreaseTotalPapers >= 30 || pctIncreaseIssues >= 30 || hasFrequencyShift) {
    anomalyTier = 'PUBLICATION_INCREASE';
    flagLabels.push({
      severity: 'yellow',
      label: '🟡 Publication Increase'
    });
  }

  if (hasFrequencyShift) {
    const direction = currentRecord.issues > (previousRecord?.issues || 0) ? 'increase' : 'decrease';
    explanations.push({
      type: 'ISSUE_FREQUENCY',
      title: `Year-on-Year Issue Frequency ${direction === 'increase' ? 'Increase' : 'Decrease'}`,
      description: `The archive lists ${currentRecord.issues} issues in ${currentRecord.year} versus ${previousRecord?.issues} in ${previousRecord?.year} (${issueChangeFromPrevious >= 0 ? '+' : ''}${issueChangeFromPrevious}%). This requires manual review.`,
      historicalBaselineText: `${previousRecord?.issues} issues in ${previousRecord?.year}`,
      currentValueText: `${currentRecord.issues} issues in ${currentRecord.year}`,
      percentageChange: issueChangeFromPrevious,
    });
  }

  if (hasVolumeShift) {
    explanations.push({
      type: 'VOLUME_FREQUENCY',
      title: 'Annual Volume Count Changed',
      description: `The archive shows ${currentRecord.volumeCount || 0} volume${currentRecord.volumeCount === 1 ? '' : 's'} in ${currentRecord.year} versus ${previousRecord?.volumeCount || 0} in ${previousRecord?.year}.`,
      historicalBaselineText: `${previousRecord?.volumeCount || 0} volumes in ${previousRecord?.year}`,
      currentValueText: `${currentRecord.volumeCount || 0} volumes in ${currentRecord.year}`,
      percentageChange: volumeChangeFromPrevious,
    });
  }

  if (hasIrregularPattern) {
    explanations.push({
      type: 'IRREGULAR_PATTERN',
      title: 'Irregular Publication Pattern',
      description: `The current year has ${currentRecord.issues} issues, while the most common historical pattern was ${historicalMode} issues per year. The archive should be reviewed for a newly introduced frequency.`,
      historicalBaselineText: `${historicalMode} issues/year was the historical mode`,
      currentValueText: `${currentRecord.issues} issues in ${currentRecord.year}`,
      percentageChange: historicalMode > 0 ? Math.round(((currentRecord.issues - historicalMode) / historicalMode) * 100) : 0,
    });
  }

  // Granular explanations
  if (pctIncreaseIssues >= 40) {
    explanations.push({
      type: 'ISSUE_FREQUENCY',
      title: 'Unusual Publication Pattern Detected',
      description: `This journal historically published approximately ${avgIssuesPerYear} issues per year. The current publication record shows ${currentRecord.issues} issues in the year, representing a ${pctIncreaseIssues}% increase in issue frequency.`,
      historicalBaselineText: `${avgIssuesPerYear} issues/year`,
      currentValueText: `${currentRecord.issues} issues in current period`,
      percentageChange: pctIncreaseIssues,
    });
  }

  if (pctIncreasePapersPerIssue >= 35) {
    explanations.push({
      type: 'PAPERS_PER_ISSUE',
      title: 'High Article Volume Detected',
      description: `The historical average was approximately ${avgPapersPerIssue} articles per issue. The current period averages ${currentRecord.papersPerIssue} articles per issue, representing a ${pctIncreasePapersPerIssue}% increase over the historical average.`,
      historicalBaselineText: `${avgPapersPerIssue} papers/issue`,
      currentValueText: `${currentRecord.papersPerIssue} papers/issue`,
      percentageChange: pctIncreasePapersPerIssue,
    });
  }

  if (pctIncreaseTotalPapers >= 40) {
    explanations.push({
      type: 'ANNUAL_VOLUME',
      title: 'Substantial Annual Publication Volume Increase',
      description: `Total annual research papers surged from a historical baseline of ${avgPapersPerYear} papers/year to ${currentRecord.papers} papers in the latest audited period (${pctIncreaseTotalPapers >= 0 ? '+' : ''}${pctIncreaseTotalPapers}%).`,
      historicalBaselineText: `${avgPapersPerYear} papers/year`,
      currentValueText: `${currentRecord.papers} papers/year`,
      percentageChange: pctIncreaseTotalPapers,
    });
  }

  if (hasHighSpecialIssueRatio) {
    explanations.push({
      type: 'SPECIAL_ISSUE_SURGE',
      title: 'Significant Special Issue Expansion',
      description: `Special issues represent ${specialIssuePercentage}% of overall issues in the monitored timeline. In the current year, ${currentRecord.specialIssues} out of ${currentRecord.issues} issues are designated as special editions ('S' designation).`,
      historicalBaselineText: 'Standard academic ratio: < 25%',
      currentValueText: `${currentRecord.specialIssues} special issues in ${currentRecord.year}`,
      percentageChange: specialIssuePercentage,
    });
  }

  // 6. Concise Academic Summary
  let volumeComparisonText = 'consistent with';
  if (anomalyTier === 'MAJOR_VOLUME_ANOMALY' || anomalyTier === 'UNUSUAL_PATTERN') {
    volumeComparisonText = 'substantially higher than';
  } else if (anomalyTier === 'SIGNIFICANT_GROWTH' || anomalyTier === 'PUBLICATION_INCREASE') {
    volumeComparisonText = 'moderately higher than';
  }

  const issueChangeVerb = currentRecord.issues > avgIssuesPerYear ? `increased to ${currentRecord.issues}` : `remained stable at ${currentRecord.issues}`;
  const paperChangeVerb = currentRecord.papersPerIssue > avgPapersPerIssue ? `increased to ${currentRecord.papersPerIssue}` : `remained at ${currentRecord.papersPerIssue}`;

  const summaryText = coverage.articleCountsVerified !== true
    ? `The stored archive data represents ${issues.length} issue records, but article totals are unavailable or unverified. No publication-volume conclusion can be drawn from this snapshot.`
    : `The journal historically followed a relatively stable publication cycle of approximately ${avgIssuesPerYear} issues per year and ${avgPapersPerIssue} papers per issue. During the current period, publication frequency has ${issueChangeVerb} issues and the average number of papers per issue has ${paperChangeVerb}. The journal's annual publication volume is therefore ${volumeComparisonText} its historical baseline.`;

  const earliestYear = allYearsSorted[0];
  const latestYear = allYearsSorted[allYearsSorted.length - 1];
  const missingYears = earliestYear && latestYear
    ? Array.from({ length: latestYear - earliestYear + 1 }, (_, index) => earliestYear + index)
      .filter(year => !yearsMap[year])
    : [];
  const dataGaps = [
    ...(coverage.dataGaps || []),
    ...(coverage.issuesFailed > 0 ? [`${coverage.issuesFailed} issue pages could not be processed.`] : []),
    ...(missingYears.length > 0 ? [`No archive records were found for ${missingYears.join(', ')}.`] : []),
    ...(coverage.issuesDetected !== coverage.issuesProcessed ? ['The discovered archive is not fully accessible.'] : []),
    ...(coverage.articleCountsVerified !== true ? ['Article totals are not verified; zero or snapshot counts must not be treated as observed totals.'] : []),
    ...(!coverage.isRealTimeCrawl || coverage.sourceDataType !== 'LIVE' ? ['This is not a verified live archive crawl.'] : []),
  ];
  const auditQuality: PublicationAuditQuality = {
    earliestYear,
    latestYear,
    yearsAudited: yearlyData.length,
    missingYears,
    duplicateArticlesFiltered: coverage.duplicateArticlesFiltered,
    failedIssues: coverage.issuesFailed,
    confidence: Math.max(0, Math.min(100, Math.round(
      (yearlyData.length > 0 ? 50 : 0) +
      (coverage.issuesDetected > 0 && coverage.issuesProcessed === coverage.issuesDetected ? 25 : 0) +
      (coverage.issuesFailed === 0 && coverage.articleCountsVerified === true && coverage.isRealTimeCrawl && coverage.sourceDataType === 'LIVE' ? 15 : 0) +
      (missingYears.length === 0 ? 10 : 0)
    ))),
    status: dataGaps.length === 0 && yearlyData.length > 0 && coverage.isRealTimeCrawl && coverage.sourceDataType === 'LIVE' && coverage.articleCountsVerified === true
      ? 'COMPLETE'
      : 'INCOMPLETE',
    dataGaps,
  };
  coverage.earliestPublicationYear = earliestYear;
  coverage.latestPublicationYear = latestYear;
  coverage.missingYears = missingYears;
  coverage.dataGaps = dataGaps;
  coverage.confidence = auditQuality.confidence;
  coverage.completenessStatus = auditQuality.status;

  return {
    journalTitle,
    issn,
    publisher,
    dataProvenance: coverage.sourceDataType === 'SYNTHETIC'
      ? 'SYNTHETIC'
      : coverage.sourceDataType !== 'LIVE' || !coverage.isRealTimeCrawl || coverage.articleCountsVerified !== true
        ? 'SNAPSHOT'
        : 'OBSERVED',
    archiveAudit: coverage,
    auditQuality,
    allIssuesList: issues,
    historicalBaseline: {
      baselineYears,
      avgIssuesPerYear,
      avgPapersPerIssue,
      avgPapersPerYear,
    },
    currentPeriod: {
      year: currentRecord.year,
      issues: currentRecord.issues,
      papers: currentRecord.papers,
      papersPerIssue: currentRecord.papersPerIssue,
      pctIncreaseIssues,
      pctIncreasePapersPerIssue,
      pctIncreaseTotalPapers,
    },
    anomalyTier,
    flagLabels,
    explanations,
    yearlyData,
    summaryText,
    specialIssueBreakdown: {
      regularIssuesCount: totalRegularIssues,
      specialIssuesCount: totalSpecialIssues,
      supplementsCount: totalSupplements,
      specialIssuePercentage,
      hasHighSpecialIssueRatio,
    },
  };
}

/**
 * Live crawl of an arbitrary journal archive URL
 */
function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractArchiveIssues(html: string, pageUrl: string): Array<{ title: string; url: string }> {
  const found = new Map<string, { title: string; url: string }>();
  const add = (href: string, rawTitle: string, surroundingText = '') => {
    const url = new URL(href, pageUrl).toString();
    const title = decodeHtml(`${surroundingText} ${rawTitle}`);
    if (!title || !/(19\d{2}|20\d{2})|vol(?:ume)?\.?|issue|no\./i.test(title)) return;
    if (!found.has(url)) found.set(url, { url, title });
  };

  // Handles custom archives such as lettersinbiomath.org/archive.php where the
  // year is outside the issue link and the issue link is /volume-view.php.
  const detailRegex = /<div[^>]*class=["'][^"']*meta__details[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi;
  let detailMatch: RegExpExecArray | null;
  while ((detailMatch = detailRegex.exec(html)) !== null) {
    const linkMatch = detailMatch[1].match(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (linkMatch) add(linkMatch[1], linkMatch[2], detailMatch[1]);
  }

  // OJS and other archive implementations with issue links in arbitrary markup.
  const anchorRegex = /<a[^>]*href=["']([^"']*(?:issue\/view|volume-view\.php|issue|volume)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let anchorMatch: RegExpExecArray | null;
  while ((anchorMatch = anchorRegex.exec(html)) !== null) {
    add(anchorMatch[1], anchorMatch[2]);
  }

  return [...found.values()];
}

export async function crawlJournalArchive(archiveUrl: string): Promise<PublicationBehaviourAnalysis> {
  // Generic OJS / Web Archive Crawler
  let currentUrl: string | null = archiveUrl;
  const visitedArchivePages = new Set<string>();
  const detectedIssues: Array<{ title: string; url: string }> = [];
  let failedArchivePages = 0;
  let paginationTruncated = false;
  let paginationCycle = false;

  try {
    // 1. Follow archive pagination until all pages are retrieved
    while (currentUrl && !visitedArchivePages.has(currentUrl) && visitedArchivePages.size < 10) {
      visitedArchivePages.add(currentUrl);
      const fetchResponse: globalThis.Response = await fetch(currentUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Shodh Setu AI Academic Crawler/1.0',
        },
      });

      if (!fetchResponse.ok) {
        failedArchivePages++;
        break;
      }
      const htmlText: string = await fetchResponse.text();

      // Extract issue links & titles
      detectedIssues.push(...extractArchiveIssues(htmlText, currentUrl));

      // Check next page pagination
      const nextMatch: RegExpMatchArray | null = htmlText.match(/<a[^>]*class=\"next\"[^>]*href=\"([^\"]+)\"/i);
      currentUrl = nextMatch ? new URL(nextMatch[1], currentUrl).toString() : null;
    }
    paginationTruncated = Boolean(currentUrl && visitedArchivePages.size >= 10);
    paginationCycle = Boolean(currentUrl && visitedArchivePages.has(currentUrl));

    const uniqueIssues = [...new Map(detectedIssues.map(issue => [issue.url, issue])).values()];
    detectedIssues.length = 0;
    detectedIssues.push(...uniqueIssues);

    if (detectedIssues.length === 0) {
      throw new Error('No issue archives detected at specified URL');
    }

    // 2. Open each issue page and count articles
    const processedIssues: IssueDrillDownItem[] = [];
    let totalArticles = 0;
    let duplicateFiltered = 0;
    let failedIssues = 0;
    const globalSeenArticleIds = new Set<string>();

    const batchSize = 5;
    for (let i = 0; i < detectedIssues.length; i += batchSize) {
      const batch = detectedIssues.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (iss) => {
          try {
            const res: globalThis.Response = await fetch(iss.url, {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Shodh Setu AI/1.0' },
            });
            const { volume, issueNumber, year } = parseIssueMetadata(iss.title);
            const issueType = classifyIssueType(iss.title, issueNumber);
            if (!res.ok) {
              return { failed: true as const };
            }
            const issueHtml: string = await res.text();

            // Extract articles
            const artRegex = /<h3[^>]*class=\"title\"[^>]*>\s*<a[^>]*href=\"([^\"]*\/article\/view\/(\d+)[^\"]*)\"[^>]*>([\s\S]*?)<\/a>/gi;
            let artMatch: RegExpExecArray | null;
            const issueArticles: IssueArticleItem[] = [];
            const localSeen = new Set<string>();

            while ((artMatch = artRegex.exec(issueHtml)) !== null) {
              const artUrl = artMatch[1];
              const artId = artMatch[2];
              const rawTitle = artMatch[3].trim().replace(/\s+/g, ' ');

              // Filter non-article items (editorial, cover, etc.)
              if (isNonArticleElement(rawTitle)) {
                continue;
              }

              // Deduplicate
              if (localSeen.has(artId) || globalSeenArticleIds.has(artId)) {
                duplicateFiltered++;
                continue;
              }

              localSeen.add(artId);
              globalSeenArticleIds.add(artId);
              issueArticles.push({
                id: artId,
                title: rawTitle,
                url: artUrl,
                type: 'Scholarly Article',
              });
            }

            return { failed: false as const, item: {
              id: `iss-${issueNumber || i}`,
              issueTitle: iss.title,
              volume,
              issueNumber,
              issueType,
              year,
              articlesCount: issueArticles.length,
              url: iss.url,
              source: `Issue Page: ${iss.url}`,
              articles: issueArticles,
            } };
          } catch {
            return { failed: true as const };
          }
        })
      );

      for (const result of batchResults) {
        if (result.failed) {
          failedIssues++;
        } else {
          processedIssues.push(result.item);
          totalArticles += result.item.articlesCount;
        }
      }
    }

    const dataGaps = [
      ...(failedArchivePages > 0 ? [`${failedArchivePages} archive page could not be fetched.`] : []),
      ...(paginationTruncated ? ['Archive pagination exceeded the 10-page crawl limit.'] : []),
      ...(paginationCycle ? ['Archive pagination repeated a previously crawled page.'] : []),
    ];
    const coverage: ArchiveAuditCoverage = {
      archiveUrl,
      totalArchivePagesCrawled: visitedArchivePages.size,
      issuesDetected: detectedIssues.length,
      issuesProcessed: processedIssues.length,
      issuesFailed: failedIssues,
      totalArticlesCounted: totalArticles,
      duplicateArticlesFiltered: duplicateFiltered,
      crawledAt: new Date().toISOString(),
      isRealTimeCrawl: true,
      sourceDataType: 'LIVE',
      articleCountsVerified: true,
      statusMessage: `${processedIssues.length} of ${detectedIssues.length} issue pages processed; ${failedIssues} failed. ${totalArticles} articles were extracted from accessible issues.`,
      dataGaps,
    };

    return buildPublicationBehaviourFromIssues(
      'Audited Academic Journal',
      'Archive Serial',
      'Academic Publisher',
      processedIssues,
      coverage
    );
  } catch (error) {
    throw new Error(`Archive crawl failed for ${archiveUrl}: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
}
