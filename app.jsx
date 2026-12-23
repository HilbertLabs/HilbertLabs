import Flywheel from './Flywheel.jsx'
import {Routes,WalletPicker,ConnectButton} from './Connections.jsx'
import Pulse from "./Pulse.jsx"
import Compute from "./Compute.jsx"
import "./polyfill.js"
import Desk from "./Desk.jsx"
import Explorer from './Explorer.jsx'
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {ReactFlow,Controls,Background,Handle,Position,applyNodeChanges} from '@xyflow/react'
import {ArrowUpRight,ArrowRight,Play,BookOpen,Check,X,RotateCcw,Download,ChevronDown,Maximize,Minimize} from 'lucide-react'
import {Account as Wallet,Branch as GitBranch,States as Layers,Trace as Activity,Kernel as Zap} from './Marks.jsx'
import '@xyflow/react/dist/style.css'
import AI from './AI.jsx'
import './type.css'
import './style.css'
import './rounded.css'
import data from './runs.json'
const scenarios=['Balance contention','Full settlement','Dual rejection']
const presets=[[10,7,5],[15,4,6],[3,6,8]]
const fmt=n=>Number((n/1e9).toFixed(9))+' SOL'
function Card({data:d}){
 let {i,v,set,run,open,vertical}=d
 let n=i%2, final=i>2, row=run[n], order=n?['B','A']:['A','B']
 return <div className={'card c'+i}>
 {i>0&&<Handle type="target" position={vertical?Position.Top:Position.Left}/>}
 {!final&&<Handle type="source" position={vertical?Position.Bottom:Position.Right}/>}
 {!i?<><strong><i><Wallet/></i>Initial state</strong>{['Balance','Transfer A','Transfer B'].map((s,j)=><label key={s}>{s}<b>{v[j]} SOL</b><input className="nodrag" aria-label={s} type="range" min="1" max={j?10:15} value={v[j]} onChange={e=>set(v.map((a,k)=>k===j?+e.target.value:a))}/></label>)}</>:final?<><strong><i><Activity/></i>Post-state<button className="nodrag" aria-label="Inspect result" onClick={()=>open(n)}><ArrowUpRight/></button></strong><h3>{fmt(row.balance)}</h3><small>Remaining balance</small></>:<><strong><i><GitBranch/></i>Fork 0{n+1}</strong>{order.map((id,j)=><div className="tx" key={id}><span>{id}</span>{v[id==='A'?1:2]} SOL <em className={row.steps[j].ok?'ok':'fail'}>{row.steps[j].ok?<Check/>:<X/>}{row.steps[j].ok?'Pass':'Fail'}</em></div>)}</>}
 </div>
}
const types={card:Card}
function App(){
 const [provider,route]=useState('auto'),[session,setSession]=useState(null),[picker,open]=useState(false)
 useEffect(()=>{
  if(!session)return
  const invalidate=()=>setSession(null)
  const change=key=>{if(key?.toBase58?.()!==session.payer)invalidate()}
  const w=session.wallet
  w.on?.('accountChanged',change);w.on?.('disconnect',invalidate)
  return()=>{w.removeListener?.('accountChanged',change);w.removeListener?.('disconnect',invalidate)}
 },[session])
 const [graph,setGraph]=useState(null),[matrix,setMatrix]=useState(null),[chain,setChain]=useState(null)
 const [root,setRoot]=useState(null)
 const [v,set]=useState(presets[0]),[scenario,choose]=useState(0),[modal,show]=useState(null),[big,expand]=useState(false),[mobile,mob]=useState(innerWidth<740),[flow,ready]=useState(null)
 const [notice,dismiss]=useState(true)
 const [nodes,update]=useState([])
 const run=data[v.join('-')]
 useEffect(()=>{let resize=()=>mob(innerWidth<740),esc=e=>{if(e.key==='Escape'){show(null);expand(false)}};addEventListener('resize',resize);addEventListener('keydown',esc);return()=>{removeEventListener('resize',resize);removeEventListener('keydown',esc)}},[])
 function reset(){update((mobile?[[115,0],[0,290],[230,290],[0,506],[230,506]]:[[0,76],[290,0],[290,222],[578,8],[578,230]]).map(([x,y],i)=>({id:String(i),position:{x,y},type:'card',data:{}})))}
 useEffect(reset,[mobile])
 useEffect(()=>{let t=setTimeout(()=>flow?.fitView({padding:.11,maxZoom:1.08}),110);return()=>clearTimeout(t)},[flow,mobile,big,nodes.length])
 const edges=[[0,1],[0,2],[1,3],[2,4]].map(([a,b])=>({id:a+'-'+b,source:String(a),target:String(b),animated:true,style:{stroke:b%2?'#ff418e':'#9882ff',strokeWidth:2}}))
 function select(j){choose(j);set(presets[j]);show(null)}
 function compare(){show(2)}
 return <>{notice&&<div className="notice"><a href="#pulse">Solana mainnet · Trace compute per transaction →</a><button aria-label="Dismiss" onClick={()=>dismiss(false)}><X/></button></div>}
 <header><a className="brand" href="#"><img src="mark.svg?v=hilbert" alt=""/>Hilbert Labs</a><nav><a href="#compute">Compute</a><a href="#engine">State graph</a><button onClick={()=>show(4)}>Guide</button><button onClick={()=>show(3)}>Presets</button><button onClick={compare}>State diff</button><a href="#pulse">Telemetry</a><a href="#ai">AI APIs</a></nav><ConnectButton session={session} open={()=>open(true)}/></header>{picker&&<WalletPicker session={session} setSession={setSession} close={()=>open(false)}/>}
 <main><div className="hero"><section><h1><span>Many futures.</span><br/>One final state.</h1><p>Reorder transactions and watch their outcomes diverge. Run and verify computations in your browser, trace live Solana blocks, and anchor a result’s fingerprint onchain.</p><div className="actions"><a className="primary" href="#compute"><Zap/>Run compute</a><a className="black" href="#engine"><Layers/>Explore states</a></div>
 <AI graph={graph} matrix={matrix} chain={chain}/><a id="flywheelLink" href="#flywheel">Holder Flywheel ↓</a><a style={{display:"flex",marginTop:10,color:"var(--aqua)",fontSize:13}} href="/?orders=lab">Order sensitivity ↗</a><a style={{display:"flex",marginTop:10,color:"var(--aqua)",fontSize:13}} href="/?guard=lab">Order guard ↗</a><a style={{display:"flex",marginTop:10,color:"#ff80b4",fontSize:13}} href="/?funding=lab">Funding planner ↗</a></section><Pulse report={setChain} key={provider} provider={provider}/><Routes provider={provider} select={route}/><Flywheel key={session?.payer} owner={session?.payer} connect={()=>open(true)} makeProof={makeProof} traceProof={traceProof}/><Compute report={setMatrix}/> <div className="resources"><span>Compute resources</span><div>
 {[
 ['huggingface','Hugging Face','https://huggingface.co/docs'],
 ['jax','JAX','https://docs.jax.dev/'],
 ['onnx','ONNX','https://onnx.ai/onnx/'],
 ['wasm','WebAssembly','https://webassembly.org/'],
 ['pytorch','PyTorch','https://docs.pytorch.org/'],
 ['tensorflow','TensorFlow','https://www.tensorflow.org/'],
 ['numpy','NumPy','https://numpy.org/doc/'],
 ['rust','Rust','https://www.rust-lang.org/learn']
 ].map(([icon,name,url])=><a key={icon} href={url} aria-label={name+' documentation'} title={name+' documentation'} target="_blank" rel="noopener noreferrer"><img src={'/'+icon+'.svg'} alt={name}/></a>)}
 </div></div></div><Desk root={root} session={session} openWallet={()=>open(true)}/><h2 className="playground">Transaction ordering · Fork comparator</h2>
 <div id="lab" className={big?'big':''}>
 <div className="bar"><button onClick={()=>show(3)}><Layers/>{presets[scenario].join()!=v.join()?'Custom transfers':scenarios[scenario]}<ChevronDown/></button><button title="Reset" aria-label="Reset" onClick={()=>{select(scenario);reset();flow?.fitView({padding:.11,maxZoom:1.08})}}><RotateCcw/></button><button className="pink" onClick={compare}><Play fill="currentColor"/>Compare<span> results</span></button><button aria-label="Toggle full screen" onClick={()=>expand(!big)}>{big?<Minimize/>:<Maximize/>}</button></div>
 <ReactFlow colorMode="dark" key={String(mobile)} onInit={ready} nodes={nodes.map((a,i)=>({...a,data:{i:[0,2,1,4,3][i],v,set,run,open:show,vertical:mobile}}))} edges={edges} onNodesChange={cs=>update(ns=>applyNodeChanges(cs,ns))} nodeTypes={types} nodesConnectable={false} deleteKeyCode={null} fitView fitViewOptions={{padding:.11,maxZoom:1.08}} minZoom={.25} zoomOnScroll={false} preventScrolling={false}>{big&&<Background gap={18} size={1.25} color="#343642"/>}<Controls showInteractive={false}/></ReactFlow>
 </div>
 <Explorer report={setGraph} onRoot={setRoot}/>{graph&&<a className="black" style={{display:"flex",width:"fit-content",margin:"16px auto"}} href={orderURL(graph)}>Analyze this order ↗</a>}<div className="stats"><div><b>1,500</b>Scenarios</div><div><b>3,000</b>Branches</div><div><b>6,000</b>Transactions</div><aside>Compare balances, fees and compute usage across recorded LiteSVM transfers.<button onClick={compare}>Compare traces <ArrowRight/></button></aside></div>
 <div id="cases"><div><b>Test vectors</b><h2>Execution presets</h2></div><p>Adjust the wallet balance or transfer amounts to see which payments settle.</p>{scenarios.map((s,i)=><button key={s} onClick={()=>{select(i);expand(true)}}><GitBranch/>{s}<ArrowUpRight/></button>)}</div>
 <footer><span><u/>Hilbert Labs</span><div style={{display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:8,marginInline:"auto"}}><a href="/lock-map.html">Lock Map</a> <a href="https://x.com/hilbertlabs_sol" target="_blank" rel="noopener noreferrer" aria-label="Hilbert Labs on X">@hilbertlabs_sol</a><a style={{width:"auto",whiteSpace:"nowrap"}} href="https://github.com/HilbertLabs/HilbertLabs" target="_blank" rel="noopener noreferrer" aria-label="Hilbert Labs on GitHub">GitHub ↗</a><a style={{width:"auto",whiteSpace:"nowrap"}} href="/?proof=merkle">Merkle proof</a><a style={{width:"auto",whiteSpace:"nowrap"}} href="/?proof=verify">Verify file</a></div><button onClick={()=>show(4)}>How it works <ArrowRight/></button></footer></main>
 {modal!==null&&<div className="veil" onClick={()=>show(null)}><article role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Close" onClick={()=>show(null)}><X/></button>
 <h2>{['Fork 01','Fork 02','Compare traces','Presets','How it works'][modal]}</h2>
 {modal===3?scenarios.map((s,i)=><button key={s} className="pick" onClick={()=>select(i)}>{s}<small>{presets[i].join(' / ')} SOL</small><ArrowRight/></button>):modal===4?<><p>Two signed System Program transfers spend from one simulated wallet. Move the sliders to change its starting balance and payment amounts. Drag cards to rearrange the graph.</p><p>Each setting loads two precomputed LiteSVM traces, one for each ordering. Each transfer is a separate transaction. Fees and minimum account balances can affect the result even when the amounts appear to fit.</p><p>Use Compare to inspect balances and export the trace. No wallet, network broadcast or real funds are involved.</p></>:<>
 {run.map((r,k)=>modal===2||modal===k?<div className="trace" key={k}><b>{k?'B → A':'A → B'}</b>{r.steps.map((s,j)=><div key={j}>{(k^j)?'B':'A'} · {s.ok?'Sent':'Failed'}<b>{fmt(s.balance)}</b><small>{s.error||'Success'} · {s.cu} CU</small></div>)}</div>:null)}
 <a className="black" download="hilbert-labs.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({engine:'LiteSVM',inputsSOL:v,orders:['AB','BA'],runs:run},null,2))}><Download/>Export traces</a></>}
 </article></div>}</>
}
import {explore} from './engine.mjs'
const expectedRoot='6b75e94f1b328cb30d2e6da43910aa3d407680b29e1d7ccf2084bfc31dbfbd57'
const routes=['ABCD','ABDC','BACD','BADC']
const letters='ABCD'
function makeProof(graph,order,fault){
 const {nodes,input,weight}=graph
 let node=nodes[0]
 const path=[]
 for(const letter of order){
  const index=node.edges.findIndex(e=>e.i===letters.indexOf(letter))
  const next=node.edges[index]
  const siblings=node.edges.filter(e=>e!==next).map(e=>[e.i,e.ok,e.cu,nodes[e.to].hash])
  path.push({mask:node.mask,balances:node.balances,index,edge:[next.i,next.ok,next.cu],siblings})
  node=nodes[next.to]
 }
 const leaf={mask:node.mask,balances:[...node.balances]}
 if(fault===1)leaf.balances[0]++
 if(fault===2){
  const h=path[0].siblings[0][3]
  path[0].siblings[0][3]=(parseInt(h[0],16)^1).toString(16)+h.slice(1)
 }
 return {input,weight,leaf,path}
}
async function traceProof({input,weight,leaf,path}){
 const trace=[]
 async function step(label,value){
  const json=JSON.stringify(value),bytes=new TextEncoder().encode(json)
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
  trace.push({label,json,bytes:bytes.length,hash})
  return hash
 }
 let hash=await step('Final balances',['state/v1',leaf.mask,leaf.balances,[]])
 for(const p of [...path].reverse()){
  const children=[...p.siblings]
  children.splice(p.index??0,0,[...p.edge,hash])
  hash=await step('Parent of '+letters[p.edge[0]],['state/v1',p.mask,p.balances,children])
 }
 const root=await step('Batch commitment',['superposition/v1',input,weight,hash])
 const bits=[...root].map((c,i)=>(parseInt(c,16)^parseInt(expectedRoot[i],16)).toString(2).padStart(4,'0')).join('')
 return {root,trace,bits,ok:root===expectedRoot}
}
const proofCSS=`
#proof{max-width:970px;padding:26px clamp(16px,4vw,44px) 68px;font-size:14px;line-height:1.55;color:#c2c4d1}
#proof .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
#proof .mint,#proof a:hover{color:#62e7d3}#proof .rose{color:#ff699f}
#proof h1{margin:42px 0 14px;font-size:clamp(32px,6vw,54px)}
#proof h1 em,#proof h2{font:italic 420 1em Newsreader,Georgia,serif;letter-spacing:-.025em;color:#fff}
#proof h1 em{color:#ff5399}#proof h2{font-size:25px;margin:0 0 14px}
#proof p{margin:8px 0 16px;max-width:68ch;color:#b7bac9;font-size:14px}
#proof .band{padding:24px 0;border-top:1px solid #ffffff1e}
#proof .nums{display:grid;grid-template-columns:repeat(4,1fr);margin:26px 0;gap:8px;font-size:12px}
#proof .nums b{display:block;font-size:25px;font-weight:440;color:#6ee5d4}
#proof .controls{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
#proof button,#proof .save{border:1px solid #ffffff25;border-radius:24px;padding:8px 14px;font-size:13px;color:#f5f5fa}
#proof button[aria-pressed=true]{border-color:#ff539988;background:#ff539914;color:#ff80b4}
#proof button:hover,#proof .save:hover{border-color:#62e7d3}
#proof .grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px}
#proof table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
#proof td,#proof th{padding:9px 0;text-align:right;border-bottom:1px solid #ffffff12}
#proof th{font-weight:400;color:#9fa2b3}#proof td:first-child,#proof th:first-child{text-align:left}
#proof code,#proof pre{font:12px/1.65 ui-monospace,monospace;overflow-wrap:anywhere;white-space:pre-wrap;display:block;color:#c1afff;margin:6px 0 14px}
#proof small{font-size:12px;color:#abafbf}
#proof .bits{display:grid;grid-template-columns:repeat(64,1fr);gap:2px;margin:14px 0}
#proof .bits span{height:7px;background:#54dbca59;border-radius:1px}
#proof .bits .flip{background:#ff488c}
#proof summary{cursor:pointer;padding:12px 0;color:#eeeef8}
#proof summary small{float:right}
#proof details{border-bottom:1px solid #ffffff18}
#proof .brand{color:white}
@media(max-width:690px){#proof .grid{grid-template-columns:1fr;gap:20px}#proof .bits{grid-template-columns:repeat(32,1fr)}#proof button{padding:8px 10px}#proof .nums{font-size:11px}#proof .nums b{font-size:21px}}
`
function differences(ref,value,field='proof',out=[]){
 if(ref===value)return out
 if(ref===null||typeof ref!=='object'){
  if(typeof value!==typeof ref||typeof ref==='number'&&!Number.isSafeInteger(value)||typeof ref==='string'&&!/^[a-f0-9]{64}$/.test(value))throw Error('Invalid field at '+field)
  out.push({field,expected:ref,received:value})
  return out
 }
 if(!value||typeof value!=='object'||Array.isArray(ref)!==Array.isArray(value)||Object.keys(ref).length!==Object.keys(value).length)throw Error('Unexpected structure at '+field)
 for(const key of Object.keys(ref)){
  if(!Object.hasOwn(value,key))throw Error('Missing field at '+field+'.'+key)
  differences(ref[key],value[key],field+(Array.isArray(ref)?'['+key+']':'.'+key),out)
 }
 return out
}
async function auditFile(graph,file){
 if(file.size>65536)throw Error('Choose a JSON proof under 64 KB.')
 let raw
 try{raw=JSON.parse(await file.text())}catch{throw Error('Invalid JSON. Choose a Hilbert Labs proof or Flywheel audit.')}
 const p=raw?.proof??raw
 if(!Array.isArray(p?.path)||p.path.length!==4)throw Error('Expected a four-transfer Hilbert Labs proof.')
 const order=p.path.map(x=>Number.isInteger(x?.edge?.[0])?letters[x.edge[0]]:'').join('')
 if(!routes.includes(order))throw Error('Unknown execution path.')
 const ref=makeProof(graph,order,0)
 const {expectedRoot:claimed,...body}=raw
 const changes=differences(ref,raw.proof?p:body)
 if(claimed!==undefined&&claimed!==expectedRoot)changes.push({field:'expectedRoot',expected:expectedRoot,received:'Untrusted root'})
 if(raw.proof&&raw.order!==order)changes.push({field:'order',expected:order,received:'Incorrect label'})
 const [a,b]=await Promise.all([traceProof(ref),traceProof(p)])
 const first=b.trace.findIndex((s,i)=>s.hash!==a.trace[i].hash)
 return {order,verified:b.ok&&!changes.length,expectedRoot,computedRoot:b.root,changedBits:b.bits.split('1').length-1,firstDivergence:first<0?null:b.trace[first].label,changes,steps:b.trace.map((s,i)=>({label:s.label,match:s.hash===a.trace[i].hash,expected:a.trace[i].hash,actual:s.hash}))}
}
function FileAudit({graph}){
 const [report,show]=useState(null),[busy,set]=useState(false),[error,warn]=useState('')
 async function check(file){
  if(!file||busy)return
  set(true);show(null);warn('')
  try{show(await auditFile(graph,file))}catch(e){warn(e.message)}finally{set(false)}
 }
 function sample(fault){
  const data=JSON.stringify({...makeProof(graph,'ABCD',fault),expectedRoot})
  check(new Blob([data]))
 }
 return <div className="band" id="verify">
 <h2>Verify a proof file</h2>
 <p>Open a Merkle proof or Flywheel audit from this lab. Your browser rebuilds the path and checks it against the lab’s fixed root. The file stays on your device.</p>
 <div className="controls">
 <button disabled={busy} onClick={()=>document.getElementById('auditFile').click()}>Choose JSON</button>
 <input hidden id="auditFile" type="file" accept="application/json,.json" onChange={e=>{check(e.target.files[0]);e.target.value=''}}/>
 <button disabled={busy} onClick={()=>sample(0)}>Try original</button>
 <button disabled={busy} onClick={()=>sample(1)}>Try +1 lamport</button>
 <button disabled={busy} onClick={()=>sample(2)}>Flip sibling bit</button></div>
 <div role="status" className={error||report&&!report.verified?'rose':'mint'}>{busy?'Rebuilding…':error||(report&&(report.verified?'Verified':'Rejected')+' · '+report.order+' · '+report.changedBits+' / 256 root bits changed')}</div>
 {report&&<>
 <p>{report.firstDivergence?'First hash mismatch · '+report.firstDivergence:report.verified?'All six hashes match.':'The hashes match but the file fields differ.'}</p>
 {report.changes.map(c=><div key={c.field}><small>{c.field}</small><code>Expected {String(c.expected)}<br/>Received {String(c.received)}</code></div>)}
 {report.steps.map(s=><details key={s.label}><summary>{s.label}<small className={s.match?'mint':'rose'}>{s.match?'Match':'Mismatch'}</small></summary>Expected<code>{s.expected}</code>Rebuilt<code>{s.actual}</code></details>)}
 <div className="controls"><a className="save" download="hilbert-verification-report.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify(report,null,2))}>Download report ↓</a><button onClick={()=>show(null)}>Clear</button></div>
 </>}
 <small>Only proof contents and declared root or path are checked. This does not certify wallet ownership, points, dates or onchain settlement.</small>
 </div>
}
function Proof(){
 const auditMode=new URLSearchParams(location.search).get('proof')==='verify' 
 const [graph,setGraph]=useState(null),[error,fail]=useState(false)
 const [order,pick]=useState('ABCD'),[fault,alter]=useState(0),[result,setResult]=useState(null),[run,recheck]=useState(0)
 useEffect(()=>{
  document.title='Merkle proof · Hilbert Labs'
  explore({funds:[10,6],tx:[[0,7],[0,5],[1,3],[1,2]],reduce:true}).then(setGraph).catch(()=>fail(true))
 },[])
 const proof=React.useMemo(()=>graph&&makeProof(graph,order,fault),[graph,order,fault])
 useEffect(()=>{
  if(!proof)return
  let active=true
  traceProof(proof).then(r=>{if(active)setResult({...r,proof,run})}).catch(()=>{if(active)fail(true)})
  return()=>{active=false}
 },[proof,run])
 const r=result&&result.proof===proof&&result.run===run?result:null
 const sol=v=>Number((v/1e9).toFixed(9))
 return <main id="proof"><style>{proofCSS}</style>
 <div className="row"><a className="brand" href="/"><img src="/mark.svg?v=hilbert" alt=""/>Hilbert Labs</a><a className="mint" href="/#engine">State graph ↗</a></div>
 {auditMode?<><h1>Proof <em>forensics</em></h1>{error?<p>Could not load reference graph.</p>:graph?<FileAudit graph={graph}/>:<p>Loading graph…</p>}<a className="mint" href="/?proof=merkle">Open Merkle explorer ↗</a></>:<>
 <h1>Merkle <em>inclusion proof</em></h1>
 <div className="controls"><a className="save" href="/?proof=verify">Verify a file ↗</a></div>
 <p>Two payments compete for the same 10 SOL. Reverse their order to change who gets paid. Then trace either outcome back to the same SHA-256 root.</p>
 <small>Recorded LiteSVM transitions · Local verification · No onchain settlement</small>
 {error?<p role="alert">Verification failed to run. Reload over HTTPS.</p>:!proof?<p>Building graph…</p>:<>
 <div className="nums">{[[graph.total,'Orders'],[routes.length,'Paths'],[graph.nodes.length,'States'],[graph.outcomes.length,'Outcomes']].map(([v,k])=><div key={k}><b>{v}</b>{k}</div>)}</div>
 <div className="band grid"><div><h2>01 &nbsp; Execution path</h2>
 <div className="controls">{routes.map(o=><button key={o} aria-pressed={order===o} onClick={()=>{pick(o);alter(0)}}>{o}</button>)}</div>
 <table><thead><tr><th>Transfer</th><th>Wallet</th><th>SOL</th><th>CU</th><th>Result</th></tr></thead><tbody>{proof.path.map(({edge:[i,ok,cu]})=><tr key={i}><td>{letters[i]}</td><td>{1+proof.input.tx[i][0]}</td><td>{proof.input.tx[i][1]}</td><td>{cu}</td><td className={ok?'mint':'rose'}>{ok?'Paid':'Failed'}</td></tr>)}</tbody></table>
 <p>Each attempt costs 5,000 lamports, including the failed transfer. Total fees are 0.00002 SOL.</p></div>
 <div><h2>02 &nbsp; Final state</h2>
 <small>{fault===1?'Modified leaf · +1 lamport on wallet 1':'Committed balances · SOL'}</small>
 <table><thead><tr><th>Account</th><th>Before</th><th>After</th></tr></thead><tbody>{proof.leaf.balances.map((v,i)=><tr key={i}><td>{i<2?'Wallet '+(i+1):'Recipient '+letters[i-2]}</td><td>{proof.input.funds[i]||0}</td><td className={i===0&&fault===1?'rose':''}>{sol(v)}</td></tr>)}</tbody></table>
 </div></div>
 <div className="band"><h2>03 &nbsp; Challenge the proof</h2>
 <p>Change one input and compare the rebuilt root with the fixed reference. The grid shows all 256 bits. Pink marks differences.</p>
 <div className="controls">{['Original','+1 lamport','Flip sibling bit'].map((t,i)=><button key={t} aria-pressed={fault===i} onClick={()=>alter(i)}>{t}</button>)}</div>
 <div className="grid"><div><small>Expected root</small><code>{expectedRoot}</code></div><div><small>Reconstructed root</small><code>{r?.root||'Hashing…'}</code></div></div>
 {r&&<><div className="bits" aria-hidden="true">{[...r.bits].map((b,i)=><span key={i} className={b==='1'?'flip':''}/>)}</div>
 <div className="row" role="status"><span className={r.ok?'mint':'rose'}>{r.ok?'Verified · outcome included':'Rejected · root mismatch'}</span><small>{r.bits.split('1').length-1} / 256 bits changed · {r.trace.length} hashes · Run {run+1}</small></div></>}
 <div className="controls"><button onClick={()=>recheck(v=>v+1)}>Verify again</button><a className="save" download={'hilbert-'+order+(fault?'-modified':'')+'.json'} href={'data:application/json,'+encodeURIComponent(JSON.stringify({...proof,expectedRoot},null,2))}>Download proof ↓</a></div></div>
 <div className="band"><h2>04 &nbsp; Hash reconstruction</h2>
 <p>Open a step to inspect the exact UTF-8 input. Each parent places the computed child hash back in its original position alongside any siblings. The final hash binds the graph to its inputs and path weight.</p>
 {r?.trace.map(({label,json,hash,bytes},i)=><details key={i}><summary>{i+1} · {label} <small>{bytes} bytes</small></summary><small>Input · JSON</small><pre>{json}</pre><small>Output · SHA-256</small><code>{hash}</code></details>)}
 <details><summary>Full inclusion proof · JSON</summary><pre>{JSON.stringify({...proof,expectedRoot},null,2)}</pre></details>
 </div>
 <div className="band"><h2>Why four paths cover 24 orders</h2><p>A and B spend from wallet 1. C and D spend from wallet 2. Each pair has two possible orders. The wallets are independent, so each of the four paths represents {graph.weight} interleavings. Both C and D settle in either order. A and B each win in 12 of 24 orders if all orders are equally likely.</p>
 <p>A matching root establishes inclusion in this example graph. It cannot establish that the input data was correct or that a validator executed these payments.</p><a className="mint" href="/#engine">Build a different batch ↗</a></div>
 </>}
 </>}
 </main>
}
const orderSample={funds:[10,6],tx:[[0,7],[0,5],[1,3],[1,2]]}
const orderURL=({funds,tx})=>'/?orders='+[...funds,...tx.flat()].join('-')
function parseOrders(value){
 if(value==='lab')return orderSample
 if(!/^\d{1,2}(-\d{1,2}){5,13}$/.test(value))return null
 const [a,b,...x]=value.split('-').map(Number)
 if(x.length%2||!a||a>15||!b||b>15)return null
 const tx=[]
 for(let i=0;i<x.length;i+=2){
  if(x[i]>1||!x[i+1]||x[i+1]>10)return null
  tx.push([x[i],x[i+1]])
 }
 return {funds:[a,b],tx}
}
async function analyzeOrders({funds,tx}){
 const g=await explore({funds,tx,reduce:false})
 const rows=[]
 function visit(n,sequence,swaps){
  if(!n.edges.length){
   const amounts=n.balances.slice(2).map(v=>v/1e9)
   rows.push({order:sequence.map(i=>'ABCDEF'[i]).join(''),swaps,amounts,paid:amounts.reduce((a,b)=>a+b,0)})
   return
  }
  for(const e of n.edges)visit(g.nodes[e.to],[...sequence,e.i],swaps+sequence.filter(j=>j>e.i).length)
 }
 visit(g.nodes[0],[],0)
 rows.sort((a,b)=>a.swaps-b.swaps||a.order.localeCompare(b.order))
 const baseline=rows[0]
 const payments=tx.map((_,i)=>({
  count:rows.filter(r=>r.amounts[i]>0).length,
  nearest:rows.find(r=>r.amounts[i]!==baseline.amounts[i])||null
 }))
 return {funds,tx,root:g.root,total:rows.length,outcomes:g.outcomes.length,baseline,payments,rows}
}
const fundingURL=batch=>orderURL(batch).replace('orders=','funding=')
function fundingPlans({funds,tx,rows}){
 const plans=[],fee=5000,unit=1e9
 for(let mask=1;mask<1<<tx.length;mask++){
  const wallets=funds.map(f=>({balance:f*unit,principal:0,fees:0}))
  let include='',defer=''
  tx.forEach(([w,amount],i)=>{
   if(mask&(1<<i)){
    include+='ABCDEF'[i]
    wallets[w].principal+=amount*unit
    wallets[w].fees+=fee
   }else defer+='ABCDEF'[i]
  })
  for(const w of wallets)w.add=Math.max(0,w.principal+w.fees-w.balance)
  const plan={include,defer,wallets,add:wallets[0].add+wallets[1].add,paid:wallets[0].principal+wallets[1].principal}
  const old=plans[include.length-1]
  if(!old||plan.add<old.add||(plan.add===old.add&&plan.paid>old.paid))plans[include.length-1]=plan
 }
 return plans.map(plan=>{
  const orders=new Set(rows.map(r=>[...r.order].filter(c=>plan.include.includes(c)).join('')))
  function passes(order,delta){
   const left=plan.wallets.map((w,i)=>w.balance+w.add-(i===delta?1:0))
   for(const id of order){
    const [w,amount]=tx['ABCDEF'.indexOf(id)]
    if((left[w]-=amount*unit+fee)<0)return false
   }
   return true
  }
  const paths=[...orders]
  return {...plan,orders:paths.length,covered:paths.filter(o=>passes(o,-1)).length,
   boundary:plan.wallets.map((w,i)=>w.add?paths.filter(o=>passes(o,i)).length:null)}
 })
}
const asSol=n=>(n/1e9).toFixed(9).replace(/\.?0+$/,'')
function Funding({report}){
 const plans=React.useMemo(()=>fundingPlans(report),[report])
 const [index,choose]=useState(plans.length-1)
 const p=plans[index]
 return <div className="band">
 <h2>Funding frontier</h2>
 <p>Choose how many payments to send. The planner checks all {(1<<plans.length)-1} nonempty subsets for the lowest combined top-up, breaking ties by highest SOL paid. Deferred transfers are skipped and incur no fees.</p>
 <div className="controls">{plans.map((plan,i)=><button key={i} aria-pressed={index===i} onClick={()=>choose(i)}>{i+1} of {plans.length}</button>)}</div>
 <div aria-live="polite"><h2 className="mint">{asSol(p.add)} SOL to add</h2>
 <div className="row"><span>Send {[...p.include].join(' · ')}</span><span className="rose">Defer {p.defer?[...p.defer].join(' · '):'none'}</span></div>
 <table><thead><tr><th>SOL</th><th>Wallet 1</th><th>Wallet 2</th></tr></thead><tbody>
 {Object.entries({balance:'Available',principal:'Transfers',fees:'Fees',add:'Top-up'}).map(([key,name])=><tr key={key} className={key==='add'?'mint':''}><td>{name}</td>{p.wallets.map((w,i)=><td key={i}>{asSol(w[key])}</td>)}</tr>)}
 </tbody></table>
 <p>{asSol(p.paid)} SOL paid · {p.covered} / {p.orders} orders fully funded.</p>
 {p.boundary.map((count,i)=>count===null?null:<p key={i}>Reduce wallet {i+1}’s top-up by one lamport and {count} of {p.orders} orders still cover every payment.</p>)}</div>
 <small>Local arithmetic model · Separate wallets, fixed fees, no reserves or priority fees. No funds move. The order analysis below uses the original balances and all transfers.</small>
 <div className="controls"><a className="save" download="hilbert-funding.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({unit:'lamports',feePerTransfer:5000,originalGraphRoot:report.root,originalTransfersSOL:report.tx,selected:p.include,plans},null,2))}>Export funding plans ↓</a><a className="save" href={orderURL(report)}>Compare original orders ↗</a></div>
 </div>
}
const guardURL=batch=>orderURL(batch).replace('orders=','guard=')
function rulePlan(report,targets){
 const {rows,tx}=report
 const names='ABCDEF'.slice(0,tx.length)
 const bits=rows.map((_,i)=>1n<<BigInt(i))
 const mask=predicate=>rows.reduce((m,r,i)=>predicate(r)?m|bits[i]:m,0n)
 const all=(1n<<BigInt(rows.length))-1n
 const paid=r=>targets.every(i=>r.amounts[i]>0)
 const good=mask(paid),bad=all^good
 if(!good)return null
 const rules=[]
 for(const a of names)for(const b of names)if(a!==b){
  const keep=mask(r=>r.order.indexOf(a)<r.order.indexOf(b))
  if(keep&good)rules.push({label:a+' before '+b,keep})
 }
 // Each bit represents a full order. Intersect rules by increasing rule count.
 // A chain of n-1 comparisons can isolate any single successful permutation.
 let best=null,alternatives=0
 function search(start,remaining,allowed,chosen){
  if(!(allowed&bad)){
   const size=allowed.toString(2).replaceAll('0','').length
   if(!best||size>best.size){best={size,chosen,allowed};alternatives=1}
   else if(size===best.size)alternatives++
   return
  }
  if(!remaining)return
  for(let i=start;i<=rules.length-remaining;i++){
   const next=allowed&rules[i].keep
   if(!(next&good)||(next&bad)===(allowed&bad))continue
   search(i+1,remaining-1,next,[...chosen,rules[i]])
  }
 }
 for(let limit=0;limit<tx.length&&!best;limit++)search(0,limit,all,[])
 const kept=rows.filter((_,i)=>Boolean(best.allowed&bits[i]))
 const conditions=best.chosen.map((rule,i)=>{
  const relaxed=best.chosen.reduce((m,r,j)=>j===i?m:m&r.keep,all)
  const failure=rows.find((_,j)=>Boolean(relaxed&bad&bits[j]))
  return {rule:rule.label,counterexample:failure.order,missed:targets.filter(j=>!failure.amounts[j]).map(j=>names[j])}
 })
 return {targets:targets.map(i=>names[i]),before:rows.filter(paid).length,total:rows.length,conditions,alternatives,kept}
}
function Rules({report,targets}){
 const plan=React.useMemo(()=>rulePlan(report,targets),[report,targets])
 if(!plan)return <div className="band" role="status"><h2>No feasible order</h2><p>None of the {report.total} sequences pays all selected recipients. Change the selection or check the funding gap.</p><a className="mint" href={fundingURL(report)}>Open funding planner ↗</a></div>
 const {conditions,kept,total,before}=plan
 return <div className="band">
 <div className="row"><h2>Protect {plan.targets.join(' + ')}</h2><small>Minimum rules · {conditions.length}</small></div>
 <div role="status" className="mint">{conditions.map(c=>c.rule).join(' · ')||'All orders already pay the selection'}</div>
 <p>Before filtering, {before} of {total} orders pay the selection. With these rules, all {kept.length} remaining orders do.</p>
 <div style={{display:'flex',height:7,overflow:'hidden',borderRadius:8,background:'#ff559955'}}>
 <div style={{width:100*kept.length/total+'%',background:'#60e2cb'}}/><div style={{width:100*(before-kept.length)/total+'%',background:'#b69aff'}}/></div>
 <small>{kept.length} retained · {before-kept.length} successful excluded · {total-before} failing excluded</small>
 {conditions.length>0&&<><p>Remove any one rule and a payment can fail. Each example below satisfies every other rule.</p>
 {conditions.map(c=><div className="band" key={c.rule} style={{padding:'12px 0'}}><div className="row"><span>Without “{c.rule}”</span><span className="rose">{c.missed.join(' + ')} unpaid</span></div><code>{[...c.counterexample].join(' → ')}</code></div>)}</>}
 <h2>Impact on every recipient</h2>
 <table><thead><tr><th>Transfer</th><th>Before</th><th>Under rules</th></tr></thead><tbody>
 {report.payments.map((p,i)=><tr key={i}><td>{'ABCDEF'[i]}</td><td>{p.count} / {total}</td><td>{kept.filter(r=>r.amounts[i]).length} / {kept.length}</td></tr>)}</tbody></table>
 <details><summary>Inspect {kept.length} permitted orders</summary><pre>{kept.map(r=>r.order+'   '+r.paid+' SOL paid').join('\n')}</pre></details>
 <p>We minimize pairwise rules first, then maximize retained orders. {plan.alternatives} optimal rule {plan.alternatives===1?'set':'sets'} found. The table counts modeled orders, not real-world probabilities.</p>
 <div className="controls"><a className="save" download="hilbert-order-rules.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({funds:report.funds,tx:report.tx,root:report.root,...plan}))}>Export rules and orders ↓</a><a className="save" href={orderURL(report)}>Inspect swaps ↗</a></div>
 </div>
}
function OrderLab({value,funding,guard}){
 const [targets,mark]=useState(()=>{
  const ids=new URLSearchParams(location.search).get('protect')||'A'
  const chosen=[...'ABCDEF'].flatMap((l,i)=>ids.includes(l)&&i<(parseOrders(value)?.tx.length||0)?[i]:[])
  return chosen.length?chosen:[0]
 })
 function toggle(i){
  const next=targets.includes(i)?targets.filter(j=>j!==i):[...targets,i].sort()
  if(!next.length)return
  mark(next);note(false)
  history.replaceState(null,'',guardURL(batch)+'&protect='+next.map(j=>'ABCDEF'[j]).join(''))
 }
 const [batch,set]=useState(()=>parseOrders(value)),[report,save]=useState(null),[index,pick]=useState(0),[error,fail]=useState(false),[copied,note]=useState(false)
 useEffect(()=>{
  document.title=guard?'Order guard · Hilbert Labs':funding?'Funding planner · Hilbert Labs':'Order sensitivity · Hilbert Labs'
  if(!batch)return
  let active=true
  analyzeOrders(batch).then(r=>{if(active)save(r)}).catch(()=>{if(active)fail(true)})
  return()=>{active=false}
 },[batch])
 function edit(next){
  if(guard){
   const ids=targets.filter(j=>j<next.tx.length)
   const keep=ids.length?ids:[0]
   mark(keep)
   history.replaceState(null,'',guardURL(next)+'&protect='+keep.map(j=>'ABCDEF'[j]).join(''))
  }else history.replaceState(null,'',funding?fundingURL(next):orderURL(next))
  save(null);set(next);note(false);fail(false);pick(0)
 }
 function select(name,v,start,end,change){
  return <select aria-label={name} value={v} onChange={e=>change(Number(e.target.value))} style={{background:'#14151d',color:'white',border:'1px solid #ffffff24',borderRadius:9,padding:8,font:'inherit'}}>{Array.from({length:end-start+1},(_,i)=><option key={i} value={start+i}>{start+i} SOL</option>)}</select>
 }
 const focus=report?.payments[index],other=focus?.nearest
 return <main id="proof"><style>{proofCSS}</style>
 <div className="row"><a className="brand" href="/"><img src="/mark.svg?v=hilbert" alt=""/>Hilbert Labs</a><a className="mint" href="/#engine">State graph ↗</a></div>
 {guard?<><h1>Order <em>guard</em></h1><p>Select one or more transfer letters to find the fewest rules that keep those payments successful. All transfers still run. This local LiteSVM model cannot enforce ordering on Solana.</p></>:funding?<><h1>Funding <em>planner</em></h1><p>Find the minimum extra SOL each wallet needs to cover a batch in any order. Edit balances or transfers to recalculate.</p></>:<>
 <h1>Order <em>sensitivity</em></h1>
 <p>Which payments depend on who goes first? Select a recipient to find the fewest adjacent swaps that reverse their outcome.</p>{batch&&<div className="controls"><a className="save" href={fundingURL(batch)}>Plan funding ↗</a><a className="save" href={guardURL(batch)}>Order guard ↗</a></div>}</>}
 {!batch?<p>Invalid batch. <a href="/?orders=lab">Load example ↗</a></p>:<>
 <div className="band">
 <div className="row">{batch.funds.map((v,i)=><span key={i}>Wallet {i+1} {select('Wallet '+(i+1),v,1,15,n=>edit({...batch,funds:batch.funds.map((f,j)=>i===j?n:f)}))}</span>)}</div>
 <table><thead><tr><th>Transfer</th><th>From</th><th>Amount</th><th>Paid / orders</th></tr></thead>
 <tbody>{batch.tx.map(([wallet,amount],i)=>{
 const id='ABCDEF'[i],update=t=>edit({...batch,tx:batch.tx.map((x,j)=>i===j?t:x)})
 return <tr key={id}><td><button aria-pressed={guard?targets.includes(i):i===index} onClick={()=>guard?toggle(i):pick(i)}>{id}</button></td>
 <td><button aria-label={'Switch payer for '+id} onClick={()=>update([1-wallet,amount])}>W{wallet+1} ⇄</button></td>
 <td>{select('Transfer '+id,amount,1,10,n=>update([wallet,n]))}</td>
 <td className="mint">{report?report.payments[i].count+' / '+report.total:'…'}</td></tr>})}</tbody></table>
 <div className="controls">
 {batch.tx.length<6&&<button onClick={()=>edit({...batch,tx:[...batch.tx,[0,2]]})}>+ Transfer</button>}
 {batch.tx.length>2&&<button onClick={()=>edit({...batch,tx:batch.tx.slice(0,-1)})}>Remove last</button>}
 <button onClick={()=>edit(orderSample)}>Reset</button></div>
 <small>Tap W1 or W2 to switch the payer. Each attempt costs 5,000 lamports, including failures.</small></div>
 {error?<p role="alert">Analysis failed. Try resetting the batch.</p>:!report?<p>Enumerating orders…</p>:<>
 {funding&&<Funding key={orderURL(report)} report={report}/>}
 {guard?<Rules report={report} targets={targets}/>:<>
 <div className="row"><h2>Recipient {'ABCDEF'[index]}</h2><span className="mint">{(100*focus.count/report.total).toFixed(1)}% of orders pay</span></div>
 <p role="status">{other?'Minimum change · '+other.swaps+' adjacent swap'+(other.swaps===1?'':'s'):'Same result across all '+report.total+' orders.'}</p>
 <div className="grid">{[report.baseline,other].filter(Boolean).map((r,k)=><div className="band" key={r.order}>
 <small>{k?'Closest reversal':'Listed order'} · {r.paid} SOL paid</small>
 <h2 style={{marginTop:12}}>{r.order.split('').join(' → ')}</h2>
 {r.order.split('').map(l=>{const j='ABCDEF'.indexOf(l);return <div className="row" key={l} style={{padding:'6px 0',color:j===index?'white':undefined}}><span>{l} · {batch.tx[j][1]} SOL</span><span className={r.amounts[j]?'mint':'rose'}>{r.amounts[j]?'Paid':'Failed'}</span></div>})}
 </div>)}</div>
 <p>{report.total} orders · {report.outcomes} distinct final states. Each ordering counts once. These are local LiteSVM scenarios, not predictions of Solana transaction priority.</p>
 </>}
 <div className="controls"><button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);note(true)}catch{note('manual')}}}>{copied==='manual'?'Copy the address bar':copied?'Link copied':'Copy batch link'}</button>
 <a className="save" download="hilbert-orders.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify(report,null,2))}>Export all orders ↓</a></div>
 {guard?<details><summary>How rules are chosen</summary><p>We test pairs of transfers against every modeled order. Starting with zero rules, we add constraints until at least one order remains and none fail the selected payments. The results describe local simulations only.</p></details>:<details><summary>How distance is measured</summary><p>Each adjacent swap moves one transfer past one neighbor. We count reversed pairs relative to the listed order and choose the lowest count that flips the selected payment. Alphabetical order resolves ties.</p><small>Unreduced graph root · SHA-256</small><code>{report.root}</code></details>}
 </>}</>}
 </main>
}
const fundingQuery=new URLSearchParams(location.search).get('funding')
const guardQuery=new URLSearchParams(location.search).get("guard")
const requestedOrders=guardQuery??fundingQuery??new URLSearchParams(location.search).get("orders")
createRoot(document.getElementById('root')).render(requestedOrders!==null?<OrderLab value={requestedOrders} funding={guardQuery===null&&fundingQuery!==null} guard={guardQuery!==null}/>:['merkle','verify'].includes(new URLSearchParams(location.search).get('proof'))?<Proof/>:<App/>)
