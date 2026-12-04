// Núcleo: constantes, utilidades, estado, cuentas guardadas y cálculos de cada periodo.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

const FREQ={SEMANAL:['Semanal',52],QUINCENAL:['Cada 2 semanas',26],MENSUAL:['Mensual',12],BIMESTRAL:['Cada 2 meses',6],TRIMESTRAL:['Trimestral',4],SEMESTRAL:['Semestral (2 al año)',2],ANUAL:['Anual',1]};
const TIPOC={INGRESO:'Ingreso',GASTO_FIJO:'Fijo',GASTO_VARIABLE:'Variable'};
const TIPOG={CAPRICHO:'Capricho',VARIABLE:'Variable',PUNTUAL:'Puntual',FIJO:'Fijo',INGRESO:'Ingreso'};
const PER={SEMANA:{cada:'a la semana',este:'esta semana',proximo:'la próxima semana',n:52},MES:{cada:'al mes',este:'este mes',proximo:'el próximo mes',n:12},ANO:{cada:'al año',este:'este año',proximo:'el próximo año',n:1}};
const KEY='misfinanzas-v1';
const eur=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
const E=v=>eur.format(v);
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Enlaces que vienen de fuera (GDELT, Gemini): solo http(s). Una URL "javascript:" ejecutaría código al tocarla.
const urlSegura=u=>/^https?:\/\//i.test(String(u||''))?String(u):'#';
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const fmtFecha=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'})};
const num=s=>{s=String(s).trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const v=Number(s);return s&&isFinite(v)?v:NaN};
const numTxt=v=>String(v).replace('.',',');
const anual=c=>c.importe*FREQ[c.frecuencia][1];
const vacio=t=>`<div class="empty"><p>${t}</p><p><b>Pulsa + para añadir</b></p></div>`;

// Cada cuenta guarda sus datos aparte. La cuenta 1 usa la clave de siempre, así los datos
// de antes de tener cuentas pasan a «Mi cuenta». Las correcciones de clasificación son comunes.
const KEY_CUENTAS='misfinanzas-cuentas',KEY_APR='misfinanzas-aprendidas',KEY_ULTIMA='misfinanzas-ultima';
const claveCuenta=id=>id===1?KEY:'misfinanzas-c-'+id;
const leerJSON=(k,d)=>{try{const t=localStorage.getItem(k);return t?JSON.parse(t):d}catch(e){return d}};
const escribirJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const vacioS=()=>({conceptos:[],gastos:[],ahorro:10,derechos:[]});
const KEY_BANCOS='misfinanzas-bancos';
let BANCOS=leerJSON(KEY_BANCOS,[]),CUENTAS=leerJSON(KEY_CUENTAS,null),CUENTA=null,APR=leerJSON(KEY_APR,null)||{},S=vacioS();
// LECTURA: se está viendo un resumen combinado (global o de un banco); no se guarda nada
let LECTURA=null;
if(!Array.isArray(BANCOS))BANCOS=[];
if(!Array.isArray(CUENTAS)||!CUENTAS.length){
  BANCOS=[{id:1,nombre:'Mi banco',color:0}];CUENTAS=[{id:1,bancoId:1,nombre:'Mi cuenta',tipo:'CORRIENTE',ultimos4:''}];
  escribirJSON(KEY_BANCOS,BANCOS);escribirJSON(KEY_CUENTAS,CUENTAS);
}else if(CUENTAS.some(c=>!c.bancoId||!BANCOS.some(b=>b.id===c.bancoId))){
  // Versión anterior (solo cuentas): un banco por cada nombre de banco escrito; sin nombre → «Mi banco»
  let sig=Math.max(0,...BANCOS.map(b=>b.id))+1;
  CUENTAS.forEach(c=>{
    if(c.bancoId&&BANCOS.some(b=>b.id===c.bancoId))return;
    const nombre=String(c.banco||'').trim()||'Mi banco';
    let b=BANCOS.find(x=>x.nombre.toLowerCase()===nombre.toLowerCase());
    if(!b){b={id:sig++,nombre,color:BANCOS.length%7};BANCOS.push(b)}
    c.bancoId=b.id;delete c.banco;delete c.color;
  });
  escribirJSON(KEY_BANCOS,BANCOS);escribirJSON(KEY_CUENTAS,CUENTAS);
}
function cargarCuenta(id){
  S=Object.assign(vacioS(),leerJSON(claveCuenta(id),{}));
  if(S.aprendidas){ // versiones anteriores las guardaban dentro de la cuenta
    Object.keys(S.aprendidas).forEach(k=>{if(!(k in APR))APR[k]=S.aprendidas[k]});
    delete S.aprendidas;escribirJSON(KEY_APR,APR);
  }
  if(!Array.isArray(S.derechos))S.derechos=[];
  CUENTA=id;try{localStorage.setItem(KEY_ULTIMA,String(id))}catch(e){}
}
const save=()=>{if(CUENTA!=null&&!LECTURA)escribirJSON(claveCuenta(CUENTA),S)};

// Atribuciones: cada gasto se queda en lo que de verdad pagaste (importe − ingresos atribuidos, mínimo 0)
// y los ingresos atribuidos dejan de contar como ingresos. Si el gasto ya no existe, el ingreso vuelve a contar.
function netos(gs){
  const ids=new Set(gs.filter(g=>g.tipo!=='INGRESO').map(g=>g.id)),atr={};
  const esAtr=g=>g.tipo==='INGRESO'&&g.atribuidoA!=null&&ids.has(g.atribuidoA);
  gs.forEach(g=>{if(esAtr(g))atr[g.atribuidoA]=(atr[g.atribuidoA]||0)+g.importe});
  return gs.filter(g=>!esAtr(g)).map(g=>atr[g.id]?Object.assign({},g,{importe:Math.max(0,g.importe-atr[g.id])}):g);
}
function atribuidoPorGasto(gs){const m={};gs.forEach(g=>{if(g.tipo==='INGRESO'&&g.atribuidoA!=null)m[g.atribuidoA]=(m[g.atribuidoA]||0)+g.importe});return m}
let periodo='MES',vista='resumen',F=null,borrado=null,toastT=0;

function rango(p,h){
  const d=new Date(h.getFullYear(),h.getMonth(),h.getDate());
  if(p==='SEMANA'){const ini=new Date(d);ini.setDate(d.getDate()-(d.getDay()+6)%7);const fin=new Date(ini);fin.setDate(ini.getDate()+6);return[ini,fin]}
  if(p==='MES')return[new Date(d.getFullYear(),d.getMonth(),1),new Date(d.getFullYear(),d.getMonth()+1,0)];
  return[new Date(d.getFullYear(),0,1),new Date(d.getFullYear(),11,31)];
}

function calcular(p){
  const n=PER[p].n,h=new Date();
  const suma=t=>S.conceptos.filter(c=>c.tipo===t).reduce((a,c)=>a+anual(c),0)/n;
  const ing=suma('INGRESO'),fij=suma('GASTO_FIJO'),vari=suma('GASTO_VARIABLE');
  const aho=ing*S.ahorro/100,cap=ing-fij-vari-aho;
  const [ini,fin]=rango(p,h),a=iso(ini),b=iso(fin);
  const del=netos(S.gastos).filter(g=>g.fecha>=a&&g.fecha<=b);
  const gC=del.filter(g=>g.tipo==='CAPRICHO').reduce((x,g)=>x+g.importe,0);
  const gV=del.filter(g=>g.tipo==='VARIABLE').reduce((x,g)=>x+g.importe,0);
  const suma2=t=>del.filter(g=>g.tipo===t).reduce((x,g)=>x+g.importe,0);
  const gP=suma2('PUNTUAL'),gI=suma2('INGRESO'),gF=suma2('FIJO');
  // Los puntuales no estaban previstos: salen del dinero para caprichos
  const exc=Math.max(0,gV-vari),rest=cap-gC-exc-gP;
  const hoy0=new Date(h.getFullYear(),h.getMonth(),h.getDate());
  const dias=Math.max(1,Math.round((fin-hoy0)/864e5)+1);
  return{ing,fij,vari,aho,cap,gC,gV,gP,gI,gF,exc,rest,dias,porDia:rest>0?rest/dias:0};
}

// Previsión del próximo periodo con los movimientos reales (media real o, si no hay, lo planificado).
// Usa meses completos siempre que haya al menos 28 días, para que una nómina a medias no desvíe la media.
const DIAS_MIN=28;
function prevision(p){
  const n=PER[p].n,hoy=new Date(),h0=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate());
  const ayer=new Date(h0);ayer.setDate(h0.getDate()-1);
  const haceUnAno=new Date(h0);haceUnAno.setDate(h0.getDate()-365);
  const previos=netos(S.gastos).filter(g=>g.fecha>=iso(haceUnAno)&&g.fecha<=iso(ayer));
  if(!previos.length)return null;
  const dd=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)+1;
  const primero=previos.reduce((m,g)=>g.fecha<m?g.fecha:m,previos[0].fecha);
  const finMesAnt=iso(new Date(h0.getFullYear(),h0.getMonth(),0));
  const hasta=dd(primero,finMesAnt)>=DIAS_MIN?finMesAnt:iso(ayer);
  const pf=new Date(primero+'T12:00'),iniSig=iso(new Date(pf.getFullYear(),pf.getMonth()+1,1));
  const desde=pf.getDate()>1&&dd(iniSig,hasta)>=DIAS_MIN?iniSig:primero;
  const hist=previos.filter(g=>g.fecha>=desde&&g.fecha<=hasta);
  const dias=dd(desde,hasta),diasPer=365.25/n;
  const hay=t=>hist.some(g=>g.tipo===t);
  const media=t=>hist.filter(g=>g.tipo===t).reduce((a,g)=>a+g.importe,0)/dias*diasPer;
  const plan=t=>S.conceptos.filter(c=>c.tipo===t).reduce((a,c)=>a+anual(c),0)/n;
  const ingR=hay('INGRESO'),fijR=hay('FIJO'),varR=hay('VARIABLE');
  const ing=ingR?media('INGRESO'):plan('INGRESO'),fij=fijR?media('FIJO'):plan('GASTO_FIJO'),vari=varR?media('VARIABLE'):plan('GASTO_VARIABLE');
  const impr=media('PUNTUAL'),aho=ing*S.ahorro/100;
  return {desde,hasta,dias,suficiente:dias>=DIAS_MIN,ing,ingR,fij,fijR,vari,varR,impr,aho,cap:ing-fij-vari-impr-aho,habitual:media('CAPRICHO')};
}
