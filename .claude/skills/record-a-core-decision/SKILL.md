---
name: record-a-core-decision
description: Write, supersede or index a core decision record, the kind that binds several Frodo repositories and lives in docs/decisions/core/ of each one it binds. Use when a decision spans repositories, when a core record that binds this tap is added or changes, or when a pull request edits or removes the Known deviations section of a core record. A decision that concerns only this tap is not a core record and follows the record-a-decision skill, which Record Keeper installs.
---

# Record a core decision

A core record is one decision that binds several repositories. Its file is identical in each of them, so a change to it is a change in every one of them. The record that governs core records is [core 0029](../../../docs/decisions/core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md); this skill is the order of the steps and the traps. It is not a how-to for the records of this tap alone: those are in `docs/decisions/` and follow the `record-a-decision` skill, which Record Keeper installs and replaces at every update, so it is never edited here.

**Record Keeper does not read `docs/decisions/core/`** ([core 0029](../../../docs/decisions/core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md)): a core record has no seal, is not audited and is not judged by the check `Records integrity`. Its checks are this repository's own: `.github/scripts/validate-decision-records.mjs`, which checks core records only and is run by the workflow `decision-records.yml`, and a weekly workflow that compares the folder with frodo-cli's. The rules of Record Keeper (seals, errata, the vouching of a supersession) do not apply to a core record; core 0029 and the steps below do.

## Is it a core record?

Write one for a lasting decision that binds more than one repository: something a maintainer would be surprised to see reversed without discussion. Do not write one for a bug fix, a routine refactor, an implementation note or a one-off choice.

- Concerns only this tap: not a core record. Use the `record-a-decision` skill; the records are in `docs/decisions/`.
- Binds more than one repository (frodo-cli, frodo-lib, this tap): a core record, the same file in the `core/` folder of every repository it binds (frodo-cli keeps them in `docs/decisions/core/`, frodo-lib in `decisions/core/`; this tap holds only the ones that bind it). That is one pull request per repository with an identical file. The umbrella repository rockcarver/frodo is archived: do not add records there.
- Do not start one on your own: ask a maintainer in the issue or pull request.

## Steps

1. **Read first.** Open the index in `docs/decisions/README.md` (the "Core decisions" table) and the records near your change. If your task conflicts with an accepted record, stop and say so in the issue or pull request, unless replacing that record is the whole point of the change and a maintainer asked for it. The binding records are listed in [AGENTS.md](../../../AGENTS.md).
2. **Take the number** from the other repositories: the next one after the highest core number in any repository that holds core records. Core numbers are one sequence across the repositories, separate from the numbers of this repository's own records, and are never reused. Here they have gaps, because this tap holds only the core records that bind it. Cite a core record as "core NNNN" with a link, never as a bare number: both numberings start at `0001`.
3. **Copy the template.** `cp docs/decisions/template.md docs/decisions/core/NNNN-short-title.md`. The file name is lower case with hyphens and says what was decided (`0018-core-decision-records-are-kept-in-each-repository.md`).
4. **Fill in the front matter.** Only these keys are accepted:
   - `status:` `proposed`, `accepted`, `rejected`, `deprecated` or `superseded by NNNN`: the list of the core validator, which a core record follows. The kit has no bare `deprecated` for the records of `docs/decisions/`, so prefer `superseded by NNNN` to `deprecated`. Write `proposed`: a proposed record is not binding, and accepting it is an act of the owners, in their own commit.
   - `date:` a real `YYYY-MM-DD` date.
   - `decision-makers:` normally `maintainers`. No personal names or e-mail addresses.
   - `applies-to:` path globs the decision governs, where that helps. Write globs that are right in each repository, listing both layouts when they differ.
   - `issues:` related issues as `owner/repo#123`.
   - `repos:` required, and the template has no such line: every repository the record binds, as `rockcarver/<name>`. Here it must list `rockcarver/homebrew-frodo-cli`, except in core 0018, which is held here as history. Lists are `- item` lines under the key.

   No other key (not `seal:` and not `supersedes:`, which are keys of Record Keeper), no repeated key. Do not put anything specific to one repository into the text.
5. **Write the body.** A `# Title` line, then `## Context and problem statement` (what forced the decision, two or three sentences), `## Decision` (the rules a contributor or agent can follow, with paths in backticks) and `## Consequences` (what changes, what gets harder, what to watch). Optional, in this order after those: `## Known deviations` (where reality does not match yet) and `## Alternatives considered`. Aim for under 40 lines; 60 is the hard limit. Each section needs content.

   **Write what stays true.** A decision outlives the code around it, and an accepted record is not edited when a number moves, so a record that states a changing value is wrong sooner or later. State the rule, not the value: "budgets follow measured runs, e.g. 8 credits for one gate", not "the budget is currently 8 credits". Avoid "currently", "now", "today", "the latest" and any current version, count, size, budget or line number. Say "e.g." or "for example" when an example helps. When a fact is part of why you decided, put it in the context with its date ("when this was decided, on 2026-10-24, the pin was ..."): a dated fact is a measurement and stays true. For a value that changes, name where it lives (the file, the command, the test) instead of copying it. Before you finish, read each sentence and ask whether it could become false while the decision stands. If so, reword it or date it.
6. **Index it** with a row in the "Core decisions" table of `docs/decisions/README.md`: the number written "core NNNN" and linked to its file (`core/NNNN-short-title.md`), the title, the status, the `applies-to` globs in backticks, or `repository-wide` when there are none, and one sentence of the rule. The status text in the row must match the record's status exactly.
7. **Make the same change in the other repositories** that the record binds, each with its own row in the decisions README, and merge the pull requests together. `.github/workflows/core-records-drift.yml` runs `.github/scripts/check-core-records-drift.mjs` every week, compares this folder with frodo-cli's and fails the run on a different file, or on a frodo-cli core record that binds this tap and is not held here. It opens no issue: a red run is the signal.
8. **Superseding and correcting** ([core 0029](../../../docs/decisions/core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md)). A changed decision is a new core record, written `proposed`. In the old record change only the status to `superseded by NNNN`, in every repository that holds it, and update its index row; say in the new record's context what changed and why. The number only has to be well-formed here: the record that supersedes may bind other repositories only and not be held by this tap. A correction (a typo, a wording) is the same edit in every repository that holds the record, in one set of pull requests whose descriptions say so, and both owners approve. Never edit the decision of an accepted core record, and never renumber. If an accepted record already states a changing fact as permanent, do not edit it yourself: tell a maintainer, who decides whether it is a correction or needs a new record.
9. **Known deviations.** The section of a core record is a live status note, not the kit's append-only deviation entry ([core 0029](../../../docs/decisions/core/0029-core-decision-records-live-in-each-repository-outside-the-record-keeper-kit.md)): it names the tracking issue and the commit it was written against, and the pull request that fixes the deviation or opens its tracking issue may add, edit or remove it without a new record, saying so in the description. Make the same edit in every repository that holds the record, so the copies stay identical and a record never claims that a fixed defect is still open. This rule is for core records only: a record of `docs/decisions/` is sealed, and its deviation entries are an act of Record Keeper that the owners approve (the `record-a-decision` skill).
10. **Make it findable.** If the record binds agents, add it to the `Decisions` section of `AGENTS.md` once it is accepted.
11. **Check.**

    ```console
    node .github/scripts/validate-decision-records.mjs docs/decisions/core
    ```

    It checks core records only (the kit's `validate docs/decisions --shared-folder core` is the check of this tap's own folder). It checks the file names, the front matter keys and statuses, the section order, the 60-line limit, credentials, that `repos:` is well formed and lists this tap, and that every core record has a row in the "Core decisions" table with the right status. It cannot judge what a decision says: do the screen below yourself.

## Sensitivity screen

Records are public. Before you commit, read your text for:

- credentials, keys, tokens and tenant or host names;
- how a security problem was found, reproduced or exploited: record the rule that follows from it, not the incident;
- names, e-mail addresses or other personal information of people, and anything said in private;
- internal chat, tickets or links a reader cannot open.

If the reason for a decision is sensitive, state the rule and leave the reason out, or ask a maintainer how to word it.

## The pull request

- The pull request that changes a decided behaviour contains the record that adds or supersedes it. A record about work that is not in the pull request goes in its own pull request.
- One record per decision. Say in the description which decision it is, which issue it comes from and what it replaces. Write the description as carefully as the record: an edit history keeps earlier revisions of it.
- The owners accept. Never write `accepted` in a record and do not merge: accepting is an act of the owners, in their own commit.

## Stop and ask when

- Your change contradicts an accepted record.
- You are not sure whether the decision binds this tap alone or several repositories.
- The reasoning you would have to write down is sensitive.
- The validator fails in a way you cannot explain: do not weaken it to get a pass.
