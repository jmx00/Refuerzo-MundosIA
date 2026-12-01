// voz.js
// Envia el verso a un modelo de texto a voz (Groq Orpheus o Cloudflare
// Aura-2), recibe los bytes del audio y los guarda como .wav.

const fs = require('node:fs');
const path = require('node:path');

// Carpeta de audios armada desde la ubicacion de este archivo.
const RUTA_AUDIOS = path.join(__dirname, '..', 'audios');

// paso 3b: leer y revisar la configuracion del modelo de voz.
function leerConfiguracion() {
  const url = process.env.VOZ_URL;
  const clave = process.env.VOZ_API_KEY;
  const nombre = process.env.VOZ_NOMBRE || 'hannah';
  const modelo = process.env.VOZ_MODELO || '';

  if (!url) {
    throw new Error('Falta VOZ_URL en tu archivo .env. Revisa .env.example.');
  }
  if (!clave || clave.startsWith('pega_aqui')) {
    throw new Error('Falta VOZ_API_KEY en tu archivo .env. Escribe la clave del servicio de voz.');
  }

  // Cloudflare no recibe el modelo en el cuerpo: ya viene dentro de la URL.
  const esCloudflare = url.includes('cloudflare.com') || modelo.startsWith('@cf/');
  if (!esCloudflare && !modelo) {
    throw new Error('Falta VOZ_MODELO en tu archivo .env. Revisa .env.example.');
  }

  return { url, clave, nombre, modelo, esCloudflare };
}

// paso 3c: enviar el verso y devolver los bytes del audio.
async function generarVoz(verso) {
  const { url, clave, nombre, modelo, esCloudflare } = leerConfiguracion();

  if (verso.length > 200) {
    throw new Error('El verso supera los 200 caracteres que admite el modelo de voz.');
  }

  // Cada servicio espera nombres de campo distintos.
  const cuerpo = esCloudflare
    ? { text: verso, speaker: nombre, encoding: 'linear16', container: 'wav' }
    : { model: modelo, input: verso, voice: nombre, response_format: 'wav' };

  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clave}`,
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000),
  });

  // paso 3d: revisar que la respuesta sea correcta.
  if (!respuesta.ok) {
    const error = new Error(`El modelo de voz respondió con el estado ${respuesta.status}.`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    throw error;
  }

  // paso 3e: obtener los bytes. Normalmente llegan como audio; si llega un
  // JSON, el audio viene como texto en base64 dentro de ese JSON.
  const tipo = respuesta.headers.get('content-type') || '';
  let bytes;

  if (tipo.includes('application/json')) {
    const datos = await respuesta.json();
    const base64 = datos?.result?.audio || datos?.audio;
    if (!base64) {
      throw new Error('El servicio de voz devolvió un JSON sin el audio en base64.');
    }
    bytes = Buffer.from(base64, 'base64');
  } else {
    bytes = Buffer.from(await respuesta.arrayBuffer());
  }

  // paso 3f: validar que sea un audio WAV real y no un mensaje de error.
  if (bytes.length === 0) {
    throw new Error('El servicio de voz devolvió un audio vacío.');
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error('La respuesta del servicio de voz no es un WAV válido (no empieza por RIFF).');
  }

  return bytes;
}

// paso 3g: rutas y archivo del audio.
function rutaAudio(id) {
  return path.join(RUTA_AUDIOS, `mundo_${id}.wav`);
}

function guardarAudio(id, bytes) {
  fs.mkdirSync(RUTA_AUDIOS, { recursive: true });
  const ruta = rutaAudio(id);
  // Los bytes se escriben tal cual, sin 'utf8': el archivo es binario.
  fs.writeFileSync(ruta, bytes);
  return ruta;
}

module.exports = {
  generarVoz,
  guardarAudio,
  rutaAudio,
};
