import React,{useState,useEffect} from 'react'
import {ReactFlow,Background,Controls,Handle,Position} from '@xyflow/react'
import {Download,RotateCcw,ArrowRight} from 'lucide-react'
import {Branch as GitBranch,Verify as ShieldCheck} from './Marks.jsx'
import {explore,verify} from './engine.mjs'
import './explorer.css'
const abc='ABCDEF',sol=n=>+(n/1e9).toFixed(9)
const initial={funds:[10,6],tx:[[0,7],[0,5],[1,3],[1,2]],reduce:true}
function State({data:{n,current,choose}}){
 return <button className={'vertex '+(current?'current':'')} onClick={()=>choose(n.id)}>
 <Handle type="target" position={Position.Left}/>
 <b>{n.edges.length?'State':'Outcome'} {n.id}</b>
 <span>{sol(n.balances[0])} · {sol(n.balances[1])} SOL</span>
 <code>{n.hash.slice(0,12)}…</code>
 <Handle type="source" position={Position.Right}/>
 </button>
}
const types={state:State}
function Graph({r,focus,choose}){
 const n=r.nodes[focus],parents=r.nodes.filter(p=>p.edges.some(e=>e.to===focus)),children=n.edges.map(e=>r.nodes[e.to])
 const groups=[parents,[n],children],nodes=[],edges=[]
 groups.forEach((g,x)=>g.forEach((s,i)=>{
 nodes.push({id:String(s.id),type:'state',position:{x:x*254,y:(i-(g.length-1)/2)*104},data:{n:s,current:s.id===focus,choose}})
 s.edges.filter(e=>e.to===focus||s.id===focus).forEach(e=>edges.push({id:s.id+'-'+e.to,source:String(s.id),target:String(e.to),label:abc[e.i]+(e.ok?' ✓':' ×'),labelStyle:{fill:'#fff',fontWeight:700},labelBgStyle:{fill:'#282937'},animated:e.ok,style:{stroke:e.ok?'#ff418e':'#a48bff',strokeWidth:2}}))
 }))
 return <div className="graph"><ReactFlow key={r.root+focus} colorMode="dark" nodes={nodes} edges={edges} nodeTypes={types} nodesConnectable={false} nodesDraggable={false} fitView fitViewOptions={{padding:.12,maxZoom:1.1}} minZoom={.2} zoomOnScroll={false} preventScrolling={false}><Background color="#414351" gap={18}/><Controls showInteractive={false}/></ReactFlow></div>
}
export default function Explorer({onRoot,report}){
 const [batch,set]=useState(initial),[r,save]=useState(null),[focus,choose]=useState(0),[msg,status]=useState(''),[error,fail]=useState(false)
 useEffect(()=>{let active=true;status('');fail(false);choose(0)
 explore(batch).then(d=>{if(active)save(d)}).catch(()=>{if(active)fail(true)})
 return()=>{active=false}},[batch])
 function change(fields){save(null);set({...batch,...fields})}
 function update(i,j,v){change({tx:batch.tx.map((t,k)=>i===k?t.map((a,l)=>l===j?v:a):t)})}
 async function check(file){
 try{
 if(file?.size>2000000)throw Error()
 const obj=file?JSON.parse(await file.text()):r
 status(await verify(obj,r.root)?'Verified · matches the active batch':'Mismatch · check the batch or file')
 }catch{status('Invalid receipt · select a Hilbert Labs JSON file under 2 MB')}
 }
 useEffect(()=>{onRoot(r?.root||null)},[r,onRoot])
 useEffect(()=>{report(r?{...r.input,totalOrders:r.total,explored:r.total/r.weight,states:r.nodes.length,entropy:r.entropy,outcomes:r.outcomes.map(o=>({...o,balancesLamports:r.nodes[o.id].balances}))}:null)},[r,report])
 const n=r?.nodes[focus]
 return <div id="engine">
 <div className="cap"><GitBranch/>Solana state transitions <button onClick={()=>set({...initial})}><RotateCcw/>Reset</button></div>
 <h2>Execution state graph</h2>
 <p>Change the batch to explore every ordering. Each transfer has its own recipient. Amounts are in SOL.</p>
 <div className="workbench">
 <div className="config">
 {batch.funds.map((v,i)=><label key={i}>Wallet {i+1}<b>{v} SOL</b><input type="range" min="1" max="15" value={v} onChange={e=>change({funds:batch.funds.map((a,k)=>k===i?+e.target.value:a)})}/></label>)}
 {batch.tx.map(([s,a],i)=><div className="instruction" key={i}><b>{abc[i]}</b><select aria-label={'Sender '+abc[i]} value={s} onChange={e=>update(i,0,+e.target.value)}><option value="0">Wallet 1</option><option value="1">Wallet 2</option></select><ArrowRight/><select aria-label={'Amount '+abc[i]} value={a} onChange={e=>update(i,1,+e.target.value)}>{Array.from({length:10},(_,j)=><option key={j} value={j+1}>{j+1} SOL</option>)}</select></div>)}
 <div className="edit"><button disabled={batch.tx.length===6} onClick={()=>change({tx:[...batch.tx,[batch.tx.length%2,2]]})}>+ Transfer</button><button disabled={batch.tx.length===2} onClick={()=>change({tx:batch.tx.slice(0,-1)})}>− Remove</button></div>
 <label className="toggle"><input type="checkbox" checked={batch.reduce} onChange={e=>change({reduce:e.target.checked})}/>Partial order reduction</label>
 <small>Different wallets use disjoint accounts. Keep each wallet’s order and count equivalent interleavings once.</small>
 </div>
 <div className="viewer">
 {error?<p>Hashing failed. Open this page over HTTPS.</p>:!n?'Computing…':<>
 <div className="metrics">{[[r.total,'Orders'],[r.total/r.weight,'Explored'],[r.nodes.length,'States'],[r.entropy.toFixed(3),'Entropy · bits']].map(([v,k])=><div key={k}><b>{v}</b>{k}</div>)}</div>
 <div className="summary">{r.total-r.total/r.weight} orders skipped · {r.weight}× weight per explored order</div>
 <div className="cap">DAG navigator<select aria-label="Inspect state" value={focus} onChange={e=>choose(+e.target.value)}>{r.nodes.map(m=><option key={m.id} value={m.id}>State {m.id} · step {m.depth}</option>)}</select></div>
 <Graph r={r} focus={focus} choose={choose}/>
 <small>Local view · Select a parent or child to move through the graph. ✓ sent, × failed. Balances show Wallet 1 then Wallet 2.</small>
 <div className="readout"><b>State {n.id}</b> · {n.count} explored prefixes · {n.depth*5000} lamports in fees
 <div>{batch.tx.map((_,i)=>abc[i]+' '+(n.mask&(1<<i)?sol(n.balances[2+i])+' SOL':'pending')).join('  /  ')}</div>
 <code>{n.hash}</code></div>
 </>}
 </div></div>
 {r&&<div key={r.root} className="details"><div><h3>Shannon entropy · {r.entropy.toFixed(3)} bits</h3><p>Shannon entropy of final balances across {r.total} equally likely orders. Select an outcome to inspect it.</p>
 <div className="odds">{r.outcomes.map(o=><button key={o.id} onClick={()=>{choose(o.id);document.querySelector('#engine .graph').scrollIntoView({block:'center'})}}><span>State {o.id}</span><span className="meter"><span style={{width:o.p*100+'%'}}/></span>{o.orders}/{r.total} · {+(100*o.p).toFixed(2)}%</button>)}</div></div>
 <div><h3>Merkle DAG commitment</h3><p>Each state commits to its balances, processed transfers and child hashes. Verify a receipt against this batch’s root.</p><code>{r.root}</code><a href="#desk" style={{marginTop:12,color:"#ff71ae"}}>Open settlement desk ↑</a>
 <div className="edit"><a download="hilbert-labs-dag.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify(r))}><Download/>Export</a><button onClick={()=>check()}><ShieldCheck/>Verify</button><label className="upload">Check file<input aria-label="Check receipt file" type="file" accept=".json" onChange={e=>{if(e.target.files[0])check(e.target.files[0]);e.target.value=''}}/></label></div><output>{msg}</output></div></div>}
 <small>Local simulation using 900 recorded LiteSVM transfer transitions. Each transaction costs 5,000 lamports, including failures. The root is a local integrity check. Use Anchor above to publish a snapshot of this root.</small>
 </div>
}
