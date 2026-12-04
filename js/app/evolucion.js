// Evolución de los últimos 12 meses: ingresos y gastos reales (lo apuntado o importado) en barras, y ahorro.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const MESES_EVOLUCION=12;
const MIN_MESES_CON_DATOS=2;
const NOMBRE_MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
let mesEvolucion=null; // mes elegido con un toque (YYYY-MM)

function serieMensual(){
  const hoy=new Date(),meses=[];
  for(let i=MESES_EVOLUCION-1;i>=0;i--){const d=new Date(hoy.getFullYear(),hoy.getMonth()-i,1);meses.push({k:iso(d).slice(0,7),m:d.getMonth(),a:d.getFullYear(),ing:0,gas:0})}
  const porK={};meses.forEach(x=>porK[x.k]=x);
  netos(S.gastos).forEach(g=>{const x=porK[g.fecha.slice(0,7)];if(!x)return;if(g.tipo==='INGRESO')x.ing+=g.importe;else x.gas+=g.importe});
  return meses;
}

function renderEvolucion(){
  const el=$('evolucion');if(!el)return;
  const s=serieMensual(),conDatos=s.filter(x=>x.ing||x.gas).length;
  if(conDatos<MIN_MESES_CON_DATOS){el.style.display='none';return}
  el.style.display='';
  const max=Math.max(1,...s.map(x=>Math.max(x.ing,x.gas))),W=340,H=150,base=H-20,ancho=W/s.length,b=Math.min(10,ancho/2-3);
  const alto=v=>Math.max(0,v)/max*(base-8);
  const barras=s.map((x,i)=>{
    const cx=i*ancho+ancho/2,sel=x.k===mesEvolucion;
    return `<g class="ev-mes${sel?' sel':''}" data-mes="${x.k}" role="button" tabindex="0" aria-label="${NOMBRE_MES[x.m]} ${x.a}: ingresos ${E(x.ing)}, gastos ${E(x.gas)}">
      <rect x="${i*ancho}" y="0" width="${ancho}" height="${H}" fill="transparent"/>
      <rect class="ev-ing" x="${cx-b-1}" y="${base-alto(x.ing)}" width="${b}" height="${alto(x.ing)}" rx="3"/>
      <rect class="ev-gas" x="${cx+1}" y="${base-alto(x.gas)}" width="${b}" height="${alto(x.gas)}" rx="3"/>
      <text x="${cx}" y="${H-5}" text-anchor="middle">${NOMBRE_MES[x.m][0].toUpperCase()}</text></g>`;
  }).join('');
  const elegido=s.find(x=>x.k===mesEvolucion)||s[s.length-1];
  el.innerHTML=`<h2>Últimos 12 meses</h2>
    <div class="ev-ley"><span><i class="ev-ing"></i>Ingresos</span><span><i class="ev-gas"></i>Gastos</span></div>
    <svg class="ev-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Ingresos y gastos de los últimos 12 meses">${barras}</svg>
    <div class="ev-detalle" aria-live="polite"><b>${NOMBRE_MES[elegido.m]} ${elegido.a}</b>
      <div class="row"><span>Ingresos</span><span class="n">${E(elegido.ing)}</span></div>
      <div class="row"><span>Gastos</span><span class="n">${E(elegido.gas)}</span></div>
      <div class="row tot"><span>${elegido.ing-elegido.gas>=0?'Ahorro':'Te faltó'}</span><span class="n">${E(Math.abs(elegido.ing-elegido.gas))}</span></div></div>
    <p class="muted" style="margin:8px 0 0;font-size:13px">Con lo que apuntas o importas en Registro. Toca un mes para ver el detalle.</p>`;
}

function elegirMesEvolucion(k){mesEvolucion=k;renderEvolucion()}
