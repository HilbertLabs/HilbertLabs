import table from './steps.json' with {type:'json'}
const factorial=n=>n<2?1:n*factorial(n-1)
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,'0')).join('')
const int=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max
export async function explore({funds,tx,reduce}){
 if(!Array.isArray(funds)||funds.length!==2||!funds.every(x=>int(x,15))||!Array.isArray(tx)||tx.length<2||tx.length>6||!tx.every(t=>Array.isArray(t)&&t.length===2&&[0,1].includes(t[0])&&int(t[1],10))||typeof reduce!=='boolean')throw Error('Invalid batch')
 const input={funds,tx,reduce}, total=factorial(tx.length),left=tx.filter(([s])=>!s).length
 // Independent wallets have distinct payers and a unique new recipient per instruction.
 // One canonical interleaving per pair of within-wallet orders, weighted by n choose k.
 const weight=reduce?total/(factorial(left)*factorial(tx.length-left)):1
 const levels=[],nodes=[]
 function intern(depth,mask,balances){
  const level=levels[depth]??=new Map(),key=[mask,...balances].join(',')
  if(!level.has(key)){
   const node={id:nodes.length,depth,mask,balances,count:0,edges:[]}
   level.set(key,node);nodes.push(node)
  }
  return level.get(key)
 }
 intern(0,0,[...funds.map(x=>x*1e9),...tx.map(()=>0)]).count=1
 for(let d=0;d<tx.length;d++)for(const node of levels[d].values()){
  const pending=tx.map((_,i)=>i).filter(i=>!(node.mask&(1<<i)))
  const firstPending=pending.some(i=>tx[i][0]===0)
  for(const i of pending){
   const [sender,amount]=tx[i]
   if(reduce&&firstPending&&sender===1)continue
   const b=node.balances.slice(),[after,credit,cu]=table[b[sender]][amount-1]
   b[sender]=after;b[2+i]=credit
   const child=intern(d+1,node.mask|(1<<i),b)
   child.count+=node.count
   node.edges.push({i,ok:credit>0,cu,to:child.id})
  }
 }
 for(const level of [...levels].reverse())await Promise.all([...level.values()].map(async n=>{
  n.hash=await hash(['state/v1',n.mask,n.balances,n.edges.map(e=>[e.i,e.ok,e.cu,nodes[e.to].hash])])
 }))
 const root=await hash(['superposition/v1',input,weight,nodes[0].hash])
 const outcomes=[...levels.at(-1).values()].map(n=>({id:n.id,orders:n.count*weight,p:n.count*weight/total}))
 const entropy=outcomes.reduce((a,{p})=>a-p*Math.log2(p),0)
 return {input,root,nodes,total,weight,outcomes,entropy}
}
export async function verify(receipt,expected){
 const rebuilt=await explore(receipt.input)
 return rebuilt.root===expected&&JSON.stringify(rebuilt)===JSON.stringify(receipt)
}
