import { closeSync, openSync, readSync } from "node:fs";

const BYTES_PER_READ = 1_048_576;

export function* readFileLines(file: string): Generator<string> {
  const descriptor = openSync(file, "r");

  try {
    yield* linesOf(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

function* linesOf(descriptor: number): Generator<string> {
  let unfinished = "";

  for (const text of textsOf(descriptor)) {
    const lines = `${unfinished}${text}`.split("\n");

    yield* lines.slice(0, -1);

    unfinished = lines.slice(-1).join("");
  }

  yield unfinished;
}

function* textsOf(descriptor: number): Generator<string> {
  const buffer = new Uint8Array(BYTES_PER_READ);
  const decoder = new TextDecoder();

  let size = readSync(descriptor, buffer);

  while (size > 0) {
    yield decoder.decode(buffer.subarray(0, size), { stream: true });

    size = readSync(descriptor, buffer);
  }
}
