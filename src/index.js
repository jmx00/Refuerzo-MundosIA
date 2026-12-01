// versos-ia
// paso 0: cargar las variables del archivo .env y los modulos del programa
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  console.error('No se encontró el archivo .env. Copia .env.example como .env y escribe tus claves.');
  process.exitCode = 1;
}

const { USO, crearMundo, guardarMundo } = require('./mundo');

const RAIZ = path.join(__dirname, '..');

// Muestra una ruta relativa siempre con barras normales (data/mundo_x.json).
function rutaVisible(ruta) {
  return path.relative(RAIZ, ruta).split(path.sep).join('/');
}

// paso 1: validar los argumentos y guardar el mundo en data/
async function main() {
  const mundo = crearMundo(process.argv.slice(2));
  const rutaJson = guardarMundo(mundo);
  console.log(`Paso 1: mundo guardado en ${rutaVisible(rutaJson)}`);
}

// paso 5a: mostrar los errores en espanol y terminar con codigo 1.
main().catch((error) => {
  console.error(error.message);
  if (error.uso) console.error(USO);
  process.exitCode = 1;
});
