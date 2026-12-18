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
| Última versión (Release) | v0.0.3 — 2026-12-18 |
| Se conecta con | Spotify Web API (nivel Personal) |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; GUIA-TECNICA.md: «Entorno de Claude para probar» |

## 2. Etapa actual
**Etapa 0.1 — Primera versión con datos reales**
- Objetivo: descubrir artistas poco escuchados de rock argentino usando solo datos de Spotify.
- Hecho: v0.0.1 (login y cuatro búsquedas), v0.0.2 (sin géneros: la escena sale de playlists de usuarios) y v0.0.3 (más muy conocidos ocultos y playlists de clásicos fuera de la escena; ver CHANGELOG).
- Prueba real de v0.0.2 (2026-12-18, cuenta del dueño): las cuatro pestañas OK. Escena «rock argentino»: 56 artistas con 3 playlists. Artista: colaboradores de El Mató… Playlists: «Rock Argentino Emergente», 18 artistas. Recientes: 16 lanzamientos en 30 de 234 artistas de la escena.
- Pestañas en v0.0.2: Escena (artistas que más se repiten en playlists de usuarios sobre el tema), Artista (colaboradores), Playlists (artistas de una playlist) y Recientes (discos y simples de los últimos 90 días de artistas de la escena). En las tres que listan artistas se ocultan los muy conocidos con una lista fija (`MUY_CONOCIDOS` en app.js).

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Probar v0.0.3 en la web publicada: revisar que en Escena, Playlists y Recientes ya no aparezcan muy conocidos y que la escena siga trayendo bastantes artistas. Anotar los conocidos que todavía se cuelen para sumarlos a `MUY_CONOCIDOS`.
2. Probar el alta de otro usuario (User Management del panel de Spotify).

## 4. Decisiones vigentes
- 2026-12-17 Todo sale de la API oficial de Spotify — pedido del usuario; nada de scraping (va contra las condiciones de Spotify).
- 2026-12-17 «Menos de 1000 reproducciones» no se puede filtrar: la API no da reproducciones y desde feb-2026 el nivel Personal no recibe `popularity` ni `followers`. Se aproxima con páginas profundas de resultados y `tag:hipster` (10% menos popular, solo discos).
- 2026-12-17 Argentina se aproxima por el género de Spotify (rock argentino, rock nacional…): Spotify no informa el país del artista. `market=AR` solo filtra disponibilidad. (Reemplazada el 2026-12-18, ver abajo.)
- 2026-12-17 Relaciones entre artistas: colaboraciones en discos y playlists de usuarios. «Artistas relacionados» y recomendaciones no existen para apps nuevas.
- 2026-12-18 Repo en la organización bandasapps (como TOQUE).
- 2026-12-18 Sin géneros ni popularidad en el nivel Personal, «rock argentino» = escena: artistas que aparecen en playlists de usuarios (no de Spotify) cuyo nombre o descripción tiene palabras de rock (`RE_PL`). «Poco escuchado» = fuera de una lista fija de muy conocidos. La escena se guarda en el navegador (`ss_escena`, 3 días) y la usa Recientes; también suman las playlists abiertas en Escena y Playlists.
- 2026-12-18 Recientes deja `tag:new tag:hipster` (traía discos de todo el mundo): revisa los lanzamientos de 30 artistas de la escena por tanda con `/artists/{id}/albums`.
- 2026-12-18 Acceso de Claude regularizado: la cuenta luchorcompartidos es colaboradora (Write) de bandasapps/subsuelo y la app de Claude en GitHub incluye el repo. Los cambios se suben con git push directo a main (sin navegador).
- 2026-12-18 Las playlists cuyo nombre o descripción dice clásicos, éxitos, hits, grandes, leyendas, esenciales, décadas (80s, 90s…) o tributo no cuentan como escena (`RE_PL_NO`): traen sobre todo a los consagrados. `RE_PL` suma barrial, blues, shoegaze, noise, hardcore, emo, surf, autogestión, independiente y «bandas nuevas».
- 2026-12-18 Confirmado en el nivel Personal: responden `/search`, `/artists?ids=`, `/artists/{id}/albums`, `/albums?ids=` y `/playlists/{id}/items`.

## 5. Datos técnicos de esta app
- Archivos principales: `index.html` (pantalla, estilos, bloque de versión), `app.js` (login y búsquedas).
- Configuración / servicios: app de Spotify «Subsuelo», Client ID `d508bf6ab49d48089c72ae9408179db3` (público, sin Client Secret). Redirect URI en el panel: `https://bandasapps.github.io/subsuelo/` (cargado el 2026-12-18; para probar local: `http://127.0.0.1:PUERTO/`). Usuarios: dueño + hasta 5 en User Management; el dueño necesita Premium.
- Límites del nivel Personal: búsqueda de hasta 10 resultados por llamada; desplazamiento máximo 1000; cuotas por cuenta de desarrollador (429 con Retry-After).
- Cómo se publica: push a main → GitHub Pages (Settings › Pages › Deploy from a branch › main / root; activado el 2026-12-18).
- Cómo se prueba: Playwright con respuestas de Spotify simuladas (`--no-sandbox`, `--no-proxy-server`); el login real solo en la web publicada.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit).
