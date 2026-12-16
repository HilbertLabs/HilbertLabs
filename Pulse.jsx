import React,{useState,useEffect} from 'react'
import {ArrowUpRight} from 'lucide-react'
import {Trace as Activity} from './Marks.jsx'
import './pulse.css'
const num=x=>Math.round(x).toLocaleString('en-US')
export default function Pulse({provider,report}){
 const [sample,set]=useState(null),[failed,fail]=useState(false),[now,tick]=useState(Date.now())
 useEffect(()=>{
  let active=true,timer
  const poll=async()=>{
   try{
    const res=await fetch('/api/pulse?provider='+provider,{signal:AbortSignal.timeout(24000)})
    if(!res.ok)throw Error()
    const data=await res.json()
    if(active){set(data);fail(false)}
   }catch{if(active)fail(true)}
   if(active)timer=setTimeout(poll,15000)
  }
  poll()
  const clock=setInterval(()=>tick(Date.now()),5000)
  return()=>{active=false;clearTimeout(timer);clearInterval(clock)}
 },[])
 const b=sample?.block,h=sample?.history||[],s=h[0]
 const stale=failed||sample&&(now-sample.at>45000||(b&&now-b.time*1000>90000))
 useEffect(()=>{
  const block=b?{slot:b.slot,cu:b.cu,failedCU:b.failedCU,p95:b.p95,peak:b.peak,measured:b.measured}:null
  report(!sample||stale?null:{provider,block,network:s})
 },[sample,!!stale,provider,report])
 const metrics=[...(b?[[num(b.cu),'Block CU'],[num(b.p95),'P95 CU / tx'],[b.cu?(100*b.failedCU/b.cu).toFixed(2)+'%':'—','CU on failed tx']]:[]),...(s?[[num(s.tps),'Non-vote TPS'],[s.ms.toFixed(1)+' ms','Mean slot']]:[])]
 const bars=b?.bins||h.slice().reverse().map(x=>[x.tps,0])
 const max=Math.max(1,...bars.map(([x,y])=>x+y))
 return <div id="pulse">
 <div className="pulseHead"><Activity/> Solana · Block telemetry <span>{!sample?(failed?'Unavailable':'Connecting'):stale?'Stale snapshot':b?'Finalized · '+num(b.slot):'Performance samples'}</span></div>
 {sample?<><div className="pulseValues">{metrics.map(([value,key])=><div key={key}><b>{value}</b>{key}</div>)}</div>
 <div className="pulseBars" role="img" aria-label={b?'Compute units in transaction order, pink shows failed transactions':'Non-vote transactions per second, oldest to newest'}>
 {bars.map(([good,bad],i)=><div key={i} title={b?num(good)+' successful CU · '+num(bad)+' failed CU':num(good)+' TPS'}><i style={{height:100*good/max+'%'}}/><i style={{height:100*bad/max+'%'}}/></div>)}</div>
 <div className="pulseBottom"><span>{b?'CU by transaction order · '+num(b.measured)+'/'+num(b.transactions)+' measured · Pink = failed':'Non-vote TPS · '+h.length+' samples'}</span>
 {b&&<a href={'https://explorer.solana.com/tx/'+b.signature} target="_blank" rel="noopener noreferrer">Peak transaction · {num(b.peak)} CU <ArrowUpRight/></a>}</div>
 <small>{s?'Rates over '+s.secs+'s ending at slot '+num(s.slot)+' · ':''}Refresh every 15s{!b?' · Block breakdown unavailable':''}</small></>:<small>{failed?'RPC unavailable. Retrying automatically.':'Reading finalized block and network samples…'}</small>}
 </div>
}
