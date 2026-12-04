// Derechos de cobro ("Te deben").
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// ---------- Derechos de cobro ----------
let DER_EDIT=null;
function renderDerechosCard(){
  const pend=(S.derechos||[]).filter(d=>!d.cobrado);
  if(LECTURA){
    $('derechosCard').style.display=pend.length?'':'none';
    $('derechosCard').innerHTML=`<h2>Te deben</h2><div style="font-size:28px;font-weight:800">${E(pend.reduce((a,d)=>a+d.importe,0))}</div><p class="muted" style="margin:2px 0 0">${plural(pend.length,'derecho de cobro pendiente','derechos de cobro pendientes')}. Se gestionan dentro de cada cuenta.</p>`;
    return;
  }
  $('derechosCard').style.display='';
  $('derechosCard').innerHTML=`<h2>Te deben</h2>`+(pend.length
    ?`<div style="font-size:28px;font-weight:800">${E(pend.reduce((a,d)=>a+d.importe,0))}</div><p class="muted" style="margin:2px 0 0">${pend.length} ${pend.length===1?'derecho de cobro pendiente':'derechos de cobro pendientes'}</p>`
    :'<p class="muted" style="margin:0">Apunta aquí el dinero que te deben: lo que adelantaste a un amigo, gastos que te paga la empresa, una fianza…</p>')
    +`<div class="acts" style="margin-top:12px"><button class="btn ghost" data-a="derechos">${(S.derechos||[]).length?'Ver derechos de cobro':'Apuntar un derecho de cobro'}</button></div>`;
}
function hojaDerechos(){
  const ds=S.derechos||[],pend=ds.filter(d=>!d.cobrado).sort((a,b)=>a.fecha.localeCompare(b.fecha)),cob=ds.filter(d=>d.cobrado).sort((a,b)=>(b.fechaCobro||b.fecha).localeCompare(a.fechaCobro||a.fecha));
  const fila=(d,accion)=>{const g=d.gastoId!=null?S.gastos.find(x=>x.id===d.gastoId):null;
    return `<div class="derecho"><div class="fila"><div class="t"><b>${esc(d.concepto)}</b><div class="muted">${[d.deudor?esc(d.deudor):'',fmtFecha(d.fecha),d.fechaCobro?'cobrado el '+fmtFecha(d.fechaCobro):''].filter(Boolean).join(' · ')}</div>${g?`<div class="muted" style="color:var(--teal)">Por: ${esc(g.descripcion)}</div>`:''}</div><b style="white-space:nowrap">${E(d.importe)}</b></div>
      <div class="acts" style="margin-top:8px">${accion}<span class="sp"></span><button class="btn ghost" data-dacc="editar" data-id="${d.id}">Editar</button><button class="btn danger" data-dacc="borrar" data-id="${d.id}">Borrar</button></div></div>`};
  abrir(`<h2>Derechos de cobro</h2><p class="muted" style="margin-top:0">Dinero que te deben. Cuando lo cobres, márcalo y, si quieres, se apunta el ingreso. Si lo ligas a un gasto, ese ingreso se descuenta del gasto.</p>
    ${!ds.length?'<p>Todavía no has apuntado ninguno.</p>':''}
    ${pend.length?`<h3>Pendientes · ${E(pend.reduce((a,d)=>a+d.importe,0))}</h3>`+pend.map(d=>fila(d,`<button class="btn" data-dacc="cobrar" data-id="${d.id}">Cobrado</button>`)).join(''):''}
    ${cob.length?'<h3>Cobrados</h3>'+cob.map(d=>fila(d,`<button class="btn ghost" data-dacc="deshacer" data-id="${d.id}">Deshacer</button>`)).join(''):''}
    <div class="pie"><button class="btn ghost" data-a="cerrar">Cerrar</button><button class="btn" data-a="nuevoDerecho">+ Añadir</button></div>`);
}
function hojaDerecho(d){
  DER_EDIT=d||null;
  const gastos=S.gastos.filter(g=>g.tipo!=='INGRESO').sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,40);
  if(d&&d.gastoId!=null&&!gastos.some(g=>g.id===d.gastoId)){const g=S.gastos.find(x=>x.id===d.gastoId);if(g)gastos.push(g)}
  abrir(`<h2>${d?'Editar derecho de cobro':'Nuevo derecho de cobro'}</h2>
    <label for="dCon">Concepto (p. ej. «Cena de cumpleaños»)</label><input class="f" id="dCon" value="${d?esc(d.concepto):''}" autocomplete="off">
    <label for="dDeu">¿Quién te lo debe?</label><input class="f" id="dDeu" value="${d?esc(d.deudor||''):''}" autocomplete="off">
    <label for="dImp">Importe (€)</label><input class="f" id="dImp" inputmode="decimal" value="${d?numTxt(d.importe):''}">
    <label for="dFec">Fecha</label><input class="f" type="date" id="dFec" value="${d?d.fecha:iso(new Date())}">
    <label for="dGasto">Gasto relacionado (opcional)</label><select class="f" id="dGasto"><option value="">Ninguno</option>${gastos.map(g=>`<option value="${g.id}"${d&&d.gastoId===g.id?' selected':''}>${fmtFecha(g.fecha)} · ${esc(g.descripcion)} · ${E(g.importe)}</option>`).join('')}</select>
    <p class="muted">Si lo ligas a un gasto, al cobrarlo ese ingreso se descontará del gasto (por ejemplo, la cena que pagaste tú).</p>
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="derechos">Cancelar</button><button class="btn" data-a="guardarDerecho">Guardar</button></div>`);
}
function guardarDerecho(){
  const imp=num($('dImp').value),con=$('dCon').value.trim();
  if(!con){$('dCon').focus();return}if(!(imp>0)){$('dImp').focus();return}
  const gv=$('dGasto').value;
  const d=Object.assign({},DER_EDIT||{cobrado:false,fechaCobro:null},{id:DER_EDIT?DER_EDIT.id:Date.now(),concepto:con,deudor:$('dDeu').value.trim(),importe:imp,fecha:$('dFec').value||iso(new Date()),gastoId:gv?+gv:null});
  S.derechos=S.derechos||[];const i=S.derechos.findIndex(x=>x.id===d.id);if(i>=0)S.derechos[i]=d;else S.derechos.push(d);
  save();render();hojaDerechos();
}
function accionDerecho(acc,id){
  const d=(S.derechos||[]).find(x=>x.id===id);if(!d)return;
  if(acc==='editar')return hojaDerecho(d);
  if(acc==='borrar'){S.derechos=S.derechos.filter(x=>x.id!==id);save();render();return hojaDerechos()}
  if(acc==='deshacer'){d.cobrado=false;d.fechaCobro=null;save();render();return hojaDerechos()}
  if(acc==='cobrar'){DER_EDIT=d;abrir(`<h2>Has cobrado ${E(d.importe)}</h2>
    <p>¿Lo apunto como ingreso en Registro${d.gastoId!=null?' (y se descuenta del gasto)':''}?</p>
    <p class="muted">Si el Bizum o la transferencia va a venir en el extracto del banco, elige «No»: si no, se contaría dos veces. Luego podrás atribuirlo al gasto desde el propio gasto.</p>
    <div class="acts"><button class="btn ghost" data-a="cobrarNo">No, vendrá en el extracto</button><span class="sp"></span><button class="btn" data-a="cobrarSi">Sí, apúntalo</button></div>`)}
}
function cobrar(registrar){
  const d=DER_EDIT;if(!d)return;const hoy=iso(new Date());
  d.cobrado=true;d.fechaCobro=hoy;
  if(registrar){const existe=d.gastoId!=null&&S.gastos.some(g=>g.id===d.gastoId);
    S.gastos.push({id:Date.now(),descripcion:'Cobro: '+d.concepto+(d.deudor?' ('+d.deudor+')':''),importe:d.importe,fecha:hoy,tipo:'INGRESO',subcategoria:'bizum',atribuidoA:existe?d.gastoId:null})}
  DER_EDIT=null;save();render();hojaDerechos();toast(registrar?'Cobro apuntado':'Marcado como cobrado',false);
}
