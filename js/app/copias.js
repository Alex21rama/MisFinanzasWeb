// Datos de ejemplo y copias de seguridad (exportar, importar y borrar todo).
// Parte de la app Mis Finanzas: los archivos de js/app/ se cargan en orden desde index.html y comparten
// sus constantes y funciones. El código que se ejecuta al arrancar va en inicio.js, el último.

function cargarEjemplo(){
  const h=new Date(),d=n=>{const x=new Date(h);x.setDate(h.getDate()-n);return iso(x)};let id=Date.now();
  S.conceptos=[
    {id:id++,nombre:'Nómina',importe:1450,tipo:'INGRESO',frecuencia:'MENSUAL'},
    {id:id++,nombre:'Pagas extra',importe:1450,tipo:'INGRESO',frecuencia:'SEMESTRAL'},
    {id:id++,nombre:'Alquiler',importe:550,tipo:'GASTO_FIJO',frecuencia:'MENSUAL'},
    {id:id++,nombre:'Móvil e internet',importe:35,tipo:'GASTO_FIJO',frecuencia:'MENSUAL'},
    {id:id++,nombre:'Gimnasio',importe:30,tipo:'GASTO_FIJO',frecuencia:'MENSUAL'},
    {id:id++,nombre:'Seguro del coche',importe:380,tipo:'GASTO_FIJO',frecuencia:'ANUAL'},
    {id:id++,nombre:'Supermercado',importe:60,tipo:'GASTO_VARIABLE',frecuencia:'SEMANAL'},
    {id:id++,nombre:'Gasolina',importe:70,tipo:'GASTO_VARIABLE',frecuencia:'MENSUAL'}];
  S.gastos=[
    {id:id++,descripcion:'Cena con amigos',importe:32,fecha:d(1),tipo:'CAPRICHO'},
    {id:id++,descripcion:'Supermercado',importe:58.4,fecha:d(2),tipo:'VARIABLE'},
    {id:id++,descripcion:'Zapatillas',importe:65,fecha:d(3),tipo:'CAPRICHO'}];
  save();render();toast('Datos de ejemplo cargados; bórralos con «Borrar todo»',false);
}

// Copia completa: todas las cuentas, correcciones y propuestas (sin claves). Ver datos.js.
function exportar(){
  abrir(`<h2>Copia de seguridad</h2><p class="muted">Incluye todas tus cuentas y bancos, lo que la app ha aprendido y tus propuestas guardadas. No incluye tus claves.</p>
  <button class="btn" data-a="compartirCopia" style="width:100%">Guardar en Archivos o iCloud</button>
  <p class="muted" style="margin:8px 0 0">En el iPhone, elige «Guardar en Archivos» y una carpeta de iCloud Drive: así la tendrás aunque pierdas el móvil.</p>
  <details style="margin-top:14px"><summary>Copiar como texto (por ejemplo, en Notas)</summary>
  <textarea class="f" id="jOut" readonly>${esc(textoCopia())}</textarea>
  <div class="acts"><button class="btn ghost" id="copiar">Copiar</button></div></details>
  <div class="acts"><button class="btn ghost" id="descargar">Descargar archivo</button><span class="sp"></span><button class="btn ghost" id="fCan">Cerrar</button></div>`);
}
function copiar(){
  const b=$('copiar'),falla=()=>{$('jOut').select();b.textContent='Selecciona y copia'};
  try{navigator.clipboard.writeText(textoCopia()).then(()=>{b.textContent='¡Copiado!';marcarCopia()},falla)}catch(e){falla()}
}
function descargar(){
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([textoCopia()],{type:'application/json'}));a.download=nombreCopia();document.body.appendChild(a);a.click();a.remove();marcarCopia()}catch(e){}
}
function importar(){
  abrir(`<h2>Importar datos</h2><p class="muted">Elige el archivo de una copia o pega su texto. Una copia completa sustituye todas las cuentas; una copia antigua, solo la cuenta que tienes abierta.</p>
  <input type="file" class="f" id="jFile" accept=".json,application/json,text/plain">
  <textarea class="f" id="jIn" placeholder="O pega aquí la copia" style="margin-top:10px"></textarea>
  <p class="muted" id="jErr"></p>
  <div class="acts"><span class="sp"></span><button class="btn ghost" id="fCan">Cancelar</button><button class="btn" id="hacerImp">Importar</button></div>`);
  $('jFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)f.text().then(t=>{$('jIn').value=t})});
}
// Una copia de seguridad puede venir de cualquier sitio: solo se aceptan registros con la forma que crea la app.
// Así un archivo manipulado no puede meter HTML en la página ni romperla con datos raros.
const esFecha=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const esId=v=>typeof v==='number'&&Number.isFinite(v);
const texto=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const idONulo=v=>esId(v)?v:null;
function limpiarCopia(d){
  if(!d||!Array.isArray(d.conceptos)||!Array.isArray(d.gastos))throw new Error('formato');
  const conceptos=d.conceptos.filter(c=>c&&esId(c.id)&&Number.isFinite(c.importe)&&TIPOC[c.tipo]&&FREQ[c.frecuencia])
    .map(c=>({id:c.id,nombre:texto(c.nombre,120)||'Sin nombre',importe:c.importe,tipo:c.tipo,frecuencia:c.frecuencia}));
  const gastos=d.gastos.filter(g=>g&&esId(g.id)&&Number.isFinite(g.importe)&&esFecha(g.fecha)&&TIPOG[g.tipo])
    .map(g=>{
      // Solo los campos que crea la app (lista cerrada: nada de claves extra ni "__proto__").
      const o={id:g.id,descripcion:texto(g.descripcion,300)||'Movimiento',importe:g.importe,fecha:g.fecha,tipo:g.tipo,
        subcategoria:typeof g.subcategoria==='string'?g.subcategoria.slice(0,40):null,atribuidoA:idONulo(g.atribuidoA)};
      if(typeof g.clave==='string')o.clave=g.clave.slice(0,200);
      if(esId(g.devolucionDe))o.devolucionDe=g.devolucionDe;
      return o;
    });
  const derechos=(Array.isArray(d.derechos)?d.derechos:[]).filter(x=>x&&esId(x.id)&&Number.isFinite(x.importe)&&esFecha(x.fecha))
    .map(x=>({id:x.id,concepto:texto(x.concepto,120)||'Sin concepto',deudor:texto(x.deudor,80),importe:x.importe,fecha:x.fecha,
      cobrado:x.cobrado===true,fechaCobro:esFecha(x.fechaCobro)?x.fechaCobro:null,gastoId:idONulo(x.gastoId)}));
  const ahorro=Math.min(50,Math.max(0,Number(d.ahorro)||0));
  const total=d.conceptos.length+d.gastos.length+(Array.isArray(d.derechos)?d.derechos.length:0);
  const omitidos=total-conceptos.length-gastos.length-derechos.length;
  return {datos:{conceptos,gastos,derechos,ahorro,presupuestos:limpiarPresupuestos(d.presupuestos)},omitidos};
}

function hacerImportar(){
  try{
    const d=JSON.parse($('jIn').value);
    if(d&&d.tipo===TIPO_COPIA){restaurarCopiaCompleta(limpiarCopiaCompleta(d));return}
    const {datos,omitidos}=limpiarCopia(d);
    S=datos;
    save();cerrar();render();
    toast(omitidos?`Datos importados. Se omitieron ${omitidos} ${omitidos===1?'registro no válido':'registros no válidos'}.`:'Datos importados',false);
  }catch(e){$('jErr').textContent='Ese texto no es una copia válida.'}
}
function pedirReset(){
  abrir(`<h2>¿Borrar todos los datos?</h2><p>Se eliminarán ingresos, gastos y el registro. No se puede deshacer, así que exporta antes una copia si la quieres.</p>
  <div class="acts"><span class="sp"></span><button class="btn ghost" id="fCan">Cancelar</button><button class="btn" id="hacerReset" style="background:var(--rojo)">Borrar todo</button></div>`);
}
