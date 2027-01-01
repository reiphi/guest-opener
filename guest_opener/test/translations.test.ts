import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").split(/\r?\n/);

/** Keys indented by two spaces below a top-level section. */
function keys(lines: string[], section: string): string[] {
  const start = lines.indexOf(`${section}:`);
  assert.notEqual(start, -1, `section ${section} is missing`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^\S/.test(line));
  return rest.slice(0, end === -1 ? undefined : end).flatMap((line) => line.match(/^ {2}([\w/]+):/)?.[1] ?? []);
}

// Home Assistant silently drops a translation file it can't parse. No YAML parser is installed here, so this checks
// the simple form the files use: one plain or fully quoted value per line.
for (const lang of ["de", "en"]) {
  test(`translations/${lang}.yaml is valid and covers every option`, () => {
    const lines = read(`translations/${lang}.yaml`);
    for (const [i, line] of lines.entries()) {
      if (!line.trim() || line.trimStart().startsWith("#")) continue;
      const where = `${lang}.yaml:${i + 1}: ${line}`;
      const match = line.match(/^ *[\w/]+:(?: (.+))?$/);
      assert.ok(match, where);
      const value = match[1];
      if (value === undefined || /^"(?:[^"\\]|\\.)*"$/.test(value) || /^'(?:[^']|'')*'$/.test(value)) continue;
      assert.doesNotMatch(value, /^[-?:,[\]{}#&*!|>'"%@`]|: | #|:$/, where);
    }
    assert.deepEqual(keys(lines, "configuration").sort(), keys(read("config.yaml"), "schema").sort());
  });
}
