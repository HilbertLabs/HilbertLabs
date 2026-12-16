import React,{useState,useEffect} from 'react'
import {ArrowUpRight,Plus,Trash2} from 'lucide-react'
import {Account as Wallet,Verify as ShieldCheck} from './Marks.jsx'
import {prepare,inspect} from './chain.mjs'
import './desk.css'
const fmt=x=>x==null?'—':(x/1e9).toFixed(9).replace(/\.?0+$/,'')+' SOL'
const short=s=>s.slice(0,5)+'…'+s.slice(-5)
async function rpc(op,id=''){
 const r=op==='fee'?await fetch('/api/chain?op=fee',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})}):await fetch('/api/chain?op='+op+'&id='+encodeURIComponent(id),{cache:'no-store'})
 if(!r.ok)throw Error('Mainnet RPC unavailable. Check your input or retry shortly.')
 return (await r.json()).result
}
export default function Desk({root,session,openWallet}){
 const [mode,tab]=useState(0),[rows,edit]=useState([['','']]),[digest,hash]=useState(''),[file,label]=useState(''),[sig,sign]=useState(''),[record,read]=useState(null),[review,preview]=useState(null),[msg,tell]=useState(''),[busy,wait]=useState(false),[slot,setSlot]=useState(null)
 useEffect(()=>{let active=true;const sync=()=>rpc('slot').then(x=>{if(active)setSlot(x)}).catch(()=>{if(active)setSlot(null)});sync();const t=setInterval(sync,30000);return()=>{active=false;clearInterval(t)}},[])
 useEffect(()=>{function anchor(e){if(!busy&&/^[a-f0-9]{64}$/.test(e.detail)){clear();tab(1);hash(e.detail);label("Matrix output snapshot")}}window.addEventListener("compute-digest",anchor);return()=>window.removeEventListener("compute-digest",anchor)},[busy])
 function clear(){tell('');preview(null);read(null)}
 function change(i,k,value){clear();edit(rows.map((row,j)=>i===j?row.map((a,b)=>k===b?value:a):row))}
 async function work(fn){wait(true);tell('');try{await fn()}catch(e){tell(e.message||'Action cancelled.')}finally{wait(false)}}
 async function fingerprint(f){
 if(!f)return
 clear();hash('');label('')
 if(f.size>64*1024*1024)throw Error('Choose a file up to 64 MB.')
 const bytes=await crypto.subtle.digest('SHA-256',await f.arrayBuffer())
 hash(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join(''));label(f.name)
 }
 useEffect(()=>{preview(null);tell('')},[session])
 async function stage(){
 if(!session)return openWallet()
 const {wallet,payer}=session
 if(wallet.publicKey?.toBase58()!==payer)throw Error('Wallet changed. Reconnect before reviewing.')
 const {blockhash}= (await rpc('block')).value
 const {tx,total}=prepare(payer,blockhash,mode===0?rows:[],mode===1?digest:'')
 const [balance,fee]=await Promise.all([rpc('balance',payer),rpc('fee',tx.serializeMessage().toString('base64'))])
 if(fee.value==null)throw Error('Fee estimate expired. Review again.')
 if(balance.value<total+fee.value)throw Error('Insufficient SOL including fees.')
 preview({wallet,payer,tx,total,fee:fee.value,created:Date.now()})
 }
 async function send(){
 const v=review;preview(null)
 if(v.wallet!==session?.wallet||v.payer!==session?.payer||Date.now()-v.created>45000||v.wallet.publicKey?.toBase58()!==v.payer)throw Error('Review again to refresh your wallet and blockhash.')
 const out=await v.wallet.signAndSendTransaction(v.tx)
 const id=typeof out==='string'?out:out.signature
 sign(id);tab(2);read(null);edit([['','']]);if(mode===0){hash('');label('')}
 tell('Submitted. Keep the signature and check finality below.')
 }
 return <div id="desk">
 <div className="network"><button onClick={openWallet}>{session?session.name+' · '+short(session.payer):'Solana mainnet'}</button><span>{slot?'Finalized slot '+slot.toLocaleString():'Slot unavailable'}</span></div>
 <fieldset disabled={busy}>
 <div className="tabs">{['Batch pay','Anchor','Finality'].map((s,i)=><button key={s} aria-pressed={mode===i} onClick={()=>{clear();tab(i)}}>{s}</button>)}</div>
 {mode===0?<><h2>Atomic SOL settlement</h2><p>Send native SOL in one atomic transaction. All transfers succeed together or revert together. Fees can still apply.</p>
 {rows.map(([a,b],i)=><div className="payrow" key={i}><input aria-label={'Recipient '+(i+1)} placeholder={'Wallet address '+(i+1)} value={a} onChange={e=>change(i,0,e.target.value.trim())}/><input inputMode="decimal" aria-label={'SOL amount '+(i+1)} placeholder="SOL" value={b} onChange={e=>change(i,1,e.target.value)}/>{rows.length>1&&<button aria-label="Remove recipient" onClick={()=>{clear();edit(rows.filter((_,j)=>i!==j))}}><Trash2/></button>}</div>)}
 {rows.length<6&&<button className="add" onClick={()=>{clear();edit([...rows,['','']])}}><Plus/>Add recipient</button>}</>:<>
 <h2>{mode===1?'On-chain hash commitment':'Transaction finality inspector'}</h2>
 {mode===1?<p>Write a public memo with your wallet. Only the digest goes on-chain. A match confirms a recorded hash, not ownership or correct execution.</p>:<><input aria-label="Transaction signature" placeholder="Mainnet transaction signature" value={sig} onChange={e=>{clear();sign(e.target.value.trim())}}/><p>Optionally match a file or state root against a Hilbert Labs memo.</p></>}
 <div className="sources"><button disabled={!root} onClick={()=>{clear();hash(root);label('State root snapshot')}}>Use lab root</button><label>Choose file<input type="file" onChange={e=>{const f=e.target.files[0];e.target.value='';work(()=>fingerprint(f))}}/></label>{digest&&<button onClick={()=>{clear();hash('');label('')}}>Clear</button>}</div>
 {digest&&<div className="digest">{file}<code>{digest}</code>{file==='State root snapshot'&&root!==digest&&'Lab changed. Select the root again.'}</div>}
 </>}
 {mode===2?<button className="primary" disabled={!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(sig)} onClick={()=>work(async()=>{read(null);read(inspect(await rpc('tx',sig),sig,digest))})}><ShieldCheck/>Check finality</button>:review?<div className="review">
 <b>Mainnet · {review.payer}</b>
 {mode===0&&rows.map(([a,b])=><div key={a}>{a} → {b} SOL</div>)}
 <p>Transfer {fmt(review.total)} · Estimated fee {fmt(review.fee)}</p>
 <button className="primary" onClick={()=>work(send)}>Approve in wallet</button> <button onClick={clear}>Cancel</button>
 </div>:<button className="primary" disabled={!!session&&(mode===1?!digest:rows.some(row=>row.some(s=>!s)))} onClick={()=>work(stage)}><Wallet/>{session?'Review transaction':'Connect wallet'}</button>}
 {mode===2&&sig.length>=80&&<a className="add" target="_blank" rel="noreferrer" href={'https://explorer.solana.com/tx/'+encodeURIComponent(sig)}>Explorer <ArrowUpRight/></a>}
 {record&&<div className="review"><b>Finalized · {record.success?'Success':'Failed'} · Slot {record.slot}</b><div>Fee payer {short(record.signer)} · Fee {fmt(record.fee)} · {record.compute??'—'} CU</div><div>{record.programs.join(' → ')}</div>{record.digest&&<strong>{record.matched?'Digest matches':'No matching successful memo'}</strong>}<a download="solana-receipt.json" href={'data:application/json,'+encodeURIComponent(JSON.stringify(record,null,2))}>Export receipt ↓</a></div>}
 </fieldset><output aria-live="polite">{busy?'Working…':msg}</output></div>
}
