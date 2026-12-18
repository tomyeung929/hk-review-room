'use strict';
(()=>{
  const el=id=>document.getElementById(id);
  const form=el('signin'),secret=el('secret'),reveal=el('reveal'),submit=el('unlock'),error=el('error');
  const idle=15*60*1000;
  let active=false,expires=0,timer,leaving=false,fails=0,blocked=0;

  function release(){

    if(active)document.body.replaceChildren();
    secret.value='';
  }
  function lock(){
    if(leaving)return;
    leaving=true;
    release();
    location.reload();
  }
  function check(){
    if(!active)return;
    const remaining=expires-Date.now();
    if(remaining<=0)return lock();
    clearTimeout(timer);
    timer=setTimeout(check,remaining);
  }
  function touch(event){
    if(!active||!event.isTrusted)return;
    if(Date.now()>=expires)return lock();
    expires=Date.now()+idle;
  }
  function mask(show){
    secret.type=show?'text':'password';
    reveal.textContent=show?'隱藏':'顯示';
  }
  reveal.onclick=()=>mask(secret.type==='password');
  window.addEventListener('pagehide',release);
  window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
  document.addEventListener('visibilitychange',check);
  window.addEventListener('focus',check);
  for(const event of ['keydown','pointerdown','wheel','touchmove','pointermove']){
    window.addEventListener(event,touch,{passive:true,capture:true});
  }
  let stored;
  const source=el('source');
  async function cache(action,value){
    const db=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('photo-review-file-v2',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('files');
      open.onsuccess=()=>resolve(open.result);
      open.onerror=()=>reject(open.error);
    });
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('files',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('files');
      const req=action==='save'?store.put(value,'encrypted'):store[action]('encrypted');
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    })}finally{db.close()}
  }
  function showFile(file){
    stored=file;
    source.required=!file;
    el('sourceBox').hidden=!!file;
    el('cached').hidden=!file;
  }
  cache('get').then(blob=>{if(!source.files.length)showFile(blob)}).catch(()=>{});
  el('remove').onclick=async()=>{
    try{await cache('delete');showFile(null)}
    catch{error.textContent='未能移除，請清除呢個網站嘅瀏覽器資料。'}
  };
  async function unlock(user,password){
    if(!window.crypto?.subtle)throw Error('browser');
    const file=stored||source.files[0];
    if(!file||file.size!==48155155)throw Error('source');
    const bytes=await file.arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!=='01ba94aa8509e04652581dd0fa57164d46eae4627323e4b0d00f3af7ccd5122f')throw Error('source');
    const text=new TextDecoder().decode(bytes);
    const workspace=text.split('<template id="workspace">')[1].split('</template>')[0];
    const b64=text.split('type="application/octet-stream">')[1].split('</script>')[0];
    let raw;
    try{
      const sealed=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
      raw=await Vault.open(sealed,user,password);
    }catch{throw Error('invalid')}
    const data=JSON.parse(new TextDecoder().decode(raw));
    if(!stored&&el('remember').checked){
      try{await cache('save',file)}catch{el('remember').checked=false;throw Error('storage')}
    }
    return {...data,workspace};
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    error.textContent='';
    if(blocked>Date.now()){
      secret.value='';
      error.textContent='請等 '+Math.ceil((blocked-Date.now())/1000)+' 秒再試。';
      return;
    }
    submit.disabled=true;
    submit.textContent='解密中…';
    mask(false);
    try{
      const pending=unlock(el('account').value.trim(),secret.value);
      secret.value='';
      const manifest=await pending;
      const template=document.createElement('template');
      template.innerHTML=manifest.workspace;
      active=true;
      expires=Date.now()+idle;
      document.body.replaceChildren(template.content);
      el('logout').onclick=lock;
      startReview(manifest.audit,manifest.photos);
      check();
    }catch(err){
      if(active)return lock();
      release();
      if(err.message==='invalid'&&++fails>=5){
        fails=0;blocked=Date.now()+30000;
        error.textContent='登入未成功，請等 30 秒再試。';
      }else{
        const messages={source:'請選用原裝 v2.0.0 加密報告 HK-photo-review.html。',storage:'儲存空間不足，請取消保留加密檔再試。',invalid:'帳戶或密碼唔正確，請再試。',browser:'請用支援加密嘅新版瀏覽器。'};
        error.textContent=messages[err.message]||'未能載入報告，請重新選擇加密檔。';
      }
      submit.disabled=false;
      submit.textContent='登入';
      secret.focus();
    }
  };
})();
