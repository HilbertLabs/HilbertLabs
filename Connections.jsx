import React,{useState,useEffect,useRef} from 'react'
import {Check,RefreshCw,X,ArrowUpRight} from 'lucide-react'
import {Account as Wallet} from './Marks.jsx'
import icons from './logos.json'
import './connections.css'
const providers={solana:'Solana RPC',publicnode:'PublicNode',tatum:'Tatum'}
export function Routes({provider,select}){
 const [data,update]=useState(null),[loading,set]=useState(false)
 const inflight=useRef(false)
 async function refresh(){
  if(inflight.current)return
  inflight.current=true;set(true)
  try{
   const r=await fetch('/api/providers',{cache:'no-store',signal:AbortSignal.timeout(8500)})
   const rows=await r.json()
   if(!r.ok||!Array.isArray(rows))throw Error()
   update(rows)
  }catch{update([])}
  finally{inflight.current=false;set(false)}
 }
 useEffect(()=>{refresh();const t=setInterval(refresh,30000);return()=>clearInterval(t)},[])
 return <div id="routes"><div className="routeTitle">Solana API providers<button aria-pressed={provider==='auto'} onClick={()=>select('auto')}>Auto</button><button disabled={loading} aria-label="Refresh provider status" onClick={refresh}><RefreshCw/></button></div>
 <div className="links">{Object.entries(providers).map(([id,name])=>{
 const row=data?.find(x=>x.id===id)
 return <button key={id} aria-pressed={provider===id} onClick={()=>select(id)}><img alt="" src={icons[id]}/><span>{name}<small>{row?.slot?'Slot '+row.slot.toLocaleString():data?'Unavailable':'Checking…'}</small></span><em>{row?.ms!=null?row.ms+' ms':'—'}{provider===id&&<Check/>}</em></button>
 })}</div>
 <small>Telemetry via {providers[provider]||'automatic failover'} · Server-to-RPC slot checks every 30s. Wallet routing stays unchanged.</small></div>
}
const sites={Phantom:'https://phantom.com/download',Solflare:'https://www.solflare.com/download/',Backpack:'https://backpack.app/'}
function injected(name){
 if(name==='Phantom')return window.phantom?.solana||(window.solana?.isPhantom?window.solana:null)
 if(name==='Solflare')return window.solflare||window.solana?.isSolflare&&window.solana
 return window.backpack?.solana||window.backpack||(window.solana?.isBackpack?window.solana:null)
}
export function WalletPicker({session,setSession,close}){
 const [busy,set]=useState(false),[error,tell]=useState('')
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 async function connect(name){
  set(true);tell('')
  try{
   const wallet=injected(name)
   const response=await wallet.connect()
   const payer=(wallet.publicKey||response?.publicKey)?.toBase58()
   if(!payer||!wallet.publicKey)throw Error('No active account. Unlock your wallet and try again.')
   setSession({name,wallet,payer});close()
  }catch(e){tell(e.message||'Connection cancelled.');set(false)}
 }
 async function disconnect(){
  set(true)
  try{await session.wallet.disconnect?.()}finally{setSession(null);close()}
 }
 return <dialog ref={ref} className="picker" onCancel={e=>{e.preventDefault();if(!busy)close()}} aria-label="Solana wallets">
 <button disabled={busy} className="close" onClick={close} aria-label="Close"><X/></button><h2>{session?'Connected wallet':'Connect wallet'}</h2>
 {session?<><p>{session.payer}</p><a className="walletRow" href="#desk" onClick={close}><Wallet/>Open settlement desk<ArrowUpRight/></a><button className="walletRow" onClick={disconnect} disabled={busy}>Disconnect</button></>:<>
 <p>Solana mainnet · Connecting shares your public address. You approve each transaction separately.</p>
 {Object.entries(sites).map(([name,site])=>{
 const wallet=injected(name)
 const logo=<><img alt="" src={icons[name]}/>{name}</>
 return wallet?.connect&&wallet?.signAndSendTransaction?<button className="walletRow" disabled={busy} key={name} onClick={()=>connect(name)}>{logo}<small>Detected</small></button>:<a className="walletRow" key={name} target="_blank" rel="noopener noreferrer" href={site}>{logo}<small>Get wallet ↗</small></a>
 })}
 <p>On mobile, open this page inside your wallet’s browser.</p></>}
 <output aria-live="polite">{busy?'Waiting for wallet…':error}</output></dialog>
}
export function ConnectButton({session,open}){
 return <button className="black connect" onClick={open}>{session?<><img src={icons[session.name]} alt={session.name}/>{session.payer.slice(0,4)}…{session.payer.slice(-4)}</>:<><Wallet/>Connect wallet</>}</button>
}
