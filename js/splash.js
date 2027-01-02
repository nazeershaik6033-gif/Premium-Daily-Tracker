(function(){
  /* sw.js makes the app open offline. It always tries the network first for the page itself, so an
     online open never shows an old build; the cached copy is used only when the network fails.
     Settings → Force reload app still clears it. */
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
    try{window.addEventListener('load',function(){var sw=navigator.serviceWorker;
      sw.register('sw.js').catch(function(e){console.warn('SW register failed',e)});
      // A page that opened just as the worker started is missed by it: ask to be taken on.
      sw.ready.then(function(r){if(!sw.controller&&r.active)r.active.postMessage({type:'CLAIM'})}).catch(function(){})})}catch(e){}
  }
  var setStatus=function(s){var el=document.getElementById('splashStatus');if(el)el.textContent=s};
  var setDetail=function(s){var el=document.getElementById('splashDetail');if(el)el.textContent=s};
  var showErr=function(m){
    var s=document.getElementById('splash');if(!s)return;
    s.innerHTML='<div style="max-width:380px;padding:24px;text-align:left;font-family:monospace;font-size:13px;line-height:1.5;color:#FF6B6B;"><div style="color:#F4F4F6;font-style:italic;font-family:\'Instrument Serif\',serif;font-size:26px;margin-bottom:14px;">Couldn&rsquo;t load.</div><div style="color:#A39B8C;font-size:10px;margin-bottom:10px;letter-spacing:1px;text-transform:uppercase;">Error</div><div style="word-break:break-word;">'+String(m||'').replace(/[<>]/g,'')+'</div><div style="margin-top:24px;padding:10px 16px;background:#1E1810;border-radius:8px;color:#F4F4F6;text-align:center;font-size:12px;">Tap to retry</div></div>';
    s.style.cursor='pointer';
    s.onclick=function(){location.reload()};
  };
  setStatus('storage');
  /* App data lives in IndexedDB ("etp-kv"), which has far more room than localStorage (~5 MB).
     On the first run after this change every data key is copied from localStorage, read back to
     verify, and only then removed from localStorage. Small settings (theme, tour, AI key…) stay in
     localStorage. If IndexedDB can't be opened on a device that never migrated, the old
     localStorage store keeps working. */
  var KS="expense-tracker-pro-v3",KB=KS+"-prebuild-backup",MIG="etp-idb-v1";
  var isDataKey=function(k){return k===KS||k===KB||k==="etp-users"||k.indexOf("etp-data-")===0};
  var lsStore={
    get:function(k){var v=localStorage.getItem(k);return Promise.resolve(v!=null?{key:k,value:v,shared:false}:null)},
    set:function(k,v){localStorage.setItem(k,v);return Promise.resolve({key:k,value:v,shared:false})},
    delete:function(k){localStorage.removeItem(k);return Promise.resolve({key:k,deleted:true,shared:false})},
    list:function(p){p=p||'';var ks=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(p)===0)ks.push(k)}return Promise.resolve({keys:ks,prefix:p,shared:false})}
  };
  var openKV=function(){return new Promise(function(res,rej){
    if(!window.indexedDB){rej(new Error('IndexedDB unavailable'));return}
    var done=false,to=setTimeout(function(){if(!done){done=true;rej(new Error('IndexedDB open timed out'))}},5000);
    try{var r=indexedDB.open("etp-kv",1);
      r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains("kv"))r.result.createObjectStore("kv")};
      r.onsuccess=function(){clearTimeout(to);if(done){try{r.result.close()}catch(e){}return}done=true;res(r.result)};
      r.onerror=function(){clearTimeout(to);if(!done){done=true;rej(r.error||new Error('IndexedDB open failed'))}};
    }catch(e){clearTimeout(to);done=true;rej(e)}
  })};
  var req=function(db,mode,fn){return new Promise(function(res,rej){
    var tx=db.transaction("kv",mode),st=tx.objectStore("kv"),out;var q=fn(st);
    if(q)q.onsuccess=function(){out=q.result};
    tx.oncomplete=function(){res(out)};tx.onerror=function(){rej(tx.error)};tx.onabort=function(){rej(tx.error||new Error('IndexedDB write aborted'))};
  })};
  var kvStore=function(db){return{
    get:function(k){return req(db,"readonly",function(s){return s.get(k)}).then(function(v){return v!=null?{key:k,value:v,shared:false}:null})},
    set:function(k,v){return req(db,"readwrite",function(s){return s.put(v,k)}).then(function(){return{key:k,value:v,shared:false}})},
    delete:function(k){return req(db,"readwrite",function(s){return s.delete(k)}).then(function(){return{key:k,deleted:true,shared:false}})},
    list:function(p){p=p||'';return req(db,"readonly",function(s){return s.getAllKeys()}).then(function(ks){return{keys:(ks||[]).filter(function(k){return String(k).indexOf(p)===0}),prefix:p,shared:false}})}
  }};
  var migrate=function(db){
    if(localStorage.getItem(MIG)==="1")return Promise.resolve();
    var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&isDataKey(k))keys.push(k)}
    if(!keys.length){localStorage.setItem(MIG,"1");return Promise.resolve()}
    return req(db,"readwrite",function(s){keys.forEach(function(k){s.put(localStorage.getItem(k),k)})})
      .then(function(){return Promise.all(keys.map(function(k){return req(db,"readonly",function(s){return s.get(k)})}))})
      .then(function(vals){
        for(var j=0;j<keys.length;j++)if(vals[j]!==localStorage.getItem(keys[j]))throw new Error('verify failed for '+keys[j]);
        // Remove first: a full localStorage could refuse the marker write until space is freed.
        // If the page dies in between, the next run finds no data keys left and just sets the marker.
        keys.forEach(function(k){localStorage.removeItem(k)});
        localStorage.setItem(MIG,"1");
      });
  };
  // One-time "before this build" snapshot of the oldest data key (used by Backup → prebuild restore).
  var snapshot=function(st){return Promise.all([st.get(KS),st.get(KB)]).then(function(r){
    if(r[0]&&!r[1])return st.set(KB,r[0].value).then(function(){try{localStorage.setItem(KB+"-at",new Date().toISOString())}catch(e){}});
  }).catch(function(e){setDetail('backup skipped: '+e.message)})};
  var ready=openKV().then(function(db){return migrate(db).then(function(){return kvStore(db)})}).catch(function(e){
    console.warn('IndexedDB storage unavailable, using localStorage:',e);
    if(localStorage.getItem(MIG)==="1"){
      // Data was already moved to IndexedDB; an empty localStorage store would show a blank app.
      try{alert("⚠ Couldn't open the app's database ("+(e&&e.message||e)+"). Your data has not been changed. Close the app completely and open it again.")}catch(e2){}
      throw e;
    }
    return lsStore;
  });
  ready.then(snapshot).catch(function(){});
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(function(p){if(!p)return navigator.storage.persist()}).catch(function(){})}catch(e){}
  var via=function(m){return function(){var a=arguments;return ready.then(function(st){return st[m].apply(st,a)})}};
  window.storage={get:via("get"),set:via("set"),delete:via("delete"),list:via("list"),ready:ready};
  setStatus('listening for errors');
  window.addEventListener('error',function(e){
    showErr((e.error&&e.error.message||e.message||'unknown error')+(e.filename?'\n@ '+e.filename.split('/').pop()+':'+e.lineno:''));
  });
  window.addEventListener('unhandledrejection',function(e){
    showErr('Async: '+(e.reason&&e.reason.message||String(e.reason)||'unknown'));
  });
  setStatus('waiting for app');
  var w=setInterval(function(){
    var r=document.getElementById('root');
    if(r&&r.firstChild){
      clearInterval(w);
      var s=document.getElementById('splash');
      if(s){s.style.transition='opacity 300ms';s.style.opacity='0';s.style.pointerEvents='none';setTimeout(function(){s.parentNode&&s.parentNode.removeChild(s)},400)}
    }
  },50);
  var phase='';
  setTimeout(function(){if(!document.getElementById('root').firstChild){setStatus('still loading...');setDetail('Modules are taking a while. If this hangs, your network may be blocking esm.sh. Wait 5 more seconds.')}},4000);
  setTimeout(function(){
    var r=document.getElementById('root');
    if(r&&!r.firstChild){
      showErr('App did not mount within 12 seconds.\n\nLikely causes:\n1. React failed to load from esm.sh\n2. Script never ran (importmap unsupported?)\n3. Silent runtime error before render\n\nTry: hard refresh, check network.');
    }
  },12000);
})();
