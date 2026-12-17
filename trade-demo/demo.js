'use strict';
const $=id=>document.getElementById(id),modal=$('modal'),pets=data.pets;
let en=new URLSearchParams(location.search).get('lang')==='en',filter=0,draft=[null,null],saved=new Set(),toast;
const t=(a,b)=>en?b:a, text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={bell:'M5 10a7 7 0 0114 0v4l2 3H3l2-3V10M10 20a2.3 2.3 0 004 0M12 2v1',plus:'M5 12h14M12 5v14',cross:'M6 6l12 12M18 6L6 18',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.24c-1.2 1-2 1.45-2 3M12 17.7h.01',heart:'M12 21l-8.5-8.6A5.72 5.72 0 0 1 12 4.8a5.72 5.72 0 0 1 8.5 7.6Z',search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0M16 16l5 5',swap:'M3 8h17l-4-4M21 16H4l4 4',lang:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',smile:'M7.5 9h.1M16.4 9h.1M7 14q5 6 10 0',back:'M20 12H4l7-7M4 12l7 7',book:'M4 3h16v18l-8-5-8 5Z'};
const icon=(key,n=21)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
const head=(title,back=false)=>'<div class="modalhead">'+(back?'<button class="icon" data-action="back" aria-label="'+t('戻る','Back')+'">'+icon('back')+'</button>':'')+'<h2 id="mh">'+title+'</h2><button class="icon" data-action="close" aria-label="'+t('閉じる','Close')+'">'+icon('cross',24)+'</button></div>';
const normalize=v=>v.toLowerCase().normalize('NFKC').replace(/[ァ-ヶ]/g,a=>String.fromCharCode(a.charCodeAt(0)-96)).replace(/[\s.・ー_-]/g,'');
const terms=pets.map(p=>normalize(p.slice(0,4).join(' ')));
const list=()=>data.examples,find=id=>list().find(r=>r[0]===id),user=id=>t('サンプル','Sample')+id;
const img=(i,lazy=false)=>'<img alt="'+text(nameOf(i))+'" '+(lazy?'loading="lazy"':'')+' src="'+(data.icons?data.icons[pets[i][4]]:'i/'+pets[i][4])+'">';
const nameOf=i=>pets[i][en?1:0], tag=(i,pov=false)=>'<span class="tag '+(i?'want':'')+'">'+(i?(pov?t('受取','Get'):t('募集','Want')):(pov?t('渡す','Give'):t('出す','Give')))+'</span>';
const showName=i=>{
 const soft={2:['プリズマティック','ベヒモス'],3:['エンシェント','オーロラ','ドラゴン'],4:['キング','プリズムタスク'],19:['オブシディアン','レックス'],23:['ネビュロス','クラーケン'],24:['ロイヤル','スカイホエール'],35:['ワールド','バーナー'],36:['アーク','エンジェル'],0:['ジンジャー','ブレッド','ドラゴン'],5:['フロステッド','ソブリン'],135:['ナッツ','クラッカー','将軍'],175:['くるみ割り','人形の','指揮者'],315:['ジンジャー','ブレッド','ベラ'],237:['ミスター','スノーボール']};
 if(en||!soft[i]||soft[i].join('')!==nameOf(i))return text(nameOf(i));
 return soft[i].map(v=>'<span style="white-space:nowrap">'+v+'</span>').join('<wbr>')
};
function by(id){const color=['#ffd48e','#80dedb','#ffaeaf','#b7b2ff','#ffe988','#82edc9'][Number(id)%6];return '<div class="by"><span class="avatar" style="color:'+color+';background:'+color+'1f">'+icon('smile',19)+'</span>'+user(id)+'</div>'}
function pair(a,b,lazy=false,reverse=false){
 const scene=(i,j)=>'<span class="scene '+(j?'seek':'give')+'"><span class="corner" aria-hidden="true">'+tag(j,reverse)+'</span><span class="aura" aria-hidden="true"></span>'+img(i,lazy)+'</span>';
 return '<div class="pair">'+scene(a,0)+scene(b,1)+'<span class="swap">'+icon('swap',20)+'</span></div>'
}
const labels=(a,b,reverse=false)=>'<div class="copy">'+[a,b].map((i,j)=>'<div class="line">'+tag(j,reverse)+'<strong>'+showName(i)+'</strong></div>').join('')+'</div>';
function render(){
 const query=normalize($('q').value);
 const scope=$('scope').value;
 $('scope').dataset.side=scope;
 $('home').hidden=!query && scope==='any';
 const result=list().filter(([id,a,b])=>(!filter||saved.has(id))&&(!query||
   (scope!=='want'&&terms[a].includes(query))||(scope!=='offer'&&terms[b].includes(query))||
   normalize('サンプル'+id).includes(query)||normalize('Sample'+id).includes(query)));
 $('count').textContent=result.length+t('件','');
 $('tog').innerHTML=[t('すべて','All'),t('お気に入り','Saved')].map((l,i)=>'<button class="pill '+(filter===i?'on':'')+'" data-filter="'+i+'" aria-pressed="'+(filter===i)+'">'+(i===1?icon('heart',17):'')+l+'</button>').join('');
 $('grid').innerHTML=result.map(([id,a,b])=>'<article class="card"><button class="open" data-detail="'+id+'">'+pair(a,b,true)+labels(a,b)+by(id)+'</button><button class="icon heart" data-heart="'+id+'" aria-pressed="'+saved.has(id)+'" aria-label="'+user(id)+' '+t('のお気に入りを切替','toggle saved')+'">'+icon('heart')+'</button></article>').join('')||'<div class="empty">'+(query?t('一致する募集がありません。','No matching listings.'):t('気になる募集のハートを押してみよう。','Tap a heart to save a listing.'))+'<button class="pill" data-action="reset">'+t('すべて見る','Show all')+'</button></div>';
}
const captions={
 '本文へ':'Skip to listings','トップ':'Home','LINEに参加':'Join LINE','卵通知':'Egg alerts',
 '海外速報':'News','儀式募集':'Fusion','バウンティ攻略':'Bounty','深夜サーバー':'Servers',
 '変異攻略':'Mutations','交換計算機':'Calculator','トレード':'Trade',
 'LINEオープンチャット':'LINE OpenChat','LINEでDIVINE速報を受け取る':'Get DIVINE alerts on LINE',
 '別の端末からはQRで参加':'Scan to join on another device','非公式ファンサイト · 運営・開発 ロブ老':'Unofficial fan site by ロブ老',
 '攻略':'Guides','計算機':'Calculator','深夜サーバーガイド':'Server guide'
};
const translations=[];
document.querySelectorAll('[data-en],a,figcaption,.section-label,.site-footer p span').forEach(node=>{
 const part=[...node.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
 if(!part)return;
 const ja=part.textContent.trim(),eng=node.dataset.en||captions[ja];
 if(eng)translations.push([part,ja,eng]);
});
function ui(){
 updateBell();
 document.documentElement.lang=en?'en':'ja';
 translations.forEach(([part,ja,eng])=>part.textContent=t(ja,eng));
 document.title=t('トレード掲示板・見学版','Trade Board Demo')+' | AI×卵を盗む｜自動卵通知・攻略速報';
 $('title').innerHTML=t('トレード<span>掲示板</span>','Trade <span>Board</span>');
 document.querySelector('.egg-brand').setAttribute('aria-label','AI×卵を盗む｜自動卵通知・攻略速報 '+t('トップ','Home'));
 document.querySelector('.egg-toggle').setAttribute('aria-label',t('サイトメニュー','Site menu'));
 document.querySelector('.egg-home').setAttribute('aria-label',t('トップ','Home'));
 document.querySelector('.community-qr img').alt=t('LINEオープンチャットの参加用QRコード','QR code for LINE OpenChat');
 $('egg-nav').setAttribute('aria-label',t('卵を盗む 攻略とツール','Steal an Egg guides and tools'));
 document.querySelector('.site-footer nav').setAttribute('aria-label',t('フッターナビゲーション','Footer links'));
 $('lang').innerHTML=icon('lang',17)+t('English','日本語');
 $('lang').lang=t('en','ja');
 $('help').innerHTML=icon('info',23);
 $('help').title=t('使い方','How it works');$('help').setAttribute('aria-label',$('help').title);
 $('scope').setAttribute('aria-label',t('検索対象','Search in'));
 $('home').title=t('リセット','Reset');$('home').setAttribute('aria-label',$('home').title);
 $('q').placeholder=t('名前・番号で検索','Name or number');
 $('q').setAttribute('aria-label',t('モンスター名・募集番号で検索','Search by monster name or listing number'));
 document.querySelectorAll('.create').forEach(e=>{e.innerHTML=icon('plus')+t('投稿する','Post');e.onclick=create});
 $('foot').innerHTML='<p>'+t('見学用のサンプルです。実際の募集や取引は行われません。','Demo listings only. No posts or trades are sent.')+'</p><button class="low" data-action="help">'+t('複数選択やログインについて','Multiple selections and sign-in')+'</button>';render()
}
function present(html){
 modal.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;
 modal.querySelector('.modalhead button:last-child').focus({preventScroll:true})
}
function close(){modal.close()}
function notice(msg){clearTimeout(toast);$('notice').textContent=msg;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,2700)}
function reset(){filter=0;$('scope').value='any';$('q').value='';render();window.scrollTo(0,0)}
const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
let still=false;
try{still=localStorage.getItem('tradeDemoStill')==='yes'}catch{}
function motion(){
 document.documentElement.classList.toggle('still',still);
 document.documentElement.classList.toggle('hiddenTab',document.hidden);
 const button=$('motion');
 if(button){
  button.disabled=motionPref.matches;
  button.setAttribute('aria-checked',String(!still&&!motionPref.matches));
  button.textContent=motionPref.matches?t('端末設定でオフ','Off in device settings'):still?t('オフ','Off'):t('オン','On')
 }
}
function toggleMotion(){
 still=!still;motion();
 try{localStorage.setItem('tradeDemoStill',still?'yes':'no')}catch{}
}
document.addEventListener('visibilitychange',motion);
motionPref.addEventListener?.('change',motion);
motion();
function help(){
 present(head(t('見学版について','About this demo'))+'<div class="inner"><div class="motionSetting"><label for="motion">'+t('背景の動き','Background motion')+'</label><button role="switch" id="motion" data-action="toggleMotion"></button></div><h3>'+t('まずは1対1でお試し','Try a one-for-one trade')+'</h3><p>'+t('「出す」は投稿者が渡すモンスター、「募集」は投稿者がほしいモンスターです。気になる募集をタップすると、あなたが渡す側と受け取る側を確認できます。','Give and Want are from the listing owner’s perspective. Open an offer to see what you would give and get.')+'</p><h3>'+t('募集をつくってみよう','Create a sample listing')+'</h3><p>'+t('「投稿する」から出すキャラとほしいキャラを1体ずつ選ぶと、募集のプレビューが表示されます。登録は不要で、投稿も保存もされません。','Tap Post and choose one monster on each side to preview your listing. No account needed. Nothing is posted or saved.')+'</p><h3>'+t('新着通知の登録','Listing alerts')+'</h3><p>'+t('ベルからほしいキャラを複数登録できます。相手の「出す」に登場したときの通知は準備中です。','Use the bell to save monsters you want. Alerts for new offers are coming soon.')+'</p><h3>'+t('今後の案','Ideas for later')+'</h3><p>'+t('複数体のまとめ交換、Google・Discordでのログイン、マッチ後に双方が同意してから連絡先を交換する仕組みを検討中です。','We’re considering multi-monster trades, Google and Discord sign-in, and contact sharing only after both traders agree.')+'</p><p class="notes">'+t('名前は一部仮訳です。ゲーム内の交換可否や相場を示すものではありません。','Names may be provisional. Examples do not indicate trade eligibility or market value.')+'</p><button class="btn wide" data-action="close">'+t('閉じる','Close')+'</button></div>')
 motion();
}
let side=0,rarity='',sampleID='';
function create(){
 draft=[null,null];
 do{sampleID=String(100000+Math.floor(Math.random()*900000))}while(find(sampleID));
 picker(0)
}
function previous(){
 if(!draft.includes(null))preview();
 else if(side===1)picker(0);
 else close()
}
function preview(){
 if(draft.includes(null))return;
 const [a,b]=draft;
 present(head(t('投稿プレビュー','Post preview'))+'<div class="inner">'+by(sampleID)+pair(a,b)+'<div class="copy">'+draft.map((i,j)=>'<div class="line">'+tag(j)+'<strong>'+showName(i)+'</strong><button class="change" data-slot="'+j+'">'+t('変更','Change')+'</button></div>').join('')+'</div><p class="note">'+t('1対1の交換サンプルです。実際には投稿されません。','One-for-one demo. Nothing will be posted.')+'</p><button class="btn wide" data-action="finish">'+t('デモを終了','Finish demo')+'</button>'+watchCTA(b)+watchStatus()+'<button class="again" data-action="create">'+t('最初から選び直す','Start over')+'</button></div>')
}
function finish(){close();notice(t('デモ終了。投稿はされていません。','Demo finished. Nothing was posted.'))}
modal.addEventListener('close',()=>{draft=[null,null];sampleID='';modal.innerHTML=''});
const order=[...new Set([...data.examples.flatMap(e=>e.slice(1)),...pets.keys()])];
function picker(j){
 side=j;rarity='';
 const other=draft[1-j];
 const progress=other===null?'':'<button class="chosen" data-slot="'+(1-j)+'">'+tag(1-j)+img(other)+'<strong>'+showName(other)+'</strong><span class="change">'+t('変更','Change')+'</span></button>';
 present('<div class="picktop">'+head(j?t('ほしいキャラを選ぶ','Choose what you want'):t('出すキャラを選ぶ','Choose what to give'),j===1||other!==null)+'<div class="demoNote">'+t('1対1のデモ　実際には投稿されません','1-for-1 demo · Nothing will be posted')+'</div>'+progress+'<label class="find">'+icon('search')+'<input type="search" autocomplete="off" id="pq" aria-label="'+t('図鑑を検索','Search catalog')+'" placeholder="'+t('400体から検索','Search 400 monsters')+'"></label><div class="filters" id="filters"></div></div><div class="pets" id="pets"></div>');
 $('pq').oninput=items;
 $('filters').innerHTML=['',...new Set(pets.map(p=>p[2]))].map(r=>'<button class="chip" data-r="'+r+'">'+(r||t('すべて','All'))+'</button>').join('');items()
}
function items(){
 const q=normalize($('pq').value);
 $('filters').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.r===rarity);b.setAttribute('aria-pressed',b.dataset.r===rarity)});
 $('pets').innerHTML=order.filter(i=>(!rarity||pets[i][2]===rarity)&&terms[i].includes(q)).map(i=>'<button class="pet" data-pet="'+i+'" '+(draft[1-side]===i?'disabled':'')+'>'+img(i,true)+'<span>'+showName(i)+'</span><small>'+(draft[1-side]===i?t('選択済み','Selected'):pets[i][2])+'</small></button>').join('')||'<div class="empty">'+t('見つかりませんでした。','No matches.')+'</div>';
 modal.scrollTop=0
}
function detail(id,reverse=false){
 const row=find(id);if(!row)return;const a=row[reverse?2:1],b=row[reverse?1:2];
 const heading=reverse?t('あなたの交換内容','Your side of the trade'):t('募集の詳細','Listing details');
 present(head(heading)+'<div class="inner">'+by(id)+pair(a,b,false,reverse)+labels(a,b,reverse)+'<p class="note">'+(reverse?t('1対1の交換例です。相手には何も送信されません。','One-for-one demo. Nothing will be sent.'):t('投稿者が出す1体と、ほしい1体です。実際の募集ではありません。','One monster offered and one wanted by this sample user.'))+'</p>'+(reverse?'<button class="btn wide" data-action="close">'+t('一覧に戻る','Back to listings')+'</button>':'<button class="btn wide" data-reverse="'+id+'">'+t('自分が渡すものを確認','See my side of the trade')+'</button>')+watchCTA(row[1])+watchStatus()+'</div>')
}
$('search').insertAdjacentHTML('afterbegin',icon('search'));$('q').oninput=render;$('scope').onchange=render;$('home').onclick=reset;$('help').onclick=help;$('lang').onclick=()=>{$('notice').hidden=true;en=!en;ui()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.action)({help,close,watches,chooseWatch,toggleMotion,back:previous,finish,create,reset}[d.action])();
 if(d.filter!==undefined){filter=Number(d.filter);render()}
 if(d.detail)detail(d.detail);if(d.reverse)detail(d.reverse,true);
 if(d.slot!==undefined)picker(Number(d.slot));
 if(d.pet!==undefined){draft[side]=Number(d.pet);if(draft.includes(null))picker(1-side);else preview()}
 if(d.r!==undefined){rarity=d.r;items()}
 if(d.heart){if(saved.has(d.heart))saved.delete(d.heart);else saved.add(d.heart);if(filter===1)render();else b.setAttribute('aria-pressed',saved.has(d.heart))}
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close()}});
// Watch preferences stay in this browser. No notifications are sent.
const watchKey='tradeDemoOffers1';
const watchIDs=new Set();
let watchTier='',temporary=false;
try{
 const ids=JSON.parse(localStorage.getItem(watchKey)||'[]');
 if(Array.isArray(ids))pets.forEach((p,i)=>{if(ids.includes(p[1]))watchIDs.add(i)});
}catch{temporary=true}
function updateBell(){
 const n=watchIDs.size;
 $('bell').innerHTML=icon('bell',20)+'<span>'+t('新着通知','Alerts')+'</span>'+(n?'<b>'+n+'</b>':'');
 $('bell').setAttribute('aria-label',t('新着通知・登録'+n+'体','Listing alerts, '+n+' watched'));
 $('bell').classList.toggle('watching',n>0)
}
function toggleWatch(i){
 if(!Number.isInteger(i)||!pets[i])return;
 if(watchIDs.has(i)){
  watchIDs.delete(i);
 }else watchIDs.add(i);
 try{localStorage.setItem(watchKey,JSON.stringify([...watchIDs].map(k=>pets[k][1])))}catch{temporary=true}
 updateBell()
}
function watchCTA(i){
 const on=watchIDs.has(i);
 return '<button data-direct="'+i+'" aria-pressed="'+on+'" class="alertLink">'+icon('bell',18)+'<span>'+text(nameOf(i))+t(on?' の登録を解除':' を通知に登録',on?' · Remove from alerts':' · Add to alerts')+'</span></button>'
}
function watchStatus(){return '<small class="watchStatus">'+deliveryNote()+'</small>'}
function deliveryNote(){
 return t('通知の配信は準備中です。','Alert delivery is coming soon.')
}
function watches(){
 const rows=[...watchIDs].map(i=>'<div class="watchitem">'+img(i,true)+'<div><strong>'+showName(i)+'</strong><small>'+text(pets[i][2])+'</small></div><button class="change" data-stop="'+i+'" aria-label="'+text(nameOf(i))+t('の登録を解除',' remove from alerts')+'">'+t('解除','Remove')+'</button></div>').join('');
 const saved=temporary?t('このページを閉じると登録は消えます。','Selections last for this session.'):t('登録はこのブラウザに保存されます。','Your choices are saved in this browser.');
 present(head(t('新着通知の登録','Listing alerts'))+'<div class="inner"><div class="alertIntro">'+icon('bell',24)+'<p>'+t('相手の「出す」に登場したら通知を受け取りたいキャラを選んでください。','Choose monsters to watch for when other players offer them.')+'<strong>'+deliveryNote()+'</strong></p></div><button class="btn wide" data-action="chooseWatch">'+icon('plus',20)+t('ほしいキャラを選ぶ','Choose monsters')+'</button><div class="watchHeading">'+t('登録済み','Watching')+' · '+watchIDs.size+'</div>'+(rows||'<p class="notes">'+t('まだ登録していません。複数選べます。','No monsters selected yet. You can add more than one.')+'</p>')+'<p class="note">'+saved+'</p></div>')
}
function chooseWatch(){
 watchTier='';
 present('<div class="picktop">'+head(t('通知するキャラを選ぶ','Choose alerts'),true).replace('data-action="back"','data-action="watches"')+'<p class="watchHint">'+t('タップで登録・解除　複数選択OK','Tap to watch or remove. Choose as many as you like.')+'</p><label class="find">'+icon('search')+'<input id="wq" type="search" maxlength="80" placeholder="'+t('400体から検索','Search 400 monsters')+'" aria-label="'+t('通知するキャラを検索','Find monsters')+'"></label><div class="filters" id="watchFilters"></div></div><div class="pets" id="watchItems"></div><div class="pickDone"><button class="btn" data-action="watches" id="wdone"></button></div>');
 $('wq').oninput=watchItems;
 $('watchFilters').innerHTML=['',...new Set(pets.map(p=>p[2]))].map(r=>'<button class="chip" data-tier="'+r+'">'+(r||t('すべて','All'))+'</button>').join('');
 watchItems()
}
function doneCount(){$('wdone').textContent=t('完了　'+watchIDs.size+'体を登録済み','Done · '+watchIDs.size+' watched')}
function watchItems(){
 const q=normalize($('wq').value);
 $('watchFilters').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.tier===watchTier);b.setAttribute('aria-pressed',b.dataset.tier===watchTier)});
 $('watchItems').innerHTML=order.filter(i=>(!watchTier||pets[i][2]===watchTier)&&terms[i].includes(q)).map(i=>'<button class="pet" aria-pressed="'+watchIDs.has(i)+'" data-watch="'+i+'">'+img(i,true)+'<span>'+showName(i)+'</span><small>'+pets[i][2]+'</small></button>').join('')||'<div class="empty">'+t('見つかりませんでした。','No matches.')+'</div>';
 doneCount();modal.scrollTop=0
}
$('bell').onclick=watches;
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tier!==undefined){watchTier=d.tier;watchItems()}
 if(d.watch!==undefined){const i=Number(d.watch);toggleWatch(i);b.setAttribute('aria-pressed',watchIDs.has(i));doneCount()}
 if(d.direct!==undefined){const i=Number(d.direct);toggleWatch(i);b.outerHTML=watchCTA(i);modal.querySelector('[data-direct]').focus({preventScroll:true})}
 if(d.stop!==undefined){toggleWatch(Number(d.stop));watches()}
});

ui();
