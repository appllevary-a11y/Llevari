/* LLV-AYUDA-V2 : Centro de soporte (igual que la app) */
(function(){
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function osc(){ try{ return matchMedia("(prefers-color-scheme: dark)").matches; }catch(e){ return false; } }
  function msg(t){
    var d=document.createElement("div");
    d.textContent=t;
    d.style.cssText="position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:rgba(20,20,30,.92);color:#fff;padding:10px 16px;border-radius:14px;font-size:14px;z-index:10050;max-width:80%;text-align:center";
    document.body.appendChild(d);
    setTimeout(function(){ d.remove(); },2200);
  }
  var old=document.getElementById("llvAyudaCss"); if(old) old.remove();
  var css=document.createElement("style"); css.id="llvAyudaCss";
  css.textContent=
    "#llvAyudaBtn{position:fixed;left:14px;bottom:96px;width:46px;height:46px;border-radius:50%;border:none;background:linear-gradient(135deg,#8B2BFF,#5A12D6);color:#fff;font-size:22px;font-weight:800;box-shadow:0 4px 14px rgba(91,33,182,.45);z-index:900;display:flex;align-items:center;justify-content:center;cursor:pointer}"+
    "#llvAyuda{position:fixed;inset:0;background:rgba(10,12,30,.55);z-index:10000;display:flex;align-items:flex-end;justify-content:center}"+
    "#llvAyuda .ay-card{width:100%;max-width:520px;max-height:85vh;overflow:auto;background:#fff;color:#1f2433;border-radius:22px 22px 0 0;padding:14px 14px 20px;box-shadow:0 -8px 30px rgba(0,0,0,.25);display:flex;flex-direction:column}"+
    "#llvAyuda .ay-card{position:relative}"+
    "#llvAyuda .ay-card.alto{height:85vh}"+
    "#llvAyuda .ay-conf{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;border-radius:22px 22px 0 0;z-index:5}"+
    "#llvAyuda .ay-conf-c{background:#fff;color:#1f2433;border-radius:18px;padding:18px;width:84%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.3)}"+
    "#llvAyuda .ay-conf-c p{margin:0 0 14px;font-size:15px;line-height:1.4}"+
    "#llvAyuda .ay-conf-c button{border:none;border-radius:12px;padding:11px 16px;margin:0 5px;font-size:15px;font-weight:700;background:rgba(120,120,140,.2);color:inherit}"+
    "#llvAyuda .ay-conf-c button.si{background:#E11D48;color:#fff}"+
    "#llvAyuda.oscuro .ay-conf-c{background:#2d3140;color:#eef0ff}"+
    "#llvAyuda .ay-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}"+
    "#llvAyuda .ay-top b{flex:1;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
    "#llvAyuda .ay-x,#llvAyuda .ay-back{border:none;background:rgba(120,120,140,.18);color:inherit;width:36px;height:36px;border-radius:50%;font-size:17px;flex:none}"+
    "#llvAyuda .ay-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:auto}"+
    "#llvAyuda .ay-sub{opacity:.7;font-size:14px;padding:4px 6px 8px}"+
    "#llvAyuda .ay-op{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:none;background:rgba(120,100,200,.09);color:inherit;border-radius:16px;padding:12px;margin:4px 0;font-size:15px;min-height:54px;white-space:pre-line}"+
    "#llvAyuda .ay-ic{width:36px;height:36px;border-radius:11px;background:#E8DDFF;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}"+
    "#llvAyuda .ay-t{flex:1}"+
    "#llvAyuda .ay-ar{color:#8B2BFF;font-size:22px;flex:none}"+
    "#llvAyuda .ay-resp{font-size:14px;line-height:1.45;opacity:.85;padding:2px 10px 8px}"+
    "#llvAyuda .ay-lista{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;padding:4px 2px}"+
    "#llvAyuda .ay-dia{text-align:center;font-size:12px;opacity:.6;margin:8px 0 2px}"+
    "#llvAyuda .ay-b{max-width:80%;padding:9px 12px;border-radius:18px;margin:4px 6px;font-size:15px;word-wrap:break-word;white-space:pre-wrap}"+
    "#llvAyuda .ay-b.yo{align-self:flex-end;background:linear-gradient(135deg,#8B2BFF,#5A12D6);color:#fff}"+
    "#llvAyuda .ay-b.el{align-self:flex-start;background:rgba(120,100,200,.14)}"+
    "#llvAyuda .ay-b img{max-width:100%;max-height:260px;border-radius:12px;display:block}"+
    "#llvAyuda .ay-b small{display:block;font-size:11px;opacity:.7;margin-top:3px;text-align:right}"+
    "#llvAyuda .ay-envio{display:flex;align-items:flex-end;gap:6px;padding-top:8px}"+
    "#llvAyuda .ay-envio textarea{flex:1;font-size:16px;border:none;border-radius:20px;padding:11px 14px;background:rgba(120,100,200,.12);color:inherit;resize:none;max-height:100px;font-family:inherit}"+
    "#llvAyuda .ay-envio button{border:none;background:rgba(120,100,200,.18);color:inherit;width:42px;height:42px;border-radius:50%;font-size:17px;flex:none}"+
    "#llvAyuda.oscuro .ay-card{background:#222531;color:#eef0ff}"+
    "#llvAyuda.oscuro .ay-op{background:rgba(255,255,255,.07)}"+
    "#llvAyuda.oscuro .ay-ic{background:#403658}"+
    "#llvAyuda.oscuro .ay-b.el{background:rgba(255,255,255,.09)}"+
    "#llvAyuda.oscuro .ay-envio textarea{background:rgba(255,255,255,.09)}";
  document.head.appendChild(css);

  var modal=null, card=null, unsub=null;
  function limpiar(){ if(unsub){ try{unsub();}catch(e){} unsub=null; } }
  window.llvCerrarAyuda=function(){
    limpiar();
    var m=document.getElementById("llvAyuda"); if(m) m.remove();
    modal=null; card=null;
    var b=document.getElementById("llvAyudaBtn"); if(b) b.style.display="flex";
  };
  function vista(titulo,atras,alto){
    limpiar();
    card.className="ay-card"+(alto?" alto":"");
    card.innerHTML='<div class="ay-top">'+(atras?'<button type="button" class="ay-back">‹</button>':'')+'<b>'+esc(titulo)+'</b><button type="button" class="ay-x">✕</button></div><div class="ay-body"></div>';
    card.querySelector(".ay-x").onclick=window.llvCerrarAyuda;
    if(atras) card.querySelector(".ay-back").onclick=atras;
    return card.querySelector(".ay-body");
  }
  function op(body,ic,txt,fn){
    var b=document.createElement("button"); b.type="button"; b.className="ay-op";
    b.innerHTML=(ic?'<span class="ay-ic">'+ic+'</span>':'')+'<span class="ay-t">'+esc(txt)+'</span><span class="ay-ar">›</span>';
    b.onclick=fn; body.appendChild(b); return b;
  }
  function sub(body,t){ var d=document.createElement("div"); d.className="ay-sub"; d.textContent=t; body.appendChild(d); return d; }
  function sinServidor(){
    if(typeof db!=="undefined" && typeof miTelefono!=="undefined" && miTelefono) return false;
    msg("Inicia sesión para usar el soporte"); return true;
  }

  function listo(){
    return new Promise(function(ok){
      try{
        if(typeof auth==="undefined" || auth.currentUser) return ok();
        var u=null, t=setTimeout(function(){ try{ if(u) u(); }catch(e){} ok(); },8000);
        u=auth.onAuthStateChanged(function(user){ if(user){ clearTimeout(t); try{ u(); }catch(e){} ok(); } });
      }catch(e){ ok(); }
    });
  }
  function leer(fn){
    return listo().then(fn).catch(function(){
      return new Promise(function(r){ setTimeout(r,1500); }).then(listo).then(fn);
    });
  }
  function inicio(){
    var b=vista("Centro de soporte",null);
    sub(b,"¿En qué podemos ayudarte?");
    op(b,"💡","Ayuda",ayuda);
    op(b,"🚩","Reportar",reportar);
  }
  function ayuda(){
    var b=vista("Ayuda",inicio);
    op(b,"💬","Chat con el administrador",chatAdmin);
    op(b,"❔","Preguntas frecuentes",preguntas);
  }
  function preguntas(){
    var b=vista("Preguntas frecuentes",ayuda);
    var p=[
      ["¿Cómo hago un pedido?","Elige un local, agrega productos y confirma desde el Carrito."],
      ["¿Cómo veo mi pedido?","Entra en Pedidos y toca el pedido en proceso."],
      ["¿Cómo cancelo?","En el seguimiento usa Cancelar pedido, cuando esté disponible."],
      ["¿Cómo pago?","El pago es en efectivo."],
      ["¿Cuánto cuesta el envío?","Depende de la distancia. Se muestra antes de confirmar."],
      ["¿Puedo retirar en el local?","Sí, elige Retirar en local (Pickup)."],
      ["¿Cómo cambio mi dirección?","Toca la ubicación arriba en el inicio."]
    ];
    p.forEach(function(q){
      var r=document.createElement("div"); r.className="ay-resp"; r.style.display="none"; r.textContent=q[1];
      op(b,"",q[0],function(){ r.style.display = r.style.display==="none" ? "block" : "none"; });
      b.appendChild(r);
    });
  }
  function reportar(){
    var b=vista("Reportar",inicio);
    op(b,"🐞","Fallo en la app",function(){ nuevoReporte("Fallo en la app",null,reportar); });
    op(b,"💡","Sugerencia",function(){ nuevoReporte("Sugerencia",null,reportar); });
    op(b,"🧾","Problema con un pedido reciente",recientes);
    op(b,"📋","Mis reportes",misReportes);
  }
  function ord(d){
    var m=d.data(), c=["ts","fecha","timestamp","creado","hora"];
    for(var i=0;i<c.length;i++){
      var v=m[c[i]];
      if(typeof v==="number") return v;
      if(v && v.toMillis) return v.toMillis();
    }
    return 0;
  }
  function recientes(){
    var b=vista("Pedidos recientes",reportar);
    var info=sub(b,"Buscando...");
    if(sinServidor()) return;
    leer(function(){ return db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get(); }).then(function(snap){
      var ds=snap.docs.slice().sort(function(x,y){ return ord(y)-ord(x); }).slice(0,5);
      info.textContent = ds.length ? "Elige el pedido:" : "Aún no tienes pedidos.";
      ds.forEach(function(d){
        var m=d.data();
        var t=(m.restaurante_nombre||"Pedido")+"\n"+(m.nombre_plato||"")+"\nL. "+(m.total!=null?m.total:"");
        op(b,"🧾",t,function(){ motivos(d); });
      });
    }).catch(function(e){ info.textContent="No se pudieron cargar tus pedidos ("+((e&&e.code)||"error")+")"; });
  }
  function motivos(pedido){
    var b=vista("¿Qué pasó?",recientes);
    ["Quiero cancelar o cambiar algo","Dirección equivocada","El pedido no avanza","Cobro incorrecto","Productos equivocados","Problema con el repartidor","Otro problema"].forEach(function(m){
      op(b,"",m,function(){ nuevoReporte(m,pedido,function(){ motivos(pedido); }); });
    });
  }
  function misReportes(){
    var b=vista("Mis reportes",reportar);
    var info=sub(b,"Cargando...");
    if(sinServidor()) return;
    leer(function(){ return db.collection("reportes").where("cliente_telefono","==",miTelefono).get(); }).then(function(snap){
      info.textContent = snap.empty ? "Aún no has enviado reportes." : "Toca un reporte para abrir el chat:";
      snap.docs.forEach(function(d){
        var m=d.data(), tipo=m.tipo||"Reporte", ult=m.ultimo_mensaje||m.mensaje||"";
        op(b,"📋",tipo+"  •  "+(m.estado||"")+"\n"+ult,function(){
          chat(tipo,{ref:d.ref,datos:{},nuevo:false,previo:m.mensaje||null},misReportes);
        });
      });
    }).catch(function(e){ info.textContent="No se pudieron cargar tus reportes ("+((e&&e.code)||"error")+")"; });
  }
  function chatAdmin(){
    if(sinServidor()) return;
    chat("Administrador",{ref:db.collection("soporte_chats").doc(miTelefono),datos:{cliente_nombre:miNombre||"",cliente_telefono:miTelefono},nuevo:true,previo:null},ayuda);
  }
  function nuevoReporte(tipo,pedido,atras){
    if(sinServidor()) return;
    var pm=pedido?pedido.data():null, pid=pm?(pm.pId||pedido.id):null;
    msg("Abriendo chat...");
    leer(function(){ return db.collection("reportes").where("cliente_telefono","==",miTelefono).get(); }).then(function(snap){
      if(!card) return;
      var abierto=null, mejor=-1;
      snap.docs.forEach(function(d){
        var m=d.data();
        if(m.tipo!==tipo) return;
        if(pid && pid!==m.pedido_id) return;
        var ts=Number(m.ts)||0;
        if(ts>mejor){ mejor=ts; abierto=d; }
      });
      var h;
      if(abierto){ h={ref:abierto.ref,datos:{},nuevo:false,previo:abierto.data().mensaje||null}; }
      else{
        h={ref:db.collection("reportes").doc(),nuevo:true,previo:null,datos:{
          tipo:tipo,cliente_nombre:miNombre||"",cliente_telefono:miTelefono,estado:"NUEVO",
          fecha:firebase.firestore.FieldValue.serverTimestamp(),
          dispositivo:(navigator.userAgent||"").slice(0,120)+" / web"
        }};
        if(pm){ h.datos.pedido_id=pid; h.datos.rest_id=pm.rId||""; h.datos.restaurante_nombre=pm.restaurante_nombre||""; }
      }
      chat(tipo,h,atras);
    }).catch(function(e){ msg("No se pudo abrir el chat ("+((e&&e.code)||"error")+")"); atras(); });
  }
  function enviar(h,texto,imagen){
    var t=Date.now(), eraNuevo=h.nuevo;
    var m={remitente:"cliente",ts:t,texto:texto||""};
    if(imagen) m.imagen=imagen;
    var padre={};
    if(eraNuevo) for(var k in h.datos) padre[k]=h.datos[k];
    padre.ultimo_mensaje=imagen?"📷 Foto":texto; padre.ts=t;
    var lote=db.batch();
    lote.set(h.ref,padre,{merge:true});
    lote.set(h.ref.collection("mensajes").doc(),m);
    h.nuevo=false;
    lote.commit().catch(function(e){ h.nuevo=eraNuevo; msg("No se pudo enviar ("+((e&&e.code)||"error")+")"); });
  }
  function comprimir(file,cb){
    var fr=new FileReader();
    fr.onerror=function(){ cb(null); };
    fr.onload=function(){
      var im=new Image();
      im.onerror=function(){ cb(null); };
      im.onload=function(){
        var k=Math.min(1,900/Math.max(im.width,im.height));
        var c=document.createElement("canvas"); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
        c.getContext("2d").drawImage(im,0,0,c.width,c.height);
        var q=0.7, s="";
        for(;q>=0.3;q-=0.2){ s=c.toDataURL("image/jpeg",q).split(",")[1]; if(s.length<600000){ cb(s); return; } }
        cb(null);
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(file);
  }
  function chat(titulo,h,atras){
    var b=vista(titulo,atras,true);
    b.innerHTML='<div class="ay-lista"></div><div class="ay-envio"><button type="button" class="ay-foto">📷</button><input type="file" accept="image/*" hidden><textarea rows="1" placeholder="Escribe un mensaje"></textarea><button type="button" class="ay-send">➤</button></div>';
    var lista=b.querySelector(".ay-lista"), ta=b.querySelector("textarea"), fi=b.querySelector("input[type=file]");
    var corte=0, docs=[];
    function burbuja(texto,img,mio,pie){
      var d=document.createElement("div"); d.className="ay-b "+(mio?"yo":"el");
      if(img){ var i=document.createElement("img"); i.src="data:image/jpeg;base64,"+img; d.appendChild(i); }
      if(texto){ var s=document.createElement("span"); s.textContent=texto; d.appendChild(s); }
      if(pie){ var p=document.createElement("small"); p.textContent=pie; d.appendChild(p); }
      lista.appendChild(d);
    }
    function pintar(){
      lista.innerHTML="";
      if(h.previo && !corte) burbuja(h.previo,null,true,"");
      var dia="", hubo=!!(h.previo && !corte);
      docs.forEach(function(d){
        var m=d.data(), hora=Number(m.ts)||0;
        if(hora<=corte || m.oculto_cliente===true) return;
        var f=new Date(hora), p2=function(n){ return (n<10?"0":"")+n; };
        var hoy=p2(f.getDate())+"/"+p2(f.getMonth()+1)+"/"+f.getFullYear();
        if(hoy!==dia){ dia=hoy; var e=document.createElement("div"); e.className="ay-dia"; e.textContent=hoy; lista.appendChild(e); }
        var mio=m.remitente==="cliente";
        var pie=p2(f.getHours())+":"+p2(f.getMinutes())+(mio?(d.metadata.hasPendingWrites?"  🕓":"  ✓"):"");
        burbuja(m.texto,m.imagen,mio,pie); hubo=true;
      });
      if(!hubo){ var e2=document.createElement("div"); e2.className="ay-dia"; e2.textContent="👋 Escribe tu mensaje o envía una foto."; lista.appendChild(e2); }
    }
    var u1=h.ref.onSnapshot(function(p){
      var v=p.exists?p.data().vaciado_cliente_ts:0; corte=Number(v)||0; pintar();
    },function(){});
    var u2=h.ref.collection("mensajes").orderBy("ts").onSnapshot({includeMetadataChanges:true},function(s){
      h.reint=0; docs=s.docs; pintar(); lista.scrollTop=lista.scrollHeight;
    },function(e){
      if(unsub!==mia) return;
      if(!h.reint){
        h.reint=1; lista.textContent="Reconectando...";
        listo().then(function(){ setTimeout(function(){ if(unsub===mia && card) chat(titulo,h,atras); },1200); });
        return;
      }
      lista.textContent="No se pudo cargar el chat ("+((e&&e.code)||"error")+")";
    });
    unsub=function(){ u1(); u2(); }; var mia=unsub;
    var topb=card.querySelector(".ay-top"), tr=document.createElement("button");
    tr.type="button"; tr.className="ay-back"; tr.textContent="🗑"; tr.setAttribute("aria-label","Vaciar chat");
    topb.insertBefore(tr, card.querySelector(".ay-x"));
    tr.onclick=function(){
      var ult=0;
      docs.forEach(function(d){ var m=d.data(), t=Number(m.ts)||0; if(t>corte && m.oculto_cliente!==true && t>ult) ult=t; });
      if(!ult){ msg("No hay mensajes para borrar"); return; }
      if(card.querySelector(".ay-conf")) return;
      var c=document.createElement("div"); c.className="ay-conf";
      c.innerHTML='<div class="ay-conf-c"><p>¿Vaciar este chat? Los mensajes se quitarán de tu vista.</p><div><button type="button" class="no">Cancelar</button><button type="button" class="si">Sí, vaciar</button></div></div>';
      card.appendChild(c);
      c.querySelector(".no").onclick=function(){ c.remove(); };
      c.querySelector(".si").onclick=function(){ c.remove(); h.ref.set({vaciado_cliente_ts:ult},{merge:true}).catch(function(e){ msg("No se pudo vaciar ("+((e&&e.code)||"error")+")"); }); };
    };
    function mandar(){
      var t=ta.value.trim(); if(!t) return;
      ta.value=""; enviar(h,t,null);
    }
    b.querySelector(".ay-send").onclick=mandar;
    b.querySelector(".ay-foto").onclick=function(){ fi.click(); };
    fi.onchange=function(){
      var f=fi.files&&fi.files[0]; fi.value="";
      if(!f) return;
      msg("Enviando foto...");
      comprimir(f,function(s){ if(s) enviar(h,"",s); else msg("No se pudo leer la imagen"); });
    };
  }

  function abrir(){
    if(document.getElementById("llvAyuda")) return;
    modal=document.createElement("div"); modal.id="llvAyuda";
    if(osc()) modal.className="oscuro";
    card=document.createElement("div"); card.className="ay-card";
    modal.appendChild(card);
    modal.addEventListener("click",function(e){ if(e.target===modal) window.llvCerrarAyuda(); });
    document.body.appendChild(modal);
    var bt=document.getElementById("llvAyudaBtn"); if(bt) bt.style.display="none";
    try{ history.pushState({llvAyuda:1},"",location.href); }catch(e){}
    inicio();
  }
  var SVG='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13v-1a9 9 0 0 1 18 0v1"/><path d="M21 15a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2z"/><path d="M3 15a2 2 0 0 0 2 2h1v-5H5a2 2 0 0 0-2 2z"/><path d="M21 17v1a3 3 0 0 1-3 3h-4"/></svg>';
  function ajustar(){
    var b=document.getElementById("llvAyudaBtn"); if(!b) return;
    if(document.getElementById("llvAyuda")) return;
    var tab=document.getElementById("tabInicio"), nav=document.getElementById("navBar"), ok=false;
    if(tab && nav && tab.classList.contains("active")){
      var r=nav.getBoundingClientRect();
      if(r.height>0){
        var el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        if(el && nav.contains(el)){ ok=true; b.style.bottom=Math.round(window.innerHeight-r.top+12)+"px"; }
      }
    }
    b.style.display = ok ? "flex" : "none";
  }
  function montar(){
    if(document.getElementById("llvAyudaBtn")) return;
    var b=document.createElement("button");
    b.id="llvAyudaBtn"; b.type="button"; b.setAttribute("aria-label","Ayuda"); b.innerHTML=SVG;
    b.addEventListener("click",abrir); b.style.display="none"; setInterval(ajustar,500);
    document.body.appendChild(b);
  }
  if(document.body) montar(); else document.addEventListener("DOMContentLoaded",montar);
})();
