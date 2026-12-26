'use strict';
// Regras de treino, sem tela: testadas em test.js.
const GROUPS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Glúteos', 'Trapézio', 'Antebraço', 'Pescoço'];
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

/* Catálogo para montar treinos: [grupo, descanso, mín., máx., subir kg, nomes]. */
const CATALOG = [
  ['Peito', 90, 8, 12, 2, 'Supino reto|Supino inclinado|Supino declinado|Supino reto com halteres|Supino inclinado com halteres|Crucifixo com halteres'],
  ['Peito', 120, 8, 12, 5, 'Supino na máquina'], ['Peito', 60, 10, 15, 5, 'Crucifixo na máquina|Crossover'], ['Peito', 60, 8, 20, 0, 'Flexão de braço'],
  ['Costas', 90, 8, 12, 5, 'Puxada frontal|Puxada com triângulo|Remada baixa|Remada na máquina|Pulldown'],
  ['Costas', 120, 6, 10, 2, 'Remada cavalinho com apoio|Remada Pendlay com déficit|Remada curvada|Remada unilateral|Remada cavalinho'], ['Costas', 120, 5, 12, 0, 'Barra fixa|Barra fixa neutra'], ['Costas', 150, 5, 8, 5, 'Levantamento terra'],
  ['Pernas', 120, 8, 12, 5, 'Agachamento livre|Agachamento no Smith|Hack|Leg press|Stiff|Agachamento frontal'], ['Glúteos', 120, 8, 12, 5, 'Elevação pélvica|Afundo com barra'],
  ['Pernas', 120, 8, 12, 2, 'Bom dia com barra'], ['Pernas', 150, 6, 10, 5, 'Levantamento terra romeno'], ['Pernas', 120, 4, 10, 0, 'Flexão nórdica'],
  ['Pernas', 90, 10, 12, 2, 'Afundo|Agachamento búlgaro|Passada'],
  ['Pernas', 60, 10, 15, 5, 'Cadeira extensora|Mesa flexora|Cadeira flexora|Cadeira abdutora|Cadeira adutora|Panturrilha em pé|Panturrilha sentado|Panturrilha no leg press'],
  ['Ombros', 90, 8, 12, 2, 'Desenvolvimento com halteres|Desenvolvimento com barra|Desenvolvimento na máquina|Remada alta'],
  ['Ombros', 60, 10, 15, 1, 'Elevação lateral|Elevação frontal|Crucifixo inverso|Face pull|Elevação lateral apoiada no banco'], ['Ombros', 60, 12, 20, 2.5, 'Elevação lateral na polia|Elevação posterior na polia'],
  ['Trapézio', 90, 10, 15, 5, 'Encolhimento|Encolhimento com barra hexagonal|Encolhimento com pegada aberta'],
  ['Antebraço', 60, 12, 20, 1, 'Rosca de punho|Rosca de punho inversa|Rolo de punho'], ['Pescoço', 60, 15, 20, 1, 'Flexão de pescoço|Extensão de pescoço'],
  ['Bíceps', 60, 8, 12, 2, 'Rosca direta|Rosca alternada|Rosca martelo|Rosca Scott|Rosca concentrada|Rosca na polia'],
  ['Bíceps', 60, 10, 15, 2.5, 'Rosca bayesiana'], ['Bíceps', 60, 15, 20, 1, 'Rosca Scott com halter'], ['Tríceps', 75, 10, 15, 2.5, 'Tríceps francês na polia'],
  ['Tríceps', 60, 8, 12, 2.5, 'Tríceps na corda|Tríceps na barra|Tríceps testa|Tríceps francês|Supino fechado'], ['Tríceps', 90, 6, 15, 0, 'Mergulho no banco|Paralelas'],
  ['Abdômen', 45, 12, 20, 0, 'Abdominal|Abdominal infra|Elevação de pernas|Abdominal bicicleta'], ['Abdômen', 45, 10, 15, 5, 'Abdominal na polia'], ['Abdômen', 60, 10, 15, 2.5, 'Abdominal com anilha'],
].flatMap(([group, rest, min, max, inc, l]) => l.split('|').map(name => ({ id: 'c-' + fold(name).replace(/ /g, '-'), name, group, sets: 3, min, max, rest, inc })));
function fold(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }

/** Exercícios disponíveis: os das fichas, os do histórico e os do catálogo, um por nome.
 *  A ordem importa: quem já tem histórico mantém o mesmo id, e com ele as cargas. */
function library(plans, sessions) {
  const ids = new Set(), names = new Set(), out = [];
  const add = e => { const n = fold(e.name); if (ids.has(e.id) || names.has(n)) return; ids.add(e.id); names.add(n); out.push(e); };
  for (const p of plans) p.exercises.forEach(add);
  for (const s of [...sessions].sort((a, b) => b.start - a.start)) for (const i of s.items) if (i.sets.length) add(fromItem(i));
  CATALOG.forEach(add);
  return out.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
/** Recria a configuração de um exercício a partir do que foi feito. */
function fromItem(i) {
  const c = CATALOG.find(x => x.id === i.ex || fold(x.name) === fold(i.name)), bw = i.sets.every(s => !s.w);
  const { min = 8, max = 12, rest = 90, inc = 2 } = c || {};
  return { id: i.ex, name: i.name, group: i.group, sets: Math.min(12, i.sets.length), min, max, rest, inc: bw ? 0 : inc || 2 };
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
function nextPlan(all, sessions, since = 0) {
  // Treinos salvos e fichas vazias ficam fora do rodízio; trocar de programa recomeça do A (since).
  const abc = all.filter(p => LETTERS.includes(p.id)), full = abc.filter(p => p.exercises.length), plans = full.length ? full : abc;
  sessions = sessions.filter(s => LETTERS.includes(s.plan) && s.start >= since);
  const last = sessions.reduce((a, s) => !a || s.start > a.start ? s : a, null);
  return (last && plans.find(p => p.id > last.plan)) || plans[0];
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
  const normPlans = src => {
  const extra = [...new Set(src.filter(p => p && p.id && !LETTERS.includes(p.id)).map(p => str(p.id, 40)))];
  const plans = [...LETTERS, ...extra].map(id => {
    const p = src.find(x => x && str(x.id, 40) === id) || {};
    return { id, name: str(p.name, 40) || (LETTERS.includes(id) ? 'Treino ' + id : 'Treino salvo'), exercises: (Array.isArray(p.exercises) ? p.exercises : []).filter(x => x && x.id).map(x => {
      const min = int(x.min, 1, 100, 8);
      return { id: str(x.id, 40), name: str(x.name, 60) || 'Exercício', group: grp(x.group), sets: int(x.sets, 1, 12, 3), min,
        max: Math.max(min, int(x.max, 1, 100, 12)), rest: int(x.rest, 0, 600, 90), inc: num(x.inc, 0, 50, 2) };
    }) };
  });
  return plans;
  };
  const plans = normPlans(d.plans), time = v => Number.isFinite(v) ? v : 0;
  const prev = d.prev && Array.isArray(d.prev.plans) ? { plans: normPlans(d.prev.plans).slice(0, LETTERS.length), since: time(d.prev.since) } : null;
  const sessions = d.sessions.filter(s => s && s.plan && Number.isFinite(s.start) && Array.isArray(s.items)).map(s => ({
    id: str(s.id, 40) || 's' + s.start, plan: str(s.plan, 40), name: str(s.name, 40) || 'Treino', start: s.start, end: Number.isFinite(s.end) ? s.end : s.start,
    items: s.items.filter(i => i && Array.isArray(i.sets)).map(i => ({ ex: str(i.ex, 40), name: str(i.name, 60), group: grp(i.group),
      sets: i.sets.filter(Boolean).map(x => ({ w: num(x.w, 0, 999, 0), r: int(x.r, 0, 200, 0) })) })) }));
  return { v: 1, plans, sessions, active: null, since: time(d.since), prev };
}
if (typeof module !== 'undefined') module.exports = { CATALOG, fold, library, fromItem, defaultPlans, num, historyOf, suggest, nextPlan, weekStart, setsByGroup, normalize };
