# ENEE 641 — Repository Agent Instructions

## Mission and scope

This independent, student-created **ENEE 641 Mathematical Foundations for Computer Engineering** interactive learning companion is not an official UMD website. Repository: `RHHanson-UMD/ENEE-641`; intended public URL: https://rhhanson-umd.github.io/ENEE-641/.

Maintain only ENEE 641 here. The central portal and the ENEE 620/630 course sites have separate repos and maintenance chats. Coordinate shared math with `learning-core` through explicit, reviewed issue/PR handoffs; do not silently copy shared code or alter other course repos.

## Evidence and issue checkpoints

Before editing, inspect live `README.md`, source/test files, `package.json`, current PRs/issues/comments and workflows. Repository code and real deployment status override historical handoff notes.

Use **#14** for the chapter/section/figure inventory, **#15** for figure identifiers and alternative examples, **#12** for browser/Pages explorer integration, **#20** for syllabus/mastery guidance, **#21** for supplemental public resources, and **#22** for these instructions. Check issue state before starting work.

Before citing a textbook figure or section, confirm the CLRS edition and number in that edition. Never relabel a figure from one edition as another's.

For every interactive source-inspired figure, provide an independently drawn visualization with an original default and original alternative examples, and test default, changed-input, reset and failure/edge states. Check invariant/proof steps and the limits of every claimed reduction or algorithm.

## Topics, textbook and citations

Lessons follow the topics and order of the course syllabus. Explanations, examples and figures are original work based on CLRS, 3rd edition, and the open sources listed on each page.

Figure and section numbers differ between CLRS editions: cite the edition you checked.

**Figures and worked examples (owner rule):** "Cite the figure from the text and produce a similar but unique output except in the case of something which is a standard demonstration and can be found from authorized open source material." A lesson's default instance cites the textbook figure or section it illustrates, but its graph, point set, weights, formula or list is this project's own: similar in size and shape, so the same idea shows, and never the source's exact data. An instance may match the source exactly only when it is a standard demonstration that appears in an authorized open source (an open-licensed textbook, open course notes or Wikipedia), and the page links that source next to the instance. Label defaults as "Original example in the style of …".

For every lesson, the public citation is the CLRS edition plus figure or section, plus an open source. Original practice examples are labeled **independent practice**. Do not redistribute copyrighted figures or textbook extracts.

## Ordering and citations (owner rule)

- Nothing public carries dates or lecture, lesson or class numbers.
- Lessons follow how the material builds. `content/course-plan.json` is the single source of the parts, topics, lesson order and outline topics (index and study-guide card text, CLRS chapter-group names and exam-review links are in `content/course-cards.json`, which has no order of its own); run `npm run build:sequence` (`node scripts/build-sequence.mjs`) after changing either.
- An outline topic is labelled only "Outline": it has a summary, the CLRS chapter and at least one open source, and a generated page under `site/topics/`. When its lesson is written, set the topic to `lesson` with its page and cards; the outline page becomes a redirect.
- `test/no-dates.test.js`, `test/plan.test.mjs` and `test/progression.test.js` enforce this for `site/`.

## Figure provenance

This repository adopts the Learning Lab figure provenance standard, [FIGURE-PROVENANCE](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/FIGURE-PROVENANCE.md) version 1.1, at portal revision `99e3aeb`. It is the only portal standard adopted here. It adds to the rules in this file and never relaxes them.

- Every published figure (an `<svg>`, `<img>` or `<canvas>` on a page, or an image file under `site/`) has exactly one record in `content/figures.json`, added in the same PR as the figure. `test/test_figure_inventory.py` checks this, and `npm test` runs it.
- Figures are computed by this repository's own code (`original-computed`) or made by the owner (`owner-created`). Never trace, scan, screenshot or digitize a source figure, or reproduce its arrangement, annotations or visual style.
- When a figure illustrates a numbered textbook figure, its record cites that figure in `illustrates`. Under the owner rule in "Required source precedence and edition choice" above, the figure's data are this project's own unless it is a standard demonstration with a linked open source.

## Public rights and private source controls

Never upload private Google Drive/ELMS PDFs or URLs, paid textbook figures, instructor photos/slides/transcripts, restricted homework solutions, professor answer keys, unreleased exam questions, student data, access tokens or other credentials into a public branch, PR, issue, comment, test fixture, build artifact or GitHub Pages. Release of a solution does **not** authorize public redistribution. Check rights independently; cite source identifiers without reproducing restricted images. General-purpose synthetic proofs, examples and original schematics are preferred.

## Architecture, mathematical tests and UI

- Static `site/` HTML/CSS/JavaScript, independent GitHub Pages; do not introduce React/Vite/backend for a minor lesson.
- `package.json` exposes `npm test` using Node's built-in `node --test`; `.github/workflows/tests.yml` runs tests on PRs/pushes.
- `.github/workflows/deploy.yml` publishes `./site` on pushes to `main`.
- Keep pure algorithm engines separate from renderers/controllers. Existing subset-sum code is course-owned and **must not** be replaced by a `learning-core` import unless a compatibility analysis, pinned vendored revision and course-owned PR are reviewed.

For mathematical changes, state inputs, indexing, graph model, tie-break rules, units if relevant, preconditions and complexity claims. Test an ordinary case, independent small-instance oracle, degenerate and invalid cases, and counterexamples where applicable (disconnected graphs, negative edges/cycles, reduction constraints, unsatisfiable input or subset-sum precision). Do not infer correctness from visually plausible animation alone. Explain why algorithms work and why a method fails outside its assumptions.

Use dark mode by default and a persistently selectable light option. Maintain keyboard-operable controls, visible focus, sufficient contrast, accessible outputs, reset and intermediate steps; retain usable narrow-screen behavior without assuming the site must be rewritten for mobile.

## Change workflow and reporting

Work in focused issue-linked PRs. Inspect differences for prohibited publication material; run `npm test` for code/math changes plus link, keyboard/theme and desktop layout checks when possible. Verify the PR's CI separately from the post-merge Pages workflow and independently open the published course URL; do not claim deployment based on merge or green tests.

At each batch report files modified, tests actually executed, PR/commit, live Pages result or unverified status, copyright risks, and the next issue checkpoint. Close #22 only after this file is reviewed and acceptance verified.


## Mandatory publication and workflow security rules

These constraints apply to both human contributors and automated coding agents.
Before creating a public commit, PR, Issue, comment, artifact, or Pages deployment:

1. **No secrets:** Never paste or commit access tokens, GitHub PATs, API keys, passwords, SSH/private keys, session cookies, sensitive configuration, or credentials. Read secrets only from a dedicated secret store, and use a least-privilege short-lived credential if needed. If exposure occurs, stop publication, revoke/rotate privately, and never copy the value into a public remediation issue.
2. **No restricted academic data:** Never publish private Drive/ELMS URLs, instructor PDFs, office/lecture material, student records, answer keys, unreleased homework or copyrighted figures without documented redistribution rights. Solution release alone is insufficient. Prefer original independent examples and neutral source references.
3. **No dangerous workflows:** Keep third-party GitHub Actions pinned to verified full commit SHAs; set minimal explicit workflow permissions; do not introduce \`pull_request_target\`, \`workflow_run\`, or workflow-wide write tokens without separate security review. Deploy only from reviewed \`main\` changes.
4. **Do not bypass checks:** The publication safety gate and Gitleaks secret scan must pass before merge. Never disable, skip, weaken or add an exclusion to either tool merely to clear a failing check. A false positive requires documented maintainer review and a tested narrow fix.
5. **Pre-merge review:** Inspect the full diff for accidental publication and workflow privilege changes. Require independent approval for security-control changes when GitHub branch protections support it. Verify Pages after deploy; do not treat passing CI as proof of publication safety or licensing.
6. **New repositories:** Copy this policy, the pinned-workflow baseline, secret scanning and publication guard into every new course repo before enabling Pages.

The automated \`scripts/check_publication.py\` gate blocks common accidental disclosure paths, selected restricted file formats, private course-storage URLs, and unsafe workflow references. It cannot determine copyright ownership or detect every secret; maintain human rights/security review as a separate requirement.
