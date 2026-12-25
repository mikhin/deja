#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import process from "node:process";

import { CACHE, INDEX_FILE, PICKS_FILE, TRANSCRIPTS } from "#src/cli/paths.ts";
import { resumeMatching } from "#src/cli/resume-matching.ts";
import { resumeRecent } from "#src/cli/resume-recent.ts";
import { formatPickSummary } from "#src/formatters/format-pick-summary.ts";
import { markLastPickWrong } from "#src/services/mark-last-pick-wrong.ts";
import { openSessionIndex } from "#src/services/open-session-index.ts";
import { readPicks } from "#src/services/read-picks.ts";
import { summarizePicks } from "#src/services/summarize-picks.ts";
import { syncSessionIndex } from "#src/services/sync-session-index.ts";

function run(): number {
  mkdirSync(CACHE, { recursive: true });

  const args = process.argv.slice(2);
  const flags = new Set(args.filter((argument) => argument.startsWith("-")));
  const query = args.filter((argument) => !argument.startsWith("-")).join(" ");

  if (flags.has("--wrong")) {
    const corrected = markLastPickWrong(PICKS_FILE);

    console.log(
      corrected ? `noted: "${corrected.query}" opened the wrong one` : "nothing to correct",
    );

    return 0;
  }

  if (flags.has("--stats")) {
    const picks = readPicks(PICKS_FILE);

    console.log(formatPickSummary(summarizePicks(picks)));

    return 0;
  }

  const database = openSessionIndex(INDEX_FILE);
  const changed = syncSessionIndex(database, TRANSCRIPTS);

  if (flags.has("--reindex")) {
    console.log(`reindexed sessions: ${String(changed)}`);

    return 0;
  }

  const listOnly = flags.has("-l") || flags.has("--list");

  if (query) return resumeMatching(database, query, listOnly);

  return resumeRecent(database, listOnly);
}

process.exitCode = run();
