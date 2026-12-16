import React,{useState,useRef} from 'react'
import {script,endpoints} from './analysis.mjs'
import {ArrowUpRight,X,Copy,Download} from 'lucide-react'
import icons from './ai-icons.json'
const docs=[
 ['gemini','Gemini','Google','https://ai.google.dev/gemini-api/docs'],
 ['codex','Codex SDK','OpenAI','https://developers.openai.com/codex/sdk/'],
 ['claude','Claude','Anthropic','https://platform.claude.com/docs/en/api/overview'],
 ['deepseek','DeepSeek','DeepSeek','https://api-docs.deepseek.com/'],
 ['mistral','Mistral','Mistral AI','https://docs.mistral.ai/'],
 ['groq','Groq','GroqCloud','https://console.groq.com/docs/overview'],
 ['cerebras','Cerebras','Cerebras Inference','https://inference-docs.cerebras.ai/'],
 ['huggingface','Hugging Face','Inference Providers','https://huggingface.co/docs/inference-providers/index']
]
const tasks={
 graph:'Explain the simulated outcome probabilities, entropy in bits and orders skipped by partial order reduction. Identify a useful next test. Wallet indices are zero-based. Transfers are [wallet index, SOL].',
 matrix:'Compare baseline and parallel wall clock timings. Compute speedup. Explain verification results, fault injection and worker imbalance. Do not generalize from a single run.',
 chain:'Analyze compute concentration, failed CU share and non-vote TPS. Separate block metrics from the network sample. Do not extrapolate to the whole network.'
}
export default function AI({graph,matrix,chain}){
 const [selected,pick]=useState(0),[kind,choose]=useState('graph'),[copied,note]=useState(''),[snapshot,freeze]=useState({})
 const [preview,show]=useState(null)
 const dialog=useRef(null)
 const [id,name,brand,url]=docs[selected],data=snapshot[kind]
 const prompt=data?'Analyze this Hilbert Labs snapshot. '+tasks[kind]+' Use only the supplied data and state any limitations.\n'+JSON.stringify(data,null,2):''
 function open(i){
  show(null);pick(i);note('');freeze({graph,matrix,chain})
  if(!{graph,matrix,chain}[kind])choose(matrix?'matrix':graph?'graph':'chain')
  dialog.current.showModal()
 }
 const logo=key=><img src={icons[key]||'/huggingface.svg'} alt=""/>
 return <div id="ai">
 <div className="aihead">AI analysis <span>{docs[preview??selected][1]} <ArrowUpRight size={13}/></span></div>
 <div className="providers" role="group" aria-label="Choose an AI provider" onMouseLeave={()=>show(null)}>{docs.map(([key,title],i)=><button key={key} aria-label={title} title={title} aria-haspopup="dialog" aria-pressed={selected===i} onMouseEnter={()=>show(i)} onFocus={()=>show(i)} onBlur={()=>show(null)} onClick={()=>open(i)}>{logo(key)}</button>)}</div>
 <dialog ref={dialog} className="picker analyst" aria-label="AI analysis">
 <button className="close" aria-label="Close" onClick={()=>dialog.current.close()}><X/></button>
 <h2>{logo(id)}{name}</h2>
 <div className="sourcesAI">{[['graph','State graph'],['matrix','Matrix run'],['chain','Solana']].map(([k,t])=><button key={k} aria-pressed={kind===k} onClick={()=>{choose(k);note('')}}>{t}</button>)}</div>
 {data?<><p>Snapshot captured when opened. Review the data before sharing.</p>
 <textarea readOnly aria-label="Analysis prompt" value={prompt} onFocus={e=>e.target.select()}/>
 <div className="exportAI"><button onClick={async()=>{try{await navigator.clipboard.writeText(prompt);note('Copied')}catch{note('Select the text to copy')}}}><Copy/>{copied||'Copy prompt'}</button>
 <a download={'hilbert-labs-'+id+'.mjs'} href={'data:text/javascript;charset=utf-8,'+encodeURIComponent(script(id,prompt))}><Download/>Get script</a></div>
 <p>{id==='codex'?'Install @openai/codex-sdk and authenticate with Codex.':'Set '+endpoints[id][0]+' and MODEL in your local environment.'} Run with Node.js 20+ to send this snapshot to {brand}. Usage charges may apply.</p>
 <code>node hilbert-labs-{id}.mjs</code></>:<p>{kind==='matrix'?'Run a kernel first.':kind==='chain'?'Waiting for a network sample.':'State graph unavailable.'} <a href={kind==='matrix'?'#compute':kind==='graph'?'#engine':'#pulse'} onClick={()=>dialog.current.close()}>Open source <ArrowUpRight/></a></p>}
 <a className="guide" href={url} target="_blank" rel="noopener noreferrer">{brand} docs <ArrowUpRight/></a>
 </dialog></div>
}
