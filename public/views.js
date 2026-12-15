function loginView() {
  return `
  <img src="escudo.png" class="logo-md" alt="Top Caraio FC">
  <section class="card pad">
    <div class="row"><select id="lname">${state.players.map((p) => `<option value="${p.id}">${p.emote} ${p.name}</option>`).join("")}</select></div>
    <div class="row"><input id="lpin" class="pw" type="password" inputmode="numeric" maxlength="6" placeholder="PIN (4 a 6 números)"></div>
    <button class="btn" data-login style="width:100%">ENTRAR</button>
    <p class="muted">Primeiro acesso: o PIN que você digitar agora fica salvo para os próximos.</p>
    <button class="pill" data-convidado style="width:100%">ENTRAR COMO CONVIDADO</button>
    <p class="muted">Convidado vê tudo, mas não aposta.</p>
    ${loginMsg ? `<p>${loginMsg}</p>` : ""}
  </section>`;
}

const bloqueado = (f) => (f.result || f.bloqueado || convidado() ? "disabled" : "");
const bloqueadoExtras = (f) => (f.result || f.extrasBloqueados || convidado() ? "disabled" : "");

function convidadoApostas() {
  return `
  <h2 class="section">Apostas</h2>
  <section class="card pad">
    <p>Você está como convidado. Para ver e fazer suas apostas, entre com seu nome.</p>
    <button class="btn" data-action="logout" style="width:100%">ENTRAR COM MEU NOME</button>
  </section>`;
}

const sinal = (x) => (x > 0 ? "+" : "") + num1(x);

function mercados() {
  const aviso = state.frozen ? `<p class="aviso">Apostas congeladas nesta rodada.</p>` : "";
  const ativos = state.duels.filter((d) => d.status === "ativo");
  return `
  <div class="topo-mercados">
    <span class="chip-status ${state.frozen ? "fechado" : "aberto"}">${state.frozen ? "Congeladas" : "Apostas abertas"}</span>
    <span class="muted"> · ${state.semana}</span>
    ${state.playoff?.ativo ? '<span class="chip-playoff">🏆 PLAYOFFS</span>' : ""}
  </div>
  ${aviso}
  ${folgaAviso()}
  ${ativos.length ? `<h2 class="section">Duelos ativos</h2>${ativos.map(duelCard).join("")}` : ""}
  <h2 class="section">Vencedor</h2>
  <section class="card"><div class="grid">
    ${state.fixtures.map((f) => `
      <button class="odd ${isSel(f.id, "ml", "A")}" data-pick="${f.id}" data-market="ml" data-side="A" ${bloqueado(f)}><span>${f.aEmote} ${f.a}${simbolo(f.aId)}<br><small class="muted">${f.pA}% de chance</small></span><em>${odd(f.oddA)}</em></button>
      <button class="odd ${isSel(f.id, "ml", "B")}" data-pick="${f.id}" data-market="ml" data-side="B" ${bloqueado(f)}><span>${f.bEmote} ${f.b}${simbolo(f.bId)}<br><small class="muted">${f.pB}% de chance</small></span><em>${odd(f.oddB)}</em></button>`).join("")}
  </div></section>
  <h2 class="section">Handicap</h2>
  <section class="card"><div class="grid">
    ${state.fixtures.map((f) => `
      <button class="odd ${isSel(f.id, "hc", "A")}" data-pick="${f.id}" data-market="hc" data-side="A" ${bloqueadoExtras(f)}><span>${f.aEmote} ${f.a}<br><small class="muted">${sinal(f.handicap.linha)}</small></span><em>${odd(f.handicap.oddA)}</em></button>
      <button class="odd ${isSel(f.id, "hc", "B")}" data-pick="${f.id}" data-market="hc" data-side="B" ${bloqueadoExtras(f)}><span>${f.bEmote} ${f.b}<br><small class="muted">${sinal(-f.handicap.linha)}</small></span><em>${odd(f.handicap.oddB)}</em></button>`).join("")}
  </div></section>
  <h2 class="section">Pontos por equipe</h2>
  <section class="card"><div class="grid">
    ${state.fixtures.map((f) => ["a", "b"].map((t) => {
      const tt = f.totais[t];
      const nome = t === "a" ? `${f.aEmote} ${f.a}` : `${f.bEmote} ${f.b}`;
      const linha = num1(tt.linha);
      return `
      <button class="odd ${isSel(f.id, "tot", "O", t)}" data-pick="${f.id}" data-market="tot" data-side="O" data-team="${t}" ${bloqueadoExtras(f)}><span>${nome}<br><small class="muted">mais de ${linha}</small></span><em>${odd(tt.over)}</em></button>
      <button class="odd ${isSel(f.id, "tot", "U", t)}" data-pick="${f.id}" data-market="tot" data-side="U" data-team="${t}" ${bloqueadoExtras(f)}><span>${nome}<br><small class="muted">menos de ${linha}</small></span><em>${odd(tt.under)}</em></button>`;
    }).join("")).join("")}
  </div></section>
  ${state.rodadaDesligada ? "" : rodadaSecao("mb") + rodadaSecao("mp")}
  ${duelosSecao()}`;
}

// Playoffs: quem não joga aparece como folga
function folgaAviso() {
  const ids = state.playoff?.folga ?? [];
  if (!state.playoff?.ativo) return "";
  if (!state.fixtures.length) return `<p class="aviso">Sem jogos nesta rodada.</p>`;
  if (!ids.length) return "";
  return `<p class="muted folga-linha">De folga: ${ids.map((id) => { const p = timeDe(id); return p ? `${p.emote} ${p.team}` : id; }).join(" · ")}</p>`;
}

// Chave do mata-mata (6 times, 1º e 2º de folga na primeira rodada)
function chaveView() {
  const ch = state.playoff?.chave;
  if (!ch) return "";
  const seed = Object.fromEntries(ch.seeds.map((id, i) => [id, i + 1]));
  const nomes = ["", "W" + 15, "W" + 16, "Final · W17"];
  const lado = (id, v) => {
    if (!id) return `<div class="ch-time vazio">a definir</div>`;
    const p = timeDe(id);
    const cls = v ? (v === id ? "venceu" : "caiu") : "";
    return `<div class="ch-time ${cls}"><small>${seed[id]}º</small> ${p?.emote ?? ""} ${p?.team ?? id}</div>`;
  };
  const rodada = (r) => `
    <div class="ch-rodada"><div class="ch-titulo">${r === 1 ? "W15 · 1º e 2º de folga" : nomes[r]}</div>
      ${ch.jogos.filter((j) => j.rodada === r).map((j) => `<div class="ch-jogo">${lado(j.a, j.v)}${lado(j.b, j.v)}</div>`).join("")}
    </div>`;
  const campeao = ch.jogos[4].v;
  return `
  <h2 class="section">Chave dos playoffs</h2>
  <section class="card pad chave">
    ${rodada(1)}${rodada(2)}${rodada(3)}
    ${campeao ? `<div class="ch-campeao">🏆 ${timeDe(campeao)?.emote ?? ""} ${timeDe(campeao)?.team ?? campeao}</div>` : ""}
  </section>`;
}

// Melhor (mb) e Odireston (mp) da rodada: só aposta simples, uma de cada por semana
const jaApostouRodada = (market) =>
  (me()?.history ?? []).some((h) => h.type === "bet" && h.week === state.week && h.market === market && h.status !== "cancelled");

const timeDe = (id) => state.players.find((p) => p.id === id);

function rodadaSecao(market) {
  const melhor = market === "mb";
  const campo = melhor ? "oddMelhor" : "oddPior";
  const lista = state.rodada.times.slice().sort((x, y) => x[campo] - y[campo]);
  const ja = jaApostouRodada(market);
  const fechado = state.rodada.bloqueada || ja || convidado();
  const aviso = state.rodada.bloqueada
    ? '<p class="muted">Fechado pelo admin.</p>'
    : ja ? '<p class="muted">Você já fez sua aposta neste mercado nesta semana.</p>'
    : '<p class="muted">Uma aposta por semana, só simples. Vale apostar em você mesmo.</p>';
  return `
  <h2 class="section">${melhor ? "Melhor da rodada" : "Odireston da rodada"}</h2>
  ${aviso}
  <section class="card"><div class="grid">
    ${lista.map((r) => {
      const p = timeDe(r.id);
      return `<button class="odd ${isSelRodada(market, r.id)}" data-pick="rodada" data-market="${market}" data-side="${market}" data-team="${r.id}" ${fechado ? "disabled" : ""}><span>${p.emote} ${p.team}<br><small class="muted">${p.name}</small></span><em>${odd(r[campo])}</em></button>`;
    }).join("")}
  </div></section>`;
}

const isSelRodada = (market, id) => (slip.some((l) => l.market === market && l.team === id) ? "sel" : "");

function legOdd(l) {
  if (FUTURAS.includes(l.market)) return state.futuras.mercados[l.market].times.find((x) => x.id === l.team)?.odd;
  if (l.market === "mb" || l.market === "mp") {
    const r = state.rodada.times.find((x) => x.id === l.team);
    return l.market === "mb" ? r.oddMelhor : r.oddPior;
  }
  const f = fx(l.fixtureId);
  if (l.market === "tot") return l.side === "O" ? f.totais[l.team].over : f.totais[l.team].under;
  if (l.market === "hc") return l.side === "A" ? f.handicap.oddA : f.handicap.oddB;
  return l.side === "A" ? f.oddA : f.oddB;
}

function legLabel(l) {
  if (FUTURAS.includes(l.market)) {
    const p = timeDe(l.team);
    const txt = { fc: "campeão", fps: "vai ao playoff", fpn: "fora do playoff", fl: "lanterna" }[l.market];
    return `${p.emote} ${p.team} ${txt}`;
  }
  if (l.market === "mb" || l.market === "mp") {
    const p = timeDe(l.team);
    return `${p.emote} ${p.team} ${l.market === "mb" ? "melhor" : "Odireston"} da rodada`;
  }
  const f = fx(l.fixtureId);
  if (l.market === "tot") {
    const nome = l.team === "a" ? `${f.aEmote} ${f.a}` : `${f.bEmote} ${f.b}`;
    return `${nome} ${l.side === "O" ? "mais de" : "menos de"} ${num1(f.totais[l.team].linha)}`;
  }
  if (l.market === "hc") {
    const nome = l.side === "A" ? `${f.aEmote} ${f.a}` : `${f.bEmote} ${f.b}`;
    const linha = l.side === "A" ? f.handicap.linha : -f.handicap.linha;
    return `${nome} ${sinal(linha)}`;
  }
  return l.side === "A" ? `${f.aEmote} ${f.a}` : `${f.bEmote} ${f.b}`;
}

function totalOdd() {
  return +slip.reduce((acc, l) => acc * legOdd(l), 1).toFixed(2);
}

function slipView() {
  const total = totalOdd();
  return `
  <div class="slip">
    <div class="info">
      ${slip.map((l) => `<div>${legLabel(l)} <b>${odd(legOdd(l))}</b></div>`).join("")}
      <div class="muted">${slip.length > 1 ? `Múltipla de ${slip.length} · ` : ""}Odd total <b>${odd(total)}</b> · Retorno: <span id="pot">${Math.floor(stake * total)}</span> GC</div>
    </div>
    <input id="stake" type="number" min="1" step="1" value="${stake}">
    <button class="btn" data-bet>APOSTAR</button>
    <button class="pill" data-clear>LIMPAR</button>
  </div>`;
}

function statusBadge(h) {
  if (h.status === "open") return `<span class="badge open">EM ABERTO</span>`;
  if (h.status === "cancelled") return `<span class="badge open">CANCELADA</span>`;
  if (h.status === "cashout") return `<span class="badge saida">CANCELADA</span>`;
  return h.status === "won" ? `<span class="badge won">GANHOU</span>` : `<span class="badge lost">PERDEU</span>`;
}

// Cancelar aposta (Futuras): stake × (odd da aposta ÷ odd atual) × 0,95, nunca acima do retorno cheio
function cashoutDe(h) {
  if (h.status !== "open" || !FUTURAS.includes(h.market)) return null;
  const m = state.futuras?.mercados?.[h.market];
  if (!m || m.fechado) return null;
  const t = m.times.find((x) => x.id === h.target);
  if (!t || !t.odd) return null;
  return Math.max(0, Math.min(Math.floor(h.stake * h.odd), Math.floor(((h.stake * h.odd) / t.odd) * 0.95)));
}

function betCard(h, idx) {
  const isMulti = h.type === "multi";
  const title = isMulti ? `Múltipla de ${h.legs.length}` : "Aposta simples";
  const legs = isMulti ? h.legs : [h];
  const rows = legs.map((l) => {
    const f = state.fixtures.find((x) => x.id === l.fixtureId && h.week === state.week);
    const score = f?.result ? ` · placar ${f.result.a} x ${f.result.b}` : "";
    return `<div class="leg">
      <div class="muted">${l.match ?? "Confronto antigo"}</div>
      <div><b>${l.pick ?? l.side}</b> @ ${odd(l.odd)}${score}</div>
    </div>`;
  }).join("");
  let money;
  if (h.status === "open") money = `Retorno possível: <b>${Math.floor(h.stake * h.odd)} GC</b>`;
  else if (h.status === "won") money = `Recebeu: <b>${h.payout} GC</b>`;
  else if (h.status === "cancelled") money = `Cancelada: <b>${h.stake} GC</b> devolvidos`;
  else if (h.status === "cashout") money = `Aposta cancelada: recebeu <b>${h.payout} GC</b>`;
  else money = `Perdeu: <b>${h.stake} GC</b>`;
  return `
  <section class="card bet">
    <div class="row"><b>${title}</b><span class="muted">${rotulo(h.week)}</span>${statusBadge(h)}</div>
    ${rows}
    <div class="row"><span>Apostado: <b>${h.stake} GC</b> · Odd total <b>${odd(h.odd)}</b></span></div>
    <div class="row"><span>${money}</span></div>
    ${(() => {
      const v = idx != null && !convidado() ? cashoutDe(h) : null;
      return v == null ? "" : `<button class="btn btn-largo btn-cashout" data-cashout="${idx}" data-valor="${v}">CANCELAR APOSTA · RECEBER ${v} GC</button>`;
    })()}
  </section>`;
}

function apostas() {
  const u = me();
  if (!u) return loginView();
  const bets = u.history.map((h, i) => ({ ...h, _i: i })).reverse().filter((h) => h.type === "bet" || h.type === "multi");
  const abertas = bets.filter((h) => h.status === "open");
  const settled = bets.filter((h) => h.status === "won" || h.status === "lost" || h.status === "cashout");
  const staked = settled.reduce((s, h) => s + h.stake, 0);
  const paid = settled.reduce((s, h) => s + (h.payout ?? 0), 0);
  const wins = settled.filter((h) => h.status === "won").length;
  const net = paid - staked;
  const openStake = abertas.reduce((s, h) => s + h.stake, 0);
  const filtradas = bets.filter((h) => {
    if (filtroApostas === "abertas") return h.status === "open";
    if (filtroApostas === "ganhas") return h.status === "won";
    if (filtroApostas === "perdidas") return h.status === "lost";
    return true;
  });
  const chips = [["todas", "Todas"], ["abertas", "Em aberto"], ["ganhas", "Ganhas"], ["perdidas", "Perdidas"]]
    .map(([k, l]) => `<button class="chip ${filtroApostas === k ? "on" : ""}" data-filtro="${k}">${l}</button>`)
    .join("");
  const bonus = u.history.filter((h) => h.type === "stipend").reverse();
  return `
  <h2 class="section">Minhas apostas</h2>
  <section class="card pad">
    <div class="row"><span>Saldo</span><b>🪙 ${u.balance}</b></div>
    <div class="row"><span>Em aberto</span><b>${abertas.length} · ${openStake} GC</b></div>
    <div class="row"><span>Acertos</span><b>${wins} de ${settled.length}</b></div>
    <div class="row"><span>Apostado (encerradas)</span><b>${staked} GC</b></div>
    <div class="row"><span>Recebido</span><b>${paid} GC</b></div>
    <div class="row"><span>Lucro líquido</span><b class="${net >= 0 ? "pos" : "neg"}">${net >= 0 ? "+" : ""}${net} GC</b></div>
  </section>
  <div class="chips">${chips}</div>
  ${duelosEncerrados()}
  ${filtradas.length ? filtradas.map((h) => betCard(h, h._i)).join("") : `<section class="card pad muted">Nenhuma aposta aqui ainda.</section>`}
  <h2 class="section">Bônus semanal</h2>
  <section class="card pad">
    ${bonus.length ? bonus.map((s) => `<div class="row"><span>${rotulo(s.weekId)}</span><b>+${s.amount} GC</b></div>`).join("") : `<span class="muted">Nenhum bônus ainda.</span>`}
  </section>`;
}

const MEDALHA = { 1: "🥇", 2: "🥈", 3: "🥉" };

// 👑 maior pontuação e Troféu Odireston menor pontuação da semana passada (até a semana atual fechar)
function simbolo(id) {
  const d = state.destaques;
  if (!d) return "";
  let s = "";
  if (d.melhor.includes(id)) s += ' <span class="destaque-ico" title="Maior pontuação da ' + d.semana + '">👑</span>';
  if (d.pior.includes(id)) s += ' <img class="trofeu-mini" src="odireston-mini.webp" alt="Troféu Odireston" title="Troféu Odireston da ' + d.semana + '">';
  return s;
}

// Tela cheia para o dono da coroa ou do troféu, uma vez por semana
function destaquePendente() {
  const d = state?.destaques;
  const u = session?.user;
  if (!d || !u || convidado()) return null;
  for (const tipo of ["melhor", "pior"]) {
    if (!d[tipo].includes(u)) continue;
    const chave = `tcfc-destaque-${d.week}-${tipo}`;
    let visto = false;
    try { visto = !!localStorage.getItem(chave); } catch {}
    if (!visto) return { tipo, chave };
  }
  return null;
}

function destaqueView(p) {
  const d = state.destaques;
  const eu = me();
  const pts = String(p.tipo === "melhor" ? d.ptsMelhor : d.ptsPior).replace(".", ",");
  const coroa = p.tipo === "melhor";
  return `
  <div class="destaque-wrap ${coroa ? "coroa" : "odireston"}">
    <div class="destaque">
      ${coroa ? '<div class="destaque-coroa">👑</div>' : '<img class="destaque-trofeu" src="odireston.webp" alt="Troféu Odireston">'}
      <h2>${coroa ? "MAIOR PONTUAÇÃO" : "TROFÉU ODIRESTON"} DA ${d.semana.split(" ")[0]}</h2>
      <p class="destaque-time">${eu.emote} ${eu.team}</p>
      <p class="destaque-pts">${pts}</p>
      <p class="muted">${coroa ? "A coroa é sua" : "O troféu fica com você"} até a ${state.semana.split(" ")[0]} fechar.</p>
      <button class="btn btn-largo" data-destaque-ok="${p.chave}">${coroa ? "VALEU" : "ACEITO"}</button>
    </div>
  </div>`;
}

// Na tabela só os ícones; tocando neles abre a janela com os anos
function medalhasDe(r) {
  if (!r.medalhas?.length) return "";
  const icones = r.medalhas.slice().sort((x, y) => x.pos - y.pos || x.ano - y.ano).map((m) => MEDALHA[m.pos]).join("");
  return `<button class="medal-btn" data-medalhas="${r.id}" aria-label="Ver medalhas">${icones}</button>`;
}

function medalhasSheet(id) {
  const r = state.standings.find((x) => x.id === id);
  if (!r) return "";
  const NOME = { 1: "Campeão", 2: "Vice", 3: "3º lugar" };
  const linhas = r.medalhas.slice().sort((x, y) => y.ano - x.ano)
    .map((m) => `<div class="row"><span>${MEDALHA[m.pos]} ${NOME[m.pos]}</span><b>${m.ano}</b></div>`).join("");
  return `
  <div class="modal-wrap"><div class="modal">
    <h2>${r.emote} ${r.team}</h2>
    <p class="muted">${r.name}</p>
    ${linhas}
    <div class="modal-nav"><button class="btn" data-sheet-fechar>FECHAR</button></div>
  </div></div>`;
}

function tabela() {
  const pctCel = (v) => `<td class="num">${v}%</td>`;
  const rows = state.standings.map((r, i) => {
    // Tracejado em cima da primeira linha fora do playoff (fica logo abaixo do último classificado)
    return `
    <tr class="${i === (state.playoffSpots ?? 6) ? "corte" : ""}">
      <td>${i === state.standings.length - 1 ? '<span title="Lanterna">🔦</span>' : i + 1}</td>
      <td>${r.emote} ${r.team}${simbolo(r.id)} ${medalhasDe(r)}${r.ajustado ? ' <span class="muted">· ajustado</span>' : ""}<div class="muted">${r.name}</div></td>
      <td class="num">${r.w}-${r.l}</td>
      <td class="num">${num1(r.pf)}</td>
      <td class="num">${num1(r.pa)}</td>
      <td class="num"><span class="barra"><span style="width:${r.playoff}%"></span></span>${r.playoff}%</td>
      ${pctCel(r.bye)}
      ${pctCel(r.ultimo)}
    </tr>`;
  }).join("");
  return `
  ${state.playoff?.ativo ? chaveView() : ""}
  <h2 class="section">Tabela${state.playoff?.ativo ? " da temporada regular" : ""}</h2>
  ${state.playoff?.ativo ? '<p class="muted">Os jogos dos playoffs não mudam a tabela.</p>' : ""}
  <section class="card" style="overflow-x:auto">
    <table class="tabela-classif">
      <tr><th>#</th><th>Time</th><th class="num">V-D</th><th class="num">PF</th><th class="num">PA</th><th class="num">Playoff</th><th class="num">Bye</th><th class="num">Último</th></tr>
      ${rows}
    </table>
  </section>
  <p class="muted">A linha tracejada separa os 6 primeiros, que vão ao playoff. Bye: chance de terminar entre os 2 primeiros. Último: chance de terminar em último. As % são estimativas por simulação dos jogos restantes. Medalhas: 🥇 campeão, 🥈 vice e 🥉 3º. Toque nelas para ver os anos.</p>`;
}

function placar() {
  const rows = [...state.players]
    .sort((a, b) => b.balance - a.balance)
    .map((p, i) => `<tr><td>${i + 1}</td><td>${p.emote} ${p.name}${simbolo(p.id)}<div class="muted">${p.team}</div></td><td class="num">🪙 ${p.balance}</td></tr>`)
    .join("");
  const mine = me();
  const emoteForm = mine
    ? `<section class="card pad"><div class="row"><span>Seu emote</span><input id="emote" class="score" maxlength="4" value="${mine.emote}"><button class="btn" data-emote-save>SALVAR</button></div></section>`
    : "";
  return `
  <h2 class="section">Placar</h2>
  ${emoteForm}
  <section class="card"><table>
    <tr><th>#</th><th>Jogador</th><th class="num">GC</th></tr>${rows}
  </table></section>
  ${placarAjustes()}`;
}

function regras() {
  const c = state.config;
  const pc = (x) => String(+(x * 100).toFixed(1)).replace(".", ",") + "%";
  return `
  <h2 class="section">Regras</h2>
  <section class="card pad">
    Cada jogador começa com <b>1000 Game Coins</b>. Quando a semana fecha, recebe <b>100 GC</b> quem apostou pelo menos 1 GC nela.<br>
    A semana só vira quando o admin fecha a rodada.<br>
    Mercados: vencedor, handicap, pontos por equipe, melhor da rodada e Odireston da rodada.<br>
    As odds saem da projeção de cada time. O admin pode ajustar cada mercado à mão, e o ajuste manual vale no lugar da projeção.<br>
    Vencedor: chance pela diferença das projeções. Margem da casa: ${pc(c.margemVitoria)}.<br>
    Handicap: a linha é a diferença das projeções, sem limite. Margem: ${pc(c.margemHandicap)}.<br>
    Pontos por equipe: a linha é a projeção arredondada para baixo, mais 0,5. Mais de paga ${odd(1 / (c.pOver * (1 + c.margemTotal)))} e menos de paga ${odd(1 / ((1 - c.pOver) * (1 + c.margemTotal)))}.<br>
    Melhor e Odireston da rodada: aposte em quem fará a maior ou a menor pontuação entre todos os times. Uma aposta em cada por semana, só simples, e vale apostar em você mesmo. Margem: ${pc(c.margemRodada)}, odd máxima ${odd(c.tetoRodada)}. Em caso de empate, todos os empatados contam como vencedores.<br>
    O admin pode congelar um jogo inteiro, ou fechar só o handicap e o total de um jogo, deixando o vencedor aberto.<br>
    Futuras: campeão, playoff (sim ou não) e lanterna. Odds pela média de pontos da temporada, recorde atual e confrontos restantes, recalculadas a cada semana. Margem: ${pc(c.margemFuturas)}, odd máxima ${odd(c.tetoFuturas)}. A odd fica travada na aposta. Playoff e lanterna pagam ao fim da W14, campeão depois da final.<br>
    Cancelar aposta (Futuras): enquanto o mercado está aberto, dá para encerrar a aposta antes do fim e receber na hora: valor apostado × (odd da aposta ÷ odd atual) × 0,95, nunca acima do retorno cheio.<br>
    Playoffs (depois da W14): 6 times, 1º e 2º de folga na W15. Quem não joga aparece como folga, os jogos não contam na tabela, e 1x1, melhor e Odireston só valem entre quem tem jogo. O campeão é pago depois da final.<br>
    Múltipla: escolha 2 ou mais seleções, uma por confronto (melhor e Odireston da rodada não entram). A odd total é a multiplicação das odds. Se uma perna perder, a múltipla perde.<br>
    Quando o admin lança o placar final, as apostas são liquidadas.<br>
    Em caso de empate no placar, o lado A vence.<br>
    Game Coins são virtuais: não podem ser convertidos, trocados ou sacados por dinheiro.
  </section>`;
}

function mais() {
  const cur = me();
  const claro = document.documentElement.dataset.theme === "light";
  return `
  <h2 class="section">Mais</h2>
  <section class="card">
    <button class="item" data-tab="regras"><b>Regras</b><span>Como funcionam as apostas</span></button>
    <button class="item" data-tab="historia"><b>League History</b><span>Todas as semanas e confronto direto</span></button>
    <button class="item" data-tab="estatisticas"><b>Estatísticas</b><span>Apostas, decepções e quem aposta em quem</span></button>
    <button class="item" data-novidades><b>Novidades</b><span>O que mudou no app</span></button>
    <button class="item" data-theme-toggle><b>Modo ${claro ? "escuro" : "claro"}</b><span>Troca a aparência do app</span></button>
    ${convidado() ? "" : `<button class="item" data-tab="admin"><b>Admin</b><span>Confrontos, resultados e controles</span></button>`}
    ${cur ? `<button class="item neg" data-action="logout"><b>Sair</b><span>${cur.name}</span></button>` : ""}
    ${convidado() ? `<button class="item neg" data-action="logout"><b>Sair do modo convidado</b><span>Entrar com seu nome</span></button>` : ""}
  </section>`;
}

function reciboView() {
  const r = recibo;
  return `
  <div class="recibo-wrap">
    <div class="recibo">
      <img src="escudo.png" class="carimbo" alt="">
      <div class="rec-title">BILHETE Nº ${String(r.num).padStart(4, "0")}</div>
      <div class="rec-sub">Rodada ${r.week}</div>
      <div class="rec-linha"></div>
      ${r.legs.map((l) => `<div class="rec-item"><span>${l.label}</span><b>${odd(l.odd)}</b></div>`).join("")}
      <div class="rec-linha"></div>
      <div class="rec-item"><span>Apostado</span><b>${r.stake} GC</b></div>
      <div class="rec-item"><span>Odd total</span><b>${odd(r.odd)}</b></div>
      <div class="rec-item grande"><span>Retorno possível</span><b>${r.retorno} GC</b></div>
      <div class="rec-linha"></div>
      <p class="rec-foot">${r.legs.length > 1 ? "Múltipla" : "Aposta simples"} · aposta registrada</p>
      <button class="btn" style="width:100%;margin-bottom:8px" data-compartilhar>COMPARTILHAR</button>
      <button class="btn rec-fechar" data-recibo-fechar>FECHAR</button>
    </div>
  </div>`;
}

function novidadesView() {
  const p = NOVIDADES.paginas[modalNov.pagina];
  const total = NOVIDADES.paginas.length;
  const ultima = modalNov.pagina === total - 1;
  return `
  <div class="modal-wrap">
    <div class="modal">
      <div class="modal-topo">${modalNov.pagina + 1}/${total}</div>
      <img src="escudo.png" class="logo-md" alt="">
      <h2>${p.titulo}</h2>
      <ul class="lista-novidades">${p.itens.map((i) => `<li>${i}</li>`).join("")}</ul>
      <div class="modal-nav">
        <button class="pill" data-nov-prev ${modalNov.pagina === 0 ? "disabled" : ""}>Anterior</button>
        ${ultima
          ? `<button class="btn" data-nov-fechar>ENTRAR</button>`
          : `<button class="btn" data-nov-next>Próxima</button>`}
      </div>
    </div>
  </div>`;
}

function duelCard(d) {
  const u = session?.user;
  const pool = d.apostas.filter((x) => x.modo === "pool");
  const poolA = pool.filter((x) => x.side === "A").reduce((s, x) => s + x.valor, 0);
  const poolB = pool.filter((x) => x.side === "B").reduce((s, x) => s + x.valor, 0);
  const linhaBarra = d.modo === "barra"
    ? `<div class="muted">Barra: ${d.teamA} ${d.p}% · ${d.teamB} ${100 - d.p}% · odds ${odd(d.oddA)} / ${odd(d.oddB)}</div>`
    : `<div class="muted">Odd 2,00</div>`;
  const podeApostar = u && !state.frozen && me()?.balance >= 0 &&
    !d.apostas.some((x) => x.user === u) && ![d.desafiante, d.desafiado, d.mediador].includes(u);
  return `
  <section class="card pad ${d.apostas.length ? "ouro-borda" : ""}">
    <div class="row"><b>${d.emoteA} ${d.teamA}</b><span class="muted">x</span><b>${d.teamB} ${d.emoteB}</b></div>
    <div class="muted">${d.nomeA} x ${d.nomeB}${d.nomeM ? ` · mediador ${d.nomeM}` : ""} · ${d.valor} GC cada</div>
    ${linhaBarra}
    <div class="muted">Espectadores: ${poolA} GC em ${d.teamA} · ${poolB} GC em ${d.teamB}</div>
    ${podeApostar ? `<div class="row"><button class="btn btn-ouro" data-espec="${d.id}">APOSTAR COMO ESPECTADOR</button></div>` : ""}
  </section>`;
}

function duelLinha(d, acao) {
  return `
  <section class="card pad">
    <div><b>${d.emoteA} ${d.teamA}</b> x <b>${d.teamB} ${d.emoteB}</b></div>
    <div class="muted">${d.valor} GC · ${d.modo === "barra" ? "com mediador" : "odd 2,00"}</div>
    <div class="row">${acao}</div>
  </section>`;
}

function duelosSecao() {
  const u = session?.user;
  if (!u) return "";
  const recebidos = state.duels.filter((d) =>
    d.status === "pendente" && ((d.desafiado === u && !d.aceites.desafiado) || (d.mediador === u && !d.aceites.mediador)));
  const enviados = state.duels.filter((d) => d.desafiante === u && (d.status === "pendente" || d.status === "ativo"));
  return `
  <h2 class="section">1x1</h2>
  ${!state.frozen && !me()?.folga ? `<button class="btn" style="width:100%" data-duel-novo>NOVO DESAFIO</button>` : ""}
  ${me()?.folga ? '<p class="muted">Você está de folga nesta rodada: sem 1x1.</p>' : ""}
  ${recebidos.length ? `<h3 class="sub-h">Recebidos</h3>${recebidos.map((d) => duelLinha(d,
      `<button class="btn" data-duel-accept="${d.id}">ACEITAR</button> <button class="pill" data-duel-recusar="${d.id}">RECUSAR</button>`)).join("")}` : ""}
  ${enviados.length ? `<h3 class="sub-h">Enviados</h3>${enviados.map((d) => duelLinha(d,
      d.status === "pendente" ? `<button class="pill" data-duel-cancelar="${d.id}">CANCELAR</button>` : `<span class="muted">Ativo</span>`)).join("")}` : ""}`;
}

function duelosEncerrados() {
  const u = session?.user;
  if (!u) return "";
  const lista = state.duels.filter((d) =>
    d.status !== "pendente" && d.status !== "ativo" &&
    (d.desafiante === u || d.desafiado === u || d.mediador === u || d.apostas.some((x) => x.user === u)));
  if (!lista.length) return "";
  return `<h2 class="section">1x1 encerrados</h2>` + lista.slice().reverse().map((d) => {
    const r = d.resultado;
    const quem = !r ? d.status
      : r.vencedor === "A" ? `Venceu ${d.teamA}`
      : r.vencedor === "B" ? `Venceu ${d.teamB}`
      : "Empate, valores devolvidos";
    return `
    <section class="card pad bet">
      <div class="row"><b>${d.teamA} x ${d.teamB}</b><span class="badge ${d.status === "encerrado" ? "won" : "open"}">${d.status.toUpperCase()}</span></div>
      <div class="muted">${d.valor} GC · ${d.modo === "barra" ? "com mediador" : "odd 2,00"}</div>
      <div>${r ? `${r.a} x ${r.b} · ` : ""}${quem}</div>
    </section>`;
  }).join("");
}

function barraSugerida(pA, pB) {
  const x = (pA - pB) / (38 * Math.SQRT2);
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const dd = 0.3989423 * Math.exp(-x * x / 2);
  const q = dd * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  const cdf = x > 0 ? 1 - q : q;
  return Math.min(80, Math.max(20, Math.round(cdf * 100)));
}

function sheetView() {
  if (sheet.tipo === "medalhas") return medalhasSheet(sheet.id);
  if (sheet.tipo === "novo") {
    const outros = state.players.filter((p) => p.id !== session?.user);
    const advs = outros.filter((p) => !p.folga);
    const eu = me();
    const opcoes = outros.map((p) => `<option value="${p.id}">${p.emote} ${p.name}</option>`).join("");
    const opcoesAdv = advs.map((p) => `<option value="${p.id}">${p.emote} ${p.name}</option>`).join("");
    const primeiro = outros[0];
    const s = eu && primeiro ? barraSugerida(eu.projection, primeiro.projection) : 50;
    return `
    <div class="modal-wrap"><div class="modal">
      <h2>Novo desafio</h2>
      <div class="row"><span>Adversário</span><select id="dAdv">${opcoesAdv}</select></div>
      <div class="row"><span>Valor (GC)</span><input id="dVal" type="number" min="1" step="1" value="50"></div>
      <div class="row"><span>Modalidade</span><select id="dMod"><option value="odd2">Odd 2,00</option><option value="barra">Com mediador</option></select></div>
      <div id="linhaMed" class="row" style="display:none"><span>Mediador</span><select id="dMed">${opcoes}</select></div>
      <div id="linhaBarra" style="display:none">
        <div class="barra-nomes"><span>${eu?.name ?? "Você"}</span><span id="bNomeB">${primeiro?.name ?? ""}</span></div>
        <div class="barra-visual"><span id="bA" style="width:${s}%"></span><span id="bB" style="width:${100 - s}%"></span></div>
        <input id="dBarra" type="range" min="20" max="80" value="${s}">
        <div class="muted" id="bOdds">Odd ${odd(100 / s)} · Odd ${odd(100 / (100 - s))}</div>
        <details class="info-barra">
          <summary>ⓘ O que é a barra?</summary>
          <p>A barra divide 100% entre os dois lados.
          No meio, as duas odds são 2,00. Com 60% para um lado, ele tem odd 1,67 e o outro, 2,50.
          O mediador paga a diferença: ganha quando o favorito vence e paga quando o azarão vence.
          A barra começa na sugestão da projeção, e você pode mudar. Adversário e mediador precisam aceitar a mesma barra.</p>
        </details>
      </div>
      <p class="muted">Sem mediador, o duelo é odd 2,00 para os dois.</p>
      <div class="modal-nav"><button class="pill" data-sheet-fechar>Cancelar</button><button class="btn" data-duel-enviar>DESAFIAR</button></div>
    </div></div>`;
  }
  const d = state.duels.find((x) => x.id === sheet.duelId);
  if (!d) return "";
  const modos = d.modo === "barra"
    ? `<option value="barra">Com mediador (barra)</option><option value="pool">Pool</option>`
    : `<option value="pool">Pool</option>`;
  return `
  <div class="modal-wrap"><div class="modal ouro">
    <h2>Apostar como espectador</h2>
    <p class="muted">${d.teamA} x ${d.teamB} · ${d.valor} GC por lado</p>
    <div class="row"><span>Lado</span><select id="eLado"><option value="A">${d.teamA}</option><option value="B">${d.teamB}</option></select></div>
    <div class="row"><span>Modo</span><select id="eMod">${modos}</select></div>
    <div class="row"><span>Valor (GC)</span><input id="eVal" type="number" min="10" max="${d.valor}" step="1" value="10"></div>
    <p class="muted">Mínimo 10 GC e máximo ${d.valor} GC. Só uma aposta por duelo. Apostas fecham no congelamento.</p>
    <div class="modal-nav"><button class="pill" data-sheet-fechar>Cancelar</button><button class="btn btn-ouro" data-espec-enviar data-duel="${d.id}">APOSTAR</button></div>
  </div></div>`;
}

// ouro e demais helpers ficam em style.css
const bloqueado2 = bloqueado;

function placarAjustes() {
  if (!state.ajustes || !state.ajustes.length) return "";
  const nome = (id) => state.players.find((p) => p.id === id)?.name ?? id;
  return `<h2 class="section">Ajustes do admin</h2>
  <section class="card">${state.ajustes.map((a) =>
    `<div class="leg"><span>${nome(a.user)}: ${a.delta > 0 ? "+" : ""}${a.delta} GC</span><span class="muted">${a.motivo}</span></div>`).join("")}</section>`;
}

function estatisticas() {
  const d = state.estatisticas[statsEscopo];
  const chips = [["rodada", "Rodada atual"], ["temporada", "Temporada"]]
    .map(([k, l]) => `<button class="chip ${statsEscopo === k ? "on" : ""}" data-stat-escopo="${k}">${l}</button>`)
    .join("");
  const lista = d.jogadores.slice().sort((a, b) => b.favor - a.favor);
  const cards = lista.map((p) => {
    const jog = p.favorW + p.favorL;
    return `
    <section class="card pad">
      <div class="row"><b>${p.emote} ${p.name}</b><span class="muted">${p.team}</span></div>
      <div class="row"><span>A favor</span><b>${p.favor} GC</b></div>
      <div class="row"><span>Contra</span><b>${p.contra} GC</b></div>
      <div class="row"><span>Decepção (perdido a favor)</span><b class="neg">${p.decepcao} GC</b></div>
      <div class="row"><span>Taxa de acerto (simples)</span><b>${jog ? Math.round((100 * p.favorW) / jog) + "%" : "—"}</b></div>
    </section>`;
  }).join("");
  const cab = `<tr><th>De \u2193 / Para \u2192</th>${lista.map((p) => `<th class="num">${p.emote}</th>`).join("")}</tr>`;
  const linhas = state.players.map((u) => {
    const linha = d.matriz[u.id] ?? {};
    return `<tr><td>${u.emote}</td>${lista.map((p) => `<td class="num">${linha[p.id] ? linha[p.id] : ""}</td>`).join("")}</tr>`;
  }).join("");
  return `
  <h2 class="section">Estatísticas</h2>
  <div class="chips">${chips}</div>
  <p class="muted">Múltiplas contam o valor em cada seleção. A taxa de acerto considera só apostas simples.</p>
  ${cards}
  <h2 class="section">Quem aposta em quem</h2>
  <section class="card" style="overflow-x:auto"><table class="tabela-matriz">${cab}${linhas}</table></section>
  <p class="muted">Linhas: quem apostou. Colunas: em quem. Valores em GC, a favor do jogador da coluna.</p>`;
}

function splashView() {
  let po = false;
  try { po = localStorage.getItem("tcfc-playoff") === "1"; } catch {}
  return `<div class="splash ${po ? "playoff" : ""}"><div class="splash-cai"><div class="splash-anel"></div><div class="splash-gira"><img src="escudo.png" alt=""></div></div><p>TOP CARAIO FC</p><span class="splash-linha"></span><div class="splash-po">IT'S PLAYOFF TIME!</div></div>`;
}


// Bilhete como imagem, para compartilhar (13.2: visual vintage, sem cortar nomes)
function gerarBilhete(r) {
  return new Promise((resolve) => {
    const W = 720;
    const M = 44; // margem
    const R = W - M; // coluna da direita (valores alinhados por aqui)
    const PAPEL = "#F3E6C4";
    const TINTA = "#3A2A1E";
    const SERIE = "#A8322A";
    const FONTE = "'Courier New', Courier, monospace";
    const medida = document.createElement("canvas").getContext("2d");

    // Aleatório fixo por bilhete: a mesma aposta gera sempre a mesma imagem
    let semente = (Number(r.num) || 1) * 9301 + 49297;
    const rnd = () => ((semente = (semente * 9301 + 49297) % 233280) / 233280);

    // Separa em caracteres visíveis (emoji composto fica inteiro)
    const letras = (t) =>
      typeof Intl !== "undefined" && Intl.Segmenter
        ? [...new Intl.Segmenter("pt", { granularity: "grapheme" }).segment(t)].map((g) => g.segment)
        : Array.from(t);
    const ehEmoji = (g) => /\p{Extended_Pictographic}/u.test(g);

    // Quebra o nome da seleção em linhas que cabem na largura
    function quebra(texto, larg, fonte) {
      medida.font = fonte;
      const palavras = String(texto).split(" ");
      const linhas = [];
      let atual = "";
      for (const w of palavras) {
        const tenta = atual ? atual + " " + w : w;
        if (medida.measureText(tenta).width <= larg || !atual) atual = tenta;
        else { linhas.push(atual); atual = w; }
      }
      if (atual) linhas.push(atual);
      return linhas;
    }

    const fNormal = `26px ${FONTE}`;
    const fOdd = `bold 26px ${FONTE}`;
    medida.font = fOdd;
    const largOdd = Math.max(...r.legs.map((l) => medida.measureText(odd(l.odd)).width), 60);
    const larguraNome = R - M - largOdd - 40;
    // Linhas de continuação começam alinhadas ao texto, depois do emoji do time
    const recuoDe = (t) => {
      const g = letras(String(t))[0] ?? "";
      medida.font = fNormal;
      return ehEmoji(g) ? medida.measureText(g + " ").width : 0;
    };
    const pernas = r.legs.map((l) => {
      const recuo = recuoDe(l.label);
      return { linhas: quebra(l.label, larguraNome - recuo, fNormal), odd: odd(l.odd), recuo };
    });

    // Altura conforme o conteúdo
    const L = 38; // altura de linha
    const multipla = r.legs.length > 1;
    let H = 200 + pernas.reduce((s, p) => s + p.linhas.length * L + 10, 0) + 40 + (multipla ? 3 : 2) * 44 + 30 + 190;
    H = Math.max(H, 640);

    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");

    // Papel: creme amarelado, grão leve (~3,5%) e bordas escurecidas de leve (~3,5%)
    x.fillStyle = PAPEL;
    x.fillRect(0, 0, W, H);
    const px = x.getImageData(0, 0, W, H);
    for (let i = 0; i < px.data.length; i += 4) {
      const n = (rnd() - 0.5) * 18; // ±9 em 255 ≈ 3,5%
      px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n;
    }
    x.putImageData(px, 0, 0);
    const vin = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    vin.addColorStop(0, "rgba(70, 45, 15, 0)");
    vin.addColorStop(1, "rgba(70, 45, 15, 0.035)");
    x.fillStyle = vin;
    x.fillRect(0, 0, W, H);

    // Picote no topo e na base, como bilhete destacado do talão
    x.fillStyle = "rgba(90, 60, 25, 0.13)";
    for (let cx = 14; cx < W; cx += 24) {
      for (const cy of [16, H - 16]) {
        x.beginPath();
        x.arc(cx, cy, 5, 0, Math.PI * 2);
        x.fill();
      }
    }

    // Escreve letra por letra; a tinta varia de 92% a 100% (fita de máquina de escrever)
    function escreve(texto, x0, y, fonte, cor = TINTA, varia = true) {
      x.font = fonte;
      let cx = x0;
      for (const g of letras(String(texto))) {
        x.globalAlpha = varia && !ehEmoji(g) ? 0.92 + rnd() * 0.08 : 1;
        x.fillStyle = cor;
        x.fillText(g, cx, y);
        cx += x.measureText(g).width;
      }
      x.globalAlpha = 1;
      return cx;
    }
    function direita(texto, y, fonte, cor = TINTA) {
      x.font = fonte;
      x.globalAlpha = 1;
      x.fillStyle = cor;
      x.fillText(texto, R - x.measureText(texto).width, y);
    }
    function tracejado(y) {
      x.font = `26px ${FONTE}`;
      x.globalAlpha = 0.55;
      x.fillStyle = TINTA;
      let cx = M;
      while (cx < R - 10) { x.fillText("-", cx, y); cx += 22; }
      x.globalAlpha = 1;
    }

    // Cabeçalho: número de série em vermelho, tinta cheia
    const fimB = escreve("BILHETE ", M, 92, `bold 40px ${FONTE}`);
    x.font = `bold 40px ${FONTE}`;
    x.fillStyle = SERIE;
    x.fillText("Nº " + String(r.num).padStart(4, "0"), fimB, 92);
    escreve("Rodada " + r.week, M, 132, `24px ${FONTE}`);
    let y = 180;
    tracejado(y);
    y += 52;

    // Seleções: nome completo (quebra linha), pontilhado guia até a odd
    for (const p of pernas) {
      p.linhas.forEach((linha, i) => {
        const fim = escreve(linha, M + (i ? p.recuo : 0), y, fNormal);
        if (i === p.linhas.length - 1) {
          x.font = fOdd;
          const iniOdd = R - x.measureText(p.odd).width;
          x.font = fNormal;
          x.globalAlpha = 0.6;
          x.fillStyle = TINTA;
          for (let cx = fim + 10; cx < iniOdd - 22; cx += 12) x.fillText(".", cx, y);
          x.globalAlpha = 1;
          direita(p.odd, y, fOdd);
        }
        y += L;
      });
      y += 10;
    }
    y += 4;
    tracejado(y);
    y += 52;

    // Totais: "Odd total" só aparece na múltipla
    escreve("Apostado", M, y, fNormal); direita(r.stake + " GC", y, fNormal); y += 44;
    if (multipla) { escreve("Odd total", M, y, fNormal); direita(odd(r.odd), y, fOdd); y += 44; }
    escreve("RETORNO", M, y + 4, `bold 32px ${FONTE}`); direita(r.retorno + " GC", y + 4, `bold 32px ${FONTE}`);

    let feito = false;
    const fim = () => {
      if (feito) return;
      feito = true;
      c.toBlob((b) => resolve(b), "image/png");
    };
    const img = new Image();
    img.onload = () => {
      x.globalAlpha = 0.95;
      x.drawImage(img, W - M - 150, H - 40 - 150, 150, 150);
      x.globalAlpha = 1;
      fim();
    };
    img.onerror = fim;
    img.src = "escudo.png";
  });
}

async function compartilharBilhete() {
  if (!recibo) return;
  const blob = await gerarBilhete(recibo);
  const file = new File([blob], `bilhete-${recibo.num}.png`, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Bilhete Top Caraio FC" });
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
}

// ---------- Aba Futuras ----------
const FUTURAS = ["fc", "fps", "fpn", "fl"];
const pctF = (p) => (p < 0.001 ? "<0,1%" : String(+(p * 100).toFixed(1)).replace(".", ",") + "%");

function futuras() {
  const F = state.futuras;
  const bloqueia = (m) => (F.mercados[m].fechado || convidado() ? "disabled" : "");
  const aviso = (m) => (F.mercados[m].fechado ? `<p class="muted">${F.mercados[m].fechado}.</p>` : "");
  const sel = (m, id) => (slip.some((l) => l.market === m && l.team === id) ? "sel" : "");
  const lista = (m) =>
    F.mercados[m].times.map((t) => {
      const p = timeDe(t.id);
      return `<button class="odd ${sel(m, t.id)}" data-pick="fut" data-market="${m}" data-side="${m}" data-team="${t.id}" ${bloqueia(m)}><span>${p.emote} ${p.team}<br><small class="muted">${pctF(t.p)} de chance</small></span><em>${odd(t.odd)}</em></button>`;
    }).join("") || '<p class="muted pad">Sem seleções abertas.</p>';
  // Playoff: uma linha por time, com Sim e Não lado a lado
  const ps = Object.fromEntries(F.mercados.fps.times.map((t) => [t.id, t]));
  const pn = Object.fromEntries(F.mercados.fpn.times.map((t) => [t.id, t]));
  const chanceP = (id) => (ps[id] ? ps[id].p : 1 - (pn[id]?.p ?? 0));
  const ids = [...new Set([...F.mercados.fps.times, ...F.mercados.fpn.times].map((t) => t.id))]
    .sort((a, b) => chanceP(b) - chanceP(a));
  const cel = (m, id, t, rot) => t
    ? `<button class="odd ${sel(m, id)}" data-pick="fut" data-market="${m}" data-side="${m}" data-team="${id}" ${bloqueia(m)}><span>${rot}</span><em>${odd(t.odd)}</em></button>`
    : `<div class="odd vazio"><span>${rot}</span></div>`;
  const playoff = ids.map((id) => {
    const p = timeDe(id);
    return `<div class="fut-linha"><div class="fut-nome">${p.emote} ${p.team}<small class="muted">${pctF(chanceP(id))} de chance</small></div>${cel("fps", id, ps[id], "Sim")}${cel("fpn", id, pn[id], "Não")}</div>`;
  }).join("");
  return `
  <h2 class="section">Futuras</h2>
  <p class="muted">${state.playoff?.ativo
    ? "Playoffs: só o mercado de campeão segue aberto. A odd fica travada na hora da aposta e é paga depois da final. Só aposta simples."
    : "Apostas na temporada. A odd fica travada na hora da aposta e é paga no fim: playoff e lanterna ao fim da W14, campeão depois da final. Só aposta simples."}</p>
  ${state.playoff?.ativo ? chaveView() : ""}
  <h2 class="section">Campeão</h2>
  ${F.campeao ? `<p class="muted">Campeão: <b>${timeDe(F.campeao)?.team ?? F.campeao}</b>.</p>` : aviso("fc")}
  ${!F.campeao && !F.mercados.fc.fechado ? '<p class="muted">As odds mudam conforme a chave anda. Dá para cancelar a aposta na aba Apostas.</p>' : ""}
  <section class="card"><div class="grid um">${lista("fc")}</div></section>
  ${state.playoff?.ativo ? "" : `<h2 class="section">Playoff</h2>
  ${aviso("fps")}
  <section class="card pad">${playoff || '<p class="muted">Sem seleções abertas.</p>'}</section>
  <h2 class="section">Lanterna</h2>
  ${aviso("fl")}
  <section class="card"><div class="grid um">${lista("fl")}</div></section>`}`;
}

// League History: todas as semanas e confronto direto (H2H)
let histSemana = null;
let h2h = { a: "", b: "" };

function historia() {
  const sem = state.historia ?? [];
  const comJogos = sem.filter((s) => s.jogos.length);
  if (histSemana == null) histSemana = (comJogos[comJogos.length - 1] ?? sem[sem.length - 1])?.nfl ?? 1;
  const atual = sem.find((s) => s.nfl === histSemana);
  const chips = sem.map((s) =>
    `<button class="chip ${s.nfl === histSemana ? "on" : ""} ${s.jogos.length ? "" : "vazia"}" data-hist-semana="${s.nfl}">W${s.nfl}${s.playoff ? "🏆" : ""}</button>`).join("");
  const nomeT = (id, t) => { const p = timeDe(id); return `${p?.emote ?? ""} ${t || p?.team || id}`; };
  const jogos = atual?.jogos.length
    ? atual.jogos.map((j) => {
        const va = j.a >= j.b;
        return `<div class="hist-jogo">
          <div class="${va ? "venceu" : ""}"><span>${nomeT(j.aId, j.ta)}</span><b>${num1(j.a)}</b></div>
          <div class="${va ? "" : "venceu"}"><span>${nomeT(j.bId, j.tb)}</span><b>${num1(j.b)}</b></div>
        </div>`;
      }).join("")
    : '<p class="muted">Sem resultados lançados para esta semana.</p>';

  // H2H
  const times = [...new Map(sem.flatMap((s) => s.jogos.flatMap((j) => [j.aId, j.bId])).concat(state.players.map((p) => p.id)).map((id) => [id, id])).keys()]
    .map((id) => ({ id, p: timeDe(id) }))
    .sort((x, y) => (x.p?.team ?? x.id).localeCompare(y.p?.team ?? y.id));
  const opc = (sel) => `<option value="">Escolha</option>` + times.map((t) => `<option value="${t.id}" ${t.id === sel ? "selected" : ""}>${t.p?.emote ?? ""} ${t.p?.team ?? t.id}</option>`).join("");
  let resumo = "";
  if (h2h.a && h2h.b && h2h.a !== h2h.b) {
    const lista = [];
    for (const s of sem) for (const j of s.jogos) {
      if (j.aId === h2h.a && j.bId === h2h.b) lista.push({ nfl: s.nfl, po: s.playoff, pa: j.a, pb: j.b, va: j.a >= j.b });
      else if (j.aId === h2h.b && j.bId === h2h.a) lista.push({ nfl: s.nfl, po: s.playoff, pa: j.b, pb: j.a, va: j.a < j.b });
    }
    const va = lista.filter((x) => x.va).length;
    const pa = lista.reduce((t, x) => t + x.pa, 0);
    const pb = lista.reduce((t, x) => t + x.pb, 0);
    const A = timeDe(h2h.a), B = timeDe(h2h.b);
    resumo = lista.length
      ? `<div class="h2h-placar"><div><span>${A?.emote ?? ""}</span><b>${va}</b><small>${A?.team ?? h2h.a}</small></div><em>x</em><div><span>${B?.emote ?? ""}</span><b>${lista.length - va}</b><small>${B?.team ?? h2h.b}</small></div></div>
         <div class="row"><span>Pontos no confronto</span><b>${num1(pa)} x ${num1(pb)}</b></div>
         ${lista.map((x) => `<div class="row"><span>W${x.nfl}${x.po ? " 🏆" : ""}</span><b class="${x.va ? "pos" : "neg"}">${num1(x.pa)} x ${num1(x.pb)}</b></div>`).join("")}`
      : '<p class="muted">Esses dois ainda não se enfrentaram nas semanas lançadas.</p>';
  }
  return `
  <h2 class="section">League History</h2>
  <div class="chips hist-chips">${chips}</div>
  <section class="card pad">${atual?.playoff ? '<p class="muted">Playoffs · não conta na tabela</p>' : ""}${jogos}</section>
  <h2 class="section">Confronto direto</h2>
  <section class="card pad">
    <div class="h2h-sel"><select id="h2hA">${opc(h2h.a)}</select><span>x</span><select id="h2hB">${opc(h2h.b)}</select></div>
    ${resumo}
  </section>`;
}
