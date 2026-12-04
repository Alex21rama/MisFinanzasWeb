// Interfaz: navegación entre pestañas, hojas, formularios, atribuciones, avisos y borrado.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

function render(){G.flip(()=>{renderPatrimonio();renderResumen();renderGraficos();renderDerechosCard();renderListas();renderInversion();renderPresupuestos();renderEvolucion()})}

const ORDEN_VISTAS=[...document.querySelectorAll('#tabs button')].map(b=>b.dataset.v);
function ir(v){
  const cambia=vista!==v,dir=Math.sign(ORDEN_VISTAS.indexOf(v)-ORDEN_VISTAS.indexOf(vista));
  vista=v;
  document.querySelectorAll('.vista').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('nav.tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.v===v);if(b.dataset.v===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  M.indicador($('tabs'),[...$('tabs').querySelectorAll('button')].findIndex(b=>b.dataset.v===v));
  M.presencia($('fab'),v!=='resumen'&&v!=='inversion',M.presets.moneda);
  $('askbar').classList.toggle('on',v==='inversion');
  window.scrollTo(0,0);
  if(cambia){M.entrar($('v-'+v),'.hero,.card,.grp,.item,.derecho,.msg');G.entrarLado($('v-'+v),dir)}
}

// La hoja se anuncia con su título (VoiceOver lee el h2 al abrirla).
function abrir(html){
  const sh=$('sheet');sh.innerHTML=html;
  const h=sh.querySelector('h2');if(h){h.id='sheetTitulo';sh.setAttribute('aria-labelledby','sheetTitulo')}else sh.removeAttribute('aria-labelledby');
  M.abrirHoja($('modal'),sh);
}
function cerrar(){M.cerrarHoja($('modal'),$('sheet'));F=null}
const botones=edit=>`<div class="acts">${edit?'<button class="btn danger" id="fDel">Borrar</button>':''}<span class="sp"></span><button class="btn ghost" id="fCan">Cancelar</button><button class="btn" id="fOk">Guardar</button></div>`;
const chips=(tipos,nombres)=>`<div class="chips" id="fTipos">${tipos.map(t=>`<button class="chip${t===F.tipo?' on':''}" data-t="${t}" aria-pressed="${t===F.tipo}">${nombres[t]}</button>`).join('')}</div>`;

function formConcepto(c,tipos){
  F={k:'c',id:c?c.id:Date.now(),tipo:c?c.tipo:tipos[0]};
  // Al crear un gasto nuevo se ofrece también «Puntual» (con fecha, sin frecuencia)
  const conPuntual=!c&&tipos.includes('GASTO_FIJO');
  const lista=conPuntual?tipos.concat(['PUNTUAL']):tipos;
  const que=F.tipo==='INGRESO'?'ingreso':'gasto';
  abrir(`<h2>${c?'Editar':'Nuevo'} ${que}</h2>`
    +(lista.length>1?chips(lista,Object.assign({PUNTUAL:'Puntual'},TIPOC))+'<p class="muted" id="fAyuda"></p>':'')
    +`<label for="fNom">Concepto</label><input class="f" id="fNom" value="${c?esc(c.nombre):''}" autocomplete="off">
    <label for="fImp">Importe (€)</label><input class="f" id="fImp" inputmode="decimal" value="${c?numTxt(c.importe):''}">
    <div id="bFreq"><label for="fFreq">¿Cada cuánto?</label><select class="f" id="fFreq">${Object.entries(FREQ).map(([k,[t]])=>`<option value="${k}"${(c?c.frecuencia:'MENSUAL')===k?' selected':''}>${t}</option>`).join('')}</select>
    <p class="muted" id="fPrev"></p></div>
    <div id="bFecha" style="display:none"><label for="fFecha">Fecha</label><input class="f" type="date" id="fFecha" value="${iso(new Date())}"></div>`+botones(!!c));
  validar();
}

function formGasto(g){
  F={k:'g',id:g?g.id:Date.now(),tipo:g?g.tipo:'CAPRICHO',sub:g?g.subcategoria||null:null,orig:g?g.tipo:null};
  abrir(`<h2>${g?'Editar movimiento':'Apuntar movimiento'}</h2>`+chips(Object.keys(TIPOG),TIPOG)+'<p class="muted" id="fAyudaG"></p><label>Subcategoría</label><div class="chips" id="fSubs"></div>'
    +`<label for="fNom">¿En qué?</label><input class="f" id="fNom" value="${g?esc(g.descripcion):''}" autocomplete="off">
    <label for="fImp">Importe (€)</label><input class="f" id="fImp" inputmode="decimal" value="${g?numTxt(g.importe):''}">
    <label for="fFecha">Fecha</label><input class="f" type="date" id="fFecha" value="${g?g.fecha:iso(new Date())}">
    <div id="fAtr"></div>`+botones(!!g));
  validar();
}

// Sección «Lo que te han devuelto» (gasto) o «Atribuido a…» (ingreso) dentro del formulario
function htmlAtribucion(){
  if(!F||F.k!=='g')return '';
  const g=S.gastos.find(x=>x.id===F.id);if(!g)return '';
  if(g.tipo!=='INGRESO'&&F.tipo!=='INGRESO'){
    const ings=S.gastos.filter(x=>x.tipo==='INGRESO'&&x.atribuidoA===g.id),dev=ings.reduce((a,x)=>a+x.importe,0);
    const pend=(S.derechos||[]).filter(d=>!d.cobrado&&d.gastoId===g.id);
    return `<h3>Lo que te han devuelto</h3>`
      +(ings.length?ings.map(x=>`<div class="muted">• ${esc(x.descripcion)} · ${E(x.importe)}</div>`).join('')
          +`<p style="margin:8px 0"><b>Gasto real: ${E(g.importe)} − ${E(dev)} = ${E(Math.max(0,g.importe-dev))}</b></p>`
        :'<p class="muted" style="margin:0 0 8px">¿Pagaste tú y te lo devolvieron por Bizum? Atribuye esos ingresos a este gasto y contará solo lo que pagaste de verdad.</p>')
      +pend.map(d=>`<div class="muted" style="color:var(--claret)">Pendiente de cobrar: ${E(d.importe)}${d.deudor?' ('+esc(d.deudor)+')':''}</div>`).join('')
      +`<button class="btn ghost" data-a="atribuir" style="margin-top:8px">${ings.length?'Cambiar ingresos atribuidos':'Atribuir ingresos (Bizums…)'}</button>`;
  }
  if(g.tipo==='INGRESO'&&g.atribuidoA!=null){
    const d=S.gastos.find(x=>x.id===g.atribuidoA);
    if(d)return `<h3>Atribuido a un gasto</h3><p class="muted" style="margin:0">«${esc(d.descripcion)}» (${fmtFecha(d.fecha)}): no cuenta como ingreso, se descuenta de ese gasto.</p><button class="btn ghost" data-a="quitarAtr" style="margin-top:8px">Quitar la atribución</button>`;
  }
  return '';
}

function hojaAtribuir(gid){
  const g=S.gastos.find(x=>x.id===gid);if(!g)return;
  const dias=x=>Math.abs((new Date(x.fecha+'T12:00')-new Date(g.fecha+'T12:00'))/864e5);
  const cand=S.gastos.filter(x=>x.tipo==='INGRESO'&&(x.atribuidoA==null||x.atribuidoA===gid)&&dias(x)<=120).sort((a,b)=>dias(a)-dias(b));
  ATR={gid,sel:new Set(cand.filter(x=>x.atribuidoA===gid).map(x=>x.id))};
  abrir(`<h2>¿Quién te devolvió parte?</h2><p style="margin:0"><b>${esc(g.descripcion)}</b> · ${E(g.importe)}</p>
    <p class="muted">Marca los ingresos que corresponden a este gasto. Salen primero los de fechas más cercanas.</p>
    ${cand.length?cand.map(x=>`<label class="atrfila"><input type="checkbox" data-atr="${x.id}"${ATR.sel.has(x.id)?' checked':''}><span class="t"><b>${esc(x.descripcion)}</b><span class="muted" style="display:block">${fmtFecha(x.fecha)}</span></span><span class="amt" style="color:var(--teal)">+${E(x.importe)}</span></label>`).join('')
      :'<p>No hay ingresos libres cerca de esta fecha. Apunta el Bizum en Registro (tipo Ingreso) o importa el extracto, y vuelve aquí.</p>'}
    <div id="atrTotal" style="margin-top:12px"></div>
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="volverGasto">Cancelar</button><button class="btn" data-a="guardarAtr">Guardar</button></div>`);
  totalAtr();
}
let ATR=null;
function totalAtr(){
  if(!ATR)return;const g=S.gastos.find(x=>x.id===ATR.gid);if(!g)return;
  const dev=S.gastos.filter(x=>ATR.sel.has(x.id)).reduce((a,x)=>a+x.importe,0);
  $('atrTotal').innerHTML=`<div class="row"><span>Pagaste</span><span class="n">${E(g.importe)}</span></div><div class="row"><span>Te han devuelto</span><span class="n">− ${E(dev)}</span></div><div class="row tot"><span>Gasto real</span><span class="n">${E(Math.max(0,g.importe-dev))}</span></div>`
    +(dev>g.importe?'<p class="muted" style="color:var(--rojo)">Te han devuelto más de lo que pagaste: el gasto se quedará en 0 € y el resto no contará como ingreso.</p>':'');
}
function guardarAtribucion(){
  if(!ATR)return;
  S.gastos.forEach(x=>{if(x.tipo!=='INGRESO')return;if(ATR.sel.has(x.id))x.atribuidoA=ATR.gid;else if(x.atribuidoA===ATR.gid)x.atribuidoA=null});
  save();render();const g=S.gastos.find(x=>x.id===ATR.gid);ATR=null;if(g)formGasto(g);
}

function validar(){
  if(!F||!$('fImp'))return; // la hoja abierta no es el formulario de movimiento
  const imp=num($('fImp').value);
  const puntual=F.k==='c'&&F.tipo==='PUNTUAL';
  // Un movimiento puede ser negativo (una devolución apuntada como gasto); un concepto previsto, no.
  const importeOk=F.k==='c'?imp>0:Number.isFinite(imp)&&imp!==0;
  $('fOk').disabled=!($('fNom').value.trim()&&importeOk&&((F.k==='c'&&!puntual)||$('fFecha').value));
  if(F.k!=='c'){
    $('fSubs').innerHTML=(SUBCAT[F.tipo]||[]).map(([id,n])=>`<button class="chip${(F.sub||'otros')===id?' on':''}" data-sub="${id}">${n}</button>`).join('');
    $('fAtr').innerHTML=htmlAtribucion();
    $('fAyudaG').textContent={
      CAPRICHO:'Algo que te das porque quieres: ropa, cenas, ocio…',
      VARIABLE:'Parte de un gasto variable que ya tienes previsto (súper, gasolina…).',
      PUNTUAL:'Un gasto que no se repite: dentista, un regalo, una reparación… Puedes ponerle fecha futura para reservar el dinero.',
      FIJO:'El pago de un gasto fijo ya previsto (alquiler, un recibo…). Se apunta pero no resta de los caprichos.',
      INGRESO:'Dinero que te ha entrado. Se apunta para compararlo con lo previsto, pero no suma a los caprichos.'
    }[F.tipo]||'';
    return;
  }
  if($('bFecha')){$('bFecha').style.display=puntual?'':'none';$('bFreq').style.display=puntual?'none':''}
  const fr=FREQ[$('fFreq').value][1];
  $('fPrev').textContent=imp>0?`≈ ${E(imp*fr/12)} al mes · ${E(imp*fr)} al año`:'';
  const a=$('fAyuda');
  if(a)a.textContent=puntual?'Un gasto que no se repite: dentista, un regalo, una reparación, una multa… Si le pones una fecha futura, ese dinero queda reservado en ese mes.'
    :F.tipo==='GASTO_VARIABLE'?'Pon lo que sueles gastar de media (comida, gasolina, luz…).':'Lo que pagas siempre igual: alquiler, móvil, gimnasio…';
}

function upsert(arr,o){const i=arr.findIndex(x=>x.id===o.id);if(i>=0)arr[i]=o;else arr.push(o)}

function guardar(){
  const imp=num($('fImp').value),nom=$('fNom').value.trim();
  if(F.k==='c'&&F.tipo==='PUNTUAL')S.gastos.push({id:F.id,descripcion:nom,importe:imp,fecha:$('fFecha').value,tipo:'PUNTUAL'});
  else if(F.k==='c')upsert(S.conceptos,{id:F.id,nombre:nom,importe:imp,tipo:F.tipo,frecuencia:$('fFreq').value});
  else{
    const prev=S.gastos.find(x=>x.id===F.id);
    const o=Object.assign({},prev,{id:F.id,descripcion:nom,importe:imp,fecha:$('fFecha').value,tipo:F.tipo,subcategoria:F.sub||null});
    if(o.tipo!=='INGRESO')o.atribuidoA=null; // un ingreso que pasa a ser gasto deja de estar atribuido
    upsert(S.gastos,o);
  }
  save();cerrar();render();
  // Aviso de presupuesto al apuntar un gasto de una categoría con límite.
  if(F===null&&typeof avisoPresupuesto==='function'){const ult=S.gastos.find(x=>x.descripcion===nom&&x.importe===imp);const a=ult&&avisoPresupuesto(ult.tipo,ult.subcategoria);if(a)toast(a,false)}
}

const TOAST_MS=5000;
function toast(t,conUndo){
  $('toastTxt').textContent=t;$('undo').style.display=conUndo?'':'none';
  M.presencia($('toast'),true,M.presets.toast);clearTimeout(toastT);
  G.cuentaAtras($('toast').querySelector('.cuenta'),TOAST_MS);
  toastT=setTimeout(()=>M.presencia($('toast'),false,M.presets.toast),TOAST_MS);
}

function borrar(){const k=F.k,id=F.id;cerrar();borrarPorId(k,id)}
// También lo usa el gesto de deslizar una fila (gestos.js): k es 'g' (movimiento) o 'c' (concepto).
function borrarPorId(k,id){
  const key=k==='c'?'conceptos':'gastos',arr=S[key],i=arr.findIndex(x=>String(x.id)===String(id));
  if(i>=0){borrado={key,i,item:arr[i]};arr.splice(i,1);save()}
  render();toast('Borrado',true);
}
