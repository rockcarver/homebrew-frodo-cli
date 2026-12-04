# Decision records

A decision record explains one lasting decision: why we chose it, what it means and what we gave up. Records are plain Markdown in the repository, so every contributor and every coding agent, whatever tool it uses, reads the same thing.

This folder holds the decisions that concern **this tap only**. There are none yet. Decisions that bind more than one repository (frodo-cli, frodo-lib, this tap) are core records, kept in the [core/](core/) folder; the section "Core decisions" below lists the ones that bind this repository.

## Rules

- An accepted record is binding for humans and agents until a newer record supersedes it. An agent whose task conflicts with one stops and says so in the issue or pull request.
- Only lasting decisions get a record: something you would be surprised to see reversed without discussion. Not minor implementation notes or routine refactors.
- An accepted record is never edited. It changes only by a record that lists it in `supersedes:`, by an erratum (a typo, a broken link) or by an entry in its `Known deviations` section, and the owners approve all three: this is the rule of Record Keeper, which [the `record-a-decision` skill](../../.claude/skills/record-a-decision/SKILL.md) says in full. Records in `core/` follow [core 0029](core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md). Never write `accepted` or `seal:` in a record: accepting is an act of the owners.
- A pull request that changes a decided behaviour adds or supersedes a record in the same pull request.
- Records are public. No credentials, tenant names, security-incident details or personal information.
- Write a record so it stays true: state the rule, not a value that changes. Leave out "currently", "now", "the latest" and any current version, count, size or line number. Say "e.g." or "for example" when an example helps, and date a fact that explains the decision ("on 2026-10-24 the pin was ..."). An accepted record is not edited to keep up with such a fact, so it must not contain one.
- `applies-to:` lists path globs where that helps; `issues:` lists related issues as `owner/repo#N`.

## Writing one

Copy `template.md` to `NNNN-short-title.md` (the next number, starting at 0001), write the status `proposed` and add a row to the index. Aim for under 40 lines; 60 is the limit, not counting a `Known deviations` or `Errata` section. A record has the sections `Context and problem statement`, `Decision` and `Consequences`, and may have `Known deviations`, `Alternatives considered` and `Errata`, in that order. `node .github/record-keeper/record-keeper.mjs validate docs/decisions --shared-folder core` checks this folder, and the check `Records integrity` judges a pull request that touches the records. The core records are checked by `node .github/scripts/validate-decision-records.mjs docs/decisions/core`, which CI runs.

## Core decisions

Core records bind more than one repository: the same file sits in the `core/` folder of every repository it binds and is cited as "core NNNN". This tap holds only the core records that bind it, plus core 0018 as history, so the numbers in `core/` have gaps here; a core record that binds this tap is added in the same change set as in the other repositories, and the weekly `Core records drift` workflow compares each file here with the same file in frodo-cli's `docs/decisions/core/`.

The records below are numbered apart from this folder's own records ([core 0029](core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md)). Record Keeper does not read `core/`; `.github/scripts/validate-decision-records.mjs` checks the front matter of the records, their sentence in this table and that they bind this tap.

| Number | Title | Status | Applies to | Rule |
| - | - | - | - | - |
| [core 0003](core/0003-guidance-for-agents-and-contributors-lives-in-the-repository.md) | Guidance for agents and contributors lives in the repository | superseded by 0026 | repository-wide | `AGENTS.md` is the single entry point and `CLAUDE.md` only imports it; accepted decision records bind humans and agents; guidance is public, with no credentials or tenant details. |
| [core 0008](core/0008-homebrew-installs-prebuilt-release-binaries.md) | Homebrew installs prebuilt release binaries | accepted | `Formula/**`, `tools/update-homebrew-formula.mjs` | Homebrew formulas install the prebuilt release zip pinned by sha256; `tools/update-homebrew-formula.mjs` generates them and the pipeline commits them to the tap, never by hand. |
| [core 0017](core/0017-security-reports-and-fixes-are-handled-privately-by-a-maintainer.md) | Security reports and fixes are handled privately by a maintainer | accepted | `SECURITY.md`, `.claude/skills/triage-a-security-report/**` | Suspected vulnerabilities are reported privately (see `SECURITY.md`); a maintainer owns security reports and unsolicited security fixes, and coding agents and the Concierge do not act on them. |
| [core 0018](core/0018-core-decision-records-are-kept-in-each-repository.md) | Core decision records are kept in each repository | superseded by 0029 | `docs/decisions/core/**`, `decisions/core/**` | A decision that binds more than one repository is one identical file in `core/` of every repository it binds, cited as "core NNNN"; a weekly check compares the copies, a Known deviations section is a status note the pull request that fixes the deviation may edit, and the umbrella repository is archived. |
| [core 0029](core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md) | Core decision records live in each repository, outside the Record Keeper kit | accepted | `docs/decisions/core/**`, `decisions/core/**` | A core record is one identical file in `core/` of every repository it binds, outside the Record Keeper kit (not read, sealed or audited by it) and checked by each repository's own validator and a weekly drift check; numbers are one sequence, an accepted record changes only by a successor or by the same correction in every repository, and a Known deviations section is a live status note. Supersedes core 0018. |

## Index

| # | Title | Status |
| - | - | - |
