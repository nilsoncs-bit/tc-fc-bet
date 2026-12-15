import { simulateMatch } from "../functions/engine.js";
import { SEED, PLAYOFF_SPOTS, BYE_SPOTS, TOTAL_SEASON_WEEKS, MEDALHAS } from "../functions/data.js";
import { nflDe } from "./utils.js";

function standingsRows(state) {
  const rows = Object.fromEntries(
    state.schedule.players.map((p) => {
      const s = SEED[p.id] ?? { w: 0, l: 0, pf: 0, pa: 0 };
      return [p.id, { id: p.id, name: p.name, team: p.team, w: s.w, l: s.l, pf: s.pf, pa: s.pa, ajustado: false }];
    })
  );
  for (const [week, weekRes] of Object.entries(state.results)) {
    // Playoff (depois da W14) não conta na tabela da temporada regular
    if (state.nfl && nflDe(state, week) > TOTAL_SEASON_WEEKS) continue;
    for (const r of Object.values(weekRes)) {
      const A = rows[r.aId];
      const B = rows[r.bId];
      if (!A || !B) continue;
      A.pf += r.a;
      A.pa += r.b;
      B.pf += r.b;
      B.pa += r.a;
      if (r.winner === "A") { A.w++; B.l++; } else { B.w++; A.l++; }
    }
  }
  // Ajuste manual da tabela: soma por cima do histórico
  for (const [id, aj] of Object.entries(state.ajusteTabela ?? {})) {
    if (!rows[id]) continue;
    rows[id].w += aj.w;
    rows[id].l += aj.l;
    rows[id].pf += aj.pf;
    rows[id].pa += aj.pa;
    rows[id].ajustado = true;
  }
  return Object.values(rows);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Playoff, bye (2 primeiros) e último lugar: os jogos restantes são simulados com a média de pontos feitos até agora
function playoffChances(rows, sigma, sims = 2000) {
  const counts = Object.fromEntries(rows.map((r) => [r.id, 0]));
  const bye = Object.fromEntries(rows.map((r) => [r.id, 0]));
  const ultimo = Object.fromEntries(rows.map((r) => [r.id, 0]));
  for (let s = 0; s < sims; s++) {
    const sim = rows.map((r) => ({
      id: r.id,
      w: r.w,
      l: r.l,
      pf: r.pf,
      mean: r.mean,
      rem: Math.max(0, TOTAL_SEASON_WEEKS - (r.w + r.l)),
    }));
    const maxRem = Math.max(0, ...sim.map((x) => x.rem));
    for (let wk = 0; wk < maxRem; wk++) {
      const pool = shuffle(sim.filter((x) => x.rem > wk));
      for (let i = 0; i + 1 < pool.length; i += 2) {
        const A = pool[i];
        const B = pool[i + 1];
        const res = simulateMatch(A.mean, B.mean, { sigma });
        A.pf += res.scoreA;
        B.pf += res.scoreB;
        if (res.winner === "A") { A.w++; B.l++; } else { B.w++; A.l++; }
      }
    }
    sim.sort((x, y) => y.w - x.w || y.pf - x.pf);
    sim.slice(0, PLAYOFF_SPOTS).forEach((x) => counts[x.id]++);
    sim.slice(0, BYE_SPOTS).forEach((x) => bye[x.id]++);
    if (sim.length) ultimo[sim[sim.length - 1].id]++;
  }
  const pct = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round((v / sims) * 100)]));
  return { playoff: pct(counts), bye: pct(bye), ultimo: pct(ultimo) };
}

export function standingsView(state, sigma = 30) {
  const rows = standingsRows(state)
    .map((r) => {
      const g = r.w + r.l;
      return { ...r, mean: g ? r.pf / g : 100 };
    })
    .sort((x, y) => y.w - x.w || y.pf - x.pf);
  const chances = playoffChances(rows, sigma);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    team: r.team,
    w: r.w,
    l: r.l,
    pct: r.w + r.l ? (r.w / (r.w + r.l)).toFixed(3).replace(/^0/, "") : ".000",
    pf: +r.pf.toFixed(1),
    pa: +r.pa.toFixed(1),
    ajustado: r.ajustado,
    playoff: chances.playoff[r.id],
    bye: chances.bye[r.id],
    ultimo: chances.ultimo[r.id],
    medalhas: (MEDALHAS[r.id] ?? []).map(([ano, pos]) => ({ ano, pos })),
  }));
}
