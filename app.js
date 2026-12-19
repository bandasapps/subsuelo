// Subsuelo — descubrir artistas poco escuchados (rock argentino), sin cuenta.
// Datos: API pública de Deezer (catálogo que suben las distribuidoras; sin clave ni login, vía JSONP)
// y MusicBrainz (país del artista, cuando está cargado). Spotify queda solo como link para escuchar.
"use strict";

const DZ = "https://api.deezer.com";
const MB = "https://musicbrainz.org/ws/2";
const DZ_LIMIT = 25;        // resultados por búsqueda de playlists
const DZ_PAUSA = 120;       // ms entre llamadas a Deezer (límite: 50 cada 5 s)
const MB_PAUSA = 1100;      // MusicBrainz pide 1 consulta por segundo
const INFO_POR_TANDA = 80;  // artistas a los que se les piden los fans por tanda

const ESCENAS = ["rock argentino", "rock nacional", "rock under argentino", "rock emergente argentino",
  "bandas emergentes argentinas", "rock autogestivo", "rock independiente argentino",
  "indie argentino", "punk argentino", "stoner argentino", "post punk argentino", "metal argentino",
  "rock platense", "rock rosarino", "rock cordobés", "rock mendocino"];
const BASE_ESCENA = ["rock argentino", "rock under argentino", "rock emergente argentino"]; // para armar la escena de Recientes
const RE_PL = /rock|autogestiv|platense|rosarin|cordob|mendocin|conurbano|rocanrol|punk|metal|indie|under|emergent|stoner|psicod|garage|grunge|post|alternativ|nacional|argentin|banda|barrial|blues|shoegaze|noise|hardcore|emo|surf|autogestion|independient|nuev[oa]s? (bandas|artistas)|descubr/i;
// Playlists de clásicos o éxitos: traen sobre todo a los consagrados, no cuentan como escena.
const RE_PL_NO = /cl[aá]sic|hits|[eé]xitos|grandes|leyendas|esencial|himnos|mejores|best of|top \d|\b(60|70|80|90)s?\b|d[eé]cada|ochentas|noventas|historia del rock|tribut/i;
const PL_POR_TANDA = 3;     // playlists que se leen por cada «Buscar» / «Leer más»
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
const leerJSON = (k, def) => { try { return JSON.parse(leer(k) || "") || def; } catch (e) { return def; } };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtN = (n) => Number(n).toLocaleString("es-AR");
["ss_token", "ss_refresh", "ss_vence", "ss_verif", "ss_estado", "ss_escena"].forEach((k) => guardar(k, null)); // restos de la versión con Spotify

// ---------- Deezer (JSONP: la API no habilita CORS) ----------
let dzCola = Promise.resolve(), dzN = 0;
function jsonp(url) {
  return new Promise((ok, mal) => {
    const cb = "dz_cb_" + (++dzN) + "_" + Date.now();
    const s = document.createElement("script");
    const fin = () => { delete window[cb]; s.remove(); clearTimeout(t); };
    const t = setTimeout(() => { fin(); mal(new Error("Deezer no respondió. Revisá la conexión y probá de nuevo.")); }, 15000);
    window[cb] = (d) => { fin(); ok(d); };
    s.onerror = () => { fin(); mal(new Error("No se pudo consultar Deezer.")); };
    s.src = url + (url.includes("?") ? "&" : "?") + "output=jsonp&callback=" + cb;
    document.head.appendChild(s);
  });
}
function dz(ruta, params) {
  const url = DZ + ruta + (params ? "?" + new URLSearchParams(params) : "");
  const paso = dzCola.then(async () => {
    for (let intento = 0; intento < 3; intento++) {
      const d = await jsonp(url);
      if (d && d.error) {
        if (d.error.code === 4) { await dormir(5200); continue; } // cuota: esperar y reintentar
        if (d.error.code === 800) return { data: [] };             // no encontrado
        throw new Error("Deezer respondió: " + (d.error.message || d.error.type));
      }
      return d;
    }
    throw new Error("Deezer pidió esperar unos segundos antes de seguir buscando.");
  });
  dzCola = paso.catch(() => {}).then(() => dormir(DZ_PAUSA));
  return paso;
}

// ---------- Fans por artista (caché 3 días) ----------
const DIAS3 = 3 * 864e5;
const fans = leerJSON("ss_fans", {}); // { id: { f, nombre, img, url, t } }
function guardarFans() {
  const ahora = Date.now();
  Object.keys(fans).forEach((k) => { if (ahora - fans[k].t > DIAS3) delete fans[k]; });
  guardar("ss_fans", JSON.stringify(fans));
}
function anotar(a) { // artista completo de Deezer (con nb_fan)
  if (!a || !a.id) return;
  fans[a.id] = { f: a.nb_fan ?? null, nombre: a.name, img: a.picture_small || "", url: a.link || "", t: Date.now() };
}
async function asegurarFans(ids, max) {
  const faltan = ids.filter((id) => !fans[id]).slice(0, max ?? INFO_POR_TANDA);
  for (const id of faltan) {
    try { anotar(await dz("/artist/" + id)); } catch (e) { /* se reintenta en la próxima tanda */ }
  }
  if (faltan.length) guardarFans();
  return faltan.length;
}

// ---------- Índice de escuchas (rank de Deezer, caché 3 días) ----------
// Deezer no publica reproducciones: cada tema trae un «rank» (0 a ~1.000.000) que sube con las escuchas.
// Se guarda el más alto visto en playlists y, para los que se muestran, el de su tema más escuchado.
const ranks = leerJSON("ss_rank", {}); // { id: { r, top: bool, t } }
function guardarRanks() {
  const ahora = Date.now();
  Object.keys(ranks).forEach((k) => { if (ahora - ranks[k].t > DIAS3) delete ranks[k]; });
  guardar("ss_rank", JSON.stringify(ranks));
}
function anotarRank(id, r, top) {
  if (!id || r == null) return;
  const v = ranks[id];
  if (!v || Date.now() - v.t > DIAS3) ranks[id] = { r: +r, top: !!top, t: Date.now() };
  else { v.r = Math.max(v.r, +r); if (top) v.top = true; }
}
const rankDe = (id) => (ranks[id] ? ranks[id].r : null);
const rkCola = []; let rkCorriendo = false;
function pedirRanks(ids) {
  ids.forEach((id) => { if (id && !(ranks[id] && ranks[id].top) && !rkCola.includes(id)) rkCola.push(id); });
  if (!rkCorriendo && rkCola.length) correrRanks();
}
async function correrRanks() {
  rkCorriendo = true; let n = 0;
  while (rkCola.length) {
    const id = rkCola.shift();
    try {
      const d = await dz("/artist/" + id + "/top", { limit: 1 });
      const t = (d.data || [])[0];
      anotarRank(id, t ? t.rank || 0 : 0, true);
      if (++n % 6 === 0) { guardarRanks(); repintar(); }
    } catch (e) { /* sin dato */ }
  }
  guardarRanks(); rkCorriendo = false;
  if (n) repintar();
}

// ---------- Rankings de Deezer (charts): los que están ahí no son poco escuchados ----------
let enCharts = new Set((leerJSON("ss_chart", { t: 0, ids: [] }).ids || []).map(String));
async function cargarCharts() {
  const c = leerJSON("ss_chart", { t: 0, ids: [] });
  if (Date.now() - c.t < DIAS3 && c.ids.length) return;
  const ids = [];
  for (const g of [0, 152]) { // 0 = general, 152 = rock
    try { const d = await dz("/chart/" + g + "/artists", { limit: 100 }); (d.data || []).forEach((a) => ids.push(String(a.id))); } catch (e) {}
  }
  if (ids.length) { enCharts = new Set(ids); guardar("ss_chart", JSON.stringify({ t: Date.now(), ids })); repintar(); }
}

// ---------- Ocultados a mano («Ya lo conozco») ----------
const ocultos = leerJSON("ss_ocultos", {}); // { id: nombre }
const guardarOcultos = () => guardar("ss_ocultos", JSON.stringify(ocultos));
function pintarOcultos() {
  const ids = Object.keys(ocultos);
  $("ocultosCuenta").textContent = ids.length ? `${ids.length} ocultado${ids.length > 1 ? "s" : ""} por vos` : "Ninguno todavía";
  $("ocultosLista").innerHTML = ids.map((id) => `<button type="button" class="chip" data-mostrar="${esc(id)}" title="Volver a mostrar">${esc(ocultos[id])} ✕</button>`).join("");
  $("ocultosBox").hidden = !ids.length;
}

// ---------- País con MusicBrainz (caché 30 días, de a 1 por segundo) ----------
const paises = leerJSON("ss_pais", {}); // { nombreNormalizado: { p: "AR" | "CL" | "", t } }
const mbCola = [], mbReint = {}; let mbCorriendo = false;
const paisDe = (nombre) => { const v = paises[norm(nombre)]; return v && Date.now() - v.t < 30 * 864e5 ? v.p : undefined; };
function pedirPaises(nombres) {
  nombres.forEach((n) => { if (paisDe(n) === undefined && !mbCola.includes(n)) mbCola.push(n); });
  if (!mbCorriendo) correrMB();
}
async function correrMB() {
  mbCorriendo = true;
  let cambios = 0;
  while (mbCola.length) {
    const nombre = mbCola.shift();
    if (paisDe(nombre) !== undefined) continue;
    try {
      const r = await fetch(MB + "/artist?" + new URLSearchParams({ query: 'artist:"' + nombre.replace(/"/g, "") + '"', fmt: "json", limit: 5 }));
      if (r.status === 503) { // MusicBrainz ocupado: hasta 3 reintentos por nombre
        mbReint[nombre] = (mbReint[nombre] || 0) + 1;
        if (mbReint[nombre] <= 3) mbCola.push(nombre);
        await dormir(3000); continue;
      }
      const d = await r.json();
      const iguales = (d.artists || []).filter((a) => a.score >= 90 && norm(a.name) === norm(nombre));
      const pais = (a) => a.country || (a.area && a.area.name === "Argentina" ? "AR" : "");
      // Con homónimos no se decide: solo se marca otro país si hay un único artista con ese nombre.
      const p = iguales.some((a) => pais(a) === "AR") ? "AR" : (iguales.length === 1 ? pais(iguales[0]) : "");
      paises[norm(nombre)] = { p, t: Date.now() };
      if (++cambios % 5 === 0) { guardar("ss_pais", JSON.stringify(paises)); repintar(); }
    } catch (e) { /* sin dato de país */ }
    await dormir(MB_PAUSA);
  }
  guardar("ss_pais", JSON.stringify(paises));
  mbCorriendo = false;
  if (cambios) repintar();
}

// ---------- Filtros comunes ----------
function maxFans() { const v = +$("fFans").value; return v > 0 ? v : Infinity; }
function maxRank() { const v = +$("fRank").value; return v > 0 ? v : Infinity; }
function pasa(nombre, id) {
  if (id != null && ocultos[id]) return false;
  if ($("fConocidos").checked && (esConocido(nombre) || (id != null && enCharts.has(String(id))))) return false;
  const f = id != null && fans[id] ? fans[id].f : null;
  if (f != null && f > maxFans()) return false;
  const r = id != null ? rankDe(id) : null;
  if (r != null && r > maxRank()) return false;
  const txt = norm($("fTexto").value);
  if (txt && !norm(nombre).includes(txt)) return false;
  if ($("fPais").checked) { const p = paisDe(nombre); if (p && p !== "AR") return false; }
  return true;
}
function etiquetas(nombre, id) {
  const f = id != null && fans[id] ? fans[id].f : null;
  const p = paisDe(nombre);
  const r = id != null ? rankDe(id) : null;
  return [f != null ? fmtN(f) + " fans en Deezer" : "", r != null ? "índice " + fmtN(r) : "", p === "AR" ? "Argentina" : p ? "MusicBrainz: " + p + " (¿homónimo?)" : ""].filter(Boolean).join(" · ");
}

// ---------- Orden de la lista ----------
// «escuchas» (por defecto): menor índice de escuchas primero y, si empatan, menos fans. Sin dato: al final.
function ordenar(lista, idDe, nombreDe) {
  const modo = $("fOrden").value;
  if (modo === "original") return lista;
  const F = (x) => { const v = fans[idDe(x)]; return v && v.f != null ? v.f : Infinity; };
  const R = (x) => { const v = rankDe(idDe(x)); return v != null ? v : Infinity; };
  const cmp = {
    escuchas: (a, b) => R(a) - R(b) || F(a) - F(b),
    fans: (a, b) => F(a) - F(b) || R(a) - R(b),
    fansDesc: (a, b) => (F(b) === Infinity ? -1 : F(b)) - (F(a) === Infinity ? -1 : F(a)),
    nombre: (a, b) => norm(nombreDe(a)).localeCompare(norm(nombreDe(b)), "es")
  }[modo];
  return cmp ? lista.map((x, i) => [x, i]).sort((a, b) => cmp(a[0], b[0]) || a[1] - b[1]).map((x) => x[0]) : lista;
}

// ---------- Escena guardada (para Recientes) ----------
// { t, base, a: { id: { nombre, n } } } — n = en cuántas playlists de la escena aparece.
function leerEscena() { return leerJSON("ss_escena2", { t: 0, a: {} }); }
function sumarAEscena(cuenta, nombres) {
  const e = leerEscena();
  Object.keys(cuenta).forEach((id) => {
    const v = e.a[id] || { n: 0 };
    e.a[id] = { nombre: nombres[id], n: Math.max(v.n, cuenta[id].n || 1) };
  });
  if (!e.t) e.t = Date.now();
  guardar("ss_escena2", JSON.stringify(e));
}

// ---------- Playlists: buscar y leer ----------
const deEscena = (p) => RE_PL.test(p.title || "") && !RE_PL_NO.test(p.title || "");
const deUsuario = (p) => p && p.user && !/deezer/i.test(p.user.name || "");
async function buscarPlaylistsDe(q, index) {
  const d = await dz("/search/playlist", { q, index, limit: DZ_LIMIT });
  return { total: d.total || 0, lista: (d.data || []).filter(deUsuario) };
}
async function leerPlaylist(id) {
  const d = await dz("/playlist/" + id + "/tracks", { limit: 100 });
  const cuenta = {}, nombres = {};
  (d.data || []).forEach((t) => {
    const a = t && t.artist; if (!a || !a.id) return;
    cuenta[a.id] = (cuenta[a.id] || 0) + 1; nombres[a.id] = a.name;
    if (t.rank != null) anotarRank(a.id, t.rank, false);
  });
  guardarRanks();
  return { cuenta, nombres };
}

// ---------- Estado y pintado ----------
const st = { tab: "escena", escena: ESCENAS[0], ocupado: false, vista: null };
function aviso(t) { const el = $("aviso"); el.textContent = t || ""; el.hidden = !t; }
function cargando(on, txt) {
  st.ocupado = on; $("cargando").hidden = !on; if (txt) $("cargando").textContent = txt;
  document.querySelectorAll("[data-busca]").forEach((b) => (b.disabled = on));
}
const linkBandcamp = (nombre) => "https://bandcamp.com/search?item_type=b&q=" + encodeURIComponent(nombre);
const linkSpotify = (nombre) => "https://open.spotify.com/search/" + encodeURIComponent(nombre);
function tarjeta(item) {
  const img = item.img ? `<img src="${esc(item.img)}" alt="" loading="lazy">` : `<span aria-hidden="true">${esc((item.nombre || "?").replace(/^(Los|Las|La|El) /, "").charAt(0))}</span>`;
  const sp = item.spotify || item.nombre;
  return `<article class="item"><div class="tapa">${img}</div><div class="txt"><b>${esc(item.nombre)}</b>` +
    (item.sub ? `<span>${esc(item.sub)}</span>` : "") + (item.por ? `<em>${esc(item.por)}</em>` : "") +
    `<span class="links">${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener">Deezer</a>` : ""}<a href="${esc(linkSpotify(sp))}" target="_blank" rel="noopener">Spotify</a>` +
    `<a href="${esc(linkBandcamp(item.artista || item.nombre))}" target="_blank" rel="noopener">Bandcamp</a>` +
    (item.ocultarId ? `<button type="button" class="ocultar" data-ocultar="${esc(item.ocultarId)}" data-nom="${esc(item.artista || item.nombre)}">Ya lo conozco</button>` : "") + `</span>` +
    `</div>${item.url ? `<a class="play" href="${esc(item.url)}" target="_blank" rel="noopener" aria-label="Escuchar ${esc(item.nombre)} en Deezer"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></a>` : ""}</article>`;
}
function pintarResultados(titulo, items, extra, cuentaTxt) {
  $("resTitulo").textContent = titulo;
  $("resCuenta").textContent = cuentaTxt || (items.length ? items.length + " resultados" : "");
  $("resultados").innerHTML = items.length ? items.map(tarjeta).join("") : (titulo ? `<p class="vacio">Sin resultados con estos filtros.</p>` : "");
  $("mas").hidden = !extra; if (extra) $("mas").textContent = extra;
}
// Artistas: [{ id, nombre, por }] → filtra, pinta y pide el país de los que se muestran.
function pintarArtistas(titulo, lista, extra) {
  const visibles = ordenar(lista.filter((a) => pasa(a.nombre, a.id)), (a) => a.id, (a) => a.nombre);
  const items = visibles.map((a) => {
    const i = fans[a.id] || {};
    return { nombre: a.nombre, img: i.img, url: i.url || (a.id ? "https://www.deezer.com/artist/" + a.id : ""), sub: etiquetas(a.nombre, a.id), por: a.por, ocultarId: a.id };
  });
  const ocultos = lista.length - visibles.length;
  pintarResultados(titulo, items, extra, (items.length ? items.length + " resultados" : "") + (ocultos ? ` · ${ocultos} ocultos por los filtros` : ""));
  pedirPaises(visibles.slice(0, 40).map((a) => a.nombre));
  pedirRanks(visibles.slice(0, 40).map((a) => a.id));
  if (!items.length && ocultos) aviso("Todos los artistas encontrados quedan afuera por los filtros. Probá con un tope de fans más alto o destildá alguno.");
}
function repintar() { if (st.vista) st.vista(); }
function cambiarTab(t) {
  st.tab = t; st.vista = null;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === t ? "page" : "false"));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t));
  aviso(""); pintarResultados("", [], null);
}
async function correr(fn, txt) {
  if (st.ocupado) return;
  aviso(""); cargando(true, txt || "Buscando en Deezer…");
  try { await fn(); } catch (e) { aviso(e.message); } finally { cargando(false); }
}

// ---------- 1. Escena: artistas de playlists de usuarios sobre el tema ----------
let esc1 = null; // { q, index, total, cola, leidas, cuenta: { id: { n, temas } }, nombres, nPl, pls: { pid: { ids, user } }, curadores }
const CURADOR_MEDIANA = 1500; // si la mitad de los artistas de una playlist tiene menos fans que esto, se siguen las otras playlists de quien la armó
function mediana(nums) { const v = nums.slice().sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : Infinity; }
async function seguirCuradores() {
  for (const pid of Object.keys(esc1.pls)) {
    const pl = esc1.pls[pid];
    if (pl.revisada || !pl.user || esc1.curadores.has(pl.user.id)) continue;
    const f = pl.ids.map((id) => fans[id] && fans[id].f).filter((x) => x != null);
    if (f.length < 4) continue;
    pl.revisada = true;
    if (mediana(f) > CURADOR_MEDIANA) continue;
    esc1.curadores.add(pl.user.id);
    const d = await dz("/user/" + pl.user.id + "/playlists", { limit: 50 }).catch(() => ({ data: [] }));
    const nuevas = (d.data || []).filter((p) => deEscena(p) && !esc1.leidas.has(p.id) && !esc1.cola.some((q) => q.id === p.id))
      .map((p) => ({ ...p, user: p.user || p.creator || pl.user, curador: pl.user.name }));
    esc1.cola.unshift(...nuevas); // prioridad: playlists de curadores de under
    esc1.nCur += nuevas.length ? 1 : 0;
  }
}
async function buscarEscena(seguir) {
  const q = st.escena;
  if (!seguir || !esc1 || esc1.q !== q) esc1 = { q, index: 0, total: null, cola: [], leidas: new Set(), cuenta: {}, nombres: {}, nPl: 0, pls: {}, curadores: new Set(), nCur: 0 };
  let leidasAhora = 0, paginas = 0;
  while (leidasAhora < PL_POR_TANDA) {
    if (!esc1.cola.length) {
      if (esc1.total !== null && esc1.index >= esc1.total) break;
      if (++paginas > 4) break; // no recorrer páginas sin fin buscando playlists de escena
      const r = await buscarPlaylistsDe(q, esc1.index);
      esc1.total = r.total; esc1.index += DZ_LIMIT;
      esc1.cola = r.lista.filter((p) => deEscena(p) && !esc1.leidas.has(p.id));
      if (!r.total || esc1.index >= esc1.total && !esc1.cola.length) break;
      continue;
    }
    const p = esc1.cola.shift(); esc1.leidas.add(p.id);
    const { cuenta, nombres } = await leerPlaylist(p.id);
    esc1.pls[p.id] = { ids: Object.keys(cuenta), user: p.user || null };
    Object.keys(cuenta).forEach((id) => { const v = (esc1.cuenta[id] = esc1.cuenta[id] || { n: 0, temas: 0 }); v.n++; v.temas += cuenta[id]; });
    Object.assign(esc1.nombres, nombres);
    leidasAhora++; esc1.nPl++;
  }
  sumarAEscena(esc1.cuenta, esc1.nombres);
  const orden = ordenEscena().filter((id) => !($("fConocidos").checked && esConocido(esc1.nombres[id])));
  $("cargando").textContent = "Consultando los fans de cada artista…";
  await asegurarFans(orden);
  await seguirCuradores();
  st.vista = pintarEscena; pintarEscena();
  if (!esc1.nPl) aviso("No encontré playlists de usuarios sobre «" + q + "».");
}
const ordenEscena = () => Object.keys(esc1.cuenta).sort((a, b) => esc1.cuenta[b].n - esc1.cuenta[a].n || esc1.cuenta[a].temas - esc1.cuenta[b].temas);
function pintarEscena() {
  const lista = ordenEscena().filter((id) => fans[id]).map((id) => ({ id, nombre: esc1.nombres[id], por: `En ${esc1.cuenta[id].n} de ${esc1.nPl} playlists leídas` }));
  const hayMas = esc1.cola.length > 0 || esc1.total === null || esc1.index < esc1.total || ordenEscena().some((id) => !fans[id]);
  pintarArtistas("Escena · " + esc1.q + (esc1.nCur ? ` · ${esc1.nCur} curador${esc1.nCur > 1 ? "es" : ""} de under` : ""), lista, hayMas ? "Leer más playlists" : null);
}

// ---------- 2. Desde un artista: parecidos (artistas relacionados de Deezer) ----------
async function buscarReferencia() {
  const texto = $("refTexto").value.trim();
  if (!texto) { aviso("Escribí el nombre de un artista."); return; }
  const d = await dz("/search/artist", { q: texto, limit: 6 });
  const lista = d.data || [];
  lista.forEach(anotar); guardarFans();
  $("refOpciones").innerHTML = lista.map((a) => `<button type="button" class="opcion pl" data-ref="${esc(a.id)}" data-nom="${esc(a.name)}"><b>${esc(a.name)}</b><span>${fmtN(a.nb_fan || 0)} fans en Deezer</span></button>`).join("") ||
    `<p class="vacio">No encontré artistas con ese nombre.</p>`;
  pintarResultados("", [], null);
}
async function parecidos(id, nombre) {
  const d = await dz("/artist/" + id + "/related", { limit: 50 });
  const lista = (d.data || []);
  lista.forEach(anotar); guardarFans();
  const art = lista.map((a) => ({ id: a.id, nombre: a.name, por: "Parecido a " + nombre }));
  st.vista = () => pintarArtistas("Parecidos a " + nombre, art, null); repintar();
  if (!lista.length) aviso("Deezer no tiene artistas relacionados para " + nombre + ".");
}

// ---------- 3. Playlists de la escena ----------
async function buscarPlaylists() {
  const texto = $("plTexto").value.trim() || "rock argentino emergente";
  const { lista } = await buscarPlaylistsDe(texto, 0);
  $("plOpciones").innerHTML = lista.map((p) => `<button type="button" class="opcion pl" data-pl="${esc(p.id)}" data-nom="${esc(p.title)}" data-esc="${deEscena(p) ? 1 : 0}"><b>${esc(p.title)}</b><span>de ${esc(p.user.name)}${p.nb_tracks ? " · " + p.nb_tracks + " temas" : ""}</span></button>`).join("") ||
    `<p class="vacio">No encontré playlists de usuarios con esas palabras.</p>`;
  pintarResultados("", [], null);
}
async function artistasDePlaylist(id, nombre, esEscena) {
  const { cuenta, nombres } = await leerPlaylist(id);
  if (esEscena) sumarAEscena(cuenta, nombres);
  const orden = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]);
  $("cargando").textContent = "Consultando los fans de cada artista…";
  await asegurarFans(orden.filter((x) => !($("fConocidos").checked && esConocido(nombres[x]))), 120);
  const art = orden.filter((x) => fans[x]).map((x) => ({ id: x, nombre: nombres[x], por: `En «${nombre}» · ${cuenta[x]} tema${cuenta[x] > 1 ? "s" : ""}` }));
  st.vista = () => pintarArtistas("Artistas de la playlist", art, null); repintar();
}

// ---------- 4. Lanzamientos recientes de la escena ----------
let rec = null; // { candidatos: [ids], pos, items: [], escena }
async function armarEscenaBase() {
  for (const q of BASE_ESCENA) {
    const { lista } = await buscarPlaylistsDe(q, 0);
    for (const p of lista.filter(deEscena).slice(0, 4)) {
      const { cuenta, nombres } = await leerPlaylist(p.id);
      sumarAEscena(cuenta, nombres);
    }
  }
}
async function buscarRecientes(seguir) {
  if (!seguir || !rec) {
    let e = leerEscena();
    if (Date.now() - e.t > DIAS3) { guardar("ss_escena2", null); e = { t: 0, a: {} }; }
    if (!e.base) {
      $("cargando").textContent = "Armando la escena con playlists de usuarios…";
      await armarEscenaBase(); e = leerEscena(); e.base = true; guardar("ss_escena2", JSON.stringify(e));
    }
    const candidatos = Object.keys(e.a).filter((id) => !esConocido(e.a[id].nombre)).sort((a, b) => e.a[b].n - e.a[a].n);
    rec = { candidatos, pos: 0, items: [], escena: e.a };
  }
  $("cargando").textContent = "Revisando lanzamientos de la escena…";
  const desde = new Date(Date.now() - DIAS_RECIENTES * 864e5).toISOString().slice(0, 10);
  const tanda = rec.candidatos.slice(rec.pos, rec.pos + ART_POR_TANDA); rec.pos += tanda.length;
  await asegurarFans(tanda);
  const vistos = new Set(rec.items.map((x) => x.id));
  for (const id of tanda) {
    const a = rec.escena[id] || {};
    if (fans[id] && fans[id].f != null && fans[id].f > maxFans()) continue;
    const d = await dz("/artist/" + id + "/albums", { limit: 10 }).catch(() => ({ data: [] }));
    (d.data || []).forEach((al) => {
      if (!al || vistos.has(al.id) || !al.release_date || al.release_date < desde) return;
      vistos.add(al.id);
      rec.items.push({
        id: al.id, artistaId: id, artista: a.nombre, fecha: al.release_date, nombre: al.title, img: al.cover_small || "", url: al.link || "",
        tipo: ({ album: "Disco", single: "Simple", ep: "EP", compile: "Compilado" }[al.record_type] || al.record_type || "Lanzamiento"),
        por: a.n ? `Escena: en ${a.n} playlist${a.n > 1 ? "s" : ""}` : ""
      });
    });
  }
  rec.items.sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
  st.vista = pintarRecientes; pintarRecientes();
}
function pintarRecientes() {
  const filtro = norm($("recTexto").value);
  const txt = $("fTexto").value; $("fTexto").value = ""; // en Recientes el buscador común mira disco o artista
  const lista0 = rec.items.filter((x) => pasa(x.artista, x.artistaId) && (!filtro || norm(x.nombre + " " + x.artista).includes(filtro)) &&
    (!norm(txt) || norm(x.nombre + " " + x.artista).includes(norm(txt))));
  $("fTexto").value = txt;
  const lista = ordenar(lista0, (x) => x.artistaId, (x) => x.artista);
  pedirRanks([...new Set(lista.slice(0, 40).map((x) => x.artistaId))]);
  const items = lista.map((x) => ({ nombre: x.nombre, img: x.img, url: x.url, spotify: x.artista + " " + x.nombre, artista: x.artista, ocultarId: x.artistaId,
    sub: [x.artista, x.tipo, x.fecha, etiquetas(x.artista, x.artistaId)].filter(Boolean).join(" · "), por: x.por }));
  const hayMas = rec.pos < rec.candidatos.length;
  pintarResultados(`Lanzamientos de los últimos ${DIAS_RECIENTES} días`, items, hayMas ? "Revisar más artistas" : null,
    (items.length ? items.length + " resultados · " : "") + `${rec.pos} de ${rec.candidatos.length} artistas revisados`);
  pedirPaises([...new Set(lista.slice(0, 40).map((x) => x.artista))]);
  if (!items.length && hayMas) aviso(filtro ? "Ningún lanzamiento revisado coincide con esas palabras. Probá «Revisar más artistas»." : "En esta tanda no hubo lanzamientos recientes con estos filtros. Probá «Revisar más artistas».");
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
  const fPais = leer("ss_fpais"); if (fPais !== null) $("fPais").checked = fPais === "1";
  const fFans = leer("ss_fmax"); if (fFans !== null && [...$("fFans").options].some((o) => o.value === fFans)) $("fFans").value = fFans;
  [["fRank", "ss_frank"], ["fOrden", "ss_forden"]].forEach(([id, k]) => { const v = leer(k); if (v !== null && [...$(id).options].some((o) => o.value === v)) $(id).value = v; });
  ["fFans", "fRank", "fOrden", "fConocidos", "fPais"].forEach((id) => $(id).addEventListener("change", () => {
    if (id === "fFans") guardar("ss_fmax", $("fFans").value);
    if (id === "fRank") guardar("ss_frank", $("fRank").value);
    if (id === "fOrden") guardar("ss_forden", $("fOrden").value);
    if (id === "fPais") guardar("ss_fpais", $("fPais").checked ? "1" : "0");
    aviso(""); repintar();
  }));
  let tTexto = 0;
  $("fTexto").addEventListener("input", () => { clearTimeout(tTexto); tTexto = setTimeout(repintar, 200); });
  $("resultados").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ocultar]"); if (!b) return;
    ocultos[b.dataset.ocultar] = b.dataset.nom; guardarOcultos(); pintarOcultos(); repintar();
  });
  $("ocultosLista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mostrar]"); if (!b) return;
    delete ocultos[b.dataset.mostrar]; guardarOcultos(); pintarOcultos(); repintar();
  });
  $("ocultosTodos").addEventListener("click", () => { Object.keys(ocultos).forEach((k) => delete ocultos[k]); guardarOcultos(); pintarOcultos(); repintar(); });
  pintarOcultos();
  cargarCharts();
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => cambiarTab(b.dataset.tab)));
  $("escenaBuscar").addEventListener("click", () => correr(() => buscarEscena(false)));
  $("refForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarReferencia); });
  $("refOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-ref]"); if (b) correr(() => parecidos(b.dataset.ref, b.dataset.nom)); });
  $("plForm").addEventListener("submit", (e) => { e.preventDefault(); correr(buscarPlaylists); });
  $("plOpciones").addEventListener("click", (e) => { const b = e.target.closest("[data-pl]"); if (b) correr(() => artistasDePlaylist(b.dataset.pl, b.dataset.nom, b.dataset.esc === "1")); });
  $("recForm").addEventListener("submit", (e) => { e.preventDefault(); if (rec) { aviso(""); pintarRecientes(); } else correr(() => buscarRecientes(false)); });
  $("mas").addEventListener("click", () => correr(() => (st.tab === "escena" ? buscarEscena(true) : buscarRecientes(true))));
  cambiarTab("escena");
}
iniciar();
