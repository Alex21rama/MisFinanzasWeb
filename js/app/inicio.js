// Arranque: acciones de los botones, eventos de la página e inicio de la app.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const ACC_CARTERA={
  // Gastos que se repiten (suscripciones.js): data-rec es la posición en la lista que se está viendo.
  verRecurrentes:()=>hojaRecurrentes(),
  anadirRecurrente:b=>anadirRecurrente(+b.dataset.rec),
  ignorarRecurrente:b=>ignorarRecurrente(+b.dataset.rec),
  actualizarRecurrente:b=>actualizarRecurrente(+b.dataset.rec),
  guardarProp:b=>{const m=CH[+b.dataset.i];if(!m||!m.propuesta||m.guardada)return;
    if(Cartera.guardarPropuesta(m.propuesta,m.ctx,m.precios)){m.guardada=true;saveChat();renderInversion();toast('Propuesta guardada en Mis propuestas',false)}
    else toast('No se pudo guardar la propuesta',false)},
  compradoProp:b=>{Cartera.alternarComprado(+b.dataset.id,+b.dataset.i);renderInversion()},
  // Borrar pide confirmación: lo marcado como comprado también se le pasa al asesor.
  borrarProp:b=>abrir(`<h2>¿Borrar esta propuesta?</h2><p class="muted">Se borra también lo que marcaste como comprado, y el asesor dejará de tenerlo en cuenta. No se puede deshacer.</p>
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" style="background:var(--rojo)" data-a="borrarPropSi" data-id="${esc(b.dataset.id)}">Borrar</button></div>`),
  borrarPropSi:b=>{Cartera.borrarPropuesta(+b.dataset.id);cerrar();renderInversion();toast('Propuesta borrada',false)},
  preciosProp:async b=>{if(!IA.td)return;b.disabled=true;b.textContent='Actualizando…';
    const precios=await Cartera.cotizar(Cartera.cargar().flatMap(e=>e.productos),IA.td);
    inv.precios=Cartera.fusionarPrecios(inv.precios,precios);renderInversion()},
};

const ACC={
  cuentas:()=>volver(),
  inicio:()=>mostrarInicio(),
  nuevoBanco:()=>hojaBanco(null),
  guardarBanco,
  borrarBanco:pedirBorrado,
  nuevaCuenta:()=>hojaCuenta(null),
  guardarCuenta,
  borrarCuenta:pedirBorrado,
  borrarSi:borrarConfirmado,
  atribuir:()=>{if(F)hojaAtribuir(F.id)},
  guardarAtr:guardarAtribucion,
  volverGasto:()=>{const g=ATR&&S.gastos.find(x=>x.id===ATR.gid);ATR=null;if(g)formGasto(g);else cerrar()},
  quitarAtr:()=>{const g=F&&S.gastos.find(x=>x.id===F.id);if(g){g.atribuidoA=null;save();render();formGasto(g)}},
  derechos:hojaDerechos,
  nuevoDerecho:()=>hojaDerecho(null),
  guardarDerecho,
  cobrarSi:()=>cobrar(true),
  cobrarNo:()=>cobrar(false),
  importar:()=>{const i=$('fileExtracto');i.value='';i.click()},
  cerrarImp:()=>{IMP=null;cerrar()},
  confirmarImp:confirmarImport,
  impIA:clasificarImportIA,
  ayuda:hojaAyuda,
  config:hojaConfig,
  cerrar:()=>cerrar(),
  guardarIA:async()=>{
    const nueva=$('iaClave').value.trim(),pin=$('iaPin').value,anterior=IA;
    IA={clave:nueva||(anterior.claveCifrada?anterior.clave:''),modelo:$('iaModelo').value.trim()||MODELO_DEF,td:$('iaTd').value.trim()};
    if(!nueva&&anterior.claveCifrada)IA.claveCifrada=anterior.claveCifrada;
    // Una clave nueva sobre una protegida necesita PIN: si no, se guardaría sin cifrar sin que lo notes.
    if(nueva&&anterior.claveCifrada&&!pin){toast('Tu clave estaba protegida: escribe un PIN para la nueva',false);IA=anterior;return}
    if(pin){
      if(pin.length<Cifrado.MIN_PIN){toast('El PIN debe tener al menos 4 cifras',false);IA=anterior;return}
      const texto=nueva||anterior.clave;if(!texto){toast('Pega la clave para protegerla con el PIN',false);IA=anterior;return}
      if(!Cifrado.disponible()){toast('Este navegador no puede cifrar la clave',false);IA=anterior;return}
      try{IA.claveCifrada=await Cifrado.cifrar(texto,pin);IA.clave=texto}
      catch(e){toast('No se pudo proteger la clave. No se ha guardado nada.',false);IA=anterior;return}
    }
    saveIA();if(tieneClave()&&inv.error&&!inv.cargando)inv.error=null;cerrar();renderInversion();
    toast(IA.claveCifrada?'Clave guardada y protegida con PIN':tieneClave()?'Clave guardada':'Sin clave',false)},
  quitarClave:()=>{IA.clave='';delete IA.claveCifrada;if(esperaPin){const r=esperaPin;esperaPin=null;r(false)}saveIA();cerrar();renderInversion();toast('Clave eliminada de este dispositivo',false)},
  analizar,
  pinOk,pinCancelar,
  hacerCopia:exportar,compartirCopia,posponerCopia,
  verDevol:hojaDevolucionesAntiguas,corregirDevol:corregirDevoluciones,ignorarDevol:ignorarDevoluciones,
  presupuestos:hojaPresupuestos,guardarPresupuestos,
  enviar:()=>{const t=$('pregunta').value;if(t.trim()&&!inv.cargando){$('pregunta').value='';preguntar(t)}},
  reintentar:()=>{const p=inv.pendiente;if(p)preguntar(p)},
  nueva:()=>{CH=[];inv.error=null;inv.pendiente=null;inv.ultima=null;saveChat();renderInversion()}
};

document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  const ds=t.dataset;
  if(ds.a&&ACC_CARTERA[ds.a]){ACC_CARTERA[ds.a](t);return}
  if(ds.a&&ACC[ds.a]){ACC[ds.a]();return}
  if(ds.mod){inv.mod=ds.mod;saveInv();renderInversion();return}
  if(ds.per){inv.per=ds.per;saveInv();renderInversion();return}
  if(ds.pla){inv.pla=ds.pla;saveInv();renderInversion();return}
  if(ds.reg){inv.reg=ds.reg;saveInv();renderInversion();return}
  if(ds.est){inv.est=ds.est;saveInv();renderInversion();return}
  if(ds.esg){inv.esg=ds.esg;saveInv();renderInversion();return}
  if(ds.evi){inv.evi=inv.evi.includes(ds.evi)?inv.evi.filter(x=>x!==ds.evi):inv.evi.concat(ds.evi);saveInv();renderInversion();return}
  if(ds.p){periodo=ds.p;renderResumen();renderGraficos();return}
  if(ds.v){ir(ds.v);return}
  if(ds.c){const c=S.conceptos.find(x=>String(x.id)===ds.c);if(c)formConcepto(c,c.tipo==='INGRESO'?['INGRESO']:['GASTO_FIJO','GASTO_VARIABLE']);return}
  if(ds.g){const g=S.gastos.find(x=>String(x.id)===ds.g);if(g)formGasto(g);return}
  if(ds.cuenta){abrirCuenta(+ds.cuenta);return}
  if(ds.banco){mostrarBanco(+ds.banco);return}
  if(ds.resumen!=null){abrirResumen(ds.resumen===''?null:+ds.resumen);return}
  if(ds.editcuenta){hojaCuenta(CUENTAS.find(x=>x.id===+ds.editcuenta));return}
  if(ds.editbanco){hojaBanco(BANCOS.find(x=>x.id===+ds.editbanco));return}
  if(ds.color!=null&&EDIT){EDIT.color=+ds.color;document.querySelectorAll('#cColores button').forEach(b=>b.classList.toggle('on',b===t));return}
  if(ds.gsel!=null){GSEL=ds.gsel||null;renderGraficos();return}
  if(ds.dacc){accionDerecho(ds.dacc,+ds.id);return}
  if(ds.sub&&F){F.sub=ds.sub;validar();return}
  if(ds.t&&F){if(F.tipo!==ds.t)F.sub=null;F.tipo=ds.t;document.querySelectorAll('#fTipos .chip').forEach(b=>b.classList.toggle('on',b===t));validar();return}
  switch(t.id){
    case 'fab':
      if(vista==='ingresos')formConcepto(null,['INGRESO']);
      else if(vista==='gastos')formConcepto(null,['GASTO_FIJO','GASTO_VARIABLE']);
      else formGasto(null);
      break;
    case 'fOk':guardar();break;
    case 'fCan':cerrar();break;
    case 'fDel':borrar();break;
    case 'ejemplo':cargarEjemplo();break;
    case 'exp':exportar();break;
    case 'imp':importar();break;
    case 'copiar':copiar();break;
    case 'descargar':descargar();break;
    case 'hacerImp':hacerImportar();break;
    case 'reset':pedirReset();break;
    case 'hacerReset':S=vacioS();save();cerrar();render();toast('Datos borrados',false);break;
    case 'undo':
      if(borrado){S[borrado.key].splice(borrado.i,0,borrado.item);borrado=null;save();render()}
      clearTimeout(toastT);M.presencia($('toast'),false,M.presets.toast);break;
  }
});
const alCambiar=e=>{
  if(e.type==='change'&&e.target.dataset&&e.target.dataset.atr!=null&&ATR){
    const id=+e.target.dataset.atr;if(e.target.checked)ATR.sel.add(id);else ATR.sel.delete(id);totalAtr();return;
  }
  if(e.type==='change'&&e.target.dataset&&e.target.dataset.imp!=null&&IMP&&IMP.filas){
    const f=IMP.filas.find(x=>x.id===+e.target.dataset.imp);
    if(f){const [t,sb]=e.target.value.split('|');f.tipo=t==='IGNORAR'?null:t;f.sub=f.tipo?(sb||'otros'):null;f.dudoso=false;hojaImport()}
    return;
  }
  if(e.target.closest('#sheet'))validar();
};
// Intro envía la pregunta (Mayús+Intro hace salto de línea). isComposing evita enviar a mitad de una tilde o un dictado.
$('pregunta').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ACC.enviar()}
});
$('fileExtracto').addEventListener('change',e=>{const a=e.target.files&&e.target.files[0];if(a)importarArchivo(a)});
document.addEventListener('input',alCambiar);
document.addEventListener('change',alCambiar);
$('modal').addEventListener('click',e=>{if(e.target.id==='modal')cerrar()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cerrar()});
M.iniciarHoja($('modal'),$('sheet'),cerrar);
Cartera.iniciar({E,esc,donut,colores:PALETA_SUB});
const hojaAbierta=()=>$('modal').classList.contains('on');
G.iniciar({
  fab:$('fab'),
  puedeBorrar:()=>!LECTURA&&!hojaAbierta(),
  puedeCambiarVista:()=>!hojaAbierta()&&!$('pantallaCuentas').classList.contains('on')&&$('tabs').style.display!=='none',
  vistaActual:()=>$('v-'+vista),
  cambiarVista:dir=>{const i=ORDEN_VISTAS.indexOf(vista)+dir;if(i<0||i>=ORDEN_VISTAS.length)return false;ir(ORDEN_VISTAS[i]);return true},
  borrar:borrarPorId,
});
$('ahorro').addEventListener('input',e=>{S.ahorro=Number(e.target.value);save();renderResumen();G.pulso($('pct'))});

$('hoy').textContent=new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
mostrarInicio();
// Evolución: tocar (o Intro sobre) un mes enseña su detalle.
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('[data-mes]');if(g)elegirMesEvolucion(g.dataset.mes)});
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('[data-mes]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();elegirMesEvolucion(g.dataset.mes)}});
// Que Safari no borre los datos por falta de espacio, y el aviso pendiente tras restaurar una copia.
pedirPersistencia();
try{const a=sessionStorage.getItem(KEY_AVISO_INICIO);if(a){sessionStorage.removeItem(KEY_AVISO_INICIO);toast(a,false)}}catch(e){}
try{if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
