# ENEE-641: Mathematical Foundations for Computer Engineering

Interactive learning companion for University of Maryland ENEE-641.

- Expected site: https://rhhanson-umd.github.io/ENEE-641/
- Main learning portal: https://rhhanson-umd.github.io/

## Local preview

```sh
python -m http.server 8000 -d site
```

Open http://localhost:8000/.

## Deploy

This repo is independently deployed with GitHub Actions. In GitHub, choose
Settings > Pages > Build and deployment > Source: GitHub Actions. The workflow
publishes `site/` on pushes to `main`.

## Browser smoke tests

`browser/smoke.spec.mjs` runs every page in `site/` in headless Chromium
(Playwright), served over HTTP under the Pages base path by `browser/serve.mjs`.
New pages are picked up automatically. For each page it checks:

- no console errors, page errors or failed local requests;
- no horizontal overflow at 375 px and 1280 px;
- at 1280 px, the header brand, the study-tools bar, the on-this-page row and the
  page's first heading start at the same left edge (within 1 px);
- every on-this-page row has at least 2 links;
- no serious or critical axe violations (WCAG 2.1 A and AA, colour contrast included).

It also checks once that the theme toggle switches and persists across reloads
and pages, and that Tab reaches the skip link and the primary navigation with a
visible focus outline. On each lesson with controls, it requires that one
slider, number field, select or button changes what the page shows.

Pages that break a rule today are listed by rule in `browser/site.config.mjs`.
A new failure fails the run, and so does a listed failure that has been fixed,
so the list has to stay exact.

Run locally (installs Chromium into Playwright's cache):

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

In CI, the separate **Browser smoke tests** workflow runs these checks on every
pull request and on `main`, apart from the math tests. Its "Summarize results"
step lists every failed test with its first error lines. On failure, the
`playwright-report` artifact holds the HTML report, traces and screenshots.
Automated checks don't replace a human accessibility review.

### Per-figure checks

`browser/figures.spec.mjs` runs in the same job. For each interactive figure, `browser/figures/` defines a known input and
the displayed output it must produce. The expected values come from small independent implementations in those files,
never from the page's own code. After the input, the figure's reset (or source/preset) control must restore exactly
the display shown on first load. Each page in `site/visualizations/` must have checks or be listed in `NO_CONTROLS`
with a reason, so a new figure cannot be missed. A failure prints the selector and the text actually displayed.

`browser/steppers.spec.mjs` checks every step-through widget listed in `browser/figures/steppers.mjs`. Previous must
return exactly the earlier display, Next must replay the same step, and after the widget's reset or restart control
the first step must replay exactly. Every "Previous" button in `site/visualizations/` must be listed there.

The `browser` job always reports, so it can be a required check. It installs Chromium and runs the suite only when
a change touches `site/`, `browser/`, the Playwright config, the package files or the workflow itself; see
`browser/relevant.mjs`. A newer push to the same pull request cancels the older run.

### Page layout
Every page uses one column, the header's 1180 px container: lesson and study pages start on the same left edge as the
brand, the study-tools bar and the on-this-page row, and figures, tables and widgets may use the full width.
Paragraph and list lines are capped at 75ch. The rule is at the end of `site/assets/styles.css`; its `main#main`
selector outranks per-page widths, so a new page needs no layout CSS of its own (a page with a new main class goes
into that selector). `browser/layout.spec.mjs` checks the home page, the study guide and every lesson: left edges
within 1 px and a full-width column at 1280 px, prose near 75 characters, and no horizontal overflow at 375 px.

## Live site verification

A green deploy does not prove the public site is current, so the `verify-live` job in
`.github/workflows/deploy.yml` checks the site itself once the `deploy` job has finished on `main`. `scripts/verify-live.mjs`
requests every page in `site/` under the course's base path and requires HTTP 200 and a byte-for-byte match with
the deployed commit's copy. It retries for about five minutes while the Pages CDN catches up. If `main` has moved
on, a later run checks the newer deploy, so a mismatch there is reported as a notice rather than a failure. It uses
Node built-ins and curl only. To check from your own machine:

```sh
npm run verify:live
```

`test/live.test.*` exercises it offline against a local stand-in server: a faithful copy passes, while a stale
page, a missing page and a site served at the wrong base path each fail.

## Source precedence

Lessons follow the topics and order of the course syllabus. Explanations, examples and figures are original work based on CLRS, 3rd edition, and the open sources listed on each page. Pages cite the CLRS chapter or section plus an open source and carry no dates or lecture numbers; the lesson order is set in `content/course-plan.json`. Independently authored practice is labeled as such.

### Course plan

`content/course-plan.json` is the single source of teaching order, in the course-template plan format (`scripts/lib/plan.mjs`): parts, then topics. A lesson topic is one lesson page under `site/visualizations/`; an outline topic has a summary, the CLRS chapter and at least one registered open source, and a generated page under `site/topics/`, labelled only "Outline". `content/course-cards.json` holds each lesson topic's index and study-guide cards (a page can have several), the CLRS chapter-group names and the exam-review links, keyed by id with no order of its own: in each part a card that names a chapter joins that chapter's group. `site/visualizations/course-sequence.js` keeps only the header navigation. Run `npm run build:sequence` after edits; it writes the index catalog, the Builds on / Next bars, the outline pages, the study guide, reference sheet and mastery checks, Resources and search, and `--check` verifies them all.

## Figure provenance

This repository follows the Learning Lab figure provenance standard
([FIGURE-PROVENANCE.md](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/FIGURE-PROVENANCE.md)).

- `content/figures.json` holds one record for every published figure: each interactive SVG (basis
  `original-computed`, drawn by the page's script and the engine modules named in `generator`), the favicon, and
  the owner-created cover. Records for figures that illustrate a numbered textbook figure cite it in `illustrates`.
- `scripts/validate_figures.py` and `schemas/figure-record.schema.json` are vendored unchanged from the portal at
  the commit recorded in `schemas/figure-provenance.vendor.json`. To update them, run
  `python3 scripts/vendor_figure_provenance.py PATH-TO-PORTAL-CHECKOUT FULL-COMMIT-SHA`.
- `test/test_figure_inventory.py` (run by `npm test`) checks:
  - the vendored files against their recorded SHA-256;
  - the records with the validator;
  - that every figure on the site has exactly one record, and no record points to a missing figure.

  **Adding a figure (an `<svg>`, `<img>` or `<canvas>`, or an image file) needs a record in the same PR.**

## Content rules

- Publish original explanations and independently drawn visualizations.
- Attribute textbooks and source examples; do not copy textbook figures.
- Default examples are original instances in the style of the cited figure, not its exact data, unless the instance is a standard demonstration from a linked open source (see AGENTS.md).
- Do not publish unreleased or restricted homework.
- Even once officially released, confirm permission to republish solutions.
- Keep algorithm math tested independently of the presentation layer.

The course roadmap is illustrative, not an instructor syllabus.

## Weekly link check

The Monday 09:00 UTC scheduled workflow (or manual dispatch after merge) checks
outside links with a polite standard-library client and maintains one
`link-check` issue for broken links. It never runs on PRs or pushes and never
blocks deployment. Unverified and redirected URLs are reported separately.
Run `python3 scripts/check_external_links.py --report report.md --json result.json`
for a network report, or add `--offline-fixtures test/fixtures/link_check` for a
fully offline dry run. Normal runs exit zero; `--strict` fails on broken links.
The header-only `scripts/link_check_ignore.txt` accepts explicit URL prefixes.

The existing `scripts/check-links.mjs` checks local files and anchors; this separate job checks outside URLs.
