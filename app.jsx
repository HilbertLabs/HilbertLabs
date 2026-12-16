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
 <AI graph={graph} matrix={matrix} chain={chain}/></section><Pulse report={setChain} key={provider} provider={provider}/><Routes provider={provider} select={route}/><Compute report={setMatrix}/> <div className="resources"><span>Compute resources</span><div>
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
 <Explorer report={setGraph} onRoot={setRoot}/><div className="stats"><div><b>1,500</b>Scenarios</div><div><b>3,000</b>Branches</div><div><b>6,000</b>Transactions</div><aside>Compare balances, fees and compute usage across recorded LiteSVM transfers.<button onClick={compare}>Compare traces <ArrowRight/></button></aside></div>
 <div id="cases"><div><b>Test vectors</b><h2>Execution presets</h2></div><p>Adjust the wallet balance or transfer amounts to see which payments settle.</p>{scenarios.map((s,i)=><button key={s} onClick={()=>{select(i);expand(true)}}><GitBranch/>{s}<ArrowUpRight/></button>)}</div>
 <footer><span><u/>Hilbert Labs</span><a href="https://x.com/hilbertlabs_sol" target="_blank" rel="noopener noreferrer" aria-label="Hilbert Labs on X">@hilbertlabs_sol</a><button onClick={()=>show(4)}>How it works <ArrowRight/></button></footer></main>
 {modal!==null&&<div className="veil" onClick={()=>show(null)}><article role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Close" onClick={()=>show(null)}><X/></button>
 <h2>{['Fork 01','Fork 02','Compare traces','Presets','How it works'][modal]}</h2>
 {modal===3?scenarios.map((s,i)=><button key={s} className="pick" onClick={()=>select(i)}>{s}<small>{presets[i].join(' / ')} SOL</small><ArrowRight/></button>):modal===4?<><p>Two signed System Program transfers spend from one simulated wallet. Move the sliders to change its starting balance and payment amounts. Drag cards to rearrange the graph.</p><p>Each setting loads two precomputed LiteSVM traces, one for each ordering. Each transfer is a separate transaction. Fees and minimum account balances can affect the result even when the amounts appear to fit.</p><p>Use Compare to inspect balances and export the trace. No wallet, network broadcast or real funds are involved.</p></>:<>
 {run.map((r,k)=>modal===2||modal===k?<div className="trace" key={k}><b>{k?'B → A':'A → B'}</b>{r.steps.map((s,j)=><div key={j}>{(k^j)?'B':'A'} · {s.ok?'Sent':'Failed'}<b>{fmt(s.balance)}</b><small>{s.error||'Success'} · {s.cu} CU</small></div>)}</div>:null)}
 <a className="black" download="hilbert-labs.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify({engine:'LiteSVM',inputsSOL:v,orders:['AB','BA'],runs:run},null,2))}><Download/>Export traces</a></>}
 </article></div>}</>
}
createRoot(document.getElementById('root')).render(<App/>)
