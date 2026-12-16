import {multiply,verify,digest,P} from './matrix.mjs'
self.onmessage=async ({data:{a,b,c,n,rounds,fault}})=>{
 try{
 const start=performance.now()
 if(!c){
 const result=multiply(a,b,n,rows=>postMessage({rows}))
 postMessage({result,ms:performance.now()-start},[result.buffer])
 }else{
 if(fault)c[0]=(c[0]+1)%P
 const check=verify(a,b,c,n,rounds)
 const ms=performance.now()-start
 postMessage({check,ms,hash:await digest(c)})
 }
 }catch(e){postMessage({error:e.message})}
}
