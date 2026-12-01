# PROMPT.md — Cómo construí versos-ia

## A. Declaración

**Usé IA: sí.**

Usé un agente de IA para escribir la primera versión del código y para revisar los errores durante las pruebas. Después leí el código, lo ejecuté paso por paso y corregí lo que no cumplía el taller (ver secciones E y G).

## B. Herramienta y modelo

- Herramienta: **Freebuff**, agente de IA que se usa desde la consola.
- Modelo: **DeepSeek V4.1 Flash Efficient**.
- Fecha de la sesión: 1 de diciembre de 2026.

## C. Prompt inicial completo

El punto de partida fue la plantilla del taller, completada con los servicios elegidos (Groq para texto y voz). Este es el prompt inicial, literal:

```
Actúa como un instructor de Node.js para principiantes del SENA.
Quiero construir un programa de consola llamado "versos-ia".

CONTEXTO: solo conozco estos temas: process.argv, módulos con require,
el módulo nativo fs (writeFileSync, readFileSync, existsSync, mkdirSync),
path, npm (init, install, scripts), el paquete object-hash, variables de
entorno con .env y process.loadEnvFile, async/await con try/catch y el
fetch nativo de Node.

OBJETIVO:
1. Recibir por parámetros una situación, un mundo y 3 sentimientos, y
   guardarlos en un objeto JSON en data/mundo_<id>.json.
2. Leer ese JSON y enviarlo con fetch a la API de un modelo de lenguaje para
   que escriba un verso literario corto (máximo 200 caracteres). Guardarlo en
   versos/mundo_<id>.txt.
3. Enviar ese verso con fetch a la API de un modelo de texto a voz y guardar
   el audio (bytes) en audios/mundo_<id>.wav.

RESTRICCIONES:
- No uses dotenv, axios, SDK de proveedores, librerías de audio, readline,
  commander ni frameworks.
- Código simple, con comentarios en español numerados ("paso 1", "paso 2"...).
- Las API keys se leen del archivo .env y nunca se escriben en el código.
- Si el .txt o el audio ya existen, no vuelvas a llamar a las APIs.
- Divide el código en src/index.js, src/mundo.js, src/verso.js y src/voz.js.

SERVICIOS: texto con Groq (modelo openai/gpt-oss-20b, URL
https://api.groq.com/openai/v1/chat/completions). Voz con Groq Orpheus
(modelo canopylabs/orpheus-v1-english, URL
https://api.groq.com/openai/v1/audio/speech, voz hannah, respuesta wav,
máximo 200 caracteres, idioma English). También quiero que funcione con
Cloudflare Aura-2 en español si cambio las variables del .env.

FORMA DE RESPONDER: dame un archivo a la vez, explica cada bloque en 2 líneas
y no uses nada que no esté en el CONTEXTO.
```

Además se le pasó el enunciado completo del taller como contexto.

## D. Prompts siguientes (iteraciones)

**Iteración 1.** Le pedí que `mundo.js` validara cantidad de argumentos, cadenas vacías y sentimientos repetidos sin distinguir mayúsculas, y que el id no incluyera `creadoEn`.
La IA respondió con `crearMundo`, `guardarMundo`, `leerMundo` y `rutaMundo`. Revisé que dos ejecuciones del mismo comando dieran `62ed257a` las dos veces y que el JSON tuviera los cinco campos. Funcionó sin cambios.

**Iteración 2.** Le pedí el mensaje de sistema del modelo de texto y la validación de la respuesta (vacía y mayor de 200 caracteres).
La IA propuso un mensaje con las seis condiciones del taller y un recorte con `lastIndexOf('\n', 200)` que cae en `slice(0, 200)` si no hay salto de línea. Lo probé con Pollinations (sin clave) y el verso llegó en español, en tres líneas y con los tres sentimientos sugeridos. No tuve que modificarlo.

**Iteración 3.** Le pedí soportar dos servicios de voz con el mismo archivo `voz.js`: Groq (bytes directos) y Cloudflare (JSON con base64).
La IA hizo la detección mirando si la URL contiene `cloudflare.com` y convirtió los bytes con `arrayBuffer` y `Buffer.from(base64, 'base64')`. La primera versión falló en una prueba (ver G) y la corregí para que también reconociera `VOZ_MODELO=@cf/...`.

**Iteración 4.** Le pedí centralizar los mensajes de error en `index.js` y usar el encabezado `retry-after` en los límites de uso.
La IA agregó `explicarError`, que traduce 401/403, 402/429, 404/410, 400, `TimeoutError` y `TypeError`. La probé provocando cada error y los mensajes salieron en español, con código de salida 1, sin mostrar las claves.

## E. Cambios que hice sobre lo que entregó la IA

1. **Detección del servicio de voz.** La IA solo miraba si la URL contenía `cloudflare.com`; con una URL de prueba sin esa palabra usaba el cuerpo de Groq y la petición fallaba con 400. La cambié a `url.includes('cloudflare.com') || modelo.startsWith('@cf/')` para que el modelo de Cloudflare también sirva de pista.
2. **Rutas en consola.** `path.relative` devolvía `data\mundo_x.json` en Windows. Agregué `rutaVisible`, que convierte el separador con `split(path.sep).join('/')`, para que la salida coincida con el ejemplo del taller.
3. **Responsabilidades de los módulos.** La primera versión escribía el `.txt` desde `index.js`. Lo moví a `guardarVerso` en `verso.js` y el audio a `guardarAudio` en `voz.js`, para que `index.js` solo orqueste y `fs` quede donde corresponde.
4. **Claves de ejemplo.** Detecté que el `.env.example` se podía copiar sin editar; agregué una validación que reconoce el texto `pega_aqui` y avisa que falta la clave real antes de llamar a la API.

## F. Una línea que no entendía

```js
const id = objectHash({ situacion, mundo, sentimientos }).slice(0, 8);
```

La explico con mis palabras: `objectHash` recibe un objeto y devuelve un texto largo (un hash) que siempre es igual para los mismos datos; `slice(0, 8)` toma solo los primeros 8 caracteres para que el id sea corto y se pueda usar en el nombre del archivo. No se le pasa `creadoEn` porque la fecha cambia en cada ejecución.

## G. Un error y cómo lo resolví

Al probar la variante de Cloudflare contra un servidor local, el programa respondió:

```
El modelo de voz respondió con el estado 400.
```

La causa era mía: `voz.js` decidía el formato del cuerpo mirando solo la URL. Como la URL de prueba no decía `cloudflare.com`, envió `model`/`input`/`voice` en lugar de `text`/`speaker`, y el servidor rechazó la petición. Lo resolví ampliando la detección con `VOZ_MODELO.startsWith('@cf/')` y volví a ejecutar: el audio se guardó con marca `RIFF` y 44.144 bytes. También comprobé que el mensaje de error 400 que ve el usuario es el explicativo, no el técnico.
