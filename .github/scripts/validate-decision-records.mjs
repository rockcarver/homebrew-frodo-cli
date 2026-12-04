#!/usr/bin/env node
// Validates the core decision records of this tap, the files in docs/decisions/core/
// (see docs/decisions/README.md). A core record is one file kept identical in every
// repository it binds (core 0029), and Record Keeper leaves it alone: the settings
// name `core` as the shared folder and allow changes in it
// (.github/record-keeper/settings.yml), so this script is the only check of the
// folder. The records of docs/decisions/ itself are checked by Record Keeper
// (.github/record-keeper/record-keeper.mjs validate docs/decisions --shared-folder core),
// not here, and a record of that folder is not judged by this script.
// No dependencies. Usage: node validate-decision-records.mjs [docs/decisions/core]
// The index of the core records is the "Core decisions" table of the README.md
// one folder up.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STATUSES = ['proposed', 'accepted', 'rejected', 'deprecated'];
const KEYS = ['status', 'date', 'decision-makers', 'applies-to', 'issues', 'repos'];
const LIST_KEYS = new Set(['decision-makers', 'applies-to', 'issues', 'repos']);
const SECTIONS = [
  'Context and problem statement',
  'Decision',
  'Consequences',
  'Known deviations',
  'Alternatives considered',
];
const REQUIRED_SECTIONS = SECTIONS.slice(0, 3);
const MAX_LINES = 60;
const RECORD_FILE = /^(\d{4})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const SECRET =
  /(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})/;
const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

// This tap holds only the core records that bind it, so the numbers of core/ have
// gaps here. Core 0029 is the rule for core records and binds this tap.
export const THIS_REPO = 'rockcarver/homebrew-frodo-cli';
export const RULE_RECORD = '0029';
// Core 0018, which core 0029 supersedes, is held here as history, although its
// `repos:` does not list this repository.
export const HISTORY_RECORDS = ['0018'];

/** Splits a record into its front matter (flat keys, lists as "- item" lines) and body. */
export function parseFrontMatter(text) {
  const lines = text.split('\n');
  if (lines[0] !== '---') return { error: 'must start with a front matter block (---)' };
  const end = lines.indexOf('---', 1);
  if (end < 0) return { error: 'front matter is not closed with ---' };
  const data = {};
  let list = null;
  for (const line of lines.slice(1, end)) {
    if (line.trim() === '') continue;
    const item = line.match(/^\s+-\s+(.*\S)\s*$/);
    if (item) {
      if (!list) return { error: `list item outside a list: "${line.trim()}"` };
      list.push(item[1]);
      continue;
    }
    const kv = line.match(/^([a-z-]+):\s*(.*?)\s*$/);
    if (!kv) return { error: `cannot read front matter line: "${line}"` };
    if (kv[1] in data) return { error: `duplicate key "${kv[1]}"` };
    if (kv[2] === '') {
      list = [];
      data[kv[1]] = list;
    } else {
      list = null;
      data[kv[1]] = kv[2];
    }
  }
  return { data, body: lines.slice(end + 1) };
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * Checks one record file: length, credentials, front matter and sections.
 * Pushes "<file>: <problem>" lines to `problems`. `supersedeTarget(n)` says
 * whether a "superseded by NNNN" target exists. Returns the record's status
 * (or undefined when the front matter is unreadable).
 */
function checkRecord({ file, number, text, supersedeTarget, problems, extra }) {
  const fail = (msg) => problems.push(`${file}: ${msg}`);
  if (text.split('\n').filter((l, i, a) => i < a.length - 1 || l !== '').length > MAX_LINES) fail(`longer than ${MAX_LINES} lines`);
  if (SECRET.test(text)) fail('looks like it contains a credential');
  const fm = parseFrontMatter(text);
  if (fm.error) {
    fail(fm.error);
    return undefined;
  }
  const { data, body } = fm;
  for (const key of Object.keys(data)) {
    if (!KEYS.includes(key)) fail(`unknown front matter key "${key}"`);
    else if (LIST_KEYS.has(key) !== Array.isArray(data[key])) fail(`"${key}" must be ${LIST_KEYS.has(key) ? 'a list' : 'a single value'}`);
    else if (Array.isArray(data[key]) && data[key].length === 0) fail(`"${key}" must not be empty`);
  }
  for (const key of ['status', 'date', 'decision-makers', 'repos']) {
    if (!(key in data)) fail(`missing front matter key "${key}"`);
  }
  if (typeof data.status === 'string') {
    const sup = data.status.match(/^superseded by (\d{4})$/);
    if (sup) {
      if (!supersedeTarget(Number(sup[1]))) fail(`superseded by ${sup[1]}, which does not exist`);
      else if (Number(sup[1]) === number) fail('cannot supersede itself');
    } else if (!STATUSES.includes(data.status)) {
      fail(`status "${data.status}" must be one of ${STATUSES.join(', ')} or "superseded by NNNN"`);
    }
  }
  if (typeof data.date === 'string' && !validDate(data.date)) fail(`date "${data.date}" must be a real YYYY-MM-DD date`);
  const first = body.find((l) => l.trim() !== '');
  if (!first || !/^# \S/.test(first)) fail('the body must start with a "# Title" heading');
  const headings = body.filter((l) => /^## /.test(l)).map((l) => l.slice(3).trim());
  for (const h of headings) if (!SECTIONS.includes(h)) fail(`unknown section "## ${h}"`);
  for (const h of REQUIRED_SECTIONS) if (!headings.includes(h)) fail(`missing section "## ${h}"`);
  const order = headings.filter((h) => SECTIONS.includes(h)).map((h) => SECTIONS.indexOf(h));
  if (order.some((v, i) => i > 0 && v <= order[i - 1])) fail('sections are out of order or repeated');
  body.forEach((l, i) => {
    if (!/^## /.test(l)) return;
    const rest = body.slice(i + 1);
    const next = rest.findIndex((x) => /^## /.test(x));
    const content = (next < 0 ? rest : rest.slice(0, next)).filter((x) => x.trim() !== '');
    if (content.length === 0) fail(`section "${l.trim()}" is empty`);
  });
  if (extra) extra({ data, fail });
  return typeof data.status === 'string' ? data.status : undefined;
}

/**
 * Returns a list of problems, empty when every core record is valid. `dir` is
 * the core folder (docs/decisions/core) and `indexFile` the README.md with the
 * "Core decisions" table (default: the README.md one folder up). A core record
 * is one file kept identical in every repository it binds, so this repository
 * holds only the ones that bind it (and core 0018 as history) and the numbers
 * have gaps: they are never reused and never need to be contiguous here. Each
 * file has the front matter and the sections of a core record, `repos:` with
 * well-formed names that list this repository (core 0018 excepted), and a row
 * in the table that links it and shows its status. `superseded by NNNN` only
 * has to be well-formed, since the record that supersedes may bind other
 * repositories only.
 */
export function validateDecisionRecords({ dir, indexFile = path.join(dir, '..', 'README.md') }) {
  const problems = [];
  if (!fs.existsSync(dir)) return [`${dir} does not exist`];
  if (path.basename(path.resolve(dir)) !== 'core') return [`${dir} is not a core/ folder: this script checks the core records only, and the records of docs/decisions/ are checked by Record Keeper`];
  if (!fs.existsSync(indexFile)) problems.push(`${indexFile} is missing`);
  const text = fs.existsSync(indexFile) ? fs.readFileSync(indexFile, 'utf8') : '';
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  const records = [];
  for (const file of files) {
    const m = file.match(RECORD_FILE);
    if (!m) {
      problems.push(`core/${file}: the name must be NNNN-short-title.md (lower case, hyphens)`);
      continue;
    }
    records.push({ file, number: Number(m[1]), id: m[1] });
  }
  const numbers = records.map((r) => r.number);
  numbers.forEach((n, i) => {
    if (numbers.indexOf(n) !== i) problems.push(`core: number ${String(n).padStart(4, '0')} is used twice`);
  });
  if (!records.some((r) => r.id === RULE_RECORD)) problems.push(`core: core ${RULE_RECORD}, the rule for core records, is missing`);
  const statusOf = {};
  for (const { file, number, id } of records) {
    const body = fs.readFileSync(path.join(dir, file), 'utf8');
    statusOf[file] = checkRecord({
      file: `core/${file}`,
      number,
      text: body,
      supersedeTarget: () => true,
      problems,
      extra: ({ data, fail }) => {
        const repos = Array.isArray(data.repos) ? data.repos : [];
        for (const r of repos) if (!REPO_NAME.test(r)) fail(`repos entry "${r}" must be owner/name`);
        if (repos.length > 0 && !HISTORY_RECORDS.includes(id) && !repos.includes(THIS_REPO)) {
          fail(`repos does not list ${THIS_REPO}: this repository holds only the core records that bind it (and core ${HISTORY_RECORDS.join(', ')} as history)`);
        }
      },
    });
  }
  for (const { file } of records) {
    // A table row only: the text above the table may link the same file.
    const row = text.split('\n').find((l) => l.startsWith('|') && l.includes(`(core/${file})`));
    if (!row) problems.push(`README.md: the "Core decisions" table has no row linking core/${file}`);
    else if (statusOf[file] && !row.includes(statusOf[file])) problems.push(`README.md: the "Core decisions" row for core/${file} does not show the status "${statusOf[file]}"`);
  }
  for (const link of text.matchAll(/\(core\/(\d{4}-[a-z0-9-]+\.md)\)/g)) {
    if (!records.some((r) => r.file === link[1])) problems.push(`README.md: the "Core decisions" table links core/${link[1]}, which does not exist`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] || 'docs/decisions/core';
  const problems = validateDecisionRecords({ dir });
  for (const p of problems) console.error(`::error::${p}`);
  console.log(problems.length === 0 ? `core decision records in ${dir}: ok` : `${problems.length} problem(s) in ${dir}`);
  process.exit(problems.length === 0 ? 0 : 1);
}
