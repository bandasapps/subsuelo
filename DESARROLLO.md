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
| Última versión (Release) | v0.0.5 — 2026-12-18 |
| Se conecta con | API pública de Deezer (JSONP, sin clave) y MusicBrainz (país). Spotify solo como link |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; GUIA-TECNICA.md: «Entorno de Claude para probar» |

## 2. Etapa actual
**Etapa 0.1 — Primera versión con datos reales**
- Objetivo: descubrir artistas poco escuchados de rock argentino con datos públicos (Deezer + MusicBrainz), sin cuenta.
- Hecho: v0.0.1 a v0.0.3 con Spotify (login, escena desde playlists, muy conocidos) v0.0.4 (búsqueda libre sin cuenta con Deezer + MusicBrainz) y v0.0.5 (ajustes de país; ver CHANGELOG).
- Prueba real de v0.0.4 (2026-12-18, sin cuenta): Escena «rock argentino» trajo 18 artistas (9 ocultos) de 3 playlists, casi todos con menos de 1.500 fans. Recientes: 1 lanzamiento en 30 de 151 artistas. Parecidos: a los artistas muy chicos Deezer no les da relacionados, y los de La Franela quedan casi todos arriba de 5.000 fans. MusicBrainz responde a veces «ocupado» (503) y confunde homónimos (Ac3 → US).
- Pestañas en v0.0.4: Escena (artistas que más se repiten en playlists de usuarios de Deezer sobre el tema), Artista (parecidos según Deezer), Playlists (artistas de una playlist) y Recientes (lanzamientos de los últimos 90 días de artistas de la escena). Filtros comunes arriba: tope de fans en Deezer (1.000 / 5.000 / 20.000 / sin tope), ocultar muy conocidos (`MUY_CONOCIDOS`) y ocultar los que MusicBrainz marca de otro país.

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Probar v0.0.5 en la web publicada, sin cuenta: Escena, Artista, Playlists y Recientes. Revisar que el tope de fans por defecto (5.000) deje bastantes artistas, cuántos tienen país, y anotar los muy conocidos que se cuelen. Evaluar si Parecidos necesita otro tope o un respaldo cuando Deezer no da relacionados.
2. Versión siguiente: sumar YouTube (vistas de videos) y Last.fm (etiquetas y oyentes) como datos opcionales; el usuario tiene que crear una clave de Google Cloud y una de Last.fm.

## 4. Decisiones vigentes
- 2026-12-17 Nada de scraping: solo APIs oficiales y públicas.
- 2026-12-18 Repo en la organización bandasapps (como TOQUE). Claude sube con git push directo a main (luchorcompartidos es colaboradora Write).
- 2026-12-18 Búsqueda libre para cualquiera, sin cuenta: se deja Spotify como fuente (en nivel Personal solo lo usan el dueño + 5 usuarios, y un intermediario con Client Credentials iría contra esa regla). Base: API pública de Deezer (las distribuidoras le entregan el mismo catálogo que a Spotify; da fans, parecidos y playlists). País: MusicBrainz cuando el artista está cargado. Last.fm y MusicBrainz no reciben la música de las distribuidoras, por eso no sirven como base. Spotify queda como link de búsqueda para escuchar. (Historia de v0.0.1–v0.0.3 con Spotify: CHANGELOG.)
- 2026-12-18 «Rock argentino» = escena: artistas que aparecen en playlists de usuarios (no de Deezer) cuyo título tiene palabras de rock (`RE_PL`) y no de clásicos/éxitos/décadas/tributo (`RE_PL_NO`). La escena se guarda en el navegador y la usa Recientes (30 artistas por tanda).
- 2026-12-18 «Poco escuchados» = tope de fans en Deezer (por defecto 5.000) más la lista fija `MUY_CONOCIDOS`. Ocultar los de otro país es opcional (destildado por defecto) y solo cuenta si MusicBrainz tiene un único artista con ese nombre: con homónimos no se decide.
- 2026-12-18 YouTube y Last.fm: para una versión siguiente y opcionales (necesitan claves del usuario). YouTube suma vistas reales, no relaciones (`relatedToVideoId` ya no existe) y tiene cuota diaria compartida.

## 5. Datos técnicos de esta app
- Archivos principales: `index.html` (pantalla, estilos, filtros, bloque de versión), `app.js` (consultas y pestañas).
- Deezer: `api.deezer.com` sin clave, por JSONP (`output=jsonp&callback=`; no habilita CORS). Límite ~50 consultas cada 5 s: la app hace una por vez con 120 ms de pausa y reintenta si responde error 4 (cuota). Rutas: `/search/playlist`, `/playlist/{id}/tracks`, `/artist/{id}` (nb_fan), `/search/artist`, `/artist/{id}/related`, `/artist/{id}/albums`.
- MusicBrainz: `/ws/2/artist?query=artist:"…"&fmt=json`, 1 consulta por segundo, solo para los artistas que se muestran. Caché en el navegador: fans 3 días (`ss_fans`), país 30 días (`ss_pais`), escena 3 días (`ss_escena2`).
- La app de Spotify «Subsuelo» (Client ID `d508bf6ab49d48089c72ae9408179db3`) ya no se usa; se puede dejar o borrar del panel.
- Cómo se publica: push a main → GitHub Pages (Settings › Pages › Deploy from a branch › main / root; activado el 2026-12-18).
- Cómo se prueba: Playwright con respuestas de Deezer y MusicBrainz simuladas (`--no-sandbox`, `--no-proxy-server`); el entorno de Claude no llega a esas APIs, así que lo real se prueba en la web publicada.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit).
