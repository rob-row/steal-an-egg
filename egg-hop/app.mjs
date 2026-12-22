import {choose,isMobile,joinLink,fresh,matches,PAGE,MAX_AGE,validId,filters,soloPool,pickSolo} from './rules.mjs?v=mobile2';
import {personal,query,waitFor} from './connection.mjs';
const $=id=>document.getElementById(id);
const demo=new URLSearchParams(location.search).has('demo');
const ENTRY='egg-hop-free-v1';
let filter='1',hide=true,seed=crypto.getRandomValues(new Uint32Array(1))[0],log=[];
let data={rows:[],updated:0},page=1,loading=false,lastCheck=0,nextRead=0,skew=0,problem='',toastTimer,tries=0;
let checkFreshnessAt=0;
const now=()=>Date.now()+skew;
const age=r=>Math.max(0,Math.floor((now()-r.at)/1000))+'秒前';
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const btn=(act,label,cls='',disabled=false)=>'<button data-act="'+act+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const stamp=at=>new Date(at).toLocaleTimeString('ja-JP',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
const exact=()=>filter==='1'||filter==='2';
const label=()=>filters.find(([k])=>k===filter)[1];
const currentRows=()=>data.rows.filter(r=>fresh(r,now())&&matches(r,filter));
let decorate;
// Keep tab elements stable during refresh so keyboard focus is never discarded.
$('filters').innerHTML=filters.map(([k,name])=>'<button id="tab-'+k+'" role="tab" aria-controls="result" data-filter="'+k+'">'+(k==='1'?icon('person'):k==='2'?icon('duo'):'')+name+'<small></small></button>').join('');
$('filters').addEventListener('keydown',e=>{
  const i=filters.findIndex(([k])=>k===filter),n=filters.length;
  const to={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
  if(!Number.isInteger(to))return;
  e.preventDefault();select(filters[to][0]);$('tab-'+filter).focus();
});
function notice(t){
  $('toast').hidden=false;$('toast').textContent=t;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3000);
}
function restore(){
  if(demo)return;
  try{
    const value=JSON.parse(localStorage.getItem(ENTRY));
    if(typeof value?.hide==='boolean')hide=value.hide;
    if(Number.isInteger(value?.seed))seed=value.seed;
    if(Array.isArray(value?.log))log=value.log.filter(r=>validId(r?.id)&&Number.isInteger(r.n)&&Number.isSafeInteger(r.at)&&r.at<9e15&&r.at>0).slice(0,500);
  }catch{}
}
function save(){
  if(!demo)try{localStorage.setItem(ENTRY,JSON.stringify({hide,seed,log}))}catch{notice('このブラウザでは履歴を保存できません')}
}
if(!demo)window.addEventListener('storage',e=>{
  if(e.key===ENTRY&&e.newValue){restore();render()}
});
function remember(r,t){
  if(mobile){lastChoice=r;updateRetry()}
  log=[{id:r.id,n:r.playing,at:t,afk:null},...log].slice(0,500);
  save();
}
const mobile=!personal&&!demo&&isMobile();
const modeKey='egg-hop-mobile-mode-v2';
const mode=$('launchMode');
let lastChoice=null;
const roomLink=(r,t)=>joinLink(r,t,navigator,mobile?mode.value:'start');
function updateRetry(){
  if(!mobile)return;
  const link=$('retryLast');
  const r=lastChoice&&data.rows.find(x=>x.id===lastChoice.id);
  const url=r&&roomLink(r,now());
  link.hidden=!url;
  if(!url){link.removeAttribute('href');return}
  link.href=url;
  link.textContent='直前の部屋（'+r.id.slice(0,8)+'）で再試行';
}
if(mobile){
  $('androidHelp').hidden=false;
  try{
    const saved=localStorage.getItem(modeKey);
    if(['direct','start','web'].includes(saved))mode.value=saved;
  }catch{}
  mode.onchange=()=>{
    try{localStorage.setItem(modeKey,mode.value)}catch{}
    render();
  };
  $('retryLast').onclick=e=>{
    const href=e.currentTarget.href;
    updateRetry();
    if(e.currentTarget.hidden||href!==e.currentTarget.href){
      e.preventDefault();notice('この部屋の候補が古くなりました。別の部屋を選んでください。');return;
    }
    openOnMobile(href,e);
  };
}
// Hand off once, synchronously within the user's tap. Keep normal links on desktop.
function openOnMobile(url,event){
  if(!mobile||mode.value==='web')return false;
  event?.preventDefault();
  window.location.href=url;
  return true;
}
function launchRoom(r,t){
  const url=roomLink(r,t);
  if(!url||openOnMobile(url))return;
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.rel='noreferrer';
  anchor.click();
}
const quickMessage=$('quickHint').textContent;
function updateQuick(t){
  const n=soloPool(data.rows,log,t).length;
  const pending=loading||nextRead&&filter==='1';
  $('quickJoin').disabled=!n;
  $('quickCount').textContent=n?'残り '+n+'室':pending?'確認中':'残り 0室';
  const hint=n?quickMessage:pending?'1人サーバーを探しています…':
    demo?'体験用の候補を使い切りました。':'未参加の1人部屋がありません。「更新」で探し直せます。';
  if($('quickHint').textContent!==hint)$('quickHint').textContent=hint;
}
if(demo)$('quickJoin').querySelector('span').textContent='ランダム参加を試す';
$('quickJoin').onclick=()=>{
  // Pick at click time, across all pages, without waiting for any requests.
  const t=now(),r=pickSolo(data.rows,log,t);
  if(!r){render();return}
  remember(r,t);
  if(!demo)launchRoom(r,t);
  render();
  notice('選択した部屋　'+(demo?'D'+String(r.pos).padStart(3,'0'):r.id.slice(0,8)));
};
function card(r,i){
  const link=roomLink(r,now()),seen=log.some(x=>x.id===r.id);
  const id=demo?'D'+String(r.pos).padStart(3,'0'):r.id.slice(0,8);
  const num=String((page-1)*PAGE+i+1).padStart(2,'0');
  const copy=demo?'<span class="copy">'+id+'</span>':'<button class="copy" data-copy="'+r.id+'" aria-label="部屋 '+num+' のIDをコピー"><span>'+id+'</span>'+icon('copy')+'</button>';
  const ticks=r.maxPlayers<=12?'<span class="capacity" aria-hidden="true">'+Array.from({length:r.maxPlayers},(_,j)=>'<i'+(j<r.playing?' class="busy"':'')+'></i>').join('')+'</span>':'';
  return '<article class="card"><canvas class="planet" width="168" height="168" data-key="'+id+'" aria-hidden="true"></canvas>'+
    '<div class="top"><span class="pos">#'+num+'</span>'+copy+'</div>'+
    '<div class="players"><b>'+r.playing+'</b><span>/ '+r.maxPlayers+' 人</span>'+ticks+'</div>'+
    '<span class="age">'+icon('time')+'<span data-at="'+r.at+'">'+age(r)+'</span></span>'+
    (demo||!link?'<span class="join" aria-disabled="true">デモ</span>':'<a class="join" href="'+link+'" data-join="'+r.id+'" aria-label="部屋 '+num+' に参加">'+(seen?'再参加':'参加')+icon('launch')+'</a>')+'</article>';
}
function status(){
  const wait=Math.max(0,Math.ceil(Math.max(waitFor(),lastCheck+10000-Date.now())/1000));
  $('reload').disabled=demo||loading||!!wait;
  for(const b of $('moreButtons').querySelectorAll('[data-act="more"],[data-act="head"]'))b.disabled=loading||!!wait;
  $('reload').querySelector('span').textContent=loading?'確認中':wait?wait+'秒':'更新';
  const seconds=Math.max(0,Math.ceil((nextRead-Date.now())/1000));
  $('progress').textContent=loading?'取得中…':demo?'サンプル':
    nextRead?'再確認まで '+Math.max(wait,seconds)+' 秒':wait?'更新まで '+wait+' 秒':'';
}
function render(){
  updateRetry();
  const t=now();
  updateQuick(t);
  const excluded=new Set(hide?log.map(r=>r.id):[]);
  const {selected,counts}=choose(data.rows,t,filter,excluded,seed);
  const total=Math.max(1,Math.ceil(selected.length/PAGE));
  page=Math.max(1,Math.min(total,page));
  $('hide').checked=hide;
  $('logCount').textContent=log.length;
  for(const [k] of filters){
    const tab=$('tab-'+k);
    tab.setAttribute('aria-selected',String(filter===k));
    tab.tabIndex=filter===k?0:-1;
    tab.querySelector('small').textContent=!counts[k]&&filter===k&&(loading||nextRead)?'…':counts[k];
  }
  $('result').setAttribute('aria-labelledby','tab-'+filter);
  $('filters').dataset.active=filter;
  const searching=!selected.length&&(loading||nextRead);
  $('title').innerHTML=label()+(searching?'を検索中…':' <span>'+selected.length+' 件</span>');
  const latest=selected.length?Math.max(...selected.map(r=>r.at)):0;
  $('stamp').textContent=latest?'最終取得 '+stamp(latest):'';
  const errors={access:'Roblox側で取得が制限されています。',rate:'Robloxの回数制限により次の更新を待っています。',network:'一覧を更新できませんでした。',position:'検索位置を更新中です。'};
  const alert=problem||errors[data.issue]||(data.saving?'混雑のため、一覧の再取得は2分間隔です。表示中の部屋には参加できます。':'');
  $('warning').textContent=alert;$('warning').hidden=!alert;
  if(selected.length){
    $('grid').innerHTML=selected.slice((page-1)*PAGE,page*PAGE).map(card).join('');
    decorate?.();
  }else{
    const hidden=hide&&currentRows().some(r=>excluded.has(r.id));
    const title=hidden?'候補はすべて履歴にあります':searching?'新しい候補を確認しています':data.updated&&t-data.updated>=MAX_AGE?'候補の有効期限が切れました':'現在の一覧に該当する部屋がありません';
    const message=hidden?'「履歴を除外」をオフにすると再表示できます。':searching?'ほかの人数のタブも選べます。':alert?'有効な候補を取得できていません。':'「更新」を押すか、ほかの人数を選んでください。';
    const action=hidden?btn('unhide','履歴も表示'):counts['1']&&filter!=='1'?btn('solo','1人の候補を見る'):counts['2']?btn('duo','2人の候補を見る'):'';
    $('grid').innerHTML='<div class="empty">'+icon('globe')+'<h3>'+title+'</h3><p>'+message+'</p>'+action+'</div>';
  }
  $('pages').innerHTML=total>1?btn('prev',icon('right'),'prev',page===1)+'<input id="page" type="number" min="1" max="'+total+'" value="'+page+'" aria-label="ページ"> / '+total+btn('next',icon('right'),'',page===total):'';
  $('moreButtons').innerHTML=(nextRead?btn('stop','自動確認を停止'):'')+(personal&&!demo?btn('head','先頭から')+(data.more?btn('more','次の100件'):''):'');
  status();
}
const snapshotKey='egg-hop-snapshot-v1';
function restoreList(){
  try{
    const x=JSON.parse(localStorage.getItem(snapshotKey));
    if(!x||!Number.isSafeInteger(x.saved)||!Array.isArray(x.rows)||Date.now()<x.saved||Date.now()-x.saved>=180000)return;
    skew=x.at-x.saved;
    if(!Number.isFinite(skew)||!Number.isSafeInteger(x.updated)){skew=0;return}
    data={rows:x.rows.filter(r=>fresh(r,now())),updated:x.updated,more:!!x.more};
  }catch{}
}
function planCheck(late=false){
  checkFreshnessAt=0;
  if(demo||personal||!exact())return;
  const rows=currentRows();
  if(!rows.length)return;
  const remaining=Math.max(...rows.map(r=>r.at))+MAX_AGE-now();
  // Re-read the shared cache before the last matching batch expires.
  // A cache-only request never extends the server's three-minute lease.
  // A quota reset can coincide with the first check. Allow one last cache
  // read before expiry without creating a permanent refresh loop.
  const wait=Math.max(12000,remaining-(late?15000:60000),waitFor()+250);
  if(wait<remaining||!late)checkFreshnessAt=Date.now()+wait;
}
async function load(mode='refresh'){
  if(loading||demo)return;
  const remaining=Math.max(waitFor(),lastCheck+10000-Date.now());
  if(remaining>0){
    if(mode==='cache')checkFreshnessAt=Date.now()+remaining+250;
    else if(exact()&&!currentRows().length)nextRead=Date.now()+remaining+250;
    render();return;
  }
  const requested=filter;
  loading=true;nextRead=0;checkFreshnessAt=0;lastCheck=Date.now();problem='';render();
  try{
      const x=await query(filter,mode);
      if(x.wait){
        restoreList();
        if(exact()&&!currentRows().length)nextRead=Date.now()+x.wait+250;
        return;
      }
      if(!Array.isArray(x.rows)||!Number.isSafeInteger(x.at)||!Number.isSafeInteger(x.updated))throw Error();
      skew=x.at-Date.now();
      data={rows:x.rows.filter(r=>fresh(r,now())),updated:x.updated,issue:x.issue,saving:!!x.saving,more:!!x.more};
      try{localStorage.setItem(snapshotKey,JSON.stringify({rows:data.rows,at:x.at,saved:Date.now(),updated:x.updated,more:!!x.more}))}catch{}
      if((mode!=='cache'||requested!==filter)&&mode!=='next'&&exact()&&!currentRows().length&&
         (!personal||requested!==filter||(filter==='2'&&x.more))&&tries<3&&!['network','access','tab'].includes(x.issue)){
        const delay=Math.max(12000,waitFor()+250,Math.min((Number(x.retry)||0)+1500,310000));
        nextRead=Date.now()+delay;tries++;
      }
      if(mode!=='cache')page=1;
  }catch(e){
    const messages={tab:'Roblox公式の「卵を盗む」ページを開き、もう一度拡張機能を押してください。',access:'Roblox側で取得が制限されています。',rate:'Robloxの取得上限です。しばらくお待ちください。',position:'前回の検索位置が期限切れです。先頭から取得できます。',busy:'共有版が上限または一時停止中です。利用できる場合は個人版からも探せます。'};
    problem=messages[e.message]||'一覧を更新できません。時間をおいて再度お試しください。';
  }
  finally{
    loading=false;
    planCheck(mode==='cache'&&!currentRows().some(r=>now()-r.at<MAX_AGE-60000));
    render();
  }
}
function stats(){
  $('stats').innerHTML=[1,2].map(n=>{
    const sample=log.filter(r=>r.n===n&&typeof r.afk==='boolean'),yes=sample.filter(r=>r.afk).length;
    return '<div>'+n+'人部屋<b>'+(sample.length?Math.round(100*yes/sample.length)+'%':'—')+'　'+yes+' / '+sample.length+'件</b></div>';
  }).join('');
  $('records').innerHTML=log.map((r,i)=>'<div class="record"><span>'+r.n+'人　'+stamp(r.at)+'　'+'<br><small>'+new Date(r.at).toLocaleDateString('ja-JP')+'　'+r.id.slice(0,8)+'</small></span><div class="rec">'+
    ['いた','いなかった','履歴から削除'].map((label,k)=>'<button data-index="'+i+'" data-result="'+k+'" aria-pressed="'+(k<2&&r.afk===(k===0))+'">'+label+'</button>').join('')+'</div>').join('')||'<p>履歴はまだありません。</p>';
  $('clear').hidden=!log.length;
}

function changePage(n){
  if(Number.isFinite(n)){page=Math.trunc(n);render()}
}
function select(key){
  filter=key;page=1;tries=0;nextRead=0;planCheck();render();
  if(exact()&&!currentRows().length)load();
}
$('reload').onclick=()=>{tries=0;load()};
$('hide').onchange=()=>{hide=$('hide').checked;page=1;save();render()};
$('logs').onclick=()=>{stats();$('historyBox').showModal()};
$('close').onclick=()=>$('historyBox').close();
$('clear').onclick=()=>{if(confirm('この端末の参加履歴と放置の記録を削除しますか？')){log=[];lastChoice=null;save();stats();render()}};

document.addEventListener('click',async e=>{
  const b=e.target.closest('button,a');
  if(!b)return;
  const d=b.dataset;
  if(d.join){
    const r=data.rows.find(x=>x.id===d.join);
    const t=now(),url=r&&!demo&&roomLink(r,t);
    if(!url){e.preventDefault();render();notice('候補の有効期限が過ぎました');return}
    remember(r,t);
    openOnMobile(url,e);
    updateQuick(t);
    setTimeout(()=>{render();notice('履歴に追加しました')},120);return;
  }
  if(d.copy){
    try{await navigator.clipboard.writeText(d.copy);notice('IDをコピーしました')}
    catch{prompt('サーバーID',d.copy)}
    return;
  }
  if(d.index!==undefined){
    const r=log[Number(d.index)];
    if(d.result==='2'){
      if(lastChoice?.id===r?.id)lastChoice=null;
      log.splice(Number(d.index),1);
    }
    else r.afk=r.afk===(d.result==='0')?null:d.result==='0';
    save();stats();render();return;
  }

  if(d.filter)return select(d.filter);
  switch(d.act){
    case 'prev':return changePage(page-1);
    case 'next':return changePage(page+1);
    case 'solo':return select('1');
    case 'duo':return select('2');
    case 'unhide':$('hide').click();break;
    case 'stop':nextRead=0;render();break;
    case 'more':tries=0;return load('next');
    case 'head':tries=0;return load('head');
  }
});
$('pages').onchange=e=>{if(e.target.id==='page')changePage(+e.target.value)};
$('pages').onkeydown=e=>{if(e.target.id==='page'&&e.key==='Enter')changePage(+e.target.value)};
let finger;
$('grid').addEventListener('touchstart',e=>{finger=e.touches.length===1?e.touches[0]:null},{passive:true});
$('grid').addEventListener('touchend',e=>{
  if(!finger)return;
  const dx=e.changedTouches[0].clientX-finger.clientX,dy=e.changedTouches[0].clientY-finger.clientY;
  if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*2)changePage(page+Math.sign(-dx));
  finger=null;
},{passive:true});

restore();save();
if(demo){
  $('demoBar').hidden=false;
  if($('demoLink'))$('demoLink').hidden=true;
  const updated=now();
  data={updated,rows:Array.from({length:54},(_,i)=>({pos:i+1,id:crypto.randomUUID(),playing:[1,2,2,3,2,4][i%6],maxPlayers:7,at:updated-1000*Math.floor(i/10)}))};
  render();
}else{
  restoreList();
  planCheck();
  load();
}
function tick(){
  if(document.hidden)return;
  if(nextRead&&Date.now()>=nextRead)load();
  else if(checkFreshnessAt&&Date.now()>=checkFreshnessAt)load('cache');
  const valid=data.rows.filter(r=>fresh(r,now()));
  if(valid.length!==data.rows.length){data.rows=valid;render()}
  for(const el of document.querySelectorAll('.age [data-at]'))el.textContent=age({at:Number(el.dataset.at)});
  status();
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&!personal&&exact()&&!nextRead&&!currentRows().length){
    tries=0;load();
  }
  tick();
});

// Artwork is optional: never gate the first API request or the join links on it.
import('./space.mjs').then(({initSpace})=>{
  decorate=initSpace();
  decorate();
}).catch(()=>document.documentElement.classList.add('no-art'));
