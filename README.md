# versos-ia

Programa de consola para un estudio de videojuegos: recibe una **situación**, un **mundo** y **tres sentimientos**, guarda ese mundo en un archivo JSON, pide a un modelo de lenguaje un verso literario inspirado en él y convierte ese verso en un audio narrado con un modelo de voz.

```
Terminal (situación, mundo y 3 sentimientos)
        │ process.argv
        ▼
data/mundo_<id>.json          (objeto JSON)
        │ se lee el JSON guardado
        ▼
API de TEXTO (fetch)  ───►  versos/mundo_<id>.txt
        │ se envía el verso
        ▼
API de VOZ (fetch)    ───►  audios/mundo_<id>.wav
```

## Requisitos

- Node.js 20.12 o superior (`node -v`). Probado con Node 24.
- npm y Git.
- Cuenta gratuita en el servicio de texto y en el de voz que elijas.
- Un reproductor que abra archivos `.wav`.

## Instalación

```bash
git clone <url-del-repositorio> versos-ia
cd versos-ia
npm install
cp .env.example .env
```

Después abre `.env` y escribe tus claves reales. El archivo `.env` está en `.gitignore` y **nunca** se sube al repositorio.

## Configuración del `.env`

```env
TEXTO_API_KEY=tu_clave_del_modelo_de_texto
TEXTO_URL=https://api.groq.com/openai/v1/chat/completions
TEXTO_MODELO=openai/gpt-oss-20b

VOZ_API_KEY=tu_clave_del_modelo_de_voz
VOZ_URL=https://api.groq.com/openai/v1/audio/speech
VOZ_MODELO=canopylabs/orpheus-v1-english
VOZ_NOMBRE=hannah
VERSO_IDIOMA=English
```

El programa soporta estas combinaciones de la guía del taller:

| Servicio | Variables |
| --- | --- |
| **Groq** (texto) | `TEXTO_URL=https://api.groq.com/openai/v1/chat/completions`, `TEXTO_MODELO=openai/gpt-oss-20b` |
| **NVIDIA** (texto) | `TEXTO_URL=https://integrate.api.nvidia.com/v1/chat/completions`, `TEXTO_MODELO=openai/gpt-oss-20b` |
| **Pollinations** (texto, sin clave) | `TEXTO_URL=https://text.pollinations.ai/openai`, `TEXTO_MODELO=openai`, `TEXTO_API_KEY=` |
| **Groq Orpheus** (voz, solo inglés) | `VOZ_URL=https://api.groq.com/openai/v1/audio/speech`, `VOZ_MODELO=canopylabs/orpheus-v1-english`, `VERSO_IDIOMA=English` |
| **Cloudflare Aura-2** (voz en español) | `VOZ_URL=https://api.cloudflare.com/client/v4/accounts/TU_ACCOUNT_ID/ai/run/@cf/deepgram/aura-2-es`, `VOZ_MODELO=@cf/deepgram/aura-2-es`, `VERSO_IDIOMA=español` |

- `VERSO_IDIOMA` debe coincidir con el idioma de la voz: el modelo de texto escribe en ese idioma y la voz lo lee.
- Con Cloudflare, `VOZ_MODELO` debe ser `@cf/deepgram/aura-2-es`; eso le indica al programa que use el cuerpo de Cloudflare (`text`, `speaker`, `encoding`, `container`).
- El modelo de voz de Groq admite máximo 200 caracteres por petición; por eso el mensaje de sistema pide un verso de máximo 180.

Enlaces de los servicios:

- Groq — claves: <https://console.groq.com/keys> · modelos: <https://console.groq.com/docs/models> · límites: <https://console.groq.com/docs/rate-limits>
- Groq Orpheus (texto a voz): <https://console.groq.com/docs/text-to-speech>
- NVIDIA — modelo: <https://build.nvidia.com/openai/gpt-oss-20b>
- Pollinations: <https://text.pollinations.ai>
- Cloudflare Aura-2 en español: <https://developers.cloudflare.com/workers-ai/models/aura-2-es/>
- Cloudflare — cómo usar la API REST: <https://developers.cloudflare.com/workers-ai/get-started/rest-api/>
- Cloudflare — dónde está el Account ID: <https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/>

## Uso

Las comillas en la situación y en el mundo son obligatorias: sin ellas, cada palabra llegaría como un argumento distinto. El doble guion después de `start` es lo que permite pasar argumentos a `node`.

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

Salida esperada:

```
Paso 1: mundo guardado en data/mundo_<id>.json
Paso 2: verso guardado en versos/mundo_<id>.txt
Paso 3: audio guardado en audios/mundo_<id>.wav
Listo. Escucha la carpeta audios/
```

Si ejecutas el mismo comando otra vez, el programa **no llama a ninguna API** y reutiliza los archivos:

```
Paso 1: mundo guardado en data/mundo_<id>.json
Paso 2: el verso ya existía, no se llamó al modelo de texto.
Paso 3: el audio ya existía, no se llamó al modelo de voz.
Listo. Escucha la carpeta audios/
```

### JSON generado

```json
{
  "id": "62ed257a",
  "situacion": "Una tormenta eléctrica amenaza la ciudad flotante",
  "mundo": "Aerópolis, un archipiélago de islas que flotan sobre las nubes",
  "sentimientos": ["nostalgia", "miedo", "esperanza"],
  "creadoEn": "2026-12-01T18:01:23.841Z"
}
```

El `id` son los 8 primeros caracteres del hash (`object-hash`) de `{ situacion, mundo, sentimientos }`. `creadoEn` queda fuera del hash para que el mismo comando produzca siempre el mismo id y pueda reutilizar sus archivos.

## Estructura

```
versos-ia/
├── src/
│   ├── index.js     # orquesta los pasos 1 a 3 y traduce los errores
│   ├── mundo.js     # valida los argumentos, crea el objeto y guarda/lee el JSON
│   ├── verso.js     # consulta el modelo de texto y guarda el .txt
│   └── voz.js       # consulta el modelo de voz y guarda el .wav
├── data/            # JSON de cada mundo (se crea solo, no va a Git)
├── versos/          # versos en .txt (se crea solo, no va a Git)
├── audios/          # audios .wav (se crea solo, no va a Git)
├── evidencias/      # capturas y salidas de las pruebas
├── .env             # claves reales (NO va a Git)
├── .env.example     # plantilla sin claves (sí va a Git)
├── .gitignore
├── package.json
├── PROMPT.md
└── README.md
```

## Manejo de errores

Cada error se explica en español, sin mostrar detalles técnicos, y el programa termina con `process.exitCode = 1`. Los pasos ya completados se conservan: si falla la voz, el JSON y el `.txt` siguen en disco y la siguiente ejecución continúa desde ese punto.

| Situación | Estado / error | Mensaje |
| --- | --- | --- |
| Clave inválida o sin permisos | 401 o 403 | La API key no es válida o no tiene permisos. Revisa tu archivo .env. |
| Límite de uso | 402 o 429 | Superaste el límite gratuito. Espera N segundo(s)… (`retry-after`) |
| Modelo, voz o URL incorrectos | 404 o 410 | El modelo o la URL no existen. Revisa tu configuración… |
| Petición rechazada | 400 | El servicio rechazó la petición. Revisa el modelo, la voz o… |
| Sin conexión o URL mal escrita | `TypeError` | No se pudo conectar. Revisa tu internet o la URL… |
| Tiempo de espera agotado | `TimeoutError` | El servicio tardó demasiado en responder… |

Pruebas de error realizadas (salidas reales en `evidencias/`): `error_401.txt`, `error_404.txt`, `error_429.txt`, `error_400.txt`, `error_conexion.txt`, `error_wav.txt`.

## Ahorro de cuota

- Antes del paso 2 se comprueba `fs.existsSync(versos/mundo_<id>.txt)`: si existe, no se llama al modelo de texto.
- Antes del paso 3 se comprueba `fs.existsSync(audios/mundo_<id>.wav)`: si existe, no se llama al modelo de voz.
- El audio se escribe con `fs.writeFileSync(ruta, bytes)` **sin** `'utf8'` y se valida que empiece por `RIFF`.

## `npm publish --dry-run` y el experimento con `.gitignore`

Con el `.gitignore` normal, la lista del paquete **no** incluye `.env`, `data/`, `versos/` ni `audios/` (npm usa el `.gitignore` como respaldo cuando no hay `.npmignore`).

Experimento obligatorio: al renombrar `.gitignore` a `.gitignore.off` y repetir `npm publish --dry-run`, **sí aparecen** `.env`, `data/`, `versos/` y `audios/` en el tarball, porque npm deja de tener una lista de exclusión. Publicar así expondría las claves reales del `.env` y los archivos generados. Después se restauró el nombre del archivo.

Evidencias: `evidencias/publish_dry_run_con_gitignore.txt` y `evidencias/publish_dry_run_sin_gitignore.txt`.

## Preguntas de reflexión

**¿Por qué el id se calcula sin la fecha? ¿Qué pasaría si la incluyeras?**
Porque el id debe depender solo de los datos del mundo. Si incluyera `creadoEn`, el mismo comando generaría un id distinto en cada ejecución, se crearían archivos nuevos cada vez y el programa nunca reutilizaría el verso ni el audio, gastando cuota sin necesidad.

**¿Por qué el idioma del verso debe coincidir con el idioma de la voz? Si puedes, haz la prueba y describe lo que escuchas.**
El modelo de voz pronuncia con las reglas fonéticas de su idioma. Un verso en español leído por una voz inglesa suena con acento fuerte y palabras ininteligibles (por ejemplo, "Aerópolis" o "relámpago" se deforman); lo mismo ocurre al contrario.

**¿Qué diferencia hay entre una respuesta JSON de texto y una respuesta con los bytes de un audio? ¿Qué es base64?**
El JSON es texto estructurado y se lee con `respuesta.json()` y `datos.choices[0].message.content`. El audio son bytes binarios que se obtienen con `respuesta.arrayBuffer()` y se guardan con `Buffer` sin codificación. Base64 es una forma de representar bytes usando solo caracteres imprimibles; se usa cuando el audio viaja dentro de un JSON (`Buffer.from(textoBase64, 'base64')`) y ocupa alrededor de un 33 % más.

**¿Qué pasaría si guardas el audio con `'utf-8'`? ¿Por qué?**
El archivo quedaría dañado: `'utf-8'` intenta interpretar los bytes binarios como texto y reemplaza o altera los que no son válidos. El WAV perdería su cabecera y no se reproduciría (o sonaría como ruido). Hay que escribir el `Buffer` tal cual.

**¿Qué pasos consumen cuota gratuita y cómo evitaste repetirlos?**
Consumen cuota el paso 2 (modelo de texto) y el paso 3 (modelo de voz). Se evitan con `fs.existsSync`: si el `.txt` existe no se llama al modelo de texto y si el `.wav` existe no se llama al modelo de voz. Por eso el id debe ser reproducible y no incluir la fecha.

**Si usaste IA: ¿qué fue lo más difícil de pedirle y qué parte tuviste que corregir tú?**
Lo más difícil fue lograr que se limitara a las herramientas vistas en clase y que no agregara librerías. Hubo que corregir la detección de Cloudflare (además de la URL se usa `VOZ_MODELO=@cf/...`) y las rutas de Windows, que se mostraban con `\` en lugar de `/`.

## Evidencias

La carpeta `evidencias/` contiene las salidas reales de las pruebas y el resultado de los dos `npm publish --dry-run`. Las capturas de pantalla de la ejecución completa, del explorador de archivos y de la reproducción de los audios se agregan desde el equipo donde están configuradas las claves, porque las claves no se comparten.

## Autor y licencia

Juan Gallego — MIT.
