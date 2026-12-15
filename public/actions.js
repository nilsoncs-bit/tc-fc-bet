function pickLeg(fixtureId, market, side, team) {
  const key = (l) =>
    l.fixtureId === fixtureId && l.market === market && l.side === side && (l.team ?? null) === (team ?? null);
  if (slip.some(key)) {
    slip = slip.filter((l) => !key(l));
    return;
  }
  // Melhor/pior da rodada e Futuras são sempre aposta simples
  if (market === "mb" || market === "mp" || FUTURAS.includes(market)) {
    slip = [{ fixtureId: null, market, side, team }];
    return;
  }
  slip = slip.filter((l) => l.fixtureId !== fixtureId && l.market !== "mb" && l.market !== "mp" && !FUTURAS.includes(l.market));
  slip.push({ fixtureId, market, side, team });
}

function atualizaBarra(s) {
  const a = document.getElementById("bA");
  const b = document.getElementById("bB");
  const o = document.getElementById("bOdds");
  if (!a || !b || !o) return;
  a.style.width = s + "%";
  b.style.width = 100 - s + "%";
  o.textContent = `Odd ${odd(100 / s)} · Odd ${odd(100 / (100 - s))}`;
}

document.addEventListener("click", async (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  try {
    if (el.dataset.tab) {
      tab = el.dataset.tab;
      render();
    } else if (el.hasAttribute("data-trilha-pausa")) {
      if (audio.paused) { trilhaPausada = false; await audio.play().catch(() => {}); }
      else { trilhaPausada = true; audio.pause(); }
      atualizaTrilhaBar();
    } else if (el.hasAttribute("data-trilha-x")) {
      try { localStorage.setItem(trilhaChave(), "1"); } catch {}
      audio.pause();
      render();
    } else if (el.dataset.histSemana) {
      histSemana = Number(el.dataset.histSemana);
      render();
    } else if (el.dataset.cashout) {
      const v = Number(el.dataset.valor);
      if (!confirm(`Cancelar esta aposta e receber ${v} GC agora?`)) return;
      state = await post({ action: "cashout", index: Number(el.dataset.cashout), valor: v });
      render();
    } else if (el.hasAttribute("data-desligar-rodada")) {
      const msg = state.rodadaDesligada
        ? "Religar Melhor da rodada e Odireston (mercados, coroa, troféu e destaque)?"
        : "Desligar tudo de Melhor da rodada e Odireston até você religar?";
      if (!confirm(msg)) return;
      state = await post({ action: "desligarRodada", password: adminPw }, false);
      render();
    } else if (el.hasAttribute("data-hist-salvar")) {
      const nfl = $("#histNfl").value;
      const text = $("#histTexto").value;
      if (!text.trim() && !confirm(`Texto vazio apaga a W${nfl} do League History. Continuar?`)) return;
      state = await post({ action: "historicoSemana", password: adminPw, nfl, text }, false);
      alert(text.trim() ? `W${nfl} salva no League History.` : `W${nfl} apagada.`);
      render();
    } else if (el.hasAttribute("data-trilha-enviar")) {
      const f = $("#trilhaArq").files[0];
      if (!f) return alert("Escolha um arquivo MP3.");
      if (f.size > 4.5 * 1024 * 1024) return alert("Arquivo grande demais (máximo 4,5 MB).");
      el.disabled = true;
      el.textContent = "ENVIANDO...";
      const r = await fetch(`${API}?action=trilha`, {
        method: "POST",
        headers: { "Content-Type": f.type || "audio/mpeg", "x-admin-password": adminPw, "x-nome": encodeURIComponent(f.name) },
        body: f,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Erro ao enviar");
      state = data;
      trilhaPausada = false;
      render();
      syncTrilha();
    } else if (el.hasAttribute("data-trilha-remover")) {
      if (!confirm("Remover a trilha sonora para todos?")) return;
      state = await post({ action: "trilhaRemover", password: adminPw }, false);
      syncTrilha();
      render();
    } else if (el.hasAttribute("data-convidado")) {
      entrarConvidado();
    } else if (el.hasAttribute("data-login")) {
      await login($("#lname").value, $("#lpin").value.trim());
    } else if (el.dataset.action === "logout") {
      logout();
    } else if (el.dataset.pick && convidado()) {
      alert("Convidado só visualiza. Entre com seu nome para apostar.");
    } else if (el.dataset.pick) {
      pickLeg(el.dataset.pick, el.dataset.market, el.dataset.side, el.dataset.team);
      if (navigator.vibrate) navigator.vibrate(10);
      render();
    } else if (el.hasAttribute("data-clear")) {
      slip = [];
      render();
    } else if (el.hasAttribute("data-bet")) {
      if (!slip.length) return;
      const snapshot = slip.map((l) => ({ label: legLabel(l), odd: legOdd(l) }));
      const total = totalOdd();
      const apostado = stake;
      const legs = slip.map(({ fixtureId, market, side, team }) =>
        market === "mb" || market === "mp" || FUTURAS.includes(market) ? { market, target: team } : { fixtureId, market, side, team });
      const semana = state.semana;
      state = slip.length === 1
        ? await post({ action: "bet", ...legs[0], stake })
        : await post({ action: "multi", legs, stake });
      slip = [];
      const num = (me()?.history ?? []).filter((h) => h.type === "bet" || h.type === "multi").length;
      recibo = { legs: snapshot, odd: total, stake: apostado, retorno: Math.floor(apostado * total), num, week: semana };
      render();
    } else if (el.hasAttribute("data-recibo-fechar")) {
      recibo = null;
      render();
    } else if (el.dataset.filtro) {
      filtroApostas = el.dataset.filtro;
      render();
    } else if (el.dataset.statEscopo) {
      statsEscopo = el.dataset.statEscopo;
      render();
    } else if (el.hasAttribute("data-theme-toggle")) {
      applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
      render();
    } else if (el.hasAttribute("data-novidades")) {
      modalNov = { pagina: 0 };
      render();
    } else if (el.hasAttribute("data-nov-next")) {
      modalNov.pagina = Math.min(modalNov.pagina + 1, NOVIDADES.paginas.length - 1);
      render();
    } else if (el.hasAttribute("data-nov-prev")) {
      modalNov.pagina = Math.max(modalNov.pagina - 1, 0);
      render();
    } else if (el.hasAttribute("data-nov-fechar")) {
      localStorage.setItem("tcfc-novidades-visto", NOVIDADES.versao);
      modalNov = null;
      render();
    } else if (el.hasAttribute("data-emote-save")) {
      state = await post({ action: "emote", emote: $("#emote").value });
      alert("Emote salvo.");
      render();
    } else if (el.dataset.duelAccept) {
      state = await post({ action: "duelAccept", duelId: el.dataset.duelAccept });
      alert("Desafio aceito.");
      render();
    } else if (el.dataset.duelRecusar) {
      state = await post({ action: "duelRecusar", duelId: el.dataset.duelRecusar });
      alert("Desafio recusado. Valor devolvido.");
      render();
    } else if (el.dataset.duelCancelar) {
      state = await post({ action: "duelCancelar", duelId: el.dataset.duelCancelar });
      alert("Desafio cancelado. Valor devolvido.");
      render();
    } else if (el.hasAttribute("data-duel-novo")) {
      sheet = { tipo: "novo" };
      render();
    } else if (el.dataset.espec) {
      sheet = { tipo: "espec", duelId: el.dataset.espec };
      render();
    } else if (el.dataset.medalhas) {
      sheet = { tipo: "medalhas", id: el.dataset.medalhas };
      render();
    } else if (el.hasAttribute("data-sheet-fechar")) {
      sheet = null;
      render();
    } else if (el.hasAttribute("data-duel-enviar")) {
      const modo = $("#dMod").value;
      const body = { action: "duelCreate", desafiado: $("#dAdv").value, valor: Number($("#dVal").value), modo };
      if (modo === "barra") {
        body.mediador = $("#dMed").value;
        body.barra = Number($("#dBarra").value);
      }
      state = await post(body);
      sheet = null;
      alert("Desafio enviado.");
      render();
    } else if (el.hasAttribute("data-espec-enviar")) {
      state = await post({ action: "duelApostar", duelId: el.dataset.duel, side: $("#eLado").value, modo: $("#eMod").value, valor: Number($("#eVal").value) });
      sheet = null;
      alert("Aposta de espectador registrada.");
      render();
    } else if (el.hasAttribute("data-adminlogin")) {
      adminPw = $("#pw").value;
      render();
    } else if (el.hasAttribute("data-freeze")) {
      state = await post({ action: "freeze", password: adminPw }, false);
      alert(state.frozen ? "Todos os jogos congelados." : "Jogos liberados.");
      render();
    } else if (el.dataset.barraProjecao) {
      state = await post({ action: "odds", password: adminPw, valores: { [el.dataset.barraProjecao]: null } }, false);
      render();
    } else if (el.dataset.futSuspender) {
      state = await post({ action: "futurasAdmin", password: adminPw, suspensos: { [el.dataset.futSuspender]: el.dataset.valor === "1" } }, false);
      render();
    } else if (el.hasAttribute("data-fut-salvar")) {
      const manual = { fc: {}, fps: {}, fpn: {}, fl: {} };
      document.querySelectorAll("input[data-fut]").forEach((i) => { manual[i.dataset.fut][i.dataset.futId] = i.value.trim(); });
      state = await post({ action: "futurasAdmin", password: adminPw, manual }, false);
      alert("Odds das Futuras salvas.");
      render();
    } else if (el.hasAttribute("data-fut-recalcular")) {
      state = await post({ action: "futurasAdmin", password: adminPw, recalcular: true }, false);
      alert("Futuras recalculadas.");
      render();
    } else if (el.hasAttribute("data-fut-campeao")) {
      const id = $("#futCampeao").value;
      if (!confirm(id ? "Definir o campeão e pagar as apostas de campeão?" : "Remover o campeão e reabrir as apostas de campeão?")) return;
      state = await post({ action: "futurasAdmin", password: adminPw, campeao: id }, false);
      render();
    } else if (el.dataset.destaqueOk) {
      try { localStorage.setItem(el.dataset.destaqueOk, "1"); } catch {}
      render();
    } else if (el.hasAttribute("data-copiar-confrontos")) {
      await copiarTexto(textoConfrontos());
      alert("Confrontos copiados.");
    } else if (el.hasAttribute("data-copiar-placares")) {
      await copiarTexto(textoPlacares());
      alert("Placares copiados.");
    } else if (el.dataset.duelAdminCancelar) {
      const todos = el.dataset.duelAdminCancelar === "todos";
      if (!confirm(todos ? "Cancelar todos os 1x1 em aberto e devolver os valores?" : "Cancelar este 1x1 e devolver os valores?")) return;
      state = await post({ action: "duelAdminCancelar", password: adminPw, duelId: el.dataset.duelAdminCancelar }, false);
      render();
    } else if (el.hasAttribute("data-fechar-rodada")) {
      if (state.frozen) return alert("Todos os jogos estão congelados. Libere os jogos para mexer só no melhor/Odireston.");
      state = await post({ action: "fecharRodada", password: adminPw }, false);
      render();
    } else if (el.dataset.extrasJogo) {
      const valor = el.dataset.valor === "1";
      state = await post({ action: "fecharExtrasJogo", password: adminPw, fid: el.dataset.extrasJogo, valor }, false);
      render();
    } else if (el.hasAttribute("data-avancar")) {
      const faltam = state.fixtures.filter((f) => !f.result).length;
      const proxima = state.fila.some((x) => x.nfl === state.nfl.atual + 1);
      const avisos = [
        faltam ? `${faltam} jogo(s) ainda sem placar: as apostas deles ficam abertas (dá para liquidar depois em Outras ferramentas).` : "",
        proxima ? "" : `Não há confrontos da W${state.nfl.atual + 1} na fila: os confrontos atuais continuam.`,
      ].filter(Boolean).join("\n\n");
      if (!confirm(`Fechar a ${state.semana} e avançar?${avisos ? "\n\n" + avisos : ""}`)) return;
      const r = await post({ action: "avancarSemana", password: adminPw, semanaAtual: state.week }, false);
      state = r;
      alert(`Agora é ${state.semana}. Bônus de 100 GC para ${r.bonus.length} jogador(es).${r.trocouConfrontos ? " Confrontos da fila carregados." : ""}`);
      render();
    } else if (el.hasAttribute("data-config-save")) {
      const pct = ["margemVitoria", "margemHandicap", "margemTotal", "pOver", "margemRodada", "margemFuturas"];
      const config = {};
      document.querySelectorAll("input[data-cfg]").forEach((i) => {
        const k = i.dataset.cfg;
        const v = i.value.trim().replace(",", ".");
        if (v === "") config[k] = "";
        else config[k] = pct.includes(k) ? Number(v) / 100 : Number(v);
      });
      state = await post({ action: "config", password: adminPw, config }, false);
      alert("Configuração salva.");
      render();
    } else if (el.hasAttribute("data-semana-nfl")) {
      state = await post({ action: "semanaNfl", password: adminPw, semana: Number($("#nflSemana").value), temporada: Number($("#nflTemporada").value) }, false);
      alert(`Semana renomeada: ${state.semana}.`);
      render();
    } else if (el.dataset.filaRemover) {
      if (!confirm(`Remover a W${el.dataset.filaRemover} da fila?`)) return;
      state = await post({ action: "filaRemover", password: adminPw, nfl: Number(el.dataset.filaRemover) }, false);
      render();
    } else if (el.dataset.congelar) {
      const valor = el.dataset.valor === "1";
      state = await post({ action: "congelarJogo", password: adminPw, fid: el.dataset.congelar, valor }, false);
      render();
    } else if (el.hasAttribute("data-odds-save")) {
      // Só a barra que foi mexida vira ajuste manual; campos de texto vazios voltam para a projeção
      const valores = {};
      document.querySelectorAll("input[data-odd]").forEach((i) => { if (i.dataset.mexeu) valores[i.dataset.odd] = Number(i.value); });
      const campos = (attr) => {
        const m = {};
        document.querySelectorAll(`input[${attr}]`).forEach((i) => { m[i.getAttribute(attr)] = i.value.trim(); });
        return m;
      };
      state = await post({
        action: "odds", password: adminPw, valores,
        handicap: campos("data-hc"), total: campos("data-tot"),
        melhor: campos("data-mb"), pior: campos("data-mp"),
      }, false);
      alert("Odds salvas.");
      render();
    } else if (el.hasAttribute("data-aplicar-placares")) {
      const linhas = $("#placaresTexto").value.split("\n").map((l) => l.trim()).filter(Boolean);
      const scores = {};
      linhas.forEach((l, i) => {
        const nums = l.replace(/,/g, ".").split(/\s+/).map(Number);
        if (nums.length >= 2 && nums.every(Number.isFinite)) scores[`f${i + 1}`] = { a: nums[0], b: nums[1] };
      });
      if (!Object.keys(scores).length) throw new Error("Nenhum placar válido. Use o formato: 146.7 94.6");
      if (linhas.length !== state.fixtures.length && !confirm(`Você colou ${linhas.length} linhas e a rodada tem ${state.fixtures.length} jogos. Aplicar mesmo assim?`)) return;
      state = await post({ action: "resultadoAlterar", password: adminPw, scores }, false);
      alert("Placares aplicados e apostas liquidadas.");
      render();
    } else if (el.hasAttribute("data-compartilhar")) {
      await compartilharBilhete();
    } else if (el.hasAttribute("data-ajuste-tabela")) {
      state = await post({
        action: "ajusteTabela", password: adminPw, target: $("#atTime").value,
        w: $("#atW").value, l: $("#atL").value, pf: $("#atPF").value, pa: $("#atPA").value,
      }, false);
      alert("Ajuste da tabela aplicado.");
      render();
    } else if (el.hasAttribute("data-ajuste")) {
      state = await post({
        action: "ajuste", password: adminPw,
        target: $("#ajUser").value, delta: Number($("#ajVal").value), motivo: $("#ajMotivo").value,
      }, false);
      alert("Ajuste aplicado.");
      render();
    } else if (el.dataset.cancelar) {
      const [target, index] = el.dataset.cancelar.split("|");
      if (!confirm("Cancelar esta aposta? O valor volta para o saldo do jogador.")) return;
      state = await post({ action: "cancelarAposta", password: adminPw, target, index: Number(index) }, false);
      alert("Aposta cancelada.");
      render();
    } else if (el.hasAttribute("data-reopen")) {
      if (!confirm("Reabrir os confrontos desta rodada? Os placares lançados nela serão apagados.")) return;
      state = await post({ action: "reopen", password: adminPw }, false);
      alert("Confrontos reabertos.");
      render();
    } else if (el.hasAttribute("data-reset-pin")) {
      const target = $("#resetSel").value;
      if (!confirm("Apagar o PIN deste jogador? Ele cria um novo no próximo acesso.")) return;
      state = await post({ action: "resetPin", password: adminPw, target }, false);
      alert("PIN apagado.");
      render();
    } else if (el.hasAttribute("data-settle-prev")) {
      const week = $("#prevWeek").value.trim();
      const text = $("#prevText").value;
      const scores = {};
      $("#prevScores").value
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((l, i) => {
          const [a, b] = l.replace(/,/g, ".").split(/\s+/).map(Number);
          scores[`f${i + 1}`] = { a, b };
        });
      state = await post({ action: "settlePrevious", password: adminPw, week, text, scores }, false);
      alert("Rodada anterior liquidada.");
      render();
    } else if (el.hasAttribute("data-schedule")) {
      state = await post({ action: "schedule", password: adminPw, target: $("#target").value, text: $("#sched").value }, false);
      alert($("#target").value === "fila" ? "Fila atualizada." : "Confrontos desta semana salvos.");
      render();
    } else if (el.hasAttribute("data-save")) {
      const scores = {};
      document.querySelectorAll("input[data-fid]").forEach((i) => {
        const id = i.dataset.fid;
        scores[id] ??= {};
        if (i.value !== "") scores[id][i.dataset.side] = Number(i.value);
      });
      state = await post({ action: "resultadoAlterar", password: adminPw, scores }, false);
      alert("Resultados salvos e apostas liquidadas.");
      render();
    }
  } catch (err) {
    alert(err.message);
  }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "stake") {
    stake = Math.max(0, Math.floor(Number(e.target.value) || 0));
    const pot = document.getElementById("pot");
    if (pot) pot.textContent = Math.floor(stake * totalOdd());
  }
  if (e.target.id === "dBarra") atualizaBarra(Number(e.target.value));
  if (e.target.dataset && e.target.dataset.odd) {
    const fid = e.target.dataset.odd;
    e.target.dataset.mexeu = "1";
    const p = Number(e.target.value);
    const o = oddsPrevia(p);
    const txt = document.querySelector(`[data-odd-txt="${fid}"]`);
    if (txt) txt.textContent = `${p}% · odd ${odd(o.oddA)} · ${100 - p}% · odd ${odd(o.oddB)}`;
  }
});

document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "dMod") {
    const barra = t.value === "barra";
    const med = document.getElementById("linhaMed");
    const bar = document.getElementById("linhaBarra");
    if (med) med.style.display = barra ? "" : "none";
    if (bar) bar.style.display = barra ? "" : "none";
  }
  if (t.id === "h2hA" || t.id === "h2hB") {
    h2h[t.id === "h2hA" ? "a" : "b"] = t.value;
    render();
    return;
  }
  if (t.id === "dAdv") {
    const eu = me();
    const adv = state.players.find((p) => p.id === t.value);
    if (!eu || !adv) return;
    const s = barraSugerida(eu.projection, adv.projection);
    const barra = document.getElementById("dBarra");
    const nomeB = document.getElementById("bNomeB");
    if (barra) barra.value = s;
    if (nomeB) nomeB.textContent = adv.name;
    atualizaBarra(s);
  }
});

// Lembra quais blocos do Admin estão abertos
document.addEventListener("toggle", (e) => {
  const id = e.target?.dataset?.bloco;
  if (!id) return;
  if (e.target.open) adminAbertos.add(id);
  else adminAbertos.delete(id);
}, true);

window.addEventListener("focus", load);
initTheme();
// Abertura numa camada própria, criada uma vez, para a animação não reiniciar quando a tela redesenha
const camadaSplash = document.createElement("div");
camadaSplash.innerHTML = splashView();
document.body.appendChild(camadaSplash);
let splashPo = false;
try { splashPo = localStorage.getItem("tcfc-playoff") === "1"; } catch {}
setTimeout(() => { splash = false; camadaSplash.remove(); }, splashPo ? 4200 : 3400);
load();
