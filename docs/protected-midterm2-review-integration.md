# Midterm II interactive review — protected integration checkpoint

**Revision:** 2, received November 29, 2026  
**Status:** Supersedes prior private staging package; independently checked offline but **not published or committed to a public repository**.

## Access-control boundary

`RHHanson-UMD/ENEE-641` is currently public, and `.github/workflows/deploy.yml` publishes all `site/` content to unauthenticated GitHub Pages. No private course repository or protected hosting endpoint was available through the connected GitHub account at this checkpoint. Accordingly the detailed Revision 2 HTML, CSS, JavaScript, question bank and explanations have **not** been committed to a public branch or PR, embedded in the public website, or copied into this public document. This supersedes the original staging notes recorded in PR #53.

## Revision 2 readiness

The owner-supplied Revision 2 package and README have been inspected and transformed to the existing static-site route layout in a **private local staging package only**:

- Destination once protected: `site/reviews/midterm-2/index.html`, `review.css`, `review.js`.
- Protected page title: **Midterm II — Interactive Exam Review**.
- Private site's existing `../../assets/styles.css` and `../../assets/course.js` remain referenced to preserve tokens, theme preference and shared UI. No React/Vite or new backend required.
- Revised scope retained: homework-related material and explicit connectivity exceptions, excluded algorithms, emphasis on all-pairs shortest paths, cumulative eligibility, and expectations for inputs, outputs, complexity and diagrams.
- Preserved 17 practice items, 12 readiness topics, HW1–9 coverage table, algorithm reference tables, the course's biconnectivity convention and source/limitations notes.
- Retained revised `localStorage` namespace `enee641-midterm2-review-v2:` rather than silently remapping progress from prior review. Scratch answers remain transient.

## Tests actually completed (isolated staging only)

- JavaScript syntax/unique DOM IDs and no external runtime dependencies: **PASS**.
- Independent numeric oracles: Dijkstra, minimum spanning tree, articulation/bridge detection, Floyd–Warshall: **PASS**.
- Chromium at 1280px and 390px: graph and matrix steppers, reliability sliders, reduction choices, 17 problem hint/solution/mastery interactions, resets and no page errors or horizontal overflow: **PASS**.
- Persistence rehydration with an isolated storage simulator: **PASS**; this does not prove real-origin browser reload.
- Local HTTP browser navigation: **BLOCKED_BY_ADMINISTRATOR**, so true localStorage persistence on reload was **not verified**.
- Authentication, anonymous direct asset denial, private PR/CI, production/preview hostname checks: **NOT TESTED**, pending protected staging.
- The underlying instructor November 27 email was not independently opened during this batch. Its guidance was supplied in the owner-provided Revision 2 package.

## Required acceptance before publication

1. Verify the designated private repo, the protected hosting project and the private application's real architecture.
2. Place staged files in the private source tree and link **only from the protected index**, not the public landing page.
3. Run private CI and browser acceptance tests, including localStorage persistence after an authenticated reload.
4. Confirm HTML, JS and CSS are denied to unauthorized visitors on the custom domain, production `pages.dev`, preview URLs and direct asset paths. Review sharing rights to historically adapted assessments even behind authentication.
5. Only then merge a **private implementation PR**, verify the protected deploy and record the served SHA/time in PM issue #46.

**No other course repository or public deployment is modified by this checkpoint.**
