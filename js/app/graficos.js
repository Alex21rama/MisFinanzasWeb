// Gráficos circulares del resumen.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// ---------- Gráficos circulares ----------
const COLOR_TIPO={FIJO:'var(--c-fijo)',VARIABLE:'var(--c-variable)',CAPRICHO:'var(--c-capricho)',PUNTUAL:'var(--c-puntual)'};
const PALETA_SUB=['#1E7A46','#D4A72C','#2F7D9A','#C0583A','#7A5BA6','#8FBF5A','#E08E3C','#B04A72','#5F6B63'];
let GSEL=null;
// Fecha dentro del periodo anterior al que contiene h (semana, mes o año pasados).
function anterior(p,h){
  if(p==='SEMANA')return new Date(h.getFullYear(),h.getMonth(),h.getDate()-7);
  if(p==='MES')return new Date(h.getFullYear(),h.getMonth()-1,1);
  return new Date(h.getFullYear()-1,0,1);
}
const PASADO={SEMANA:'la semana pasada',MES:'el mes pasado',ANO:'el año pasado'};
function reparto(tipo,ref=new Date()){
  const [ini,fin]=rango(periodo,ref),a=iso(ini),b=iso(fin);
  const del=netos(S.gastos).filter(g=>g.fecha>=a&&g.fecha<=b&&g.tipo!=='INGRESO'&&(!tipo||g.tipo===tipo)),acc={};
  del.forEach(g=>{const k=tipo?(g.subcategoria||'otros'):g.tipo;acc[k]=(acc[k]||0)+g.importe});
  return Object.entries(acc).filter(([,v])=>v>0.005).map(([k,v])=>({clave:k,nombre:tipo?nombreSub(tipo,k):TIPOG[k],importe:v})).sort((x,y)=>y.importe-x.importe);
}
function donut(porciones,colores,centro,sub){
  const total=porciones.reduce((a,p)=>a+p.importe,0),R=70,C=2*Math.PI*R,hueco=porciones.length>1?2:0;
  let off=0;
  const arcos=porciones.map((p,i)=>{const len=p.importe/total*C;
    const c=`<circle r="${R}" cx="100" cy="100" fill="none" style="stroke:${colores[i%colores.length]}" stroke-width="34" stroke-dasharray="${Math.max(len-hueco,0.8)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 100 100)"/>`;
    off+=len;return c}).join('');
  return `<div class="donut" role="img" aria-label="${esc(porciones.map(p=>p.nombre+' '+Math.round(p.importe/total*100)+' %').join(', '))}"><svg viewBox="0 0 200 200">${arcos}</svg><div class="c"><b>${E(total)}</b><span class="muted">${esc(sub)}</span></div></div>`;
}
function renderGraficos(){
  G.donutNuevo();
  const P=PER[periodo];
  // Si el periodo actual aún no tiene gastos (p. ej. los primeros días de mes), se enseña el anterior.
  let ref=new Date(),porTipo=reparto(null,ref),previo=false;
  if(!porTipo.length){
    const ant=anterior(periodo,ref),pt=reparto(null,ant);
    if(pt.length){ref=ant;porTipo=pt;previo=true}
  }
  const tipos=porTipo.map(p=>p.clave);
  if(GSEL&&!tipos.includes(GSEL))GSEL=null;
  let h=previo?`<h2>¿En qué se fue tu dinero ${PASADO[periodo]}?</h2><p class="muted" style="margin:-6px 0 12px">Aún no hay gastos de ${P.este}, así que te enseño ${PASADO[periodo]}.</p>`
    :`<h2>¿En qué se va tu dinero ${P.este}?</h2>`;
  if(!porTipo.length){
    $('graf').innerHTML=h+`<p class="muted" style="margin:0">Cuando apuntes o importes gastos de ${P.este}, aquí verás en qué se reparten.</p>`
      +(periodo!=='ANO'?`<div class="acts" style="margin-top:12px"><button class="btn ghost" data-p="ANO">Ver el año</button></div>`:'');
    return;
  }
  h+=`<div class="chips"><button class="chip${!GSEL?' on':''}" data-gsel="">Todo</button>${tipos.map(t=>`<button class="chip${GSEL===t?' on':''}" data-gsel="${esc(t)}">${esc(TIPOG[t]||t)}</button>`).join('')}</div>`;
  const por=GSEL?reparto(GSEL,ref):porTipo,col=GSEL?PALETA_SUB:por.map(p=>COLOR_TIPO[p.clave]),total=por.reduce((a,p)=>a+p.importe,0);
  h+=donut(por,col,E(total),GSEL?'en '+TIPOG[GSEL]:'gastado');
  h+=por.map((p,i)=>{const dentro=`<i style="background:${col[i%col.length]}"></i><span class="t">${esc(p.nombre)}${GSEL?'':'  ›'}</span><span class="p">${Math.round(p.importe/total*100)} %</span><span class="n" style="text-align:right">${E(p.importe)}</span>`;
    return GSEL?`<div class="ley">${dentro}</div>`:`<button class="ley" data-gsel="${esc(p.clave)}">${dentro}</button>`}).join('');
  h+=`<p class="muted" style="margin:8px 0 0;font-size:13px">${GSEL?'Gasto real: ya descontado lo que te han devuelto (ingresos atribuidos).':'Toca una categoría para ver en qué subcategorías se reparte.'}</p>`;
  $('graf').innerHTML=h;
  M.dibujarDonut($('graf'));
}
