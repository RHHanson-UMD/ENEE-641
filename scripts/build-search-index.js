// Static search data, adapted from ENEE-620's title/heading index pattern.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {SEQUENCE,TOPIC_GROUPS} from '../site/visualizations/course-sequence.js';
import {plain} from './navigation.mjs';
export function buildIndex(files){
 const pages=[...SEQUENCE.map(l=>'visualizations/'+l.page),'study-guide.html','review.html','reference.html','mastery.html','resources.html'];
 return {course:'ENEE 641',base:'/ENEE-641/',entries:pages.filter(f=>files.has(f)&&!/<meta[^>]+http-equiv="refresh"/i.test(files.get(f))).map(url=>{
  const html=files.get(url).replace(/<!--[^]*?-->/g,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]+\bhidden\b[^>]*>[\s\S]*?<\/[^>]+>/g,'');const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||html;
  const title=plain(main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]||html.match(/<title>(.*?)<\/title>/)?.[1]||url);
  const headings=[...main.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/g)].map(m=>plain(m[1]));const intro=plain(main.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1]||'');
  const area=TOPIC_GROUPS.find(g=>g.topics.some(t=>t.href.split('#')[0]===url))?.title||'Study tools';
  return {title,url,area,text:(headings.join(' · ')+' '+intro).replace(/\s+/g,' ').trim().slice(0,400)};
 })};
}
export const indexText=files=>JSON.stringify(buildIndex(files),null,2)+'\n';
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const site=fileURLToPath(new URL('../site/',import.meta.url));const {walk}=await import('./navigation.mjs');const files=new Map(walk(site).filter(f=>f.endsWith('.html')).map(f=>[path.relative(site,f).split(path.sep).join('/'),fs.readFileSync(f,'utf8')]));const result=indexText(files);if(process.argv.includes('--check')){if(fs.readFileSync(path.join(site,'search-index.json'),'utf8')!==result)process.exit(1);}else fs.writeFileSync(path.join(site,'search-index.json'),result);}
