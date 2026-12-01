// verso.js
// Consulta a un modelo de lenguaje compatible con OpenAI (Groq, NVIDIA o
// Pollinations) para que escriba un verso corto sobre el mundo y lo guarda.

const fs = require('node:fs');
const path = require('node:path');

// Carpeta de versos armada desde la ubicacion de este archivo.
const RUTA_VERSOS = path.join(__dirname, '..', 'versos');

// paso 2b: leer y revisar la configuracion del modelo de texto.
function leerConfiguracion() {
  const url = process.env.TEXTO_URL;
  const modelo = process.env.TEXTO_MODELO;
  const clave = process.env.TEXTO_API_KEY;
  const idioma = process.env.VERSO_IDIOMA || 'español';

  if (!url || !modelo) {
    throw new Error('Falta TEXTO_URL o TEXTO_MODELO en tu archivo .env. Revisa .env.example.');
  }

  // Pollinations funciona sin clave; los otros servicios si la necesitan.
  const sinClave = url.includes('pollinations');
  if (!sinClave && (!clave || clave.startsWith('pega_aqui'))) {
    throw new Error('Falta TEXTO_API_KEY en tu archivo .env. Escribe la clave del servicio de texto.');
  }

  return { url, modelo, clave, idioma };
}

// paso 2c: mensaje de sistema que pide un unico verso literario.
function mensajeDeSistema(idioma) {
  return [
    'Eres un poeta que escribe versos para las pantallas de carga de un videojuego.',
    `Responde únicamente con un verso literario de 2 a 4 líneas, en ${idioma}.`,
    'Requisitos:',
    '- Que sea poesía, no una explicación ni un cuento.',
    '- Máximo 180 caracteres en total, contando espacios y saltos de línea.',
    '- Que evoque la situación y el mundo con imágenes y metáforas.',
    '- Que exprese los 3 sentimientos con imágenes; no los enumeres como una lista.',
    '- Sin título, sin markdown, sin comillas, sin corchetes, sin emojis y sin notas aclaratorias.',
  ].join('\n');
}

// paso 2d: llamar al modelo de texto y devolver el verso limpio.
async function escribirVerso(mundo) {
  const { url, modelo, clave, idioma } = leerConfiguracion();

  const cabeceras = { 'Content-Type': 'application/json' };
  if (clave) cabeceras.Authorization = `Bearer ${clave}`;

  const respuesta = await fetch(url, {
    method: 'POST',
    headers: cabeceras,
    body: JSON.stringify({
      model: modelo,
      messages: [
        { role: 'system', content: mensajeDeSistema(idioma) },
        { role: 'user', content: JSON.stringify(mundo) },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  // paso 2e: revisar que la respuesta sea correcta.
  if (!respuesta.ok) {
    const error = new Error(`El modelo de texto respondió con el estado ${respuesta.status}.`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    throw error;
  }

  const datos = await respuesta.json();
  let verso = (datos?.choices?.[0]?.message?.content ?? '').trim();

  if (verso.length === 0) {
    throw new Error('El modelo de texto devolvió una respuesta vacía. Ejecuta el programa de nuevo.');
  }

  // paso 2f: recortar si supera los 200 caracteres que admite la voz.
  if (verso.length > 200) {
    const corte = verso.lastIndexOf('\n', 200);
    verso = corte > 0 ? verso.slice(0, corte) : verso.slice(0, 200);
    verso = verso.trim();
    console.warn(`Aviso: el verso superaba los 200 caracteres y se recortó a ${verso.length}.`);
  }

  return verso;
}

// paso 2g: rutas y archivo de texto del verso.
function rutaVerso(id) {
  return path.join(RUTA_VERSOS, `mundo_${id}.txt`);
}

function guardarVerso(id, verso) {
  fs.mkdirSync(RUTA_VERSOS, { recursive: true });
  const ruta = rutaVerso(id);
  fs.writeFileSync(ruta, verso, 'utf8');
  return ruta;
}

function leerVerso(ruta) {
  return fs.readFileSync(ruta, 'utf8').trim();
}

module.exports = {
  escribirVerso,
  guardarVerso,
  leerVerso,
  rutaVerso,
};
