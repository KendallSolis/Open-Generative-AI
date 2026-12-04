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
| `64db66c` | 13-4 | Electron sube de 33.4.11 (sin soporte, 12 fallos altos) a **45.6.1**. | `package.json`, `package-lock.json` | Ninguno visible. La app arranca y muestra su ventana. |
| `bdf3941` | nuevo | El `.exe` ya no empaqueta los `node_modules` de producción (Next, React, etc., unos 22.000 archivos), que la app de escritorio no carga: solo usa `dist/` y `electron/`. El instalador pasa de 193 MB a 114 MB. | `package.json` (`build.files`) | Nada. Se probó que arranca. |
| `2c0ce66` | 13-10 | Se activan los fuses de Electron con `@electron/fuses` 2.1.3 (paquete oficial de Electron, versión fija) en `afterPack.js`: `RunAsNode` y `EnableNodeCliInspectArguments` **apagados**; `EnableEmbeddedAsarIntegrityValidation` y `OnlyLoadAppFromAsar` **encendidos**. `electron-builder` 25 no trae la opción `electronFuses`. | `afterPack.js`, `package.json`, `package-lock.json` | Nada visible. La app arranca. Con `ELECTRON_RUN_AS_NODE=1` ya no funciona como Node: abre la app normal. Ningún fuse rompió la app. |

## `.exe` armado desde esta copia

| Dato | Valor |
|---|---|
| Archivo | `instaladores\13-open-generative-ai\desde-copia-limpia\Open Generative AI Setup 2.1.0.exe` (113,9 MB) |
| SHA256 | `03B5ECEA459949A54BD82F08E7BA1AA5C84E6B58187B24A7A8C18A3A1E4A1ACB` (reemplaza al build anterior sin fuses, `6037F2C1…4DE8`) |
| Commit | `2c0ce66` (rama `limpio`) |
| Fuses (leídos del `.exe`) | `RunAsNode` OFF · `EnableNodeCliInspectArguments` OFF · `EnableEmbeddedAsarIntegrityValidation` ON · `OnlyLoadAppFromAsar` ON |
| Firma | **Sin firma** (no hay certificado): Windows mostrará el aviso de SmartScreen. |
| Defender | Sin amenazas. |

Cómo se armó (2026-12-03, con autorización directa del usuario):
1. Se bajaron los 3 submódulos en los commits que fija el repo (`ebc0ce7`, `3e21ebc` y `c65ce89`). Ninguno tiene scripts de instalación.
2. `npm ci --ignore-scripts`: instaló 1.016 paquetes sin ejecutar ningún script.
3. `vite build` y `electron-builder --win --publish never`. Electron 45.6.1 y NSIS se bajaron de GitHub (`electron/electron` y `electron-userland/electron-builder-binaries`).
4. Prueba de arranque: se abrió `release\win-unpacked\Open Generative AI.exe` con `--user-data-dir` en una carpeta temporal, de modo que no escribió en `%APPDATA%`. A los 12 segundos tenía la ventana abierta con su título, y se cerró.

**Lo que todavía trae el `.exe` y la app no usa:** unos 176 archivos de código fuente de los paquetes locales del workspace (`studio`, `workflow-builder`, `ai-agent` y `design-agent`). Los tres últimos vienen de los submódulos, que **no se revisaron en la fase 1**. `electron-builder` los copia aunque se excluyan en `files`, pero ni `electron/main.js` ni `dist/` los cargan. Para quitarlos del todo habría que separar el `package.json` de la app de escritorio. `build/local-ai/` solo tiene un README, sin binarios. El `app-update.yml` lo genera `electron-builder`, pero el código no tiene actualizador automático.

## Lo que queda igual (y por qué)

- **13-2: todo pasa por muapi.ai.** Sin ese servicio la app no genera nada, salvo el modo local. No subas fotos privadas ni de clientes.
- **13-5: modo local (`sd-cli` bajado de GitHub sin comprobar el hash).** Se deja **apagado**: no lo actives. Si alguna vez lo necesitas, baja `sd-cli` a mano desde los releases de `leejet/stable-diffusion.cpp`, compara su SHA256 y apunta a él con la variable `OPEN_GENERATIVE_AI_SD_CLI` (`electron/lib/localInference.js:39,49`).
- **13-6: Wan2GP.** No lo configures si no lo usas.
- **13-9: «sin filtros de contenido».** Úsala solo para contenido que firmarías con tu nombre.
- **13-4: firma.** El `.exe` armado aquí tampoco tiene firma digital (no hay certificado). La diferencia con el oficial es que este sí sale de un código revisado y su SHA256 está anotado arriba.

## Análisis estático con REA 7.0.0 (2026-12-03)

Se corrió REA solo en modo lectura (`audit-release-exposure` y `extract-artifact`), sin ejecutar la app, sobre `release\win-unpacked`, que es el contenido del `.exe` armado aquí.

- **Dominios del paquete:** coinciden con la lista de la fase 1:
  - muapi.ai (api, cdn)
  - d3adwkbyhxyrtq.cloudfront.net, samplelib.com, static.aiquickdraw.com y storage.googleapis.com (imágenes de ejemplo de los modelos)
  - huggingface.co y api.github.com (modo local)
  - platform.minimax.io

  Solo hay 2 nuevos, `wavespeed.ai` (un enlace) e `images.unsplash.com` (una imagen de ejemplo). Los dos están en `workflow-builder`, que la app no carga.
- **Telemetría escondida:** no hay. Se buscaron PostHog, Sentry, Mixpanel, Amplitude, Segment, Google Analytics/GTM, Plausible, Umami, Datadog, Clarity y Hotjar; solo aparecieron falsos positivos.
- **Binarios dentro del paquete:** ninguno (ni `.exe`, `.dll`, `.node`, `.wasm` ni `.so`).
- **Fuses de Electron (hallazgo nuevo 13-10, ya aplicado en `2c0ce66`):** en el primer build, REA marcó 4 protecciones de Electron apagadas:
  - `RunAsNode` (alto): el `.exe` se podía usar como intérprete de Node con `ELECTRON_RUN_AS_NODE`;
  - `EmbeddedAsarIntegrityValidation` (medio);
  - `OnlyLoadAppFromAsar` (medio);
  - `NodeCliInspectArguments` (medio).

  Tras el cambio, REA ya no las marca como expuestas: las da como «desconocido». Leídos directamente con `@electron/fuses`, los 4 fuses están como se pidió.
- **Límite:** REA no abre instaladores NSIS (`unsupported_target: pe`) y en la PC no hay 7-Zip, así que no se comparó por dentro el `.exe` oficial con este. Como no se instalan herramientas nuevas, queda anotado.
