import { closeSync, mkdtempSync, openSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { readFileLines } from "#src/services/read-file-lines.ts";

const MEGABYTE = 1_048_576;

const fileWith = (content: string): string => {
  const directory = mkdtempSync(path.join(tmpdir(), "deja-"));
  const file = path.join(directory, "lines.txt");

  writeFileSync(file, content);

  return file;
};

const linesOf = (content: string): string[] => [...readFileLines(fileWith(content))];

const nextFreeDescriptor = (file: string): number => {
  const descriptor = openSync(file, "r");

  closeSync(descriptor);

  return descriptor;
};

describe("readFileLines", () => {
  it("yields every line, the last one without a line break included", () => {
    expect(linesOf("one\n\ntwo")).toEqual(["one", "", "two"]);
  });

  it("keeps a line longer than one read in one piece", () => {
    const long = "a".repeat(MEGABYTE * 2 + 1);

    expect(linesOf(`before\n${long}\nafter`)).toEqual(["before", long, "after"]);
  });

  it("keeps a multi-byte letter split between two reads", () => {
    const padding = "a".repeat(MEGABYTE - 1);

    expect(linesOf(`${padding}я\nпосле`)).toEqual([`${padding}я`, "после"]);
  });

  it("leaves no file open once every line is read", () => {
    const file = fileWith("one\ntwo");
    const free = nextFreeDescriptor(file);
    const lines = [...readFileLines(file)];

    expect(lines).toHaveLength(2);
    expect(nextFreeDescriptor(file)).toBe(free);
  });
});
