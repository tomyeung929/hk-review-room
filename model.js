'use strict';
function createAudit(data){
  const {photos:P,listings:L}=data;
  const levels={all:'全部盤源',high:'高風險',medium:'中風險',low:'低風險',none:'未發現線索',unknown:'待核實',stock:'素材'};
  const risks=Object.keys(levels);
  const status=['已確認相中店舖','可能','有差異','圖片來源','未確認','不適用'];
  const sortNames={risk:'風險',date:'刊登日期',id:'盤號',district:'地區',name:'商戶名稱',count:'相片數量',identity:'身份狀態',state:'完成狀態',platform:'平台'};
  const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
  const coll=new Intl.Collator('zh-HK',{numeric:true,sensitivity:'base'});
  const priority=p=>risks.indexOf(p.risk)*2+Number(p.gps);
  const list=L.map(l=>{
    const pics=l.images.map(f=>({...P[f.n],order:f.order}));
    const top=pics.slice().sort((a,b)=>priority(a)-priority(b))[0];
    const text=norm([l.key,l.title,l.identity,l.district,l.name,l.why,levels[l.risk],l.state,l.gps?'gps':'',...l.issues,...pics.flatMap(p=>[p.scene,p.kind,p.advice,...p.extras])].join(' '));
    return {...l,pics,top,text,count:pics.length};
  });
  const byKey=new Map(list.map(l=>[l.key,l]));
  const counts=Object.fromEntries(risks.map(k=>[k,list.filter(l=>k==='all'||l.risk===k).length]));
  // Incomplete albums may include a checked photo with no clue.
  // Always order by the listing decision, keeping visible clues ahead of GPS-only hits.
  const rank=l=>risks.indexOf(l.risk)*2+Number(l.risk==='high'&&l.top?.gps===true);
  const value=(l,k)=>k==='risk'?rank(l):k==='identity'?status.indexOf(l.identity):k==='state'?['未完成','已完成','素材'].indexOf(l.state):l[k];
  function cmp(a,b,k,dir){
    const x=value(a,k),y=value(b,k);
    if((x==='')!==(y===''))return x===''?1:-1;
    const v=typeof x==='number'?x-y:coll.compare(x,y);
    return v*dir||rank(a)-rank(b)||status.indexOf(a.identity)-status.indexOf(b.identity)||coll.compare(a.id,b.id)||coll.compare(a.platform,b.platform);
  }
  const flags={gps:l=>l.gps,visible:l=>l.pics.some(p=>p.boxes),named:l=>!!l.name,blocked:l=>l.pics.some(p=>p.state==='核對受阻'),skip:l=>l.issues.some(s=>s.includes('略過')),images:l=>l.count>0};
  const fields=['platform','district','identity','state'];
  function filter(s,saved){
    const words=norm(s.q).split(/\s+/).filter(Boolean);
    return list.filter(l=>(!s.saved||saved.has(l.key))&&
      (s.risk==='all'||l.risk===s.risk)&&fields.every(k=>!s[k]||s[k]===l[k])&&
      (!s.clue||flags[s.clue](l))&&words.every(w=>/^#\d+$/.test(w)?l.pics.some(p=>p.i===Number(w.slice(1))):l.text.includes(w))
    ).sort((a,b)=>cmp(a,b,s.sort,s.dir));
  }
  function mainPic(l,s){
    const n=norm(s.q).match(/(?:^|\s)#(\d+)(?:\s|$)/)?.[1];
    return l.pics.find(p=>p.i===Number(n))||
      l.pics.find(p=>s.clue==='blocked'?p.state==='核對受阻':s.clue==='gps'?p.gps:s.clue==='visible'?p.boxes:false)||l.top;
  }
  const empty=l=>l.qualification==='stock_only'?'平台分類素材':l.issues.some(x=>x.includes('略過'))?'按要求略過，未核實':l.qualification==='unresolved'?'封面來源未核實':'未提供相片';
  const industries=['自助洗衣','傳統洗衣','洗衣店','寵物店','寵物美容','補習社','教育中心','婚紗店','健身中心','花店','水晶店','鞋店','按摩店','髮型屋','咖啡店','美容院','美容店','美甲店','足浴店','服裝店','酒吧','食物工場','食廠','茶餐廳','餐廳','外賣店','便利店','零售店','賓館','酒店','瑜伽','工作室'];
  function heading(l){
    const type=industries.find(t=>l.title.includes(t));
    return l.name||(type?(l.district&&!type.startsWith(l.district)?l.district+' · ':'')+type:l.title);
  }
  function csv(rows,s){
    const cell=v=>{let t=String(v??'');if(/^[\s\u0000-\u001f]*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};
    let lines=[['平台','盤號','地區','標題','風險','完成狀態','商戶或來源','身份狀態','身份判斷','刊登日期','去重相片數','高風險相片','含GPS相片','相片編號及線索','跟進建議','未完成原因','公開盤源']];
    for(const l of rows)lines.push([l.platform,l.id,l.district,l.title,levels[l.risk],l.state,l.name,l.identity,l.why,l.date,l.count,
      l.pics.filter(p=>p.risk==='high').map(p=>'#'+p.i).join(' '),l.pics.filter(p=>p.gps).map(p=>'#'+p.i).join(' '),
      l.pics.map(p=>'#'+p.i+' '+(p.gps?'原檔 GPS · ':'')+p.scene).join(' | ')||empty(l),[...new Set(l.pics.map(p=>p.advice))].join(' | '),l.issues.join(' · '),l.url]);
    return '\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n');
  }
  return {levels,risks,status,sortNames,coll,list,byKey,counts,filter,mainPic,empty,heading,csv};
}
if(typeof module!=='undefined')module.exports=createAudit;
