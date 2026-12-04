// Bancos y cuentas: pantalla de inicio, resúmenes combinados y formularios.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// ---------- Bancos y cuentas ----------
const COLORES_BANCO=['#1E7A46','#0E7C86','#2F5DA8','#7A4FA0','#B0541E','#A87A0C','#555F58'];
const TIPOS_CUENTA={CORRIENTE:'Cuenta corriente',AHORRO:'Cuenta de ahorro',TARJETA:'Tarjeta',EFECTIVO:'Efectivo',OTRA:'Otra'};
const colorBanco=b=>COLORES_BANCO[(((b&&b.color)||0)%7+7)%7];
const bancoDe=c=>c&&BANCOS.find(b=>b.id===c.bancoId);
const saldoTotal=cs=>cs.reduce((a,c)=>a+(typeof c.saldo==='number'?c.saldo:0),0);
const plural=(n,s,p)=>`${n} ${n===1?s:p}`;
let EDIT=null,PANTALLA={v:'inicio'};

function mostrarPantalla(html){
  $('inicio').innerHTML=html;$('pantallaCuentas').classList.add('on');$('pantallaCuentas').scrollTop=0;
  $('tabs').style.display='none';$('fab').classList.remove('on');$('askbar').classList.remove('on');
}
function mostrarInicio(){
  PANTALLA={v:'inicio'};LECTURA=null;CUENTA=null;
  mostrarPantalla(`<h1>Mis Finanzas</h1>
    <button class="cuentaitem global" data-resumen=""><span class="t"><span class="muted">Resumen global</span><b style="font-size:32px">${E(saldoTotal(CUENTAS))}</b>
      <span class="muted">Patrimonio en ${plural(BANCOS.length,'banco','bancos')} · ${plural(CUENTAS.length,'cuenta','cuentas')}</span><b style="font-size:15px;margin-top:6px">Ver el resumen de todas las cuentas ›</b></span></button>
    <h2 style="margin-top:22px">Tus bancos</h2>
    ${BANCOS.length?'':'<p class="muted">Añade tu primer banco (Kutxabank, Revolut, Trade Republic…).</p>'}
    ${BANCOS.map(b=>{const cs=CUENTAS.filter(c=>c.bancoId===b.id);return `<div style="display:flex;align-items:center;gap:6px"><button class="cuentaitem" data-banco="${b.id}">
      <span class="bola" style="background:${colorBanco(b)}">${esc((b.nombre.trim()[0]||'€').toUpperCase())}</span>
      <span class="t"><b>${esc(b.nombre)}</b><span class="muted">${plural(cs.length,'cuenta','cuentas')}</span></span><b style="white-space:nowrap">${E(saldoTotal(cs))}</b>
    </button><button class="editar" data-editbanco="${b.id}" aria-label="Editar ${esc(b.nombre)}">Editar</button></div>`}).join('')}
    <button class="btn" data-a="nuevoBanco" style="width:100%;margin-top:16px">+ Añadir banco</button>`);
}
function mostrarBanco(id){
  const b=BANCOS.find(x=>x.id===id);if(!b)return mostrarInicio();
  PANTALLA={v:'banco',id};LECTURA=null;CUENTA=null;
  const cs=CUENTAS.filter(c=>c.bancoId===id),ultima=+(localStorage.getItem(KEY_ULTIMA)||0);
  mostrarPantalla(`<button class="volver" data-a="inicio">‹ Bancos</button><h1>${esc(b.nombre)}</h1>
    <div class="card" style="margin-top:0;border-left:6px solid ${colorBanco(b)}"><div class="muted">Tienes en ${esc(b.nombre)}</div><div style="font-size:30px;font-weight:800">${E(saldoTotal(cs))}</div>
      ${cs.length?`<div class="acts" style="margin-top:10px"><button class="btn ghost" data-resumen="${id}">Resumen de ${esc(b.nombre)}</button></div>`:''}</div>
    <h2 style="margin-top:20px">Cuentas</h2>
    ${cs.length?'':`<p class="muted">Todavía no tienes cuentas en ${esc(b.nombre)}. Añade la primera (por ejemplo, «Plan Joven» o «Cuenta Ahorro»).</p>`}
    ${cs.map(c=>`<div style="display:flex;align-items:center;gap:6px"><button class="cuentaitem" data-cuenta="${c.id}">
      <span class="bola" style="background:${colorBanco(b)};width:40px;height:40px;font-size:18px">${esc((c.nombre.trim()[0]||'€').toUpperCase())}</span>
      <span class="t"><b>${esc(c.nombre)}</b><span class="muted">${[TIPOS_CUENTA[c.tipo]||'',c.ultimos4?'•••• '+esc(c.ultimos4):''].filter(Boolean).join(' · ')}</span>${c.id===ultima?'<span class="muted" style="display:block;color:var(--teal);font-weight:600">Última que abriste</span>':''}</span>
      <span style="text-align:right;white-space:nowrap"><b>${typeof c.saldo==='number'?E(c.saldo):'Sin saldo'}</b>${c.saldoFecha?`<span class="muted" style="display:block;font-size:12px">${fmtFecha(c.saldoFecha)}</span>`:''}</span>
    </button><button class="editar" data-editcuenta="${c.id}" aria-label="Editar ${esc(c.nombre)}">Editar</button></div>`).join('')}
    <button class="btn" data-a="nuevaCuenta" style="width:100%;margin-top:16px">+ Añadir cuenta</button>`);
}
function entrarEnApp(){
  $('pantallaCuentas').classList.remove('on');$('tabs').style.display=LECTURA?'none':'';
  document.body.classList.toggle('lectura',!!LECTURA);
  IMP=null;GSEL=null;render();ir('resumen');
}
function abrirCuenta(id){
  LECTURA=null;cargarCuenta(id);
  const c=CUENTAS.find(x=>x.id===id),b=bancoDe(c);PANTALLA={v:'cuenta',id,bancoId:c&&c.bancoId};
  $('cuentaChip').innerHTML=c?`<i style="background:${colorBanco(b)}"></i>${esc(b?b.nombre+' · ':'')}${esc(c.nombre)} ▾`:'';
  entrarEnApp();
}
// Resumen combinado: junta los datos de varias cuentas en modo solo lectura.
// El % de ahorro es la media de cada cuenta ponderada por sus ingresos previstos.
function abrirResumen(bancoId){
  const cs=CUENTAS.filter(c=>bancoId==null||c.bancoId===bancoId);
  const partes=cs.map(c=>Object.assign(vacioS(),leerJSON(claveCuenta(c.id),{})));
  const ingMes=x=>x.conceptos.filter(k=>k.tipo==='INGRESO').reduce((a,k)=>a+anual(k),0)/12;
  const peso=partes.map(ingMes),tp=peso.reduce((a,v)=>a+v,0);
  const pct=tp>0?partes.reduce((a,x,i)=>a+x.ahorro*peso[i],0)/tp:(partes.length?partes.reduce((a,x)=>a+x.ahorro,0)/partes.length:10);
  CUENTA=null;LECTURA={bancoId,cuentas:cs};
  S={conceptos:partes.flatMap(x=>x.conceptos),gastos:partes.flatMap(x=>x.gastos),derechos:partes.flatMap(x=>x.derechos||[]),ahorro:Math.round(pct*10)/10};
  PANTALLA={v:'resumen',bancoId};
  const b=BANCOS.find(x=>x.id===bancoId);
  $('cuentaChip').innerHTML=`‹ ${bancoId==null?'Resumen global':'Resumen de '+esc(b?b.nombre:'banco')}`;
  entrarEnApp();
}
// Botón de cuenta de la cabecera: vuelve al nivel anterior
function volver(){
  if(PANTALLA.v==='cuenta'&&PANTALLA.bancoId!=null)return mostrarBanco(PANTALLA.bancoId);
  if(PANTALLA.v==='resumen'&&PANTALLA.bancoId!=null)return mostrarBanco(PANTALLA.bancoId);
  mostrarInicio();
}
function renderPatrimonio(){
  const el=$('patri');
  if(!LECTURA){el.style.display='none';return}
  el.style.display='';
  const cs=LECTURA.cuentas,total=saldoTotal(cs),sinSaldo=cs.filter(c=>typeof c.saldo!=='number').length;
  let por,col;
  if(LECTURA.bancoId==null){
    const v=BANCOS.map(b=>({b,importe:saldoTotal(cs.filter(c=>c.bancoId===b.id))})).filter(x=>x.importe>0.005).sort((x,y)=>y.importe-x.importe);
    por=v.map(x=>({nombre:x.b.nombre,importe:x.importe}));col=v.map(x=>colorBanco(x.b));
  }else{
    por=cs.filter(c=>(c.saldo||0)>0.005).sort((x,y)=>y.saldo-x.saldo).map(c=>({nombre:c.nombre,importe:c.saldo}));col=PALETA_SUB;
  }
  const tot=por.reduce((a,p)=>a+p.importe,0);
  const fechas=cs.map(c=>c.saldoFecha).filter(Boolean).sort();
  el.innerHTML=`<div class="lbl">Patrimonio</div><div class="big">${E(total)}</div>`
    +(por.length?`<div style="background:var(--card);color:var(--ink);border-radius:14px;padding:12px 14px;margin-top:6px"><h3 style="margin:0">${LECTURA.bancoId==null?'¿Dónde tienes tu dinero?':'¿En qué cuenta está?'}</h3>${donut(por,col,E(tot),'en total')}`
      +por.map((p,i)=>`<div class="ley"><i style="background:${col[i%col.length]}"></i><span class="t">${esc(p.nombre)}</span><span class="p">${Math.round(p.importe/tot*100)} %</span><span class="n" style="text-align:right">${E(p.importe)}</span></div>`).join('')+'</div>':'')
    +(sinSaldo?`<p style="margin:10px 0 0;font-size:14px">${plural(sinSaldo,'cuenta no tiene','cuentas no tienen')} saldo: añádelo editando la cuenta o importando un extracto con la columna «Saldo».</p>`:'')
    +(fechas.length?`<p style="margin:6px 0 0;font-size:13px;opacity:.85">Saldos según lo último que apuntaste o importaste (el más antiguo, del ${fmtFecha(fechas[0])}).</p>`:'');
}
function hojaBanco(b){
  EDIT={tipo:'banco',id:b?b.id:null,color:b?b.color||0:BANCOS.length%7};
  abrir(`<h2>${b?'Editar banco':'Nuevo banco'}</h2>
    <label for="bNom">Nombre (p. ej. Kutxabank, Revolut, Trade Republic)</label><input class="f" id="bNom" value="${b?esc(b.nombre):''}" autocomplete="off">
    <label>Color</label><div class="colores" id="cColores">${COLORES_BANCO.map((col,i)=>`<button style="background:${col}" data-color="${i}" class="${i===EDIT.color?'on':''}" aria-label="Color ${i+1}"></button>`).join('')}</div>
    <div class="acts">${b?'<button class="btn danger" data-a="borrarBanco">Borrar banco</button>':''}<span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="guardarBanco">Guardar</button></div>`);
}
const nuevoId=()=>Math.max(Date.now(),...CUENTAS.map(x=>x.id+1),...BANCOS.map(x=>x.id+1));
function guardarBanco(){
  const nombre=$('bNom').value.trim();if(!nombre){$('bNom').focus();return}
  const b={id:EDIT.id??nuevoId(),nombre,color:EDIT.color};
  const i=BANCOS.findIndex(x=>x.id===b.id);if(i>=0)BANCOS[i]=b;else BANCOS.push(b);
  escribirJSON(KEY_BANCOS,BANCOS);cerrar();PANTALLA.v==='banco'?mostrarBanco(PANTALLA.id):mostrarInicio();
}
function hojaCuenta(c){
  EDIT={tipo:'cuenta',id:c?c.id:null,bancoId:c?c.bancoId:PANTALLA.id};
  abrir(`<h2>${c?'Editar cuenta':'Nueva cuenta'}</h2>
    <label for="cNom">Nombre (p. ej. «Plan Joven», «Cuenta Ahorro»)</label><input class="f" id="cNom" value="${c?esc(c.nombre):''}" autocomplete="off">
    <label for="cTipo">Tipo</label><select class="f" id="cTipo">${Object.entries(TIPOS_CUENTA).map(([k,v])=>`<option value="${k}"${(c?c.tipo:'CORRIENTE')===k?' selected':''}>${v}</option>`).join('')}</select>
    <label for="cSaldo">Saldo actual (€)</label><input class="f" id="cSaldo" inputmode="decimal" value="${c&&typeof c.saldo==='number'?numTxt(c.saldo):''}" autocomplete="off">
    <p class="muted" style="margin:4px 0 0">Lo que hay ahora en la cuenta. Se actualiza solo al importar un extracto con saldo.</p>
    <label for="c4">Últimos 4 dígitos (opcional)</label><input class="f" id="c4" inputmode="numeric" maxlength="4" value="${c?esc(c.ultimos4||''):''}" autocomplete="off">
    <p class="muted" style="margin:4px 0 0">Solo para distinguirla. No pongas el número completo.</p>
    <div class="acts">${c?'<button class="btn danger" data-a="borrarCuenta">Borrar cuenta</button>':''}<span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="guardarCuenta">Guardar</button></div>`);
}
function guardarCuenta(){
  const nombre=$('cNom').value.trim();if(!nombre){$('cNom').focus();return}
  const prev=CUENTAS.find(x=>x.id===EDIT.id),st=$('cSaldo').value.trim(),saldo=st?parseImporte(st):null;
  if(st&&saldo==null){$('cSaldo').focus();return}
  const antes=prev&&typeof prev.saldo==='number'?numTxt(prev.saldo):'';
  const c={id:EDIT.id??nuevoId(),bancoId:EDIT.bancoId,nombre,tipo:$('cTipo').value,ultimos4:$('c4').value.replace(/\D/g,'').slice(0,4),
    saldo,saldoFecha:saldo==null?null:(st!==antes?iso(new Date()):(prev&&prev.saldoFecha)||iso(new Date()))};
  const i=CUENTAS.findIndex(x=>x.id===c.id);if(i>=0)CUENTAS[i]=c;else CUENTAS.push(c);
  escribirJSON(KEY_CUENTAS,CUENTAS);cerrar();mostrarBanco(c.bancoId);
}
function pedirBorrado(){
  if(EDIT.tipo==='banco'){
    const b=BANCOS.find(x=>x.id===EDIT.id),n=CUENTAS.filter(c=>c.bancoId===EDIT.id).length;if(!b)return;
    abrir(`<h2>¿Borrar «${esc(b.nombre)}»?</h2><p>${n?`Se borrarán sus ${plural(n,'cuenta','cuentas')} con todos sus ingresos, gastos, movimientos y derechos de cobro. No se puede deshacer.`:'No tiene cuentas.'}</p>
      <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="borrarSi" style="background:var(--rojo)">Borrar</button></div>`);
  }else{
    const c=CUENTAS.find(x=>x.id===EDIT.id);if(!c)return;
    abrir(`<h2>¿Borrar «${esc(c.nombre)}»?</h2><p>Se borrarán todos sus ingresos, gastos, movimientos y derechos de cobro. No se puede deshacer.</p>
      <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="borrarSi" style="background:var(--rojo)">Borrar</button></div>`);
  }
}
function borrarConfirmado(){
  const quitar=ids=>ids.forEach(id=>{try{localStorage.removeItem(claveCuenta(id))}catch(e){}});
  if(EDIT.tipo==='banco'){
    quitar(CUENTAS.filter(c=>c.bancoId===EDIT.id).map(c=>c.id));
    CUENTAS=CUENTAS.filter(c=>c.bancoId!==EDIT.id);BANCOS=BANCOS.filter(b=>b.id!==EDIT.id);
    escribirJSON(KEY_CUENTAS,CUENTAS);escribirJSON(KEY_BANCOS,BANCOS);cerrar();mostrarInicio();toast('Banco borrado',false);
  }else{
    const bid=(CUENTAS.find(c=>c.id===EDIT.id)||{}).bancoId;quitar([EDIT.id]);
    CUENTAS=CUENTAS.filter(c=>c.id!==EDIT.id);escribirJSON(KEY_CUENTAS,CUENTAS);cerrar();mostrarBanco(bid);toast('Cuenta borrada',false);
  }
}
