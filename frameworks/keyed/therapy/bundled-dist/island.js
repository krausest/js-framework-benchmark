(function() {
  window.TherapyHydrate = window.TherapyHydrate || {};
  window.TherapyObserve = window.TherapyObserve || {};
  function hydrate_krausestbench() {
    var _t = arguments[0] && arguments[0].nodeType === 1 ? arguments[0] : null;
    var _list = _t ? [_t] : Array.prototype.slice.call(document.querySelectorAll('[data-component="krausestbench"]:not([data-hydrated]):not([data-hydrating])'));
    _list.forEach(function(island) {
      if (island.dataset.hydrated || island.dataset.hydrating) return;
      island.dataset.hydrating = "true";
      var _ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
      island._therapyAbort = _ac;
      island._therapyUnsubs = [];
      function _repErr(e){console.error('[therapy] WASM runtime error in krausestbench:',e);if(window.__therapyDev&&window.TherapyWS&&window.TherapyWS.reportRuntimeError){window.TherapyWS.reportRuntimeError("krausestbench",e);}}
      var _io = __tw.io(island);
      var _kf_r = {}, _kf_s = {}, _kf_tpl = {}, _kf_cls = {}, _kf_sel = {};
      var _t1=document.createElement('template');_t1.innerHTML='<tr><td class="col-md-1"> </td><td class="col-md-4"><a> </a></td><td class="col-md-1"><a><span aria-hidden="true" class="glyphicon glyphicon-remove"></span></a></td><td class="col-md-6"></td></tr>';
      _kf_tpl[1]=_t1.content.firstChild;
      _kf_r[1]=[];_kf_s[1]=[];_kf_sel[1]=[];
      _kf_cls[1]=['','danger'];
      function _kf_mk_1(d,k,v){var tr=_kf_tpl[1].cloneNode(true);tr._k=k;_kf_r[1][d]=tr;_kf_sel[1][d]=tr;var slots=_kf_s[1];tr.firstChild.firstChild.nodeValue=k;var s0=tr.firstChild.nextSibling.firstChild.firstChild;s0.nodeValue=v;slots[d]=s0;return tr;}
      function _kf_upd_1(d,si,v){var s=_kf_s[1][d];if(s)s.nodeValue=v;}
      _io.kfor={
  clear:function(f,hk){var n=_io._n[hk];if(n)n.textContent='';_kf_r[f]=[];_kf_s[f]=[];_kf_sel[f]=[];},
  create_i64_str:function(f,hk,d,kb,v,bd){var k=Number(kb),tr;if(f===1)tr=_kf_mk_1(d,k,v);var n=_io._n[hk];if(n&&tr){if(bd>=0)n.insertBefore(tr,_kf_r[f][bd]);else n.appendChild(tr);}},
  create_batch:function(f,hk,cnt,packed,bd){var tb=_io._n[hk];if(!tb)return;if(f===1){var tpl=_kf_tpl[1],rows=_kf_r[1],slots=_kf_s[1],sels=_kf_sel[1],pos=0;var ref=bd>=0?rows[bd]:null;for(var i=0;i<cnt;i++){var d=(packed.charCodeAt(pos)|(packed.charCodeAt(pos+1)<<16))|0;var k=packed.charCodeAt(pos+2)+packed.charCodeAt(pos+3)*65536+packed.charCodeAt(pos+4)*4294967296;var sl=packed.charCodeAt(pos+5);pos+=6;var v=packed.slice(pos,pos+sl);pos+=sl;var tr=tpl.cloneNode(true);tr._k=k;rows[d]=tr;sels[d]=tr;tr.firstChild.firstChild.nodeValue=k;var s0=tr.firstChild.nextSibling.firstChild.firstChild;s0.nodeValue=v;slots[d]=s0;if(ref)tb.insertBefore(tr,ref);else tb.appendChild(tr);}}},
  create_row:function(f,hk,d,kb,bd){var k=Number(kb),tr;var n=_io._n[hk];if(n&&tr){if(bd>=0)n.insertBefore(tr,_kf_r[f][bd]);else n.appendChild(tr);}},
  move_before:function(f,hk,d,bd){var n=_io._n[hk],r=_kf_r[f];if(n&&r[d])n.insertBefore(r[d],bd>=0?r[bd]:null);},
  remove:function(f,d){var r=_kf_r[f];if(r[d]){r[d].remove();r[d]=null;_kf_s[f][d]=null;_kf_sel[f][d]=null;}},
  set_slot_str:function(f,d,si,v){if(f===1)_kf_upd_1(d,si,v);},
  set_slot_i64:function(f,d,si,vb){var v=String(Number(vb));if(f===1)_kf_upd_1(d,si,v);},
  set_slot_f64:function(f,d,si,vn){var v=String(vn);if(f===1)_kf_upd_1(d,si,v);},
  set_slot_bool:function(f,d,si,vb){var v=vb?'true':'false';if(f===1)_kf_upd_1(d,si,v);},
  set_class:function(f,d,on){var el=_kf_sel[f][d]||_kf_r[f][d];if(el)el.className=_kf_cls[f][on?1:0];}
};
      island._hydrationPromise = (WebAssembly.instantiateStreaming ? WebAssembly.instantiateStreaming(fetch("island.wasm"), _io, {builtins:['js-string']}) : fetch("island.wasm").then(function(r){return r.arrayBuffer();}).then(function(b){return WebAssembly.instantiate(b, _io, {builtins:['js-string']});})).then(function(result) {
        var ex = result.instance.exports;
        island._wasmExports = ex;
        island.dataset.hydrated = "true";
        delete island.dataset.hydrating;
        var hk_9 = island.querySelector('[data-hk="9"]');
        _io._n[9] = hk_9;
        var hk_11 = island.querySelector('[data-hk="11"]');
        _io._n[11] = hk_11;
        var hk_13 = island.querySelector('[data-hk="13"]');
        _io._n[13] = hk_13;
        var hk_15 = island.querySelector('[data-hk="15"]');
        _io._n[15] = hk_15;
        var hk_17 = island.querySelector('[data-hk="17"]');
        _io._n[17] = hk_17;
        var hk_19 = island.querySelector('[data-hk="19"]');
        _io._n[19] = hk_19;
        var hk_21 = island.querySelector('[data-hk="21"]');
        _io._n[21] = hk_21;
        if(hk_21)hk_21.addEventListener('click',function(e){var t=e.target,row=t;while(row&&row!==hk_21&&row.tagName!=='TR'){row=row.parentNode;}if(!row||row===hk_21||row._k===undefined)return;if(row.firstChild.nextSibling.firstChild&&(row.firstChild.nextSibling.firstChild===t||row.firstChild.nextSibling.firstChild.contains(t))){try{ex._kfh_1_0(BigInt(row._k));_io.present();}catch(err){_repErr(err);}return;}if(row.firstChild.nextSibling.nextSibling.firstChild&&(row.firstChild.nextSibling.nextSibling.firstChild===t||row.firstChild.nextSibling.nextSibling.firstChild.contains(t))){try{ex._kfh_1_1(BigInt(row._k));_io.present();}catch(err){_repErr(err);}return;}},_ac?{signal:_ac.signal}:false);
        hk_9.$$click = function(e){try{ex._hw1();_io.present();}catch(err){_repErr(err);}};
        hk_11.$$click = function(e){try{ex._hw2();_io.present();}catch(err){_repErr(err);}};
        hk_13.$$click = function(e){try{ex._hw3();_io.present();}catch(err){_repErr(err);}};
        hk_15.$$click = function(e){try{ex._hw4();_io.present();}catch(err){_repErr(err);}};
        hk_17.$$click = function(e){try{ex._hw5();_io.present();}catch(err){_repErr(err);}};
        hk_19.$$click = function(e){try{ex._hw6();_io.present();}catch(err){_repErr(err);}};
        island.addEventListener("click", function(e){var el=e.target;while(el&&el!==island){if(el.$$click){el.$$click(e);return;}el=el.parentNode;}}, _ac?{signal:_ac.signal}:false);
        try { ex._init(); _io.present(); } catch (err) { _repErr(err); }
      }).catch(function(e){delete island.dataset.hydrating;console.error('[therapy] WASM instantiation failed for krausestbench:',e);if(window.__therapyDev&&window.TherapyWS&&window.TherapyWS.reportRuntimeError){window.TherapyWS.reportRuntimeError("krausestbench",e);}});
    });
  }
  window.TherapyHydrate["krausestbench"] = hydrate_krausestbench;
  if (!window._therapyRouterHydrating) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ hydrate_krausestbench(); }); else hydrate_krausestbench(); }
})();