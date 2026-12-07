// Narrow screens: figures with a wide viewBox sit in a horizontal scroll region with a minimum width, so their
// labels stay legible. At 375 px every non-empty text element renders at 10 px or more (computed font size times
// the SVG scale, and its rendered box height), and the page itself does not overflow horizontally.
import {test,expect} from '@playwright/test';

const CHECKS=[['visualizations/parallel-prefix.html',['#tree-svg','#list-svg','#work-svg'],['#tree-last','#list-next']]];
const MIN=10;

for(const [file,figures,steps] of CHECKS){
 test(`${file} at 375 px: figure text is at least ${MIN} px and the page does not overflow`,async({page})=>{
  await page.setViewportSize({width:375,height:800});
  await page.goto(file);
  await page.waitForLoadState('networkidle');
  for(const step of steps)await page.locator(step).first().click();
  for(const sel of figures){
   const sizes=await page.locator(sel).evaluate(svg=>{
    const scale=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
    return [...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()).map(t=>({text:t.textContent.trim(),
     effective:parseFloat(getComputedStyle(t).fontSize)*scale,height:t.getBoundingClientRect().height}));
   });
   expect(sizes.length,`${sel}: text elements`).toBeGreaterThan(0);
   const small=sizes.filter(s=>s.effective<MIN||s.height<MIN).slice(0,5);
   expect(small,`${file} ${sel}: text rendered below ${MIN} px`).toEqual([]);
  }
  const px=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(px,`${file}: horizontal overflow at 375 px`).toBeLessThanOrEqual(0);
 });
}
