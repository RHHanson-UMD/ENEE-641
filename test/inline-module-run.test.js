// Runs every page's inline ES module once against a minimal DOM stub (scripts/run-inline-module.mjs) and fails on any
// error it throws while setting up. This catches run-time faults the syntax check misses, such as an assignment to
// an undeclared name in strict-mode module code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url)),runner=join(root,'scripts/run-inline-module.mjs');
const run=page=>{const r=spawnSync(process.execPath,[runner,page],{encoding:'utf8',timeout:30000});
 assert.equal(r.status,0,page+': runner failed: '+r.stderr);return JSON.parse(r.stdout);};
const pages=['site/index.html',...['site/reviews','site/visualizations'].flatMap(d=>readdirSync(join(root,d)).filter(f=>f.endsWith('.html')).map(f=>d+'/'+f))]
 .filter(p=>[...readFileSync(join(root,p),'utf8').matchAll(/<script\b[^>]*\btype=["']module["'][^>]*>([\s\S]*?)<\/script>/g)].some(m=>m[1].trim()));

test('the runner reports an undeclared assignment, and a clean module as clean',()=>{
 const dir=mkdtempSync(join(tmpdir(),'inline-run-fixture-'));
 try{
  const page=join(dir,'page.html'),body='<select id="pick"><option value="a">A</option></select><script type="module">';
  writeFileSync(page,body+"const $=id=>document.getElementById(id);const svg=$('pick');svg.replaceChildren(),chosen=new Set([1]);</script>");
  assert.deepEqual(run(page).errors.map(e=>e.name),['ReferenceError']);
  writeFileSync(page,body+"const $=id=>document.getElementById(id);if($('pick').value!=='a')throw Error('initial value');const svg=$('pick'),chosen=new Set([1]);svg.replaceChildren();</script>");
  assert.deepEqual(run(page),{modules:1,errors:[]});
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const page of pages){
 test('inline module runs without errors: '+page,()=>{
  const r=run(join(root,page));
  assert.ok(r.modules>0);
  assert.deepEqual(r.errors,[],page+': '+JSON.stringify(r.errors));
 });
}
