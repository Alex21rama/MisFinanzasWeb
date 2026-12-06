// Suscripciones y gastos fijos detectados solos: cargos del mismo comercio que se repiten con una periodicidad
// estable y un importe parecido (Netflix, el gimnasio, el seguro…). Propone añadirlos como gastos fijos y avisa
// cuando uno que ya tienes apuntado sube de precio.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const KEY_REC_IGNORADOS='misfinanzas-recurrentes-ignorados';
// [frecuencia, días entre cargos, margen en días, cargos mínimos para fiarse]
const PERIODOS=[['SEMANAL',7,2,4],['QUINCENAL',14,3,3],['MENSUAL',30.4,6,3],['BIMESTRAL',61,9,3],['TRIMESTRAL',91,14,3],['SEMESTRAL',182,25,2],['ANUAL',365,35,2]];
const VARIACION_MAX=0.15;   // importes dentro de ±15 % de la mediana: es un fijo (el súper varía más)
const REGULARIDAD_MIN=0.6;  // al menos el 60 % de los intervalos encajan con la periodicidad
const SUBIDA_MIN=0.02;      // subidas de más del 2 % sobre lo apuntado se avisan
const VIGENCIA=1.6;         // si el último cargo es más antiguo que 1,6 periodos, se da por terminado
const LARGO_CLAVE_MIN=4;

const mediana=l=>{const s=[...l].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const diasEntre=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/MS_DIA);
const sinSignos=s=>normalizar(s).replace(/[^a-z0-9]/g,'');

// Periodicidad de una lista de fechas ordenadas, o null si no es regular.
function frecuenciaDe(fechas){
  if(fechas.length<2)return null;
  const inter=fechas.slice(1).map((f,i)=>diasEntre(fechas[i],f)).filter(d=>d>0);
  if(!inter.length)return null;
  const med=mediana(inter);
  const p=PERIODOS.find(([,dias,margen])=>Math.abs(med-dias)<=margen);
  if(!p)return null;
  const [frec,dias,margen,minCargos]=p;
  if(fechas.length<minCargos)return null;
  const encajan=inter.filter(d=>Math.abs(d-dias)<=margen).length/inter.length;
  return encajan>=REGULARIDAD_MIN?{frecuencia:frec,dias}:null;
}

// Concepto ya apuntado que corresponde a un comercio (por nombre), si lo hay.
function conceptoDe(clave){
  return S.conceptos.find(c=>{
    if(c.tipo==='INGRESO')return false;
    const n=sinSignos(c.nombre);
    return n.length>=LARGO_CLAVE_MIN&&(n.includes(clave)||clave.includes(n));
  })||null;
}

// Cargos que se repiten, agrupados por comercio. Cada uno: {clave,nombre,importe,anterior,frecuencia,ultima,veces,concepto,subida}
function detectarRecurrentes(hoy=new Date()){
  const grupos={};
  S.gastos.forEach(g=>{
    if(g.tipo==='INGRESO'||!(g.importe>0))return;
    const k=sinSignos(claveComercio(g.descripcion)||'');
    if(k.length<LARGO_CLAVE_MIN)return;
    (grupos[k]=grupos[k]||[]).push(g);
  });
  const hoyIso=iso(hoy),res=[];
  Object.entries(grupos).forEach(([clave,lista])=>{
    lista.sort((a,b)=>a.fecha.localeCompare(b.fecha));
    // Un cargo por día como mucho (los duplicados del mismo día no cuentan como repetición).
    const porDia=lista.filter((g,i)=>i===0||g.fecha!==lista[i-1].fecha);
    const f=frecuenciaDe(porDia.map(g=>g.fecha));if(!f)return;
    const importes=porDia.map(g=>g.importe),med=mediana(importes);
    if(importes.some(v=>Math.abs(v-med)/med>VARIACION_MAX))return;
    const ultimo=porDia[porDia.length-1];
    if(diasEntre(ultimo.fecha,hoyIso)>f.dias*VIGENCIA)return;
    const concepto=conceptoDe(clave);
    const anterior=porDia.length>1?porDia[porDia.length-2].importe:ultimo.importe;
    const base=concepto?concepto.importe:anterior;
    res.push({clave,nombre:ultimo.descripcion,importe:ultimo.importe,anterior,frecuencia:f.frecuencia,ultima:ultimo.fecha,
      veces:porDia.length,concepto,subida:ultimo.importe>base*(1+SUBIDA_MIN)?{de:base,a:ultimo.importe}:null});
  });
  return res.sort((a,b)=>b.importe-a.importe);
}

// Lo que hay que enseñar: fijos nuevos sin apuntar (no descartados) y subidas de precio de los ya apuntados.
let RECURRENTES=[];
function pendientesRecurrentes(){
  const ignorados=new Set(leerJSON(KEY_REC_IGNORADOS,[]));
  RECURRENTES=detectarRecurrentes().filter(r=>(!r.concepto&&!ignorados.has(r.clave))||(r.concepto&&r.subida));
  return RECURRENTES;
}

function avisoRecurrentes(){
  if(LECTURA)return '';
  const l=pendientesRecurrentes();if(!l.length)return '';
  const nuevos=l.filter(r=>!r.concepto).length,subidas=l.length-nuevos;
  const titulo=[nuevos?plural(nuevos,'gasto que se repite','gastos que se repiten'):'',subidas?plural(subidas,'subida de precio','subidas de precio'):''].filter(Boolean).join(' y ');
  return `<div class="card tip"><h2>He encontrado ${titulo}</h2>
    <p class="muted" style="margin:0">Suscripciones y pagos fijos que salen en tus movimientos. Apúntalos para que tu previsión sea exacta.</p>
    <div class="acts"><button class="btn" data-a="verRecurrentes">Revisar</button></div></div>`;
}

function hojaRecurrentes(){
  const l=pendientesRecurrentes();
  if(!l.length){cerrar();return}
  abrir(`<h2>Gastos que se repiten</h2><p class="muted">Detectados en tus movimientos por su comercio, su importe y cada cuánto se cobran.</p>`
    +l.map((r,i)=>`<div class="rec">
      <div class="rec-cab"><b>${esc(r.nombre)}</b><span class="n">${E(r.importe)}</span></div>
      <div class="muted">${esc(FREQ[r.frecuencia][0])} · ${plural(r.veces,'cargo','cargos')} · último ${fmtFecha(r.ultima)}</div>
      ${r.subida?`<p class="rec-subida">Ha subido de ${E(r.subida.de)} a ${E(r.subida.a)}${r.concepto?` (tienes apuntado «${esc(r.concepto.nombre)}»)`:''}</p>`:''}
      <div class="acts">${r.concepto
        ?`<button class="btn" data-a="actualizarRecurrente" data-rec="${i}">Actualizar a ${E(r.importe)}</button>`
        :`<button class="btn" data-a="anadirRecurrente" data-rec="${i}">Añadir como gasto fijo</button><button class="btn ghost" data-a="ignorarRecurrente" data-rec="${i}">No es fijo</button>`}</div></div>`).join('')
    +`<div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cerrar</button></div>`);
}

// Nombre limpio para el concepto: la descripción del banco sin números de operación ni fechas.
const nombreConcepto=d=>{const t=String(d).replace(/\d{3,}|\d+\/\d+(\/\d+)?/g,'').replace(/\s+/g,' ').trim();return (t||String(d)).slice(0,60)};

function anadirRecurrente(i){
  const r=RECURRENTES[i];if(!r)return;
  S.conceptos.push({id:Date.now(),nombre:nombreConcepto(r.nombre),importe:r.importe,tipo:'GASTO_FIJO',frecuencia:r.frecuencia});
  save();render();toast(`«${nombreConcepto(r.nombre)}» añadido a tus gastos fijos`,false);hojaRecurrentes();
}
function ignorarRecurrente(i){
  const r=RECURRENTES[i];if(!r)return;
  escribirJSON(KEY_REC_IGNORADOS,[...new Set(leerJSON(KEY_REC_IGNORADOS,[]).concat(r.clave))]);
  render();hojaRecurrentes();
}
function actualizarRecurrente(i){
  const r=RECURRENTES[i];if(!r||!r.concepto)return;
  r.concepto.importe=r.importe;save();render();toast(`«${r.concepto.nombre}» actualizado a ${E(r.importe)}`,false);hojaRecurrentes();
}
