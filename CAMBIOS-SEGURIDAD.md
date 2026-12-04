# Cambios de seguridad — Open Generative AI (antes Open-Higgsfield-AI), copia de KendallSolis

**Revisión:** 2026-12-03, sobre el commit `239a698` de `Anil-matcha/Open-Generative-AI`.
**Riesgo antes de limpiar:** medio. **No es malicioso.** El detalle está en `REVISION.md`, sección 13, hallazgos 13-1 a 13-9.
**Rama:** `limpio`. No se hizo push.

## Cambios hechos (un commit por cambio)

| Commit | Hallazgo | Qué cambió | Archivo | Qué pasa con la app |
|---|---|---|---|---|
| `8565a52` | 13-3 | La cookie con la clave de muapi pasa de durar 1 año a ser de sesión, `SameSite=Strict` y `Secure` bajo https. Sigue también en `localStorage`, porque la app la necesita para funcionar. | `components/StandaloneShell.js` | Las páginas «Agents» de la versión web funcionan igual mientras la sesión esté abierta. Al cerrar el navegador hay que abrir la app otra vez, y la cookie se vuelve a crear sola desde `localStorage`. |
| `219be18` | 13-7 | Se quita el banner de publicidad de vadoo.tv. | `components/StandaloneShell.js` | Nada; solo deja de aparecer el anuncio. |
| `6e54d7f` | 13-8 | La ventana de Electron solo abre en el navegador enlaces `https:`. Antes abría cualquier esquema (`file:`, `ms-settings:`, etc.). | `electron/main.js` | Los enlaces `http:` o de otro tipo se ignoran (quedan en el registro). |
| `6af6d25` | 13-1 | Next.js sube de 15.5.15 (3 fallos críticos) a 15.5.29. El lockfile se regeneró con `--package-lock-only --ignore-scripts`. | `package.json`, `package-lock.json` | Afecta solo a la versión web/Docker; el `.exe` no lleva Next. |
| `72c658a` | 13-1 | El puerto de Docker escucha solo en `127.0.0.1:3001`. | `docker-compose.yml` | La versión web solo se abre desde la misma PC. |

## Pendiente: necesita el OK directo del usuario

La protección automática de Claude Code bloqueó ejecutar código del repo (`vite build`), porque el permiso llegó a través de otra sesión y no directamente del usuario. Por eso todavía falta:

1. **Subir Electron 33 → 45.6.1** (hallazgo 13-4). La 33 ya no recibe parches de seguridad. El cambio está preparado (`"electron": "^45.6.1"` y el lockfile), pero se deshizo hasta poder comprobar que compila y arranca. Si no arranca, se queda la 33 y se anota aquí.
2. **Armar el `.exe` desde esta copia**: `npm ci --ignore-scripts`, `vite build` y `electron-builder --win`. Después se pasa Defender y se guarda en `instaladores\13-open-generative-ai\desde-copia-limpia\`.
3. **Probar que arranca**: abrir el `.exe` armado unos segundos y cerrarlo.

Lo que ya está hecho para preparar el build:
- Se bajaron los 3 submódulos en los commits que fija el repo (`ebc0ce7`, `3e21ebc` y `c65ce89`). Ninguno tiene scripts de instalación, y no van dentro del `.exe`: `electron-builder` solo empaqueta `dist/` y `electron/`.
- Se corrió `npm ci --ignore-scripts`, que instaló 1.016 paquetes sin ejecutar ningún script.
- `build/local-ai/` solo tiene un README, sin binarios.

## Lo que queda igual (y por qué)

- **13-2: todo pasa por muapi.ai.** Sin ese servicio la app no genera nada, salvo el modo local. No subas fotos privadas ni de clientes.
- **13-5: modo local (`sd-cli` bajado de GitHub sin comprobar el hash).** Se deja **apagado**: no lo actives. Si alguna vez lo necesitas, baja `sd-cli` a mano desde los releases de `leejet/stable-diffusion.cpp`, compara su SHA256 y apunta a él con la variable `OPEN_GENERATIVE_AI_SD_CLI` (`electron/lib/localInference.js:39,49`).
- **13-6: Wan2GP.** No lo configures si no lo usas.
- **13-9: «sin filtros de contenido».** Úsala solo para contenido que firmarías con tu nombre.
- **13-4: firma.** El `.exe` que armemos tampoco tendrá firma digital (no hay certificado). Windows mostrará el aviso de SmartScreen.
