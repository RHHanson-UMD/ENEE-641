// Reverse and replay checks (issue #26) for every step-through widget listed in browser/figures/steppers.mjs.
// The widget's display is the text and SVG markup of the nearest section or panel around its Next button.
import {test,expect} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {STEPPERS} from './figures/steppers.mjs';

const dir=new URL('../site/visualizations/',import.meta.url);

test('every Previous button in a visualization is registered as a stepper',()=>{
 const found=[];
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.html')).sort()){
  for(const m of readFileSync(new URL(f,dir),'utf8').matchAll(/<button\b[^>]*\bid="([^"]+)"[^>]*>\s*Previous/g))found.push(`visualizations/${f} #${m[1]}`);
 }
 const listed=Object.entries(STEPPERS).flatMap(([p,ss])=>ss.map(s=>`${p} ${s.prev}`));
 expect(found.filter(x=>!listed.includes(x)),'Previous buttons with no reverse/replay check').toEqual([]);
 expect(listed.filter(x=>!found.includes(x)),'registered steppers whose Previous button is gone').toEqual([]);
});

for(const [file,steppers] of Object.entries(STEPPERS))for(const s of steppers){
 test(`${file} ${s.next}/${s.prev}: Previous reverses, Next replays${s.restart?', and starting over replays':''}`,async({page})=>{
  await page.goto(file);
  await page.waitForLoadState('networkidle');
  for(const sel of s.setup??[])await page.locator(sel).first().click();
  const next=page.locator(s.next).first(),prev=page.locator(s.prev).first();
  const view=()=>next.evaluate(b=>{const box=b.closest('section, .panel, details')??document.querySelector('main');
   return box.innerText.replace(/\s+/g,' ').trim()+'\n'+[...box.querySelectorAll('svg')].map(v=>v.innerHTML).join('\n');});
  const settle=async()=>{let last=await view();for(;;){await page.waitForTimeout(50);const now=await view();if(now===last)return now;last=now;}};
  await next.click();const a=await settle();
  await next.click();const b=await settle();
  expect(b,`${file}: ${s.next} changes the display`).not.toEqual(a);
  await prev.click();expect(await settle(),`${file}: ${s.prev} returns exactly the previous display`).toEqual(a);
  await next.click();expect(await settle(),`${file}: ${s.next} replays the same step`).toEqual(b);
  if(s.restart){
   await page.locator(s.restart).first().click();await settle();
   await next.click();expect(await settle(),`${file}: after ${s.restart}, the first step replays exactly`).toEqual(a);
  }
 });
}
