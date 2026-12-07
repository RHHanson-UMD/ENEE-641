import {STORAGE_KEY,parseTicks,serializeTicks} from './review-page.js';
const boxes=[...document.querySelectorAll('[data-mastery]')];let storage;
try{storage=localStorage;const ticks=parseTicks(storage.getItem(STORAGE_KEY));for(const box of boxes)box.checked=ticks.has(box.dataset.mastery);}catch{storage=null;}
const count=()=>{document.getElementById('mastery-count').textContent=boxes.filter(b=>b.checked).length+' of '+boxes.length+' ticked'+(storage?'':' (this browser is not saving ticks)');};
for(const b of boxes)b.addEventListener('change',()=>{try{storage?.setItem(STORAGE_KEY,serializeTicks(new Set(boxes.filter(x=>x.checked).map(x=>x.dataset.mastery))));}catch{}count();});
document.getElementById('mastery-clear').addEventListener('click',()=>{for(const b of boxes)b.checked=false;try{storage?.removeItem(STORAGE_KEY);}catch{}count();});count();
