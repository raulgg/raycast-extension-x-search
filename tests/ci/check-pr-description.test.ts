import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vitest";

const script = ".github/scripts/check-pr-description.sh";
const template = ".github/pull_request_template.md";

function runCheck(description: string, templateArgs: readonly string[] = [template]) {
  try {
    const stdout = execFileSync("bash", [script, ...templateArgs], {
      encoding: "utf8",
      env: { ...process.env, PR_DESCRIPTION: description },
    });
    return { status: 0, output: stdout };
  } catch (error: unknown) {
    const failed = scriptFailure(error);
    if (failed === undefined) {
      throw error;
    }
    return failed;
  }
}

function scriptFailure(error: unknown): { status: number; output: string } | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  if (!("status" in error) || !("stdout" in error) || !("stderr" in error)) {
    return undefined;
  }
  const { status, stdout, stderr } = error;
  if ((typeof status !== "number" && status !== null) || typeof stdout !== "string" || typeof stderr !== "string") {
    return undefined;
  }
  return { status: status ?? 1, output: `${stdout}${stderr}` };
}

test.each<[string, string, string]>([
  ["line feeds", "\n", "- [x] ran the script"],
  ["carriage returns", "\r\n", "- [X] ran the script"],
])("accepts a filled description that uses %s", (_name, newline, checklist) => {
  const description = [
    "## Summary",
    "",
    "Ships the checker.",
    "",
    "## Why",
    "",
    "Empty sections used to pass.",
    "",
    "## Verification",
    "",
    checklist,
    "",
  ].join(newline);

  const result = runCheck(description);

  expect(result.status).toBe(0);
  expect(result.output).toBe("The description follows .github/pull_request_template.md.\n");
});

test("matches headings that end with spaces or tabs", () => {
  const description =
    "## Summary \n\nShips the checker.\n\n## Why\t\n\nEmpty sections used to pass.\n\n## Verification \t\n\n- [ ] ran the script\n";

  const result = runCheck(description);

  expect(result.status).toBe(0);
  expect(result.output).toBe("The description follows .github/pull_request_template.md.\n");
});

test("rejects the template while its placeholder comments are still there", () => {
  const description = readFileSync(template, "utf8");

  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output)
    .toBe(`::error title=Pull request description::Replace or remove the template comment: <!-- Keep this description short and concise. Reading it should take less time than reading the diff. -->
::error title=Pull request description::Replace or remove the template comment: <!-- What changed, in a few lines. -->
::error title=Pull request description::Replace or remove the template comment: <!-- Why these changes are needed. -->
::error title=Pull request description::Replace or remove the template comment: <!-- Replace each blank, tick what applies, and remove the rest. The Quality workflow runs \`npm run quality-check\`. -->
The description has 4 problem(s). Edit it to follow .github/pull_request_template.md.
`);
});

test("rejects headings with no text and a blank checklist item", () => {
  const description = "## Summary\n\n## Why\n\n## Verification\n\n- [ ] \n";

  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output).toBe(`::error title=Pull request description::Add text under the "## Summary" section.
::error title=Pull request description::Add text under the "## Why" section.
::error title=Pull request description::List at least one checklist item (- [ ] or - [x]) under "## Verification".
The description has 3 problem(s). Edit it to follow .github/pull_request_template.md.
`);
});

test.each<[string, string]>([
  ["spaces", "- [x]   "],
  ["tabs", "- [X]\t\t"],
])("rejects a checked item that is only %s", (_name, checklist) => {
  const description = `## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n${checklist}\n`;

  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output)
    .toBe(`::error title=Pull request description::List at least one checklist item (- [ ] or - [x]) under "## Verification".
The description has 1 problem(s). Edit it to follow .github/pull_request_template.md.
`);
});

test.each<[string, string, string]>([
  [
    "## Summary",
    "## Summary\n\n \t \n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n- [x] ran the script\n",
    `::error title=Pull request description::Add text under the "## Summary" section.
The description has 1 problem(s). Edit it to follow .github/pull_request_template.md.
`,
  ],
  [
    "## Why",
    "## Summary\n\nShips the checker.\n\n## Why\n\n\n## Verification\n\n- [x] ran the script\n",
    `::error title=Pull request description::Add text under the "## Why" section.
The description has 1 problem(s). Edit it to follow .github/pull_request_template.md.
`,
  ],
  [
    "## Verification",
    "## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n  \n",
    `::error title=Pull request description::Add text under the "## Verification" section.
::error title=Pull request description::List at least one checklist item (- [ ] or - [x]) under "## Verification".
The description has 2 problem(s). Edit it to follow .github/pull_request_template.md.
`,
  ],
])("rejects a whitespace-only %s section", (_heading, description, expected) => {
  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output).toBe(expected);
});

test("names the template when a heading is missing", () => {
  const description = "## Summary\n\nShips the checker.\n\n## Verification\n\n- [x] ran the script\n";

  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output)
    .toBe(`::error title=Pull request description::Add the "## Why" section from .github/pull_request_template.md.
The description has 1 problem(s). Edit it to follow .github/pull_request_template.md.
`);
});

test("names a custom template path when a heading is missing", () => {
  const directory = mkdtempSync(join(tmpdir(), "pr-description-"));
  const templatePath = join(directory, "custom-template.md");
  writeFileSync(templatePath, "## Summary\n\n<!-- Fill this in. -->\n\n## Notes\n");
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  const result = runCheck("## Summary\n\nDone.\n\n## Verification\n\n- [x] ran the script\n", [templatePath]);

  expect(result.status).toBe(1);
  expect(result.output).toBe(`::error title=Pull request description::Add the "## Notes" section from ${templatePath}.
The description has 1 problem(s). Edit it to follow ${templatePath}.
`);
});

test("reads template headings that have trailing whitespace", () => {
  const directory = mkdtempSync(join(tmpdir(), "pr-description-"));
  const templatePath = join(directory, "custom-template.md");
  writeFileSync(templatePath, "## Summary \n## Why\t\n## Verification \t\n");
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  const result = runCheck(
    "## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n- [x] ran the script\n",
    [templatePath],
  );

  expect(result.status).toBe(0);
  expect(result.output).toBe(`The description follows ${templatePath}.\n`);
});

test("fails when the template argument is missing", () => {
  const result = runCheck("## Summary\n\nShips the checker.\n", []);

  expect(result.status).toBe(1);
  expect(result.output).toBe('::error title=Pull request description::Cannot read the template file "".\n');
  expect(result.output).not.toContain("grep:");
});

test("fails when the template file is missing", () => {
  const templatePath = join(tmpdir(), "missing-pr-template.md");

  const result = runCheck("## Summary\n\nShips the checker.\n", [templatePath]);

  expect(result.status).toBe(1);
  expect(result.output).toBe(
    `::error title=Pull request description::Cannot read the template file "${templatePath}".\n`,
  );
  expect(result.output).not.toContain("grep:");
});

test("fails when the template path is a directory", () => {
  const templatePath = mkdtempSync(join(tmpdir(), "pr-template-dir-"));
  onTestFinished(() => {
    rmSync(templatePath, { recursive: true, force: true });
  });

  const result = runCheck("## Summary\n\nShips the checker.\n", [templatePath]);

  expect(result.status).toBe(1);
  expect(result.output).toBe(
    `::error title=Pull request description::Cannot read the template file "${templatePath}".\n`,
  );
  expect(result.output).not.toContain("grep:");
});

test("fails when the template file is unreadable", () => {
  const directory = mkdtempSync(join(tmpdir(), "pr-template-unreadable-"));
  const templatePath = join(directory, "template.md");
  writeFileSync(templatePath, "## Summary\n");
  chmodSync(templatePath, 0);
  onTestFinished(() => {
    chmodSync(templatePath, 0o644);
    rmSync(directory, { recursive: true, force: true });
  });

  const result = runCheck("## Summary\n\nShips the checker.\n", [templatePath]);

  expect(result.status).toBe(1);
  expect(result.output).toBe(
    `::error title=Pull request description::Cannot read the template file "${templatePath}".\n`,
  );
  expect(result.output).not.toContain("grep:");
});

test.each<[string, string]>([
  ["a backtick fence", "```\n## Why\n```"],
  ["a tilde fence", "~~~\n## Why\n~~~"],
  ["a four-backtick fence", "````\n```\n## Why\n```\n````"],
  ["a fence indented three spaces", "   ```\n## Why\n   ```"],
])("accepts a checklist that follows %s", (_name, fence) => {
  const description = `## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n${fence}\n\n- [x] ran the script\n`;

  const result = runCheck(description);

  expect(result.status).toBe(0);
  expect(result.output).toBe("The description follows .github/pull_request_template.md.\n");
});

test("rejects headings that appear only inside a fenced code block", () => {
  const description =
    "```\n## Summary\n\nShips the checker.\n\n## Why\n\nBecause.\n\n## Verification\n\n- [x] ran the script\n```\n";

  const result = runCheck(description);

  expect(result.status).toBe(1);
  expect(result.output)
    .toBe(`::error title=Pull request description::Add the "## Summary" section from .github/pull_request_template.md.
::error title=Pull request description::Add the "## Why" section from .github/pull_request_template.md.
::error title=Pull request description::Add the "## Verification" section from .github/pull_request_template.md.
::error title=Pull request description::List at least one checklist item (- [ ] or - [x]) under "## Verification".
The description has 4 problem(s). Edit it to follow .github/pull_request_template.md.
`);
});

test("accepts sections that follow a closed fenced code block", () => {
  const description =
    "   ```\n## Summary\n## Why\n## Verification\n- [ ] \n   ````\t\n## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n- [x] ran the script\n";

  const result = runCheck(description);

  expect(result.status).toBe(0);
  expect(result.output).toBe("The description follows .github/pull_request_template.md.\n");
});

test("does not open a fence when the info string contains a backtick", () => {
  const description =
    "``` foo ` bar\n## Summary\n\nShips the checker.\n\n## Why\n\nEmpty sections used to pass.\n\n## Verification\n\n- [x] ran the script\n";

  const result = runCheck(description);

  expect(result.status).toBe(0);
  expect(result.output).toBe("The description follows .github/pull_request_template.md.\n");
});
