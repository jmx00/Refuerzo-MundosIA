# Evidencias

Salidas de terminal capturadas durante las pruebas del programa. No contienen claves.

| Archivo | Qué demuestra |
| --- | --- |
| `error_401.txt` | Clave inválida contra Groq: mensaje "La API key no es válida..." y código 1. |
| `error_404.txt` | URL inexistente contra Groq: "El modelo o la URL no existen...". |
| `error_429.txt` | Límite de uso con `retry-after: 7`: "Superaste el límite gratuito. Espera 7 segundo(s)...". |
| `error_400.txt` | Petición rechazada por el servicio de voz: mensaje sobre modelo, voz o 200 caracteres. |
| `error_conexion.txt` | URL sin servidor: "No se pudo conectar. Revisa tu internet o la URL...". |
| `error_wav.txt` | Respuesta que no es audio: "no es un WAV válido (no empieza por RIFF)". |
| `publish_dry_run_con_gitignore.txt` | `npm publish --dry-run` normal: el tarball no incluye `.env`, `data/`, `versos/` ni `audios/`. |
| `publish_dry_run_sin_gitignore.txt` | El mismo comando con `.gitignore` renombrado: **sí** aparece `.env` en el paquete. |
| `git_ls_files.txt` | Archivos versionados: `.env` no está en Git. |

Los errores 401, 404 y de conexión se provocaron contra los servicios reales. Los casos 429, 400 y WAV inválido se provocaron contra un servidor local que imita las respuestas de la API, porque en este equipo no hay claves configuradas. El camino completo (texto real con Pollinations, guardado del `.txt`, generación de un WAV válido de 44.144 bytes y reutilización en la segunda ejecución) se verificó por consola, pero no se guardó como captura.

## Capturas pendientes (se hacen en el equipo con las claves reales)

1. Ejecución completa de **dos mundos distintos** (comando y salida).
2. Archivos generados de cada mundo: JSON, `.txt` y audio (tamaño y duración).
3. Segunda ejecución del mismo comando mostrando la reutilización.
4. Tres errores provocados con su mensaje.
5. Los dos `npm publish --dry-run` (ya están las salidas en texto).
6. `git ls-files` mostrando que `.env` no está versionado.
7. Los dos audios `.wav` copiados a esta carpeta.
