export const PLACE='107778070777162';
export const MAX_AGE=180_000;
export const PAGE=9;
export const filters=[['1','1人部屋'],['2','2人部屋'],['le2','2人以下'],['le3','3人以下'],['all','すべて']];
export function validId(id){
  return typeof id==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
}
export function validRoom(r){
  return validId(r?.id)&&Number.isInteger(r.playing)&&Number.isInteger(r.maxPlayers)&&
    r.playing>=1 && r.playing<r.maxPlayers && r.maxPlayers<=1000;
}
export function fresh(r,now){
  return validRoom(r)&&Number.isSafeInteger(r.at)&&now>=r.at-5000 && now-r.at<MAX_AGE;
}
export function matches(r,key){
  return key==='all'||r.playing===Number(key)||(key==='le2'&&r.playing<=2)||(key==='le3'&&r.playing<=3);
}
// Quick join always excludes history, even if the tile list shows repeats.
export function soloPool(rooms,history,now){
  const used=new Set(history.map(r=>r.id));
  return rooms.filter(r=>{
    if(!fresh(r,now)||r.playing!==1||used.has(r.id))return false;
    used.add(r.id);
    return true;
  });
}
export function pickSolo(rooms,history,now,random=Math.random){
  const pool=soloPool(rooms,history,now);
  return pool.length?pool[Math.floor(random()*pool.length)]:null;
}
export function joinLink(r,now,device=globalThis.navigator,route='direct'){
  if(!fresh(r,now))return null;
  const ua=device?.userAgent||'';
  const mobile=/Android|iPhone|iPad|iPod/i.test(ua)||(/Macintosh/.test(ua)&&device.maxTouchPoints>1);
  const android=/Android/i.test(ua);
  let prefix=mobile?'roblox://placeId=':'roblox://experiences/start?placeId=';
  if(android&&route==='start')prefix='roblox://experiences/start?placeId=';
  if(android&&route==='web')prefix='https://www.roblox.com/games/start?placeId=';
  return prefix+PLACE+'&gameInstanceId='+r.id;
}
// Different browsers should not all send the first visitor to the same room.
function mix(id,seed){
  let h=seed|0;
  for(let i=0;i<id.length;i++) h=Math.imul(h^id.charCodeAt(i),16777619);
  return h>>>0;
}
export function choose(rooms,now,filter,exclude,seed){
  const list=rooms.filter(r=>fresh(r,now)&&!exclude.has(r.id));
  const counts=Object.fromEntries(filters.map(([k])=>[k,list.filter(r=>matches(r,k)).length]));
  const selected=list.filter(r=>matches(r,filter)).sort((a,b)=>a.playing-b.playing||
    b.at-a.at||mix(a.id,seed)-mix(b.id,seed));
  return {counts,selected};
}
