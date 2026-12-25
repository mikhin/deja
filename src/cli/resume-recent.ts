import type { DatabaseSync } from "node:sqlite";

import { chooseSession, FZF_MISSING } from "#src/cli/choose-session.ts";
import { openSession } from "#src/cli/open-session.ts";
import { printSessions } from "#src/cli/print-sessions.ts";
import type { SessionHit } from "#src/types/session.ts";

const RECENT_SESSIONS = 30;

export function resumeRecent(database: DatabaseSync, listOnly: boolean): number {
  const recent = database
    .prepare(
      `select sessionId, cwd, title, modifiedAt, 0 score from sessions
       order by modifiedAt desc limit ?`,
    )
    .all(RECENT_SESSIONS) as SessionHit[];

  if (listOnly) {
    printSessions(recent);

    return 0;
  }

  const chosen = chooseSession(recent);

  if (chosen === FZF_MISSING) {
    printSessions(recent);

    return 0;
  }

  return chosen ? openSession(chosen) : 0;
}
