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


// Spotify ya no da géneros ni popularidad en el nivel Personal (prueba real 2026-12-18).
// Por eso «rock argentino» se arma con la escena: artistas que aparecen en playlists de usuarios
// sobre rock argentino. Los muy conocidos se ocultan con una lista fija.
const ESCENAS = ["rock argentino", "rock nacional", "rock under argentino", "rock emergente argentino",
  "indie argentino", "punk argentino", "stoner argentino", "post punk argentino", "metal argentino"];
const BASE_ESCENA = ["rock argentino", "rock under argentino", "rock emergente argentino"]; // para armar la escena de Recientes
const RE_PL = /rock|rocanrol|punk|metal|indie|under|emergent|stoner|psicod|garage|grunge|post|alternativ|nacional|argentin|banda|barrial|blues|shoegaze|noise|hardcore|emo|surf|autogestion|independient|nuev[oa]s? (bandas|artistas)|descubr/i;
// Playlists de clásicos o éxitos: traen sobre todo a los consagrados, no cuentan como escena.
const RE_PL_NO = /cl[aá]sic|hits|[eé]xitos|grandes|leyendas|esencial|himnos|mejores|best of|top \d|\b(60|70|80|90)s?\b|d[eé]cada|ochentas|noventas|historia del rock|tribut/i;
const PL_POR_TANDA = 3;     // playlists que se leen por cada «Buscar» / «Cargar más»
const DIAS_RECIENTES = 90;  // lanzamientos de los últimos 3 meses
const ART_POR_TANDA = 30;   // artistas de la escena revisados por tanda en Recientes
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/^(los|las|la|el)\s+/, "").replace(/[^a-z0-9ñ ]/g, "").replace(/\s+/g, " ").trim();
const MUY_CONOCIDOS = new Set([
  "Soda Stereo", "Gustavo Cerati", "Charly García", "Luis Alberto Spinetta", "Spinetta Jade", "Invisible", "Pescado Rabioso", "Almendra",
  "Serú Girán", "Sui Generis", "Patricio Rey y sus Redonditos de Ricota", "Indio Solari", "Indio Solari y los Fundamentalistas del Aire Acondicionado",
  "Skay Beilinson", "Skay y los Fakires", "Divididos", "Sumo", "Las Pelotas", "Fabulosos Cadillacs", "Andrés Calamaro", "Abuelos de la Nada",
  "Fito Páez", "Babasónicos", "Catupecu Machu", "La Renga", "Piojos", "Ciro y los Persas", "Las Pastillas del Abuelo", "No Te Va Gustar",
  "Bersuit Vergarabat", "Attaque 77", "Callejeros", "La Beriso", "El Mató a un Policía Motorizado", "Airbag", "Rata Blanca", "Almafuerte",
  "V8", "Hermética", "Enanitos Verdes", "Virus", "Miguel Mateos", "Miguel Mateos/ZAS", "León Gieco", "Vox Dei", "Manal", "Gardelitos",
  "Viejas Locas", "Intoxicados", "Guasones", "Turf", "Árbol", "Massacre", "Tipitos", "Ratones Paranoicos", "Juanse", "Gustavo Santaolalla",
  "Arco Iris", "Conociendo Rusia", "Lisandro Aristimuño", "Usted Señalemelo", "Bandalos Chinos", "Ca7riel", "Paco Amoroso",
  "Ca7riel & Paco Amoroso", "WOS", "Duki", "Bizarrap", "Nathy Peluso", "Tan Biónica", "Miranda!", "Los Auténticos Decadentes",
  "Las Pelotas", "La Vela Puerca", "El Cuarteto de Nos", "Kapanga", "Los Caligaris", "Los Cafres", "Los Pericos", "Dancing Mood",
  "Estelares", "Pez", "Riff", "Pappo", "Pappo's Blues", "La Mississippi", "Memphis la Blusera", "Los Fabulosos Cadillacs", "Los Piojos",
  "Los Enanitos Verdes", "Los Redondos", "Los Abuelos de la Nada", "Los Ratones Paranoicos", "Los Gardelitos", "Los Tipitos",
  "Eruca Sativa", "Marilina Bertoldi", "Lali", "Tini", "Emilia", "María Becerra", "Nicki Nicole", "Trueno", "Tiago PZK", "Divino Niño",
  "Peces Raros", "Louta", "Dillom", "Mujer Cebra",
  // v0.0.3: vistos en la prueba de v0.0.2 y otros consagrados
  "Los Rodríguez", "Los Caballeros de la Quema", "Fabiana Cantilo", "Los Fundamentalistas del Aire Acondicionado", "Juana Molina",
  "Los Espíritus", "Moris", "Litto Nebbia", "Los Gatos", "Color Humano", "Aquelarre", "David Lebón", "Pedro Aznar", "Nito Mestre",
  "Celeste Carballo", "Raúl Porchetto", "Los Brujos", "Juana la Loca", "Peligrosos Gorriones", "Man Ray", "Hilda Lizarazu",
  "Los Twist", "G.I.T.", "Suéter", "Fricción", "Los Violadores", "2 Minutos", "Flema", "Cadena Perpetua", "Expulsados", "Carajo",
  "Cielo Razzo", "Vicentico", "Fidel Nadal", "Todos Tus Muertos", "Illya Kuryaki and the Valderramas", "Dante Spinetta",
  "Emmanuel Horvilleur", "Nonpalidece", "Dread Mar I", "Los Natas", "Rosal", "Valle de Muñecas", "Él Mató a un Policía Motorizado",
  "Las Ligas Menores", "Usted Señalemelo", "Silvestre y la Naranja", "Benito Cerati", "Guillermo Beresñak", "Ricardo Mollo"
].map(norm));
const esConocido = (nombre) => MUY_CONOCIDOS.has(norm(nombre));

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
// ---------- Escena guardada (para Recientes) ----------
// { t: fecha de armado, a: { id: { nombre, img, url, n } } } — n = en cuántas playlists de la escena aparece.
function leerEscena() { try { return JSON.parse(leer("ss_escena") || "") || { t: 0, a: {} }; } catch (e) { return { t: 0, a: {} }; } }
function sumarAEscena(cuenta, info) {
  const e = leerEscena();
  Object.keys(cuenta).forEach((id) => {
    const a = info[id]; if (!a) return;
    const v = e.a[id] || { n: 0 };
    e.a[id] = { nombre: a.name, img: imagen(a), url: a.external_urls && a.external_urls.spotify, n: Math.max(v.n, cuenta[id].n || cuenta[id]) };
  });
  if (!e.t) e.t = Date.now();
  guardar("ss_escena", JSON.stringify(e));
}

// ---------- Playlists: buscar y leer ----------
async function buscarPlaylistsDe(q, offset) {
  const d = await api("/search", { q, type: "playlist", market: MARKET, limit: LIMIT, offset });
  return { total: Math.min((d.playlists && d.playlists.total) || 0, MAX_OFFSET),
    lista: ((d.playlists && d.playlists.items) || []).filter((p) => p && p.owner && p.owner.id !== "spotify") };
}
async function leerPlaylist(id) {
  let d;
  try { d = await api("/playlists/" + id + "/items", { limit: 50, market: MARKET }); }
  catch (e) { d = await api("/playlists/" + id + "/tracks", { limit: 50, market: MARKET }); }
  const cuenta = {};
  (d.items || []).forEach((it) => {
    const t = it && (it.item || it.track);
    if (!t || !t.artists) return;
    t.artists.forEach((a) => { if (a.id) cuenta[a.id] = (cuenta[a.id] || 0) + 1; });
  });
  return cuenta;
}
const deEscena = (p) => { const t = (p.name || "") + " " + (p.description || ""); return RE_PL.test(t) && !RE_PL_NO.test(t); };

// ---------- Estado y pintado ----------
const st = { tab: "escena", escena: ESCENAS[0], ocupado: false };
const cacheInfo = {}; // artistas ya pedidos a /artists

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
  $("resultados").innerHTML = items.length ? items.map(tarjeta).join("") : (titulo ? `<p class="vacio">Sin resultados para esta búsqueda.</p>` : "");
  $("mas").hidden = !extra; if (extra) $("mas").textContent = extra;
}
const imagen = (a) => (a.images && a.images.length ? a.images[a.images.length - 1].url : "");
const desdeArtista = (a, por, sub) => ({ nombre: a.name, img: imagen(a), sub: sub || "", por, url: a.external_urls && a.external_urls.spotify });
async function infoDe(ids) {
  const faltan = ids.filter((x) => !cacheInfo[x]);
  if (faltan.length) Object.assign(cacheInfo, await artistasPorIds(faltan));
  return cacheInfo;
}
function cambiarTab(t) {
  st.tab = t;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === t ? "page" : "false"));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t));
  aviso(""); pintarResultados("", [], null);
}
async function correr(fn) {
  if (st.ocupado) return;
  aviso(""); cargando(true);
  try { await fn(); } catch (e) { aviso(e.message); } finally { cargando(false); }
}

// ---------- 1. Escena: artistas de playlists de usuarios sobre el tema ----------
let esc1 = null; // { q, offset, total, cola: [playlists], leidas: Set, cuenta: { id: { n, temas } } }
async function buscarEscena(seguir) {
  const q = st.escena;
  if (!seguir || !esc1 || esc1.q !== q) esc1 = { q, offset: 0, total: null, cola: [], leidas: new Set(), cuenta: {}, nPl: 0 };
  let leidasAhora = 0;
  while (leidasAhora < PL_POR_TANDA) {
    if (!esc1.cola.length) {
      if (esc1.total !== null && esc1.offset >= esc1.total) break;
      const r = await buscarPlaylistsDe(q, esc1.offset);
      esc1.total = r.total; esc1.offset += LIMIT;
      esc1.cola = r.lista.filter((p) => deEscena(p) && !esc1.leidas.has(p.id));
      if (!r.lista.length) break;
      continue;
    }
    const p = esc1.cola.shift(); esc1.leidas.add(p.id);
    const c = await leerPlaylist(p.id);
    Object.keys(c).forEach((id) => { const v = (esc1.cuenta[id] = esc1.cuenta[id] || { n: 0, temas: 0 }); v.n++; v.temas += c[id]; });
    leidasAhora++; esc1.nPl++;
  }
  const info = await infoDe(Object.keys(esc1.cuenta));
  sumarAEscena(esc1.cuenta, info);
  pintarEscena();
  if (!esc1.nPl) aviso("No encontré playlists de usuarios sobre «" + q + "».");
}
function pintarEscena() {
  const ids = Object.keys(esc1.cuenta), info = cacheInfo;
  const ocultar = $("escFiltro").checked;
  const items = ids.filter((id) => info[id] && !(ocultar && esConocido(info[id].name)))
    .sort((a, b) => esc1.cuenta[b].n - esc1.cuenta[a].n || esc1.cuenta[a].temas - esc1.cuenta[b].temas)
    .map((id) => { const v = esc1.cuenta[id]; return desdeArtista(info[id], `En ${v.n} de ${esc1.nPl} playlists leídas`); });
  const hayMas = esc1.cola.length > 0 || esc1.total === null || esc1.offset < esc1.total;
  pintarResultados("Escena · " + esc1.q, items, hayMas ? "Leer más playlists" : null);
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
  const info = await infoDe(ids);
  const items = ids.filter((x) => info[x]).sort((a, b) => cuenta[b].temas.length - cuenta[a].temas.length)
    .map((x) => desdeArtista(info[x], "Comparten «" + cuenta[x].temas.slice(0, 2).join("», «") + "»", esConocido(info[x].name) ? "Muy conocido" : ""));
  pintarResultados("Colaboradores de " + nombre, items, null);
}

// ---------- 3. Playlists de la escena ----------
async function buscarPlaylists() {
  const texto = $("plTexto").value.trim() || "rock argentino emergente";
  const { lista } = await buscarPlaylistsDe(texto, 0);
  $("plOpciones").innerHTML = lista.map((p) => `<button type="button" class="opcion pl" data-pl="${esc(p.id)}" data-nom="${esc(p.name)}" data-esc="${deEscena(p) ? 1 : 0}"><b>${esc(p.name)}</b><span>de ${esc(p.owner.display_name || p.owner.id)}${p.tracks || p.items ? " · " + ((p.items || p.tracks).total) + " temas" : ""}</span></button>`).join("") ||
    `<p class="vacio">No encontré playlists de usuarios con esas palabras.</p>`;
  pintarResultados("", [], null);
}
async function artistasDePlaylist(id, nombre, esEscena) {
  const cuenta = await leerPlaylist(id);
  const info = await infoDe(Object.keys(cuenta));
  if (esEscena) sumarAEscena(cuenta, info);
  let lista = Object.keys(cuenta).filter((x) => info[x]);
  const total = lista.length;
  if ($("plFiltro").checked) lista = lista.filter((x) => !esConocido(info[x].name));
  const items = lista.sort((a, b) => cuenta[b] - cuenta[a]).map((x) => desdeArtista(info[x], `En «${nombre}» · ${cuenta[x]} tema${cuenta[x] > 1 ? "s" : ""}`));
  pintarResultados("Artistas de la playlist", items, null);
  if (!items.length && total) aviso("Todos los artistas de esta playlist son muy conocidos. Destildá «Ocultar los muy conocidos» para verlos.");
}

// ---------- 4. Lanzamientos recientes de la escena ----------
let rec = null; // { candidatos: [ids], pos, items: [] }
async function armarEscenaBase() {
  for (const q of BASE_ESCENA) {
    const { lista } = await buscarPlaylistsDe(q, 0);
    for (const p of lista.filter(deEscena).slice(0, 4)) {
      const c = await leerPlaylist(p.id);
      const info = await infoDe(Object.keys(c));
      sumarAEscena(c, info);
    }
  }
}
async function enTandas(lista, n, fn) {
  const fuera = [];
  for (let i = 0; i < lista.length; i += n) fuera.push(...await Promise.all(lista.slice(i, i + n).map(fn)));
  return fuera;
}
async function buscarRecientes(seguir) {
  if (!seguir || !rec) {
    let e = leerEscena();
    const vieja = Date.now() - e.t > 3 * 864e5;
    if (vieja) { guardar("ss_escena", null); e = { t: 0, a: {} }; }
    if (!e.base) {
      $("cargando").textContent = "Armando la escena con playlists de usuarios…";
      await armarEscenaBase(); e = leerEscena(); e.base = true; guardar("ss_escena", JSON.stringify(e));
    }
    const candidatos = Object.keys(e.a).filter((id) => !esConocido(e.a[id].nombre)).sort((a, b) => e.a[b].n - e.a[a].n);
    rec = { candidatos, pos: 0, items: [], escena: e.a };
  }
  $("cargando").textContent = "Revisando lanzamientos de la escena…";
  const desde = new Date(Date.now() - DIAS_RECIENTES * 864e5).toISOString().slice(0, 10);
  const tanda = rec.candidatos.slice(rec.pos, rec.pos + ART_POR_TANDA); rec.pos += tanda.length;
  const vistos = new Set(rec.items.map((x) => x.id));
  const res = await enTandas(tanda, 4, (id) => api("/artists/" + id + "/albums", { include_groups: "album,single", market: MARKET, limit: LIMIT }).catch(() => ({ items: [] })));
  res.forEach((d, i) => {
    (d.items || []).forEach((al) => {
      if (!al || vistos.has(al.id) || al.release_date_precision !== "day" || al.release_date < desde) return;
      vistos.add(al.id);
      const a = rec.escena[tanda[i]] || {};
      rec.items.push({
        id: al.id, fecha: al.release_date, nombre: al.name,
        img: al.images && al.images.length ? al.images[al.images.length - 1].url : "",
        sub: al.artists.map((x) => x.name).join(", ") + " · " + ({ album: "Disco", single: "Simple", compilation: "Compilado" }[al.album_type] || al.album_type) + " · " + al.release_date,
        por: a.n ? `Escena: en ${a.n} playlist${a.n > 1 ? "s" : ""}` : "", url: al.external_urls && al.external_urls.spotify
      });
    });
  });
  rec.items.sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  pintarRecientes();
  $("cargando").textContent = "Buscando en Spotify…";
}
function pintarRecientes() {
  const filtro = norm($("recTexto").value);
  const items = filtro ? rec.items.filter((x) => norm(x.nombre + " " + x.sub).includes(filtro)) : rec.items;
  const hayMas = rec.pos < rec.candidatos.length;
  pintarResultados(`Lanzamientos de los últimos ${DIAS_RECIENTES} días`, items, hayMas ? "Revisar más artistas" : null);
  $("resCuenta").textContent = (items.length ? items.length + " resultados · " : "") + `${rec.pos} de ${rec.candidatos.length} artistas revisados`;
  if (!items.length && hayMas) aviso(filtro ? "Ningún lanzamiento revisado coincide con esas palabras. Probá «Revisar más artistas»." : "En esta tanda no hubo lanzamientos recientes. Probá «Revisar más artistas».");
}

// ---------- Arranque ----------
function iniciar() {
  $("chips").innerHTML = ESCENAS.map((g) => `<button type="button" class="chip" data-gen="${esc(g)}" aria-pressed="${g === st.escena}">${esc(g)}</button>`).join("");
  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-gen]"); if (!b) return;
    st.escena = b.dataset.gen;
    document.querySelectorAll("[data-gen]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.gen === st.escena));
    correr(() => buscarEscena(false));
  });
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => cambiarTab(b.dataset.tab)));
  $("entrar").addEventListener("click", entrar); $("entrar2").addEventListener("click", entrar);
  $("salir").addEventListener("click", salir);
  $("escenaBuscar").addEventListener("click", () => correr(() => buscarEscena(false)));
  $("escFiltro").addEventListener("change", () => { if (esc1 && esc1.nPl) pintarEscena(); });
  $("refForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarReferencia); });
  $("refOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-ref]"); if (b) correr(() => colaboradores(b.dataset.ref, b.dataset.nom)); });
  $("plForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarPlaylists); });
  $("plOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-pl]"); if (b) correr(() => artistasDePlaylist(b.dataset.pl, b.dataset.nom, b.dataset.esc === "1")); });
  $("recForm").addEventListener("submit", (e) => { e.preventDefault(); if (rec) { aviso(""); pintarRecientes(); } else correr(() => buscarRecientes(false)); });
  $("mas").addEventListener("click", () => correr(() => (st.tab === "escena" ? buscarEscena(true) : buscarRecientes(true))));
  cambiarTab("escena");
  volverDeSpotify().finally(pintarSesion);
}
iniciar();
