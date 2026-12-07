/**
 * Logic engine for site/visualizations/logic.html. Pure functions, no DOM.
 *
 * Propositional part: formulas over the variables p, q, r with ¬ ∧ ∨ → ↔ and the constants ⊤ ⊥, read by a small
 * recursive-descent parser (no eval). Truth tables, classification, canonical DNF and CNF from the table, and a
 * step-by-step CNF conversion by rewriting.
 * First-order part: formulas with ∀ ∃ (optionally bounded, as in ∀c>0), predicates and comparisons; a negation
 * stepper that pushes ¬ inward one rule at a time; evaluation over a finite domain; quantifier-order evaluation on
 * a grid; and a seeded practice generator whose answers are all computed here.
 *
 * Conventions: precedence, tightest first, is ¬, ∧, ∨, →, ↔. → groups to the right (p → q → r is p → (q → r));
 * ↔ groups to the left. Truth-table rows list T before F, with p varying slowest.
 */

/** Notation used in every generated string. Swap here to change the page's symbols. */
export const SYMBOLS={not:'¬',and:'∧',or:'∨',implies:'→',iff:'↔',top:'⊤',bottom:'⊥',forall:'∀',exists:'∃',T:'T',F:'F'};
export const VARS=['p','q','r'];
export const MAX_LENGTH=160,MAX_NODES=80,MAX_CLAUSES=256;
const BIN={and:SYMBOLS.and,or:SYMBOLS.or,implies:SYMBOLS.implies,iff:SYMBOLS.iff};
const tv=b=>b?SYMBOLS.T:SYMBOLS.F;

// ---------- constructors ----------
export const V=name=>({op:'var',name});
export const K=value=>({op:'const',value:!!value});
export const not=a=>({op:'not',a});
export const and=(a,b)=>({op:'and',a,b});
export const or=(a,b)=>({op:'or',a,b});
export const implies=(a,b)=>({op:'implies',a,b});
export const iff=(a,b)=>({op:'iff',a,b});
export const pred=(name,...args)=>({op:'pred',name,args});
export const cmp=(l,rel,r)=>({op:'cmp',l,rel,r});
export const forall=(v,body,bound=null)=>({op:'forall',v,bound,body});
export const exists=(v,body,bound=null)=>({op:'exists',v,bound,body});
/** Complement of each comparison: correct because the integers and the reals are totally ordered. */
export const REL_NEG={'<':'≥','≤':'>','>':'≤','≥':'<','=':'≠','≠':'='};
/** The same relation with its two sides exchanged: a < b is b > a. */
export const REL_SWAP={'<':'>','≤':'≥','>':'<','≥':'≤','=':'=','≠':'≠'};

// ---------- tokenizer and parser ----------
const SYM_TOKENS=[['<->','iff'],['<=>','iff'],['↔','iff'],['⇔','iff'],['->','implies'],['=>','implies'],['→','implies'],['⇒','implies'],
 ['&&','and'],['||','or'],['∧','and'],['&','and'],['∨','or'],['|','or'],['¬','not'],['~','not'],['!','not'],['(','('],[')',')'],['⊤','top'],['⊥','bottom']];
const WORDS={not:'not',and:'and',or:'or',implies:'implies',iff:'iff',T:'top',F:'bottom',true:'top',false:'bottom'};

export function tokenize(text,maxLength=MAX_LENGTH){
 if(typeof text!=='string')throw new Error('The formula must be text.');
 if(text.length>maxLength)throw new Error(`The formula is longer than ${maxLength} characters.`);
 const tokens=[];let i=0;
 while(i<text.length){
  const c=text[i];
  if(/\s/.test(c)){i++;continue;}
  const s=SYM_TOKENS.find(([k])=>text.startsWith(k,i));
  if(s){tokens.push({type:s[1],pos:i+1});i+=s[0].length;continue;}
  if(c==='1'||c==='0'){tokens.push({type:c==='1'?'top':'bottom',pos:i+1});i++;continue;}
  const m=/^[A-Za-z]+/.exec(text.slice(i));
  if(m){
   const w=m[0];
   if(VARS.includes(w))tokens.push({type:'var',name:w,pos:i+1});
   else if(Object.hasOwn(WORDS,w)||Object.hasOwn(WORDS,w.toLowerCase())&&w.length>1)tokens.push({type:WORDS[w]??WORDS[w.toLowerCase()],pos:i+1});
   else throw new Error(`Unknown name “${w}” at position ${i+1}: use the variables p, q, r.`);
   i+=w.length;continue;
  }
  throw new Error(`Unexpected character “${c}” at position ${i+1}.`);
 }
 return tokens;
}

/** Parses a propositional formula. Throws an Error with a position for malformed input. The limits guard typed
 *  input; a caller re-reading the engine's own longer output may raise them. */
export function parse(text,{maxLength=MAX_LENGTH,maxNodes=MAX_NODES}={}){
 const tokens=tokenize(text,maxLength);let k=0,nodes=0;
 if(!tokens.length)throw new Error('Type a formula, for example (p ∧ q) → r.');
 const peek=()=>tokens[k],take=()=>tokens[k++];
 const node=n=>{if(++nodes>maxNodes)throw new Error(`The formula has more than ${maxNodes} parts.`);return n;};
 const where=()=>peek()?`at position ${peek().pos}`:'at the end';
 function iffLevel(){let a=impLevel();while(peek()?.type==='iff'){take();a=node(iff(a,impLevel()));}return a;}
 function impLevel(){const a=orLevel();if(peek()?.type==='implies'){take();return node(implies(a,impLevel()));}return a;}
 function orLevel(){let a=andLevel();while(peek()?.type==='or'){take();a=node(or(a,andLevel()));}return a;}
 function andLevel(){let a=notLevel();while(peek()?.type==='and'){take();a=node(and(a,notLevel()));}return a;}
 function notLevel(){if(peek()?.type==='not'){take();return node(not(notLevel()));}return atom();}
 function atom(){
  const t=peek();
  if(!t)throw new Error('The formula ends too early: a variable or “(” is missing.');
  if(t.type==='var'){take();return node(V(t.name));}
  if(t.type==='top'||t.type==='bottom'){take();return node(K(t.type==='top'));}
  if(t.type==='('){take();const a=iffLevel();if(peek()?.type!==')')throw new Error(`A closing “)” is missing ${where()}.`);take();return a;}
  throw new Error(`Expected a variable, a constant or “(” ${where()}.`);
 }
 const f=iffLevel();
 if(k<tokens.length)throw new Error(`Unexpected symbol at position ${tokens[k].pos}: an operator or a parenthesis is missing or extra.`);
 return f;
}

// ---------- printing ----------
const isBin=n=>n.op in BIN,isQuant=n=>n.op==='forall'||n.op==='exists';
const boundText=b=>b?b.rel+b.value:'';
/** Prints any formula with the page's symbols; binary sub-formulas of a different connective get parentheses. */
export function format(n){
 switch(n.op){
  case 'var':return n.name;
  case 'const':return n.value?SYMBOLS.top:SYMBOLS.bottom;
  case 'pred':return n.name+'('+n.args.join(', ')+')';
  case 'cmp':return n.l+' '+n.rel+' '+n.r;
  case 'not':return SYMBOLS.not+(isBin(n.a)||n.a.op==='cmp'?'('+format(n.a)+')':format(n.a));
  case 'forall':case 'exists':return SYMBOLS[n.op]+n.v+boundText(n.bound)+' '+(isBin(n.body)||n.body.op==='cmp'?'('+format(n.body)+')':format(n.body));
  default:{
   if(!isBin(n))throw new Error('Unknown node '+n.op);
   // A quantifier's scope runs to the right, so it needs parentheses only on the left of a connective.
   const endsInQuant=c=>isQuant(c)||(isBin(c)&&endsInQuant(c.b));
   const flat=c=>c.op===n.op&&(c.op==='and'||c.op==='or');
   const left=c=>isQuant(c)||(isBin(c)&&(!flat(c)||endsInQuant(c)))?'('+format(c)+')':format(c);
   const right=c=>isBin(c)&&!flat(c)?'('+format(c)+')':format(c);
   return left(n.a)+' '+BIN[n.op]+' '+right(n.b);
  }
 }
}

// ---------- propositional semantics ----------
export function evaluate(n,env){
 switch(n.op){
  case 'var':if(!(n.name in env))throw new Error('No value for '+n.name);return !!env[n.name];
  case 'const':return n.value;
  case 'not':return !evaluate(n.a,env);
  case 'and':return evaluate(n.a,env)&&evaluate(n.b,env);
  case 'or':return evaluate(n.a,env)||evaluate(n.b,env);
  case 'implies':return !evaluate(n.a,env)||evaluate(n.b,env);
  case 'iff':return evaluate(n.a,env)===evaluate(n.b,env);
  default:throw new Error('Not a propositional formula: '+n.op);
 }
}
export function variablesOf(n){const seen=new Set();(function walk(x){if(x.op==='var')seen.add(x.name);if(x.a)walk(x.a);if(x.b)walk(x.b);})(n);return VARS.filter(v=>seen.has(v));}
/** All assignments to vars, T before F, the first variable varying slowest. */
export function assignments(vars){
 const m=vars.length;return Array.from({length:2**m},(_,k)=>Object.fromEntries(vars.map((v,i)=>[v,!((k>>(m-1-i))&1)])));
}
export function truthTable(n,vars=variablesOf(n)){
 const rows=assignments(vars).map(env=>({env,value:evaluate(n,env)}));
 return {vars,rows};
}
export function classify(table){
 const trueRows=table.rows.filter(r=>r.value).length,total=table.rows.length;
 const kind=trueRows===total?'tautology':trueRows===0?'contradiction':'contingent';
 return {kind,trueRows,total,satisfiable:trueRows>0,valid:trueRows===total};
}
export const KIND_TEXT={tautology:'Tautology (valid): true in every row',contradiction:'Contradiction (unsatisfiable): false in every row',contingent:'Contingent: satisfiable but not valid'};

const lit=(v,pos)=>({v,pos});
const litText=l=>l.c!==undefined?(l.c?SYMBOLS.top:SYMBOLS.bottom):(l.pos?'':SYMBOLS.not)+l.v;
/** Canonical (full) DNF: one minterm per true row. ⊥ when no row is true. */
export function canonicalDNF(table){
 const terms=table.rows.filter(r=>r.value).map(r=>table.vars.map(v=>lit(v,r.env[v])));
 return {terms,text:formatNormal(terms,'dnf')};
}
/** Canonical (full) CNF: one maxterm per false row, the clause that is false exactly on that row. ⊤ when no row is false. */
export function canonicalCNF(table){
 const clauses=table.rows.filter(r=>!r.value).map(r=>table.vars.map(v=>lit(v,!r.env[v])));
 return {clauses,text:formatNormal(clauses,'cnf')};
}
/** Prints a list of terms (DNF) or clauses (CNF). Empty list: ⊥ for DNF, ⊤ for CNF; an empty term/clause: ⊤/⊥. */
export function formatNormal(groups,kind){
 const inner=kind==='cnf'?SYMBOLS.or:SYMBOLS.and,outer=kind==='cnf'?SYMBOLS.and:SYMBOLS.or;
 if(!groups.length)return kind==='cnf'?SYMBOLS.top:SYMBOLS.bottom;
 const one=g=>g.length?g.map(litText).join(' '+inner+' '):(kind==='cnf'?SYMBOLS.bottom:SYMBOLS.top);
 if(groups.length===1)return one(groups[0]);
 return groups.map(g=>g.length>1?'('+one(g)+')':one(g)).join(' '+outer+' ');
}
/** Evaluates a list of CNF clauses or DNF terms. */
export function evaluateNormal(groups,kind,env){
 const litVal=l=>l.c!==undefined?l.c:env[l.v]===l.pos;
 return kind==='cnf'?groups.every(g=>g.some(litVal)):groups.some(g=>g.every(litVal));
}

// ---------- CNF by rewriting ----------
function map(n,f){
 if(n.op==='not')return f({op:'not',a:map(n.a,f)});
 if(isBin(n))return f({op:n.op,a:map(n.a,f),b:map(n.b,f)});
 return f(n);
}
export const elimIff=n=>map(n,x=>x.op==='iff'?and(implies(x.a,x.b),implies(x.b,x.a)):x);
export const elimImplies=n=>map(n,x=>x.op==='implies'?or(not(x.a),x.b):x);
/** Negation normal form: ¬ only on variables. Expects no → or ↔. */
export function nnf(n){
 if(n.op==='not'){
  const a=n.a;
  if(a.op==='not')return nnf(a.a);
  if(a.op==='and')return or(nnf(not(a.a)),nnf(not(a.b)));
  if(a.op==='or')return and(nnf(not(a.a)),nnf(not(a.b)));
  if(a.op==='const')return K(!a.value);
  if(a.op==='var')return n;
  throw new Error('nnf expects no → or ↔');
 }
 if(n.op==='and'||n.op==='or')return {op:n.op,a:nnf(n.a),b:nnf(n.b)};
 if(n.op==='var'||n.op==='const')return n;
 throw new Error('nnf expects no → or ↔');
}
/** Number of clauses distribution will produce from an NNF formula. */
export function clauseCount(n){if(n.op==='and')return clauseCount(n.a)+clauseCount(n.b);if(n.op==='or')return clauseCount(n.a)*clauseCount(n.b);return 1;}
export function distribute(n){
 if(clauseCount(n)>MAX_CLAUSES)throw new Error(`Distribution would give more than ${MAX_CLAUSES} clauses; shorten the formula.`);
 const d=x=>x.op==='and'?and(d(x.a),d(x.b)):x.op==='or'?dor(d(x.a),d(x.b)):x;
 const dor=(a,b)=>a.op==='and'?and(dor(a.a,b),dor(a.b,b)):b.op==='and'?and(dor(a,b.a),dor(a,b.b)):or(a,b);
 return d(n);
}
function clausesOf(n){
 if(n.op==='and')return [...clausesOf(n.a),...clausesOf(n.b)];
 const lits=x=>x.op==='or'?[...lits(x.a),...lits(x.b)]:x.op==='var'?[lit(x.name,true)]:x.op==='not'?[lit(x.a.name,false)]:[{c:x.value}];
 return [lits(n)];
}
const keyOf=l=>l.c!==undefined?'c'+l.c:(l.pos?'+':'-')+l.v;
/** Drops ⊥ literals, repeated literals, clauses holding ⊤ or a complementary pair, repeated clauses and clauses that contain another clause. */
export function simplifyClauses(clauses){
 const out=[];
 for(const c of clauses){
  if(c.some(l=>l.c===true))continue;
  const ls=[];for(const l of c)if(l.c!==false&&!ls.some(x=>keyOf(x)===keyOf(l)))ls.push(l);
  if(ls.some(l=>ls.some(m=>m.v===l.v&&m.pos!==l.pos)))continue;
  ls.sort((a,b)=>VARS.indexOf(a.v)-VARS.indexOf(b.v)||(a.pos===b.pos?0:a.pos?-1:1));
  if(!ls.length)return [[]];
  out.push(ls);
 }
 const keys=out.map(c=>new Set(c.map(keyOf)));
 return out.filter((c,i)=>!keys.some((k,j)=>j!==i&&k.size<=keys[i].size&&[...k].every(x=>keys[i].has(x))&&(k.size<keys[i].size||j<i)));
}
/** CNF conversion, one rewriting stage per step. Stages that change nothing are skipped. */
export function cnfSteps(f){
 const steps=[{rule:'Start',formula:format(f)}];let g=f;
 const stage=(rule,fn)=>{g=fn(g);const s=format(g);if(s!==steps.at(-1).formula)steps.push({rule,formula:s});};
 stage('Replace A ↔ B by (A → B) ∧ (B → A)',elimIff);
 stage('Replace A → B by ¬A ∨ B',elimImplies);
 stage('Push ¬ inward: De Morgan, ¬¬A ≡ A, ¬⊤ ≡ ⊥',nnf);
 stage('Distribute ∨ over ∧: A ∨ (B ∧ C) ≡ (A ∨ B) ∧ (A ∨ C)',distribute);
 const clauses=simplifyClauses(clausesOf(g)),text=formatNormal(clauses,'cnf');
 if(text!==steps.at(-1).formula)steps.push({rule:'Simplify: drop repeated literals, clauses with both A and ¬A, constants and clauses that contain another clause',formula:text});
 return {steps,clauses,text};
}

/** Everything the evaluator shows for one formula text. */
export function analyze(text){
 const ast=parse(text),table=truthTable(ast),cls=classify(table);
 return {ast,formula:format(ast),table,classification:cls,dnf:canonicalDNF(table),cnfCanonical:canonicalCNF(table),cnf:cnfSteps(ast)};
}

/** Original evaluator presets. */
export const FORMULA_PRESETS=[
 {id:'mux',label:'Selector: if p then q, else r',text:'(p ∧ q) ∨ (¬p ∧ r)'},
 {id:'agree',label:'Two of three agree',text:'(p ↔ q) ∨ (q ↔ r) ∨ (p ↔ r)'},
 {id:'clash',label:'A chain of rules that clashes',text:'(p → q) ∧ (q → ¬r) ∧ p ∧ r'},
 {id:'guard',label:'Guarded implication',text:'(p ∨ q) ∧ ¬(p ∧ r) → q ∨ ¬r'},
 {id:'nested',label:'Nested implications',text:'(p → q) → (¬q → r)'},
];
export const DEFAULT_FORMULA=FORMULA_PRESETS[0];

/** Syntax-tree layout for the figure: leaves on an in-order grid, parents centred over their children. */
export function treeLayout(ast,env=null){
 const nodes=[],edges=[];let leaf=0;
 (function walk(n,depth,parent){
  const id=nodes.length,label=n.op==='var'?n.name:n.op==='const'?(n.value?SYMBOLS.top:SYMBOLS.bottom):n.op==='not'?SYMBOLS.not:BIN[n.op];
  const node={id,label,depth,x:0,value:env?evaluate(n,env):null,text:format(n)};nodes.push(node);
  if(parent!==null)edges.push([parent,id]);
  const kids=n.op==='not'?[n.a]:isBin(n)?[n.a,n.b]:[];
  if(!kids.length){node.x=leaf++;return;}
  const ids=kids.map(k=>{const i=nodes.length;walk(k,depth+1,id);return i;});
  node.x=ids.reduce((s,i)=>s+nodes[i].x,0)/ids.length;
 })(ast,0,null);
 return {nodes,edges,width:Math.max(1,leaf),depth:Math.max(...nodes.map(n=>n.depth))+1};
}

// ---------- first-order: negation stepper ----------
/** One rewriting step: the leftmost-outermost ¬ that is not on a predicate or variable is pushed one level in. */
export function negationStep(n){
 if(n.op==='not'){
  const a=n.a,b=boundText(a.bound);
  switch(a.op){
   case 'forall':return {node:exists(a.v,not(a.body),a.bound),rule:`¬∀${a.v}${b} φ ≡ ∃${a.v}${b} ¬φ`+(a.bound?' (the bound stays: it says where '+a.v+' ranges)':'')};
   case 'exists':return {node:forall(a.v,not(a.body),a.bound),rule:`¬∃${a.v}${b} φ ≡ ∀${a.v}${b} ¬φ`+(a.bound?' (the bound stays: it says where '+a.v+' ranges)':'')};
   case 'and':return {node:or(not(a.a),not(a.b)),rule:'De Morgan: ¬(A ∧ B) ≡ ¬A ∨ ¬B'};
   case 'or':return {node:and(not(a.a),not(a.b)),rule:'De Morgan: ¬(A ∨ B) ≡ ¬A ∧ ¬B'};
   case 'implies':return {node:and(a.a,not(a.b)),rule:'¬(A → B) ≡ A ∧ ¬B'};
   case 'iff':return {node:or(and(a.a,not(a.b)),and(not(a.a),a.b)),rule:'¬(A ↔ B) ≡ (A ∧ ¬B) ∨ (¬A ∧ B)'};
   case 'not':return {node:a.a,rule:'¬¬A ≡ A'};
   case 'cmp':{
    // Keep a constant on the right: ¬(0 ≤ f(n)) is written f(n) < 0 rather than 0 > f(n).
    const num=t=>/^-?\d+$/.test(t),c=num(a.l)&&!num(a.r)?cmp(a.r,REL_SWAP[REL_NEG[a.rel]],a.l):cmp(a.l,REL_NEG[a.rel],a.r);
    return {node:c,rule:`¬(${format(a)}) ≡ ${format(c)}`};
   }
   case 'const':return {node:K(!a.value),rule:'¬⊤ ≡ ⊥ and ¬⊥ ≡ ⊤'};
   default:return null;
  }
 }
 if(isQuant(n)){const r=negationStep(n.body);return r&&{node:{...n,body:r.node},rule:r.rule};}
 if(isBin(n)){
  const ra=negationStep(n.a);if(ra)return {node:{op:n.op,a:ra.node,b:n.b},rule:ra.rule};
  const rb=negationStep(n.b);if(rb)return {node:{op:n.op,a:n.a,b:rb.node},rule:rb.rule};
 }
 return null;
}
/** States from ¬φ to its negation normal form. */
export function negationSteps(f){
 const states=[{node:not(f),formula:format(not(f)),rule:'Start: put ¬ in front of the whole statement'}];
 for(let i=0;i<60;i++){const r=negationStep(states.at(-1).node);if(!r)break;states.push({node:r.node,formula:format(r.node),rule:r.rule});}
 return states;
}
export function isNNF(n){
 if(n.op==='not')return n.a.op==='pred'||n.a.op==='var';
 if(isQuant(n))return isNNF(n.body);
 if(isBin(n))return isNNF(n.a)&&isNNF(n.b);
 return true;
}

/** Original stepper presets, each a statement used when reasoning about algorithms. */
export const NEGATION_PRESETS=[
 {id:'sorted',label:'A[1..n] is sorted',meaning:'every earlier entry is at most every later entry',f:forall('i',forall('j',implies(cmp('i','<','j'),cmp('A[i]','≤','A[j]'))))},
 {id:'bigo',label:'f = O(g)',meaning:'some constant multiple of g eventually bounds f',f:exists('c',exists('n₀',forall('n',and(cmp('0','≤','f(n)'),cmp('f(n)','≤','c·g(n)')),{rel:'≥',value:'n₀'}),{rel:'≥',value:'1'}),{rel:'>',value:'0'})},
 {id:'search',label:'Linear-search invariant',meaning:'none of B[0], …, B[i − 1] equals x',f:forall('k',cmp('B[k]','≠','x'),{rel:'<',value:'i'})},
 {id:'collision',label:'h has no collisions',meaning:'equal hash values only for equal keys',f:forall('a',forall('b',implies(cmp('h(a)','=','h(b)'),cmp('a','=','b'))))},
 {id:'exits',label:'Every vertex but t has an out-edge',meaning:'each vertex u is t or has an edge to some v',f:forall('u',or(cmp('u','=','t'),exists('v',pred('E','u','v'))))},
];
export const DEFAULT_NEGATION=NEGATION_PRESETS[0];

// ---------- first-order: finite evaluation ----------
/** Evaluates a first-order formula on domain {0, …, size − 1}. interp maps each predicate name to a function. */
export function evalFO(n,interp,size,env={}){
 const term=t=>{if(Object.hasOwn(env,t))return env[t];if(/^-?\d+$/.test(t))return Number(t);throw new Error('Cannot evaluate the term '+t);};
 const rel=(a,r,b)=>({'<':a<b,'≤':a<=b,'>':a>b,'≥':a>=b,'=':a===b,'≠':a!==b})[r];
 const ev=(x,e)=>evalFO(x,interp,size,e);
 switch(n.op){
  case 'pred':return !!interp[n.name](...n.args.map(term));
  case 'cmp':return rel(term(n.l),n.rel,term(n.r));
  case 'const':return n.value;
  case 'not':return !ev(n.a,env);
  case 'and':return ev(n.a,env)&&ev(n.b,env);
  case 'or':return ev(n.a,env)||ev(n.b,env);
  case 'implies':return !ev(n.a,env)||ev(n.b,env);
  case 'iff':return ev(n.a,env)===ev(n.b,env);
  case 'forall':case 'exists':{
   const ok=d=>{const e={...env,[n.v]:d};return n.bound&&!rel(d,n.bound.rel,term(n.bound.value))?null:ev(n.body,e);};
   const vals=Array.from({length:size},(_,d)=>ok(d)).filter(v=>v!==null);
   return n.op==='forall'?vals.every(Boolean):vals.some(Boolean);
  }
  default:throw new Error('Unknown node '+n.op);
 }
}
export function predicatesOf(n,out=new Map()){
 if(n.op==='pred')out.set(n.name,n.args.length);
 for(const k of ['a','b','body'])if(n[k])predicatesOf(n[k],out);
 return out;
}
/** Compares two closed formulas under every interpretation of their predicates on domains of the given sizes. */
export function foEquivalent(f,g,sizes=[1,2,3],maxBits=15){
 const preds=[...new Map([...predicatesOf(f),...predicatesOf(g)])];
 for(const size of sizes){
  const slots=preds.map(([,ar])=>size**ar),bits=slots.reduce((s,x)=>s+x,0);
  if(bits>maxBits)continue;
  for(let mask=0;mask<2**bits;mask++){
   const interp={};let off=0;
   for(const [i,[name,ar]] of preds.entries()){const base=off;interp[name]=(...args)=>{let idx=0;for(const a of args)idx=idx*size+a;return (mask>>(base+idx))&1;};off+=slots[i];void ar;}
   if(evalFO(f,interp,size)!==evalFO(g,interp,size))return {equivalent:false,size,mask};
  }
 }
 return {equivalent:true};
}

// ---------- quantifier order on a finite grid ----------
export const QUANT_PRESETS=[
 {id:'shift',label:'y = (x + 2) mod n',fn:(x,y,n)=>y===(x+2)%n},
 {id:'parity',label:'x + y is even',fn:(x,y)=>(x+y)%2===0},
 {id:'bits',label:'x AND y = 0 (no shared 1 bit)',fn:(x,y)=>(x&y)===0},
 {id:'square',label:'(y · y) mod n = x',fn:(x,y,n)=>(y*y)%n===x},
];
export const DEFAULT_QUANT={preset:'shift',n:5};
/** grid[x][y] = P(x, y) on D = {0, …, n − 1}. */
export function quantifierGrid(presetId,n){
 const p=QUANT_PRESETS.find(q=>q.id===presetId);
 if(!p)throw new Error('Unknown predicate '+presetId);
 if(!Number.isInteger(n)||n<2||n>6)throw new Error('The domain size must be a whole number from 2 to 6.');
 return {n,preset:p,grid:Array.from({length:n},(_,x)=>Array.from({length:n},(_,y)=>p.fn(x,y,n)))};
}
/** ∀x∃y and ∃y∀x with the smallest witnesses and counterexamples. grid[x][y]. */
export function quantifierOrder(grid){
 const n=grid.length,D=[...Array(n).keys()];
 const rowWitness=D.map(x=>{const y=D.find(y=>grid[x][y]);return y===undefined?null:y;});
 const fe=rowWitness.every(y=>y!==null);
 const colCounter=D.map(y=>{const x=D.find(x=>!grid[x][y]);return x===undefined?null:x;});
 const efWitness=colCounter.indexOf(null);
 const count=D.reduce((s,x)=>s+D.filter(y=>grid[x][y]).length,0);
 return {
  forallExists:{value:fe,witnesses:rowWitness,counterexample:fe?null:rowWitness.indexOf(null)},
  existsForall:{value:efWitness>=0,witness:efWitness>=0?efWitness:null,counterexamples:colCounter},
  forallForall:count===n*n,existsExists:count>0,trueCount:count,cells:n*n,
 };
}
export function describeOrder(o){
 const fe=o.forallExists,ef=o.existsForall,D=fe.witnesses.map((_,i)=>i);
 return {
  fe:`∀x ∃y P(x, y): ${fe.value?'true':'false'}. `+(fe.value?`Witnesses y for x = ${D.join(', ')}: ${fe.witnesses.join(', ')}.`:`Counterexample: no y works for x = ${fe.counterexample}.`),
  ef:`∃y ∀x P(x, y): ${ef.value?'true':'false'}. `+(ef.value?`Witness: y = ${ef.witness} works for every x.`:`No single y works: `+ef.counterexamples.map((x,y)=>`y = ${y} fails at x = ${x}`).join('; ')+'.'),
  counts:`P holds in ${o.trueCount} of ${o.cells} cells. ∀x ∀y P: ${o.forallForall?'true':'false'}; ∃x ∃y P: ${o.existsExists?'true':'false'}.`,
 };
}

// ---------- practice ----------
export function rng(seed){let a=Math.imul((seed>>>0)^0x9E3779B9,0x85EBCA6B)>>>0;a=(a^(a>>>13))>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
function shuffle(r,a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
const envText=env=>Object.entries(env).map(([v,b])=>v+' = '+tv(b)).join(', ');

export function randomFormula(r,depth){
 if(depth<=0){const v=V(pick(r,VARS));return r()<0.3?not(v):v;}
 const op=pick(r,['and','or','implies','iff','not','and','or','implies']);
 if(op==='not')return not(randomFormula(r,depth-1));
 return {op,a:randomFormula(r,depth-1),b:randomFormula(r,depth-1-(r()<0.5?1:0))};
}
/** Equivalence templates over A, B, C. Whether a pair is equivalent is decided by truth table, never by this list. */
export const EQUIV_TEMPLATES=[
 ['A → B','¬B → ¬A','contrapositive'],['A → B','B → A','converse'],['A → B','¬A → ¬B','inverse'],['A → B','¬A ∨ B','implication as a disjunction'],
 ['¬(A ∧ B)','¬A ∨ ¬B','De Morgan'],['¬(A ∨ B)','¬A ∨ ¬B','a misapplied De Morgan law'],['A ∨ (B ∧ C)','(A ∨ B) ∧ (A ∨ C)','distribution of ∨ over ∧'],
 ['A ∧ (B ∨ C)','(A ∧ B) ∨ C','a misplaced bracket'],['(A ∧ B) → C','A → (B → C)','exportation'],['(A → B) → C','A → (B → C)','regrouping →, which is not associative'],
 ['(A ∨ B) → C','(A → C) ∧ (B → C)','proof by cases'],['(A ∧ B) → C','(A → C) ∧ (B → C)','splitting a conjunctive hypothesis'],['A ↔ B','(A ∧ B) ∨ (¬A ∧ ¬B)','both true or both false'],
 ['¬(A ↔ B)','¬A ↔ ¬B','negating both sides'],
];
const substitute=(t,m)=>t.replace(/[ABC]/g,c=>m[c]);
/** First assignment on which the formulas differ, or null if they are equivalent. */
export function difference(f,g){for(const env of assignments(VARS)){const a=evaluate(f,env),b=evaluate(g,env);if(a!==b)return {env,left:a,right:b};}return null;}

const NEG_TEMPLATES=[
 ()=>[['forall','x'],['exists','y']],()=>[['exists','x'],['forall','y']],()=>[['forall','x'],['forall','y']],()=>[['exists','x'],['exists','y']],
];
const NEG_BODIES=[
 ()=>implies(pred('P','x'),pred('Q','x','y')),()=>and(pred('Q','x','y'),not(pred('R','y'))),()=>or(pred('P','x'),pred('Q','x','y')),
 ()=>implies(pred('Q','x','y'),pred('R','y')),()=>and(pred('P','x'),pred('Q','y','x')),
];
const NEG_WHOLE=[
 ()=>forall('x',implies(pred('P','x'),exists('y',pred('Q','x','y')))),
 ()=>exists('x',and(pred('P','x'),forall('y',implies(pred('Q','x','y'),pred('R','y'))))),
 ()=>forall('y',or(pred('R','y'),exists('x',and(pred('P','x'),pred('Q','x','y'))))),
];
const flipQ=n=>n.op==='forall'?exists(n.v,flipQ(n.body),n.bound):n.op==='exists'?forall(n.v,flipQ(n.body),n.bound):n;
const pushAll=f=>negationSteps(f).at(-1).node;
/** A common slip: flip every quantifier and negate each atom, but keep ∧, ∨ and the shape of →. */
function naive(n){
 if(isQuant(n))return {...n,op:n.op==='forall'?'exists':'forall',body:naive(n.body)};
 if(n.op==='not')return n.a;
 if(isBin(n))return {op:n.op,a:naive(n.a),b:naive(n.b)};
 return not(n);
}
function quantBody(n){return isQuant(n)?quantBody(n.body):n;}
function withBody(n,body){return isQuant(n)?{...n,body:withBody(n.body,body)}:body;}

const ORDER_FAMILIES=[
 {text:(a,n)=>`(x + y) mod ${n} = ${a}`,fn:(a,n)=>(x,y)=>(x+y)%n===a,as:n=>[...Array(n).keys()]},
 {text:(a,n)=>`(x · y) mod ${n} = ${a}`,fn:(a,n)=>(x,y)=>(x*y)%n===a,as:n=>[...Array(n).keys()]},
 {text:a=>`|x − y| ≤ ${a}`,fn:a=>(x,y)=>Math.abs(x-y)<=a,as:()=>[0,1]},
 {text:a=>`min(x, y) = ${a}`,fn:a=>(x,y)=>Math.min(x,y)===a,as:n=>[...Array(n).keys()]},
 {text:a=>`x ≤ y · y − ${a}`,fn:a=>(x,y)=>x<=y*y-a,as:()=>[0,1,2]},
];
export const ORDER_CHOICES=['Both are true','Only ∀x ∃y P(x, y) is true','Only ∃y ∀x P(x, y) is true','Neither is true'];
export const PRACTICE_KINDS=['value','equivalence','negation','order'];

/** One practice question. Every answer index is computed here. */
export function makeQuestion(kind,seed){
 const r=rng(seed);
 if(kind==='mixed')kind=pick(r,PRACTICE_KINDS);
 if(kind==='value'){
  let f;do f=randomFormula(r,2+Math.floor(r()*2));while(variablesOf(f).length<2);
  const env=Object.fromEntries(VARS.map(v=>[v,r()<0.5])),val=evaluate(f,env);
  return {kind,prompt:`With ${envText(env)}, what is the truth value of ${format(f)}?`,choices:[SYMBOLS.T,SYMBOLS.F],answer:val?0:1,
   explain:`Evaluate from the innermost parentheses out; the main connective gives ${tv(val)}.`,formula:format(f),env};
 }
 if(kind==='equivalence'){
  const [L,R,name]=pick(r,EQUIV_TEMPLATES),vs=shuffle(r,VARS),m={A:vs[0],B:vs[1],C:vs[2]};
  const f=parse(substitute(L,m)),g=parse(substitute(R,m)),d=difference(f,g);
  return {kind,prompt:`Are ${format(f)} and ${format(g)} logically equivalent?`,choices:['Equivalent','Not equivalent'],answer:d?1:0,
   explain:d?`Not equivalent (${name}): at ${envText(d.env)} the first is ${tv(d.left)} and the second is ${tv(d.right)}.`:`Equivalent (${name}): the two columns agree in all 8 rows of the truth table.`,left:format(f),right:format(g)};
 }
 if(kind==='negation'){
  let f;
  if(r()<0.6){const qs=pick(r,NEG_TEMPLATES)(),body=pick(r,NEG_BODIES)();f=qs.reduceRight((b,[q,v])=>q==='forall'?forall(v,b):exists(v,b),body);}
  else f=pick(r,NEG_WHOLE)();
  const correct=pushAll(f);
  const options=[correct,flipQ(f),withBody(f,pushAll(quantBody(f))),naive(f)];
  const seen=new Set(),kept=[];
  for(const [i,o] of options.entries()){const s=format(o);if(seen.has(s))continue;if(i>0&&foEquivalent(o,correct).equivalent)continue;seen.add(s);kept.push(o);}
  const order=shuffle(r,kept.map((_,i)=>i));
  return {kind,prompt:`Which statement is equivalent to the negation of ${format(f)}? (P, Q, R are predicates on any domain.)`,choices:order.map(i=>format(kept[i])),answer:order.indexOf(0),
   explain:`Push ¬ inward: each ∀ becomes ∃ and each ∃ becomes ∀, then negate the body: ${negationSteps(f).map(s=>s.formula).join('  ⟹  ')}.`,statement:format(f),statementNode:f,choiceNodes:order.map(i=>kept[i])};
 }
 if(kind==='order'){
  const n=3+Math.floor(r()*2),fam=pick(r,ORDER_FAMILIES),a=pick(r,fam.as(n)),fn=fam.fn(a,n);
  const grid=Array.from({length:n},(_,x)=>Array.from({length:n},(_,y)=>fn(x,y))),o=quantifierOrder(grid),t=describeOrder(o);
  const answer=o.forallExists.value?(o.existsForall.value?0:1):(o.existsForall.value?2:3);
  return {kind,prompt:`On D = {${[...Array(n).keys()].join(', ')}}, let P(x, y) be “${fam.text(a,n)}”. Which of ∀x ∃y P(x, y) and ∃y ∀x P(x, y) are true?`,choices:[...ORDER_CHOICES],answer,
   explain:t.fe+' '+t.ef+' (∃y ∀x P always implies ∀x ∃y P, so the third choice is never right.)',grid};
 }
 throw new Error('Unknown practice kind '+kind);
}
export function grade(question,choice){
 if(!Number.isInteger(choice)||choice<0||choice>=question.choices.length)return {correct:false,message:'Choose one of the answers first.'};
 const ok=choice===question.answer;
 return {correct:ok,message:(ok?'Correct. ':`Not quite: the answer is “${question.choices[question.answer]}”. `)+question.explain};
}
