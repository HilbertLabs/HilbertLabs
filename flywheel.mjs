export const mint='PNqkuM4Jfapci6AE2x3uwezbotgfG9HJU4rAcryGsvm'
export const routes=['ABCD','ABDC','BACD','BADC']
export function daily(owner,day,index){
 let seed=2166136261
 for(const c of owner+day)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
 const order=routes[(seed+index)%4]
 const fault=(seed>>>(3+index*4))%3
 return {order,fault,id:day+'/'+index}
}
export function candidate(proof,fault){
 const copy=structuredClone(proof)
 if(fault)copy.leaf.balances[fault-1]++
 return copy
}
export function award(log,id,guess,answer){
 if(guess!==answer||Object.hasOwn(log,id))return log
 return {...log,[id]:true}
}
