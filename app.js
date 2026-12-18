// Subsuelo — descubrir artistas poco escuchados (rock argentino) solo con datos de Spotify.
// API: Spotify Web API, nivel Personal (dueño + hasta 5 usuarios dados de alta en el panel).
// Login: Authorization Code con PKCE (sin Client Secret: apto para GitHub Pages).
"use strict";

const CLIENT_ID = "d508bf6ab49d48089c72ae9408179db3";
const REDIRECT_URI = location.origin + location.pathname; // https://bandasapps.github.io/subsuelo/
const API = "https://api.spotify.com/v1";
const MARKET = "AR";
const LIMIT = 10;          // máximo que permite la búsqueda en el nivel Personal
const MAX_OFFSET = 1000;   // Spotify no devuelve resultados más allá de este desplazamiento

const GENEROS = ["rock argentino", "rock nacional", "indie argentino", "post-punk argentina",
  "stoner rock argentino", "punk argentino", "rock alternativo argentino", "metal argentino"];
const RE_ARG = /argentin|nacional|rioplatense|rosarin|platense|cordob|mendocin|patagon/i;
const RE_ROCK = /rock|punk|metal|indie|grunge|stoner|garage|psicod|blues|hardcore|shoegaze|post/i;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

// ---------- Login (PKCE) ----------
function aleatorio(n) {
  const a = new Uint8Array(n); crypto.getRandomValues(a);
  return Array.from(a, (b) => ("0" + (b % 36).toString(36)).slice(-1)).join("");
}
async function desafio(verificador) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verificador));
  return btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function entrar() {
  const v = aleatorio(64), estado = aleatorio(16);
  guardar("ss_verif", v); guardar("ss_estado", estado);
  const p = new URLSearchParams({
    client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT_URI,
    code_challenge_method: "S256", code_challenge: await desafio(v), state: estado, scope: ""
  });
  location.assign("https://accounts.spotify.com/authorize?" + p);
}
function salir() {
  ["ss_token", "ss_refresh", "ss_vence"].forEach((k) => guardar(k, null));
  pintarSesion();
}
async function pedirToken(cuerpo) {
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...cuerpo })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error_description || d.error || "No se pudo iniciar sesión (" + r.status + ")");
  guardar("ss_token", d.access_token);
  if (d.refresh_token) guardar("ss_refresh", d.refresh_token);
  guardar("ss_vence", String(Date.now() + (d.expires_in - 60) * 1000));
}
async function volverDeSpotify() {
  const q = new URLSearchParams(location.search);
  if (!q.has("code") && !q.has("error")) return;
  history.replaceState(null, "", REDIRECT_URI);
  if (q.get("error")) { aviso("Spotify no dio permiso: " + q.get("error") + "."); return; }
  if (q.get("state") !== leer("ss_estado")) { aviso("El inicio de sesión no coincide. Probá entrar de nuevo."); return; }
  try {
    await pedirToken({ grant_type: "authorization_code", code: q.get("code"), redirect_uri: REDIRECT_URI, code_verifier: leer("ss_verif") || "" });
  } catch (e) { aviso(e.message); }
  guardar("ss_verif", null); guardar("ss_estado", null);
}
async function token() {
  if (!leer("ss_token")) return null;
  if (Date.now() < +(leer("ss_vence") || 0)) return leer("ss_token");
  if (!leer("ss_refresh")) return null;
  try { await pedirToken({ grant_type: "refresh_token", refresh_token: leer("ss_refresh") }); return leer("ss_token"); }
  catch (e) { salir(); return null; }
}

// ---------- Llamadas a la API ----------
async function api(ruta, params) {
  const t = await token();
  if (!t) { pintarSesion(); throw new Error("Entrá con tu cuenta de Spotify para buscar."); }
  const url = API + ruta + (params ? "?" + new URLSearchParams(params) : "");
  const r = await fetch(url, { headers: { Authorization: "Bearer " + t } });
  if (r.status === 401) { salir(); throw new Error("La sesión venció. Entrá de nuevo con Spotify."); }
  if (r.status === 429) { throw new Error("Spotify pidió esperar " + (r.headers.get("Retry-After") || "unos") + " segundos antes de seguir buscando."); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 403) {
    const m = (d.error && d.error.message) || "";
    throw new Error(/registered|developer dashboard/i.test(m)
      ? "Esta cuenta de Spotify no está dada de alta en la app (panel de Spotify › User Management)."
      : "Spotify no permite esta consulta en el nivel Personal" + (m ? ": " + m : "."));
  }
  if (!r.ok) throw new Error("Spotify respondió " + r.status + ((d.error && d.error.message) ? ": " + d.error.message : "."));
  return d;
}
async function artistasPorIds(ids) {
  const fuera = {};
  for (let i = 0; i < ids.length; i += 50) {
    const d = await api("/artists", { ids: ids.slice(i, i + 50).join(",") });
    (d.artists || []).forEach((a) => { if (a) fuera[a.id] = a; });
  }
  return fuera;
}
const esRockArg = (a) => !!a && (a.genres || []).some((g) => RE_ARG.test(g)) && (a.genres || []).some((g) => RE_ROCK.test(g));

// ---------- Estado y pintado ----------
const st = { tab: "genero", genero: GENEROS[0], ocupado: false };
const pg = { genero: null, recientes: null }; // paginación hacia atrás: { offset, total, query }

function aviso(t) { const el = $("aviso"); el.textContent = t || ""; el.hidden = !t; }
function cargando(on) { st.ocupado = on; $("cargando").hidden = !on; document.querySelectorAll("[data-busca]").forEach((b) => (b.disabled = on)); }
function pintarSesion() {
  const dentro = !!leer("ss_token");
  $("entrar").hidden = dentro; $("salir").hidden = !dentro;
  $("bienvenida").hidden = dentro;
}
function tarjeta(item) {
  const img = item.img ? `<img src="${esc(item.img)}" alt="" loading="lazy">` : `<span aria-hidden="true">${esc((item.nombre || "?").replace(/^(Los|Las|La|El) /, "").charAt(0))}</span>`;
  return `<article class="item"><div class="tapa">${img}</div><div class="txt"><b>${esc(item.nombre)}</b>` +
    (item.sub ? `<span>${esc(item.sub)}</span>` : "") + (item.por ? `<em>${esc(item.por)}</em>` : "") +
    `</div>${item.url ? `<a class="play" href="${esc(item.url)}" target="_blank" rel="noopener" aria-label="Abrir ${esc(item.nombre)} en Spotify"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></a>` : ""}</article>`;
}
function pintarResultados(titulo, items, extra) {
  $("resTitulo").textContent = titulo;
  $("resCuenta").textContent = items.length ? items.length + " resultados" : "";
  $("resultados").innerHTML = items.length ? items.map(tarjeta).join("") : `<p class="vacio">Sin resultados para esta búsqueda.</p>`;
  $("mas").hidden = !extra; if (extra) $("mas").textContent = extra;
}
const desdeArtista = (a, por) => ({
  nombre: a.name, img: a.images && a.images.length ? a.images[a.images.length - 1].url : "",
  sub: (a.genres || []).slice(0, 3).join(" · ") || "Sin géneros cargados en Spotify", por, url: a.external_urls && a.external_urls.spotify
});
function cambiarTab(t) {
  st.tab = t;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === t ? "page" : "false"));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t));
  aviso(""); pintarResultados("", [], null); $("resTitulo").textContent = "";
}
async function correr(fn) {
  if (st.ocupado) return;
  aviso(""); cargando(true);
  try { await fn(); } catch (e) { aviso(e.message); } finally { cargando(false); }
}

// ---------- 1. Por género (páginas profundas = menos conocidos) ----------
let acumGenero = [];
async function buscarGenero(seguir) {
  const q = `genre:"${st.genero}"`;
  if (!seguir || !pg.genero || pg.genero.query !== q) {
    const d0 = await api("/search", { q, type: "artist", market: MARKET, limit: 1 });
    const total = Math.min(d0.artists.total, MAX_OFFSET);
    pg.genero = { query: q, total, offset: Math.max(0, Math.floor((total - 1) / LIMIT) * LIMIT) };
    acumGenero = [];
  } else if (pg.genero.offset === 0) return;
  else pg.genero.offset = Math.max(0, pg.genero.offset - LIMIT);
  const d = await api("/search", { q, type: "artist", market: MARKET, limit: LIMIT, offset: pg.genero.offset });
  const pagina = Math.floor(pg.genero.offset / LIMIT) + 1, de = Math.ceil(pg.genero.total / LIMIT);
  acumGenero = acumGenero.concat((d.artists.items || []).filter(Boolean).map((a) => desdeArtista(a, `Página ${pagina} de ${de} de resultados`)));
  pintarResultados("Artistas · " + st.genero, acumGenero, pg.genero.offset > 0 ? "Cargar menos profundos" : null);
}

// ---------- 2. Desde un artista: colaboradores ----------
async function buscarReferencia() {
  const texto = $("refTexto").value.trim();
  if (!texto) { aviso("Escribí el nombre de un artista."); return; }
  const d = await api("/search", { q: texto, type: "artist", market: MARKET, limit: 5 });
  const lista = (d.artists.items || []).filter(Boolean);
  $("refOpciones").innerHTML = lista.map((a) => `<button type="button" class="opcion" data-ref="${esc(a.id)}" data-nom="${esc(a.name)}">${esc(a.name)}</button>`).join("") ||
    `<p class="vacio">No encontré artistas con ese nombre.</p>`;
  pintarResultados("", [], null);
}
async function colaboradores(id, nombre) {
  const d = await api("/artists/" + id + "/albums", { include_groups: "album,single,appears_on", market: MARKET, limit: LIMIT });
  const discos = (d.items || []).filter((x) => x && x.album_type !== "compilation");
  const cuenta = {};
  for (let i = 0; i < discos.length; i += 20) {
    const full = await api("/albums", { ids: discos.slice(i, i + 20).map((x) => x.id).join(","), market: MARKET });
    (full.albums || []).forEach((al) => {
      if (!al || !al.tracks) return;
      al.tracks.items.forEach((t) => {
        const ids = t.artists.map((a) => a.id);
        if (!ids.includes(id)) return; // solo temas donde participa el artista de referencia
        t.artists.forEach((a) => {
          if (a.id === id) return;
          (cuenta[a.id] = cuenta[a.id] || { temas: [] }).temas.push(t.name);
        });
      });
    });
  }
  const ids = Object.keys(cuenta);
  if (!ids.length) { pintarResultados("Colaboradores de " + nombre, [], null); aviso("En sus últimos discos no aparecen temas compartidos con otros artistas."); return; }
  const info = await artistasPorIds(ids);
  const items = ids.filter((x) => info[x]).sort((a, b) => cuenta[b].temas.length - cuenta[a].temas.length)
    .map((x) => desdeArtista(info[x], "Comparten «" + cuenta[x].temas.slice(0, 2).join("», «") + "»"));
  pintarResultados("Colaboradores de " + nombre, items, null);
}

// ---------- 3. Playlists de la escena ----------
async function buscarPlaylists() {
  const texto = $("plTexto").value.trim() || "rock argentino emergente";
  const d = await api("/search", { q: texto, type: "playlist", market: MARKET, limit: LIMIT });
  const lista = (d.playlists.items || []).filter((p) => p && p.owner && p.owner.id !== "spotify");
  $("plOpciones").innerHTML = lista.map((p) => `<button type="button" class="opcion pl" data-pl="${esc(p.id)}" data-nom="${esc(p.name)}"><b>${esc(p.name)}</b><span>de ${esc(p.owner.display_name || p.owner.id)}${p.tracks || p.items ? " · " + ((p.items || p.tracks).total) + " temas" : ""}</span></button>`).join("") ||
    `<p class="vacio">No encontré playlists de usuarios con esas palabras.</p>`;
  pintarResultados("", [], null);
}
async function artistasDePlaylist(id, nombre) {
  let d;
  try { d = await api("/playlists/" + id + "/items", { limit: 50, market: MARKET }); }
  catch (e) { d = await api("/playlists/" + id + "/tracks", { limit: 50, market: MARKET }); }
  const cuenta = {};
  (d.items || []).forEach((it) => {
    const t = it && (it.item || it.track);
    if (!t || !t.artists) return;
    t.artists.forEach((a) => { if (a.id) cuenta[a.id] = (cuenta[a.id] || 0) + 1; });
  });
  const info = await artistasPorIds(Object.keys(cuenta));
  let lista = Object.keys(cuenta).filter((x) => info[x]);
  if ($("plFiltro").checked) lista = lista.filter((x) => esRockArg(info[x]));
  const items = lista.sort((a, b) => cuenta[b] - cuenta[a]).map((x) => desdeArtista(info[x], `En «${nombre}» · ${cuenta[x]} tema${cuenta[x] > 1 ? "s" : ""}`));
  pintarResultados("Artistas de la playlist", items, null);
}

// ---------- 4. Discos recién salidos y poco populares ----------
let acumRec = [];
async function buscarRecientes(seguir) {
  const extra = $("recTexto").value.trim();
  const q = "tag:new tag:hipster" + (extra ? " " + extra : "");
  if (!seguir || !pg.recientes || pg.recientes.query !== q) { pg.recientes = { query: q, offset: 0, total: null }; acumRec = []; }
  else pg.recientes.offset += LIMIT;
  const d = await api("/search", { q, type: "album", market: MARKET, limit: LIMIT, offset: pg.recientes.offset });
  pg.recientes.total = Math.min(d.albums.total, MAX_OFFSET);
  const discos = (d.albums.items || []).filter(Boolean);
  const info = await artistasPorIds([...new Set(discos.map((al) => al.artists[0] && al.artists[0].id).filter(Boolean))]);
  const filtrar = $("recFiltro").checked;
  discos.forEach((al) => {
    const a = info[al.artists[0] && al.artists[0].id];
    if (filtrar && !esRockArg(a)) return;
    acumRec.push({
      nombre: al.name, img: al.images && al.images.length ? al.images[al.images.length - 1].url : "",
      sub: al.artists.map((x) => x.name).join(", ") + " · " + ({ album: "Disco", single: "Simple", compilation: "Compilado" }[al.album_type] || al.album_type) + " · " + al.release_date,
      por: a && a.genres && a.genres.length ? a.genres.slice(0, 2).join(" · ") : "Recién salido · 10% menos popular",
      url: al.external_urls && al.external_urls.spotify
    });
  });
  const hayMas = pg.recientes.offset + LIMIT < pg.recientes.total;
  pintarResultados("Discos", acumRec, hayMas ? "Cargar más" : null);
  if (filtrar && !acumRec.length && hayMas) aviso("En esta tanda no hubo rock argentino. Probá «Cargar más» o sacá el filtro.");
}

// ---------- Arranque ----------
function iniciar() {
  $("chips").innerHTML = GENEROS.map((g) => `<button type="button" class="chip" data-gen="${esc(g)}" aria-pressed="${g === st.genero}">${esc(g)}</button>`).join("");
  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-gen]"); if (!b) return;
    st.genero = b.dataset.gen;
    document.querySelectorAll("[data-gen]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.gen === st.genero));
    correr(() => buscarGenero(false));
  });
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => cambiarTab(b.dataset.tab)));
  $("entrar").addEventListener("click", entrar); $("entrar2").addEventListener("click", entrar);
  $("salir").addEventListener("click", salir);
  $("generoBuscar").addEventListener("click", () => correr(() => buscarGenero(false)));
  $("refForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarReferencia); });
  $("refOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-ref]"); if (b) correr(() => colaboradores(b.dataset.ref, b.dataset.nom)); });
  $("plForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarPlaylists); });
  $("plOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-pl]"); if (b) correr(() => artistasDePlaylist(b.dataset.pl, b.dataset.nom)); });
  $("recForm").addEventListener("submit", (e) => { e.preventDefault(); correr(() => buscarRecientes(false)); });
  $("mas").addEventListener("click", () => correr(() => (st.tab === "genero" ? buscarGenero(true) : buscarRecientes(true))));
  cambiarTab("genero");
  volverDeSpotify().finally(pintarSesion);
}
iniciar();
