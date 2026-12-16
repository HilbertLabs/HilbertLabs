import assert from 'node:assert/strict'
import {inputs,multiply,verify,digest,P} from './matrix.mjs'
for(const n of [2,9,32,128,256]){
 const [a,b]=inputs(n,42)
 const c=multiply(a,b,n)
 for(const parts of [2,4,8]){
  const joined=new Uint16Array(n*n)
  for(let i=0;i<parts;i++){
   let start=Math.floor(i*n/parts)*n,end=Math.floor((i+1)*n/parts)*n
   joined.set(multiply(a.slice(start,end),b,n),start)
  }
  assert.deepEqual(joined,c)
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  let x=0
  for(let k=0;k<n;k++)x=(x+a[i*n+k]*b[k*n+j])%P
  assert.equal(c[i*n+j],x)
 }
 assert(verify(a,b,c,n,16).pass)
 const hash=await digest(c)
 c[0]=(c[0]+1)%P
 assert(!verify(a,b,c,n,16).pass)
 assert.notEqual(hash,await digest(c))
}
console.log('Matrix products, partition parity, Freivalds and corruption detection passed')
