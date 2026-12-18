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
| Estado | Prototipo |
| Última versión (Release) | v0.0.1 — 2026-12-18 |
| Se conecta con | Spotify Web API (nivel Personal) |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; GUIA-TECNICA.md: «Entorno de Claude para probar» |

## 2. Etapa actual
**Etapa 0.1 — Primera versión con datos reales**
- Objetivo: descubrir artistas poco escuchados de rock argentino usando solo datos de Spotify.
- Hecho en v0.0.1: login con Spotify (PKCE) y las cuatro búsquedas (género, colaboradores de un artista, playlists de usuarios, discos tag:new + tag:hipster).

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Probar en la web publicada con la cuenta del dueño: login, las cuatro pestañas y el alta de otro usuario — listo cuando: las cuatro búsquedas devuelven resultados reales sin error.
2. Ajustar según lo que devuelva Spotify en la prueba (endpoints o campos que el nivel Personal rechace).
- Dudas abiertas: si `GET /artists/{id}/albums` y `/playlists/{id}/items` responden en el nivel Personal (el código tiene mensaje de error y, para playlists, reintenta con `/tracks`).

## 4. Decisiones vigentes
- 2026-12-17 Todo sale de la API oficial de Spotify — pedido del usuario; nada de scraping (va contra las condiciones de Spotify).
- 2026-12-17 «Menos de 1000 reproducciones» no se puede filtrar: la API no da reproducciones y desde feb-2026 el nivel Personal no recibe `popularity` ni `followers`. Se aproxima con páginas profundas de resultados y `tag:hipster` (10% menos popular, solo discos).
- 2026-12-17 Argentina se aproxima por el género de Spotify (rock argentino, rock nacional…): Spotify no informa el país del artista. `market=AR` solo filtra disponibilidad.
- 2026-12-17 Relaciones entre artistas: colaboraciones en discos y playlists de usuarios. «Artistas relacionados» y recomendaciones no existen para apps nuevas.
- 2026-12-18 Repo en la organización bandasapps (como TOQUE).

## 5. Datos técnicos de esta app
- Archivos principales: `index.html` (pantalla, estilos, bloque de versión), `app.js` (login y búsquedas).
- Configuración / servicios: app de Spotify «Subsuelo», Client ID `d508bf6ab49d48089c72ae9408179db3` (público, sin Client Secret). Redirect URI en el panel: `https://bandasapps.github.io/subsuelo/` (para probar local: `http://127.0.0.1:PUERTO/`). Usuarios: dueño + hasta 5 en User Management; el dueño necesita Premium.
- Límites del nivel Personal: búsqueda de hasta 10 resultados por llamada; desplazamiento máximo 1000; cuotas por cuenta de desarrollador (429 con Retry-After).
- Cómo se publica: push a main → GitHub Pages (Settings › Pages › Deploy from a branch › main / root).
- Cómo se prueba: Playwright con respuestas de Spotify simuladas (`--no-sandbox`, `--no-proxy-server`); el login real solo en la web publicada.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit).
