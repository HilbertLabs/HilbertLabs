import React,{useState,useRef,useEffect} from 'react'
import {Play,Download,Square} from 'lucide-react'
import {Kernel as Cpu,Verify as ShieldCheck} from './Marks.jsx'
import {inputs,P} from './matrix.mjs'
import './compute.css'

function task(pool,data,tick){
 return new Promise((resolve,reject)=>{
  const w=new Worker('/compute-worker.js')
  const cancel=()=>{w.terminate();reject(Error('Stopped'))}
  pool.add(cancel)
  const finish=()=>{w.terminate();pool.delete(cancel)}
  w.onerror=e=>{finish();reject(Error(e.message||'Worker unavailable'))}
  w.onmessage=({data:d})=>{
   if(d.rows!=null)return tick(d.rows)
   finish()
   if(d.error)reject(Error(d.error))
   else resolve(d)
  }
  w.postMessage(data)
 })
}
const ms=v=>v.toFixed(1)+' ms'
export default function Compute({report}){
 const [n,size]=useState(512),[count,workers]=useState(Math.min(4,navigator.hardwareConcurrency||2)),[rounds,setRounds]=useState(16)
 const [seed,setSeed]=useState('42'),[stage,phase]=useState(''),[lanes,progress]=useState([]),[result,save]=useState(null),[err,error]=useState('')
 const current=useRef(null)
 function cancel(){
  current.current?.forEach(stop=>stop());current.current=null;phase('');progress([])
 }
 useEffect(()=>()=>cancel(),[])
 function reset(){save(null);progress([]);error('')}
 async function run(fault){
  const pool=new Set();current.current=pool
  reset()
  const params={size:n,workers:count,seed:Number(seed),modulus:P,rounds,fault}
  const [a,b]=inputs(n,params.seed)
  const live=()=>pool===current.current
  try{
   async function execute(k){
    phase(k===1?'Single worker':'Parallel execution')
    const start=performance.now()
    const lanes=Array.from({length:k},(_,i)=>({start:Math.floor(i*n/k),end:Math.floor((i+1)*n/k),done:0}))
    progress(lanes.slice())
    const output=new Uint16Array(n*n)
    await Promise.all(lanes.map(async(lane,i)=>{
     const part=await task(pool,{a:a.slice(lane.start*n,lane.end*n),b,n},rows=>{
      if(live()){lane.done=rows;progress(lanes.slice())}
     })
     lane.ms=part.ms;output.set(part.result,lane.start*n)
    }))
    if(!live())throw Error('Stopped')
    progress(lanes.slice())
    return {output,time:performance.now()-start,lanes}
   }
   const baseline=await execute(1)
   const parallel=await execute(count)
   const equal=baseline.output.every((x,i)=>x===parallel.output[i])
   phase('Verifying')
   const {hash,check,ms:verifyMs}=await task(pool,{a,b,c:parallel.output,n,rounds,fault})
   if(!live())return
   if(fault)parallel.output[0]=(parallel.output[0]+1)%P
   const receipt={version:1,...params,encoding:'uint16-le row-major',generator:'LCG 1664525,1013904223,32-bit,upper 24 bits mod 65521; A then B',singleMs:baseline.time,parallelMs:parallel.time,workersDetail:parallel.lanes,preFaultEqual:equal,verifyMs,check,sha256:hash}
   save({receipt,output:parallel.output})
  }catch(e){if(live()){error(e.message);progress([])}}
  finally{if(live()){pool.forEach(stop=>stop());current.current=null;phase('')}}
 }
 const r=result?.receipt
 useEffect(()=>report(r||null),[r,report])
 const valid=/^\d{1,10}$/.test(seed)&&Number(seed)<=4294967295
 function download(binary){
  const blob=binary?new Blob([result.output]):new Blob([JSON.stringify(r,null,2)],{type:'application/json'})
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='hilbert-labs-'+n+(binary?'.bin':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return <div id="compute">
 <div className="cap"><Cpu/>Parallel execution<span>CPU · GF(65521)</span></div>
 <h2>Finite-field matrix kernel</h2>
 <p>Run the same product on one worker and a parallel pool. Compare every output cell, then challenge the result with Freivalds’ algorithm.</p>
 <div className="bench">
 <div><fieldset disabled={!!stage}>
 {[[n,size,'Matrix size',[128,256,512,768,1024]],[count,workers,'Workers',[2,3,4,6,8]],[rounds,setRounds,'Challenge rounds',[8,16,32]]].map(([val,set,name,opts])=><label key={name}>{name}<select value={val} onChange={e=>{reset();set(+e.target.value)}}>{opts.map(x=><option key={x} value={x}>{x}{name==='Matrix size'?' × '+x:''}</option>)}</select></label>)}
 <label>Generator seed<input inputMode="numeric" maxLength={10} value={seed} onChange={e=>{reset();setSeed(e.target.value)}}/></label>
 </fieldset>
 {!valid&&<small>Enter an integer from 0 to 4294967295.</small>}
 <div className="runline">{stage?<button onClick={cancel}><Square/>Stop</button>:<><button className="primary" disabled={!valid} onClick={()=>run(false)}><Play/>Run kernel</button><button disabled={!valid} onClick={()=>run(true)}>Inject fault</button></>}</div>
 <small>Fault mode changes one cell after the baseline comparison to test detection.</small></div>
 <div className="monitor"><div className="cap" aria-live="polite">{stage||(!r?'Ready':r.check.pass&&r.preFaultEqual?'Checks passed':'Mismatch detected')}<span>{(n**3).toLocaleString()} MACs</span></div>
 {(lanes.length?lanes:Array.from({length:count},()=>({start:0,end:1,done:0}))).map((lane,i)=><div className="lane" key={i}>CPU {i+1}<div className="meter"><span style={{width:100*lane.done/(lane.end-lane.start)+'%'}}/></div><span>{lane.ms!=null?ms(lane.ms):Math.round(100*lane.done/(lane.end-lane.start))+'%'}</span></div>)}
 <div className="metrics"><div><b>{r?ms(r.singleMs):'—'}</b>Baseline</div><div><b>{r?ms(r.parallelMs):'—'}</b>Worker pool</div><div><b>{r?(r.singleMs/r.parallelMs).toFixed(2)+'×':'—'}</b>Speedup</div></div>
 {err&&<output>{err}</output>}
 {r?<><p>{(n**3/1e6/r.parallelMs).toFixed(3)} GMAC/s · Verification {ms(r.verifyMs)}<br/>{r.preFaultEqual?'Baseline matched. ':'Baseline mismatch. '}{r.check.pass?rounds+' random checks passed.':'Row '+r.check.row+' failed. Expected '+r.check.expected+', received '+r.check.actual+'.'}</p>
 <code>SHA-256 · {r.sha256}</code>
 <div className="runline"><button onClick={()=>download(false)}><Download/>Receipt</button><button onClick={()=>download(true)}><Download/>Output</button>{r.check.pass&&r.preFaultEqual&&<a href="#desk" onClick={()=>window.dispatchEvent(new CustomEvent('compute-digest',{detail:r.sha256}))}><ShieldCheck/>Anchor</a>}</div></>:<p>Worker bars show completed rows. Timings include startup and data transfer, so smaller jobs may run faster on one worker.</p>}
 </div></div>
 <details><summary>Freivalds verification protocol</summary><p>All operations use integers modulo 65,521. For C = AB, the verifier tests A(Br) = Cr with an all-ones vector followed by independent random binary vectors. A fixed incorrect product passes all random checks with probability at most 2⁻ᵏ for k rounds. This checks the product locally. The optional public memo records only the output hash. Worker times measure each partition’s kernel. Speedup uses one wall-clock run per configuration.</p></details>
 </div>
}
