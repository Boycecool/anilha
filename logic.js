'use strict';
// Regras de treino, sem tela: testadas em test.js.
const GROUPS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen'];
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function defaultPlans() {
  let n = 0;
  const e = (name, group, sets, min, max, rest, inc) => ({ id: 'p' + (++n), name, group, sets, min, max, rest, inc });
  return [
    { id: 'A', name: 'Peito', exercises: [
      e('Supino reto', 'Peito', 4, 6, 10, 120, 2), e('Supino inclinado com halteres', 'Peito', 3, 8, 12, 90, 2),
      e('Crucifixo na máquina', 'Peito', 3, 10, 15, 60, 5), e('Crossover', 'Peito', 3, 12, 15, 60, 2.5)] },
    { id: 'B', name: 'Costas', exercises: [
      e('Puxada frontal', 'Costas', 4, 8, 12, 90, 5), e('Remada curvada', 'Costas', 4, 6, 10, 120, 2),
      e('Remada baixa', 'Costas', 3, 8, 12, 90, 5), e('Pulldown', 'Costas', 3, 12, 15, 60, 2.5)] },
    { id: 'C', name: 'Pernas', exercises: [
      e('Agachamento livre', 'Pernas', 4, 6, 10, 150, 5), e('Leg press', 'Pernas', 3, 10, 12, 120, 10),
      e('Cadeira extensora', 'Pernas', 3, 10, 15, 60, 5), e('Mesa flexora', 'Pernas', 4, 8, 12, 90, 5),
      e('Panturrilha em pé', 'Pernas', 4, 10, 15, 60, 5)] },
    { id: 'D', name: 'Ombros', exercises: [
      e('Desenvolvimento com halteres', 'Ombros', 4, 6, 10, 120, 2), e('Elevação lateral', 'Ombros', 4, 10, 15, 60, 1),
      e('Crucifixo inverso', 'Ombros', 3, 12, 15, 60, 5), e('Abdominal', 'Abdômen', 3, 12, 20, 45, 0)] },
    { id: 'E', name: 'Bíceps e tríceps', exercises: [
      e('Rosca direta', 'Bíceps', 3, 8, 12, 75, 2), e('Tríceps na corda', 'Tríceps', 3, 10, 12, 75, 2.5),
      e('Rosca martelo', 'Bíceps', 3, 8, 12, 60, 2), e('Tríceps testa', 'Tríceps', 3, 8, 12, 75, 2),
      e('Rosca Scott', 'Bíceps', 3, 10, 12, 60, 2)] },
  ];
}

function num(v, lo, hi, dflt) {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 100) / 100)) : dflt;
}
const int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
const fmt = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Todas as vezes em que o exercício foi feito, da mais antiga para a mais recente. */
function historyOf(sessions, exId) {
  const out = [];
  for (const s of sessions) for (const it of s.items)
    if (it.ex === exId && it.sets.length) out.push({ date: s.start, sets: it.sets });
  return out.sort((a, b) => a.date - b.date);
}
const topW = sets => Math.max(...sets.map(s => s.w));
const reps = sets => sets.reduce((a, s) => a + s.r, 0);

/** Progressão dupla: primeiro ganha repetições dentro da faixa, depois sobe a carga. */
function suggest(ex, hist) {
  const bw = !ex.inc;
  if (!hist.length) return { kind: 'new', text: bw ? `Faça de ${ex.min} a ${ex.max} repetições.` : `Primeira vez: escolha uma carga para ${ex.min} a ${ex.max} repetições.`,
    sets: Array.from({ length: ex.sets }, () => ({ w: bw ? 0 : null, r: ex.min })) };
  const last = hist[hist.length - 1].sets;
  const at = i => last[Math.min(i, last.length - 1)];
  const hitTop = last.length >= ex.sets && last.every(s => s.r >= ex.max);
  const mk = f => Array.from({ length: ex.sets }, (_, i) => f(at(i)));
  if (hitTop && !bw) return { kind: 'up', text: `Suba ${fmt(ex.inc)} kg: você fechou todas as séries com ${ex.max} ou mais.`,
    sets: mk(s => ({ w: Math.round((s.w + ex.inc) * 100) / 100, r: ex.min })) };
  if (hitTop) return { kind: 'up', text: 'Você fechou o topo da faixa. Aumente a meta ou dificulte o exercício.', sets: mk(s => ({ w: 0, r: s.r })) };
  if (hist.length >= 4) {
    const [base, ...rec] = hist.slice(-4).map(h => h.sets);
    if (rec.every(x => topW(x) <= topW(base) && reps(x) <= reps(base)))
      return { kind: 'stuck', text: bw ? 'Sem avanço há 3 treinos. Reveja descanso e sono.' : 'Sem avanço há 3 treinos. Experimente baixar uns 10% e subir de novo.', sets: mk(s => ({ w: s.w, r: s.r })) };
  }
  return { kind: 'keep', text: bw ? `Tente uma repetição a mais, até ${ex.max}.` : `Mantenha a carga e busque uma repetição a mais, até ${ex.max}.`, sets: mk(s => ({ w: s.w, r: s.r })) };
}

/** Próxima ficha na sequência A→E, a partir do último treino concluído. */
function nextPlan(plans, sessions) {
  const last = sessions.reduce((a, s) => !a || s.start > a.start ? s : a, null);
  const i = last ? plans.findIndex(p => p.id === last.plan) : -1;
  return plans[(i + 1) % plans.length];
}
function weekStart(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime();
}
function setsByGroup(sessions, from) {
  const m = {};
  for (const s of sessions) if (s.start >= from) for (const it of s.items) m[it.group] = (m[it.group] || 0) + it.sets.length;
  return GROUPS.filter(g => m[g]).map(g => [g, m[g]]).sort((a, b) => b[1] - a[1]);
}
/** Confere um backup antes de aceitar; devolve null se não servir. */
function normalize(d) {
  if (!d || !Array.isArray(d.plans) || !Array.isArray(d.sessions)) return null;
  const str = (v, m) => String(v ?? '').slice(0, m);
  const grp = g => GROUPS.includes(g) ? g : GROUPS[0];
  const plans = LETTERS.map(id => {
    const p = d.plans.find(x => x && x.id === id) || {};
    return { id, name: str(p.name, 40) || 'Treino ' + id, exercises: (Array.isArray(p.exercises) ? p.exercises : []).filter(x => x && x.id).map(x => {
      const min = int(x.min, 1, 100, 8);
      return { id: str(x.id, 40), name: str(x.name, 60) || 'Exercício', group: grp(x.group), sets: int(x.sets, 1, 12, 3), min,
        max: Math.max(min, int(x.max, 1, 100, 12)), rest: int(x.rest, 0, 600, 90), inc: num(x.inc, 0, 50, 2) };
    }) };
  });
  const sessions = d.sessions.filter(s => s && LETTERS.includes(s.plan) && Number.isFinite(s.start) && Array.isArray(s.items)).map(s => ({
    id: str(s.id, 40) || 's' + s.start, plan: s.plan, name: str(s.name, 40), start: s.start, end: Number.isFinite(s.end) ? s.end : s.start,
    items: s.items.filter(i => i && Array.isArray(i.sets)).map(i => ({ ex: str(i.ex, 40), name: str(i.name, 60), group: grp(i.group),
      sets: i.sets.filter(Boolean).map(x => ({ w: num(x.w, 0, 999, 0), r: int(x.r, 0, 200, 0) })) })) }));
  return { v: 1, plans, sessions, active: null };
}
if (typeof module !== 'undefined') module.exports = { defaultPlans, num, historyOf, suggest, nextPlan, weekStart, setsByGroup, normalize };
