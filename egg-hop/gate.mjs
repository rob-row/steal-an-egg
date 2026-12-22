// The quota applies within this browser profile, across reopenings and tabs.
// A server may still impose a longer wait, regardless of the local count.
const key='egg-list-gate-v1';
const span=61_000;
export function createGate(store,clock=Date.now){
  let saved={};
  function read(){
    const t=clock();
    try{saved=JSON.parse(store.getItem(key))||saved}catch{}
    const times=Array.isArray(saved.times)?saved.times.filter(v=>Number.isFinite(v)&&v>t-span&&v<=t):[];
    return {times,until:Math.max(Number(saved.until)||0,times.length>=3?times[0]+span:0)};
  }
  function write(x){
    saved=x;
    try{store.setItem(key,JSON.stringify(x))}catch{}
  }
  return {
    left(){return Math.max(0,read().until-clock())},
    reserve(){
      const entry=read();
      if(entry.until>clock())return false;
      entry.times.push(clock());write(entry);return true;
    },
    hold(ms){
      const e=read();
      if(ms>0)write({...e,until:Math.max(e.until,clock()+ms)});
    }
  };
}
export function exclusive(work){
  return globalThis.navigator?.locks?.request?navigator.locks.request('egg-hop-read-v1',work):work();
}
