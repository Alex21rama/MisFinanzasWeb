// Importar el extracto del banco: lectura de Excel/CSV, columnas, reglas de clasificación y revisión.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// Generado a partir de gen/reglas.py (mismas reglas que la versión Android)
const SUBCAT={"INGRESO": [["nomina", "Nómina"], ["bizum", "Bizum y transferencias"], ["devoluciones", "Devoluciones"], ["otros", "Otros ingresos"]], "FIJO": [["vivienda", "Vivienda"], ["suministros", "Luz, agua y gas"], ["telecom", "Móvil e internet"], ["seguros", "Seguros"], ["suscripciones", "Suscripciones"], ["deporte", "Deporte"], ["educacion", "Educación"], ["prestamos", "Préstamos"], ["otros", "Otros fijos"]], "VARIABLE": [["supermercado", "Supermercado"], ["combustible", "Combustible"], ["transporte", "Transporte y parking"], ["farmacia", "Farmacia y salud"], ["efectivo", "Efectivo"], ["otros", "Otros variables"]], "CAPRICHO": [["comida", "Comida y bebida"], ["ocio", "Ocio y cultura"], ["ropa", "Ropa y calzado"], ["compras", "Compras y tecnología"], ["viajes", "Viajes"], ["belleza", "Belleza y cuidado"], ["regalos", "Regalos"], ["otros", "Otros caprichos"]], "PUNTUAL": [["salud", "Salud"], ["vehiculo", "Coche y reparaciones"], ["hogar", "Hogar y muebles"], ["tramites", "Trámites, multas e impuestos"], ["educacion", "Formación"], ["regalos", "Regalos"], ["otros", "Otros puntuales"]]};
const REGLAS=[["IGNORAR", null, ["traspaso", "transferencia a cuenta propia", "transf. a cuenta propia", "entre cuentas", "cuenta propia", "amortizacion tarjeta", "liquidacion tarjeta", "pago tarjeta credito", "cargo tarjeta credito"]], ["INGRESO", "nomina", ["nomina", "salario", "haberes", "paga extra", "pension", "prestacion", "sepe", "beca"]], ["INGRESO", "devoluciones", ["devolucion", "reembolso", "abono compra", "anulacion", "reintegro compra", "cashback"]], ["INGRESO", "bizum", ["bizum", "transferencia", "transf", "ingreso efectivo", "traspaso recibido"]], ["FIJO", "vivienda", ["alquiler", "hipoteca", "comunidad de propietarios", "comunidad prop", "ibi "]], ["FIJO", "suministros", ["iberdrola", "endesa", "naturgy", "repsol luz", "totalenergies", "holaluz", "octopus", "canal de isabel", "consorcio de aguas", "aguas de", "gas natural", "electricidad"]], ["FIJO", "telecom", ["movistar", "telefonica", "vodafone", "orange", "digi", "pepephone", "jazztel", "masmovil", "yoigo", "simyo", "lowi", "euskaltel", "o2 ", "finetwork"]], ["FIJO", "seguros", ["seguro", "mapfre", "mutua", "allianz", "axa", "generali", "linea directa", "sanitas", "adeslas", "dkv", "caser", "reale"]], ["FIJO", "suscripciones", ["netflix", "spotify", "hbo", "max.com", "disney", "prime video", "amazon prime", "dazn", "movistar plus", "filmin", "apple.com/bill", "icloud", "google storage", "google one", "youtube premium", "chatgpt", "openai", "suscripcion"]], ["FIJO", "deporte", ["gimnasio", "gym", "basic-fit", "basicfit", "anytime fitness", "mcfit", "fitness park", "kirol", "polideportivo"]], ["FIJO", "educacion", ["matricula", "colegio", "guarderia", "academia", "autoescuela", "universidad"]], ["FIJO", "prestamos", ["prestamo", "financiacion", "cofidis", "cetelem", "aplazame"]], ["FIJO", "otros", ["cuota", "impuesto vehic"]], ["PUNTUAL", "salud", ["dentista", "dental", "clinica", "hospital", "medico", "optica", "fisioterap", "psicolog", "veterinari"]], ["PUNTUAL", "vehiculo", ["taller", "reparacion", "itv", "neumatic", "chapa", "recambios"]], ["PUNTUAL", "hogar", ["ferreteria", "leroy merlin", "ikea", "bricomart", "bricodepot", "conforama", "electrodomestico"]], ["PUNTUAL", "tramites", ["multa", "sancion", "tasa", "notaria", "abogado", "gestoria", "hacienda", "aeat", "dgt"]], ["VARIABLE", "supermercado", ["mercadona", "carrefour", "lidl", "eroski", "aldi", "alcampo", "auchan", "consum", "bm supermerc", "bm ", "supermercados dia", "dia retail", "hipercor", "el corte ingles super", "caprabo", "condis", "bonpreu", "gadis", "froiz", "simply", "ahorramas", "masymas", "spar", "supermerc", "frutas", "carniceria", "panaderia", "fruteria", "pescaderia"]], ["VARIABLE", "combustible", ["gasolin", "estacion de servicio", "e.s. ", "repsol", "cepsa", "moeve", "galp", "bp ", "shell", "petronor", "ballenoil", "plenoil", "avia "]], ["VARIABLE", "farmacia", ["farmacia", "parafarmacia"]], ["VARIABLE", "transporte", ["renfe", "metro bilbao", "metro de", "bizkaibus", "bilbobus", "euskotren", "dbus", "tmb", "emt ", "alsa", "taxi", "cabify", "uber ", "bolt", "parking", "aparcamiento", "peaje", "autopista", "ota ", "barik", "recarga transporte"]], ["VARIABLE", "efectivo", ["cajero", "reintegro", "retirada efectivo"]], ["CAPRICHO", "comida", ["restaurante", "rest.", "bar ", "taberna", "cafeteria", "cafe ", "pizzeria", "burger", "mcdonald", "kfc", "telepizza", "domino", "foster", "goiko", "vips", "glovo", "just eat", "uber eats", "deliveroo", "cervec", "sidreria", "asador", "sushi", "kebab", "heladeria", "pasteleria", "starbucks", "tapas", "pinte"]], ["CAPRICHO", "ocio", ["cine", "yelmo", "cinesa", "kinepolis", "teatro", "ticketmaster", "entradas", "concierto", "museo", "pub ", "discoteca", "steam", "playstation", "xbox", "nintendo", "epic games", "bolera", "escape room", "festival", "loteria", "apuestas"]], ["CAPRICHO", "ropa", ["zara", "primark", "h&m", "hm ", "pull&bear", "bershka", "stradivarius", "mango", "decathlon", "jd sports", "foot locker", "nike", "adidas", "sprinter", "zalando", "vinted", "shein", "lefties", "massimo dutti", "springfield"]], ["CAPRICHO", "compras", ["el corte ingles", "amazon", "amzn", "aliexpress", "temu", "ebay", "wallapop", "game ", "fnac", "media markt", "mediamarkt", "pccomponentes", "apple store", "xiaomi", "tiger", "action "]], ["CAPRICHO", "viajes", ["booking", "airbnb", "ryanair", "vueling", "iberia", "volotea", "hotel", "viaje", "edreams", "skyscanner", "hostel"]], ["CAPRICHO", "belleza", ["peluqueria", "barberia", "perfumeria", "druni", "sephora", "primor", "estetica", "manicura"]], ["CAPRICHO", "regalos", ["regalo", "floristeria", "flores"]]];

// ---------- Importar extracto del banco ----------
// Excel (.xlsx/.xls) con SheetJS, que solo se carga al importar. CSV y tablas HTML con el lector propio,
// porque SheetJS interpreta "1,50" como 150.
// Copia local de SheetJS 0.20.3, descargada de cdn.sheetjs.com e idéntica al paquete oficial xlsx-0.20.3.tgz.
// La huella SHA-384 hace que el navegador se niegue a ejecutarla si alguien la modifica.
const XLSX_URL='vendor/xlsx-0.20.3.full.min.js';
const XLSX_SRI='sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT';
let cargaXlsx=null;
function cargarXlsx(){
  if(window.XLSX)return Promise.resolve();
  if(!cargaXlsx)cargaXlsx=new Promise((ok,ko)=>{
    const sc=document.createElement('script');sc.src=XLSX_URL;sc.integrity=XLSX_SRI;sc.onload=ok;
    sc.onerror=()=>{cargaXlsx=null;ko(new Error('No se ha podido cargar el lector de Excel. Revisa tu conexión a internet.'))};
    document.head.appendChild(sc);
  });
  return cargaXlsx;
}

// Celdas: {t:'s',v:texto} | {t:'n',v:número} | {t:'d',v:'AAAA-MM-DD'} | null
const celdaTxt=s=>{s=String(s).replace(/ /g,' ').trim();return s?{t:'s',v:s}:null};
const normalizar=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();

async function leerExtracto(buf){
  const b=new Uint8Array(buf);
  const esZip=b[0]===0x50&&b[1]===0x4B, esOle=b[0]===0xD0&&b[1]===0xCF&&b[2]===0x11&&b[3]===0xE0;
  if(esZip||esOle){await cargarXlsx();return leerLibro(XLSX.read(b,{type:'array',cellNF:true,cellDates:false}))}
  let txt;
  try{txt=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){txt=new TextDecoder('windows-1252').decode(b)}
  txt=txt.replace(/^﻿/,'');
  if(/<\s*(table|tr|html)/i.test(txt.slice(0,20000)))return leerTablaHtml(txt);
  return leerCsvTexto(txt);
}

function leerLibro(wb){
  const ws=wb.Sheets[wb.SheetNames[0]];
  if(!ws||!ws['!ref'])return [];
  const R=XLSX.utils.decode_range(ws['!ref']),filas=[];
  for(let r=R.s.r;r<=R.e.r;r++){
    const fila=[];
    for(let c=R.s.c;c<=R.e.c;c++){
      const x=ws[XLSX.utils.encode_cell({r,c})];
      if(!x||x.v==null||x.v===''){fila.push(null);continue}
      if(x.t==='n'){
        if(x.z&&XLSX.SSF.is_date(x.z)){const p=XLSX.SSF.parse_date_code(x.v);if(p){fila.push({t:'d',v:`${p.y}-${pad(p.m)}-${pad(p.d)}`});continue}}
        fila.push({t:'n',v:x.v});
      }else if(x.t==='d'){fila.push({t:'d',v:iso(x.v instanceof Date?x.v:new Date(x.v))})}
      else if(x.t==='b'){fila.push({t:'s',v:x.v?'VERDADERO':'FALSO'})}
      else fila.push(celdaTxt(x.t==='s'?x.v:(x.w!=null?x.w:x.v)));
    }
    filas.push(fila);
  }
  return filas;
}

function leerTablaHtml(html){
  const doc=new DOMParser().parseFromString(html,'text/html');
  return [...doc.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('td,th')].map(td=>celdaTxt(td.textContent.replace(/\s+/g,' '))))
    .filter(f=>f.length);
}

function partirCsv(linea,sep){
  const out=[];let cur='',q=false;
  for(let i=0;i<linea.length;i++){
    const ch=linea[i];
    if(ch==='"'&&q&&linea[i+1]==='"'){cur+='"';i++}
    else if(ch==='"')q=!q;
    else if(ch===sep&&!q){out.push(cur);cur=''}
    else cur+=ch;
  }
  out.push(cur);return out;
}
function leerCsvTexto(txt){
  const lineas=txt.split(/\r?\n/).filter(l=>l.trim());
  if(!lineas.length)return [];
  const muestra=lineas.slice(0,30);
  let mejor=';',puntos=-1;
  for(const sep of [';','\t',',','|']){
    const cuentas=muestra.map(l=>partirCsv(l,sep).length),frec={};
    cuentas.forEach(c=>frec[c]=(frec[c]||0)+1);
    const moda=+Object.keys(frec).sort((a,b)=>frec[b]-frec[a])[0];
    const p=moda<=1?0:cuentas.filter(c=>c===moda).length*moda;
    if(p>puntos){puntos=p;mejor=sep}
  }
  return lineas.map(l=>partirCsv(l,mejor).map(celdaTxt));
}

// ---------- Fechas e importes ----------
const MESES={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12,jan:1,apr:4,aug:8,dec:12};
function creaFecha(a,m,d){
  a=+a;m=+m;d=+d;if(a<100)a+=2000;
  if(a<1990||a>2100||m<1||m>12||d<1)return null;
  const x=new Date(a,m-1,d);
  return x.getMonth()===m-1&&x.getDate()===d?`${a}-${pad(m)}-${pad(d)}`:null;
}
function parseFecha(s){
  s=String(s).trim();let m;
  if(m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))return creaFecha(m[1],m[2],m[3]);
  if(m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?!\d)/))return creaFecha(m[3],m[2],m[1]);
  if(m=s.match(/^(\d{4})(\d{2})(\d{2})$/))return creaFecha(m[1],m[2],m[3]);
  if(m=s.match(/^(\d{1,2})[\s-]+([a-záéíóú]{3})[a-záéíóú.]*[\s-]+(\d{2,4})$/i)){const mes=MESES[normalizar(m[2]).slice(0,3)];return mes?creaFecha(m[3],mes,m[1]):null}
  return null;
}
function fechaDe(c){
  if(!c)return null;
  if(c.t==='d')return c.v;
  if(c.t==='n')return c.v>=30000&&c.v<=80000&&c.v%1===0?new Date(Date.UTC(1899,11,30)+c.v*864e5).toISOString().slice(0,10):null;
  return parseFecha(c.v);
}
function parseImporte(t){
  let s=String(t).trim().replace(/ /g,' ').replace(/−/g,'-');
  if(!s||s.length>30)return null;
  let neg=false;
  if(s.startsWith('(')&&s.endsWith(')')){neg=true;s=s.slice(1,-1)}
  s=s.replace(/eur(os)?|€/gi,'').trim();
  if(s.endsWith('-')){neg=true;s=s.slice(0,-1)}
  if(s.startsWith('-')){neg=!neg;s=s.slice(1)}else if(s.startsWith('+'))s=s.slice(1);
  s=s.replace(/[ ']/g,'');
  if(!/^[0-9.,]+$/.test(s)||!/\d/.test(s))return null;
  const p=s.lastIndexOf('.'),c=s.lastIndexOf(',');
  if(p>=0&&c>=0)s=c>p?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(c>=0)s=(/^\d{1,3}(,\d{3})+$/.test(s)&&(s.match(/,/g)||[]).length>1)?s.replace(/,/g,''):s.replace(',','.');
  else if(p>=0&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  const v=Number(s);
  return isFinite(v)?(neg?-v:v):null;
}
const importeDe=c=>!c?null:c.t==='n'?c.v:c.t==='s'?parseImporte(c.v):null;

// ---------- Columnas ----------
const RE={
  fecha:/fecha|^f\.?\s*(oper|valor|cont)|date|^dia$/, fechaPref:/oper|^fecha$|^date$|contable|transacc/,
  importe:/importe|cantidad|amount|monto|euros|^eur$|^€$/, cargo:/cargo|debe|debito|salida|gasto|reintegro|pagos?$/,
  abono:/abono|haber|credito|entrada|ingreso/,
  desc:/concepto|descrip|movimiento|detalle|observ|beneficiario|comercio|remitente|ordenante|destinatario|informaci|referencia|texto|asunto|operaci/,
  excluir:/saldo|balance|divisa|moneda|currency|oficina|categor/,saldo:/^saldo|saldo$|^saldo |balance/
};
function buscarCabecera(filas){
  for(let i=0;i<Math.min(40,filas.length);i++){
    const tx=filas[i].map(c=>c&&c.t==='s'?normalizar(c.v):'');
    const fechas=tx.map((t,j)=>j).filter(j=>tx[j]&&tx[j].length<40&&RE.fecha.test(tx[j]));
    if(!fechas.length)continue;
    const fecha=fechas.find(j=>RE.fechaPref.test(tx[j])&&!tx[j].includes('valor'))??fechas.find(j=>!tx[j].includes('valor'))??fechas[0];
    const busca=re=>{const j=tx.findIndex((t,k)=>k!==fecha&&t&&t.length<40&&re.test(t)&&!RE.excluir.test(t));return j<0?null:j};
    const importe=busca(RE.importe),cargo=busca(RE.cargo),abono=busca(RE.abono);
    if(importe==null&&cargo==null&&abono==null)continue;
    const usadas=new Set([fecha,importe,cargo,abono,...fechas].filter(x=>x!=null));
    let desc=tx.map((t,j)=>j).filter(j=>!usadas.has(j)&&tx[j]&&RE.desc.test(tx[j])&&!RE.excluir.test(tx[j]));
    if(!desc.length)desc=tx.map((t,j)=>j).filter(j=>!usadas.has(j)&&tx[j]&&!RE.excluir.test(tx[j]));
    const saldoIdx=tx.findIndex((t,k)=>k!==fecha&&t&&t.length<40&&RE.saldo.test(t));
    const saldo=saldoIdx<0?null:saldoIdx;
    return {fila:i,cols:importe!=null?{fecha,desc,importe,saldo}:{fecha,desc,cargo,abono,saldo}};
  }
  return null;
}
function deducirColumnas(filas){
  const n=Math.max(...filas.map(f=>f.length));
  const cnt=[...Array(n).keys()].map(c=>filas.filter(f=>fechaDe(f[c])).length);
  const fecha=cnt.indexOf(Math.max(...cnt));
  if(cnt[fecha]<2)return null;
  const cand=[...Array(n).keys()].filter(c=>c!==fecha).map(c=>{
    const nums=filas.map(f=>f[c]&&f[c].t!=='d'?importeDe(f[c]):null).filter(v=>v!=null);
    return {c,n:nums.length,neg:nums.filter(v=>v<0).length};
  }).filter(x=>x.n>=2).sort((a,b)=>b.neg-a.neg||b.n-a.n);
  if(!cand.length)return null;
  const importe=cand[0].c;
  let texto=null,maxL=-1;
  for(let c=0;c<n;c++){if(c===fecha||c===importe)continue;
    const L=filas.reduce((a,f)=>a+(f[c]&&f[c].t==='s'&&importeDe(f[c])==null?f[c].v.length:0),0);
    if(L>maxL){maxL=L;texto=c}}
  return {fecha,desc:texto==null?[]:[texto],importe};
}
function interpretar(filasBrutas){
  const avisos=[];
  const filas=filasBrutas.filter(f=>f.some(c=>c));
  if(!filas.length)return {movs:[],avisos:['El archivo está vacío o no tiene datos que pueda leer.']};
  let cols,datos;
  const cab=buscarCabecera(filas);
  if(cab){cols=cab.cols;datos=filas.slice(cab.fila+1)}
  else{
    cols=deducirColumnas(filas);
    if(!cols)return {movs:[],avisos:['No he encontrado columnas de fecha e importe. Prueba a exportar el extracto en Excel o CSV desde la web del banco.']};
    datos=filas;avisos.push('El archivo no tiene una cabecera clara: he deducido las columnas por su contenido. Revisa el resultado.');
  }
  const movs=[],saldos=[];
  for(const f of datos){
    const fecha=fechaDe(f[cols.fecha]);if(!fecha)continue;
    let imp;
    if(cols.importe!=null)imp=importeDe(f[cols.importe]);
    else{
      const cg=cols.cargo!=null?Math.abs(importeDe(f[cols.cargo])||0):0,ab=cols.abono!=null?Math.abs(importeDe(f[cols.abono])||0):0;
      imp=cg===0&&ab===0?null:ab-cg;
    }
    if(imp==null||imp===0)continue;
    const desc=[...new Set(cols.desc.map(j=>f[j]&&f[j].t==='s'?f[j].v.replace(/\s+/g,' ').trim():'').filter(Boolean))].join(' · ')||'Movimiento';
    if(cols.saldo!=null){const sv=importeDe(f[cols.saldo]);if(sv!=null)saldos.push([fecha,Math.round(sv*100)/100])}
    movs.push({fecha,descripcion:desc,importe:Math.round(imp*100)/100});
  }
  if(!movs.length)avisos.push('No he encontrado movimientos con fecha e importe en el archivo.');
  else if(cols.importe!=null&&movs.every(m=>m.importe>0))avisos.push('Todos los importes son positivos, así que no sé cuáles son gastos. Revisa los tipos antes de importar.');
  // Saldo tras el movimiento más reciente (si el extracto va del nuevo al viejo, el primero de ese día)
  let saldoFinal=null;
  if(saldos.length){const max=saldos.reduce((m,x)=>x[0]>m?x[0]:m,saldos[0][0]),dia=saldos.filter(x=>x[0]===max);
    saldoFinal=(saldos[0][0]>=saldos[saldos.length-1][0]?dia[0]:dia[dia.length-1]);}
  return {movs,avisos,saldoFinal};
}
function clavesMov(movs){
  const vistos={};
  return movs.map(m=>{
    const base=`${m.fecha}|${m.importe.toFixed(2)}|${normalizar(m.descripcion).replace(/[^a-z0-9]/g,'').slice(0,40)}`;
    vistos[base]=(vistos[base]||0)+1;
    return `${base}#${vistos[base]}`;
  });
}

// ---------- Clasificación (mismas reglas que la versión Android) ----------
const nombreSub=(t,sub)=>{const l=SUBCAT[t]||[];const x=l.find(v=>v[0]===(sub||'otros'))||l[l.length-1];return x?x[1]:''};
const GENERICAS=new Set(['compra','compras','tarjeta','tarj','pago','pagos','en','con','de','del','la','el','los','las','a','y','recibo','adeudo','cargo','transferencia','transf','bizum','enviado','recibido','contactless','movil','apple','pay','google','debito','credito','operacion','num','ref','fecha','visa','mastercard','es','esp','sl','sa']);
const claveComercio=d=>normalizar(d).replace(/[^a-z ]/g,' ').split(' ').filter(w=>w.length>1&&!GENERICAS.has(w)).slice(0,2).join(' ');
function reglaPara(desc,imp){
  const d=' '+normalizar(desc).replace(/\s+/g,' ')+' ';
  return REGLAS.find(([t,,pal])=>(t==='IGNORAR'||(t==='INGRESO')===(imp>0))&&pal.some(w=>d.includes(w)))||null;
}
// Correcciones guardadas: "TIPO|sub", "TIPO" (versiones antiguas) o "IGNORAR"
function aprendida(k){
  const v=APR[k];if(v==null)return null;
  if(v==='IGNORAR')return {tipo:null,sub:null};
  const [t,sb]=String(v).split('|');return TIPOG[t]?{tipo:t,sub:sb||null}:null;
}
// Palabras con las que los bancos marcan una devolución o un reembolso.
const PAL_DEVOLUCION=['devol','reembols','refund','retroces','anulacion','abono compra','cancelacion compra'];
const esDevolucion=desc=>{const d=normalizar(desc);return PAL_DEVOLUCION.some(w=>d.includes(w))};
// Compra original de una devolución: mismo comercio, antes y como mucho 120 días, por un importe igual o mayor.
const DIAS_DEVOLUCION=120;
function compraOriginal(desc,imp,fecha){
  const k=claveComercio(desc);if(!k||!fecha)return null;
  const lim=new Date(fecha+'T12:00');lim.setDate(lim.getDate()-DIAS_DEVOLUCION);const desde=iso(lim);
  return S.gastos.filter(g=>g.tipo!=='INGRESO'&&g.importe>0&&g.fecha<=fecha&&g.fecha>=desde&&g.importe>=imp-0.005&&claveComercio(g.descripcion)===k)
    .sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]||null;
}
function sugerir(desc,imp,fecha){
  const k=claveComercio(desc),a=k?aprendida(k):null;if(a)return a;
  // Entra dinero de un comercio donde compraste: es una devolución, va al mismo tipo del gasto y resta de él.
  if(imp>0){
    const c=compraOriginal(desc,imp,fecha);if(c)return {tipo:c.tipo,sub:c.subcategoria||'otros'};
    if(esDevolucion(desc)){const r=REGLAS.find(([t,,pal])=>t!=='INGRESO'&&t!=='IGNORAR'&&pal.some(w=>(' '+normalizar(desc)+' ').includes(w)));if(r)return {tipo:r[0],sub:r[1]}}
  }
  const r=reglaPara(desc,imp);
  if(r)return r[0]==='IGNORAR'?{tipo:null,sub:null}:{tipo:r[0],sub:r[1]};
  return imp>0?{tipo:'INGRESO',sub:'otros'}:{tipo:'CAPRICHO',sub:'otros'};
}
function esSeguro(desc,imp){const k=claveComercio(desc);return !!((k&&aprendida(k))||reglaPara(desc,imp))}

// ---------- Pantalla de revisión ----------
let IMP=null;
async function importarArchivo(archivo){
  IMP={cargando:true};hojaImport();
  try{
    const {movs,avisos,saldoFinal}=interpretar(await leerExtracto(await archivo.arrayBuffer()));
    const ya=new Set(S.gastos.map(g=>g.clave).filter(Boolean));
    const claves=clavesMov(movs);
    const filas=movs.map((m,i)=>{const sg=sugerir(m.descripcion,m.importe,m.fecha);
      return {id:i,mov:m,clave:claves[i],sugerido:sg,tipo:sg.tipo,sub:sg.sub,dudoso:!esSeguro(m.descripcion,m.importe),dup:ya.has(claves[i])}})
      .sort((a,b)=>b.mov.fecha.localeCompare(a.mov.fecha));
    IMP={filas,avisos,saldoFinal,error:filas.length?null:(avisos[0]||'No he encontrado movimientos.')};
  }catch(e){
    IMP={error:`No he podido leer el archivo (${e.message||e}). Prueba a exportar el extracto desde la web del banco en Excel o CSV.`};
  }
  hojaImport();
}
const aImportar=()=>IMP&&IMP.filas?IMP.filas.filter(f=>!f.dup&&f.tipo):[];
// En el extracto, negativo = sale dinero y positivo = entra. En la app, cada tipo guarda su importe en positivo
// cuando va "en su sentido": un gasto es dinero que sale y un ingreso, dinero que entra. Si van al revés el
// importe queda negativo y resta: una devolución marcada como gasto rebaja tus gastos, y un cargo marcado como
// ingreso rebaja tus ingresos (antes se guardaba siempre en positivo y una devolución contaba como más gasto).
const importeConSigno=f=>Math.round((f.tipo==='INGRESO'?f.mov.importe:-f.mov.importe)*100)/100;
function hojaImport(){
  if(!IMP)return;
  const sh=$('sheet'),scroll=sh.scrollTop;
  if(IMP.cargando){abrir('<h2>Importar extracto</h2><div class="cargando"><span class="spin"></span><span>Leyendo el extracto…</span></div>');return}
  if(IMP.error){abrir(`<h2>Importar extracto</h2><div class="card err" style="margin-top:0"><p style="margin:0">${esc(IMP.error)}</p></div>
    <p class="muted">Formatos admitidos: Excel (.xlsx y .xls) y CSV. En la web o app de tu banco busca «Movimientos» › «Exportar» o «Descargar».</p>
    <div class="acts"><span class="sp"></span><button class="btn" data-a="cerrarImp">Volver</button></div>`);return}
  const sel=aImportar(),nuevas=IMP.filas.filter(f=>!f.dup);
  const ing=sel.filter(f=>f.tipo==='INGRESO').reduce((a,f)=>a+f.mov.importe,0);
  const gas=sel.filter(f=>f.tipo!=='INGRESO').reduce((a,f)=>a+importeConSigno(f),0);
  const devoluciones=sel.filter(f=>f.tipo!=='INGRESO'&&f.mov.importe>0).length;
  const cargosIngreso=sel.filter(f=>f.tipo==='INGRESO'&&f.mov.importe<0).length;
  const dudosos=nuevas.filter(f=>f.dudoso&&f.tipo).length,dups=IMP.filas.length-nuevas.length;
  // Un desplegable con cada tipo como grupo y sus subcategorías dentro
  const opciones=(t,sb)=>Object.keys(TIPOG).map(k=>`<optgroup label="${TIPOG[k]}">`+SUBCAT[k].map(([id,n])=>`<option value="${k}|${id}"${k===t&&(sb||'otros')===id?' selected':''}>${TIPOG[k]} · ${n}</option>`).join('')+'</optgroup>').join('')
    +`<option value="IGNORAR"${!t?' selected':''}>Ignorar (no importar)</option>`;
  abrir(`<h2>Importar extracto</h2>
    <div class="card" style="margin-top:0;background:var(--bg)">
      <b>${IMP.filas.length} movimientos en el archivo</b>
      <p style="margin:4px 0">Se añadirán ${sel.length}: ${E(ing)} de ingresos y ${E(gas)} de gastos.</p>
      ${devoluciones?`<p class="muted" style="margin:4px 0">${plural(devoluciones,'movimiento que entra está marcado','movimientos que entran están marcados')} como gasto: ${devoluciones===1?'cuenta':'cuentan'} como devolución y ${devoluciones===1?'resta':'restan'} de tus gastos.</p>`:''}
      ${cargosIngreso?`<p class="muted" style="margin:4px 0">${plural(cargosIngreso,'cargo está marcado','cargos están marcados')} como ingreso: ${cargosIngreso===1?'resta':'restan'} de tus ingresos.</p>`:''}
      ${dups?`<p class="muted" style="margin:4px 0">${dups} ya estaban importados y se omiten.</p>`:''}
      ${IMP.saldoFinal?`<p class="muted" style="margin:4px 0">Saldo según el extracto: ${E(IMP.saldoFinal[1])} (${fmtFecha(IMP.saldoFinal[0])}). Se guardará como saldo de la cuenta.</p>`:''}
      <p class="muted" style="margin:4px 0">Cambia el tipo de los que haga falta. La app recordará tus cambios para la próxima vez.</p>
    </div>
    ${IMP.avisos.map(a=>`<p class="muted" style="margin:10px 0 0"><b>Ojo:</b> ${esc(a)}</p>`).join('')}
    <div class="acts" style="margin-top:12px;align-items:center"><button class="btn ghost" data-a="impIA"${IMP.ia?' disabled':''}>${dudosos?`Revisar ${dudosos} ${dudosos===1?'dudoso':'dudosos'} con IA`:'Clasificar con IA'}</button>${IMP.ia?'<span class="spin"></span>':''}</div>
    ${IMP.msgIA?`<p class="muted" style="margin:6px 0 0">${esc(IMP.msgIA)}</p>`:''}
    <p class="muted" style="margin:6px 0 8px;font-size:13px">Con IA solo se envían a Gemini la descripción y el importe de cada movimiento. En el plan gratuito Google puede usarlos para mejorar sus productos.</p>
    ${IMP.filas.map(f=>`<div class="impfila${f.dup||!f.tipo?' ign':''}">
      <div class="t"><b>${esc(f.mov.descripcion)}</b><span class="muted">${fmtFecha(f.mov.fecha)}</span></div>
      <span class="amt"${f.mov.importe>0?' style="color:var(--teal)"':''}>${f.mov.importe>0?'+':''}${E(f.mov.importe)}</span>
      ${f.dup?'<span class="muted" style="flex-basis:100%">Ya importado: se omite</span>'
        :`<select class="f" data-imp="${f.id}" aria-label="Tipo y subcategoría">${opciones(f.tipo,f.sub)}</select>${f.dudoso&&f.tipo?'<span class="dudoso">¿Seguro? Revísalo</span>':''}`}
    </div>`).join('')}
    <div class="pie"><button class="btn ghost" data-a="cerrarImp">Cancelar</button><button class="btn" data-a="confirmarImp"${sel.length&&!IMP.ia?'':' disabled'}>Añadir ${sel.length}</button></div>`);
  $('sheet').scrollTop=scroll;
}

async function clasificarImportIA(){
  if(!IMP||!IMP.filas||IMP.ia)return;
  if(!tieneClave()){IMP.msgIA='Para usar la IA, pon tu clave gratis de Gemini en Inversión › Configurar.';hojaImport();return}
  if(!await claveLista()){hojaImport();return}
  let obj=IMP.filas.filter(f=>!f.dup&&f.dudoso);
  if(!obj.length)obj=IMP.filas.filter(f=>!f.dup);
  if(!obj.length)return;
  IMP.ia=true;IMP.msgIA=null;hojaImport();
  try{
    for(let i=0;i<obj.length;i+=60){
      const lote=obj.slice(i,i+60);
      const lista=lote.map((f,j)=>`${j+1}. ${f.mov.descripcion.slice(0,120)} | ${f.mov.importe<0?'sale':'entra'} ${Math.abs(f.mov.importe).toFixed(2)} €`).join('\n');
      const catalogo=Object.keys(SUBCAT).map(t=>`- ${t}: `+SUBCAT[t].map(([id,n])=>`${id} (${n})`).join(', ')).join('\n');
      const prompt=`Clasifica cada movimiento bancario de una persona en España con un TIPO y una SUBCATEGORÍA.
Identifica el comercio o la empresa que aparece en la descripción y usa lo que sepas de ella
(por ejemplo: "GOIKO" es una hamburguesería → CAPRICHO/comida; "DECATHLON" vende ropa y material deportivo → CAPRICHO/ropa).

Tipos:
- INGRESO: dinero que entra (nómina, Bizum recibido, devoluciones...).
- FIJO: pagos recurrentes de importe parecido: alquiler, luz, móvil, seguros, suscripciones, gimnasio, cuotas.
- VARIABLE: gastos necesarios del día a día con importe variable: supermercado, gasolina, transporte, farmacia.
- CAPRICHO: gastos prescindibles: restaurantes, bares, comida a domicilio, ocio, ropa, compras, viajes.
- PUNTUAL: gastos necesarios que no se repiten: médico, reparaciones, multas, tasas, muebles.
- IGNORAR: traspasos entre cuentas propias o pagos de la tarjeta de crédito desde la cuenta (sin subcategoría).

Subcategorías válidas por tipo (usa el id, "otros" si ninguna encaja):
${catalogo}

Responde SOLO con JSON con la forma {"r":[{"t":"TIPO","s":"subcategoria"}, ...]} con exactamente ${lote.length} elementos, en el mismo orden.

Movimientos:
${lista}`;
      const texto=await geminiTexto(prompt);
      const m=texto.match(/\{[\s\S]*\}/);
      const r=m?(JSON.parse(m[0]).r||[]):[];
      lote.forEach((f,j)=>{
        const o=r[j]||{},t=String(o.t||'').trim().toUpperCase(),sb=String(o.s||'').trim().toLowerCase();
        if(t==='IGNORAR'){f.tipo=null;f.sub=null}
        else if(TIPOG[t]){f.tipo=t;f.sub=SUBCAT[t].some(v=>v[0]===sb)?sb:'otros'}
        f.dudoso=false;
      });
    }
    IMP.msgIA=`Gemini ha clasificado ${obj.length} movimientos. Revísalos antes de importar.`;
  }catch(e){IMP.msgIA=e.message||'No se pudo clasificar con IA.'}
  IMP.ia=false;hojaImport();
}

// Pregunta corta a Gemini sin datos de mercado, con los mismos reintentos y modelos de reserva
async function geminiTexto(prompt){
  const modelos=[...new Set([IA.modelo||MODELO_DEF].concat(MODELOS_RESERVA))];
  let primer=null;
  for(const modelo of modelos){
    for(let intento=0;intento<2;intento++){
      try{return (await llamarGemini([{rol:'u',texto:prompt}],modelo,'Responde únicamente con el JSON pedido.',false)).texto}
      catch(e){
        if(!primer||primer.codigo===404)primer=e;
        if(e.codigo>=500){if(intento===0){await esperar(3000);continue}break}
        if(e.codigo===404||e.codigo===429)break;
        throw e;
      }
    }
  }
  throw primer||new Error('No se pudo conectar con Gemini.');
}

function confirmarImport(){
  const sel=aImportar();if(!sel.length)return;
  const base=Date.now()*1000;
  [...sel].sort((a,b)=>a.mov.fecha.localeCompare(b.mov.fecha)).forEach((f,i)=>{
    const g={id:base+i,descripcion:f.mov.descripcion,importe:importeConSigno(f),fecha:f.mov.fecha,tipo:f.tipo,subcategoria:f.sub||null,clave:f.clave};
    // Devolución: se enlaza con la compra original para enseñar de qué es.
    if(g.tipo!=='INGRESO'&&g.importe<0){const c=compraOriginal(g.descripcion,-g.importe,g.fecha);if(c)g.devolucionDe=c.id}
    S.gastos.push(g);
  });
  IMP.filas.filter(f=>!f.dup&&(f.tipo!==f.sugerido.tipo||(f.sub||null)!==(f.sugerido.sub||null))).forEach(f=>{
    const k=claveComercio(f.mov.descripcion);if(k)APR[k]=f.tipo?f.tipo+'|'+(f.sub||''):'IGNORAR';
  });
  escribirJSON(KEY_APR,APR);
  // El extracto trae el saldo: se guarda en la cuenta si es más reciente que el que había
  const cu=CUENTAS.find(c=>c.id===CUENTA);
  if(cu&&IMP.saldoFinal&&(!cu.saldoFecha||IMP.saldoFinal[0]>=cu.saldoFecha)){cu.saldo=IMP.saldoFinal[1];cu.saldoFecha=IMP.saldoFinal[0];escribirJSON(KEY_CUENTAS,CUENTAS)}
  save();IMP=null;cerrar();render();ir('registro');toast(`Se han añadido ${sel.length} movimientos del extracto`,false);
}
