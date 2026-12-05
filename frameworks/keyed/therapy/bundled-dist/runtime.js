(function(){
var _dart={stackTraceGetCurrent:function(){return new Error().stack||'';},stackTraceToString:function(t){return String(t);},print:function(s){console.log(s);},stringFromAsciiBytes:function(){return '';},stringFromCharCodeArray:function(){return '';}};
window.__tw_ext=window.__tw_ext||{};
window.__tw={
io:function(el){var _n={},_f={},_fb={},_st={s:''};var _cv=el.querySelector('canvas')||document.createElement('canvas');var _fp=window.__tw_canvas_presenter?window.__tw_canvas_presenter(_cv):null;var _target=_fp?_fp.target:_cv;var c2d=window.__tw_canvas_glue?window.__tw_canvas_glue(_target):{};var io={_n:_n,_f:_f,_fb:_fb,_st:_st,setStr:function(v){_st.s=(v===null||v===undefined)?'':String(v);},dart:_dart,Math:{pow:Math.pow},dom:{
set_text_i64:function(hk,v){if(_n[hk])_n[hk].textContent=String(Number(v));},
set_text_f64:function(hk,v){if(_n[hk])_n[hk].textContent=String(v);},
set_text_bool:function(hk,v){if(_n[hk])_n[hk].textContent=v?'true':'false';},
set_text_str:function(hk,s){if(_n[hk])_n[hk].textContent=s;},
set_value_i64:function(hk,v){if(_n[hk])_n[hk].value=String(Number(v));},
set_value_f64:function(hk,v){if(_n[hk])_n[hk].value=String(v);},
set_value_bool:function(hk,v){if(_n[hk])_n[hk].value=v?'true':'false';},
set_value_str:function(hk,s){if(_n[hk])_n[hk].value=s;},
set_class_i64:function(hk,v){if(_n[hk])_n[hk].className=String(Number(v));},
set_class_f64:function(hk,v){if(_n[hk])_n[hk].className=String(v);},
set_class_bool:function(hk,v){if(_n[hk])_n[hk].className=v?'true':'false';},
set_class_str:function(hk,s){if(_n[hk])_n[hk].className=s;},
set_attr_str:function(hk,a,v){var el=_n[hk];if(el){if(a==='disabled'||a==='checked'||a==='selected'||a==='open'||a==='readonly'||a==='required'){var on=(v!==''&&v!=='false');if(on){el.setAttribute(a,v==='true'?'':v);if(a in el)el[a]=true;}else{el.removeAttribute(a);if(a in el)el[a]=false;}}else{el.setAttribute(a,v);}};},
set_dialog_open:function(hk,v){var d=_n[hk];if(d){if(v){if(!d.open&&d.showModal)d.showModal();}else{if(d.open&&d.close)d.close();}};},
set_inner_html:function(hk,h){if(_n[hk])_n[hk].innerHTML=h;},
show_swap:function(hk,s){var c=_n[hk],f=_f[hk];if(c&&f){if(s){while(f.firstChild)c.appendChild(f.firstChild);}else{while(c.firstChild)f.appendChild(c.firstChild);}};},
show_swap_fb:function(hk,fbhk,s){var c=_n[hk],f=_f[hk],fc=_n[fbhk],ff=_fb[hk];if(c&&f&&fc&&ff){if(s){while(fc.firstChild)ff.appendChild(fc.firstChild);while(f.firstChild)c.appendChild(f.firstChild);}else{while(c.firstChild)f.appendChild(c.firstChild);while(ff.firstChild)fc.appendChild(ff.firstChild);}};},
take_str:function(){return _st.s;}
},canvas2d:c2d,present:_fp?function(){_fp.present();}:function(){}};for(var k in window.__tw_ext){if(typeof window.__tw_ext[k]==='function'){var mod=window.__tw_ext[k](el,io);if(mod&&typeof mod==='object'){for(var mk in mod){io[mk]=mod[mk];}}}}return io;}
};
})();