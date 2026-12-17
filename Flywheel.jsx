import React,{useEffect,useState} from 'react'
import {mint,routes,daily,candidate,award} from './flywheel.mjs'
import {explore} from './engine.mjs'
import './flywheel.css'

const today=()=>new Date().toISOString().slice(0,10)
const labels=['Unchanged','Wallet 1','Wallet 2']
const fmt=n=>(n/1e9).toFixed(9)
function read(key){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export default function Flywheel({owner,connect,makeProof,traceProof}){
 const [balance,setBalance]=useState(null),[refresh,reload]=useState(0),[day,setDay]=useState(today)
 const [graph,save]=useState(null),[error,fail]=useState(false)
 useEffect(()=>{
  let active=true
  async function fetchBalance(){
   setDay(today())
   if(!owner)return
   try{
    const res=await fetch('/api/holder?owner='+encodeURIComponent(owner),{cache:'no-store',signal:AbortSignal.timeout(17000)})
    const data=await res.json()
    if(!res.ok||data.owner!==owner||data.mint!==mint||!/^\d+$/.test(data.raw))throw Error()
    if(active)setBalance(data)
   }catch{if(active)setBalance(false)}
  }
  fetchBalance()
  const timer=setInterval(fetchBalance,60000)
  return()=>{active=false;clearInterval(timer)}
 },[owner,refresh])
 const held=balance&&BigInt(balance.raw)>0n
 useEffect(()=>{
  if(held)explore({funds:[10,6],tx:[[0,7],[0,5],[1,3],[1,2]],reduce:true}).then(save).catch(()=>fail(true))
 },[!!held])
 return <section id="flywheel">
 <div className="fwline"><h2>Holder Flywheel</h2><a href={'https://solscan.io/token/'+mint} target="_blank" rel="noopener noreferrer">PNqku…Gsvm ↗</a></div>
 <p>Hold any positive balance. Audit three Merkle proofs each day. Earn points to unlock deeper analysis.</p>
 <div className="fwline"><a href="/?proof=merkle">Practice on the public proof ↗</a>
 {!owner?<button onClick={connect}>Connect wallet</button>:<button onClick={()=>{setBalance(null);reload(n=>n+1)}}>Recheck balance</button>}</div>
 {owner&&<p role="status">{balance===false?'RPC unavailable. Try again.':!balance?'Reading Solana mainnet…':Number(BigInt(balance.raw)/1000000n).toLocaleString('en-US')+'.'+balance.raw.padStart(7,'0').slice(-6)+' tokens · Finalized slot '+balance.slot.toLocaleString('en-US')}</p>}
 {held&&graph?<Challenges key={day} {...{graph,owner,day,makeProof,traceProof}}/>:held&&<p>{error?'Unable to build proof. Reload the page.':'Building proofs…'}</p>}
 <small>Read-only balance check. No signing or deposits. Points stay in this browser per wallet, have no cash value and reset if you clear site data.</small>
 </section>
}
function Challenges({graph,owner,day,makeProof,traceProof}){
 const key='hilbert/flywheel/v1/'+mint+'/'+owner
 const [log,set]=useState(()=>read(key)),[index,pick]=useState(0),[message,tell]=useState(''),[lab,compare]=useState(null),[warn,warning]=useState(false)
 const points=Object.keys(log).length*100
 const {order,fault,id}=daily(owner,day,index)
 const original=makeProof(graph,order,0),proof=candidate(original,fault)
 const solved=!!log[id]
 async function answer(guess){
  try{
   const check=await traceProof(proof)
   if(check.ok!==(fault===0))throw Error()
   if(fault!==guess){tell('Try again. Subtract each successful transfer and both fees per wallet.');return}
   const next=award({...log,...read(key)},id,guess,fault)
   set(next)
   try{localStorage.setItem(key,JSON.stringify(next))}catch{warning(true)}
   tell('')
  }catch{tell('Verification failed to run. Please retry.')}
 }
 async function sweep(){
  try{
   compare(await Promise.all(routes.map(async o=>{
    const base=makeProof(graph,o,0)
    const [clean,changed]=await Promise.all([traceProof(base),traceProof(candidate(base,1))])
    return {order:o,valid:clean.ok,bits:changed.bits.split('1').length-1}
   })))
  }catch{tell('Could not calculate path differences.')}
 }
 return <div className="challenge">
 <div className="fwline"><b>{points} pts</b><small>New challenges at 00:00 UTC</small></div>
 <div className="fwline">{[0,1,2].map(i=><button key={i} aria-pressed={index===i} onClick={()=>{pick(i);tell('')}}>Path {i+1}{log[day+'/'+i]?' ✓':''}</button>)}</div>
 <p>Which final balance, if any, was increased by one lamport? Each transfer costs 5,000 lamports even if it fails.</p>
 {original.path.map(({edge:[i,ok]})=><div className="fwline txitem" key={i}><span>{'ABCD'[i]} · Wallet {1+graph.input.tx[i][0]}</span><span>{graph.input.tx[i][1]} SOL</span><span style={{color:ok?'var(--aqua)':'#ff72ad'}}>{ok?'Paid':'Failed'}</span></div>)}
 {[0,1].map(i=><div key={i} className="fwline txitem"><span>Wallet {i+1} · {graph.input.funds[i]} SOL</span><span>→ {fmt(proof.leaf.balances[i])} SOL</span></div>)}
 {solved?<p className="earned">{fault?labels[fault]+' changed · Root mismatch':'Unchanged · Root verified'} · 100 pts earned</p>:<div className="fwline">{labels.map((t,i)=><button key={t} onClick={()=>answer(i)}>{t}</button>)}</div>}
 <output aria-live="polite">{message}</output>
 {warn&&<p>Storage blocked. Progress is temporary.</p>}
 <div className="fwline extras">
 {points>=100?<a href={'data:application/json,'+encodeURIComponent(JSON.stringify({day,order,expectedRoot:graph.root,proof},null,2))} download={'hilbert-audit-'+order+'.json'}>Export audit ↓</a>:<small>100 pts · Audit export</small>}
 {points>=200?<button onClick={sweep}>Compare all paths</button>:<small>200 pts · Compare all paths</small>}
 </div>
 {lab&&<><p>Root bits changed after adding one lamport to wallet 1 on each path</p>{lab.map(x=><div key={x.order} className="fwline txitem"><span>{x.order} · {x.valid?'Original verified':'Mismatch'}</span><b>{x.bits} / 256</b></div>)}</>}
 </div>
}
