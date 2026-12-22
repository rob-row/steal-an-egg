import {createGate,exclusive} from './gate.mjs';
export const personal=false;
const endpoint='https://egg-hop-free.rob-row.workers.dev/api/servers';
const gate=createGate({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
export const waitFor=()=>gate.left();
export async function query(filter,mode){
  return exclusive(async()=>{
    if(!gate.reserve())return {wait:gate.left()};
    gate.hold(10000);
    // Cross-origin simple GET on Pages avoids a separate OPTIONS request.
    const local=endpoint.startsWith('/');
    const peek=mode==='cache';
    const headers=local&&peek?{'X-Egg-Cache':'only'}:{};
    const r=await fetch(endpoint+(!local&&peek?'?cache=only':''),{headers,referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(14000)});
    if(!r.ok){
      const busy=r.status===429||r.status===503;
      if(busy)gate.hold(Math.max(60000,(Number(r.headers.get('retry-after'))||0)*1000));
      throw Error(busy?'busy':'network');
    }
    const result=await r.json();
    if(result.saving)gate.hold(120_000);
    return result;
  });
}
