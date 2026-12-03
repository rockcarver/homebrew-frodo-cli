import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HISTORY_RECORDS, RULE_RECORD, THIS_REPO, validateDecisionRecords } from './validate-decision-records.mjs';

// The validator checks the core records only (core 0029): one identical file per repository it
// binds, held in docs/decisions/core. This repository holds only the ones that bind it plus
// core 0018 as history, so numbers have gaps. The records of docs/decisions itself, if there
// are any, are checked by Record Keeper, and nothing in this file judges them.
const TAP = THIS_REPO;
const CODE = ['rockcarver/frodo-cli', 'rockcarver/frodo-lib'];

const RECORD = (n, extra = {}) => {
  const fm = {
    status: 'accepted',
    date: '2026-10-24',
    list_decision_makers: ['maintainers'],
    list_repos: ['rockcarver/frodo-cli', TAP],
    ...extra,
  };
  const lines = ['---', `status: ${fm.status}`, `date: ${fm.date}`, 'decision-makers:', ...fm.list_decision_makers.map((x) => `  - ${x}`), 'repos:', ...fm.list_repos.map((x) => `  - ${x}`), '---', '', `# Record ${n}`, '', '## Context and problem statement', '', 'Why.', '', '## Decision', '', 'What.', '', '## Consequences', '', 'So what.', ''];
  return lines.join('\n');
};
const ROW = (n, file, status = 'accepted') => `| [core ${n}](core/${file}) | T | ${status} | repository-wide | r |`;
const README = (rows, intro = '') => ['# Decisions', '', intro, '', '## Core decisions', '', '| Number | Title | Status | Applies to | Rule |', '| - | - | - | - | - |', ...rows, ''].join('\n');

const RULE_FILE = `${RULE_RECORD}-rule-thing.md`;
const HISTORY_FILE = `${HISTORY_RECORDS[0]}-history-thing.md`;
const CORE_FILES = {
  '0003-third-thing.md': RECORD(3),
  [HISTORY_FILE]: RECORD(Number(HISTORY_RECORDS[0]), { status: `superseded by ${RULE_RECORD}`, list_repos: CODE }),
  [RULE_FILE]: RECORD(Number(RULE_RECORD), { list_repos: [...CODE, TAP] }),
};
const CORE_ROWS = [
  ROW('0003', '0003-third-thing.md'),
  ROW(HISTORY_RECORDS[0], HISTORY_FILE, `superseded by ${RULE_RECORD}`),
  ROW(RULE_RECORD, RULE_FILE),
];

/** A records folder with a README.md and a core/ folder; returns the core folder. */
function coreFixture(mutate = () => {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-core-'));
  fs.mkdirSync(path.join(root, 'core'));
  const files = { 'README.md': README([...CORE_ROWS]) };
  const core = { ...CORE_FILES };
  mutate(files, core);
  for (const [name, text] of Object.entries(files)) if (text !== null) fs.writeFileSync(path.join(root, name), text);
  for (const [name, text] of Object.entries(core)) if (text !== null) fs.writeFileSync(path.join(root, 'core', name), text);
  return path.join(root, 'core');
}
const checkCore = (mutate) => validateDecisionRecords({ dir: coreFixture(mutate) });
const has = (problems, text) => assert.ok(problems.some((p) => p.includes(text)), `expected a problem containing "${text}", got: ${JSON.stringify(problems)}`);
const THIRD = '0003-third-thing.md';
const edit = (replacer) => (f, c) => { c[THIRD] = replacer(c[THIRD], f); };

test('a folder with the records that bind this tap, the rule and core 0018 as history is valid, gaps and all', () => {
  assert.deepEqual(checkCore(() => {}), []);
});
test('a missing folder or index is a problem', () => {
  has(validateDecisionRecords({ dir: '/nonexistent-decisions-dir/core' }), 'does not exist');
  has(checkCore((f) => { f['README.md'] = null; }), 'README.md is missing');
});
test('the records folder itself is refused: its records are the kit\'s', () => {
  const root = path.dirname(coreFixture((f) => { f['0001-own-thing.md'] = RECORD(1); }));
  has(validateDecisionRecords({ dir: root }), 'is not a core/ folder');
});
test('the rule for core records must be held', () => {
  has(checkCore((f, c) => { delete c[RULE_FILE]; f['README.md'] = README(CORE_ROWS.filter((r) => !r.includes(RULE_FILE))); }), `core ${RULE_RECORD}, the rule for core records, is missing`);
});
test('file names and numbers', () => {
  has(checkCore((f, c) => { c['0009_Bad Name.md'] = RECORD(9); }), 'the name must be NNNN-short-title.md');
  has(checkCore((f, c) => { c['0003-other-thing.md'] = RECORD(3); f['README.md'] = README([...CORE_ROWS, ROW('0003', '0003-other-thing.md')]); }), 'used twice');
});
test('front matter is strict, and repos is required', () => {
  has(checkCore(edit(() => 'no front matter\n')), 'must start with a front matter block');
  has(checkCore(edit((t) => t.replace('status: accepted\n', ''))), 'missing front matter key "status"');
  has(checkCore(edit((t) => t.replace(/repos:[\s\S]*?\n---/, '---'))), 'missing front matter key "repos"');
  has(checkCore(edit((t) => t.replace('date: 2026-10-24', 'date: 2026-02-30'))), 'real YYYY-MM-DD date');
  has(checkCore(edit((t, f) => { f['README.md'] = README([ROW('0003', THIRD, 'maybe'), ...CORE_ROWS.slice(1)]); return t.replace('status: accepted', 'status: maybe'); })), 'must be one of');
  has(checkCore(edit((t) => t.replace('date: 2026-10-24\n', 'date: 2026-10-24\nowner: me\n'))), 'unknown front matter key');
  has(checkCore(edit((t) => t.replace('decision-makers:\n  - maintainers', 'decision-makers: maintainers'))), 'must be a list');
  has(checkCore(edit((t) => t.replace('status: accepted', 'status: accepted\nstatus: proposed'))), 'duplicate key');
});
test('the keys and the section of the kit are not core keys: a core record has no seal, no supersedes and no errata', () => {
  has(checkCore(edit((t) => t.replace('date: 2026-10-24\n', 'date: 2026-10-24\nseal: sha256-g1:' + '0'.repeat(64) + '\n'))), 'unknown front matter key "seal"');
  has(checkCore(edit((t) => t.replace('date: 2026-10-24\n', 'date: 2026-10-24\nsupersedes:\n  - 0001\n'))), 'unknown front matter key "supersedes"');
  has(checkCore(edit((t) => t + '\n## Errata\n\nNone.\n')), 'unknown section "## Errata"');
});
test('repos names must be well formed and list this tap, except for the records held as history', () => {
  has(checkCore(edit(() => RECORD(3, { list_repos: ['rockcarver/frodo-cli', TAP, 'not a repo'] }))), 'must be owner/name');
  has(checkCore(edit(() => RECORD(3, { list_repos: CODE }))), `does not list ${TAP}`);
  assert.deepEqual(checkCore((f, c) => { c[HISTORY_FILE] = RECORD(Number(HISTORY_RECORDS[0]), { status: `superseded by ${RULE_RECORD}`, list_repos: ['rockcarver/frodo-cli'] }); }), []);
  has(checkCore((f, c) => { c[RULE_FILE] = RECORD(Number(RULE_RECORD), { list_repos: CODE }); }), `does not list ${TAP}`);
});
test('a record may be superseded by one this repository does not hold, and not by itself', () => {
  const superseded = (to) => (f, c) => {
    c[THIRD] = RECORD(3, { status: `superseded by ${to}` });
    f['README.md'] = README([ROW('0003', THIRD, `superseded by ${to}`), ...CORE_ROWS.slice(1)]);
  };
  assert.deepEqual(checkCore(superseded('0042')), []);
  has(checkCore(superseded('0003')), 'cannot supersede itself');
});
test('the body needs a title and the sections in order, each with content', () => {
  has(checkCore(edit((t) => t.replace('# Record 3', 'Record 3'))), 'must start with a "# Title"');
  has(checkCore(edit((t) => t.replace('## Decision', '## Outcome'))), 'unknown section');
  has(checkCore(edit((t) => t.replace(/## Consequences[\s\S]*/, ''))), 'missing section "## Consequences"');
  assert.deepEqual(checkCore(edit((t) => t + '\n## Known deviations\n\nSee 0002.\n\n## Alternatives considered\n\nNone.\n')), []);
  has(checkCore(edit((t) => t.replace('## Consequences', '## Known deviations\n\nEarly.\n\n## Consequences'))), 'out of order');
  has(checkCore(edit((t) => t.replace('## Decision\n\nWhat.\n\n## Consequences\n\nSo what.\n', '## Consequences\n\nSo what.\n\n## Decision\n\nWhat.\n'))), 'out of order');
  has(checkCore(edit((t) => t.replace('What.', ''))), 'is empty');
});
test('records stay short and carry no credentials', () => {
  has(checkCore(edit((t) => t + 'filler\n'.repeat(70))), 'longer than');
  has(checkCore(edit((t) => t + 'token ghp_' + 'a'.repeat(30) + '\n')), 'credential');
});
test('the "Core decisions" table lists every core file with its status and nothing else', () => {
  has(checkCore((f) => { f['README.md'] = README(CORE_ROWS.slice(1)); }), 'has no row linking core/0003-third-thing.md');
  has(checkCore((f) => { f['README.md'] = README([ROW('0003', THIRD, 'proposed'), ...CORE_ROWS.slice(1)]); }), 'does not show the status "accepted"');
  has(checkCore((f) => { f['README.md'] = README([...CORE_ROWS, ROW('0099', '0099-ghost.md')]); }), 'links core/0099-ghost.md, which does not exist');
});
test('a link in the text above the table does not count as the row', () => {
  const link = '[core 0003](core/0003-third-thing.md)';
  has(checkCore((f) => { f['README.md'] = README(CORE_ROWS.slice(1), `See ${link}.`); }), 'has no row linking core/0003-third-thing.md');
  assert.deepEqual(checkCore((f) => { f['README.md'] = README(CORE_ROWS, `See ${link}.`); }), []);
});

// The real files: the folder is valid, and the wording of the record rules links the rule of the
// kit and core 0029 instead of restating them.
const REAL = (rel) => fs.readFileSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url)), 'utf8');
const REAL_FILE = (id) => fs.readdirSync(fileURLToPath(new URL('../../docs/decisions/core', import.meta.url))).find((f) => f.startsWith(`${id}-`));
const CORE_29 = 'core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md';
const readme = () => REAL('docs/decisions/README.md');
const row = (number) => readme().split('\n').find((l) => new RegExp(`^\\|\\s*\\[core ${number}\\]\\(`).test(l)) ?? '';

test('the core records of this tap are valid and indexed', () => {
  assert.deepEqual(validateDecisionRecords({ dir: fileURLToPath(new URL('../../docs/decisions/core', import.meta.url)) }), []);
});
test('the constants of the validator name files that exist: the rule for core records, and core 0018 as history', () => {
  assert.ok(REAL_FILE(RULE_RECORD), `core ${RULE_RECORD} is not in docs/decisions/core`);
  for (const id of HISTORY_RECORDS) assert.ok(REAL_FILE(id), `core ${id} is not in docs/decisions/core`);
  assert.equal(`core/${REAL_FILE(RULE_RECORD)}`, CORE_29);
});
test('core 0029 supersedes core 0018 and binds the three repositories', () => {
  assert.match(REAL('docs/decisions/core/0018-core-decision-records-are-kept-in-each-repository.md'), /^status: superseded by 0029$/m);
  const rule = REAL(`docs/decisions/${CORE_29}`);
  assert.match(rule, /^status: (proposed|accepted)$/m);
  assert.match(rule, /^repos:\n {2}- rockcarver\/frodo-cli\n {2}- rockcarver\/frodo-lib\n {2}- rockcarver\/homebrew-frodo-cli\n/m);
  assert.ok(rule.includes('](0018-core-decision-records-are-kept-in-each-repository.md)'));
});
test('core 0029 says that Known deviations is a live status note and not the kit deviation entry', () => {
  const rule = REAL(`docs/decisions/${CORE_29}`);
  assert.match(rule, /Known deviations is a live status note/);
  assert.match(rule, /not the kit's append-only deviation entry/);
});
test('the README rule links the rule of the kit and core 0029, and does not restate them', () => {
  const line = readme().split('\n').find((l) => l.startsWith('- An accepted record is never edited')) ?? '';
  assert.ok(line.includes('](../../.claude/skills/record-a-decision/SKILL.md)'), line);
  assert.ok(line.includes(`](${CORE_29})`), line);
  assert.ok(line.includes('`supersedes:`'), line);
  assert.doesNotMatch(readme(), /except for typos/);
});
test('the README index shows core 0018 as superseded and has a row for core 0029', () => {
  assert.match(row('0018'), /\| superseded by 0029 \|/);
  assert.match(row('0029'), /\| (proposed|accepted) \|/);
});
test('the record-a-core-decision skill links core 0029 and not core 0018', () => {
  const skill = REAL('.claude/skills/record-a-core-decision/SKILL.md');
  assert.ok(skill.includes(`](../../../docs/decisions/${CORE_29})`));
  assert.doesNotMatch(skill, /\]\([^)]*core\/0018-/);
  assert.ok(skill.includes('validate-decision-records.mjs docs/decisions/core'));
});
test('the workflow runs the validator on the core folder only', () => {
  const workflow = REAL('.github/workflows/decision-records.yml');
  assert.match(workflow, /run: node \.github\/scripts\/validate-decision-records\.mjs docs\/decisions\/core\s*$/m);
});
