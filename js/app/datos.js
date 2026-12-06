// Protección de datos: almacenamiento persistente, copia completa (todas las cuentas), recordatorio de copia
// y corrección de las devoluciones importadas antes de que la app guardara el signo de los importes.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const KEY_ULTIMA_COPIA='misfinanzas-ultima-copia';
const KEY_COPIA_POSPUESTA='misfinanzas-copia-pospuesta';
const KEY_DEVOL_IGNORADAS='misfinanzas-devoluciones-ignoradas';
const KEY_AVISO_INICIO='misfinanzas-aviso-inicio';
const TIPO_COPIA='misfinanzas-completa';
const DIAS_RECORDAR_COPIA=30;
const DIAS_POSPONER_COPIA=7;
const MIN_MOVIMIENTOS_RECORDAR=10;
const MS_DIA=864e5;

// ---------- Que el navegador no borre los datos ----------
// Safari puede borrar el almacenamiento de una web si el móvil se queda sin espacio. Esto le pide que no lo haga.
async function pedirPersistencia(){
  try{
    if(!navigator.storage||!navigator.storage.persist)return null;
    if(await navigator.storage.persisted())return true;
    return await navigator.storage.persist();
  }catch(e){return null}
}

// ---------- Copia completa ----------
// Bancos, cuentas, datos de cada cuenta, correcciones aprendidas, propuestas guardadas y preferencias del asesor.
// Nunca incluye las claves de Gemini ni de Twelve Data.
function copiaCompleta(){
  const datos={};
  CUENTAS.forEach(c=>{datos[c.id]=Object.assign(vacioS(),leerJSON(claveCuenta(c.id),{}))});
  if(CUENTA!=null&&!LECTURA)datos[CUENTA]=S;
  return {tipo:TIPO_COPIA,version:1,fecha:iso(new Date()),bancos:BANCOS,cuentas:CUENTAS,datos,
    aprendidas:APR,cartera:leerJSON('misfinanzas-cartera',[]),preferencias:leerJSON(KEY_INV,{})};
}
const textoCopia=()=>JSON.stringify(copiaCompleta(),null,1);
const nombreCopia=()=>'misfinanzas-'+iso(new Date())+'.json';
const marcarCopia=()=>{try{localStorage.setItem(KEY_ULTIMA_COPIA,iso(new Date()));localStorage.removeItem(KEY_COPIA_POSPUESTA)}catch(e){}};

// En el iPhone abre la hoja de compartir: "Guardar en Archivos" (iCloud Drive) o enviarla. Si no se puede, la descarga.
async function compartirCopia(){
  const archivo=new File([textoCopia()],nombreCopia(),{type:'application/json'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[archivo]})){
      await navigator.share({files:[archivo],title:'Copia de Mis Finanzas'});
      marcarCopia();cerrar();render();toast('Copia guardada',false);return;
    }
  }catch(e){if(e&&e.name==='AbortError')return}
  descargar();
}

// Comprueba una copia completa antes de usarla: misma idea que limpiarCopia, para todas las cuentas a la vez.
const CLAVE_APRENDIDA=/^([A-Z_]+(\|[a-z0-9_]*)?|IGNORAR)$/;
function limpiarCopiaCompleta(d){
  if(!d||d.tipo!==TIPO_COPIA||!Array.isArray(d.bancos)||!Array.isArray(d.cuentas)||!d.datos||typeof d.datos!=='object')throw new Error('formato');
  const bancos=d.bancos.filter(b=>b&&esId(b.id)).map(b=>({id:b.id,nombre:texto(b.nombre,60)||'Banco',color:Number.isInteger(b.color)?b.color:0}));
  const idsBanco=new Set(bancos.map(b=>b.id));
  const cuentas=d.cuentas.filter(c=>c&&esId(c.id)&&idsBanco.has(c.bancoId)).map(c=>({id:c.id,bancoId:c.bancoId,
    nombre:texto(c.nombre,60)||'Cuenta',tipo:TIPOS_CUENTA[c.tipo]?c.tipo:'OTRA',ultimos4:texto(c.ultimos4,4).replace(/\D/g,''),
    saldo:Number.isFinite(c.saldo)?c.saldo:null,saldoFecha:esFecha(c.saldoFecha)?c.saldoFecha:null}));
  if(!cuentas.length)throw new Error('sin cuentas');
  let omitidos=d.bancos.length-bancos.length+d.cuentas.length-cuentas.length;
  const datos={};
  cuentas.forEach(c=>{
    const x=d.datos[c.id];
    if(!x){datos[c.id]=vacioS();return}
    try{const r=limpiarCopia(x);datos[c.id]=r.datos;omitidos+=r.omitidos}catch(e){datos[c.id]=vacioS();omitidos++}
  });
  const aprendidas={};
  Object.entries(d.aprendidas&&typeof d.aprendidas==='object'?d.aprendidas:{}).forEach(([k,v])=>{
    if(typeof k==='string'&&k.length<=80&&typeof v==='string'&&CLAVE_APRENDIDA.test(v))aprendidas[k]=v;
  });
  const cartera=(Array.isArray(d.cartera)?d.cartera:[]).filter(e=>e&&esId(e.id)&&esFecha(e.fecha)&&Array.isArray(e.productos)).map(e=>({
    id:e.id,fecha:e.fecha,total:Number.isFinite(e.total)?e.total:0,modalidad:e.modalidad==='MENSUAL'?'MENSUAL':'UNICA',
    perfil:PERF[e.perfil]?e.perfil:null,plazo:PLA[e.plazo]?e.plazo:null,
    productos:e.productos.filter(p=>p&&typeof p.nombre==='string'&&Number.isFinite(p.importe)).map(p=>({
      nombre:texto(p.nombre,80),tipo:texto(p.tipo,12),importe:p.importe,ticker:texto(p.ticker,16).replace(/[^A-Za-z0-9.\-:]/g,''),
      isin:texto(p.isin,12),mercado:texto(p.mercado,40),motivo:texto(p.motivo,600),riesgo:texto(p.riesgo,300),comprado:p.comprado===true,
      ...(Number.isFinite(p.precioInicial)?{precioInicial:p.precioInicial,moneda:texto(p.moneda,8),fechaPrecio:esFecha(p.fechaPrecio)?p.fechaPrecio:null}:{})}))}));
  const pref=d.preferencias&&typeof d.preferencias==='object'?d.preferencias:{};
  const preferencias={};['mod','per','pla','reg','est','esg'].forEach(k=>{if(typeof pref[k]==='string')preferencias[k]=pref[k].slice(0,20)});
  if(Array.isArray(pref.evi))preferencias.evi=pref.evi.filter(x=>typeof x==='string').slice(0,10);
  return {bancos,cuentas,datos,aprendidas,cartera,preferencias,omitidos};
}

// Sustituye todo por la copia y recarga la app.
function restaurarCopiaCompleta(c){
  // Todo o nada: se guarda lo anterior y, si alguna escritura falla (sin espacio), se deja como estaba.
  const escrituras=[[KEY_BANCOS,c.bancos],[KEY_CUENTAS,c.cuentas],...c.cuentas.map(x=>[claveCuenta(x.id),c.datos[x.id]]),
    [KEY_APR,c.aprendidas],['misfinanzas-cartera',c.cartera],[KEY_INV,c.preferencias]];
  const antes=Object.keys(localStorage).filter(k=>k.startsWith('misfinanzas')&&k!==KEY_IA).map(k=>[k,localStorage.getItem(k)]);
  try{
    // Las cuentas que no están en la copia se quitan (si no, quedarían datos sueltos).
    antes.forEach(([k])=>{if(k===KEY||k.startsWith('misfinanzas-c-'))localStorage.removeItem(k)});
    escrituras.forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));
  }catch(e){
    try{antes.forEach(([k,v])=>localStorage.setItem(k,v))}catch(e2){}
    $('jErr').textContent='No hay espacio para restaurar la copia. Tus datos siguen como estaban.';return;
  }
  try{sessionStorage.setItem(KEY_AVISO_INICIO,c.omitidos?`Copia restaurada. Se omitieron ${plural(c.omitidos,'registro no válido','registros no válidos')}.`:'Copia restaurada')}catch(e){}
  location.reload();
}

// ---------- Recordatorio de copia ----------
function diasDesde(fecha){return fecha?Math.floor((Date.now()-new Date(fecha+'T12:00').getTime())/MS_DIA):null}
function estadoCopia(){
  const d=diasDesde(localStorage.getItem(KEY_ULTIMA_COPIA));
  if(d==null)return 'Todavía no has hecho ninguna copia completa.';
  if(d===0)return 'Última copia completa: hoy.';
  return `Última copia completa: hace ${plural(d,'día','días')}.`;
}
function hayQueRecordarCopia(){
  if(LECTURA||S.gastos.length+S.conceptos.length<MIN_MOVIMIENTOS_RECORDAR)return false;
  const pospuesta=diasDesde(localStorage.getItem(KEY_COPIA_POSPUESTA));
  if(pospuesta!=null&&pospuesta<DIAS_POSPONER_COPIA)return false;
  const d=diasDesde(localStorage.getItem(KEY_ULTIMA_COPIA));
  return d==null||d>=DIAS_RECORDAR_COPIA;
}
function posponerCopia(){try{localStorage.setItem(KEY_COPIA_POSPUESTA,iso(new Date()))}catch(e){}render()}

// ---------- Devoluciones antiguas ----------
// La clave de cada movimiento importado guarda el importe original del banco ("fecha|importe|comercio").
// Antes la app guardaba siempre el importe en positivo: si el banco lo tenía en positivo (entró dinero) y se
// marcó como gasto, hoy cuenta como gasto cuando debería restar. Esta función los encuentra.
function importeOriginal(g){
  if(typeof g.clave!=='string')return null;
  const v=parseFloat(g.clave.split('|')[1]);
  return Number.isFinite(v)&&v!==0?v:null;
}
function devolucionesAntiguas(){
  const ignoradas=new Set(leerJSON(KEY_DEVOL_IGNORADAS,[]));
  return S.gastos.filter(g=>{
    const o=importeOriginal(g);if(o==null||ignoradas.has(g.id))return false;
    const correcto=g.tipo==='INGRESO'?o:-o;
    return Math.abs(g.importe-correcto)>0.005&&Math.abs(Math.abs(g.importe)-Math.abs(o))<0.005;
  });
}
function hojaDevolucionesAntiguas(){
  const l=devolucionesAntiguas();if(!l.length)return;
  abrir(`<h2>Corregir ${plural(l.length,'movimiento','movimientos')}</h2>
    <p class="muted">Se importaron antes de que la app guardara el signo. Entró dinero pero está marcado como gasto (o al revés), así que hoy suman cuando deberían restar.</p>
    ${l.map(g=>`<div class="row"><span>${esc(g.descripcion)} <small class="muted">${fmtFecha(g.fecha)} · ${esc(TIPOG[g.tipo]||g.tipo)}</small></span><span class="n">${E(Math.abs(g.importe))}</span></div>`).join('')}
    <div class="acts"><button class="btn danger" data-a="ignorarDevol">Dejarlos así</button><span class="sp"></span><button class="btn ghost" data-a="cerrar">Ahora no</button><button class="btn" data-a="corregirDevol">Corregir</button></div>`);
}
function corregirDevoluciones(){
  const l=devolucionesAntiguas();
  l.forEach(g=>{const o=importeOriginal(g);g.importe=g.tipo==='INGRESO'?o:-o});
  save();cerrar();render();toast(`${plural(l.length,'movimiento corregido','movimientos corregidos')}`,false);
}
function ignorarDevoluciones(){
  const ids=leerJSON(KEY_DEVOL_IGNORADAS,[]).concat(devolucionesAntiguas().map(g=>g.id));
  escribirJSON(KEY_DEVOL_IGNORADAS,[...new Set(ids)]);cerrar();render();
}

// ---------- Avisos del resumen ----------
function avisosDatos(){
  let h=avisoRecurrentes();
  const dev=LECTURA?[]:devolucionesAntiguas();
  if(dev.length)h+=`<div class="card tip"><h2>Hay ${plural(dev.length,'devolución','devoluciones')} contando como gasto</h2>
    <p class="muted" style="margin:0">Se importaron antes de un arreglo y suman a tus gastos cuando deberían restar.</p>
    <div class="acts"><button class="btn" data-a="verDevol">Revisar y corregir</button></div></div>`;
  if(hayQueRecordarCopia())h+=`<div class="card tip"><h2>Haz una copia de tus datos</h2>
    <p class="muted" style="margin:0">${esc(estadoCopia())} Si se borran los datos de Safari o cambias de móvil, la necesitarás.</p>
    <div class="acts"><button class="btn" data-a="hacerCopia">Hacer copia ahora</button><button class="btn ghost" data-a="posponerCopia">Dentro de una semana</button></div></div>`;
  return h;
}
