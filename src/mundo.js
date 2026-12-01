// mundo.js
// Valida los argumentos de la terminal, crea el objeto del mundo y lo
// guarda o lo lee desde la carpeta data/ en formato JSON.

const fs = require('node:fs');
const path = require('node:path');
const objectHash = require('object-hash');

// Rutas armadas desde la ubicacion de este archivo, no desde donde se ejecute.
const RUTA_DATA = path.join(__dirname, '..', 'data');

const USO =
  'Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>';

// Crea un error de uso: index.js lo reconoce y ademas del mensaje muestra el ejemplo.
function errorDeUso(mensaje) {
  const error = new Error(mensaje);
  error.uso = true;
  return error;
}

// paso 1a: validar los argumentos y construir el objeto del mundo.
function crearMundo(args) {
  // Deben llegar exactamente 5 argumentos.
  if (args.length !== 5) {
    throw errorDeUso(
      `Se esperaban 5 argumentos (situación, mundo y 3 sentimientos) y llegaron ${args.length}.`
    );
  }

  // Ningun argumento puede estar vacio ni tener solo espacios.
  const limpios = args.map((argumento) => argumento.trim());
  const indiceVacio = limpios.findIndex((argumento) => argumento.length === 0);
  if (indiceVacio !== -1) {
    throw errorDeUso(`El argumento ${indiceVacio + 1} está vacío o solo tiene espacios.`);
  }

  const [situacion, mundo, ...sentimientos] = limpios;

  // Los 3 sentimientos deben ser distintos (sin distinguir mayusculas).
  const enMinusculas = sentimientos.map((sentimiento) => sentimiento.toLowerCase());
  if (new Set(enMinusculas).size !== sentimientos.length) {
    throw errorDeUso('Los 3 sentimientos deben ser distintos entre sí.');
  }

  // El id son los 8 primeros caracteres del hash de los datos del mundo.
  // creadoEn queda fuera del hash: los mismos datos producen siempre el mismo id.
  const id = objectHash({ situacion, mundo, sentimientos }).slice(0, 8);

  return {
    id,
    situacion,
    mundo,
    sentimientos,
    creadoEn: new Date().toISOString(),
  };
}

// paso 1b: ruta del JSON de un mundo.
function rutaMundo(id) {
  return path.join(RUTA_DATA, `mundo_${id}.json`);
}

// paso 1c: guardar el objeto en data/mundo_<id>.json.
function guardarMundo(mundo) {
  fs.mkdirSync(RUTA_DATA, { recursive: true });
  const ruta = rutaMundo(mundo.id);
  fs.writeFileSync(ruta, JSON.stringify(mundo, null, 2), 'utf8');
  return ruta;
}

// paso 2a: volver a leer el JSON desde el disco.
function leerMundo(ruta) {
  const contenido = fs.readFileSync(ruta, 'utf8');
  return JSON.parse(contenido);
}

module.exports = {
  USO,
  crearMundo,
  guardarMundo,
  leerMundo,
  rutaMundo,
};
