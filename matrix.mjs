export const P=65521
export function inputs(n,seed){
 let x=seed>>>0
 function matrix(){
  const m=new Uint16Array(n*n)
  for(let i=0;i<m.length;i++){
   x=(Math.imul(1664525,x)+1013904223)>>>0
   m[i]=(x>>>8)%P
  }
  return m
 }
 return [matrix(),matrix()]
}
// Each inner product is at most 1024 * 65520², exact in binary64.
export function multiply(a,b,n,progress=()=>{}){
 const out=new Uint16Array(a.length),row=new Float64Array(n)
 for(let i=0;i<a.length;i+=n){
  row.fill(0)
  for(let k=0;k<n;k++){
   const v=a[i+k],offset=k*n
   for(let j=0;j<n;j++)row[j]+=v*b[offset+j]
  }
  for(let j=0;j<n;j++)out[i+j]=row[j]%P
  if((i/n)%16===15||i+n===a.length)progress(i/n+1)
 }
 return out
}
function project(m,v){
 const n=v.length,out=new Uint16Array(n)
 for(let i=0;i<n;i++){
  let sum=0
  for(let j=0;j<n;j++)sum+=m[i*n+j]*v[j]
  out[i]=sum%P
 }
 return out
}
export function verify(a,b,c,n,rounds){
 const v=new Uint8Array(n)
 for(let k=0;k<=rounds;k++){
  if(!k)v.fill(1)
  else{crypto.getRandomValues(v);for(let j=0;j<n;j++)v[j]&=1}
  const left=project(a,project(b,v)),right=project(c,v)
  for(let i=0;i<n;i++)if(left[i]!==right[i])return {pass:false,round:k,row:i,expected:left[i],actual:right[i]}
 }
 return {pass:true,rounds}
}
export async function digest(c){
 const bytes=new DataView(new ArrayBuffer(c.length*2))
 for(let i=0;i<c.length;i++)bytes.setUint16(i*2,c[i],true)
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
}
