// versos-ia
// Programa de consola que recibe una situacion, un mundo y 3 sentimientos,
// guarda el mundo en JSON, pide un verso a un modelo de lenguaje y genera
// el audio del verso con un modelo de voz.
//
// Ejecucion:
// npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>

// paso 0: cargar las variables del archivo .env y los modulos del programa.
const fs = require('node:fs');
const path = require('node:path');

let entornoCargado = true;
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  console.error('No se encontró el archivo .env. Copia .env.example como .env y escribe tus claves.');
  entornoCargado = false;
}

const { USO, crearMundo, guardarMundo, leerMundo } = require('./mundo');
const { escribirVerso, guardarVerso, leerVerso, rutaVerso } = require('./verso');
const { generarVoz, guardarAudio, rutaAudio } = require('./voz');

const RAIZ = path.join(__dirname, '..');

// Muestra una ruta relativa siempre con barras normales (data/mundo_x.json).
function rutaVisible(ruta) {
  return path.relative(RAIZ, ruta).split(path.sep).join('/');
}

// paso 0b: traducir los errores a mensajes claros en espanol, sin tecnicismos.
function explicarError(error) {
  if (error.uso) {
    return `${error.message}\n${USO}`;
  }

  const estado = error.status;
  if (estado === 401 || estado === 403) {
    return 'La API key no es válida o no tiene permisos. Revisa tu archivo .env.';
  }
  if (estado === 402 || estado === 429) {
    const espera = error.retryAfter
      ? ` Espera ${error.retryAfter} segundo(s) antes de intentarlo de nuevo.`
      : ' Espera un momento antes de intentarlo de nuevo.';
    return `Superaste el límite gratuito.${espera}`;
  }
  if (estado === 404 || estado === 410) {
    return 'El modelo o la URL no existen. Revisa tu configuración en el archivo .env.';
  }
  if (estado === 400) {
    return 'El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.';
  }
  if (estado) {
    return `El servicio respondió con un error (estado ${estado}). Intenta de nuevo más tarde.`;
  }

  if (error.name === 'TimeoutError') {
    return 'El servicio tardó demasiado en responder. Revisa tu conexión e intenta de nuevo.';
  }
  if (error instanceof TypeError) {
    return 'No se pudo conectar. Revisa tu internet o la URL del servicio en el archivo .env.';
  }

  return error.message;
}

async function main() {
  // paso 1: validar los argumentos y guardar el mundo en data/mundo_<id>.json.
  const mundo = crearMundo(process.argv.slice(2));
  const rutaJson = guardarMundo(mundo);
  console.log(`Paso 1: mundo guardado en ${rutaVisible(rutaJson)}`);

  // paso 2: consultar el JSON guardado y pedir el verso (solo si no existe).
  const rutaTxt = rutaVerso(mundo.id);
  if (fs.existsSync(rutaTxt)) {
    console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
  } else {
    const mundoGuardado = leerMundo(rutaJson);
    const verso = await escribirVerso(mundoGuardado);
    guardarVerso(mundoGuardado.id, verso);
    console.log(`Paso 2: verso guardado en ${rutaVisible(rutaTxt)}`);
  }

  // paso 3: leer el verso del .txt y pedir el audio (solo si no existe).
  const rutaWav = rutaAudio(mundo.id);
  if (fs.existsSync(rutaWav)) {
    console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
  } else {
    const versoGuardado = leerVerso(rutaTxt);
    const bytes = await generarVoz(versoGuardado);
    guardarAudio(mundo.id, bytes);
    console.log(`Paso 3: audio guardado en ${rutaVisible(rutaWav)}`);
  }

  console.log('Listo. Escucha la carpeta audios/');
}

// paso 5a: si un paso falla, los archivos anteriores se conservan y el
// programa termina con codigo 1 mostrando un mensaje entendible.
if (entornoCargado) {
  main().catch((error) => {
    console.error(explicarError(error));
    process.exitCode = 1;
  });
} else {
  process.exitCode = 1;
}
