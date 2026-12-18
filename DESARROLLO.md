# DESARROLLO — Subsuelo

> Se carga solo en cada chat (lo importa `CLAUDE.md`). Por eso: **corto**. Solo lo vigente; el historial va a `CHANGELOG.md`.
> Lecciones que sirven para otras apps: `plantilla/GUIA-TECNICA.md` del repo home, no acá.

---

## 1. Ficha rápida
| Campo | Valor |
|---|---|
| App | Subsuelo |
| Repo | bandasapps/subsuelo |
| URL publicada | https://bandasapps.github.io/subsuelo/ |
| Tipo | Web HTML (GitHub Pages desde main) |
| Estado | Prototipo publicado |
| Última versión (Release) | v0.0.1 — 2026-12-18 |
| Se conecta con | Spotify Web API (nivel Personal) |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; GUIA-TECNICA.md: «Entorno de Claude para probar» |

## 2. Etapa actual
**Etapa 0.1 — Primera versión con datos reales**
- Objetivo: descubrir artistas poco escuchados de rock argentino usando solo datos de Spotify.
- Hecho en v0.0.1: login con Spotify (PKCE) y las cuatro búsquedas (género, colaboradores de un artista, playlists de usuarios, discos tag:new + tag:hipster).
- Prueba real (2026-12-18, cuenta del dueño): login OK. Artista OK (Divididos: 19 colaboradores). Playlists OK solo sin el filtro (35 artistas). Recientes OK solo sin el filtro, pero trae discos de todo el mundo. Género: 0 resultados.

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Arreglar lo que falló en la prueba real — listo cuando: las cuatro pestañas devuelven artistas reales de rock argentino sin error.
   - Género: en el nivel Personal `genre:"rock argentino"` (y cualquier género de varias palabras: rock nacional, argentine rock…) devuelve 0; `genre:rock` sí responde. Reemplazar por otra fuente (p. ej. artistas de playlists de la escena o búsqueda por texto).
   - Filtros «Solo artistas con géneros de rock argentino» (Playlists y Recientes): vacían siempre la lista porque los objetos de artista ya no traen `genres` (solo id, name, images, external_urls, href, type, uri). Sacarlos o reemplazarlos; también el texto «Sin géneros cargados en Spotify» de las tarjetas.
   - Recientes: acotar a Argentina (sin `genres` no hay cómo filtrar por artista).
2. Probar el alta de otro usuario (User Management del panel de Spotify).

## 4. Decisiones vigentes
- 2026-12-17 Todo sale de la API oficial de Spotify — pedido del usuario; nada de scraping (va contra las condiciones de Spotify).
- 2026-12-17 «Menos de 1000 reproducciones» no se puede filtrar: la API no da reproducciones y desde feb-2026 el nivel Personal no recibe `popularity` ni `followers`. Se aproxima con páginas profundas de resultados y `tag:hipster` (10% menos popular, solo discos).
- 2026-12-17 Argentina se aproxima por el género de Spotify (rock argentino, rock nacional…): Spotify no informa el país del artista. `market=AR` solo filtra disponibilidad. (Invalidado por la prueba del 2026-12-18: el nivel Personal no devuelve géneros; ver Pendientes.)
- 2026-12-17 Relaciones entre artistas: colaboraciones en discos y playlists de usuarios. «Artistas relacionados» y recomendaciones no existen para apps nuevas.
- 2026-12-18 Repo en la organización bandasapps (como TOQUE).
- 2026-12-18 Acceso de Claude regularizado: la cuenta luchorcompartidos es colaboradora (Write) de bandasapps/subsuelo y la app de Claude en GitHub incluye el repo. Los cambios se suben con git push directo a main (sin navegador).
- 2026-12-18 Confirmado en el nivel Personal: responden `/search`, `/artists?ids=`, `/artists/{id}/albums`, `/albums?ids=` y `/playlists/{id}/items`.

## 5. Datos técnicos de esta app
- Archivos principales: `index.html` (pantalla, estilos, bloque de versión), `app.js` (login y búsquedas).
- Configuración / servicios: app de Spotify «Subsuelo», Client ID `d508bf6ab49d48089c72ae9408179db3` (público, sin Client Secret). Redirect URI en el panel: `https://bandasapps.github.io/subsuelo/` (cargado el 2026-12-18; para probar local: `http://127.0.0.1:PUERTO/`). Usuarios: dueño + hasta 5 en User Management; el dueño necesita Premium.
- Límites del nivel Personal: búsqueda de hasta 10 resultados por llamada; desplazamiento máximo 1000; cuotas por cuenta de desarrollador (429 con Retry-After).
- Cómo se publica: push a main → GitHub Pages (Settings › Pages › Deploy from a branch › main / root; activado el 2026-12-18).
- Cómo se prueba: Playwright con respuestas de Spotify simuladas (`--no-sandbox`, `--no-proxy-server`); el login real solo en la web publicada.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit).
