// Entorno de pruebas: carga los archivos de la app (pensados para el navegador) en un contexto de Node con un
// DOM y un almacenamiento mínimos, para probar la lógica sin abrir la página. Sin dependencias.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');

function almacen() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}

function elemento() {
  return {
    innerHTML: '', textContent: '', value: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, removeAttribute() {}, getAttribute: () => null,
    addEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    appendChild() {}, focus() {}, animate: () => null, getAnimations: () => [],
  };
}

// Crea un contexto nuevo y carga en orden los archivos indicados (rutas relativas a la raíz del proyecto).
function cargar(archivos) {
  const elementos = new Map();
  const document = {
    getElementById: (id) => { if (!elementos.has(id)) elementos.set(id, elemento()); return elementos.get(id); },
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
    createElement: () => elemento(), head: elemento(), body: elemento(), documentElement: elemento(),
    fonts: { ready: Promise.resolve() }, visibilityState: 'visible',
  };
  const sandbox = {
    console, document, localStorage: almacen(), sessionStorage: almacen(),
    navigator: { hardwareConcurrency: 8, storage: null }, location: { protocol: 'http:', reload() {} },
    matchMedia: () => ({ matches: false }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: clearTimeout,
    setTimeout, clearTimeout, Intl, Date, Math, JSON, Promise, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    CSS: { supports: () => false }, performance,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const a of archivos) vm.runInContext(fs.readFileSync(path.join(RAIZ, a), 'utf8'), ctx, { filename: a });
  // ev('expresión') evalúa dentro de la app (accede a sus constantes y funciones de primer nivel).
  const ev = (expr) => vm.runInContext(expr, ctx);
  return { ctx, ev, window: sandbox };
}

// Los módulos de la app que no necesitan la interfaz, en el mismo orden que index.html.
const LOGICA = ['js/cartera.js', 'js/cifrado.js', 'js/app/nucleo.js', 'js/app/asesor.js', 'js/app/importar.js',
  'js/app/cuentas.js', 'js/app/copias.js', 'js/app/datos.js', 'js/app/presupuestos.js', 'js/app/evolucion.js',
  'js/app/suscripciones.js'];

module.exports = { cargar, LOGICA };
