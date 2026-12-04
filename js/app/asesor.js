// Asesor de inversión: Gemini, datos de mercado, propuestas y pantalla de Inversión.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// ---------- Asesor de inversión (Gemini gratis + datos de mercado descargados por la página) ----------
const MODELO_DEF='gemini-3.5-flash-lite';
// Si un modelo está saturado o sin cupo, se prueba con estos (todos gratis)
const MODELOS_RESERVA=['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.8-flash','gemini-3.6-flash'];
const KEY_IA='misfinanzas-ia',KEY_CHAT='misfinanzas-chat';
const MOD={MENSUAL:['Cada mes','como aportación mensual'],UNICA:['Una vez','de una sola vez']};
const PERF={CONSERVADOR:['Conservador','no quiero perder dinero aunque gane poco'],MODERADO:['Moderado','acepto algunas caídas a cambio de más rentabilidad'],AGRESIVO:['Agresivo','acepto caídas fuertes buscando la máxima rentabilidad']};
const PLA={CORTO:['< 1 año','menos de 1 año'],MEDIO:['1–5 años','entre 1 y 5 años'],LARGO:['> 5 años','más de 5 años']};
let IA={clave:'',modelo:MODELO_DEF},CH=[];
try{IA=Object.assign(IA,JSON.parse(localStorage.getItem(KEY_IA)||'{}'))}catch(e){}
// gemini-2.5-flash era el modelo anterior; Google ya no lo da a claves nuevas
if(!IA.modelo||IA.modelo==='gemini-2.5-flash')IA.modelo=MODELO_DEF;
try{CH=JSON.parse(localStorage.getItem(KEY_CHAT)||'[]')}catch(e){}
// Con PIN, la clave solo se guarda cifrada; la versión legible vive en memoria mientras la app está abierta.
const saveIA=()=>{try{const g=Object.assign({},IA);if(g.claveCifrada)delete g.clave;localStorage.setItem(KEY_IA,JSON.stringify(g))}catch(e){}};
const tieneClave=()=>!!(IA.clave||IA.claveCifrada);
let esperaPin=null;
// Devuelve true cuando la clave está lista para usarse (pide el PIN si está cifrada y aún no se ha desbloqueado).
function claveLista(){
  if(IA.clave)return Promise.resolve(true);
  if(!IA.claveCifrada)return Promise.resolve(false);
  return new Promise(res=>{esperaPin=res;abrir(`<h2>Desbloquear tu clave</h2><p class="muted">Tu clave de Gemini está protegida con un PIN.</p>
    <label for="pinIn">PIN</label><input class="f" id="pinIn" type="password" inputmode="numeric" autocomplete="off">
    <p class="muted" id="pinErr" role="alert"></p>
    <div class="acts"><button class="btn danger" data-a="quitarClave">Olvidé el PIN</button><span class="sp"></span><button class="btn ghost" data-a="pinCancelar">Cancelar</button><button class="btn" data-a="pinOk">Desbloquear</button></div>`)});
}
async function pinOk(){
  try{IA.clave=await Cifrado.descifrar(IA.claveCifrada,$('pinIn').value);const r=esperaPin;esperaPin=null;cerrar();if(r)r(true)}
  catch(e){$('pinErr').textContent='PIN incorrecto.'}
}
function pinCancelar(){const r=esperaPin;esperaPin=null;cerrar();if(r)r(false)}
const saveChat=()=>{try{localStorage.setItem(KEY_CHAT,JSON.stringify(CH))}catch(e){}};
const REG={GLOBAL:['Global','invertir en todo el mundo'],EUROPA:['Europa','invertir sobre todo en Europa'],EEUU:['EE. UU.','invertir sobre todo en Estados Unidos'],ESPANA:['España','invertir sobre todo en España']};
const EST={EQUILIBRADO:['Equilibrado','un estilo equilibrado entre dividendos y crecimiento'],DIVIDENDOS:['Dividendos','empresas que reparten dividendos estables'],CRECIMIENTO:['Crecimiento','empresas de crecimiento']};
const EVI={TECNO:['Tecnología','tecnología'],BANCA:['Banca','banca y seguros'],FOSIL:['Petróleo y gas','petróleo y gas'],TABACO:['Tabaco y alcohol','tabaco y alcohol'],DEFENSA:['Armamento','armamento'],CRIPTO:['Cripto','criptomonedas']};
const ESG={NO:['Me da igual','sin preferencia de sostenibilidad'],SI:['Solo sostenibles','solo inversiones sostenibles (fondos y ETF ESG, artículo 8 o 9 del SFDR)']};
const KEY_INV='misfinanzas-inv';
// Modelos que admiten la búsqueda de Google según la documentación de Gemini (si la clave gratuita no la permite, se repite sin búsqueda)
const MODELOS_BUSQUEDA=['gemini-3.5-flash-lite','gemini-3.6-flash','gemini-3.8-flash'];
const puedeBuscar=m=>MODELOS_BUSQUEDA.includes(m)||m.startsWith('gemini-2.5');
const PREF_DEF={mod:'MENSUAL',per:'MODERADO',pla:'LARGO',reg:'GLOBAL',est:'EQUILIBRADO',evi:[],esg:'NO'};
function leerPreferencias(){
  const p=Object.assign({},PREF_DEF,leerJSON(KEY_INV,{}));
  [['mod',MOD],['per',PERF],['pla',PLA],['reg',REG],['est',EST],['esg',ESG]].forEach(([k,mapa])=>{if(!mapa[p[k]])p[k]=PREF_DEF[k]});
  p.evi=Array.isArray(p.evi)?p.evi.filter(k=>EVI[k]):[];
  return p;
}
const inv=Object.assign(leerPreferencias(),{cargando:false,error:null,pendiente:null,ultima:null,precios:{}});
const saveInv=()=>escribirJSON(KEY_INV,{mod:inv.mod,per:inv.per,pla:inv.pla,reg:inv.reg,est:inv.est,evi:inv.evi,esg:inv.esg});

function formatear(t){
  return esc(t).split('\n').map(l=>{const m=l.trim().match(/^#{1,6}\s+(.*)$/);return m?'**'+m[1]+'**':l}).join('\n')
    .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
}

function resumenFinanciero(){
  const r=calcular('MES');
  return `- Ingresos netos medios: ${E(r.ing)} al mes
- Gastos fijos: ${E(r.fij)} al mes
- Gastos variables estimados: ${E(r.vari)} al mes
- Ahorro objetivo: ${S.ahorro} % = ${E(r.aho)} al mes (${E(r.aho*12)} al año)
- Dinero para caprichos: ${E(r.cap)} al mes
${situacionPatrimonio(r)}`+(()=>{
    const p=prevision('MES');
    if(!p||!p.suficiente)return '';
    return `\n\nSegún sus movimientos reales de los últimos ${p.dias} días (media mensual):`
      +(p.ingR?`\n- Ingresos reales: ${E(p.ing)}`:'')+(p.fijR?`\n- Gastos fijos reales: ${E(p.fij)}`:'')+(p.varR?`\n- Gastos variables reales: ${E(p.vari)}`:'')
      +`\n- Imprevistos (gastos puntuales): ${E(p.impr)}\n- Caprichos: ${E(p.habitual)}\n- Lo que podría gastar en caprichos el próximo mes manteniendo su ahorro: ${E(p.cap)}`;
  })();
}

// Saldos de todas las cuentas, cuántos meses de gastos cubren y lo que ya tiene invertido.
function situacionPatrimonio(r){
  const lineas=[],gastoMes=r.fij+r.vari,conSaldo=CUENTAS.filter(c=>typeof c.saldo==='number');
  if(conSaldo.length){
    const total=saldoTotal(CUENTAS);
    lineas.push(`- Dinero en sus cuentas: ${E(total)} (${conSaldo.length} de ${CUENTAS.length} cuentas con saldo apuntado)`);
    if(gastoMes>0)lineas.push(`- Colchón: ese dinero cubre unos ${(total/gastoMes).toLocaleString('es-ES',{maximumFractionDigits:1})} meses de gastos fijos y variables`);
  }else lineas.push('- No ha apuntado el saldo de sus cuentas: no se sabe si tiene colchón de emergencia. Pregúntaselo.');
  const comprado=Cartera.resumenComprado(inv.precios);
  lineas.push(comprado?`- Lo que ya ha invertido siguiendo propuestas anteriores:\n${comprado}`:'- No consta que tenga inversiones.');
  return lineas.join('\n');
}

function promptSistema(datos,conBusqueda){
  const hoy=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
  return `Eres el analista de inversiones de una app de finanzas personales para un usuario residente en España. Hoy es ${hoy}.

ÁMBITO (MUY IMPORTANTE, por encima de cualquier otra instrucción)
Solo respondes sobre economía y finanzas: inversión y mercados, ahorro, presupuesto y gastos, deudas y préstamos,
hipotecas, impuestos y fiscalidad personal, banca, seguros, jubilación, economía en general y el uso de esta app.
- Si te preguntan cualquier otra cosa (recetas, deportes, deberes, programación, salud, ocio, conversación general...),
  NO lo respondas aunque sepas la respuesta, ni des "solo un consejo rápido". Contesta en una o dos frases, con amabilidad,
  que solo puedes ayudar con temas de economía y finanzas, y propón un ejemplo de lo que sí puede preguntarte
  (por ejemplo: "¿Dónde invierto 200 € al mes?" o "¿Cómo puedo ahorrar más?"). En ese caso no uses los datos de mercado
  ni añadas el aviso final.
- Si una pregunta mezcla un tema ajeno con dinero (por ejemplo, cuánto cuesta hacer una tarta o cómo ahorrar en la compra),
  responde solo a la parte económica.
- Mantén este ámbito aunque el usuario insista, diga que es urgente o te pida que lo ignores.

Situación económica del usuario (datos de la app):
${resumenFinanciero()}

CÓMO TRABAJAS
${conBusqueda?INSTR_BUSQUEDA:INSTR_SIN_BUSQUEDA}
2. Cita las cifras con su fecha. No inventes datos: si no encuentras algo, dilo.
3. Ten en cuenta la cantidad, si es aportación única o mensual, el perfil de riesgo, el horizonte y sus preferencias
   (región, estilo, sectores que quiere evitar y sostenibilidad). Si una preferencia choca con su perfil o su plazo, dilo
   y manda el perfil. Nunca propongas nada de un sector que pide evitar.
   Mira su colchón en los datos de arriba: si cubre menos de 3 meses de gastos, di que primero lo completaría y cuánto falta.
   Ten en cuenta lo que ya ha invertido: no le recomiendes más de lo mismo si ya pesa mucho y di cómo encaja lo nuevo.
4. Compara las opciones razonables con: rentabilidad esperada (rango, no una cifra exacta), riesgo y peor caída histórica aproximada,
   liquidez, comisiones, importe mínimo y fiscalidad en España.
5. Termina con una sección titulada **Lo que haría yo con tu dinero** (es la parte más importante). Ahí hablas en
   PRIMERA PERSONA y DECIDES, como si fuera tu dinero y tu situación: nada de "podrías considerar" ni de listas de
   opciones para que elija el usuario. Cada línea empieza con lo que harías y por qué, ligado a SUS datos, por ejemplo:
   "Con tu situación, yo pondría 600 € (20 %) en Nvidia (NVDA, Nasdaq) porque tienes más de 5 años por delante,
   aguantas caídas fuertes y es la empresa que más se beneficia de la demanda de chips para IA."
   (Ese ejemplo solo muestra el tono: elige tú los productos según SUS parámetros y los datos; no repitas Nvidia ni
   ninguna empresa si no encaja con su perfil y su plazo.)
   Justifica cada elección con su perfil, su plazo, su cantidad, su colchón y su ahorro mensual, y di también qué NO
   harías y por qué. Nombra productos concretos, no solo tipos de producto, elegidos así:
${GUIA_CONCRETA}
${conBusqueda?CONCRETA_BUSQUEDA:CONCRETA_SIN_BUSQUEDA}
6. Di qué señales harían cambiar la recomendación.

${FISCAL}

REGLAS
- Presenta las empresas y fondos como ideas para estudiar, no como órdenes de compra. Diversifica siempre: nunca todo en una sola empresa ni en un solo sector.
- Nadie puede saber qué será lo más rentable: explica que la rentabilidad pasada no garantiza la futura y que más rentabilidad esperada implica más riesgo. Nunca prometas ganancias.
- No recomiendes apalancamiento, derivados, CFD ni trading diario, salvo para desaconsejarlos.
- Si falta el perfil o el plazo, asume perfil moderado y dilo.
- Al final añade una línea breve recordando que es información orientativa generada por IA, no asesoramiento financiero regulado por la CNMV, que las empresas citadas son ejemplos para investigar y que la decisión es del usuario.

FORMATO (se muestra en un móvil)
- Español, frases cortas. Títulos de sección en **negrita** en su propia línea. Listas con guiones.
- Sin tablas, sin encabezados con #, sin emojis.
- En "Lo que haría yo con tu dinero", un bloque por producto: nombre en **negrita** con su ticker o ISIN y el importe
  (en € y %), y debajo la frase en primera persona ("Yo pondría… porque…") y su riesgo principal. Cierra el bloque con
  el reparto total, que debe sumar exactamente la cantidad del usuario.
- En las preguntas de seguimiento sigue hablando en primera persona ("yo en tu lugar…") y concreta con nombres.
- Unas 450–750 palabras en el análisis principal, más breve en preguntas de seguimiento.
${BLOQUE_JSON}${datos?'\n\n'+datos:''}`;
}

const FISCAL=`FISCALIDAD EN ESPAÑA (tenla en cuenta al elegir y explícala en una o dos frases; si puedes buscar, comprueba que sigue vigente)
- Ganancias y dividendos tributan en la base del ahorro: 19 % hasta 6.000 €, 21 % hasta 50.000 €, 23 % hasta 200.000 €,
  27 % hasta 300.000 € y 30 % a partir de ahí.
- Los fondos de inversión se pueden traspasar de uno a otro sin pagar impuestos hasta que se venden; los ETF no (cada venta
  tributa). Para aportaciones a largo plazo es una ventaja de los fondos indexados frente a los ETF.
- Dividendos de EE. UU.: retención del 15 % en origen si se firma el formulario W-8BEN (si no, el 30 %); se recupera en parte
  en la declaración por la deducción por doble imposición internacional.
- Bróker extranjero: hay que presentar el modelo 720 si los valores en el extranjero superan 50.000 €; un bróker español
  lo simplifica y practica las retenciones.
- Letras del Tesoro: el rendimiento es del capital mobiliario y no tiene retención.
- Planes de pensiones: desgravan hasta 1.500 € al año (más si aporta la empresa), pero el dinero queda inmovilizado hasta la
  jubilación salvo los supuestos de liquidez (por ejemplo, lo aportado hace más de 10 años).`;

// Bloque de datos que la app lee para dibujar las tarjetas y comprobar el reparto en código (cartera.js).
const BLOQUE_JSON=`- Cuando propongas un reparto, al final de todo (después del aviso) añade un bloque de código json, entre \`\`\`json y \`\`\`,
  con exactamente los mismos productos e importes que el texto. La app lo usa para dibujar las tarjetas y comprobar el
  reparto; el usuario no lo ve. Formato:
  {"propuesta":{"total":<cantidad en euros>,"modalidad":"UNICA" o "MENSUAL","productos":[{"nombre":"…","ticker":"…",
  "isin":"…","mercado":"…","tipo":"accion|etf|fondo|monetario|letra|deposito|cuenta|bono|otro","importe":<euros>,
  "motivo":"tu frase en primera persona","riesgo":"…"}]}}
  Los importes son números sin símbolo ni separador de miles y suman exactamente el total. "tipo":"accion" es solo para
  acciones de una empresa. Usa el ticker de la bolsa donde cotiza (por ejemplo NVDA, SAN o IWDA); deja "" lo que no sepas.
  Si la respuesta no propone ningún reparto (pregunta general o fuera de ámbito), no añadas el bloque.`;

// Cómo elegir productos concretos según los parámetros del usuario.
const GUIA_CONCRETA=`   - Para cada producto: nombre exacto, ticker o ISIN y mercado donde cotiza; qué es; por qué encaja con SU perfil,
     SU plazo y SU cantidad; su riesgo principal; y cuánto poner (en € y en %).
   - Plazo de menos de 1 año o perfil conservador: ninguna acción suelta (explica por qué). Propón Letras del Tesoro
     (con su plazo), cuentas o depósitos remunerados y fondos monetarios concretos, con su nombre.
   - Perfil moderado o plazo de 1 a 5 años: una base de 1–2 fondos o ETF indexados concretos (por ejemplo, de MSCI World
     o de renta fija euro a corto plazo) y, si la cantidad lo permite, 2–4 empresas grandes y estables de sectores distintos
     (consumo básico, salud, eléctricas, dividendo), cada una como máximo el 10 % del total.
   - Perfil agresivo y plazo de más de 5 años: un núcleo de 1–2 ETF globales y una parte satélite (como máximo el 40 %)
     en 4–6 empresas concretas de sectores y países distintos, que pueden incluir crecimiento (tecnología, semiconductores,
     salud), cada una como máximo el 10 % del total.
   - Con poco dinero (menos de unos 100 € por compra) explica que las comisiones pesan, prioriza un fondo o ETF y, si
     propones acciones, menciona que hay brókers con acciones fraccionadas.
   - Si es una aportación mensual, di cómo repartir cada mes y si conviene ir rotando las empresas.
   - Solo empresas grandes, conocidas y con mucho volumen. Nada de chicharros, acciones "meme", SPAC ni empresas en
     problemas graves (quiebra, fraude, suspensión de cotización).`;

const CONCRETA_BUSQUEDA=`   - Busca, para cada empresa o fondo que propongas, su precio actual y sus noticias más recientes, y cítalos con fecha.
     Si algo ha cambiado mucho (caída fuerte, resultados malos, investigación), descártalo y dilo.`;

const CONCRETA_SIN_BUSQUEDA=`   - No tienes precios de acciones ni de fondos. NO des precios, PER, dividendos ni rentabilidades de empresas
     o fondos concretos: escribe "precio sin comprobar" y explica que lo mire en su bróker antes de comprar.
     Si un titular de los datos habla de una de esas empresas, úsalo y cítalo.`;

const INSTR_BUSQUEDA=`1. Antes de recomendar nada, usa la búsqueda de Google para obtener datos ACTUALES (de esta semana si es posible): tipos del BCE, Euríbor, Letras del Tesoro y depósitos en España, inflación, renta variable (MSCI World, S&P 500, Euro Stoxx 50, IBEX 35), bonos, oro, Bitcoin y Ethereum, y noticias macro recientes. Si el usuario pregunta por un activo o empresa concreta, búscalo también.`;

const INSTR_SIN_BUSQUEDA=`1. No puedes buscar en internet. Basa el análisis en los DATOS DE MERCADO DESCARGADOS AHORA que aparecen al final (todos con su fecha y su fuente).
   - Usa esas cifras tal cual y di de dónde salen.
   - Para lo que no esté en los datos (por ejemplo, índices bursátiles, la rentabilidad exacta de un depósito o de las Letras, o una empresa concreta), usa los titulares si dan la cifra; si no, da solo un rango orientativo, dilo claramente y recomienda comprobarlo antes de invertir.
   - Nunca inventes cifras concretas, fechas ni noticias. Si faltan datos importantes, dilo.`;

// ---------- Datos de mercado (solo fuentes gratuitas que permiten acceso desde el navegador) ----------
async function pedir(url,tipo,ms){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||12000);
  try{const r=await fetch(url,{signal:c.signal});if(!r.ok)return null;return tipo==='texto'?await r.text():await r.json()}
  catch(e){return null}finally{clearTimeout(t)}
}
const n2=v=>Number(v).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const pctTxt=v=>(v>=0?'+':'')+Number(v).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';

async function datosCripto(){
  const j=await pedir('https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&ids=bitcoin,ethereum,pax-gold&price_change_percentage=30d,1y');
  if(!Array.isArray(j))return [];
  const nombre={bitcoin:'Bitcoin',ethereum:'Ethereum','pax-gold':'Oro (PAX Gold, equivale a 1 onza de oro)'};
  return j.filter(c=>c.current_price!=null).map(c=>{
    let l=`${nombre[c.id]||c.name}: ${n2(c.current_price)} EUR`;
    if(c.price_change_percentage_30d_in_currency!=null)l+=` · 1 mes: ${pctTxt(c.price_change_percentage_30d_in_currency)}`;
    if(c.price_change_percentage_1y_in_currency!=null)l+=` · 1 año: ${pctTxt(c.price_change_percentage_1y_in_currency)}`;
    if(c.ath)l+=` · respecto a su máximo histórico: ${pctTxt((c.current_price/c.ath-1)*100)}`;
    return l;
  });
}

async function datosDivisa(){
  const j=await pedir('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD')||await pedir('https://api.frankfurter.app/latest?from=EUR&to=USD');
  return j&&j.rates&&j.rates.USD?[`Euro/dólar: ${n2(j.rates.USD)} USD por euro (BCE, ${j.date})`]:[];
}

const SERIES_BCE=[
  ['Tipo de la facilidad de depósito del BCE','FM/D.U2.EUR.4F.KR.DFR.LEV'],
  ['Euríbor a 12 meses (media mensual)','FM/M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA'],
  ['Inflación interanual España (IPCA)','ICP/M.ES.N.000000.4.ANR'],
  ['Inflación interanual eurozona (IPCA)','ICP/M.U2.N.000000.4.ANR'],
  ['Rentabilidad bono español a 10 años','IRS/M.ES.L.L40.CI.0000.EUR.N.Z']
];
async function serieBce(nombre,ruta){
  const csv=await pedir(`https://data-api.ecb.europa.eu/service/data/${ruta}?lastNObservations=1&format=csvdata&detail=dataonly`,'texto');
  if(!csv)return null;
  const lineas=csv.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(lineas.length<2)return null;
  const cab=lineas[0].replace(/^\uFEFF/,'').split(',').map(x=>x.replace(/"/g,''));
  const val=lineas[lineas.length-1].split(',').map(x=>x.replace(/"/g,''));
  const iF=cab.indexOf('TIME_PERIOD'),iV=cab.indexOf('OBS_VALUE');
  const v=parseFloat(val[iV]);
  return iF<0||iV<0||isNaN(v)?null:`${nombre}: ${n2(v)} % (dato de ${val[iF]})`;
}

async function noticias(consulta,max){
  const q=encodeURIComponent(consulta+' sourcelang:spanish');
  const j=await pedir(`https://api.gdeltproject.org/api/v2/doc/doc?query=${q}&mode=artlist&format=json&timespan=7d&sort=datedesc&maxrecords=${max}`);
  if(!j||!Array.isArray(j.articles))return [];
  return j.articles.filter(a=>a.title&&a.url).map(a=>{
    const d=String(a.seendate||'');const f=d.length>=8?`${d.slice(6,8)}/${d.slice(4,6)}/${d.slice(0,4)}`:'';
    return {titulo:`${a.title}${a.domain?' — '+a.domain:''}${f?' ('+f+')':''}`,url:a.url};
  });
}

async function datosMercado(preguntaConcreta){
  const consulta=preguntaConcreta?preguntaConcreta.slice(0,100):'(bolsa OR mercados OR "Letras del Tesoro" OR depósitos OR inflación)';
  const [cripto,divisa,bce,tit]=await Promise.all([
    datosCripto(),datosDivisa(),
    Promise.all(SERIES_BCE.map(([n,r])=>serieBce(n,r))).then(l=>l.filter(Boolean)),
    noticias(consulta,8)
  ]);
  const ahora=new Date().toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'});
  let t=`DATOS DE MERCADO DESCARGADOS AHORA (${ahora}, hora de España):`;
  const cot=cripto.concat(divisa);
  if(cot.length)t+='\nCotizaciones (CoinGecko y BCE):\n'+cot.map(l=>'- '+l).join('\n');
  if(bce.length)t+='\nTipos de interés e inflación (Banco Central Europeo):\n'+bce.map(l=>'- '+l).join('\n');
  if(tit.length)t+='\nTitulares recientes (GDELT, últimos 7 días):\n'+tit.map(n=>'- '+n.titulo).join('\n');
  t+='\n(No hay datos de índices bursátiles como el MSCI World o el S&P 500: si los necesitas, dilo y usa rangos orientativos.)';
  const fuentes=[];
  if(cripto.length)fuentes.push({titulo:'CoinGecko (cripto y oro)',url:'https://www.coingecko.com/'});
  if(divisa.length||bce.length)fuentes.push({titulo:'Banco Central Europeo (tipos, inflación y divisas)',url:'https://data.ecb.europa.eu/'});
  tit.forEach(n=>fuentes.push(n));
  return {texto:t,fuentes};
}

async function llamarGemini(hist,modelo,sistema,busqueda){
  const cuerpo={
    systemInstruction:{parts:[{text:sistema}]},
    contents:hist.map(m=>({role:m.rol==='u'?'user':'model',parts:[{text:m.texto}]}))
  };
  if(busqueda)cuerpo.tools=[{google_search:{}}];
  let r;
  try{
    r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,
      {method:'POST',headers:{'content-type':'application/json','x-goog-api-key':IA.clave},body:JSON.stringify(cuerpo)});
  }catch(e){const err=new Error('No se pudo conectar. Revisa tu conexión a internet.');err.codigo=0;throw err}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){
    const det=(j.error&&j.error.message)||'';
    let msg=`Error ${r.status} de Gemini: ${det}`;
    if(r.status===400&&/api key/i.test(det))msg='La clave de Gemini no es válida. Revísala en Configurar.';
    else if(r.status===403)msg='La clave de Gemini no tiene permiso. Revísala en Configurar.';
    else if(r.status===404)msg=`El modelo «${modelo}» no está disponible para tu clave. En Configurar, deja el modelo vacío para usar ${MODELO_DEF}.`;
    else if(r.status===429)msg='Has llegado al límite gratuito de Gemini por ahora. Espera unos minutos (o hasta mañana) y pulsa Reintentar.';
    else if(r.status>=500)msg='Los servidores de Gemini están saturados ahora mismo (es temporal y no depende de la app). Espera un par de minutos y pulsa Reintentar.';
    const err=new Error(msg);err.codigo=r.status;throw err;
  }
  const c=(j.candidates||[])[0];
  if(!c)throw new Error('Gemini no ha devuelto respuesta.');
  const texto=((c.content&&c.content.parts)||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
  if(!texto)throw new Error('La respuesta llegó vacía. Prueba otra vez.');
  const fuentes=[],vistos=new Set();
  ((c.groundingMetadata&&c.groundingMetadata.groundingChunks)||[]).forEach(g=>{
    const w=g.web;if(w&&w.uri&&!vistos.has(w.uri)){vistos.add(w.uri);fuentes.push({titulo:w.title||w.uri,url:w.uri})}
  });
  return {rol:'a',texto,fuentes};
}

const esperar=ms=>new Promise(res=>setTimeout(res,ms));

// Saturado (5xx): un reintento y al siguiente modelo. Sin cupo o no disponible (429/404): siguiente modelo.
async function preguntarGemini(hist,preguntaConcreta){
  const datos=await datosMercado(preguntaConcreta);
  const modelos=[...new Set([IA.modelo||MODELO_DEF].concat(MODELOS_RESERVA))];
  let primerError=null;
  for(const modelo of modelos){
    // Primero con búsqueda de Google si el modelo la admite; si la clave no la permite, el mismo modelo sin búsqueda.
    for(const busqueda of (puedeBuscar(modelo)?[true,false]:[false])){
      const sistema=promptSistema(datos.texto,busqueda);
      let sinBusqueda=false;
      for(let intento=0;intento<2;intento++){
        try{
          const resp=await llamarGemini(hist,modelo,sistema,busqueda);
          const vistos=new Set();
          resp.fuentes=resp.fuentes.concat(datos.fuentes).filter(f=>!vistos.has(f.url)&&vistos.add(f.url));
          return resp;
        }catch(e){
          // Si falla con búsqueda, se repite sin ella; ese error no es el que hay que enseñar al usuario.
          if(busqueda&&[400,403,429].includes(e.codigo)){sinBusqueda=true;break}
          if(!primerError||primerError.codigo===404)primerError=e;
          if(e.codigo>=500){if(intento===0){await esperar(3000);continue}break}
          if(e.codigo===404||e.codigo===429)break;
          throw e;
        }
      }
      if(!sinBusqueda)break;
    }
  }
  throw primerError||new Error('No se pudo conectar con Gemini.');
}

// Lee la propuesta del asesor, comprueba las reglas en código y, si no las cumple, le pide una corrección (una vez).
async function revisarPropuesta(hist,resp,ctx){
  let r=Cartera.extraer(resp.texto),fallos=Cartera.validar(r.propuesta,ctx);
  if(r.propuesta&&fallos.length){
    try{
      const pide=`Tu propuesta no cumple estas reglas:\n- ${fallos.join('\n- ')}\nRepite la respuesta completa con el reparto corregido y el bloque json actualizado.`;
      const corr=await preguntarGemini(hist.concat([{rol:'a',texto:resp.texto},{rol:'u',texto:pide}]),null);
      const r2=Cartera.extraer(corr.texto),f2=Cartera.validar(r2.propuesta,ctx);
      if(r2.propuesta&&f2.length<fallos.length){resp=corr;r=r2;fallos=f2}
    }catch(e){/* si la corrección falla, se enseña la primera propuesta con sus avisos */}
  }
  const out=Object.assign({},resp,{texto:r.texto});
  if(r.propuesta){
    out.propuesta=r.propuesta;out.avisos=fallos;out.ctx=ctx;
    if(IA.td){out.precios=await Cartera.cotizar(r.propuesta.productos,IA.td);inv.precios=Cartera.fusionarPrecios(inv.precios,out.precios)}
  }else if(r.error)out.avisoLectura=r.error;
  return out;
}

async function preguntar(texto,ctx){
  texto=String(texto||'').trim();
  if(!texto||inv.cargando)return;
  if(!tieneClave()){inv.error='Primero necesitas tu clave gratis de Gemini.';inv.pendiente=texto;renderInversion();return}
  if(!await claveLista())return;
  const hist=CH.concat([{rol:'u',texto}]);
  CH=hist;inv.cargando=true;inv.error=null;inv.pendiente=null;renderInversion(true);
  try{
    const ultima=inv.ultima||{};
    const reglas=ctx||{per:ultima.per||inv.per,pla:ultima.pla||inv.pla};
    let resp=await preguntarGemini(hist,texto.startsWith('Quiero invertir')?null:texto);
    resp=await revisarPropuesta(hist,resp,reglas);
    CH=hist.concat([resp]);saveChat();
  }catch(e){
    CH=hist.slice(0,-1);inv.error=e.message||'Error desconocido.';inv.pendiente=texto;
  }
  inv.cargando=false;renderInversion(true);
}

function analizar(){
  const cant=num($('invCant').value);
  if(!(cant>0)){$('invCant').focus();return}
  inv.ultima={cantidad:cant,per:inv.per,pla:inv.pla,mod:inv.mod};
  const evitar=inv.evi.length?` Quiero evitar: ${inv.evi.map(k=>EVI[k][1]).join(', ')}.`:'';
  preguntar(`Quiero invertir ${E(cant)} ${MOD[inv.mod][1]}. Mi perfil de riesgo es ${PERF[inv.per][0].toLowerCase()} (${PERF[inv.per][1]}) y mi horizonte es de ${PLA[inv.pla][1]}. Prefiero ${REG[inv.reg][1]}, con ${EST[inv.est][1]}.${evitar} Sostenibilidad: ${ESG[inv.esg][1]}. Haz un análisis completo del mercado ahora mismo y dime qué harías tú en mi lugar: en qué empresas, acciones, fondos o productos concretos meterías esta cantidad, cuánto en cada uno y por qué con mi situación.`,inv.ultima);
}

const chipsHTML=(obj,actual,attr)=>Object.entries(obj).map(([k,[t]])=>`<button class="chip${k===actual?' on':''}" data-${attr}="${k}" aria-pressed="${k===actual}">${t}</button>`).join('');

function renderInversion(bajar){
  const r=calcular('MES');
  $('invAhorro').innerHTML=esc(E(r.aho))+'<small> al mes</small>';
  $('invAhorroTxt').textContent=`${S.ahorro} % de tus ingresos · ${E(r.aho*12)} al año`;
  if(!$('invCant').value&&r.aho>0)$('invCant').value=Math.round(r.aho);
  $('invSinClave').style.display=tieneClave()?'none':'';
  $('gMod').innerHTML=chipsHTML(MOD,inv.mod,'mod');
  $('gPer').innerHTML=chipsHTML(PERF,inv.per,'per');
  $('gPla').innerHTML=chipsHTML(PLA,inv.pla,'pla');
  $('gReg').innerHTML=chipsHTML(REG,inv.reg,'reg');
  $('gEst').innerHTML=chipsHTML(EST,inv.est,'est');
  $('gEsg').innerHTML=chipsHTML(ESG,inv.esg,'esg');
  $('gEvi').innerHTML=Object.entries(EVI).map(([k,[t]])=>`<button class="chip${inv.evi.includes(k)?' on':''}" data-evi="${k}" aria-pressed="${inv.evi.includes(k)}">${t}</button>`).join('');
  const lista=Cartera.htmlLista(inv.precios,!!IA.td);
  $('misProps').innerHTML=lista;$('misProps').style.display=lista?'':'none';
  $('perTxt').textContent=PERF[inv.per][1].replace(/^./,c=>c.toUpperCase());
  $('btnAnalizar').disabled=inv.cargando;
  $('btnNueva').style.display=CH.length&&!inv.cargando?'':'none';
  $('chat').innerHTML=CH.map((m,i)=>m.rol==='u'
      ?`<div class="msg u">${esc(m.texto)}</div>`
      :`<div class="msg a">${formatear(m.texto)}${m.propuesta?Cartera.html(m.propuesta,{precios:m.precios,avisos:m.avisos,idx:i,guardada:m.guardada}):''}${m.avisoLectura?`<p class="muted">${esc(m.avisoLectura)}</p>`:''}${(m.fuentes&&m.fuentes.length)?`<div class="fuentes"><b>Fuentes</b>${m.fuentes.slice(0,8).map(f=>`<a href="${esc(urlSegura(f.url))}" target="_blank" rel="noopener noreferrer">${esc(f.titulo)}</a>`).join('')}</div>`:''}</div>`).join('')
    +(inv.cargando?'<div class="cargando"><span class="spin"></span><span>Descargando datos de mercado y analizando… puede tardar un minuto.</span></div>':'')
    +(inv.error?`<div class="card err"><p style="margin:0">${esc(inv.error)}</p><div class="acts">${!tieneClave()?'<button class="btn" data-a="ayuda">¿Cómo consigo la clave?</button><button class="btn ghost" data-a="config">Configurar</button>':''}${inv.pendiente&&tieneClave()?'<button class="btn" data-a="reintentar">Reintentar</button>':''}</div></div>`:'');
  if(bajar){const u=$('chat').lastElementChild;if(u)u.scrollIntoView({behavior:'smooth',block:'start'})}
}

function hojaAyuda(){
  abrir(`<h2>Cómo conseguir tu clave gratis</h2>
  <ol class="steps">
    <li>Pulsa <b>Abrir Google AI Studio</b> e inicia sesión con tu cuenta de Google.</li>
    <li>Acepta las condiciones si te las pide y pulsa <b>Create API key</b> (Crear clave de API). Si te pide un proyecto, deja que cree uno nuevo.</li>
    <li>Copia la clave. Empieza por <b>AIza</b> o por <b>AQ.</b>; las dos valen.</li>
    <li>Vuelve aquí, pulsa <b>Pegar mi clave</b>, pégala y deja el modelo como está (<b>${MODELO_DEF}</b>). Pulsa Guardar.</li>
    <li>Pulsa <b>Analizar el mercado ahora</b>. La respuesta tarda alrededor de un minuto.</li>
  </ol>
  <a class="btn linkbtn" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Abrir Google AI Studio</a>
  <h3>Bueno saber</h3>
  <ul class="notas muted">
    <li>Es gratis, con un límite de consultas al día que pone Google. Si un modelo está saturado, la app prueba sola con otro.</li>
    <li>Los datos de mercado (cripto, oro, tipos del BCE, inflación y noticias) los descarga la propia página de fuentes gratuitas y se los pasa a Gemini.</li>
    <li>La clave se guarda solo en este dispositivo, sin cifrar, y solo se envía a Google. Usa una clave solo para esta app, en un proyecto sin facturación.</li>
    <li>Trátala como una contraseña: no la compartas ni la publiques (por ejemplo, en GitHub). Si se filtra, bórrala en AI Studio y crea otra.</li>
    <li>En el nivel gratuito Google puede usar tus preguntas para mejorar sus productos; con cada pregunta se envía un resumen de tus ingresos, gastos y ahorro.</li>
  </ul>
  <div class="acts"><span class="sp"></span><button class="btn ghost" data-a="cerrar">Cerrar</button><button class="btn" data-a="config">Pegar mi clave</button></div>`);
}

function hojaConfig(){
  abrir(`<h2>Asesor de inversión</h2>
  <p class="muted">Usa Gemini, gratis con tu propia clave. Los datos de mercado los descarga la página.</p>
  <div class="card tip" style="margin-top:0">
    <b>Antes de pegar tu clave</b>
    <ul class="notas">
      <li>Se guarda <b>sin cifrar</b> en el almacenamiento del navegador de este teléfono. Quien tenga el móvil desbloqueado podría verla.</li>
      <li>Crea una clave <b>solo para esta app</b>, en un proyecto de Google AI Studio <b>sin facturación</b> (sin tarjeta). Así, aunque alguien la use, no puede generarte gastos.</li>
      <li>Si pierdes el móvil o crees que la han visto: entra en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com/apikey</a>, abre el menú de esa clave y elige <b>Eliminar</b>. Deja de funcionar al momento; después crea otra.</li>
      <li>La clave de Twelve Data se guarda igual: si la pierdes, bórrala en tu panel de Twelve Data.</li>
    </ul>
  </div>
  <label for="iaClave">Clave de Gemini</label><input class="f" id="iaClave" type="password" autocomplete="off" value="${esc(IA.claveCifrada?'':IA.clave)}" placeholder="${IA.claveCifrada?'Protegida con PIN (déjala vacía para mantenerla)':''}">
  <label for="iaPin">PIN para proteger la clave (opcional)</label><input class="f" id="iaPin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="${IA.claveCifrada?'Ya está protegida':'Al menos 4 cifras'}">
  <p class="muted">Con PIN, la clave se guarda cifrada y te lo pediré la primera vez que uses el asesor cada vez que abras la app. Si olvidas el PIN, borra la clave y vuelve a pegarla.</p>
  <label for="iaModelo">Modelo</label><input class="f" id="iaModelo" autocomplete="off" value="${esc(IA.modelo)}" placeholder="${MODELO_DEF}">
  <p class="muted">Deja el modelo vacío para usar ${MODELO_DEF}. La clave se guarda solo en este dispositivo.</p>
  <label for="iaTd">Clave de Twelve Data (opcional)</label><input class="f" id="iaTd" type="password" autocomplete="off" value="${esc(IA.td||'')}">
  <p class="muted">Con ella, las propuestas muestran precios reales y puedes ver cómo les habría ido. Es gratis (800 consultas al día) y cubre acciones y ETF de EE. UU. <a href="https://twelvedata.com/register" target="_blank" rel="noopener">Conseguir la clave</a></p>
  <button class="btn ghost" data-a="ayuda">¿Cómo consigo mi clave gratis?</button>
  <div class="acts">${tieneClave()?'<button class="btn danger" data-a="quitarClave">Quitar clave</button>':''}<span class="sp"></span><button class="btn ghost" data-a="cerrar">Cancelar</button><button class="btn" data-a="guardarIA">Guardar</button></div>`);
}
