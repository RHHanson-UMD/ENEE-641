// Runs one page's inline ES module once, against a minimal DOM stub, and prints any error it throws as JSON.
// Usage: node scripts/run-inline-module.mjs site/visualizations/page.html (test/inline-module-run.test.js runs it per page)
// Elements get their initial value from the page's markup (the selected or first <option> of a select, and the value
// and checked attributes of inputs), so set-up code takes the same branches as in a browser. Anything else is a
// permissive stub: a callable proxy that returns itself. The stub cannot render; it exists to catch run-time errors
// that a syntax check cannot, such as an assignment to an undeclared name, which throws in strict-mode modules.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';

const page=resolve(process.argv[2]),html=readFileSync(page,'utf8');
const any=new Proxy(function(){},{
 get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='then'?undefined:k===Symbol.iterator?function*(){}:k==='length'?0:any,
 apply:()=>any,construct:()=>any,set:()=>true,has:()=>true
});
const initial={};
for(const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
 const opts=[...m[2].matchAll(/<option\b([^>]*)>/g)].map(o=>({attrs:o[1],value:(o[1].match(/\bvalue="([^"]*)"/)||[])[1]}));
 const chosen=opts.find(o=>/\bselected\b/.test(o.attrs))||opts[0];
 initial[m[1]]={value:chosen?.value??''};
}
for(const m of html.matchAll(/<(input|textarea)\b([^>]*)>/g)){
 const id=(m[2].match(/\bid="([^"]+)"/)||[])[1];if(!id)continue;
 initial[id]={value:(m[2].match(/\bvalue="([^"]*)"/)||[])[1]??'',checked:/\bchecked\b/.test(m[2])};
}
function element(id){
 const base={id:id??'',value:'',checked:false,disabled:false,textContent:'',innerHTML:'',className:'',hidden:false,
  style:{},dataset:{},children:[],childNodes:[],options:[],
  classList:{add(){},remove(){},toggle(){},contains(){return false}},
  setAttribute(){},getAttribute(){return null},removeAttribute(){},hasAttribute(){return false},
  append(){},appendChild(x){return x},prepend(){},replaceChildren(){},remove(){},insertBefore(x){return x},
  addEventListener(){},removeEventListener(){},dispatchEvent(){return true},focus(){},blur(){},click(){},
  querySelector(){return element()},querySelectorAll(){return []},closest(){return element()},
  getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:600,bottom:400,width:600,height:400}},
  getContext(){return any},cloneNode(){return element()},...(id&&initial[id])};
 return new Proxy(base,{get:(t,k)=>k in t?t[k]:typeof k==='symbol'?undefined:any,set:(t,k,v)=>{t[k]=v;return true}});
}
const elements=new Map(),byId=id=>{if(!elements.has(id))elements.set(id,element(id));return elements.get(id)};
globalThis.document={getElementById:byId,querySelector:()=>element(),querySelectorAll:()=>[],
 createElement:()=>element(),createElementNS:()=>element(),createTextNode:t=>({textContent:String(t)}),
 createDocumentFragment:()=>element(),addEventListener(){},documentElement:element('html'),body:element('body')};
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
globalThis.window=globalThis;
globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.requestAnimationFrame=()=>0;globalThis.cancelAnimationFrame=()=>{};
globalThis.getComputedStyle=()=>any;globalThis.fetch=()=>new Promise(()=>{});
globalThis.history=any;globalThis.location={hash:'',search:'',href:'',pathname:''};

const scripts=[...html.matchAll(/<script\b[^>]*\btype=["']module["'][^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());
const dir=mkdtempSync(join(tmpdir(),'inline-module-'));
const errors=[];
process.on('uncaughtException',e=>errors.push({name:e?.name,message:String(e?.message)}));
process.on('unhandledRejection',e=>errors.push({name:e?.name,message:String(e?.message)}));
try{
 for(const [i,source] of scripts.entries()){
  const rewritten=source.replace(/(from\s*|import\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\2/g,(m,pre,q,spec)=>pre+q+pathToFileURL(resolve(dirname(page),spec)).href+q);
  const file=join(dir,'module'+i+'.mjs');writeFileSync(file,rewritten);
  try{await import(pathToFileURL(file).href);}catch(e){errors.push({name:e?.name,message:String(e?.message)});}
 }
 await new Promise(r=>setTimeout(r,20));
}finally{rmSync(dir,{recursive:true,force:true});}
process.stdout.write(JSON.stringify({modules:scripts.length,errors}));
