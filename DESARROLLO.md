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
| Última versión (Release) | v0.0.6 — 2026-12-19 |
| Se conecta con | API pública de Deezer (JSONP, sin clave) y MusicBrainz (país). Spotify solo como link |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; GUIA-TECNICA.md: «Entorno de Claude para probar» |

## 2. Etapa actual
**Etapa 0.1 — Primera versión con datos reales**
- Objetivo: descubrir artistas poco escuchados de rock argentino con datos públicos (Deezer + MusicBrainz), sin cuenta.
- Hecho: v0.0.1 a v0.0.3 con Spotify (login, escena desde playlists, muy conocidos) v0.0.4 (búsqueda libre sin cuenta con Deezer + MusicBrainz) v0.0.5 (ajustes de país) y v0.0.6 (filtros finos, orden, buscador, «Ya lo conozco», rankings y curadores; ver CHANGELOG).
- Prueba real de v0.0.4 (2026-12-18, sin cuenta): Escena «rock argentino» trajo 18 artistas (9 ocultos) de 3 playlists, casi todos con menos de 1.500 fans. Recientes: 1 lanzamiento en 30 de 151 artistas. Parecidos: a los artistas muy chicos Deezer no les da relacionados, y los de La Franela quedan casi todos arriba de 5.000 fans. MusicBrainz responde a veces «ocupado» (503) y confunde homónimos (Ac3 → US).
- Pestañas en v0.0.4: Escena (artistas que más se repiten en playlists de usuarios de Deezer sobre el tema), Artista (parecidos según Deezer), Playlists (artistas de una playlist) y Recientes (lanzamientos de los últimos 90 días de artistas de la escena). Filtros comunes arriba (v0.0.6): tope de fans (50 / 100 / 250 / 500 / 1.000 / 5.000 / 20.000 / sin tope), tope por índice de escuchas, orden (por defecto menos escuchados: índice y después fans), buscador por nombre en los resultados, ocultar muy conocidos (`MUY_CONOCIDOS` + rankings de Deezer), ocultar los de otro país y la lista «Ya lo conozco» (en el navegador, se puede deshacer).

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Probar v0.0.6 en la web publicada, sin cuenta: Escena (¿aparecen curadores de under y suman artistas chicos?), topes de 50/100 fans, orden por defecto, buscador por nombre y «Ya lo conozco». Anotar qué valores de índice tienen los artistas chicos y los conocidos que se cuelen, para elegir un tope de índice por defecto (hoy «Sin tope»). Revisar también lo que quedó de v0.0.5 (Artista/Parecidos y Recientes).
2. Versión siguiente: Last.fm (oyentes y reproducciones reales, etiquetas tipo «rock argentino»; el usuario tiene que crear una clave gratis) y YouTube (vistas; clave de Google Cloud, cuota diaria chica), como datos opcionales.
3. Más adelante: MusicBrainz como fuente (argentinos con etiqueta rock formados desde 2015) y ocultar a quien tenga artículo en Wikipedia.

## 4. Decisiones vigentes
- 2026-12-17 Nada de scraping: solo APIs oficiales y públicas.
- 2026-12-18 Repo en la organización bandasapps (como TOQUE). Claude sube con git push directo a main (luchorcompartidos es colaboradora Write).
- 2026-12-18 Búsqueda libre para cualquiera, sin cuenta: se deja Spotify como fuente (en nivel Personal solo lo usan el dueño + 5 usuarios, y un intermediario con Client Credentials iría contra esa regla). Base: API pública de Deezer (las distribuidoras le entregan el mismo catálogo que a Spotify; da fans, parecidos y playlists). País: MusicBrainz cuando el artista está cargado. Last.fm y MusicBrainz no reciben la música de las distribuidoras, por eso no sirven como base. Spotify queda como link de búsqueda para escuchar. (Historia de v0.0.1–v0.0.3 con Spotify: CHANGELOG.)
- 2026-12-18 «Rock argentino» = escena: artistas que aparecen en playlists de usuarios (no de Deezer) cuyo título tiene palabras de rock (`RE_PL`) y no de clásicos/éxitos/décadas/tributo (`RE_PL_NO`). La escena se guarda en el navegador y la usa Recientes (30 artistas por tanda).
- 2026-12-18 «Poco escuchados» = tope de fans en Deezer (por defecto 5.000) más la lista fija `MUY_CONOCIDOS`. Ocultar los de otro país es opcional (destildado por defecto) y solo cuenta si MusicBrainz tiene un único artista con ese nombre: con homónimos no se decide.
- 2026-12-19 Deezer no publica reproducciones: se usa el «rank» de los temas como índice de escuchas (el más alto visto en playlists y, para los que se muestran, el de su tema más escuchado con `/artist/{id}/top`). Orden por defecto: menor índice y, si empatan, menos fans; sin dato van al final.
- 2026-12-19 «Ocultar los muy conocidos» también oculta a los que están en los rankings de Deezer (`/chart/0` y `/chart/152` = rock).
- 2026-12-19 Curadores: si la mediana de fans de una playlist leída en Escena es ≤ 1.500 (`CURADOR_MEDIANA`), se leen primero las otras playlists de escena de quien la armó (`/user/{id}/playlists`).
- 2026-12-19 Bandcamp solo como link de búsqueda (no tiene API pública y no se hace scraping).
- 2026-12-18 YouTube y Last.fm: para una versión siguiente y opcionales (necesitan claves del usuario). YouTube suma vistas reales, no relaciones (`relatedToVideoId` ya no existe) y tiene cuota diaria compartida.

## 5. Datos técnicos de esta app
- Archivos principales: `index.html` (pantalla, estilos, filtros, bloque de versión), `app.js` (consultas y pestañas).
- Deezer: `api.deezer.com` sin clave, por JSONP (`output=jsonp&callback=`; no habilita CORS). Límite ~50 consultas cada 5 s: la app hace una por vez con 120 ms de pausa y reintenta si responde error 4 (cuota). Rutas: `/search/playlist`, `/playlist/{id}/tracks`, `/artist/{id}` (nb_fan), `/search/artist`, `/artist/{id}/related`, `/artist/{id}/albums`, `/artist/{id}/top` (rank), `/chart/{g}/artists`, `/user/{id}/playlists`.
- MusicBrainz: `/ws/2/artist?query=artist:"…"&fmt=json`, 1 consulta por segundo, solo para los artistas que se muestran. Caché en el navegador: fans 3 días (`ss_fans`), país 30 días (`ss_pais`), escena 3 días (`ss_escena2`), índice 3 días (`ss_rank`), rankings 3 días (`ss_chart`), ocultados a mano sin vencimiento (`ss_ocultos`); filtros: `ss_fmax`, `ss_frank`, `ss_forden`, `ss_fpais`.
- La app de Spotify «Subsuelo» (Client ID `d508bf6ab49d48089c72ae9408179db3`) ya no se usa; se puede dejar o borrar del panel.
- Cómo se publica: push a main → GitHub Pages (Settings › Pages › Deploy from a branch › main / root; activado el 2026-12-18).
- Cómo se prueba: Playwright con respuestas de Deezer y MusicBrainz simuladas (`--no-sandbox`, `--no-proxy-server`); el entorno de Claude no llega a esas APIs, así que lo real se prueba en la web publicada.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit).
