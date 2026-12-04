// Presupuestos por categoría: un límite al mes por subcategoría de caprichos y gastos variables, con su barra
// en el resumen y un aviso al acercarte (80 %) o pasarte.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const TIPOS_PRESUPUESTO=['CAPRICHO','VARIABLE'];
const UMBRAL_AVISO=0.8;
const clavePresu=(tipo,sub)=>`${tipo}|${sub||'otros'}`;

// Gastado este mes en una categoría (ya descontadas devoluciones e ingresos atribuidos).
function gastadoMes(tipo,sub){
  const [ini,fin]=rango('MES',new Date()),a=iso(ini),b=iso(fin);
  return netos(S.gastos).filter(g=>g.tipo===tipo&&(g.subcategoria||'otros')===(sub||'otros')&&g.fecha>=a&&g.fecha<=b)
    .reduce((t,g)=>t+g.importe,0);
}

function renderPresupuestos(){
  const el=$('presupuestos');if(!el)return;
  if(LECTURA){el.style.display='none';return}
  el.style.display='';
  const p=S.presupuestos||{},claves=Object.keys(p).filter(k=>p[k]>0);
  if(!claves.length){
    el.innerHTML=`<h2>Presupuestos</h2><p class="muted" style="margin:0">Ponte un límite al mes en lo que más se te va (comida fuera, ropa, ocio…) y te aviso al acercarte.</p>
      <div class="acts"><button class="btn ghost" data-a="presupuestos">Crear presupuestos</button></div>`;
    return;
  }
  el.innerHTML=`<h2>Presupuestos de este mes</h2>`+claves.map(k=>{
    const [t,sub]=k.split('|'),lim=p[k],g=gastadoMes(t,sub),pc=Math.max(0,Math.round(g/lim*100));
    const estado=pc>=100?'over':pc>=UMBRAL_AVISO*100?'cerca':'';
    return `<div class="presu"><div class="presu-cab"><span>${esc(nombreSub(t,sub))}</span><span class="n">${E(Math.max(0,g))} de ${E(lim)}</span></div>
      <div class="mbar" role="progressbar" aria-label="${esc(nombreSub(t,sub))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100,pc)}"><i class="${estado}" style="--p:${Math.min(100,pc)}"></i></div>
      ${pc>=100?`<p class="presu-aviso">Te has pasado ${E(g-lim)}</p>`:''}</div>`;
  }).join('')+`<div class="acts"><button class="btn ghost" data-a="presupuestos">Cambiar presupuestos</button></div>`;
}

function hojaPresupuestos(){
  const p=S.presupuestos||{};
  abrir(`<h2>Presupuestos al mes</h2><p class="muted">Deja en blanco lo que no quieras limitar.</p>`
    +TIPOS_PRESUPUESTO.map(t=>`<h3>${esc(TIPOG[t])}</h3>`+(SUBCAT[t]||[]).map(([id,n])=>{
      const k=clavePresu(t,id);
      return `<label for="pr-${esc(k)}">${esc(n)}</label><input class="f" id="pr-${esc(k)}" data-presu="${esc(k)}" inputmode="decimal" autocomplete="off" value="${p[k]?numTxt(p[k]):''}" placeholder="Sin límite">`;
    }).join('')).join('')
    +`<div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="guardarPresupuestos">Guardar</button></div>`);
}

function guardarPresupuestos(){
  const nuevo={};
  document.querySelectorAll('#sheet [data-presu]').forEach(i=>{const v=num(i.value);if(v>0)nuevo[i.dataset.presu]=Math.round(v*100)/100});
  S.presupuestos=nuevo;save();cerrar();render();toast('Presupuestos guardados',false);
}

// Aviso al apuntar un gasto: null si no hay presupuesto o aún va holgado.
function avisoPresupuesto(tipo,sub){
  const lim=(S.presupuestos||{})[clavePresu(tipo,sub)];if(!(lim>0))return null;
  const g=gastadoMes(tipo,sub),pc=g/lim,n=nombreSub(tipo,sub);
  if(pc>=1)return `Te has pasado en ${n}: ${E(g)} de ${E(lim)} este mes`;
  if(pc>=UMBRAL_AVISO)return `Llevas ${E(g)} de ${E(lim)} en ${n} (${Math.round(pc*100)} %)`;
  return null;
}

// Presupuestos válidos de una copia de seguridad.
function limpiarPresupuestos(p){
  const out={};
  Object.entries(p&&typeof p==='object'?p:{}).forEach(([k,v])=>{
    const [t,sub]=String(k).split('|');
    if(TIPOS_PRESUPUESTO.includes(t)&&(SUBCAT[t]||[]).some(([id])=>id===sub)&&Number.isFinite(v)&&v>0)out[clavePresu(t,sub)]=v;
  });
  return out;
}
