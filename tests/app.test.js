// Pruebas de la lógica de Mis Finanzas. Se ejecutan con:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargar, LOGICA } = require('./entorno');

const hoyIso = () => new Date().toISOString().slice(0, 10);
const nueva = () => cargar(LOGICA);
// Los valores creados dentro de la app tienen otro prototipo: se aplanan con JSON antes de comparar.
const plano = (v) => JSON.parse(JSON.stringify(v));

test('num entiende el formato español, negativos incluidos', () => {
  const { ev } = nueva();
  assert.equal(ev("num('1.234,56')"), 1234.56);
  assert.equal(ev("num('-19,99')"), -19.99);
  assert.ok(Number.isNaN(ev("num('abc')")));
});

test('rango del mes va del día 1 al último', () => {
  const { ev } = nueva();
  const [ini, fin] = ev("rango('MES',new Date(2026,1,15)).map(iso)");
  assert.equal(ini, '2026-02-01');
  assert.equal(fin, '2026-02-28');
});

test('una devolución (gasto negativo) resta de los caprichos del periodo', () => {
  const { ev } = nueva();
  const hoy = hoyIso();
  ev(`S.gastos=[{id:1,descripcion:'Zara',importe:40,fecha:'${hoy}',tipo:'CAPRICHO'},{id:2,descripcion:'Zara devolución',importe:-25,fecha:'${hoy}',tipo:'CAPRICHO'}]`);
  assert.equal(ev("calcular('MES').gC"), 15);
});

test('parseImporte lee importes de extractos españoles', () => {
  const { ev } = nueva();
  assert.equal(ev("parseImporte('1.234,56')"), 1234.56);
  assert.equal(ev("parseImporte('-45,30')"), -45.3);
  assert.equal(ev("parseImporte('texto')"), null);
});

test('un CSV de banco se convierte en movimientos con su signo', () => {
  const { ev } = nueva();
  const r = ev("interpretar(leerCsvTexto('Fecha;Concepto;Importe\\n01/12/2026;Mercadona;-45,30\\n02/12/2026;Nómina;1450,00'))");
  assert.equal(r.movs.length, 2);
  assert.deepEqual(plano(r.movs.map((m) => m.importe).sort((a, b) => a - b)), [-45.3, 1450]);
});

test('importeConSigno: gasto en su sentido positivo; devolución marcada como gasto, negativa', () => {
  const { ev } = nueva();
  assert.equal(ev("importeConSigno({tipo:'CAPRICHO',mov:{importe:-40}})"), 40);
  assert.equal(ev("importeConSigno({tipo:'CAPRICHO',mov:{importe:25}})"), -25);
  assert.equal(ev("importeConSigno({tipo:'INGRESO',mov:{importe:-10}})"), -10);
});

test('una devolución de un comercio donde compraste se sugiere en el tipo de la compra', () => {
  const { ev } = nueva();
  const hoy = hoyIso();
  ev(`S.gastos=[{id:7,descripcion:'ZARA BILBAO',importe:40,fecha:'${hoy}',tipo:'CAPRICHO',subcategoria:'ropa'}]`);
  assert.deepEqual(JSON.parse(ev(`JSON.stringify(sugerir('ZARA BILBAO DEVOLUCION',25,'${hoy}'))`)), { tipo: 'CAPRICHO', sub: 'ropa' });
  assert.equal(ev(`compraOriginal('ZARA BILBAO DEVOLUCION',25,'${hoy}').id`), 7);
});

test('limpiarCopia descarta registros inválidos, HTML en el tipo y campos extra', () => {
  const { ev } = nueva();
  const r = ev(`limpiarCopia(${JSON.stringify({
    ahorro: 999,
    conceptos: [{ id: 1, nombre: 'N', importe: 5, tipo: 'INGRESO', frecuencia: 'MENSUAL', extra: 1 }, { id: 'x', nombre: 'malo', importe: 1, tipo: 'INGRESO', frecuencia: 'MENSUAL' }],
    gastos: [{ id: 2, descripcion: 'a', importe: 3, fecha: '2026-12-01', tipo: 'CAPRICHO' }, { id: 3, importe: 1, fecha: '2026-12-01', tipo: '<b>x</b>' }],
    presupuestos: { 'CAPRICHO|otros': 50, 'MALO|x': 9 },
  })})`);
  assert.equal(r.omitidos, 2);
  assert.equal(r.datos.ahorro, 50);
  assert.equal(r.datos.conceptos[0].extra, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(r.datos.presupuestos)), { 'CAPRICHO|otros': 50 });
});

test('limpiarCopiaCompleta descarta bancos con id falso y cuentas huérfanas', () => {
  const { ev } = nueva();
  const r = ev(`limpiarCopiaCompleta(${JSON.stringify({
    tipo: 'misfinanzas-completa', bancos: [{ id: 1, nombre: 'B' }, { id: '"><img>', nombre: 'malo' }],
    cuentas: [{ id: 1, bancoId: 1, nombre: 'C', tipo: 'CORRIENTE' }, { id: 2, bancoId: 99, nombre: 'huérfana' }],
    datos: { 1: { conceptos: [], gastos: [] } },
  })})`);
  assert.equal(r.bancos.length, 1);
  assert.equal(r.cuentas.length, 1);
  assert.equal(r.omitidos, 2);
  assert.throws(() => ev("limpiarCopiaCompleta({tipo:'otra cosa'})"));
});

test('devolucionesAntiguas encuentra lo importado en positivo que entró como dinero', () => {
  const { ev } = nueva();
  ev("S.gastos=[{id:1,descripcion:'Devol',importe:19.99,fecha:'2026-12-01',tipo:'CAPRICHO',clave:'2026-12-01|19.99|devol'},{id:2,descripcion:'Compra',importe:40,fecha:'2026-12-01',tipo:'CAPRICHO',clave:'2026-12-01|-40.00|compra'}]");
  assert.deepEqual(plano(ev('devolucionesAntiguas().map(g=>g.id)')), [1]);
});

test('avisoPresupuesto avisa al 80 % y al pasarse', () => {
  const { ev } = nueva();
  const hoy = hoyIso();
  ev(`S.presupuestos={'CAPRICHO|otros':100};S.gastos=[{id:1,descripcion:'a',importe:85,fecha:'${hoy}',tipo:'CAPRICHO'}]`);
  assert.match(ev("avisoPresupuesto('CAPRICHO','otros')"), /85 %/);
  ev(`S.gastos.push({id:2,descripcion:'b',importe:30,fecha:'${hoy}',tipo:'CAPRICHO'})`);
  assert.match(ev("avisoPresupuesto('CAPRICHO','otros')"), /Te has pasado/);
  assert.equal(ev("avisoPresupuesto('VARIABLE','supermercado')"), null);
});

test('Cartera: lee la propuesta y comprueba las reglas', () => {
  const { window: w } = nueva();
  const C = w.Cartera;
  const txt = 'Texto\n```json\n' + JSON.stringify({ propuesta: { total: 1000, productos: [
    { nombre: 'ETF', tipo: 'etf', importe: 700 }, { nombre: 'Nvidia', tipo: 'accion', importe: 300 }] } }) + '\n```';
  const r = C.extraer(txt);
  assert.equal(r.texto, 'Texto');
  const fallos = C.validar(r.propuesta, { cantidad: 1000, per: 'AGRESIVO', pla: 'LARGO' });
  assert.equal(fallos.length, 1); // Nvidia pesa un 30 % (> 10 %)
  assert.equal(C.validar(r.propuesta, { cantidad: 1000, per: 'CONSERVADOR', pla: 'LARGO' }).length, 2);
  assert.deepEqual(plano(C.fusionarPrecios({ A: { precio: 1 } }, { A: { error: 'x' } })), { A: { precio: 1 } });
});

test('Cifrado: el PIN correcto descifra y el incorrecto no', async () => {
  const { window: w } = nueva();
  const c = await w.Cifrado.cifrar('clave-secreta', '2468');
  assert.equal(await w.Cifrado.descifrar(c, '2468'), 'clave-secreta');
  await assert.rejects(() => w.Cifrado.descifrar(c, '0000'));
});

// Gastos que se repiten (js/app/suscripciones.js). Fecha fija para que no dependa del día en que se ejecuta.
const HOY_REC = "new Date('2026-12-06T12:00')";
const cargos = (desc, filas) => JSON.stringify(filas.map(([fecha, importe], i) => ({ id: i + 1, descripcion: desc, importe, fecha, tipo: 'CAPRICHO' })));

test('detectarRecurrentes encuentra una suscripción mensual y no un gasto suelto', () => {
  const { ev } = nueva();
  const netflix = JSON.parse(cargos('NETFLIX.COM 123456', [['2026-09-03', 12.99], ['2026-10-03', 12.99], ['2026-11-03', 12.99]]));
  const suelto = JSON.parse(cargos('FERRETERIA PEPE', [['2026-11-20', 30]]));
  ev(`S.gastos=${JSON.stringify([...netflix, ...suelto])};S.conceptos=[]`);
  const r = plano(ev(`detectarRecurrentes(${HOY_REC})`));
  assert.equal(r.length, 1);
  assert.equal(r[0].frecuencia, 'MENSUAL');
  assert.equal(r[0].importe, 12.99);
  assert.equal(r[0].subida, null);
});

test('detectarRecurrentes ignora el súper (importes muy distintos) y lo que ya terminó', () => {
  const { ev } = nueva();
  const super_ = JSON.parse(cargos('MERCADONA', [['2026-11-08', 45], ['2026-11-15', 120], ['2026-11-22', 18], ['2026-11-29', 80], ['2026-12-06', 60]]));
  const viejo = JSON.parse(cargos('GIMNASIO FIT', [['2026-03-01', 30], ['2026-04-01', 30], ['2026-05-01', 30]]));
  ev(`S.gastos=${JSON.stringify([...super_, ...viejo])};S.conceptos=[]`);
  assert.equal(plano(ev(`detectarRecurrentes(${HOY_REC})`)).length, 0);
});

test('detectarRecurrentes avisa si un gasto fijo apuntado sube de precio', () => {
  const { ev } = nueva();
  ev(`S.gastos=${cargos('SPOTIFY AB', [['2026-09-10', 10.99], ['2026-10-10', 10.99], ['2026-11-10', 11.99]])}`);
  ev("S.conceptos=[{id:1,nombre:'Spotify',importe:10.99,tipo:'GASTO_FIJO',frecuencia:'MENSUAL'}]");
  const [r] = plano(ev(`detectarRecurrentes(${HOY_REC})`));
  assert.equal(r.concepto.nombre, 'Spotify');
  assert.deepEqual(r.subida, { de: 10.99, a: 11.99 });
});
