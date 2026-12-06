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

## Source precedence

The instructor's ENEE 641 lecture slides are authoritative for taught content, terminology, mathematical examples, and figure identity. Prefer *Introduction to Algorithms* (CLRS), 3rd edition for supplemental reference when it agrees with the lecture slides. Some lecture slides use the 2nd edition; verify any 3rd-edition crosswalk independently rather than assuming the numbers match. Public pages cite the CLRS chapter or section plus an open source, never a lecture, slide or date, and lessons follow the material's progression (`site/visualizations/course-sequence.js`). Explicitly label independently authored practice and any uncertain cross-reference.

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
