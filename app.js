'use strict';
function startReview(audit,photos){
const $=id=>document.getElementById(id);
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 lock:'M6 10V7a6 6 0 0 1 12 0v3M4 10h16v11H4zM12 14v3',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.2',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 sort:'M4 6h16M4 12h11M4 18h6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12',
 x:'m6 6 12 12M6 18 18 6',heart:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
 camera:'M3 5h18v14H3zM3 16l6-6 5 5 3-3 4 4M16 9h.1',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 gps:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0m-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 up:'M12 21V3m-7 7 7-7 7 7',down:'M12 3v18m-7-7 7 7 7-7',link:'M13 4h7v7M20 4 9 15M9 5H4v15h15v-5',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',mark:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z'};
const ico=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=ico(i.dataset.icon));
const model=createAudit(audit);
const {levels,risks,status,sortNames,coll,list,byKey,counts,filter,mainPic,empty,heading,csv}=model;
const asset=i=>photos[i];
const fmt=n=>n.toLocaleString('en-US');
const tag=r=>'<span class="tag '+r+'"><i class="dot"></i>'+levels[r]+'</span>';
const btn=(action,content,attr='')=>'<button data-act="'+action+'" '+attr+'>'+content+'</button>';
const opt=(k,v)=>'<option value="'+e(k)+'">'+e(v)+'</option>';
const link=(u,t)=>u.startsWith('https://')?'<a href="'+e(u)+'" target="_blank" rel="noreferrer noopener">'+e(t)+' '+ico('link')+'</a>':'';
const viewer=$('viewer'),guide=$('guide');
const legacy='hk-audit-v1-favourites',storeKey='hk-audit-index-'+audit.date;
const persist=()=>localStorage.setItem(storeKey,JSON.stringify(list.flatMap((item,i)=>saved.has(item.key)?[i]:[])));
let saved=new Set();
try{
  for(const i of JSON.parse(localStorage.getItem(storeKey)||'[]'))if(Number.isInteger(i)&&list[i])saved.add(list[i].key);
  if(localStorage.getItem(legacy)){
    for(const k of JSON.parse(localStorage.getItem(legacy)))if(byKey.has(k))saved.add(k);
    persist();localStorage.removeItem(legacy);
  }
}catch{}
const defaults={risk:'high',q:'',platform:'',district:'',identity:'',state:'',clue:'',sort:'risk',dir:1,saved:false,page:1,view:'grid'};
const s={...defaults};
let rows=[],index=0,pic=0,shown=[],marked=true,zoom=false,riskOnly=false;
const size=20;
$('snapshot').textContent=fmt(list.length)+' 個在售盤　·　'+Object.keys(audit.photos).length+' 張獨立相片　·　'+audit.date.replaceAll('-','.')+' 快照';
const selects={platform:['全部平台','HKSU','BossApp'],district:['全部地區',...Array.from(new Set(list.map(l=>l.district))).filter(Boolean).sort(coll.compare)],identity:['身份狀態',...status],state:['審核進度','已完成','未完成','素材']};
for(const [k,[title,...vals]] of Object.entries(selects))$(k).innerHTML=opt('',title)+vals.map(v=>opt(v,v)).join('');
$('clue').innerHTML=Object.entries({'':'全部線索',visible:'商號及同圖',gps:'含 GPS',named:'具名記錄',blocked:'核對受阻',skip:'指定略過',images:'有預覽圖'}).map(a=>opt(...a)).join('');
const fields=[...Object.keys(selects),'clue'];
$('sort').innerHTML=Object.entries(sortNames).map(a=>opt(...a)).join('');
$('risks').innerHTML=risks.map(k=>'<button class="'+k+'" data-risk="'+k+'"><span><i class="dot"></i>'+levels[k]+'</span><b>'+fmt(counts[k])+'</b></button>').join('');
function saveBtn(l){return btn('star',ico('heart'),'class="save" aria-label="收藏 '+l.id+'" aria-pressed="'+saved.has(l.key)+'" data-star="'+e(l.key)+'"')}
function chips(l){
 return '<div class="chips">'+(l.gps?'<span class="pin gps">'+ico('gps')+'原檔 GPS</span>':'')+
 (l.name?'<span class="pin '+(l.identity==='已確認相中店舖'?'good':'')+'">'+e(l.identity)+'</span>':'')+
 (l.state==='未完成'?'<span class="pin warn">未完成</span>':!l.gps&&!l.name?'<span class="pin">'+e(l.state)+'</span>':'')+'</div>';
}
function explain(l,p){
 if(!p)return empty(l);
 if(p.gps)return l.pics.filter(v=>v.gps).length+' 張原圖含拍攝座標。'+p.scene;
 if(p.kind)return p.kind.replace('洩露位置 · ','')+' · '+p.scene;
 return p.scene;
}
function card(l,i){
 const p=mainPic(l,s),name=heading(l);
 const image=p?'<img loading="lazy" decoding="async" src="'+asset(p.i)+'" alt="'+e(p.scene)+'" '+(p.i===5?'style="object-position:50% 61%"':p.i===225?'style="object-position:50% 89%"':'')+'><span class="count">'+ico('camera')+l.count+'</span>':'<div class="emptyphoto">'+ico('camera')+empty(l)+'</div>';
 return '<article class="card"><div class="photo">'+image+tag(l.risk)+'</div><div class="meta"><div class="caption"><b>'+l.id+'</b><span>'+l.platform+'　·　'+e(l.district)+'</span></div><h3 class="ellipsis">'+e(name)+'</h3><p class="leak">'+e(explain(l,p))+'</p>'+chips(l)+'</div>'+btn('open','','class="hit" data-at="'+i+'" aria-label="查看 '+e(l.id+' '+name)+'"')+saveBtn(l)+'</article>';
}
function table(arr,start){
 const heads=['','id','risk','district','name','identity','count','date','state'];
 return '<div class="tablewrap"><table><thead><tr>'+heads.map(k=>'<th '+(s.sort===k?'aria-sort="'+(s.dir===1?'ascending':'descending')+'"':'')+'>'+(k?btn('sort',sortNames[k]+(s.sort===k?ico(s.dir===1?'up':'down'):''),'data-sort="'+k+'" aria-pressed="'+(s.sort===k)+'"'):'相片')+'</th>').join('')+'<th>收藏</th></tr></thead><tbody>'+arr.map((l,i)=>{
  const p=mainPic(l,s);
  return '<tr data-at="'+(start+i)+'"><td>'+(p?'<img class="smallpic" loading="lazy" src="'+asset(p.i)+'" alt="">':'—')+'</td><td>'+btn('open',l.id,'class="record" data-at="'+(start+i)+'"')+'<div class="dim">'+l.platform+'</div></td><td>'+tag(l.risk)+'</td><td>'+e(l.district)+'</td><td><b class="ellipsis">'+e(heading(l))+'</b><span class="ellipsis">'+e(explain(l,p))+'</span></td><td>'+e(l.identity)+'</td><td>'+l.count+'</td><td>'+e(l.date||'—')+'</td><td>'+l.state+'</td><td>'+saveBtn(l)+'</td></tr>';
 }).join('')+'</tbody></table></div>';
}
function updateSaved(){
 $('saved').innerHTML=ico('heart')+'收藏 ('+saved.size+')';$('saved').setAttribute('aria-pressed',s.saved);
}
function render(reset=true){
 if(reset)s.page=1;
 rows=filter(s,saved);updateSaved();
 const max=Math.max(1,Math.ceil(rows.length/size));s.page=Math.min(s.page,max);
 const start=(s.page-1)*size,arr=rows.slice(start,start+size);
 document.querySelectorAll('[data-risk]').forEach(b=>b.setAttribute('aria-pressed',s.risk===b.dataset.risk));
 for(const k of fields){$(k).value=s[k];$(k).parentElement.classList.toggle('active',!!s[k])}
 if($('q').value!==s.q)$('q').value=s.q;
 $('sort').value=s.sort;
 const arrow=s.dir===1?'up':'down';
 $('dir').innerHTML=ico(arrow);$('dir').title=(s.dir===1?'升序':'降序')+' · 按一下反轉';
 for(const k of ['grid','table'])$(k).setAttribute('aria-pressed',s.view===k);
 $('summary').textContent=(s.saved?'收藏 · ':'')+levels[s.risk]+' ('+fmt(rows.length)+')';
 $('subcount').textContent=fmt(rows.reduce((n,l)=>n+l.count,0))+' 張相片 · '+rows.filter(l=>l.state==='未完成').length+' 盤未完成';
 $('export').disabled=!rows.length;
 $('results').innerHTML=!arr.length?'<div class="empty"><h2>冇符合條件嘅盤</h2><p>試下清除篩選，或者搜尋其他盤號。</p>'+btn('reset','顯示全部盤源')+'</div>':
 s.view==='table'?table(arr,start):'<div class="cards">'+arr.map((l,i)=>card(l,start+i)).join('')+'</div>';
 let pages='';
 for(let i=1;i<=max;i++){
  if(i===1||i===max||Math.abs(i-s.page)<=1)pages+=btn('page',i,'data-page="'+i+'" aria-pressed="'+(i===s.page)+'"');
  else if(Math.abs(i-s.page)===2)pages+='…';
 }
 $('pager').innerHTML=max>1?btn('page',ico('left'),'aria-label="上一頁" data-page="'+(s.page-1)+'" '+(s.page===1?'disabled':''))+pages+btn('page',ico('right'),'aria-label="下一頁" data-page="'+(s.page+1)+'" '+(s.page===max?'disabled':'')):'';
}
function reset(){Object.assign(s,defaults,{risk:'all',view:s.view});render()}
function sort(k){s.dir=s.sort===k?-s.dir:['date','count'].includes(k)?-1:1;s.sort=k;render()}
for(const k of fields)$(k).onchange=()=>{
 s[k]=$(k).value;
 if(s[k]&&s.risk!=='all'&&!filter(s,saved).length)s.risk='all';
 render()
};
$('sort').onchange=()=>sort($('sort').value);
$('dir').onclick=()=>sort(s.sort);
$('q').oninput=()=>{s.q=$('q').value;if(s.q.trim()&&s.risk!=='all')s.risk='all';render()};
$('clear').onclick=reset;
$('saved').onclick=()=>{const on=!s.saved;Object.assign(s,defaults,{risk:'all',view:s.view,saved:on});render()};
$('help').onclick=()=>guide.showModal();$('dismiss').onclick=()=>guide.close();
for(const k of ['grid','table'])$(k).onclick=()=>{s.view=k;render(false)};
$('export').onclick=()=>{
 const a=document.createElement('a');a.download='HK-review-'+audit.date+'-'+rows.length+'.csv';
 const url=URL.createObjectURL(new Blob([csv(rows,s)],{type:'text/csv;charset=utf-8;'}));
 a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
};
function star(key){
 if(saved.has(key))saved.delete(key);else saved.add(key);
 try{persist()}catch{$('toast').hidden=false;$('toast').textContent='本次收藏只會保留至關閉網頁';setTimeout(()=>$('toast').hidden=true,3000)}
 updateSaved();
 document.querySelectorAll('[data-star]').forEach(b=>b.setAttribute('aria-pressed',saved.has(b.dataset.star)));
 if(s.saved&&!viewer.open)render(false);
}
function details(l,p){
 const note=l.issues.length?'<div class="warn">未完成 · '+e(l.issues.join('、'))+'</div>':'';
 const title='<div class="pair">'+tag(p?.risk||l.risk)+'<small>'+e(l.platform+' · '+l.district)+'　'+e(p?.state||l.state)+'</small></div>'+
 '<h2>'+e(l.name||'商戶身份未確認')+'</h2><div class="chips"><span class="pin">'+e(l.identity)+'</span>'+(l.gps?'<span class="pin gps">盤內有 GPS</span>':'')+'</div>'+(l.why?'<p>'+e(l.why)+'</p>':'');
 const source='<div class="section"><h3>放盤資料</h3><p>'+e(l.title)+'</p><p class="dim">'+e(l.date)+' · '+l.referenceCount+' 個原圖引用 · '+l.count+' 張去重相片</p>'+link(l.url,'查看公開盤源')+'</div>';
 if(!p)return title+'<p>'+empty(l)+'</p>'+note+source;
 const leak=p.gps?'洩露位置 · EXIF 拍攝座標':p.kind||(['none','stock'].includes(p.risk)?'畫面內容':'可見線索');
 const evidence=p.sources.map(item=>'<div class="source">'+link(item.url,new URL(item.url).hostname.replace(/^www\\./,''))+' <small>'+e(item.status+' '+item.date)+'</small><p>'+e(item.detail)+'</p></div>').join('');
 return title+'<div class="section"><h3>'+e(leak)+'</h3>'+(p.gps?'<p>原檔有經緯度，可定位拍攝位置。未必係實際店址，單靠遮蓋畫面仍會保留座標。</p>':'')+'<p>'+e(p.scene)+'</p>'+[...p.notes,...p.extras].map(n=>'<p>'+e(n)+'</p>').join('')+
 '<div class="callout"><b>建議處理</b><p>'+e(p.advice)+'</p></div>'+note+'</div>'+
 (evidence?'<div class="section"><h3>公開證據及比對</h3>'+evidence+'</div>':'')+
 '<details><summary>搜尋及原檔記錄</summary><p>'+e(p.search?(p.reused?'沿用相同原檔 Lens 結果':'本輪 Lens 搜尋')+' · '+p.search.slice(0,10):'已識別素材')+'</p><p>'+e(p.reason)+'</p><p>'+(p.exif==='present'?'有 EXIF':'未見 EXIF')+' · '+(p.gps?'含 GPS':'未見 GPS')+' · '+e(p.codes.join('、')||'未讀到有效條碼')+'</p><small>舊核對記錄嘅圖號屬原有批次。以目前顯示嘅 # 編號為準。</small></details>'+source;
}
function fit(){
 const frame=$('frame'),box=$('imagebox'),p=shown[pic];
 if(!frame||!box||!p)return;
 const scale=zoom?Math.max(1.5,2*frame.clientWidth/p.w):Math.min(frame.clientWidth/p.w,frame.clientHeight/p.h);
 box.style.width=p.w*scale+'px';box.style.height=p.h*scale+'px';
}
function display(){
 const l=rows[index],p=shown[pic];
 const t=viewer.querySelector('.film')?.scrollLeft||0;
 const controls=btn('prev',ico('left')+'<span class="more">上一盤</span>','aria-label="上一盤" '+(!index?'disabled':''))+
 btn('next','<span class="more">下一盤</span>'+ico('right'),'aria-label="下一盤" '+(index===rows.length-1?'disabled':''))+saveBtn(l)+btn('close',ico('x'),'aria-label="關閉" class="bare"');
 const head='<div class="detailbar"><div class="actions"><h2>'+l.id+'</h2>'+tag(l.risk)+'<span class="dim">第 '+(index+1)+' / '+rows.length+' 盤</span></div><div class="actions">'+controls+'</div></div>';
 let left='<div class="emptyphoto">'+ico('camera')+empty(l)+'</div>';
 if(p){
   const boxes=(marked?p.boxes||[]:[]).map(([x,y,w,h])=>'<div class="rect" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"></div>').join('');
   const marks=p.boxes?btn('mark',ico('mark')+'標記','aria-pressed="'+marked+'"'):'';
   const film=shown.map((a,i)=>btn('pick','<img src="'+asset(a.i)+'" alt=""><i class="dot '+a.risk+'"></i><span>#'+a.i+'</span>','aria-label="相片 #'+a.i+' '+levels[a.risk]+'" class="thumb" data-pic="'+i+'" aria-pressed="'+(pic===i)+'"')).join('');
   const only=l.risk==='high'?btn('only','只看高風險','aria-pressed="'+riskOnly+'"'):'';
   left='<div class="pair"><b>#'+p.i+'　相簿第 '+p.order.join('、')+' 張</b><div class="actions">'+marks+btn('zoom',ico('zoom')+'放大','aria-pressed="false"')+'</div></div>'+
   '<div class="frame" id="frame"><div class="imagebox" id="imagebox" data-act="zoom"><img draggable="false" src="'+asset(p.i)+'" alt="'+e(p.scene)+'">'+boxes+'</div></div>'+
   '<div class="pair"><div class="actions">'+btn('older',ico('left'),'aria-label="上一張" '+(pic===0?'disabled':''))+'<span>'+(pic+1)+' / '+shown.length+'</span>'+btn('newer',ico('right'),'aria-label="下一張" '+(pic===shown.length-1?'disabled':''))+'</div>'+only+'</div><div class="film">'+film+'</div>';
 }
 viewer.innerHTML=head+'<div class="viewbody"><div class="gallery">'+left+'</div><div class="details">'+details(l,p)+'</div></div>';
 viewer.scrollTop=0;zoom=false;
 if(!viewer.open)viewer.showModal();
 if(p){
   const current=$('imagebox').querySelector('img');
   const overlay=$('imagebox').querySelectorAll('.rect');
   const align=()=>overlay.forEach(box=>box.hidden=!current.naturalWidth);
   current.onload=align;current.onerror=align;align();
 }
 fit();
 const film=viewer.querySelector('.film');
 if(film){film.scrollLeft=t;const a=film.children[pic];if(a.getBoundingClientRect().left<film.getBoundingClientRect().left||a.getBoundingClientRect().right>film.getBoundingClientRect().right)film.scrollLeft=a.offsetLeft-film.offsetLeft-film.clientWidth/2+40}
}
function openAt(n){
 if(n<0||n>=rows.length)return;
 index=n;const l=rows[n];
 shown=l.pics.filter(p=>!riskOnly||l.risk!=='high'||p.risk==='high');
 pic=Math.max(0,shown.indexOf(mainPic(l,s)));display();
}
function showPic(i){if(i>=0&&i<shown.length){pic=i;display()}}
function toggleZoom(){
 if(!$('frame'))return;
 zoom=!zoom;$('frame').classList.toggle('zoom',zoom);fit();
 const b=viewer.querySelector('[data-act="zoom"]');b.setAttribute('aria-pressed',zoom);b.innerHTML=ico('zoom')+(zoom?'還原':'放大');
 $('frame').scrollLeft=($('frame').scrollWidth-$('frame').clientWidth)/2;
 $('frame').scrollTop=($('frame').scrollHeight-$('frame').clientHeight)/2;
}
viewer.onclose=()=>{
 const newPage=Math.floor(index/size)+1;
 if(s.saved||s.page!==newPage){s.page=newPage;render(false);$('summary').scrollIntoView({block:'center'})}
 viewer.replaceChildren();
};
window.addEventListener('resize',()=>{if(viewer.open)fit()});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act],[data-risk],tr[data-at]');
 if(!b)return;
 const z=b.dataset;
 if(z.risk){s.risk=z.risk;render();return}
 switch(z.act||'open'){
  case 'open':riskOnly=false;openAt(+z.at);break;
  case 'sort':sort(z.sort);break;
  case 'reset':reset();break;
  case 'page':s.page=+z.page;render(false);$('summary').scrollIntoView({block:'start'});break;
  case 'star':star(z.star);break;
  case 'pick':showPic(+z.pic);break;
  case 'older':showPic(pic-1);break;
  case 'newer':showPic(pic+1);break;
  case 'only':riskOnly=!riskOnly;openAt(index);break;
  case 'prev':openAt(index-1);break;
  case 'next':openAt(index+1);break;
  case 'zoom':toggleZoom();break;
  case 'mark':marked=!marked;display();break;
  case 'close':viewer.close();break;
 }
});
document.addEventListener('keydown',ev=>{
 if(ev.altKey||ev.ctrlKey||ev.metaKey||guide.open)return;
 if(viewer.open){
  if(ev.key==='Escape'&&zoom){ev.preventDefault();toggleZoom();return}
  if(zoom)return;
  const commands={ArrowLeft:()=>showPic(pic-1),ArrowRight:()=>showPic(pic+1),ArrowUp:()=>openAt(index-1),ArrowDown:()=>openAt(index+1)};
  if(commands[ev.key]){ev.preventDefault();commands[ev.key]()}
 }else if(ev.key==='/'&&!['INPUT','SELECT'].includes(ev.target.tagName)){ev.preventDefault();$('q').focus()}
});
render();
}
