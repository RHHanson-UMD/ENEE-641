import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const site=fileURLToPath(new URL('../site/',import.meta.url));
const path=resolve(site,'reviews/exam-2-practice.html');
const page=readFileSync(path,'utf8');

test('exactly ten independent public questions have separate hints, solution paths and mastery controls',()=>{
 assert.match(page,/ORIGINAL PUBLIC PRACTICE/);
 assert.equal((page.match(/data-practice-question/g)||[]).length,10);
 assert.equal((page.match(/<summary>Hint<\/summary>/g)||[]).length,10);
 assert.equal((page.match(/<summary>Solution path and verification<\/summary>/g)||[]).length,10);
 assert.equal((page.match(/data-mastered="\d+"/g)||[]).length,10);
 for(const id of ['question-1','question-5','question-6','question-10','reset-progress','progress-text'])assert.ok(page.includes('id="'+id+'"'));
});
test('independently authored public content excludes private source PDFs, exam questions and excluded scope',()=>{
 for(const banned of [/drive\.google\.com/i,/umd\.instructure\.com/i,/github_pat/i,/ENEE_641_HW\d/i,/2025 Midterm II, Problem/i,/F25_Midterm2/i,/<iframe/i,/\.pdf["']/i,/APPROX-VERTEX-COVER/i,/Euler tour implementation/i])
   assert.doesNotMatch(page,banned);
 assert.match(page,/Approximation algorithms and Euler tours are deliberately absent/);
});
test('public practice has unique IDs, keyboard-accessible reveals and on-device progress controls',()=>{
 const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(ids.length,new Set(ids).size);
 assert.match(page,/<details>/);assert.match(page,/<summary>Hint<\/summary>/);
 assert.match(page,/localStorage\.setItem/);
 assert.match(page,/<script defer src="\.\.\/assets\/course\.js"/);
});
test('public practice local HTML links remain inside the course and resolve',()=>{
 const links=[...page.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(x=>/\.html(?:#|$)/.test(x)&&!/^https?:/.test(x));
 assert.ok(links.length>=5);
 for(const href of links){const [relative,anchor]=href.split('#'),dest=resolve(dirname(path),relative);assert.ok(dest.startsWith(site));assert.ok(existsSync(dest),'Missing '+href);if(anchor)assert.ok(readFileSync(dest,'utf8').includes('id="'+anchor+'"'));}
});
