import assert from 'node:assert/strict';
import test from 'node:test';
import type { JournalRecord, PredatoryRiskAnalysis, CloneGuardAssessment } from '../types';
import {
  AEJOURNALS_PREVALIDATED_ARCHIVE,
  LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE,
  crawlJournalArchive,
  buildPublicationBehaviourFromIssues,
} from './archiveCrawler';
import { analyzePublicationBehaviour } from './publicationVolumeEngine';

function makeJournal(overrides: Partial<JournalRecord> = {}): JournalRecord {
  return {
    id: 'test-journal',
    title: 'Unlisted Journal',
    issn: '0000-0000',
    publisher: 'Unknown Publisher',
    website: 'https://example.org',
    country: 'Unknown',
    openAccess: false,
    subjectAreas: [],
    ...overrides,
  };
}

async function withMockedFetch(
  handler: (url: string) => Response | Promise<Response>,
  run: () => Promise<void>
): Promise<void> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL) => handler(String(input));
  try {
    await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('Letters in Biomathematics snapshot does not report uncounted articles as complete', () => {
  const fixture = LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE;
  const analysis = buildPublicationBehaviourFromIssues(
    fixture.journalTitle,
    fixture.issn,
    fixture.publisher,
    fixture.issues,
    fixture.coverage
  );

  assert.equal(analysis.archiveAudit?.isRealTimeCrawl, false);
  assert.equal(analysis.archiveAudit?.articleCountsVerified, false);
  assert.equal(analysis.archiveAudit?.totalArticlesCounted, 0);
  assert.equal(analysis.auditQuality?.status, 'INCOMPLETE');
  assert.match(analysis.summaryText, /article totals are unavailable or unverified/i);

  const journalAnalysis = analyzePublicationBehaviour(makeJournal({
    title: fixture.journalTitle,
    issn: fixture.issn,
    website: fixture.archiveUrl,
    publisher: fixture.publisher,
  }));
  assert.equal(journalAnalysis.dataProvenance, 'SNAPSHOT');
  assert.equal(journalAnalysis.auditQuality?.status, 'INCOMPLETE');
});

test('AEJ snapshot totals reflect retained records and expose the missing-record gap', () => {
  const fixture = AEJOURNALS_PREVALIDATED_ARCHIVE;
  const retainedArticleSum = fixture.issues.reduce((total, issue) => total + issue.articlesCount, 0);
  const analysis = buildPublicationBehaviourFromIssues(
    fixture.journalTitle,
    fixture.issn,
    fixture.publisher,
    fixture.issues,
    fixture.coverage
  );

  assert.equal(fixture.issues.length, 30);
  assert.equal(retainedArticleSum, 1676);
  assert.equal(analysis.archiveAudit?.issuesDetected, fixture.issues.length);
  assert.equal(analysis.archiveAudit?.totalArticlesCounted, retainedArticleSum);
  assert.equal(analysis.archiveAudit?.isRealTimeCrawl, false);
  assert.equal(analysis.auditQuality?.status, 'INCOMPLETE');
  assert.ok(analysis.auditQuality?.dataGaps.some(gap => gap.includes('48 records unavailable')));

  const journalAnalysis = analyzePublicationBehaviour(makeJournal({
    title: fixture.journalTitle,
    issn: fixture.issn,
    website: fixture.archiveUrl,
    publisher: fixture.publisher,
  }));
  assert.equal(journalAnalysis.dataProvenance, 'SNAPSHOT');
  assert.equal(journalAnalysis.archiveAudit?.issuesDetected, fixture.issues.length);
});

test('Letters archive re-scan fetches live archive and issue pages instead of returning its snapshot', async () => {
  await withMockedFetch(url => {
    if (url === 'https://lettersinbiomath.org/archive.php') {
      return new Response(
        '<div class="meta__details">2025 <a href="/volume-view.php?id=99">Volume 12, No. 1</a></div>',
        { status: 200 }
      );
    }
    return new Response(
      '<h3 class="title"><a href="/article/view/101">Observed article</a></h3>',
      { status: 200 }
    );
  }, async () => {
    const analysis = await crawlJournalArchive('https://lettersinbiomath.org/archive.php');
    assert.equal(analysis.dataProvenance, 'OBSERVED');
    assert.equal(analysis.archiveAudit?.sourceDataType, 'LIVE');
    assert.equal(analysis.archiveAudit?.totalArticlesCounted, 1);
    assert.equal(analysis.archiveAudit?.isRealTimeCrawl, true);
  });
});

test('AEJ archive crawl requests live data instead of returning its stored fixture', async () => {
  let issueRequests = 0;
  await withMockedFetch(url => {
    if (url === 'https://aejournals.org/index.php/AEJ/issue/archive') {
      return new Response(
        '<a href="/index.php/AEJ/issue/view/99">Vol. 1 No. 1 (2025)</a>',
        { status: 200 }
      );
    }
    issueRequests++;
    return new Response(
      '<h3 class="title"><a href="/index.php/AEJ/article/view/201">Live article</a></h3>',
      { status: 200 }
    );
  }, async () => {
    const analysis = await crawlJournalArchive('https://aejournals.org/index.php/AEJ/issue/archive');
    assert.equal(issueRequests, 1);
    assert.equal(analysis.dataProvenance, 'OBSERVED');
    assert.equal(analysis.archiveAudit?.issuesDetected, 1);
    assert.equal(analysis.archiveAudit?.totalArticlesCounted, 1);
  });
});

test('failed issue pages count as failures, not processed zero-article issues', async () => {
  await withMockedFetch(url => {
    if (url === 'https://example.org/archive') {
      return new Response('<a href="/issue/view/9">Vol. 1 No. 9 (2024)</a>', { status: 200 });
    }
    return new Response('Unavailable', { status: 503 });
  }, async () => {
    const analysis = await crawlJournalArchive('https://example.org/archive');
    assert.equal(analysis.archiveAudit?.issuesDetected, 1);
    assert.equal(analysis.archiveAudit?.issuesProcessed, 0);
    assert.equal(analysis.archiveAudit?.issuesFailed, 1);
    assert.equal(analysis.allIssuesList?.length, 0);
    assert.equal(analysis.auditQuality?.status, 'INCOMPLETE');
  });
});

test('unknown high-risk or cloned journals do not receive fabricated volume records', () => {
  const risk: PredatoryRiskAnalysis = {
    riskScore: 90,
    riskTier: 'HIGH',
    flaggedCount: 0,
    indicators: [],
    summary: 'Test risk assessment',
  };
  const clone: CloneGuardAssessment = {
    isPossibleClone: true,
    confidence: 'HIGH',
    hasDomainInconsistency: true,
    hasIssnMismatch: true,
    mismatches: [],
  };
  const analysis = analyzePublicationBehaviour(makeJournal(), undefined, clone, risk);

  assert.equal(analysis.dataProvenance, 'UNAVAILABLE');
  assert.deepEqual(analysis.yearlyData, []);
  assert.match(analysis.summaryText, /no authoritative archive or annual counts/i);
});

test('built-in sample profiles are disclosed as synthetic and category totals reconcile', () => {
  const samples = [
    makeJournal({ title: 'IJERPH', issn: '1660-4601' }),
    makeJournal({ title: 'Revista de Cineforum [Cloned]', issn: '0000-0001', isSyntheticDemo: true, demoType: 'cloned' }),
  ];

  for (const journal of samples) {
    const analysis = analyzePublicationBehaviour(journal);
    assert.equal(analysis.dataProvenance, 'SYNTHETIC');
    for (const year of analysis.yearlyData) {
      assert.equal(year.issues, year.regularIssues + year.specialIssues + year.supplements);
      assert.match(year.notes || '', /Synthetic demonstration data; not observed archive evidence/);
    }
  }
});
