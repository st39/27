(function(){
  if(window.__stLoaded) return;
  window.__stLoaded = true;
  window.__stVer = 2;

  var cs = document.currentScript;
  var appId = (cs && cs.getAttribute('data-id')) || (document.title || 'default').trim().toLowerCase();
  var bridgeUrl = (cs && cs.getAttribute('data-b')) || (cs && cs.src ? cs.src.replace(/[^/]+(\?.*)?$/, 'bridge.svg') : '');
  var force = cs && cs.getAttribute('data-force') === '1';

  function runDeferred(){
    var list = document.querySelectorAll('script[type="b"]');
    if(!list.length) return;
    var dcl = [], wl = [];
    var oldOnLoad = window.onload;
    var rawDocAdd = document.addEventListener;
    var rawWinAdd = window.addEventListener;
    document.addEventListener = function(t, fn, o){
      if(t === 'DOMContentLoaded' && document.readyState !== 'loading'){ dcl.push(fn); return; }
      return rawDocAdd.apply(this, arguments);
    };
    window.addEventListener = function(t, fn, o){
      if(t === 'load' && document.readyState === 'complete'){ wl.push(fn); return; }
      return rawWinAdd.apply(this, arguments);
    };
    var idx = 0;
    function next(){
      if(idx >= list.length){
        document.addEventListener = rawDocAdd;
        window.addEventListener = rawWinAdd;
        dcl.forEach(function(fn){ try{ fn(new Event('DOMContentLoaded')); }catch(_){} });
        if(document.readyState === 'complete'){
          if(typeof window.onload === 'function' && window.onload !== oldOnLoad){
            try{ window.onload(new Event('load')); }catch(_){}
          }
          wl.forEach(function(fn){ try{ fn(new Event('load')); }catch(_){} });
        }
        return;
      }
      var old = list[idx++];
      var ns = document.createElement('script');
      for(var i = 0; i < old.attributes.length; i++){
        var a = old.attributes[i];
        if(a.name === 'type') continue;
        if(a.name === 'data-type') ns.type = a.value;
        else ns.setAttribute(a.name, a.value);
      }
      if(old.src){
        ns.async = false;
        ns.onload = ns.onerror = next;
        old.parentNode.replaceChild(ns, old);
      } else {
        ns.textContent = old.textContent;
        old.parentNode.replaceChild(ns, old);
        next();
      }
    }
    next();
  }

  var originStr = '';
  try{ originStr = location.origin || ''; }catch(_){}
  var needBridge = force || /-atari-embeds\.googleusercontent\.com$/i.test(originStr);
  if(!needBridge || !bridgeUrl){
    if(document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', runDeferred, { once: true });
    } else {
      runDeferred();
    }
    return;
  }

  var MD5_K = (function(){
    var k = new Int32Array(64);
    for(var i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    return k;
  })();
  var MD5_S = [7,12,17,22, 5,9,14,20, 4,11,16,23, 6,10,15,21];

  function md5(str){
    var bytes = new TextEncoder().encode(str);
    var origLen = bytes.length;
    var padLen = (((origLen + 8) >> 6) + 1) << 6;
    var buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[origLen] = 0x80;
    var bitLen = origLen * 8;
    buf[padLen - 8] = bitLen & 255;
    buf[padLen - 7] = (bitLen >>> 8) & 255;
    buf[padLen - 6] = (bitLen >>> 16) & 255;
    buf[padLen - 5] = (bitLen >>> 24) & 255;
    var hi = Math.floor(origLen / 536870912);
    buf[padLen - 4] = hi & 255;
    buf[padLen - 3] = (hi >>> 8) & 255;
    buf[padLen - 2] = (hi >>> 16) & 255;
    buf[padLen - 1] = (hi >>> 24) & 255;
    var a0 = 0x67452301 | 0, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476 | 0;
    var M = new Int32Array(16);
    for(var off = 0; off < padLen; off += 64){
      for(var j = 0; j < 16; j++){
        var p = off + (j << 2);
        M[j] = buf[p] | (buf[p + 1] << 8) | (buf[p + 2] << 16) | (buf[p + 3] << 24);
      }
      var a = a0, b = b0, c = c0, d = d0;
      for(var i = 0; i < 64; i++){
        var f, g;
        if(i < 16){ f = (b & c) | (~b & d); g = i; }
        else if(i < 32){ f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
        else if(i < 48){ f = b ^ c ^ d; g = (3 * i + 5) & 15; }
        else { f = c ^ (b | ~d); g = (7 * i) & 15; }
        var tmp = (a + f + MD5_K[i] + M[g]) | 0;
        var s = MD5_S[((i >> 4) << 2) + (i & 3)];
        a = d; d = c; c = b;
        b = (b + ((tmp << s) | (tmp >>> (32 - s)))) | 0;
      }
      a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
    }
    var out = '', st = [a0, b0, c0, d0];
    for(var x = 0; x < 4; x++){
      var v = st[x];
      for(var y = 0; y < 4; y++) out += ('0' + ((v >>> (y << 3)) & 255).toString(16)).slice(-2);
    }
    return out;
  }

  var rawUrl = '';
  try{ rawUrl = document.URL || location.href || ''; }catch(_){}
  var isBlob = /^blob:/i.test(rawUrl);
  var urlHashOrder = ['dir0', 'dir1', 'orig', 'orig1', 'borig', 'borig1', 'noq', 'noq1', 'noh', 'full', 'nbdir0', 'nbdir1', 'nbnoq', 'nbnoq1', 'hdir0', 'hdir1', 'hnoq', 'host', 'host1'];
  var urlHashes = (function(){
    var noh = rawUrl.split('#')[0];
    var noq = noh.split('?')[0];
    var ls = noq.lastIndexOf('/');
    var dir0 = ls > 0 ? noq.slice(0, ls) : noq;
    var dir1 = ls >= 0 ? noq.slice(0, ls + 1) : noq;
    var nb = noq.replace(/^blob:/i, '');
    var nbls = nb.lastIndexOf('/');
    var nbdir0 = nbls > 0 ? nb.slice(0, nbls) : nb;
    var nbdir1 = nbls >= 0 ? nb.slice(0, nbls + 1) : nb;
    var hnoq = nb.replace(/^[a-z]+:\/\//i, '');
    var hls = hnoq.lastIndexOf('/');
    var hdir0 = hls > 0 ? hnoq.slice(0, hls) : hnoq;
    var hdir1 = hls >= 0 ? hnoq.slice(0, hls + 1) : hnoq;
    var host = '';
    try{ host = location.hostname || (originStr ? new URL(originStr).hostname : ''); }catch(_){}
    var map = {
      dir0: md5(dir0),
      dir1: md5(dir1),
      orig: originStr ? md5(originStr) : '',
      orig1: originStr ? md5(originStr + '/') : '',
      borig: originStr ? md5('blob:' + originStr) : '',
      borig1: originStr ? md5('blob:' + originStr + '/') : '',
      noq: md5(noq),
      noq1: md5(noq + '/'),
      noh: md5(noh),
      full: md5(rawUrl),
      nbdir0: md5(nbdir0),
      nbdir1: md5(nbdir1),
      nbnoq: md5(nb),
      nbnoq1: md5(nb + '/'),
      hdir0: md5(hdir0),
      hdir1: md5(hdir1),
      hnoq: md5(hnoq),
      host: host ? md5(host) : '',
      host1: host ? md5(host + '/') : ''
    };
    var rev = {};
    for(var i = 0; i < urlHashOrder.length; i++){
      var k = urlHashOrder[i], h = map[k];
      if(h && !rev[h]) rev[h] = k;
    }
    return { map: map, rev: rev };
  })();

  function dedupHashes(modes){
    var out = [], seen = {};
    for(var i = 0; i < modes.length; i++){
      var h = urlHashes.map[modes[i]];
      if(h && !seen[h]){ seen[h] = 1; out.push(h); }
    }
    return out;
  }

  var activeIdbfsHash = null;

  function normalizeIdbfsForSave(stores){
    for(var i = 0; i < stores.length; i++){
      var s = stores[i];
      if(s.name !== 'FILE_DATA' || !s.keys || !s.keys.length) continue;
      var chosenHash = null, chosenMode = null;
      if(activeIdbfsHash && urlHashes.rev[activeIdbfsHash]){
        chosenHash = activeIdbfsHash;
        chosenMode = urlHashes.rev[activeIdbfsHash];
      } else {
        var bestTs = -1;
        for(var k = 0; k < s.keys.length; k++){
          var key = s.keys[k];
          if(typeof key !== 'string') continue;
          var m = key.match(/^\/idbfs\/([0-9a-f]{32})(\/|$)/i);
          if(!m) continue;
          var h = m[1].toLowerCase();
          if(!urlHashes.rev[h]) continue;
          var v = s.vals[k];
          var ts = v && v.timestamp ? +new Date(v.timestamp) : 0;
          if(ts > bestTs){
            bestTs = ts;
            chosenHash = h;
            chosenMode = urlHashes.rev[h];
          }
        }
      }
      if(!chosenHash) continue;
      var tag = isBlob ? '__GS_any__' : ('__GS_' + chosenMode + '__');
      var nk = [], nv = [];
      for(var k = 0; k < s.keys.length; k++){
        var key = s.keys[k];
        if(typeof key === 'string'){
          if(/^\/idbfs\/__GS_/i.test(key)) continue;
          var m = key.match(/^\/idbfs\/([0-9a-f]{32})(\/.*)?$/i);
          if(m){
            if(m[1].toLowerCase() !== chosenHash) continue;
            nk.push('/idbfs/' + tag + (m[2] || ''));
            nv.push(s.vals[k]);
            continue;
          }
        }
        nk.push(key);
        nv.push(s.vals[k]);
      }
      s.keys = nk;
      s.vals = nv;
    }
  }

  var skipDb = /^(UnityCache|emscripten_cache|workbox-|firebaseLocalStorageDb)/i;
  var rawLsSet = Storage.prototype.setItem;
  var rawLsRem = Storage.prototype.removeItem;
  var rawLsClr = Storage.prototype.clear;
  var rawIdbOpen = IDBFactory.prototype.open;
  var rawIdbDel = IDBFactory.prototype.deleteDatabase;
  var rawDbTx = IDBDatabase.prototype.transaction;
  var rawPut = IDBObjectStore.prototype.put;
  var rawAdd = IDBObjectStore.prototype.add;
  var rawDel = IDBObjectStore.prototype.delete;
  var rawClr = IDBObjectStore.prototype.clear;
  var rawCurUpd = IDBCursor.prototype.update;
  var rawCurDel = IDBCursor.prototype.delete;

  var ready = false;
  var synced = false;
  var hydrating = false;
  var bridgeWin = null;
  var frame = null;
  var lastLs = {};
  var lsTimer = null;
  var dbTimers = {};
  var mainDbs = {};
  var resolveReady;
  var readyPromise = new Promise(function(r){ resolveReady = r; });

  function finishReady(){
    if(ready) return;
    ready = true;
    resolveReady();
  }

  function readLs(){
    var o = {};
    try{
      for(var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i);
        o[k] = localStorage.getItem(k);
      }
    }catch(_){}
    return o;
  }

  function sameObj(a, b){
    var ka = Object.keys(a), kb = Object.keys(b);
    if(ka.length !== kb.length) return false;
    for(var i = 0; i < ka.length; i++){
      if(a[ka[i]] !== b[ka[i]]) return false;
    }
    return true;
  }

  function send(msg){
    if(!bridgeWin) return;
    msg._gs = 1;
    msg.g = appId;
    try{ bridgeWin.postMessage(msg, '*'); }catch(_){}
  }

  function syncLs(){
    if(!synced || !bridgeWin || hydrating) return;
    var cur = readLs();
    if(sameObj(cur, lastLs)) return;
    lastLs = cur;
    send({ t: 'ls', d: cur });
  }

  function scheduleLsSync(){
    if(!synced || hydrating) return;
    clearTimeout(lsTimer);
    lsTimer = setTimeout(syncLs, 200);
  }

  function hydrateLs(data){
    if(data === null || data === undefined){
      lastLs = {};
      return;
    }
    hydrating = true;
    try{
      rawLsClr.call(localStorage);
      var keys = Object.keys(data);
      for(var i = 0; i < keys.length; i++){
        rawLsSet.call(localStorage, keys[i], data[keys[i]]);
      }
    }catch(_){}
    lastLs = readLs();
    hydrating = false;
  }

  function hydrateOneDb(name, info){
    return new Promise(function(res){
      if(!name || skipDb.test(name) || !info || !info.stores) return res();
      var req;
      try{ req = rawIdbOpen.call(indexedDB, name, info.version || 1); }catch(_){ return res(); }
      req.onupgradeneeded = function(){
        var db = req.result;
        for(var i = 0; i < info.stores.length; i++){
          var s = info.stores[i];
          var st;
          if(!db.objectStoreNames.contains(s.name)){
            var opts = {};
            if(s.keyPath !== null && s.keyPath !== undefined) opts.keyPath = s.keyPath;
            if(s.autoIncrement) opts.autoIncrement = true;
            st = db.createObjectStore(s.name, opts);
          } else {
            st = req.transaction.objectStore(s.name);
          }
          if(s.indexes){
            for(var j = 0; j < s.indexes.length; j++){
              var ix = s.indexes[j];
              if(!st.indexNames.contains(ix.name)){
                st.createIndex(ix.name, ix.keyPath, { unique: !!ix.unique, multiEntry: !!ix.multiEntry });
              }
            }
          }
        }
      };
      req.onsuccess = function(){
        var db = req.result;
        var names = [];
        for(var i = 0; i < info.stores.length; i++){
          if(db.objectStoreNames.contains(info.stores[i].name)) names.push(info.stores[i].name);
        }
        if(!names.length){ db.close(); return res(); }
        try{
          var tx = rawDbTx.call(db, names, 'readwrite');
          for(var i = 0; i < info.stores.length; i++){
            var s = info.stores[i];
            if(!db.objectStoreNames.contains(s.name)) continue;
            var st = tx.objectStore(s.name);
            rawClr.call(st);
            var hasKp = s.keyPath !== null && s.keyPath !== undefined;
            var isIdbfsData = name === '/idbfs' && s.name === 'FILE_DATA';
            var hasPlaceholder = false;
            if(isIdbfsData){
              for(var k = 0; k < s.keys.length; k++){
                if(typeof s.keys[k] === 'string' && /^\/idbfs\/__GS_/i.test(s.keys[k])){
                  hasPlaceholder = true;
                  break;
                }
              }
            }
            for(var k = 0; k < s.vals.length; k++){
              if(hasKp){
                rawPut.call(st, s.vals[k]);
              } else {
                var key = s.keys[k];
                if(isIdbfsData && typeof key === 'string'){
                  var km = key.match(/^\/idbfs\/__GS_([a-z0-9_]+)__(\/.*)?$/i);
                  if(km){
                    var targets;
                    if(isBlob){
                      targets = dedupHashes(['dir0', 'dir1', 'orig', 'orig1', 'noq', 'nbnoq']);
                    } else if(km[1] !== 'any' && urlHashes.map[km[1]]){
                      targets = [urlHashes.map[km[1]]];
                    } else {
                      targets = dedupHashes(['dir0', 'dir1', 'orig', 'noq']);
                    }
                    var suffix = km[2] || '';
                    for(var t = 0; t < targets.length; t++){
                      rawPut.call(st, s.vals[k], '/idbfs/' + targets[t] + suffix);
                    }
                    continue;
                  }
                  if(hasPlaceholder && /^\/idbfs\/[0-9a-f]{32}(\/|$)/i.test(key)) continue;
                }
                rawPut.call(st, s.vals[k], key);
              }
            }
          }
          tx.oncomplete = tx.onerror = tx.onabort = function(){ db.close(); res(); };
        }catch(_){
          db.close();
          res();
        }
      };
      req.onerror = req.onblocked = function(){ res(); };
    });
  }

  function hydrateIdb(map){
    if(!map) return Promise.resolve();
    var names = Object.keys(map);
    if(!names.length) return Promise.resolve();
    hydrating = true;
    return Promise.all(names.map(function(n){ return hydrateOneDb(n, map[n]); }))
      .then(function(){ hydrating = false; })
      .catch(function(){ hydrating = false; });
  }

  function dumpDb(name){
    if(!synced || !bridgeWin || hydrating || !name || skipDb.test(name)) return;
    var req;
    try{ req = rawIdbOpen.call(indexedDB, name); }catch(_){ return; }
    req.onupgradeneeded = function(){
      try{ req.transaction.abort(); }catch(_){}
    };
    req.onsuccess = function(){
      var db = req.result;
      var names = Array.prototype.slice.call(db.objectStoreNames);
      if(!names.length){ db.close(); return; }
      try{
        var tx = rawDbTx.call(db, names, 'readonly');
        var stores = [];
        names.forEach(function(sn){
          var st = tx.objectStore(sn);
          var idxs = [];
          for(var i = 0; i < st.indexNames.length; i++){
            var ix = st.index(st.indexNames[i]);
            idxs.push({ name: ix.name, keyPath: ix.keyPath, unique: ix.unique, multiEntry: ix.multiEntry });
          }
          var entry = { name: sn, keyPath: st.keyPath, autoIncrement: st.autoIncrement, indexes: idxs, keys: [], vals: [] };
          stores.push(entry);
          var kr = st.getAllKeys();
          var vr = st.getAll();
          kr.onsuccess = function(){ entry.keys = kr.result; };
          vr.onsuccess = function(){ entry.vals = vr.result; };
        });
        tx.oncomplete = function(){
          var v = db.version;
          db.close();
          if(name === '/idbfs') normalizeIdbfsForSave(stores);
          send({ t: 'db', n: name, d: { version: v, stores: stores } });
        };
        tx.onerror = tx.onabort = function(){ db.close(); };
      }catch(_){
        db.close();
      }
    };
  }

  function scheduleDbSync(name){
    if(!synced || hydrating || !name || skipDb.test(name)) return;
    clearTimeout(dbTimers[name]);
    dbTimers[name] = setTimeout(function(){
      delete dbTimers[name];
      dumpDb(name);
    }, 350);
  }

  function sweepWorkerDbs(){
    if(!synced || !bridgeWin || hydrating || !indexedDB.databases) return;
    indexedDB.databases().then(function(list){
      for(var i = 0; i < list.length; i++){
        var n = list[i] && list[i].name;
        if(n && !mainDbs[n] && !skipDb.test(n)) dumpDb(n);
      }
    }).catch(function(){});
  }

  function wrapEvt(e, target){
    if(typeof Proxy !== 'function') return e;
    return new Proxy(e, {
      get: function(obj, prop){
        if(prop === 'target' || prop === 'currentTarget' || prop === 'srcElement') return target;
        var v = obj[prop];
        return typeof v === 'function' ? v.bind(obj) : v;
      }
    });
  }

  Storage.prototype.setItem = function(){
    var r = rawLsSet.apply(this, arguments);
    try{ if(this === localStorage) scheduleLsSync(); }catch(_){}
    return r;
  };
  Storage.prototype.removeItem = function(){
    var r = rawLsRem.apply(this, arguments);
    try{ if(this === localStorage) scheduleLsSync(); }catch(_){}
    return r;
  };
  Storage.prototype.clear = function(){
    var r = rawLsClr.apply(this, arguments);
    try{ if(this === localStorage) scheduleLsSync(); }catch(_){}
    return r;
  };

  function markStore(raw, trackKey){
    return function(val, key){
      if(this.transaction){
        this.transaction._gsDirty = true;
        if(trackKey && !hydrating && typeof key === 'string' && this.name === 'FILE_DATA' && this.transaction.db && this.transaction.db.name === '/idbfs'){
          var m = key.match(/^\/idbfs\/([0-9a-f]{32})(\/|$)/i);
          if(m) activeIdbfsHash = m[1].toLowerCase();
        }
      }
      return raw.apply(this, arguments);
    };
  }
  function markCursor(raw){
    return function(){
      var s = this.source;
      var tx = s && (s.transaction || (s.objectStore && s.objectStore.transaction));
      if(tx) tx._gsDirty = true;
      return raw.apply(this, arguments);
    };
  }
  IDBObjectStore.prototype.put = markStore(rawPut, true);
  IDBObjectStore.prototype.add = markStore(rawAdd, true);
  IDBObjectStore.prototype.delete = markStore(rawDel, false);
  IDBObjectStore.prototype.clear = markStore(rawClr, false);
  IDBCursor.prototype.update = markCursor(rawCurUpd);
  IDBCursor.prototype.delete = markCursor(rawCurDel);

  IDBDatabase.prototype.transaction = function(){
    var tx = rawDbTx.apply(this, arguments);
    var dbName = this.name;
    if(dbName && !skipDb.test(dbName)){
      mainDbs[dbName] = true;
      if(tx.mode === 'readwrite'){
        tx.addEventListener('complete', function(){
          if(tx._gsDirty) scheduleDbSync(dbName);
        });
      }
    }
    return tx;
  };

  IDBFactory.prototype.deleteDatabase = function(name){
    if(synced && name && !hydrating && !skipDb.test(name)) send({ t: 'deldb', n: name });
    return rawIdbDel.apply(this, arguments);
  };

  IDBFactory.prototype.open = function(name){
    var skip = typeof name === 'string' && skipDb.test(name);
    if(!skip && typeof name === 'string') mainDbs[name] = true;
    if(ready || skip) return rawIdbOpen.apply(this, arguments);
    var args = arguments;
    var listeners = [];
    var p = {
      readyState: 'pending',
      result: undefined,
      error: null,
      transaction: null,
      source: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
      onblocked: null,
      addEventListener: function(t, fn, o){
        listeners.push([t, fn, o]);
      },
      removeEventListener: function(t, fn){
        listeners = listeners.filter(function(x){ return !(x[0] === t && x[1] === fn); });
      },
      dispatchEvent: function(){ return true; }
    };
    readyPromise.then(function(){
      var real = rawIdbOpen.apply(indexedDB, args);
      ['upgradeneeded', 'success', 'error', 'blocked'].forEach(function(t){
        real.addEventListener(t, function(e){
          p.readyState = real.readyState;
          try{ p.result = real.result; }catch(_){}
          try{ p.error = real.error; }catch(_){}
          p.transaction = real.transaction;
          var we = wrapEvt(e, p);
          var h = p['on' + t];
          if(typeof h === 'function') h.call(p, we);
          var cur = listeners.slice();
          for(var i = 0; i < cur.length; i++){
            var l = cur[i];
            if(l[0] !== t) continue;
            if(l[2] && l[2].once){
              var pos = listeners.indexOf(l);
              if(pos !== -1) listeners.splice(pos, 1);
            }
            if(typeof l[1] === 'function') l[1].call(p, we);
            else if(l[1] && typeof l[1].handleEvent === 'function') l[1].handleEvent(we);
          }
        });
      });
    });
    return p;
  };

  var failTimer = setTimeout(finishReady, 800);

  window.addEventListener('message', function(e){
    var src = bridgeWin || (frame && frame.contentWindow);
    if(!src || e.source !== src) return;
    var m = e.data;
    if(!m || m._gs !== 1) return;
    if(m.t === 'ready'){
      bridgeWin = frame.contentWindow;
      clearTimeout(failTimer);
      failTimer = setTimeout(finishReady, 3000);
      send({ t: 'init' });
    } else if(m.t === 'fail'){
      clearTimeout(failTimer);
      finishReady();
    } else if(m.t === 'data'){
      clearTimeout(failTimer);
      var hadLs = m.d && m.d.ls !== null && m.d.ls !== undefined;
      hydrateLs(m.d && m.d.ls);
      hydrateIdb(m.d && m.d.idb).then(function(){
        synced = true;
        finishReady();
        if(!hadLs) scheduleLsSync();
      });
    }
  });

  var openerBridge = null;
  try{
    if(window.opener && !window.opener.closed && typeof window.opener.__uiBridge === 'function'){
      openerBridge = window.opener.__uiBridge;
    }
  }catch(_){}

  if(openerBridge){
    openerBridge(bridgeUrl, function(win){
      if(ready) return;
      if(!win){ clearTimeout(failTimer); finishReady(); return; }
      bridgeWin = win;
      clearTimeout(failTimer);
      failTimer = setTimeout(finishReady, 3000);
      send({ t: 'init' });
    });
  } else {
    frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
    frame.onerror = function(){ clearTimeout(failTimer); finishReady(); };
    frame.src = bridgeUrl;
    (document.body || document.documentElement).appendChild(frame);
  }

  function flushAll(){
    clearTimeout(lsTimer);
    syncLs();
    Object.keys(dbTimers).forEach(function(n){
      clearTimeout(dbTimers[n]);
      delete dbTimers[n];
      dumpDb(n);
    });
    sweepWorkerDbs();
  }
  setInterval(syncLs, 2500);
  setInterval(sweepWorkerDbs, 15000);
  document.addEventListener('visibilitychange', function(){ if(document.hidden) flushAll(); });
  window.addEventListener('pagehide', flushAll);

  var domReady = document.readyState === 'loading'
    ? new Promise(function(r){ document.addEventListener('DOMContentLoaded', r, { once: true }); })
    : Promise.resolve();
  Promise.all([readyPromise, domReady]).then(runDeferred);
})();