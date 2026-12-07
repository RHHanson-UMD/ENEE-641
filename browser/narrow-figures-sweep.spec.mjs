// Narrow screens, for every other page with SVG figures: the pages that content/page-basis.json lists, and the page
// hard-coded in narrow-figures.spec.mjs, are checked by their own specs and left out here. The page list comes from
// the files under site/ at test time, so a new page with a figure is covered without editing this file. A page has
// figures when its HTML (link tags aside) or a local script it loads (comments aside) mentions SVG.
// At 375 px, in the default state, for every option of every <select> in <main> (the others at their defaults), for
// every preset button, and at the end of each stepper (its Final / Run all style button), each visible SVG text
// label renders at 10 px or more (font size times the SVG's on-screen scale, and its box height), no two labels in
// the same figure overlap, and the page does not overflow horizontally. A figure may keep a minimum width inside a
// keyboard-focusable horizontal scroll region; content inside such a region is not page overflow.
import {test,expect} from '@playwright/test';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const MIN=10,TOL=0.5;
const ROOT=fileURLToPath(new URL('../site/',import.meta.url));
const posix=p=>p.split(sep).join('/');
const basis=JSON.parse(readFileSync(new URL('../content/page-basis.json',import.meta.url),'utf8')).pages.map(p=>p.page);
const hardCoded=[...readFileSync(new URL('./narrow-figures.spec.mjs',import.meta.url),'utf8').matchAll(/'([\w./-]+\.html)'/g)].map(m=>m[1]);
const COVERED=new Set([...basis,...hardCoded]);

const htmlFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmlFiles(join(dir,e.name)):e.name.endsWith('.html')?[join(dir,e.name)]:[]);
const LOCAL=/(?:<script\b[^>]*\bsrc=["']([^"']+)["']|\bimport\s*(?:[\w${},\s*]+\s*from\s*)?["']([^"']+\.m?js)["'])/g;
// The page's own code: the HTML and the local scripts it loads, following imports. Shared site assets are not the page's own.
const ownSources=(file,seen=new Set())=>{
 if(seen.has(file)||!existsSync(file))return [];
 seen.add(file);
 const text=readFileSync(file,'utf8');
 // Link tags (the favicon) and code comments are not drawing code.
 const out=[file.endsWith('.html')?text.replace(/<link\b[^>]*>/gi,''):text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'')];
 for(const m of text.matchAll(LOCAL)){
  const ref=m[1]??m[2];
  if(/^[a-z]+:|^\/\//i.test(ref))continue;
  const path=resolve(dirname(file),ref.split(/[?#]/)[0]);
  if(posix(relative(ROOT,path)).startsWith('assets/'))continue;
  out.push(...ownSources(path,seen));
 }
 return out;
};
const drawsSvg=file=>ownSources(file).some(t=>/<svg\b|createElementNS|\bsvg\b/i.test(t));
const PAGES=htmlFiles(ROOT).map(f=>posix(relative(ROOT,f))).sort().filter(p=>!COVERED.has(p)&&drawsSvg(join(ROOT,p)));

// Buttons that take a widget to its final state, and preset buttons.
const FINAL=/^(final|show final state|show finished route|run all|trace full path|verify full reduction|show a global clique witness)$/i;

test('the sweep finds pages with figures, and none of them is also checked by another narrow-figure spec',()=>{
 expect(PAGES.length).toBeGreaterThan(0);
 expect(PAGES.filter(p=>COVERED.has(p))).toEqual([]);
});

const settle=async page=>{await page.waitForLoadState('networkidle');await page.waitForTimeout(200);};

const measure=page=>page.evaluate(({MIN,TOL})=>{
 const shown=e=>{for(let n=e;n&&n.nodeType===1;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)===0)return false;}return e.getClientRects().length>0;};
 const name=svg=>svg.id?`#${svg.id}`:`svg[${[...document.querySelectorAll('svg')].indexOf(svg)}]`;
 let min=Infinity;
 const figs=[...document.querySelectorAll('main svg')].filter(shown).map(svg=>{
  const labels=[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()&&shown(t)).map(t=>{
   const m=t.getScreenCTM(),scale=m?Math.hypot(m.a,m.b):1,r=t.getBoundingClientRect();
   return {text:t.textContent.trim().slice(0,24),size:parseFloat(getComputedStyle(t).fontSize)*scale,h:r.height,r:{l:r.left,t:r.top,rt:r.right,b:r.bottom}};
  });
  for(const l of labels)min=Math.min(min,l.size,l.h);
  const small=labels.filter(l=>l.size<MIN-0.05||l.h<MIN-0.05).map(l=>`"${l.text}" ${Math.min(l.size,l.h).toFixed(1)} px`);
  const overlaps=[];
  for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){const a=labels[i].r,b=labels[j].r;
   if(a.l<b.rt-TOL&&b.l<a.rt-TOL&&a.t<b.b-TOL&&b.t<a.b-TOL)overlaps.push(`"${labels[i].text}" × "${labels[j].text}"`);}
  return {fig:name(svg),small,overlaps};
 });
 const overflow=document.documentElement.scrollWidth-document.documentElement.clientWidth;
 return {figs,overflow,min};
},{MIN,TOL});

// Every state of a page: [description, async action run after a fresh load].
const states=async page=>{
 const selects=await page.locator('main select').evaluateAll(ss=>ss.map((s,i)=>({i,id:s.id||`select[${i}]`,usable:!s.disabled&&s.getClientRects().length>0,
  options:[...s.options].filter(o=>!o.disabled).map(o=>({value:o.value,label:o.textContent.trim().slice(0,30)})),value:s.value})));
 const presets=await page.locator('main button').evaluateAll(bs=>bs.map((b,i)=>({i,label:b.textContent.trim().slice(0,30),
  preset:b.hasAttribute('data-preset')||!!b.closest('.preset, .presets')||b.classList.contains('preset')||[...(b.closest('fieldset')?.querySelectorAll(':scope > legend')??[])].some(l=>/preset/i.test(l.textContent))})).filter(b=>b.preset));
 const out=[['default',async()=>{}]];
 for(const s of selects.filter(s=>s.usable))for(const o of s.options.filter(o=>o.value!==s.value))
  out.push([`select #${s.id} = "${o.label}"`,async()=>{await page.locator('main select').nth(s.i).selectOption(o.value);}]);
 for(const b of presets)out.push([`preset "${b.label}"`,async()=>{await page.locator('main button').nth(b.i).click();}]);
 return out;
};

const sweep=async(page,file)=>{
 const problems=[];let min=Infinity,count=0;
 const check=async state=>{
  const r=await measure(page);count++;min=Math.min(min,r.min);
  for(const f of r.figs){
   for(const s of f.small)problems.push(`[${state}] ${f.fig} label ${s} (below ${MIN} px)`);
   for(const o of f.overlaps)problems.push(`[${state}] ${f.fig} overlapping labels ${o}`);
  }
  if(r.overflow>0)problems.push(`[${state}] page overflows horizontally by ${r.overflow} px`);
 };
 await page.setViewportSize({width:375,height:800});
 await page.goto(file);await settle(page);
 for(const [state,act] of await states(page)){
  await page.goto(file);await settle(page);
  await act();await settle(page);
  await check(state);
  const finals=await page.locator('main button').evaluateAll((bs,src)=>bs.map((b,i)=>({i,label:b.textContent.trim()})).filter(b=>new RegExp(src,'i').test(b.label)),FINAL.source);
  for(const b of finals){
   const btn=page.locator('main button').nth(b.i);
   if(!(await btn.isVisible())||!(await btn.isEnabled()))continue;
   await btn.click();await settle(page);
   await check(`${state}, after "${b.label}"`);
  }
 }
 return {problems:[...new Set(problems)],min,count};
};

for(const file of PAGES){
 test(`${file} sweep at 375 px: SVG labels are at least ${MIN} px and do not overlap, and the page does not overflow, in every state`,async({page})=>{
  test.setTimeout(300_000);
  const {problems,min,count}=await sweep(page,file);
  const head=`${file}: ${problems.length} problem(s) over ${count} measured states; smallest label ${min===Infinity?'none':min.toFixed(1)+' px'}`;
  expect(problems.slice(0,40),head).toEqual([]);
 });
}
