import assert from 'node:assert/strict'
import {explore,verify} from './engine.mjs'
import table from './steps.json' with {type:'json'}
assert.equal(Object.keys(table).length,90)
for(const [balance,rows] of Object.entries(table)){
 assert.equal(rows.length,10)
 rows.forEach(([after,credit],j)=>{
 const payment=(j+1)*1e9
 assert.equal(credit,balance-5000>=payment?payment:0)
 assert.equal(after,balance-5000-credit)
 })
}
for(let n=2;n<=6;n++)for(let seed=0;seed<12;seed++){
 const funds=[10,6],tx=Array.from({length:n},(_,i)=>[(seed>>i)&1,1+(i*7+seed)%10])
 const counts={}
 function brute(b,ids){
  if(!ids.length){counts[b]=(counts[b]||0)+1;return}
  for(const i of ids){
   const [s,a]=tx[i],next=b.slice()
   next[s]-=5000
   if(next[s]>=a*1e9){next[s]-=a*1e9;next[2+i]=a*1e9}
   brute(next,ids.filter(j=>j!==i))
  }
 }
 brute([...funds.map(x=>x*1e9),...tx.map(()=>0)],tx.map((_,i)=>i))
 for(const reduce of [true,false]){
  const r=await explore({funds,tx,reduce})
  assert.deepEqual(Object.fromEntries(r.outcomes.map(o=>[r.nodes[o.id].balances.join(','),o.orders])),counts)
  assert(Math.abs(r.entropy+Object.values(counts).reduce((a,c)=>a+c/r.total*Math.log2(c/r.total),0))<1e-10)
 }
}
const r=await explore({funds:[10,6],tx:[[0,7],[0,5],[1,3],[1,2]],reduce:true})
assert.equal(r.entropy,1);assert.equal(r.weight,6);assert(await verify(r,r.root))
r.nodes[1].balances[0]++
assert(!await verify(r,r.root))
console.log('900 transitions, 120 exhaustive comparisons and receipt tampering passed')
