import { closeSync, mkdtempSync, openSync, writeFileSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { parseSessionFile } from "#src/services/parse-session-file.ts";

const LONGEST_STRING = 0x1f_ff_ff_e8;
const MEGABYTE = 1_048_576;

const transcript = (lines: unknown[]): string => {
  const directory = mkdtempSync(path.join(tmpdir(), "deja-"));
  const file = path.join(directory, "session.jsonl");

  writeFileSync(file, lines.map((line) => JSON.stringify(line)).join("\n"));

  return file;
};

describe("parseSessionFile", () => {
  it("prefers the generated title and records the working directory", () => {
    const file = transcript([
      { aiTitle: "Watchdog", type: "ai-title" },
      { cwd: "/p/bot", message: { content: "why are the answers empty" }, type: "user" },
    ]);

    expect(parseSessionFile(file)).toEqual({
      body: "why are the answers empty",
      cwd: "/p/bot",
      replies: "",
      title: "Watchdog",
    });
  });

  it("keeps Claude's replies apart from what the user wrote", () => {
    const file = transcript([
      { cwd: "/p", message: { content: "a plain text file on the desktop" }, type: "user" },
      { message: { content: [{ text: "I created todo.txt", type: "text" }] }, type: "assistant" },
      { message: { content: [{ text: "Three lines in it", type: "text" }] }, type: "assistant" },
    ]);

    expect(parseSessionFile(file)).toMatchObject({
      body: "a plain text file on the desktop",
      replies: "I created todo.txt\nThree lines in it",
    });
  });

  it("falls back to the opening message when no title was generated", () => {
    const file = transcript([
      { aiTitle: "", type: "ai-title" },
      { cwd: "/p", message: { content: "first\n\nquestion" }, type: "user" },
      { cwd: "/p", message: { content: "second" }, type: "user" },
    ]);

    expect(parseSessionFile(file)?.title).toBe("first question");
  });

  it("skips malformed lines instead of failing", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "deja-"));
    const file = path.join(directory, "broken.jsonl");

    writeFileSync(
      file,
      `{"broken"\n["array"]\n${JSON.stringify({
        cwd: "/p",
        message: { content: "a real message" },
        type: "user",
      })}\n`,
    );

    expect(parseSessionFile(file)?.body).toBe("a real message");
  });

  it("reads a transcript longer than the longest string Node can hold", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "deja-"));
    const file = path.join(directory, "sparse.jsonl");
    const first = JSON.stringify({ message: { content: "the first" }, type: "user" });
    const last = JSON.stringify({ message: { content: "the last" }, type: "user" });
    const descriptor = openSync(file, "w");

    writeSync(descriptor, `${first}\n`);

    for (let at = MEGABYTE; at <= LONGEST_STRING; at += MEGABYTE) writeSync(descriptor, "\n", at);

    writeSync(descriptor, `\n${last}`, LONGEST_STRING);
    closeSync(descriptor);

    expect(parseSessionFile(file)?.body).toBe("the first\nthe last");
  });

  it("leaves the working directory empty when the transcript never names one", () => {
    const file = transcript([{ message: { content: "no working directory" }, type: "user" }]);

    expect(parseSessionFile(file)?.cwd).toBe("");
  });

  it("returns nothing for a transcript the user never wrote in", () => {
    expect(parseSessionFile(transcript([{ type: "assistant" }]))).toBeUndefined();
  });
});
