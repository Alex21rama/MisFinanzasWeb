// Resumen: previsión, tarjetas del resumen y listas de ingresos, gastos y registro.
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

// Signo de una fila de la libreta ("+" suma, "−" resta). Si el valor es negativo (p. ej. hay más devoluciones que
// caprichos) el signo se invierte, para no enseñar "− -19,99 €".
const signoFila=(s,v)=>v<0?(s==='+'?'−':'+'):s;

function renderPrevision(){
  const P=PER[periodo],pr=prevision(periodo);
  let h=`<h2>Previsión para ${P.proximo}</h2>`;
  if(!pr)h+='<p class="muted" style="margin:0">Importa el extracto de tu banco o apunta tus movimientos en Registro, y aquí verás cuánto podrás gastar según lo que sueles ingresar y gastar de verdad.</p>';
  else if(!pr.suficiente)h+=`<p class="muted" style="margin:0">Tienes ${pr.dias} ${pr.dias===1?'día':'días'} de movimientos registrados. Con al menos ${DIAS_MIN} días (unas 4 semanas) calcularé una previsión fiable.</p>`;
  else{
    const o=r=>r?'tu media real':'tu plan',dif=pr.habitual-pr.cap;
    h+=`<div class="muted">Podrás gastar en caprichos</div><div style="font-size:clamp(30px,9vw,40px);font-weight:800;line-height:1.1;margin:2px 0 8px;color:${pr.cap<0?'var(--rojo)':'var(--teal)'}">≈ ${E(pr.cap)}</div>`
      +[[`Ingresos (${o(pr.ingR)})`,'+',pr.ing],[`Gastos fijos (${o(pr.fijR)})`,'−',pr.fij],[`Gastos variables (${o(pr.varR)})`,'−',pr.vari]]
        .concat(pr.impr>0?[['Imprevistos (media de puntuales)','−',pr.impr]]:[]).concat([[`Ahorro (${S.ahorro} %)`,'−',pr.aho]])
        .map(([t,s,v])=>`<div class="row"><span>${t}</span><span class="n">${signoFila(s,v)} ${E(Math.abs(v))}</span></div>`).join('')
      +`<p style="margin:10px 0 4px">Sueles gastar en caprichos ≈ <b>${E(pr.habitual)}</b> ${P.cada}.</p>`
      +`<p class="muted" style="margin:0">${pr.cap<0?'Con lo que sueles ingresar y gastar no llegas a tu objetivo de ahorro. Revisa los gastos fijos y variables o baja el % de ahorro.'
          :dif>0.5?`A tu ritmo habitual te pasarías unos ${E(dif)}. Intenta recortar un poco en caprichos ${P.proximo}.`
          :`A tu ritmo habitual vas bien: te sobrarían unos ${E(-dif)}.`}</p>`
      +`<p class="muted" style="margin:8px 0 0;font-size:13px">Calculado con tus movimientos del ${fmtFecha(pr.desde)} al ${fmtFecha(pr.hasta)} (${pr.dias} días). Cuantos más meses importes, más fiable será.</p>`;
  }
  $('prev').innerHTML=h;
}

function renderResumen(){
  const r=calcular(periodo),P=PER[periodo];
  document.querySelectorAll('.seg button').forEach(b=>{b.classList.toggle('on',b.dataset.p===periodo);b.setAttribute('aria-pressed',String(b.dataset.p===periodo))});
  M.indicador(document.querySelector('.seg'),['SEMANA','MES','ANO'].indexOf(periodo));
  if($('copiaEstado'))$('copiaEstado').textContent=estadoCopia();
  $('aviso').innerHTML=avisosDatos()+(S.conceptos.some(c=>c.tipo==='INGRESO')?'':`<div class="card"><h2>Empieza por aquí</h2><p>Añade tus ingresos en <b>Ingresos</b> y tus gastos fijos y variables en <b>Gastos</b>. Luego apunta en <b>Registro</b> lo que te gastes.</p><button class="btn ghost" id="ejemplo">Probar con datos de ejemplo</button></div>`);
  const neg=r.cap<0;
  $('hero').classList.toggle('neg',neg);
  const pc=r.cap>0?Math.min(100,(r.gC+r.exc+r.gP)/r.cap*100):0;
  $('hero').innerHTML=`<div class="lbl">Puedes gastar en caprichos ${P.cada}</div><div class="big">${E(r.cap)}</div>`+(neg
    ?`<p style="margin:0">Tus gastos más el ahorro superan tus ingresos. Recorta algún gasto o baja el % de ahorro.</p>`
    :`<div class="bar"><i style="--p:${pc}"></i></div><div class="trio"><div><b>${E(r.gC)}</b><span>gastado ${P.este}</span></div><div><b>${E(r.rest)}</b><span>te quedan</span></div><div><b>${E(r.porDia)}</b><span>al día, ${r.dias} ${r.dias===1?'día':'días'}</span></div></div>`
      +(r.gP>0?`<p style="margin:12px 0 0;font-size:14px">Gastos puntuales ${P.este}: ${E(r.gP)} (se descuentan de aquí).</p>`:'')
      +(r.exc>0?`<p style="margin:12px 0 0;font-size:14px">Incluye ${E(r.exc)} que te has pasado en gastos variables.</p>`:''));
  $('desglose').innerHTML=`<h2>De dónde sale, ${P.cada}</h2>`
    +[['Ingresos','+',r.ing],['Gastos fijos','−',r.fij],['Gastos variables (estimados)','−',r.vari],[`Ahorro (${S.ahorro} %)`,'−',r.aho]]
      .map(([t,s,v])=>`<div class="row"><span>${t}</span><span class="n">${signoFila(s,v)} ${E(Math.abs(v))}</span></div>`).join('')
    +`<div class="row tot"><span>Para caprichos</span><span class="n">= ${E(r.cap)}</span></div>`;
  const vp=r.vari>0?Math.min(100,r.gV/r.vari*100):(r.gV>0?100:0);
  $('variables').innerHTML=`<h2>Gastos variables ${P.este}</h2><div class="mbar"><i class="${r.gV>r.vari?'over':''}" style="--p:${vp}"></i></div><div class="muted">${E(r.gV)} de ${E(r.vari)} previstos</div>`;
  const gT=r.gF+r.gV+r.gC+r.gP;
  $('real').style.display=(r.gI>0||gT>0)?'':'none';
  $('real').innerHTML=`<h2>Lo real ${P.este}</h2>`
    +[['Ingresos registrados','+',r.gI],['Gastos fijos pagados','−',r.gF],['Gastos variables','−',r.gV],['Caprichos y puntuales','−',r.gC+r.gP]]
      .map(([t,s,v])=>`<div class="row"><span>${t}</span><span class="n">${signoFila(s,v)} ${E(Math.abs(v))}</span></div>`).join('')
    +`<div class="row tot"><span>Balance</span><span class="n">= ${E(r.gI-gT)}</span></div>`;
  M.contar($('hero').querySelector('.big'),r.cap,E,'hero');
  const trio=$('hero').querySelectorAll('.trio b');
  [r.gC,r.rest,r.porDia].forEach((v,i)=>M.contar(trio[i],v,E,'trio'+i));
  M.barra($('hero').querySelector('.bar i'),'hero-bar');
  M.barra($('variables').querySelector('.mbar i'),'var-bar');
  renderPrevision();
  $('pct').textContent=String(S.ahorro).replace('.',',');
  $('pctTitulo').textContent=LECTURA?'Ahorro medio de tus cuentas':'Objetivo de ahorro';
  $('ahorro').value=S.ahorro;
  $('ahorroTxt').textContent=`${E(r.aho)} ${P.cada} · ${E(r.aho*P.n)} al año`;
}

function itemConcepto(c){
  const extra=c.frecuencia!=='MENSUAL'?' · ≈ '+E(anual(c)/12)+'/mes':'';
  return `<button class="item" data-c="${c.id}"><span class="t"><b>${esc(c.nombre)}</b><span class="muted">${FREQ[c.frecuencia][0]}${extra}</span></span><span class="amt">${E(c.importe)}</span></button>`;
}
const grupo=(t,l)=>l.length?`<div class="grp"><span>${t}</span><span class="n">${E(l.reduce((a,c)=>a+anual(c),0)/12)}/mes</span></div>`+l.map(itemConcepto).join(''):'';

function renderListas(){
  const by=t=>S.conceptos.filter(c=>c.tipo===t);
  const ing=by('INGRESO'),fi=by('GASTO_FIJO'),va=by('GASTO_VARIABLE');
  $('l-ingresos').innerHTML=ing.length?grupo('Ingresos',ing):vacio('Añade tu nómina, pagas extra, becas o trabajos puntuales, y cada cuánto los cobras.');
  const pu=S.gastos.filter(x=>x.tipo==='PUNTUAL').sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const hoyIso=iso(new Date());
  const grupoPu=pu.length?`<div class="grp"><span>Gastos puntuales</span></div><p class="muted" style="margin:2px 2px 0">Los que no se repiten. Restan del dinero para caprichos del mes en que caen.</p>`
    +pu.map(x=>`<button class="item" data-g="${x.id}"><span class="t"><b>${esc(x.descripcion)}</b><span class="muted">${fmtFecha(x.fecha)}${x.fecha>hoyIso?' · previsto':''}</span></span><span class="amt">${E(x.importe)}</span></button>`).join(''):'';
  $('l-gastos').innerHTML=(fi.length||va.length||pu.length)?grupo('Gastos fijos',fi)+grupo('Gastos variables (estimados)',va)+grupoPu
    :vacio('Fijos: alquiler, móvil, gimnasio, seguros…<br>Variables: lo que sueles gastar en comida, transporte o luz.<br>Puntuales: el dentista, un regalo, una reparación…');
  const g=[...S.gastos].sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
  const botonImp='<button class="btn ghost" data-a="importar" style="width:100%;margin-top:8px">Importar extracto del banco (Excel o CSV)</button>';
  const atr=atribuidoPorGasto(S.gastos),porId={};S.gastos.forEach(x=>porId[x.id]=x);
  $('l-registro').innerHTML=botonImp+(g.length?g.map(x=>{
    const esIng=x.tipo==='INGRESO',dev=esIng?0:(atr[x.id]||0),dest=esIng&&x.atribuidoA!=null?porId[x.atribuidoA]:null;
    // Gasto en negativo = devolución (entra dinero y resta de los gastos): se enseña como "+" en verde.
    const devolucion=!esIng&&x.importe<0;
    const importe=dev>0?`<span class="amt"><span class="tachado">${E(x.importe)}</span>${E(Math.max(0,x.importe-dev))}</span>`
      :devolucion?`<span class="amt" style="color:var(--teal)">+${E(-x.importe)}</span>`
      :`<span class="amt"${esIng?` style="color:${dest?'var(--mute)':'var(--teal)'}"`:''}>${esIng&&x.importe>=0?'+':''}${E(x.importe)}</span>`;
    return `<button class="item" data-g="${x.id}"><span class="t"><b>${esc(x.descripcion)}</b><span class="muted">${fmtFecha(x.fecha)} · ${esc(TIPOG[x.tipo]||x.tipo)} · ${esc(nombreSub(x.tipo,x.subcategoria))}</span>`
      +(dev>0?`<span class="devuelto">Te han devuelto ${E(dev)}</span>`:'')
      +(devolucion?`<span class="devuelto">${x.devolucionDe!=null&&porId[x.devolucionDe]?'Devolución de «'+esc(porId[x.devolucionDe].descripcion)+'»':'Devolución: resta de tus gastos'}</span>`:'')
      +(dest?`<span class="devuelto">↩ Devuelto por «${esc(dest.descripcion)}»</span>`:'')
      +`</span>${importe}</button>`;
  }).join(''):vacio('Apunta aquí lo que te gastas: caprichos, gastos variables y gastos puntuales (dentista, un regalo…). O importa el extracto de tu banco.'));
}
