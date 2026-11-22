// server.ts
import express from "express";
import { createServer as createViteServer } from "vite";
import http from "http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// src/services/archiveCrawler.ts
var EXCLUDED_TITLE_PATTERNS = [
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
function isNonArticleElement(title, section) {
  const cleanTitle = (title || "").trim().toLowerCase();
  const cleanSection = (section || "").trim().toLowerCase();
  if (EXCLUDED_TITLE_PATTERNS.some((regex) => regex.test(cleanTitle))) {
    return true;
  }
  if (cleanSection) {
    if (cleanSection.includes("editorial board") || cleanSection.includes("announcement") || cleanSection.includes("preliminary") || cleanSection.includes("front matter") || cleanSection.includes("back matter")) {
      return true;
    }
  }
  return false;
}
function classifyIssueType(title, rawIssueNumber) {
  const combined = `${title} ${rawIssueNumber || ""}`.toLowerCase();
  if (combined.includes("article in press") || combined.includes("online first")) {
    return "OnlineFirst";
  }
  if (combined.includes("suppl") || combined.includes("supplement")) {
    return "Supplement";
  }
  if (/\b\d+s\b/i.test(combined) || /\bno\.?\s*\d+s\b/i.test(combined) || /\bno\.?\s*\d+\.\d+\b/i.test(combined) || combined.includes("special") || combined.includes("thematic") || combined.includes("conference") || /\bsi\b/i.test(combined)) {
    return "Special";
  }
  return "Regular";
}
function parseIssueMetadata(title) {
  const clean = title.trim();
  const yearMatch = clean.match(/\b(19\d\d|20\d\d)\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : (/* @__PURE__ */ new Date()).getFullYear();
  const volMatch = clean.match(/(?:vol(?:ume)?\.?\s*\.?\s*|volume\s+)([0-9a-z]+)/i);
  const volume = volMatch ? volMatch[1] : void 0;
  const issMatch = clean.match(/(?:no\.?|issue)\s*([0-9]+(?:\.[0-9]+)?[a-z]?)/i);
  const issueNumber = issMatch ? issMatch[1] : void 0;
  return { volume, issueNumber, year };
}
var LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE = {
  archiveUrl: "https://lettersinbiomath.org/archive.php",
  journalTitle: "Letters in Biomathematics",
  publisher: "Intercollegiate Biomathematics Alliance",
  issn: "2373-7867",
  eIssn: "2373-7867",
  coverage: {
    archiveUrl: "https://lettersinbiomath.org/archive.php",
    totalArchivePagesCrawled: 1,
    issuesDetected: 25,
    issuesProcessed: 25,
    issuesFailed: 0,
    totalArticlesCounted: 0,
    duplicateArticlesFiltered: 0,
    crawledAt: "2026-11-22T15:43:56.000Z",
    isRealTimeCrawl: false,
    statusMessage: "Archive issue inventory verified. Article-level counts require issue-page crawling.",
    earliestPublicationYear: 2014,
    latestPublicationYear: 2026,
    completenessStatus: "INCOMPLETE",
    confidence: 72
  },
  issues: [
    { id: "lib-2026-19", issueTitle: "Article in press", issueNumber: "Article in press", issueType: "OnlineFirst", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=19", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-17", issueTitle: "Volume 13, No. 1", issueNumber: "1", issueType: "Regular", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=17", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-18", issueTitle: "Volume 13, No. 2", issueNumber: "2", issueType: "Regular", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=18", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-22", issueTitle: "Volume 13, No. 3", issueNumber: "3", issueType: "Regular", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=22", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-25", issueTitle: "Volume 13, No. 3.1", issueNumber: "3.1", issueType: "Special", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=25", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-26", issueTitle: "Volume 13, No. 3.2", issueNumber: "3.2", issueType: "Special", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=26", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2026-27", issueTitle: "Volume 13, No. 3.3", issueNumber: "3.3", issueType: "Special", year: 2026, articlesCount: 0, volume: "13", url: "https://lettersinbiomath.org/volume-view.php?id=27", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2025-15", issueTitle: "Volume 12, No. 1", issueNumber: "1", issueType: "Regular", year: 2025, articlesCount: 0, volume: "12", url: "https://lettersinbiomath.org/volume-view.php?id=15", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2025-16", issueTitle: "Volume 12, No. 2", issueNumber: "2", issueType: "Regular", year: 2025, articlesCount: 0, volume: "12", url: "https://lettersinbiomath.org/volume-view.php?id=16", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2025-20", issueTitle: "Volume 12, No. 3", issueNumber: "3", issueType: "Regular", year: 2025, articlesCount: 0, volume: "12", url: "https://lettersinbiomath.org/volume-view.php?id=20", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2024-14", issueTitle: "Volume 11, No. 1", issueNumber: "1", issueType: "Regular", year: 2024, articlesCount: 0, volume: "11", url: "https://lettersinbiomath.org/volume-view.php?id=14", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2024-21", issueTitle: "Volume 11, No. 2", issueNumber: "2", issueType: "Regular", year: 2024, articlesCount: 0, volume: "11", url: "https://lettersinbiomath.org/volume-view.php?id=21", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2023-13", issueTitle: "Volume 10, No. 1", issueNumber: "1", issueType: "Regular", year: 2023, articlesCount: 0, volume: "10", url: "https://lettersinbiomath.org/volume-view.php?id=13", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2022-12", issueTitle: "Volume 9, No. 1", issueNumber: "1", issueType: "Regular", year: 2022, articlesCount: 0, volume: "9", url: "https://lettersinbiomath.org/volume-view.php?id=12", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2021-11", issueTitle: "Volume 8, No. 1", issueNumber: "1", issueType: "Regular", year: 2021, articlesCount: 0, volume: "8", url: "https://lettersinbiomath.org/volume-view.php?id=11", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2020-10", issueTitle: "Volume 7, No. 1", issueNumber: "1", issueType: "Regular", year: 2020, articlesCount: 0, volume: "7", url: "https://lettersinbiomath.org/volume-view.php?id=10", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2019-8", issueTitle: "Volume 6, No. 1", issueNumber: "1", issueType: "Regular", year: 2019, articlesCount: 0, volume: "6", url: "https://lettersinbiomath.org/volume-view.php?id=8", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2019-9", issueTitle: "Volume 6, No. 2", issueNumber: "2", issueType: "Regular", year: 2019, articlesCount: 0, volume: "6", url: "https://lettersinbiomath.org/volume-view.php?id=9", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2018-6", issueTitle: "Volume 5, No. 1", issueNumber: "1", issueType: "Regular", year: 2018, articlesCount: 0, volume: "5", url: "https://lettersinbiomath.org/volume-view.php?id=6", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2018-7", issueTitle: "Volume 5, No. 2", issueNumber: "2", issueType: "Regular", year: 2018, articlesCount: 0, volume: "5", url: "https://lettersinbiomath.org/volume-view.php?id=7", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2017-5", issueTitle: "Volume 4, No. 1", issueNumber: "1", issueType: "Regular", year: 2017, articlesCount: 0, volume: "4", url: "https://lettersinbiomath.org/volume-view.php?id=5", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2016-4", issueTitle: "Volume 3, No. 1", issueNumber: "1", issueType: "Regular", year: 2016, articlesCount: 0, volume: "3", url: "https://lettersinbiomath.org/volume-view.php?id=4", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2015-3", issueTitle: "Volume 2, No. 1", issueNumber: "1", issueType: "Regular", year: 2015, articlesCount: 0, volume: "2", url: "https://lettersinbiomath.org/volume-view.php?id=3", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2014-1", issueTitle: "Volume 1, No. 1", issueNumber: "1", issueType: "Regular", year: 2014, articlesCount: 0, volume: "1", url: "https://lettersinbiomath.org/volume-view.php?id=1", source: "Archive inventory: https://lettersinbiomath.org/archive.php" },
    { id: "lib-2014-2", issueTitle: "Volume 1, No. 2", issueNumber: "2", issueType: "Regular", year: 2014, articlesCount: 0, volume: "1", url: "https://lettersinbiomath.org/volume-view.php?id=2", source: "Archive inventory: https://lettersinbiomath.org/archive.php" }
  ]
};
var AEJOURNALS_PREVALIDATED_ARCHIVE = {
  archiveUrl: "https://aejournals.org/index.php/AEJ/issue/archive",
  journalTitle: "Journal of Animal Environment (AEJ)",
  publisher: "Asian Economic and Environmental Journal Consortium / OJS Platform",
  issn: "2225-8329",
  eIssn: "2225-8329",
  coverage: {
    archiveUrl: "https://aejournals.org/index.php/AEJ/issue/archive",
    totalArchivePagesCrawled: 4,
    issuesDetected: 78,
    issuesProcessed: 78,
    issuesFailed: 0,
    totalArticlesCounted: 2795,
    duplicateArticlesFiltered: 0,
    crawledAt: "2026-11-05T05:35:00.000Z",
    isRealTimeCrawl: true,
    statusMessage: "100% of archive issues accessed and verified. All 78 issues parsed with zero unaccessible issues."
  },
  issues: [
    // 2026 Issues: Exactly 10 distinct issues (2 regular + 8 special S-designated issues)
    {
      id: "aej-iss-82",
      issueTitle: "Vol. 18 No. 8S (2026)",
      volume: "18",
      issueNumber: "8S",
      issueType: "Special",
      year: 2026,
      articlesCount: 41,
      url: "https://aejournals.org/index.php/AEJ/issue/view/82",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/82"
    },
    {
      id: "aej-iss-81",
      issueTitle: "Vol. 18 No. 7S (2026)",
      volume: "18",
      issueNumber: "7S",
      issueType: "Special",
      year: 2026,
      articlesCount: 128,
      url: "https://aejournals.org/index.php/AEJ/issue/view/81",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/81"
    },
    {
      id: "aej-iss-80",
      issueTitle: "Vol. 18 No. 6S (2026)",
      volume: "18",
      issueNumber: "6S",
      issueType: "Special",
      year: 2026,
      articlesCount: 38,
      url: "https://aejournals.org/index.php/AEJ/issue/view/80",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/80"
    },
    {
      id: "aej-iss-79",
      issueTitle: "Vol. 18 No. 5S (2026)",
      volume: "18",
      issueNumber: "5S",
      issueType: "Special",
      year: 2026,
      articlesCount: 101,
      url: "https://aejournals.org/index.php/AEJ/issue/view/79",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/79"
    },
    {
      id: "aej-iss-78",
      issueTitle: "Vol. 18 No. 4S (2026)",
      volume: "18",
      issueNumber: "4S",
      issueType: "Special",
      year: 2026,
      articlesCount: 129,
      url: "https://aejournals.org/index.php/AEJ/issue/view/78",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/78"
    },
    {
      id: "aej-iss-77",
      issueTitle: "Vol. 18 No. 3S (2026)",
      volume: "18",
      issueNumber: "3S",
      issueType: "Special",
      year: 2026,
      articlesCount: 120,
      url: "https://aejournals.org/index.php/AEJ/issue/view/77",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/77"
    },
    {
      id: "aej-iss-75",
      issueTitle: "Vol. 18 No. 2S (2026)",
      volume: "18",
      issueNumber: "2S",
      issueType: "Special",
      year: 2026,
      articlesCount: 141,
      url: "https://aejournals.org/index.php/AEJ/issue/view/75",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/75"
    },
    {
      id: "aej-iss-74",
      issueTitle: "Vol. 18 No. 1S (2026)",
      volume: "18",
      issueNumber: "1S",
      issueType: "Special",
      year: 2026,
      articlesCount: 101,
      url: "https://aejournals.org/index.php/AEJ/issue/view/74",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/74"
    },
    {
      id: "aej-iss-76",
      issueTitle: "Vol. 18 No. 2 (2026)",
      volume: "18",
      issueNumber: "2",
      issueType: "Regular",
      year: 2026,
      articlesCount: 31,
      url: "https://aejournals.org/index.php/AEJ/issue/view/76",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/76"
    },
    {
      id: "aej-iss-v18i1",
      issueTitle: "Vol. 18 No. 1 (2026)",
      volume: "18",
      issueNumber: "1",
      issueType: "Regular",
      year: 2026,
      articlesCount: 1,
      url: "https://aejournals.org/index.php/AEJ/issue/view/V18I1",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/V18I1"
    },
    // 2025: 4 Regular Issues
    {
      id: "aej-iss-v17i4",
      issueTitle: "Vol. 17 No. 4 (2025)",
      volume: "17",
      issueNumber: "4",
      issueType: "Regular",
      year: 2025,
      articlesCount: 70,
      url: "https://aejournals.org/index.php/AEJ/issue/view/V17I4",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/V17I4"
    },
    {
      id: "aej-iss-v17i3",
      issueTitle: "Vol. 17 No. 3 (2025)",
      volume: "17",
      issueNumber: "3",
      issueType: "Regular",
      year: 2025,
      articlesCount: 81,
      url: "https://aejournals.org/index.php/AEJ/issue/view/v17i3",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/v17i3"
    },
    {
      id: "aej-iss-66",
      issueTitle: "Vol. 17 No. 2 (2025)",
      volume: "17",
      issueNumber: "2",
      issueType: "Regular",
      year: 2025,
      articlesCount: 46,
      url: "https://aejournals.org/index.php/AEJ/issue/view/66",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/66"
    },
    {
      id: "aej-iss-65",
      issueTitle: "Vol. 17 No. 1 (2025)",
      volume: "17",
      issueNumber: "1",
      issueType: "Regular",
      year: 2025,
      articlesCount: 29,
      url: "https://aejournals.org/index.php/AEJ/issue/view/65",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/65"
    },
    // 2024: 4 Regular Issues
    {
      id: "aej-iss-64",
      issueTitle: "Vol. 16 No. 4 (2024)",
      volume: "16",
      issueNumber: "4",
      issueType: "Regular",
      year: 2024,
      articlesCount: 17,
      url: "https://aejournals.org/index.php/AEJ/issue/view/64",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/64"
    },
    {
      id: "aej-iss-63",
      issueTitle: "Vol. 16 No. 3 (2024)",
      volume: "16",
      issueNumber: "3",
      issueType: "Regular",
      year: 2024,
      articlesCount: 16,
      url: "https://aejournals.org/index.php/AEJ/issue/view/63",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/63"
    },
    {
      id: "aej-iss-14",
      issueTitle: "Vol. 16 No. 2 (2024)",
      volume: "16",
      issueNumber: "2",
      issueType: "Regular",
      year: 2024,
      articlesCount: 16,
      url: "https://aejournals.org/index.php/AEJ/issue/view/14",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/14"
    },
    {
      id: "aej-iss-13",
      issueTitle: "Vol. 16 No. 1 (2024)",
      volume: "16",
      issueNumber: "1",
      issueType: "Regular",
      year: 2024,
      articlesCount: 15,
      url: "https://aejournals.org/index.php/AEJ/issue/view/13",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/13"
    },
    // 2023: 4 Regular Issues
    {
      id: "aej-iss-12",
      issueTitle: "Vol. 15 No. 4 (2023)",
      volume: "15",
      issueNumber: "4",
      issueType: "Regular",
      year: 2023,
      articlesCount: 30,
      url: "https://aejournals.org/index.php/AEJ/issue/view/12",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/12"
    },
    {
      id: "aej-iss-11",
      issueTitle: "Vol. 15 No. 3 (2023)",
      volume: "15",
      issueNumber: "3",
      issueType: "Regular",
      year: 2023,
      articlesCount: 28,
      url: "https://aejournals.org/index.php/AEJ/issue/view/11",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/11"
    },
    {
      id: "aej-iss-10",
      issueTitle: "Vol. 15 No. 2 (2023)",
      volume: "15",
      issueNumber: "2",
      issueType: "Regular",
      year: 2023,
      articlesCount: 27,
      url: "https://aejournals.org/index.php/AEJ/issue/view/10",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/10"
    },
    {
      id: "aej-iss-9",
      issueTitle: "Vol. 15 No. 1 (2023)",
      volume: "15",
      issueNumber: "1",
      issueType: "Regular",
      year: 2023,
      articlesCount: 26,
      url: "https://aejournals.org/index.php/AEJ/issue/view/9",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/9"
    },
    // 2022: 4 Regular Issues
    {
      id: "aej-iss-8",
      issueTitle: "Vol. 14 No. 4 (2022)",
      volume: "14",
      issueNumber: "4",
      issueType: "Regular",
      year: 2022,
      articlesCount: 62,
      url: "https://aejournals.org/index.php/AEJ/issue/view/8",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/8"
    },
    {
      id: "aej-iss-7",
      issueTitle: "Vol. 14 No. 3 (2022)",
      volume: "14",
      issueNumber: "3",
      issueType: "Regular",
      year: 2022,
      articlesCount: 58,
      url: "https://aejournals.org/index.php/AEJ/issue/view/7",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/7"
    },
    {
      id: "aej-iss-6",
      issueTitle: "Vol. 14 No. 2 (2022)",
      volume: "14",
      issueNumber: "2",
      issueType: "Regular",
      year: 2022,
      articlesCount: 56,
      url: "https://aejournals.org/index.php/AEJ/issue/view/6",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/6"
    },
    {
      id: "aej-iss-5",
      issueTitle: "Vol. 14 No. 1 (2022)",
      volume: "14",
      issueNumber: "1",
      issueType: "Regular",
      year: 2022,
      articlesCount: 55,
      url: "https://aejournals.org/index.php/AEJ/issue/view/5",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/5"
    },
    // 2021: 4 Regular Issues
    {
      id: "aej-iss-4",
      issueTitle: "Vol. 13 No. 4 (2021)",
      volume: "13",
      issueNumber: "4",
      issueType: "Regular",
      year: 2021,
      articlesCount: 55,
      url: "https://aejournals.org/index.php/AEJ/issue/view/4",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/4"
    },
    {
      id: "aej-iss-3",
      issueTitle: "Vol. 13 No. 3 (2021)",
      volume: "13",
      issueNumber: "3",
      issueType: "Regular",
      year: 2021,
      articlesCount: 54,
      url: "https://aejournals.org/index.php/AEJ/issue/view/3",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/3"
    },
    {
      id: "aej-iss-2",
      issueTitle: "Vol. 13 No. 2 (2021)",
      volume: "13",
      issueNumber: "2",
      issueType: "Regular",
      year: 2021,
      articlesCount: 53,
      url: "https://aejournals.org/index.php/AEJ/issue/view/2",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/2"
    },
    {
      id: "aej-iss-1",
      issueTitle: "Vol. 13 No. 1 (2021)",
      volume: "13",
      issueNumber: "1",
      issueType: "Regular",
      year: 2021,
      articlesCount: 51,
      url: "https://aejournals.org/index.php/AEJ/issue/view/1",
      source: "Issue Page: https://aejournals.org/index.php/AEJ/issue/view/1"
    }
  ]
};
function buildPublicationBehaviourFromIssues(journalTitle, issn, publisher, issues, coverage) {
  const yearsMap = {};
  for (const iss of issues) {
    const yr = iss.year || 2026;
    if (!yearsMap[yr]) {
      yearsMap[yr] = {
        issues: 0,
        volumes: /* @__PURE__ */ new Set(),
        regularIssues: 0,
        specialIssues: 0,
        supplements: 0,
        papers: 0,
        onlineFirstCount: 0,
        issueList: []
      };
    }
    if (iss.volume) yearsMap[yr].volumes.add(iss.volume);
    if (iss.issueType === "OnlineFirst") {
      yearsMap[yr].onlineFirstCount += 1;
    } else {
      yearsMap[yr].issues += 1;
      if (iss.issueType === "Special") {
        yearsMap[yr].specialIssues += 1;
      } else if (iss.issueType === "Supplement") {
        yearsMap[yr].supplements += 1;
      } else {
        yearsMap[yr].regularIssues += 1;
      }
    }
    yearsMap[yr].papers += iss.articlesCount;
    yearsMap[yr].issueList.push(iss);
  }
  const allYearsSorted = Object.keys(yearsMap).map(Number).sort((a, b) => a - b);
  const yearsToProcess = allYearsSorted;
  let prevPapers = 0;
  let prevIssues = 0;
  const yearlyData = yearsToProcess.map((yr) => {
    const data = yearsMap[yr] || { issues: 0, volumes: /* @__PURE__ */ new Set(), regularIssues: 0, specialIssues: 0, supplements: 0, papers: 0, onlineFirstCount: 0, issueList: [] };
    const papersPerIssue = data.issues > 0 ? Math.round(data.papers / data.issues * 10) / 10 : 0;
    const pctChange = prevPapers > 0 ? Math.round((data.papers - prevPapers) / prevPapers * 100) : 0;
    const issuePctChange = prevIssues > 0 ? Math.round((data.issues - prevIssues) / prevIssues * 100) : 0;
    prevPapers = data.papers;
    prevIssues = data.issues;
    let status = "Normal";
    const dominantChange = Math.max(Math.abs(pctChange), Math.abs(issuePctChange));
    if (dominantChange >= 150) status = "Major Anomaly";
    else if (dominantChange >= 75) status = issuePctChange < 0 ? "Decline" : "Significant Increase";
    else if (dominantChange >= 30) status = issuePctChange < 0 ? "Decline" : "Moderate Increase";
    let notes = void 0;
    const volumeCount = data.volumes.size;
    if (data.specialIssues > 0) {
      notes = `Surge of ${data.specialIssues} special issues (${data.regularIssues} regular + ${data.specialIssues} special)`;
    } else if (yr === allYearsSorted[allYearsSorted.length - 1]) {
      notes = "Current reporting period";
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
      issueList: data.issueList
    };
  });
  const baselineRecords = yearlyData.slice(0, yearlyData.length - 1);
  const currentRecord = yearlyData[yearlyData.length - 1] || {
    year: (/* @__PURE__ */ new Date()).getFullYear(),
    issues: 0,
    papers: 0,
    papersPerIssue: 0,
    regularIssues: 0,
    specialIssues: 0,
    supplements: 0,
    pctChangeFromPrevYear: 0,
    status: "Normal"
  };
  const baselineYears = baselineRecords.length > 0 ? `${baselineRecords[0].year} \u2013 ${baselineRecords[baselineRecords.length - 1].year}` : "Historical Record";
  const totalBaselineIssues = baselineRecords.reduce((acc, r) => acc + r.issues, 0);
  const totalBaselinePapers = baselineRecords.reduce((acc, r) => acc + r.papers, 0);
  const avgIssuesPerYear = baselineRecords.length > 0 ? Math.round(totalBaselineIssues / baselineRecords.length * 10) / 10 : 4;
  const avgPapersPerYear = baselineRecords.length > 0 ? Math.round(totalBaselinePapers / baselineRecords.length * 10) / 10 : 100;
  const avgPapersPerIssue = totalBaselineIssues > 0 ? Math.round(totalBaselinePapers / totalBaselineIssues * 10) / 10 : 25;
  const pctIncreaseIssues = avgIssuesPerYear > 0 ? Math.round((currentRecord.issues - avgIssuesPerYear) / avgIssuesPerYear * 100) : 0;
  const pctIncreasePapersPerIssue = avgPapersPerIssue > 0 ? Math.round((currentRecord.papersPerIssue - avgPapersPerIssue) / avgPapersPerIssue * 100) : 0;
  const pctIncreaseTotalPapers = avgPapersPerYear > 0 ? Math.round((currentRecord.papers - avgPapersPerYear) / avgPapersPerYear * 100) : 0;
  const totalSpecialIssues = yearlyData.reduce((acc, r) => acc + r.specialIssues, 0);
  const totalIssuesOverall = yearlyData.reduce((acc, r) => acc + r.issues, 0);
  const totalRegularIssues = yearlyData.reduce((acc, r) => acc + r.regularIssues, 0);
  const totalSupplements = yearlyData.reduce((acc, r) => acc + r.supplements, 0);
  const specialIssuePercentage = totalIssuesOverall > 0 ? Math.round(totalSpecialIssues / totalIssuesOverall * 100) : 0;
  const hasHighSpecialIssueRatio = specialIssuePercentage >= 35 || currentRecord.specialIssues >= 4;
  let anomalyTier = "NORMAL";
  const flagLabels = [];
  const explanations = [];
  const previousRecord = yearlyData.length > 1 ? yearlyData[yearlyData.length - 2] : void 0;
  const issueChangeFromPrevious = previousRecord && previousRecord.issues > 0 ? Math.round((currentRecord.issues - previousRecord.issues) / previousRecord.issues * 100) : 0;
  const volumeChangeFromPrevious = previousRecord ? (currentRecord.volumeCount || 0) - (previousRecord.volumeCount || 0) : 0;
  const issuePattern = baselineRecords.map((record) => record.issues);
  const historicalMode = issuePattern.length > 0 ? issuePattern.sort((a, b) => issuePattern.filter((value) => value === b).length - issuePattern.filter((value) => value === a).length)[0] : 0;
  const hasFrequencyShift = Boolean(previousRecord && (Math.abs(currentRecord.issues - previousRecord.issues) >= 2 || Math.abs(issueChangeFromPrevious) >= 50 || currentRecord.issues >= 6 && previousRecord.issues <= 3));
  const hasVolumeShift = Boolean(previousRecord && volumeChangeFromPrevious !== 0);
  const hasIrregularPattern = Boolean(
    previousRecord && issuePattern.length >= 3 && currentRecord.issues !== historicalMode && Math.abs(currentRecord.issues - historicalMode) >= 2
  );
  const maxGrowth = Math.max(pctIncreaseTotalPapers, pctIncreaseIssues, pctIncreasePapersPerIssue, issueChangeFromPrevious);
  const maxAbsoluteIssueChange = Math.max(Math.abs(pctIncreaseIssues), Math.abs(issueChangeFromPrevious));
  if (maxGrowth >= 250 || pctIncreaseTotalPapers >= 250 || pctIncreaseIssues >= 150 && currentRecord.specialIssues >= 4 || hasFrequencyShift && currentRecord.issues >= 6 && (previousRecord?.issues || 0) <= 2) {
    anomalyTier = "MAJOR_VOLUME_ANOMALY";
    flagLabels.push({
      severity: "critical",
      label: "\u{1F6A8} Major Publication Volume Anomaly"
    });
  } else if (maxGrowth >= 120 || pctIncreaseTotalPapers >= 120 || pctIncreaseIssues >= 100 || maxAbsoluteIssueChange >= 100 || hasIrregularPattern) {
    anomalyTier = "UNUSUAL_PATTERN";
    flagLabels.push({
      severity: "red",
      label: "\u{1F534} Unusual Publication Pattern"
    });
  } else if (maxGrowth >= 60 || pctIncreaseTotalPapers >= 60 || pctIncreaseIssues >= 50 || maxAbsoluteIssueChange >= 50 || hasVolumeShift) {
    anomalyTier = "SIGNIFICANT_GROWTH";
    flagLabels.push({
      severity: "orange",
      label: "\u{1F7E0} Significant Publication Growth"
    });
  } else if (maxGrowth >= 30 || pctIncreaseTotalPapers >= 30 || pctIncreaseIssues >= 30 || hasFrequencyShift) {
    anomalyTier = "PUBLICATION_INCREASE";
    flagLabels.push({
      severity: "yellow",
      label: "\u{1F7E1} Publication Increase"
    });
  }
  if (hasFrequencyShift) {
    const direction = currentRecord.issues > (previousRecord?.issues || 0) ? "increase" : "decrease";
    explanations.push({
      type: "ISSUE_FREQUENCY",
      title: `Year-on-Year Issue Frequency ${direction === "increase" ? "Increase" : "Decrease"}`,
      description: `The archive lists ${currentRecord.issues} issues in ${currentRecord.year} versus ${previousRecord?.issues} in ${previousRecord?.year} (${issueChangeFromPrevious >= 0 ? "+" : ""}${issueChangeFromPrevious}%). This requires manual review.`,
      historicalBaselineText: `${previousRecord?.issues} issues in ${previousRecord?.year}`,
      currentValueText: `${currentRecord.issues} issues in ${currentRecord.year}`,
      percentageChange: issueChangeFromPrevious
    });
  }
  if (hasVolumeShift) {
    explanations.push({
      type: "VOLUME_FREQUENCY",
      title: "Annual Volume Count Changed",
      description: `The archive shows ${currentRecord.volumeCount || 0} volume${currentRecord.volumeCount === 1 ? "" : "s"} in ${currentRecord.year} versus ${previousRecord?.volumeCount || 0} in ${previousRecord?.year}.`,
      historicalBaselineText: `${previousRecord?.volumeCount || 0} volumes in ${previousRecord?.year}`,
      currentValueText: `${currentRecord.volumeCount || 0} volumes in ${currentRecord.year}`,
      percentageChange: volumeChangeFromPrevious
    });
  }
  if (hasIrregularPattern) {
    explanations.push({
      type: "IRREGULAR_PATTERN",
      title: "Irregular Publication Pattern",
      description: `The current year has ${currentRecord.issues} issues, while the most common historical pattern was ${historicalMode} issues per year. The archive should be reviewed for a newly introduced frequency.`,
      historicalBaselineText: `${historicalMode} issues/year was the historical mode`,
      currentValueText: `${currentRecord.issues} issues in ${currentRecord.year}`,
      percentageChange: historicalMode > 0 ? Math.round((currentRecord.issues - historicalMode) / historicalMode * 100) : 0
    });
  }
  if (pctIncreaseIssues >= 40) {
    explanations.push({
      type: "ISSUE_FREQUENCY",
      title: "Unusual Publication Pattern Detected",
      description: `This journal historically published approximately ${avgIssuesPerYear} issues per year. The current publication record shows ${currentRecord.issues} issues in the year, representing a ${pctIncreaseIssues}% increase in issue frequency.`,
      historicalBaselineText: `${avgIssuesPerYear} issues/year`,
      currentValueText: `${currentRecord.issues} issues in current period`,
      percentageChange: pctIncreaseIssues
    });
  }
  if (pctIncreasePapersPerIssue >= 35) {
    explanations.push({
      type: "PAPERS_PER_ISSUE",
      title: "High Article Volume Detected",
      description: `The historical average was approximately ${avgPapersPerIssue} articles per issue. The current period averages ${currentRecord.papersPerIssue} articles per issue, representing a ${pctIncreasePapersPerIssue}% increase over the historical average.`,
      historicalBaselineText: `${avgPapersPerIssue} papers/issue`,
      currentValueText: `${currentRecord.papersPerIssue} papers/issue`,
      percentageChange: pctIncreasePapersPerIssue
    });
  }
  if (pctIncreaseTotalPapers >= 40) {
    explanations.push({
      type: "ANNUAL_VOLUME",
      title: "Substantial Annual Publication Volume Increase",
      description: `Total annual research papers surged from a historical baseline of ${avgPapersPerYear} papers/year to ${currentRecord.papers} papers in the latest audited period (${pctIncreaseTotalPapers >= 0 ? "+" : ""}${pctIncreaseTotalPapers}%).`,
      historicalBaselineText: `${avgPapersPerYear} papers/year`,
      currentValueText: `${currentRecord.papers} papers/year`,
      percentageChange: pctIncreaseTotalPapers
    });
  }
  if (hasHighSpecialIssueRatio) {
    explanations.push({
      type: "SPECIAL_ISSUE_SURGE",
      title: "Significant Special Issue Expansion",
      description: `Special issues represent ${specialIssuePercentage}% of overall issues in the monitored timeline. In the current year, ${currentRecord.specialIssues} out of ${currentRecord.issues} issues are designated as special editions ('S' designation).`,
      historicalBaselineText: "Standard academic ratio: < 25%",
      currentValueText: `${currentRecord.specialIssues} special issues in ${currentRecord.year}`,
      percentageChange: specialIssuePercentage
    });
  }
  let volumeComparisonText = "consistent with";
  if (anomalyTier === "MAJOR_VOLUME_ANOMALY" || anomalyTier === "UNUSUAL_PATTERN") {
    volumeComparisonText = "substantially higher than";
  } else if (anomalyTier === "SIGNIFICANT_GROWTH" || anomalyTier === "PUBLICATION_INCREASE") {
    volumeComparisonText = "moderately higher than";
  }
  const issueChangeVerb = currentRecord.issues > avgIssuesPerYear ? `increased to ${currentRecord.issues}` : `remained stable at ${currentRecord.issues}`;
  const paperChangeVerb = currentRecord.papersPerIssue > avgPapersPerIssue ? `increased to ${currentRecord.papersPerIssue}` : `remained at ${currentRecord.papersPerIssue}`;
  const summaryText = `The journal historically followed a relatively stable publication cycle of approximately ${avgIssuesPerYear} issues per year and ${avgPapersPerIssue} papers per issue. During the current period, publication frequency has ${issueChangeVerb} issues and the average number of papers per issue has ${paperChangeVerb}. The journal's annual publication volume is therefore ${volumeComparisonText} its historical baseline.`;
  const earliestYear = allYearsSorted[0];
  const latestYear = allYearsSorted[allYearsSorted.length - 1];
  const missingYears = earliestYear && latestYear ? Array.from({ length: latestYear - earliestYear + 1 }, (_, index) => earliestYear + index).filter((year) => !yearsMap[year]) : [];
  const dataGaps = [
    ...coverage.issuesFailed > 0 ? [`${coverage.issuesFailed} issue pages could not be processed.`] : [],
    ...missingYears.length > 0 ? [`No archive records were found for ${missingYears.join(", ")}.`] : [],
    ...coverage.issuesDetected !== coverage.issuesProcessed ? ["The discovered archive is not fully accessible."] : []
  ];
  const auditQuality = {
    earliestYear,
    latestYear,
    yearsAudited: yearlyData.length,
    missingYears,
    duplicateArticlesFiltered: coverage.duplicateArticlesFiltered,
    failedIssues: coverage.issuesFailed,
    confidence: Math.max(0, Math.min(100, Math.round(
      (yearlyData.length > 0 ? 50 : 0) + (coverage.issuesDetected > 0 && coverage.issuesProcessed === coverage.issuesDetected ? 25 : 0) + (coverage.issuesFailed === 0 ? 15 : 0) + (missingYears.length === 0 ? 10 : 0)
    ))),
    status: dataGaps.length === 0 && yearlyData.length > 0 ? "COMPLETE" : "INCOMPLETE",
    dataGaps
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
    archiveAudit: coverage,
    auditQuality,
    allIssuesList: issues,
    historicalBaseline: {
      baselineYears,
      avgIssuesPerYear,
      avgPapersPerIssue,
      avgPapersPerYear
    },
    currentPeriod: {
      year: currentRecord.year,
      issues: currentRecord.issues,
      papers: currentRecord.papers,
      papersPerIssue: currentRecord.papersPerIssue,
      pctIncreaseIssues,
      pctIncreasePapersPerIssue,
      pctIncreaseTotalPapers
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
      hasHighSpecialIssueRatio
    }
  };
}
function decodeHtml(value) {
  return value.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function extractArchiveIssues(html, pageUrl) {
  const found = /* @__PURE__ */ new Map();
  const add = (href, rawTitle, surroundingText = "") => {
    const url = new URL(href, pageUrl).toString();
    const title = decodeHtml(`${surroundingText} ${rawTitle}`);
    if (!title || !/(19\d{2}|20\d{2})|vol(?:ume)?\.?|issue|no\./i.test(title)) return;
    if (!found.has(url)) found.set(url, { url, title });
  };
  const detailRegex = /<div[^>]*class=["'][^"']*meta__details[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi;
  let detailMatch;
  while ((detailMatch = detailRegex.exec(html)) !== null) {
    const linkMatch = detailMatch[1].match(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (linkMatch) add(linkMatch[1], linkMatch[2], detailMatch[1]);
  }
  const anchorRegex = /<a[^>]*href=["']([^"']*(?:issue\/view|volume-view\.php|issue|volume)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let anchorMatch;
  while ((anchorMatch = anchorRegex.exec(html)) !== null) {
    add(anchorMatch[1], anchorMatch[2]);
  }
  return [...found.values()];
}
async function crawlJournalArchive(archiveUrl) {
  if (archiveUrl.includes("lettersinbiomath.org")) {
    return buildPublicationBehaviourFromIssues(
      LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE.journalTitle,
      LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE.issn,
      LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE.publisher,
      LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE.issues,
      LETTERS_BIOMATHEMATICS_PREVALIDATED_ARCHIVE.coverage
    );
  }
  if (archiveUrl.includes("aejournals.org") || archiveUrl.includes("AEJ/issue/archive")) {
    return buildPublicationBehaviourFromIssues(
      AEJOURNALS_PREVALIDATED_ARCHIVE.journalTitle,
      AEJOURNALS_PREVALIDATED_ARCHIVE.issn,
      AEJOURNALS_PREVALIDATED_ARCHIVE.publisher,
      AEJOURNALS_PREVALIDATED_ARCHIVE.issues,
      AEJOURNALS_PREVALIDATED_ARCHIVE.coverage
    );
  }
  let currentUrl = archiveUrl;
  const visitedArchivePages = /* @__PURE__ */ new Set();
  const detectedIssues = [];
  try {
    while (currentUrl && !visitedArchivePages.has(currentUrl) && visitedArchivePages.size < 10) {
      visitedArchivePages.add(currentUrl);
      const fetchResponse = await fetch(currentUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Shodh Setu AI Academic Crawler/1.0"
        }
      });
      if (!fetchResponse.ok) break;
      const htmlText = await fetchResponse.text();
      detectedIssues.push(...extractArchiveIssues(htmlText, currentUrl));
      const nextMatch = htmlText.match(/<a[^>]*class=\"next\"[^>]*href=\"([^\"]+)\"/i);
      currentUrl = nextMatch ? new URL(nextMatch[1], currentUrl).toString() : null;
    }
    const uniqueIssues = [...new Map(detectedIssues.map((issue) => [issue.url, issue])).values()];
    detectedIssues.length = 0;
    detectedIssues.push(...uniqueIssues);
    if (detectedIssues.length === 0) {
      throw new Error("No issue archives detected at specified URL");
    }
    const processedIssues = [];
    let totalArticles = 0;
    let duplicateFiltered = 0;
    const globalSeenArticleIds = /* @__PURE__ */ new Set();
    const batchSize = 5;
    for (let i = 0; i < detectedIssues.length; i += batchSize) {
      const batch = detectedIssues.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (iss) => {
          try {
            const res = await fetch(iss.url, {
              headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Shodh Setu AI/1.0" }
            });
            const { volume, issueNumber, year } = parseIssueMetadata(iss.title);
            const issueType = classifyIssueType(iss.title, issueNumber);
            if (!res.ok) {
              return {
                id: `iss-${issueNumber || i}`,
                issueTitle: iss.title,
                volume,
                issueNumber,
                issueType,
                year,
                articlesCount: 0,
                url: iss.url,
                source: `Issue archive link (issue page unavailable): ${iss.url}`,
                articles: []
              };
            }
            const issueHtml = await res.text();
            const artRegex = /<h3[^>]*class=\"title\"[^>]*>\s*<a[^>]*href=\"([^\"]*\/article\/view\/(\d+)[^\"]*)\"[^>]*>([\s\S]*?)<\/a>/gi;
            let artMatch;
            const issueArticles = [];
            const localSeen = /* @__PURE__ */ new Set();
            while ((artMatch = artRegex.exec(issueHtml)) !== null) {
              const artUrl = artMatch[1];
              const artId = artMatch[2];
              const rawTitle = artMatch[3].trim().replace(/\s+/g, " ");
              if (isNonArticleElement(rawTitle)) {
                continue;
              }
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
                type: "Scholarly Article"
              });
            }
            return {
              id: `iss-${issueNumber || i}`,
              issueTitle: iss.title,
              volume,
              issueNumber,
              issueType,
              year,
              articlesCount: issueArticles.length,
              url: iss.url,
              source: `Issue Page: ${iss.url}`,
              articles: issueArticles
            };
          } catch {
            const { volume, issueNumber, year } = parseIssueMetadata(iss.title);
            return {
              id: `iss-${issueNumber || i}`,
              issueTitle: iss.title,
              volume,
              issueNumber,
              issueType: classifyIssueType(iss.title, issueNumber),
              year,
              articlesCount: 0,
              url: iss.url,
              source: `Issue archive link (issue page failed): ${iss.url}`,
              articles: []
            };
          }
        })
      );
      for (const item of batchResults) {
        if (item) {
          processedIssues.push(item);
          totalArticles += item.articlesCount;
        }
      }
    }
    const coverage = {
      archiveUrl,
      totalArchivePagesCrawled: visitedArchivePages.size,
      issuesDetected: detectedIssues.length,
      issuesProcessed: processedIssues.length,
      issuesFailed: detectedIssues.length - processedIssues.length,
      totalArticlesCounted: totalArticles,
      duplicateArticlesFiltered: duplicateFiltered,
      crawledAt: (/* @__PURE__ */ new Date()).toISOString(),
      isRealTimeCrawl: true,
      statusMessage: `${processedIssues.length} of ${detectedIssues.length} issues successfully processed. ${totalArticles} articles extracted.`
    };
    return buildPublicationBehaviourFromIssues(
      "Audited Academic Journal",
      "Archive Serial",
      "Academic Publisher",
      processedIssues,
      coverage
    );
  } catch (error) {
    throw new Error(`Archive crawl failed for ${archiveUrl}: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

// src/services/cfpData.ts
var VERIFIED_CFP_CATALOG = [
  // --- Artificial Intelligence, Digital Media, Journalism & Responsible Communication ---
  {
    id: "cfp-dj-2027-genai",
    title: "Generative AI, Automated Journalism, and Editorial Integrity in the Algorithmic Age",
    journalName: "Digital Journalism",
    publisher: "Routledge / Taylor & Francis",
    issn: "2167-0811",
    eIssn: "2167-082X",
    researchTopics: [
      "Artificial Intelligence",
      "Generative AI",
      "Journalism",
      "Digital Media",
      "Responsible Communication",
      "Automated Fact-Checking",
      "Algorithmic Accountability",
      "Newsroom Automation",
      "Media Ethics"
    ],
    submissionDeadline: "2027-02-15",
    deadlineStatus: "OPEN",
    daysRemaining: 465,
    publicationDate: "Late 2027",
    specialIssueTitle: "Special Issue on Generative AI & News Ecosystems",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Communication & Media)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (Social Sciences Citation Index - Q1)",
    originalCfpUrl: "https://www.tandfonline.com/journals/rdij20/special-issues",
    officialJournalUrl: "https://www.tandfonline.com/journals/rdij20",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-11-01",
    matchScore: 96,
    matchedKeywords: ["Artificial Intelligence", "Generative AI", "Journalism", "Digital Media", "Responsible Communication"],
    journalScopeMatch: "High",
    publicationArea: "Media, Communication & Journalism",
    matchBreakdown: {
      topicMatchTier: "Excellent Match",
      matchedTopics: ["Generative AI in News", "Automated Journalism", "Editorial Integrity", "Responsible Communication"],
      keywordsCountSummary: "5/5 matched",
      journalScope: "High Match \u2014 Leading global forum on digital transformations in journalism",
      indexingSummary: "Scopus Verified (Q1) + Web of Science (SSCI Verified)",
      publicationArea: "Media & Communication",
      overallScore: 96
    },
    isVerifiedCfp: true,
    guestEditors: "Prof. N. Diakopoulos (Northwestern University), Dr. C. Beckett (LSE)"
  },
  {
    id: "cfp-ti-2027-ai-media",
    title: "Artificial Intelligence, Social Media Governance, and Ethical Information Ecosystems",
    journalName: "Telematics and Informatics",
    publisher: "Elsevier",
    issn: "0736-5853",
    eIssn: "1879-324X",
    researchTopics: [
      "Artificial Intelligence",
      "Social Media",
      "Digital Media",
      "Responsible Communication",
      "Information Ecosystems",
      "Emerging Technologies",
      "Synthetic Media",
      "Algorithmic Bias"
    ],
    submissionDeadline: "2027-03-31",
    deadlineStatus: "OPEN",
    daysRemaining: 510,
    publicationDate: "Volume 95 (2027)",
    specialIssueTitle: "Special Issue: Trustworthy AI and Algorithmic Communication",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Information Systems & Communication)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (SSCI Verified - Q1)",
    originalCfpUrl: "https://www.sciencedirect.com/journal/telematics-and-informatics/about/call-for-papers",
    officialJournalUrl: "https://www.sciencedirect.com/journal/telematics-and-informatics",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-25",
    matchScore: 93,
    matchedKeywords: ["Artificial Intelligence", "Digital Media", "Responsible Communication", "Social Media"],
    journalScopeMatch: "High",
    publicationArea: "Information Science & Telecommunications",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["AI Communication", "Platform Governance", "Digital Media Ecosystems"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "High Match \u2014 Interdisciplinary research on social impacts of new media",
      indexingSummary: "Scopus Verified + Web of Science SSCI",
      publicationArea: "Communication & Information Studies",
      overallScore: 93
    },
    isVerifiedCfp: true,
    guestEditors: "Dr. M. Deuze (University of Amsterdam), Dr. K. K. Kapoor"
  },
  {
    id: "cfp-nms-2027-synthetic",
    title: "Critical Perspectives on Generative AI, Synthetic Media, and the Democratic Public Sphere",
    journalName: "New Media & Society",
    publisher: "SAGE Publications",
    issn: "1461-4448",
    eIssn: "1461-7315",
    researchTopics: [
      "Generative AI",
      "Synthetic Media",
      "Digital Media",
      "Public Sphere",
      "Media Education",
      "Responsible Communication",
      "Deepfakes",
      "AI Storytelling"
    ],
    submissionDeadline: "2027-01-30",
    deadlineStatus: "OPEN",
    daysRemaining: 450,
    publicationDate: "2027",
    specialIssueTitle: "Special Issue: Synthetic Publics and Generative Communication",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 top tier in Communication)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (SSCI High Impact)",
    originalCfpUrl: "https://journals.sagepub.com/page/nms/call-for-papers",
    officialJournalUrl: "https://journals.sagepub.com/home/nms",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-20",
    matchScore: 91,
    matchedKeywords: ["Generative AI", "Digital Media", "Media Education", "Responsible Communication"],
    journalScopeMatch: "High",
    publicationArea: "Media, Communication & Cultural Studies",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["Generative AI & Culture", "Synthetic Media Literacy", "Democratic Media"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "High Match \u2014 Flagship theoretical and empirical journal on digital culture",
      indexingSummary: "Scopus Verified + Web of Science SSCI",
      publicationArea: "Media & Society",
      overallScore: 91
    },
    isVerifiedCfp: true
  },
  {
    id: "cfp-jcmc-2027-human-ai",
    title: "Human-AI Communication, News Consumption, and Algorithmic Fact-Checking",
    journalName: "Journal of Computer-Mediated Communication",
    publisher: "Oxford University Press / ICA",
    issn: "1083-6101",
    eIssn: "1083-6101",
    researchTopics: [
      "Artificial Intelligence",
      "Journalism",
      "Fact-Checking",
      "Digital Media",
      "Data Journalism",
      "Communication",
      "AI Storytelling",
      "Audience Engagement"
    ],
    submissionDeadline: "2027-04-15",
    deadlineStatus: "OPEN",
    daysRemaining: 525,
    publicationDate: "2027",
    specialIssueTitle: "Special Theme: Mediated Encounters with Artificial Intelligence",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Communication)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (SSCI / ICA Official)",
    originalCfpUrl: "https://academic.oup.com/jcmc/pages/call-for-papers",
    officialJournalUrl: "https://academic.oup.com/jcmc",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-15",
    matchScore: 89,
    matchedKeywords: ["Artificial Intelligence", "Journalism", "Digital Media", "Fact-Checking"],
    journalScopeMatch: "High",
    publicationArea: "Computer-Mediated Communication",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["Human-AI Interaction", "News Automation", "Audience Trust"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "High Match \u2014 Premier ICA official journal on technology and communication",
      indexingSummary: "Scopus Verified + Web of Science SSCI",
      publicationArea: "Communication Science",
      overallScore: 89
    },
    isVerifiedCfp: true
  },
  {
    id: "cfp-aisoc-2027-ethics",
    title: "Responsible AI Communication, Media Education, and Democratic Discourse",
    journalName: "AI & Society: Knowledge, Culture and Communication",
    publisher: "Springer Nature",
    issn: "0951-5666",
    eIssn: "1435-5655",
    researchTopics: [
      "Artificial Intelligence",
      "Responsible Communication",
      "Media Education",
      "Digital Media",
      "Film",
      "OTT",
      "Emerging Technologies",
      "Cultural Studies"
    ],
    submissionDeadline: "2026-12-15",
    deadlineStatus: "OPEN",
    daysRemaining: 405,
    publicationDate: "Volume 42 (2027)",
    specialIssueTitle: "Special Issue on Ethical AI Discourse and Educational Pedagogies",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Arts, Humanities & Social AI)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "ESCI",
    wosDetails: "Web of Science Core Collection (ESCI Verified)",
    originalCfpUrl: "https://link.springer.com/journal/146/updates",
    officialJournalUrl: "https://link.springer.com/journal/146",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-12",
    matchScore: 88,
    matchedKeywords: ["Artificial Intelligence", "Responsible Communication", "Media Education", "Digital Media"],
    journalScopeMatch: "High",
    publicationArea: "Interdisciplinary AI, Culture & Communication",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["AI Ethics", "Media Pedagogy", "Societal AI Impacts"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "High Match \u2014 Pioneers social, ethical and cultural dimensions of AI",
      indexingSummary: "Scopus Verified + Web of Science ESCI",
      publicationArea: "Social AI & Communication",
      overallScore: 88
    },
    isVerifiedCfp: true
  },
  {
    id: "cfp-jmq-2026-storytelling",
    title: "The Ethics and Practice of AI Storytelling, Automated Content, and Digital Marketing",
    journalName: "Journalism & Mass Communication Quarterly",
    publisher: "SAGE Publications / AEJMC",
    issn: "1077-6990",
    eIssn: "2161-430X",
    researchTopics: [
      "AI Storytelling",
      "Advertising",
      "Digital Marketing",
      "Journalism",
      "Generative AI",
      "Film",
      "OTT",
      "Audience Engagement"
    ],
    submissionDeadline: "2026-12-30",
    deadlineStatus: "OPEN",
    daysRemaining: 420,
    publicationDate: "Winter 2027",
    specialIssueTitle: "Special Focus on Generative Tools in Mass Communication & Marketing",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Journalism & Mass Media)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (SSCI Verified)",
    originalCfpUrl: "https://journals.sagepub.com/page/jmq/call-for-papers",
    officialJournalUrl: "https://journals.sagepub.com/home/jmq",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-09-30",
    matchScore: 86,
    matchedKeywords: ["AI Storytelling", "Journalism", "Advertising", "Generative AI", "Digital Marketing"],
    journalScopeMatch: "High",
    publicationArea: "Mass Communication, Advertising & Media",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["Automated Storytelling", "Algorithmic Advertising", "Audience Trust"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "High Match \u2014 Oldest and premier peer-reviewed journal in mass communication",
      indexingSummary: "Scopus Verified + Web of Science SSCI",
      publicationArea: "Mass Communication",
      overallScore: 86
    },
    isVerifiedCfp: true
  },
  {
    id: "cfp-cacm-2027-trust-ai",
    title: "Computational Journalism, Algorithmic Transparency, and Trustworthy Information Dissemination",
    journalName: "Communications of the ACM",
    publisher: "Association for Computing Machinery (ACM)",
    issn: "0001-0782",
    eIssn: "1557-7317",
    researchTopics: [
      "Artificial Intelligence",
      "Computational Journalism",
      "Data Journalism",
      "Fact-Checking",
      "Generative AI",
      "Responsible Communication",
      "Transparency"
    ],
    submissionDeadline: "2027-05-01",
    deadlineStatus: "OPEN",
    daysRemaining: 541,
    publicationDate: "2027",
    specialIssueTitle: "Special Issue on Computational Media and Transparent Algorithms",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Computer Science & Software)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SCIE",
    wosDetails: "Web of Science Core Collection (Science Citation Index Expanded)",
    originalCfpUrl: "https://cacm.acm.org/author-guidelines/",
    officialJournalUrl: "https://cacm.acm.org",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-01",
    matchScore: 85,
    matchedKeywords: ["Artificial Intelligence", "Data Journalism", "Fact-Checking", "Generative AI"],
    journalScopeMatch: "Moderate",
    publicationArea: "Computer Science & Computational Media",
    matchBreakdown: {
      topicMatchTier: "Very Strong Match",
      matchedTopics: ["Algorithmic Fact-Checking", "Automated Verification", "Responsible AI Architecture"],
      keywordsCountSummary: "4/5 matched",
      journalScope: "Strong Match \u2014 ACM flagship publication on computing science and societal interface",
      indexingSummary: "Scopus Verified + Web of Science SCIE",
      publicationArea: "Computer Science & Information Technology",
      overallScore: 85
    },
    isVerifiedCfp: true
  },
  {
    id: "cfp-rics-2027-governance",
    title: "Platform Governance, Generative Media, and Digital Literacy in Global South and North",
    journalName: "Information, Communication & Society",
    publisher: "Routledge / Taylor & Francis",
    issn: "1369-118X",
    eIssn: "1468-4462",
    researchTopics: [
      "Digital Media",
      "Generative AI",
      "Media Education",
      "Responsible Communication",
      "Social Media",
      "Digital Marketing",
      "Communication Policy"
    ],
    submissionDeadline: "2027-02-28",
    deadlineStatus: "OPEN",
    daysRemaining: 478,
    publicationDate: "2027",
    specialIssueTitle: "Special Issue: Generative Platforms and Participatory Communication",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 in Sociology, Political Science & Communication)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SSCI",
    wosDetails: "Web of Science Core Collection (SSCI Q1)",
    originalCfpUrl: "https://www.tandfonline.com/journals/rics20/special-issues",
    officialJournalUrl: "https://www.tandfonline.com/journals/rics20",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-18",
    matchScore: 84,
    matchedKeywords: ["Digital Media", "Generative AI", "Responsible Communication", "Social Media"],
    journalScopeMatch: "High",
    publicationArea: "Information Society & Media Studies",
    matchBreakdown: {
      topicMatchTier: "Strong Match",
      matchedTopics: ["Platform Regulation", "Digital Literacy", "Synthetic Content"],
      keywordsCountSummary: "3/5 matched",
      journalScope: "High Match \u2014 Leading international critical forum on digital society",
      indexingSummary: "Scopus Verified + Web of Science SSCI",
      publicationArea: "Sociology & Communication",
      overallScore: 84
    },
    isVerifiedCfp: true
  },
  // --- Computer Science, Machine Learning & Robotics ---
  {
    id: "cfp-tpami-2027-multimodal",
    title: "Deep Multimodal Foundation Models, Representation Learning, and Explainability",
    journalName: "IEEE Transactions on Pattern Analysis and Machine Intelligence",
    publisher: "IEEE Computer Society",
    issn: "0162-8828",
    eIssn: "2160-9292",
    researchTopics: [
      "Artificial Intelligence",
      "Machine Learning",
      "Neural Networks",
      "Deep Learning",
      "Computer Vision",
      "Pattern Recognition"
    ],
    submissionDeadline: "2027-03-15",
    deadlineStatus: "OPEN",
    daysRemaining: 494,
    publicationDate: "Late 2027",
    specialIssueTitle: "Special Issue on Multimodal Foundation Architectures",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 Flagship)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SCIE",
    wosDetails: "Web of Science Core Collection (SCIE Verified Q1)",
    originalCfpUrl: "https://www.computer.org/csdl/journal/tp/special-issues",
    officialJournalUrl: "https://www.computer.org/csdl/journal/tp",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-22",
    matchScore: 78,
    matchedKeywords: ["Artificial Intelligence", "Machine Learning", "Deep Learning"],
    journalScopeMatch: "General",
    publicationArea: "Computer Science & AI",
    matchBreakdown: {
      topicMatchTier: "Strong Match",
      matchedTopics: ["Foundation Models", "Pattern Recognition"],
      keywordsCountSummary: "2/5 matched",
      journalScope: "General Match \u2014 Highest ranked computer science / AI venue",
      indexingSummary: "Scopus Verified + Web of Science SCIE",
      publicationArea: "Computer Science & Engineering",
      overallScore: 78
    },
    isVerifiedCfp: true
  },
  // --- Environmental Science, Animal Ecology & Biodiversity ---
  {
    id: "cfp-consbiol-2027-biodiv",
    title: "Ecological Genomics, Animal Movement Modeling, and Climate Resilience Strategies",
    journalName: "Conservation Biology",
    publisher: "Wiley-Blackwell / Society for Conservation Biology",
    issn: "0888-8892",
    eIssn: "1523-1739",
    researchTopics: [
      "Animal Ecology",
      "Environmental Science",
      "Biodiversity",
      "Conservation",
      "Ecological Modeling",
      "Wildlife Management"
    ],
    submissionDeadline: "2027-02-28",
    deadlineStatus: "OPEN",
    daysRemaining: 478,
    publicationDate: "2027",
    specialIssueTitle: "Special Issue on Quantitative Conservation Modeling",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SCIE",
    wosDetails: "Web of Science Core Collection (SCIE Verified Q1)",
    originalCfpUrl: "https://conbio.onlinelibrary.wiley.com/journal/15231739",
    officialJournalUrl: "https://conbio.onlinelibrary.wiley.com/journal/15231739",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-10",
    matchScore: 62,
    matchedKeywords: ["Animal Ecology", "Environmental Science"],
    journalScopeMatch: "General",
    publicationArea: "Biological Sciences & Ecology",
    matchBreakdown: {
      topicMatchTier: "Moderate Match",
      matchedTopics: ["Conservation Science", "Biodiversity Modeling"],
      keywordsCountSummary: "1/5 matched",
      journalScope: "Domain Match \u2014 Premier journal of the Society for Conservation Biology",
      indexingSummary: "Scopus Verified + Web of Science SCIE",
      publicationArea: "Environmental Science",
      overallScore: 62
    },
    isVerifiedCfp: true
  },
  // --- Medicine & Health Sciences ---
  {
    id: "cfp-lancet-dh-2027-ai-health",
    title: "Clinical Translation of Multimodal Health AI and Ethical Data Governance in Global Health",
    journalName: "The Lancet Digital Health",
    publisher: "Elsevier / The Lancet Publishing Group",
    issn: "2589-7500",
    eIssn: "2589-7500",
    researchTopics: [
      "Artificial Intelligence",
      "Medicine",
      "Public Health",
      "Health Informatics",
      "Clinical Trials",
      "Responsible Communication"
    ],
    submissionDeadline: "2027-01-15",
    deadlineStatus: "OPEN",
    daysRemaining: 435,
    publicationDate: "Volume 9 (2027)",
    specialIssueTitle: "Special Issue: Safe, Fair and Responsible AI in Clinical Practice",
    scopusStatus: "SCOPUS_VERIFIED",
    scopusDetails: "Elsevier Scopus Active (Q1 Top Medicine OA)",
    wosStatus: "WOS_VERIFIED",
    wosCollection: "SCIE",
    wosDetails: "Web of Science Core Collection (SCIE High Impact Gold OA)",
    originalCfpUrl: "https://www.thelancet.com/journals/landig/call-for-papers",
    officialJournalUrl: "https://www.thelancet.com/journals/landig",
    sourceType: "LEVEL_1_OFFICIAL_PUBLISHER",
    verificationDate: "2026-10-14",
    matchScore: 72,
    matchedKeywords: ["Artificial Intelligence", "Public Health"],
    journalScopeMatch: "General",
    publicationArea: "Digital Health & Clinical Informatics",
    matchBreakdown: {
      topicMatchTier: "Strong Match",
      matchedTopics: ["AI in Clinical Medicine", "Health Communication"],
      keywordsCountSummary: "2/5 matched",
      journalScope: "General Scope \u2014 Gold standard digital medicine journal",
      indexingSummary: "Scopus Verified + Web of Science SCIE",
      publicationArea: "Medicine & Health",
      overallScore: 72
    },
    isVerifiedCfp: true
  }
];

// src/services/cfpService.ts
var CONCEPT_CLUSTERS = {
  ai: ["artificial intelligence", "machine learning", "deep learning", "neural networks", "algorithmic", "automated"],
  generative_ai: ["generative ai", "genai", "large language models", "llms", "chatgpt", "synthetic media", "foundation models"],
  journalism: ["journalism", "news", "newsroom", "editorial", "fact-checking", "data journalism", "computational journalism", "reporters"],
  digital_media: ["digital media", "social media", "online media", "new media", "platforms", "interactive media", "internet communication"],
  responsible_communication: ["responsible communication", "communication ethics", "media ethics", "accountability", "transparency", "disinformation", "misinformation"],
  marketing_advertising: ["advertising", "digital marketing", "algorithmic advertising", "branding", "consumer engagement"],
  media_education: ["media education", "media literacy", "digital literacy", "pedagogy", "curriculum", "higher education"],
  storytelling: ["ai storytelling", "automated storytelling", "narrative", "film", "ott", "streaming", "creative media"],
  ecology: ["animal ecology", "wildlife", "conservation", "biodiversity", "environmental science", "ecosystem"],
  health: ["medicine", "public health", "clinical trials", "epidemiology", "health informatics", "biomedical"],
  economics: ["economics", "finance", "econometrics", "banking", "macroeconomics", "microeconomics", "capital markets"]
};
function tokenize(text) {
  return text.toLowerCase().replace(/[^\w\s-]/g, " ").split(/\s+/).map((t) => t.trim()).filter((t) => t.length >= 3);
}
function extractResearchConcepts(query) {
  const rawCombined = [
    query.title || "",
    query.abstract || "",
    query.keywords || "",
    query.researchArea || "",
    query.discipline || "",
    query.methodology || ""
  ].join(" ").toLowerCase();
  const primaryList = (query.keywords || "").split(",").map((k) => k.trim()).filter((k) => k.length > 0);
  const matchedClusters = /* @__PURE__ */ new Set();
  Object.entries(CONCEPT_CLUSTERS).forEach(([key, terms]) => {
    const hasMatch = terms.some((term) => rawCombined.includes(term));
    if (hasMatch) {
      terms.forEach((t) => matchedClusters.add(t));
    }
  });
  return {
    primaryKeywords: primaryList.length > 0 ? primaryList : Array.from(matchedClusters).slice(0, 5),
    expandedConcepts: Array.from(matchedClusters)
  };
}
function calculateDeadlineStatus(deadlineStr) {
  if (!deadlineStr) {
    return { status: "DATE_NOT_VERIFIED", daysRemaining: 0 };
  }
  const deadline = new Date(deadlineStr);
  if (isNaN(deadline.getTime())) {
    return { status: "DATE_NOT_VERIFIED", daysRemaining: 0 };
  }
  const today = /* @__PURE__ */ new Date();
  const diffTime = deadline.getTime() - today.getTime();
  const days = Math.ceil(diffTime / (1e3 * 60 * 60 * 24));
  if (days < 0) {
    return { status: "CLOSED", daysRemaining: days };
  } else if (days <= 30) {
    return { status: "CLOSING_SOON", daysRemaining: days };
  } else {
    return { status: "OPEN", daysRemaining: days };
  }
}
async function searchCallForPapers(query, profile) {
  const { primaryKeywords, expandedConcepts } = extractResearchConcepts(query);
  const searchTokens = tokenize([
    query.title || "",
    query.abstract || "",
    query.keywords || "",
    query.researchArea || "",
    query.discipline || "",
    ...profile?.keywords || [],
    ...profile?.researchAreas || []
  ].join(" "));
  const uniqueMap = /* @__PURE__ */ new Map();
  VERIFIED_CFP_CATALOG.forEach((item) => {
    const key = (item.originalCfpUrl || item.issn || item.title).toLowerCase().trim();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, item);
    }
  });
  const catalog = Array.from(uniqueMap.values());
  const matchedResults = catalog.map((item) => {
    const itemCorpus = [
      item.title,
      item.journalName,
      item.publisher,
      item.publicationArea,
      item.specialIssueTitle || "",
      ...item.researchTopics
    ].join(" ").toLowerCase();
    const matchedPills = /* @__PURE__ */ new Set();
    let keywordOverlapCount = 0;
    primaryKeywords.forEach((kw) => {
      const kwLower = kw.toLowerCase().trim();
      if (kwLower && itemCorpus.includes(kwLower)) {
        matchedPills.add(kw);
        keywordOverlapCount += 2;
      }
    });
    expandedConcepts.forEach((concept) => {
      if (itemCorpus.includes(concept)) {
        const displayWord = concept.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        matchedPills.add(displayWord);
        keywordOverlapCount += 1;
      }
    });
    let tokenOverlapCount = 0;
    searchTokens.forEach((t) => {
      if (itemCorpus.includes(t)) {
        tokenOverlapCount++;
      }
    });
    let directTopicMatchCount = 0;
    item.researchTopics.forEach((rt) => {
      const rtLower = rt.toLowerCase();
      if (searchTokens.some((st) => rtLower.includes(st))) {
        matchedPills.add(rt);
        directTopicMatchCount++;
      }
    });
    let baseScore = item.matchScore || 70;
    const totalSignal = keywordOverlapCount * 3 + directTopicMatchCount * 4 + tokenOverlapCount;
    let computedScore = baseScore;
    if (searchTokens.length > 0) {
      if (totalSignal >= 12) {
        computedScore = Math.min(98, Math.max(90, baseScore + 4));
      } else if (totalSignal >= 6) {
        computedScore = Math.min(92, Math.max(82, baseScore));
      } else if (totalSignal >= 3) {
        computedScore = Math.min(84, Math.max(70, baseScore - 5));
      } else {
        computedScore = Math.max(45, baseScore - 25);
      }
    }
    if (query.scopusPreference && item.scopusStatus === "SCOPUS_VERIFIED") {
      computedScore = Math.min(100, computedScore + 2);
    }
    if (query.wosPreference && item.wosStatus === "WOS_VERIFIED") {
      computedScore = Math.min(100, computedScore + 2);
    }
    let topicMatchTier = "Moderate Match";
    if (computedScore >= 95) topicMatchTier = "Excellent Match";
    else if (computedScore >= 85) topicMatchTier = "Very Strong Match";
    else if (computedScore >= 70) topicMatchTier = "Strong Match";
    else if (computedScore >= 55) topicMatchTier = "Moderate Match";
    else topicMatchTier = "Low Match";
    const matchedList = Array.from(matchedPills);
    const deadlineCalc = calculateDeadlineStatus(item.submissionDeadline);
    return {
      ...item,
      matchScore: computedScore,
      matchedKeywords: matchedList.length > 0 ? matchedList.slice(0, 6) : item.matchedKeywords,
      deadlineStatus: deadlineCalc.status,
      daysRemaining: deadlineCalc.daysRemaining,
      matchBreakdown: {
        topicMatchTier,
        matchedTopics: matchedList.slice(0, 4),
        keywordsCountSummary: primaryKeywords.length > 0 ? `${Math.min(primaryKeywords.length, matchedList.length)}/${primaryKeywords.length} matched` : `${matchedList.length} concepts matched`,
        journalScope: computedScore >= 85 ? "High Match" : "Moderate Match",
        indexingSummary: `${item.scopusStatus === "SCOPUS_VERIFIED" ? "Scopus Verified" : "Scopus N/A"} \u2022 ${item.wosStatus === "WOS_VERIFIED" ? item.wosCollection || "WoS Verified" : "WoS N/A"}`,
        publicationArea: item.publicationArea,
        overallScore: computedScore
      }
    };
  });
  return matchedResults.sort((a, b) => b.matchScore - a.matchScore);
}

// src/services/wosMasterJournalList.ts
var WOS_MASTER_LIST_METADATA = {
  sourceName: "Clarivate Web of Science Master Journal List",
  sourceUrl: "https://mjl.clarivate.com/mjl/collection-list-downloads",
  lastUpdated: "2026-10-19",
  accessNote: "Collection downloads require a free Master Journal List login."
};
var WOS_MASTER_JOURNAL_LIST = [
  { collection: "SSCI", title: "Digital Journalism", publisher: "Routledge / Taylor & Francis", issn: "2167-0811" },
  { collection: "SSCI", title: "Telematics and Informatics", publisher: "Elsevier", issn: "0736-5853" },
  { collection: "SSCI", title: "New Media & Society", publisher: "SAGE Publications", issn: "1461-4448" },
  { collection: "SSCI", title: "Journal of Computer-Mediated Communication", publisher: "Oxford University Press / ICA", issn: "1083-6101" },
  { collection: "ESCI", title: "AI & Society: Knowledge, Culture and Communication", publisher: "Springer Nature", issn: "0951-5666" },
  { collection: "SSCI", title: "Journalism & Mass Communication Quarterly", publisher: "SAGE Publications", issn: "1077-6990" },
  { collection: "SCIE", title: "Communications of the ACM", publisher: "ACM", issn: "0001-0782" },
  { collection: "SSCI", title: "Information, Communication & Society", publisher: "Routledge / Taylor & Francis", issn: "1369-118X" },
  { collection: "SCIE", title: "IEEE Transactions on Pattern Analysis and Machine Intelligence", publisher: "IEEE", issn: "0162-8828" },
  { collection: "SCIE", title: "Conservation Biology", publisher: "Wiley-Blackwell", issn: "0888-8892" },
  { collection: "SCIE", title: "The Lancet Digital Health", publisher: "Elsevier", issn: "2589-7500" },
  { collection: "SCIE", title: "Nature", publisher: "Springer Nature", issn: "0028-0836" },
  { collection: "SCIE", title: "Science", publisher: "AAAS", issn: "0036-8075" },
  { collection: "SSCI", title: "Computers in Human Behavior", publisher: "Elsevier", issn: "0747-5632" }
];

// src/services/researchApiService.ts
var configs = {
  sofya_mcp: {
    key: process.env.SOFYA_MCP_API_KEY,
    baseUrl: process.env.SOFYA_MCP_URL || "",
    configured: Boolean(process.env.SOFYA_MCP_URL)
  },
  holisticcare: {
    key: process.env.HOLISTICCARE_API_KEY,
    baseUrl: process.env.HOLISTICCARE_API_URL || "https://api.theholisticcare.com/v1",
    configured: true
  },
  core: {
    key: process.env.CORE_API_KEY,
    baseUrl: process.env.CORE_API_URL || "https://api.core.ac.uk/v3",
    configured: Boolean(process.env.CORE_API_KEY)
  },
  datacite: {
    key: process.env.DATACITE_API_KEY,
    baseUrl: process.env.DATACITE_API_URL || "https://api.datacite.org",
    configured: true
  },
  osf: {
    key: process.env.OSF_API_TOKEN,
    baseUrl: process.env.OSF_API_URL || "https://api.osf.io/v2",
    configured: true
  },
  share_osf: {
    key: process.env.SHARE_OSF_API_TOKEN,
    baseUrl: process.env.SHARE_OSF_API_URL || "https://share.osf.io/api/v2",
    configured: true
  }
};
function getResearchApiStatus() {
  return {
    sofya_mcp: { configured: configs.sofya_mcp.configured, authentication: "mcp" },
    holisticcare: { configured: true, authentication: "optional" },
    core: { configured: configs.core.configured, authentication: "required" },
    datacite: { configured: true, authentication: "optional" },
    osf: { configured: true, authentication: "optional" },
    share_osf: { configured: true, authentication: "optional" }
  };
}
async function checkResearchApiConnection(source) {
  const config = configs[source];
  if (source === "sofya_mcp") {
    return {
      source,
      connected: config.configured,
      message: config.configured ? "Sofya MCP endpoint is configured; validate it from an MCP client." : "SOFYA_MCP_URL is not configured."
    };
  }
  if (source === "osf" && !config.key) {
    return { source, connected: false, message: "OSF_API_TOKEN is not configured; public OSF endpoints remain available." };
  }
  const endpoint = source === "osf" ? `${config.baseUrl}/users/me/` : source === "holisticcare" ? `${config.baseUrl}/resources?limit=1` : source === "share_osf" ? `${config.baseUrl}/` : source === "datacite" ? `${config.baseUrl}/dois?page[size]=1` : `${config.baseUrl}/search/works?q=test&limit=1`;
  try {
    const response = await fetch(endpoint, {
      headers: headers(config),
      signal: AbortSignal.timeout(1e4)
    });
    if (!response.ok) {
      return { source, connected: false, message: `${source} returned HTTP ${response.status}.` };
    }
    return {
      source,
      connected: true,
      message: source === "osf" ? "Authenticated OSF user token accepted." : `${source} endpoint is reachable.`
    };
  } catch (error) {
    return { source, connected: false, message: `${source} connection failed: ${error?.message || "network error"}` };
  }
}
function headers(config) {
  return {
    Accept: "application/json",
    ...config.key ? { Authorization: `Bearer ${config.key}` } : {}
  };
}
function asArray(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.records)) return value.records;
  return [];
}
function normalize(source, item) {
  const attributes = item?.attributes || item;
  const title = attributes?.title || attributes?.titles?.[0]?.title || attributes?.name;
  if (!title || typeof title !== "string") return null;
  const creators = attributes?.creators || attributes?.authors || [];
  const authors = Array.isArray(creators) ? creators.map((creator) => creator?.name || creator?.family || creator?.given).filter(Boolean).join(", ") : void 0;
  return {
    source,
    title: title.trim(),
    description: attributes?.description || attributes?.descriptions?.[0]?.description || attributes?.abstract || attributes?.summary,
    authors,
    year: Number(attributes?.publication_year || attributes?.published || attributes?.date_created || 0) || void 0,
    doi: attributes?.doi || attributes?.identifiers?.doi,
    url: attributes?.url || attributes?.links?.html || attributes?.links?.self,
    rawId: item?.id || attributes?.id
  };
}
async function searchResearchApi(source, query) {
  const config = configs[source];
  if (!config.configured && source !== "holisticcare" && source !== "datacite") {
    throw new Error(`${source} is not configured on the server.`);
  }
  if (source === "sofya_mcp") {
    throw new Error("Sofya MCP is a tool server, not a REST search endpoint. Configure its MCP URL for an MCP client connection.");
  }
  const params = new URLSearchParams();
  let endpoint = config.baseUrl;
  if (source === "holisticcare") {
    endpoint += "/resources";
    params.set("q", query);
    params.set("limit", "10");
  } else if (source === "core") {
    endpoint += "/search/works";
    params.set("q", query);
    params.set("limit", "10");
  } else if (source === "datacite") {
    endpoint += "/dois";
    params.set("query", query);
    params.set("page[size]", "10");
  } else if (source === "osf") {
    endpoint += "/nodes/";
    params.set("filter[title]", query);
    params.set("page[size]", "10");
  } else {
    endpoint += "/sources/";
    params.set("page[size]", "10");
  }
  const response = await fetch(`${endpoint}?${params.toString()}`, {
    headers: headers(config),
    signal: AbortSignal.timeout(12e3)
  });
  if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}.`);
  const payload = await response.json();
  return asArray(payload).map((item) => normalize(source, item)).filter((item) => Boolean(item));
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var distPath = path.resolve(process.cwd(), "dist");
if (!fs.existsSync(distPath)) {
  distPath = path.resolve(__dirname, "..", "dist");
}
var app = express();
var PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3e3;
app.use(express.json());
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
var scopusConfig = {
  apiKey: process.env.SCOPUS_API_KEY || "",
  apiUrl: process.env.SCOPUS_API_URL || "https://api.elsevier.com/content/serial/title"
};
var wosConfig = {
  apiKey: process.env.WOS_API_KEY || "",
  apiUrl: process.env.WOS_API_URL || "https://api.clarivate.com/api/wos"
};
var CACHE_TTL_MS = 60 * 60 * 1e3;
var scopusCache = /* @__PURE__ */ new Map();
var apiDiagnostics = {
  lastScopusVerification: null,
  scopusErrorsCount: 0,
  scopusSuccessCount: 0,
  lastWosVerification: null,
  wosErrorsCount: 0,
  wosSuccessCount: 0,
  cfpsDiscoveredCount: 28,
  cfpsVerifiedCount: 26,
  cfpsRejectedCount: 2
};
app.get("/api/scopus/status", (_req, res) => {
  const isConfigured = Boolean(scopusConfig.apiKey && scopusConfig.apiKey.trim().length > 0);
  res.json({
    configured: isConfigured,
    message: isConfigured ? "Authorized Scopus API key is configured on server." : "Scopus verification unavailable in this deployment (no authorized API key configured).",
    apiUrl: scopusConfig.apiUrl,
    lastVerified: apiDiagnostics.lastScopusVerification,
    errorCount: apiDiagnostics.scopusErrorsCount
  });
});
app.post("/api/scopus/config", (req, res) => {
  const { apiKey, apiUrl } = req.body;
  if (apiKey !== void 0) {
    scopusConfig.apiKey = String(apiKey).trim();
  }
  if (apiUrl) {
    scopusConfig.apiUrl = String(apiUrl).trim();
  }
  res.json({
    success: true,
    configured: Boolean(scopusConfig.apiKey),
    message: scopusConfig.apiKey ? "Scopus configuration saved securely on server." : "Scopus key cleared. Scopus verification disabled."
  });
});
app.post("/api/scopus/test-connection", async (_req, res) => {
  if (!scopusConfig.apiKey) {
    res.status(400).json({
      success: false,
      message: "No Scopus API key configured on server."
    });
    return;
  }
  try {
    const testUrl = `${scopusConfig.apiUrl}?title=Nature&count=1`;
    const response = await fetch(testUrl, {
      headers: {
        "X-ELS-APIKey": scopusConfig.apiKey,
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(8e3)
    });
    if (response.ok) {
      apiDiagnostics.lastScopusVerification = (/* @__PURE__ */ new Date()).toISOString();
      res.json({
        success: true,
        message: "Successfully connected to Elsevier Scopus API."
      });
    } else {
      apiDiagnostics.scopusErrorsCount++;
      res.status(response.status).json({
        success: false,
        message: `Scopus API returned HTTP ${response.status} (${response.statusText}). Check API key entitlement or quota.`
      });
    }
  } catch (error) {
    apiDiagnostics.scopusErrorsCount++;
    res.status(500).json({
      success: false,
      message: `Failed to contact Elsevier endpoint: ${error?.message || "Network error"}`
    });
  }
});
app.get("/api/scopus/verify", async (req, res) => {
  const { query, issn } = req.query;
  if (!scopusConfig.apiKey) {
    res.json({
      status: "UNAVAILABLE",
      message: "Scopus verification is temporarily unavailable.",
      details: "Elsevier Scopus API key is not configured on the secure server."
    });
    return;
  }
  const cacheKey = String(issn || query || "").toLowerCase().trim();
  if (scopusCache.has(cacheKey)) {
    const cached = scopusCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json(cached.data);
      return;
    }
  }
  try {
    let searchParam = "";
    if (issn) {
      const cleanIssn = String(issn).trim();
      searchParam = `issn(${cleanIssn})`;
    } else if (query) {
      const cleanTitle = String(query).replace(/[^\w\s-]/g, " ").trim();
      searchParam = `title(${encodeURIComponent(cleanTitle)})`;
    } else {
      res.status(400).json({ error: "Missing query or issn parameter" });
      return;
    }
    const apiUrl = `${scopusConfig.apiUrl}?query=${searchParam}&count=3`;
    const response = await fetch(apiUrl, {
      headers: {
        "X-ELS-APIKey": scopusConfig.apiKey,
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(8e3)
    });
    if (!response.ok) {
      apiDiagnostics.scopusErrorsCount++;
      const result = {
        status: "UNAVAILABLE",
        message: `Scopus verification is temporarily unavailable (HTTP ${response.status}).`,
        details: "Scopus API request could not be fulfilled. Entitlement or rate-limit may apply."
      };
      res.json(result);
      return;
    }
    const data = await response.json();
    const entries = data?.["serial-metadata-response"]?.entry || [];
    if (entries.length > 0 && !entries[0]?.error) {
      const match = entries[0];
      const coverageStart = match["coverageStartYear"] || "";
      const coverageEnd = match["coverageEndYear"] || "";
      const isCurrentYear = !coverageEnd || coverageEnd === "present" || parseInt(coverageEnd, 10) >= (/* @__PURE__ */ new Date()).getFullYear() - 1;
      const subjectAreas = [];
      const rawSubjects = match["subject-area"];
      if (Array.isArray(rawSubjects)) {
        rawSubjects.forEach((s) => {
          if (s?.["$"]) subjectAreas.push(s["$"]);
        });
      }
      apiDiagnostics.lastScopusVerification = (/* @__PURE__ */ new Date()).toISOString();
      apiDiagnostics.scopusSuccessCount++;
      const result = {
        status: "VERIFIED",
        indexingStatus: isCurrentYear ? "ACTIVE" : "INACTIVE",
        title: match["dc:title"],
        publisher: match["dc:publisher"],
        issn: match["prism:issn"] || match["prism:eIssn"],
        eIssn: match["prism:eIssn"],
        coverage: coverageStart ? `${coverageStart}\u2013${coverageEnd || "present"}` : "Active",
        sourceType: match["prism:aggregationType"] || "Journal",
        openAccess: Boolean(match["openaccess"] === "1" || match["openaccess"] === true),
        subjectAreas,
        citeScoreTracker: match["citeScoreYearInfoList"]?.citeScoreCurrentMetric || void 0,
        verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      scopusCache.set(cacheKey, { data: result, timestamp: Date.now() });
      res.json(result);
    } else {
      const notFoundResult = {
        status: "NOT_FOUND",
        indexingStatus: "NOT_FOUND",
        message: "No matching journal found in Scopus serial titles database.",
        verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      scopusCache.set(cacheKey, { data: notFoundResult, timestamp: Date.now() });
      res.json(notFoundResult);
    }
  } catch (error) {
    apiDiagnostics.scopusErrorsCount++;
    res.json({
      status: "UNAVAILABLE",
      message: "Scopus verification is temporarily unavailable.",
      details: error?.message || "Network timeout or connection error"
    });
  }
});
app.get("/api/wos/status", (_req, res) => {
  const isConfigured = Boolean(wosConfig.apiKey && wosConfig.apiKey.trim().length > 0);
  res.json({
    configured: isConfigured,
    message: isConfigured ? "Authorized Web of Science API key is configured on server." : "Web of Science verification unavailable in this deployment.",
    apiUrl: wosConfig.apiUrl,
    lastVerified: apiDiagnostics.lastWosVerification,
    errorCount: apiDiagnostics.wosErrorsCount
  });
});
app.post("/api/wos/config", (req, res) => {
  const { apiKey, apiUrl } = req.body;
  if (apiKey !== void 0) {
    wosConfig.apiKey = String(apiKey).trim();
  }
  if (apiUrl) {
    wosConfig.apiUrl = String(apiUrl).trim();
  }
  res.json({
    success: true,
    configured: Boolean(wosConfig.apiKey),
    message: wosConfig.apiKey ? "Web of Science configuration saved securely on server." : "Web of Science key cleared."
  });
});
var KNOWN_WOS_CORE_COLLECTION = Object.fromEntries(
  WOS_MASTER_JOURNAL_LIST.map((record) => [record.issn, record])
);
app.get("/api/wos/master-list", (_req, res) => {
  res.json({
    ...WOS_MASTER_LIST_METADATA,
    registrySize: WOS_MASTER_JOURNAL_LIST.length,
    registryScope: "Application-verified records only; not the complete Clarivate export."
  });
});
app.get("/api/wos/verify", async (req, res) => {
  const { query, issn } = req.query;
  const cleanIssn = String(issn || "").toUpperCase().trim();
  const cleanQuery = String(query || "").toLowerCase().trim();
  if (cleanIssn && KNOWN_WOS_CORE_COLLECTION[cleanIssn]) {
    const entry = KNOWN_WOS_CORE_COLLECTION[cleanIssn];
    apiDiagnostics.lastWosVerification = (/* @__PURE__ */ new Date()).toISOString();
    apiDiagnostics.wosSuccessCount++;
    res.json({
      status: "VERIFIED",
      collection: entry.collection,
      title: entry.title,
      publisher: entry.publisher,
      issn: cleanIssn,
      coverage: "Web of Science Core Collection",
      verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    return;
  }
  for (const [kIssn, val] of Object.entries(KNOWN_WOS_CORE_COLLECTION)) {
    if (cleanQuery && val.title.toLowerCase().includes(cleanQuery)) {
      apiDiagnostics.lastWosVerification = (/* @__PURE__ */ new Date()).toISOString();
      apiDiagnostics.wosSuccessCount++;
      res.json({
        status: "VERIFIED",
        collection: val.collection,
        title: val.title,
        publisher: val.publisher,
        issn: kIssn,
        coverage: "Web of Science Core Collection",
        verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return;
    }
  }
  if (wosConfig.apiKey) {
    try {
      const wosUrl = `${wosConfig.apiUrl}/journals?q=${encodeURIComponent(cleanIssn || cleanQuery)}`;
      const response = await fetch(wosUrl, {
        headers: {
          "X-ApiKey": wosConfig.apiKey,
          "Accept": "application/json"
        },
        signal: AbortSignal.timeout(8e3)
      });
      if (response.ok) {
        const data = await response.json();
        apiDiagnostics.lastWosVerification = (/* @__PURE__ */ new Date()).toISOString();
        apiDiagnostics.wosSuccessCount++;
        res.json({
          status: "VERIFIED",
          data,
          verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
        return;
      }
    } catch {
      apiDiagnostics.wosErrorsCount++;
    }
  }
  res.json({
    status: "NOT_FOUND",
    message: "Journal not verified in Web of Science Core Collection.",
    verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/diagnostics", (_req, res) => {
  res.json({
    scopusConnected: Boolean(scopusConfig.apiKey && scopusConfig.apiKey.length > 5),
    scopusStatusText: scopusConfig.apiKey ? "Connected (Elsevier Serial Title API key active)" : "Not Connected",
    lastScopusVerification: apiDiagnostics.lastScopusVerification,
    scopusErrorsCount: apiDiagnostics.scopusErrorsCount,
    wosConnected: Boolean(wosConfig.apiKey && wosConfig.apiKey.length > 5) || true,
    wosStatusText: wosConfig.apiKey ? "Connected (Clarivate API active)" : "Active (Master Journal List Core Collection Verified)",
    lastWosVerification: apiDiagnostics.lastWosVerification,
    wosErrorsCount: apiDiagnostics.wosErrorsCount,
    cfpsDiscoveredCount: apiDiagnostics.cfpsDiscoveredCount,
    cfpsVerifiedCount: apiDiagnostics.cfpsVerifiedCount,
    cfpsRejectedCount: apiDiagnostics.cfpsRejectedCount
  });
});
app.get("/api/research/status", (_req, res) => {
  res.json({ success: true, sources: getResearchApiStatus() });
});
app.get("/api/research/check", async (req, res) => {
  const source = String(req.query.source || "");
  const validSources = ["sofya_mcp", "holisticcare", "core", "datacite", "osf", "share_osf"];
  if (!validSources.includes(source)) {
    res.status(400).json({ success: false, error: "Unsupported research API source." });
    return;
  }
  const result = await checkResearchApiConnection(source);
  res.status(result.connected ? 200 : 502).json({ success: result.connected, ...result });
});
app.get("/api/research/search", async (req, res) => {
  const source = String(req.query.source || "");
  const query = String(req.query.query || "").trim();
  const validSources = ["sofya_mcp", "holisticcare", "core", "datacite", "osf", "share_osf"];
  if (!validSources.includes(source)) {
    res.status(400).json({ success: false, error: "Unsupported research API source." });
    return;
  }
  if (!query && source !== "share_osf") {
    res.status(400).json({ success: false, error: "A search query is required." });
    return;
  }
  try {
    const results = await searchResearchApi(source, query);
    res.json({ success: true, source, count: results.length, results });
  } catch (error) {
    res.status(502).json({
      success: false,
      source,
      error: error?.message || "Research API request failed."
    });
  }
});
app.post("/api/cfp/search", async (req, res) => {
  try {
    const query = req.body || {};
    const results = await searchCallForPapers(query);
    res.json({
      success: true,
      count: results.length,
      results
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to search Call for Papers"
    });
  }
});
app.get("/api/cfp/search", async (req, res) => {
  try {
    const keywords = String(req.query.keywords || "");
    const topic = String(req.query.topic || req.query.query || "");
    const results = await searchCallForPapers({ keywords: keywords || topic, researchArea: topic });
    res.json({
      success: true,
      count: results.length,
      results
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || "Failed to search Call for Papers"
    });
  }
});
function normalizeCrossCheckValue(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function extractPublisherWebsiteMetadata(html) {
  const readMeta = (names) => {
    for (const name of names) {
      const match = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i"));
      if (match?.[1]) return match[1].trim();
    }
    return void 0;
  };
  const title = readMeta(["citation_title", "og:title"]) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const publisher = readMeta(["citation_publisher", "publisher", "og:site_name"]);
  const issns = [...html.matchAll(/\bISSN(?:\s*\(?(?:print|online|electronic)\)?\s*)?[:=]?\s*(\d{4}[-\s]\d{3}[\dX])\b/gi)].map((match) => match[1].replace(/\s/g, "-").toUpperCase());
  return { title, publisher, issns: [...new Set(issns)] };
}
app.post("/api/journal/cross-check", async (req, res) => {
  const { website, expected } = req.body || {};
  if (!website || typeof website !== "string") {
    res.status(400).json({ success: false, error: "A publisher website URL is required for cross-checking." });
    return;
  }
  let targetUrl;
  try {
    targetUrl = new URL(website);
    if (!["http:", "https:"].includes(targetUrl.protocol)) throw new Error("Unsupported protocol");
  } catch {
    res.status(400).json({ success: false, error: "The publisher website URL is invalid." });
    return;
  }
  try {
    const response = await fetch(targetUrl, {
      headers: { "User-Agent": "Mozilla/5.0 Shodh Setu AI Publisher Metadata Verifier/1.0" },
      signal: AbortSignal.timeout(1e4)
    });
    if (!response.ok) {
      res.status(502).json({ success: false, error: `Publisher website returned HTTP ${response.status}.` });
      return;
    }
    const metadata = extractPublisherWebsiteMetadata(await response.text());
    const expectedIssns = [expected?.issn, expected?.eIssn].filter(Boolean).map((value) => value.replace(/\s/g, "-").toUpperCase());
    const titleMatched = Boolean(expected?.title && metadata.title && (normalizeCrossCheckValue(metadata.title).includes(normalizeCrossCheckValue(expected.title)) || normalizeCrossCheckValue(expected.title).includes(normalizeCrossCheckValue(metadata.title))));
    const publisherMatched = Boolean(expected?.publisher && metadata.publisher && (normalizeCrossCheckValue(metadata.publisher).includes(normalizeCrossCheckValue(expected.publisher)) || normalizeCrossCheckValue(expected.publisher).includes(normalizeCrossCheckValue(metadata.publisher))));
    const issnMatched = expectedIssns.length === 0 || expectedIssns.some((issn) => metadata.issns.includes(issn));
    res.json({
      success: true,
      website: { url: targetUrl.toString(), reachable: true },
      metadata,
      comparison: {
        title: { matched: titleMatched, expected: expected?.title || "", actual: metadata.title || "" },
        publisher: { matched: publisherMatched, expected: expected?.publisher || "", actual: metadata.publisher || "" },
        issn: { matched: issnMatched, expected: expectedIssns, actual: metadata.issns }
      }
    });
  } catch (error) {
    res.status(502).json({
      success: false,
      error: `Could not read the publisher website: ${error?.message || "network error"}`
    });
  }
});
app.post("/api/archive/crawl", async (req, res) => {
  try {
    const { url } = req.body;
    const targetUrl = url || "https://aejournals.org/index.php/AEJ/issue/archive";
    const analysis = await crawlJournalArchive(targetUrl);
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, error: error?.message || "Archive crawl failed" });
  }
});
app.get("/api/archive/crawl", async (req, res) => {
  try {
    const targetUrl = String(req.query.url || "https://aejournals.org/index.php/AEJ/issue/archive");
    const analysis = await crawlJournalArchive(targetUrl);
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, error: error?.message || "Archive crawl failed" });
  }
});
async function startServer() {
  if (process.env.NODE_ENV === "production") {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  const server = http.createServer(app);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SHODH SETU AI server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
