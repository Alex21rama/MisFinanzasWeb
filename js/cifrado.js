/* cifrado.js — cifra un texto con un PIN (Web Crypto: PBKDF2 + AES-GCM). Sin dependencias.
   Se usa para guardar la clave de Gemini cifrada en el teléfono: sin el PIN no se puede leer. */
(function () {
  'use strict';
  const ITERACIONES = 600000; // recomendación OWASP para PBKDF2-SHA256
  const BYTES_SAL = 16;
  const BYTES_IV = 12;
  const MIN_PIN = 4;

  const aB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function derivar(pin, sal) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITERACIONES, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function cifrar(texto, pin) {
    if (String(pin).length < MIN_PIN) throw new Error('El PIN debe tener al menos 4 caracteres.');
    const sal = crypto.getRandomValues(new Uint8Array(BYTES_SAL));
    const iv = crypto.getRandomValues(new Uint8Array(BYTES_IV));
    const clave = await derivar(String(pin), sal);
    const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, new TextEncoder().encode(texto));
    return { v: 1, sal: aB64(sal), iv: aB64(iv), datos: aB64(datos) };
  }

  // Lanza un error si el PIN no es el correcto (AES-GCM detecta la manipulación o la clave equivocada).
  async function descifrar(obj, pin) {
    if (!obj || obj.v !== 1) throw new Error('Formato desconocido');
    const clave = await derivar(String(pin), deB64(obj.sal));
    const datos = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(obj.iv) }, clave, deB64(obj.datos));
    return new TextDecoder().decode(datos);
  }

  const disponible = () => typeof crypto !== 'undefined' && !!crypto.subtle;

  window.Cifrado = Object.freeze({ cifrar, descifrar, disponible, MIN_PIN });
})();
