// versos-ia
// paso 0: cargar las variables del archivo .env y los modulos del programa
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
  console.error('No se encontro el archivo .env. Copia .env.example como .env y escribe tus claves.');
  process.exitCode = 1;
}

async function main() {
  // paso 1: validar argumentos y guardar el mundo en JSON
  // paso 2: leer el JSON y pedir el verso al modelo de texto
  // paso 3: leer el verso y pedir el audio al modelo de voz
  console.log('versos-ia: proyecto base listo.');
}

main();
