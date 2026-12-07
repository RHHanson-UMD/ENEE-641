import {rank,loadIndexes,readState,writeState,validIndex} from './search-engine.js';
const $=id=>document.getElementById(id);
export async function start(){let local;try{const r=await fetch('./search-index.json');if(!r.ok)throw Error('unavailable');local=await r.json();if(!validIndex(local))throw Error('invalid');}catch{$('sr-status').textContent='Search could not load. Use Topics to browse instead.';return;}
 const state=readState(location.search);$('sr-q').value=state.q;$('sr-scope').value=state.scope;let request=0;
 const render=async()=>{const serial=++request;const state={q:$('sr-q').value,scope:$('sr-scope').value};const {indexes,note}=await loadIndexes(fetch,local,{scope:state.scope,hostname:location.hostname});if(serial!==request)return;
 const results=rank(indexes,state.q);$('sr-results').replaceChildren(...results.slice(0,80).map(r=>{const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('p');a.href=location.hostname==='rhhanson-umd.github.io'?r.url:r.url.replace(local.base,'./');a.textContent=r.title;p.textContent=r.course+' · '+r.area+' — '+r.text;li.append(a,p);return li;}));$('sr-status').textContent=state.q.trim()?results.length+' matches.':'Type a word or phrase to search.';$('sr-note').textContent=note;history.replaceState(null,'',location.pathname+writeState(state));};
 $('sr-form').addEventListener('submit',e=>{e.preventDefault();render();});$('sr-q').addEventListener('input',render);$('sr-scope').addEventListener('change',render);render();
}if(typeof document!=='undefined'&&$('sr-form'))start();
