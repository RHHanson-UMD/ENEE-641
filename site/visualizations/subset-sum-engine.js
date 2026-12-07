/** Executable model of the 3-CNF-SAT to SUBSET-SUM construction, on an original example in the style of
 * CLRS 3e, §34.5.5: this project's own four-clause formula over three variables. The seven decimal places encode
 * x1,x2,x3,C1,C2,C3,C4, and the digit rows are derived from the clause literals below. No carries occur. */
// Each clause lists its literals: +i is x_i, -i is NOT x_i.
export const LITERALS=[[1,2,-3],[1,-2,3],[1,-2,-3],[-1,2,-3]];
export const DEFAULT_ASSIGNMENT=[1,0,0];
export const PROVENANCE='Original example in the style of CLRS 3e, §34.5.5';
export const TARGET='111'+'4'.repeat(LITERALS.length);
export const CLAUSES=LITERALS.map(c=>a=>c.some(l=>(a[Math.abs(l)-1]===1)===(l>0)));
export const FORMULAS=LITERALS.map(c=>c.map(l=>(l>0?'':'NOT ')+'x'+Math.abs(l)).join(' OR '));
const row=(variable,positive)=>[0,1,2].map(i=>i===variable?'1':'0').join('')
  +LITERALS.map(c=>c.includes(positive?variable+1:-(variable+1))?'1':'0').join('');
const choices=[0,1,2].flatMap(v=>[[`v${v+1}`,row(v,true),v,1],[`v${v+1}'`,row(v,false),v,0]]);
export const NUMBERS=[
  ...choices.map(([label,digits,variable,value])=>({label,digits,kind:'variable',variable,value})),
  ...Array.from({length:4},(_,i)=>[
    {label:`s${i+1}`,digits:'0'.repeat(3+i)+'1'+'0'.repeat(3-i),kind:'slack',clause:i,amount:1},
    {label:`s${i+1}'`,digits:'0'.repeat(3+i)+'2'+'0'.repeat(3-i),kind:'slack',clause:i,amount:2}
  ]).flat()
];
export function evaluateSubsetSum(assignment) {
  if (!Array.isArray(assignment) || assignment.length !== 3 || assignment.some(v=>v!==0 && v!==1)) {
    throw new TypeError('Assignment must be an array of three Boolean digits, 0 or 1.');
  }
  const picked=NUMBERS.filter(r=>r.kind==='variable' && assignment[r.variable]===r.value);
  const clauseCounts=[0,1,2,3].map(i=>picked.reduce((sum,r)=>sum+Number(r.digits[3+i]),0));
  const slackChosen=[];
  for(let i=0;i<4;i++) {
    const need=4-clauseCounts[i];
    const options=NUMBERS.filter(r=>r.kind==='slack' && r.clause===i);
    if(need===1) slackChosen.push(options[0]);
    if(need===2) slackChosen.push(options[1]);
    if(need>=3) slackChosen.push(...options); // For need=4, max available is 3.
  }
  const selected=[...picked,...slackChosen];
  const digits=Array.from({length:7},(_,i)=>selected.reduce((sum,r)=>sum+Number(r.digits[i]),0));
  const clauses=CLAUSES.map(fn=>fn(assignment));
  const matchesTarget=digits.join('')===TARGET;
  return {assignment:[...assignment],selected,selectedLabels:selected.map(r=>r.label),digits,clauseCounts,clauses,formulaSatisfied:clauses.every(Boolean),matchesTarget};
}
