// Registry for browser/figures.spec.mjs. Every page in site/visualizations/ must appear in FIGURES or in
// NO_CONTROLS; the spec fails on a page that is in neither, so a new figure cannot be skipped silently.
import {FIGURES_A} from './part-a.mjs';
import {FIGURES_B} from './part-b.mjs';
import {FIGURES_C} from './part-c.mjs';
import {FIGURES_D} from './part-d.mjs';
import {FIGURES_E} from './part-e.mjs';
import {FIGURES_LOGIC} from './logic.mjs';
import {FIGURES_RELATIONS} from './relations.mjs';

/** All checks by page; a page's checks from several parts are concatenated. */
export const FIGURES={};
for(const part of [FIGURES_A,FIGURES_B,FIGURES_C,FIGURES_D,FIGURES_E,FIGURES_LOGIC,FIGURES_RELATIONS])for(const [page,checks] of Object.entries(part))(FIGURES[page]??=[]).push(...checks);

/** Pages whose checks cannot test a reset, because the page has no reset, source or preset control. */
export const NO_RESET=[];

/** Pages with nothing to operate, and why. */
export const NO_CONTROLS={
 'visualizations/gpu-slide-figures.html':'static figures with no controls',
};
