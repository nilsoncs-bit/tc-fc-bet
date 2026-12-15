const API = "/.netlify/functions/game";
let state = null;
let session = JSON.parse(localStorage.getItem("tcfc-session") || "null");
let tab = "mercados";
let slip = [];
let stake = 10;
let adminPw = "";
let loginMsg = "";
let filtroApostas = "todas";
let recibo = null;
let modalNov = null;
let sheet = null;
let statsEscopo = "rodada";
let splash = true;
let primeiraCarga = true;

const $ = (s) => document.querySelector(s);
const odd = (n) => n.toFixed(2).replace(".", ",");
const num1 = (n) => n.toFixed(1).replace(".", ",");
const fx = (id) => state.fixtures.find((f) => f.id === id);
const isSel = (id, market, side, team) =>
  slip.some(
    (l) => l.fixtureId === id && l.market === market && l.side === side && (l.team ?? null) === (team ?? null)
  ) ? "sel" : "";
const me = () => state?.players.find((p) => p.id === session?.user);
// Convidado: só visualiza (não aposta, não desafia, não entra no Admin)
const convidado = () => !!session?.guest;
// "2026-W47" vira "W11 2026" (semana da NFL)
function rotulo(w) {
  if (!w || !state?.nfl || !/^\d{4}-W\d{1,2}$/.test(w)) return w ?? "";
  const idx = (x) => { const [y, n] = x.split("-W").map(Number); return y * 52 + n - 1; };
  const n = state.nfl.semana + idx(w) - idx(state.nfl.base);
  return n >= 1 ? `W${n} ${state.nfl.temporada}` : w;
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem("tcfc-tema", t);
}

function initTheme() {
  const salvo = localStorage.getItem("tcfc-tema");
  const claro = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  document.documentElement.dataset.theme = salvo || (claro ? "light" : "dark");
}

async function load() {
  if (state && (document.hidden || tab === "admin")) return;
  state = await (await fetch(API)).json();
  marcaPlayoff();
  syncTrilha();
  if (primeiraCarga) {
    primeiraCarga = false;
    if (localStorage.getItem("tcfc-novidades-visto") !== NOVIDADES.versao) modalNov = { pagina: 0 };
  }
  render();
}

async function post(body, auth = true) {
  const payload = auth ? { ...body, user: session?.user, pin: session?.pin } : body;
  const r = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (!r.ok) {
    if (r.status === 401 && auth) logout();
    throw new Error(data.error || "Erro");
  }
  return data;
}

async function login(user, pin) {
  const data = await post({ action: "login", user, pin }, false);
  session = { user, pin };
  localStorage.setItem("tcfc-session", JSON.stringify(session));
  loginMsg = data.created ? "PIN criado! Guarde-o para os próximos acessos." : "";
  state = data;
  tab = "mercados";
  render();
  syncTrilha();
}

function entrarConvidado() {
  session = { guest: true };
  localStorage.setItem("tcfc-session", JSON.stringify(session));
  slip = [];
  tab = "mercados";
  render();
}

function logout() {
  session = null;
  localStorage.removeItem("tcfc-session");
  slip = [];
  render();
}

function header() {
  const cur = me();
  return `
  <header class="top">
    <div class="brand"><img src="escudo.png" alt="" class="logo-sm">TOP CARAIO FC</div>
    ${cur ? `<div class="userbox">${cur.emote} ${cur.name}${simbolo(cur.id)}<b>🪙 ${cur.balance}</b></div>` : convidado() ? `<div class="userbox">Convidado</div>` : ""}
  </header>
  ${trilhaBar()}`;
}

// Abertura dos playoffs: guarda no aparelho para a próxima abertura já vir com o anel
function marcaPlayoff() {
  const po = !!state?.playoff?.ativo;
  try { localStorage.setItem("tcfc-playoff", po ? "1" : "0"); } catch {}
  const sp = document.querySelector(".splash");
  if (sp && po) sp.classList.add("playoff");
}

// Trilha sonora: toca em loop para todos. Pausar vale para esta visita; o X some com ela até o admin trocar a música.
const audio = new Audio();
audio.loop = true;
audio.preload = "auto";
let trilhaPausada = false;
const trilhaChave = () => `tcfc-trilha-off-${state?.trilha?.versao}`;
function trilhaRemovida() {
  try { return localStorage.getItem(trilhaChave()) === "1"; } catch { return false; }
}
function syncTrilha() {
  const t = state?.trilha;
  if (!t || trilhaRemovida()) {
    if (!audio.paused) audio.pause();
    return;
  }
  if (audio.dataset.v !== t.versao) {
    audio.src = `${API}?trilha=${t.versao}`;
    audio.dataset.v = t.versao;
  }
  if (!trilhaPausada && audio.paused) audio.play().catch(() => {});
  atualizaTrilhaBar();
}
function trilhaBar() {
  const t = state?.trilha;
  if (!t || trilhaRemovida()) return "";
  return `<div class="trilha-bar"><span class="trilha-nome">🎵 ${t.nome}</span><button class="trilha-btn" data-trilha-pausa aria-label="Tocar ou pausar">${audio.paused ? "▶" : "⏸"}</button><button class="trilha-btn" data-trilha-x aria-label="Remover trilha">✕</button></div>`;
}
function atualizaTrilhaBar() {
  const b = document.querySelector("[data-trilha-pausa]");
  if (b) b.textContent = audio.paused ? "▶" : "⏸";
}
audio.addEventListener("play", atualizaTrilhaBar);
audio.addEventListener("pause", atualizaTrilhaBar);
// O navegador só deixa tocar som depois do primeiro toque na tela
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest?.(".trilha-bar")) return;
  if (!trilhaPausada) syncTrilha();
}, { capture: true });

const TABS = [
  ["mercados", "🏟️", "Mercados"],
  ["futuras", "🔮", "Futuras"],
  ["apostas", "📜", "Apostas"],
  ["tabela", "🏛️", "Tabela"],
  ["placar", "🛡️", "Placar"],
  ["mais", "☰", "Mais"],
];

function tabbar() {
  const ativa = (k) => tab === k || (k === "mais" && (tab === "regras" || tab === "admin" || tab === "estatisticas" || tab === "historia"));
  return `
  <nav class="tabbar">
    ${TABS.map(([k, i, l]) => `<button class="tab ${ativa(k) ? "on" : ""}" data-tab="${k}"><span>${i}</span><small>${l}</small></button>`).join("")}
  </nav>`;
}

function render() {
  if (!state) return;
  let body;
  if (tab === "admin") body = admin();
  else if (tab === "tabela") body = tabela();
  else if (tab === "mais") body = mais();
  else if (tab === "regras") body = regras();
  else if (tab === "futuras") body = futuras();
  else if (tab === "historia") body = historia();
  else if (!session && (tab === "mercados" || tab === "apostas")) body = loginView();
  else if (convidado() && tab === "apostas") body = convidadoApostas();
  else if (convidado() && tab === "admin") body = mais();
  else body = { mercados, apostas, placar, estatisticas }[tab]();
  $("#app").innerHTML =
    header() +
    `<main>${body}</main>` +
    (session && !convidado() && (tab === "mercados" || tab === "futuras") && slip.length ? slipView() : "") +
    tabbar() +
    (recibo ? reciboView() : "") +
    (modalNov ? novidadesView() : "") +
    (sheet ? sheetView() : "") +
    (destaquePendente() && !modalNov ? destaqueView(destaquePendente()) : "");
  if (tab === "historia") document.querySelector(".hist-chips .chip.on")?.scrollIntoView({ inline: "center", block: "nearest" });
}

let toqueX = null;
document.addEventListener("touchstart", (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!modalNov || toqueX === null) return;
  const dx = e.changedTouches[0].clientX - toqueX;
  toqueX = null;
  const total = NOVIDADES.paginas.length;
  if (dx < -50 && modalNov.pagina < total - 1) { modalNov.pagina++; render(); }
  if (dx > 50 && modalNov.pagina > 0) { modalNov.pagina--; render(); }
});
