// Search engine for search.html (issue #12): normalisation, matching, ranking, filtering and result markup.
// Pure functions, no DOM. The records come from search-index.json, built by scripts/build-search-index.js.

const GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ϵ: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', π: 'pi', ρ: 'rho', σ: 'sigma', ς: 'sigma', τ: 'tau', φ: 'phi', ϕ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega' };
const SYMBOLS = { '≤': 'le', '≥': 'ge', '⇒': 'implies', '⟹': 'implies', '⇔': 'iff', '∩': 'intersection', '∪': 'union', '∈': 'in', '∞': 'infinity', '⊆': 'subset', '⊂': 'subset', '√': 'sqrt', '∫': 'integral', '∑': 'sum', '≠': 'ne', '≈': 'approx' };

/** Lower-cases, spells out Greek letters and common symbols, folds accents and sub/superscripts (Xₙ → xn), turns
 *  dashes and punctuation into spaces. */
export function normalize(s) {
  let t = String(s).toLowerCase().replace(/[α-ωϵϕς]/g, c => ` ${GREEK[c] ?? c} `).replace(/[≤≥⇒⟹⇔∩∪∈∞⊆⊂√∫∑≠≈]/g, c => ` ${SYMBOLS[c]} `);
  t = t.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/[^a-z0-9]+/g, ' ');
  return t.trim();
}
export const tokens = s => (normalize(s) || '').split(' ').filter(Boolean);


export const COURSE_BASES=['/ENEE-620/','/ENEE-630/','/ENEE-641/'];
export function validIndex(value){return value&&typeof value.course==='string'&&/^\/[A-Za-z0-9-]+\/$/.test(value.base)&&Array.isArray(value.entries)&&value.entries.every(e=>e&&typeof e==='object'&&['title','url','area','text'].every(k=>typeof e[k]==='string')&&!/[\\]/.test(e.url)&&!/^(?:[a-z]+:|\/)|(?:^|\/)\.\.(?:\/|$)/i.test(e.url));}
export function rank(indexes,query){const terms=[...new Set(tokens(query))];if(!terms.length)return [];const results=[];
 for(const index of indexes.filter(validIndex))for(const entry of index.entries){const fields=[tokens(entry.title),tokens(entry.area),tokens(entry.text)];let score=0;
  for(const term of terms){const n=fields.findIndex(f=>f.some(word=>term.length<2?word===term:word.startsWith(term)));if(n<0){score=-1;break;}score+=[4,2,1][n];}
  if(score>0)results.push({...entry,course:index.course,url:index.base+entry.url.replace(/^\.\//,''),score});
 }return results.sort((a,b)=>b.score-a.score||a.course.localeCompare(b.course)||a.title.localeCompare(b.title));}
export async function loadIndexes(fetcher,local,{scope='course',hostname='rhhanson-umd.github.io'}={}){const indexes=[local];let failed=false;
 if(scope==='all'&&hostname==='rhhanson-umd.github.io')for(const base of COURSE_BASES.filter(b=>b!==local.base)){try{const response=await fetcher(base+'search-index.json');if(!response.ok)throw Error('unavailable');const data=await response.json();if(!validIndex(data))throw Error('invalid index');indexes.push(data);}catch{failed=true;}}
 return {indexes,note:scope==='all'&&hostname!=='rhhanson-umd.github.io'?'All courses searches only the local index in this preview.':failed?'Some courses could not be searched.':''};}
export function readState(search){const p=new URLSearchParams(search);return {q:p.get('q')||'',scope:p.get('scope')==='all'?'all':'course'};}
export function writeState({q,scope}){const p=new URLSearchParams();if(q.trim())p.set('q',q.trim());if(scope==='all')p.set('scope','all');return p.size?'?'+p.toString():'';}
