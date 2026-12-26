// node test.js
const a = require('assert'), L = require('./logic.js');
const { LETTERS } = L;
// Fichas de exemplo só para os testes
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
const ex = { id: 'x', sets: 3, min: 8, max: 12, inc: 2 };
const h = (...l) => l.map((sets, i) => ({ date: i, sets: sets.map(([w, r]) => ({ w, r })) }));
a.equal(L.suggest(ex, []).kind, 'new');
let s = L.suggest(ex, h([[20, 12], [20, 12], [20, 13]]));
a.equal(s.kind, 'up'); a.deepEqual(s.sets[0], { w: 22, r: 8 });
a.equal(L.suggest(ex, h([[20, 12], [20, 12]])).kind, 'keep', 'série faltando não sobe carga');
s = L.suggest(ex, h([[20, 12], [18, 11], [16, 9]]));
a.equal(s.kind, 'keep'); a.deepEqual(s.sets.map(x => x.w), [20, 18, 16]);
const same = [[20, 10], [20, 9], [20, 8]];
a.equal(L.suggest(ex, h(same, same, same)).kind, 'keep');
a.equal(L.suggest(ex, h(same, same, same, same)).kind, 'stuck');
a.equal(L.suggest(ex, h(same, same, same, [[20, 10], [20, 10], [20, 8]])).kind, 'keep');
a.equal(L.suggest({ ...ex, inc: 0 }, h([[0, 12], [0, 12], [0, 12]])).sets[0].w, 0);
const P = defaultPlans();
a.equal(L.nextPlan(P, []).id, 'A');
a.equal(L.nextPlan(P, [{ plan: 'E', start: 2 }, { plan: 'B', start: 1 }]).id, 'A');
a.equal(L.nextPlan(P, [{ plan: 'B', start: 3 }]).id, 'C');
a.equal(L.num('22,5', 0, 999, 0), 22.5); a.equal(L.num('abc', 0, 9, 3), 3);
a.equal(new Date(L.weekStart(new Date(2026, 11, 27, 9))).getDate(), 21, 'domingo pertence à semana de segunda');
a.equal(L.normalize({}), null); a.equal(L.normalize({ plans: P, sessions: [] }).plans[2].exercises.length, 5);
// perfis
const prof = { id: 'xhotel', name: 'Hotel', exercises: [{ id: 'q', name: 'Q' }] };
a.equal(L.nextPlan([...P, prof], [{ plan: 'A', start: 1 }, { plan: 'xhotel', start: 9 }]).id, 'B', 'perfil não mexe no rodízio');
a.equal(new Set(L.CATALOG.map(e => e.id)).size, L.CATALOG.length);
let lib = L.library(P, []);
a.equal(lib.filter(e => e.name === 'Supino reto').length, 1); a.equal(lib.find(e => e.name === 'Supino reto').id, 'p1');
const ses = { id: 's', plan: 'livre', name: 'Treino livre', start: 5, items: [{ ex: 'z', name: 'Meu exercício', group: 'Costas', sets: [{ w: 30, r: 10 }] }] };
a.equal(L.library(P, [ses]).find(e => e.id === 'z').group, 'Costas');
const N = L.normalize(JSON.parse(JSON.stringify({ plans: [...P, prof], sessions: [ses] })));
a.equal(N.plans.length, 6); a.equal(N.sessions.length, 1); a.equal(N.plans[5].name, 'Hotel');
// programas prontos
Object.assign(global, { CATALOG: L.CATALOG, fold: L.fold, LETTERS });
const R = require('./programs.js'), names = new Set(L.CATALOG.map(e => e.name));
for (const n of [...R.SWAPS.flat(), ...Object.keys(R.TIPS)]) a(names.has(n), n);
a.equal(new Set(R.SWAPS.flat()).size, R.SWAPS.length * 2);
for (const p of R.PROGRAMS) {
  const seen = {};
  a(p.w.length <= 5);
  for (const w of p.w) {
    const b = R.buildWorkout(w, L.library(P, []));
    a.equal(new Set(b.exercises.map(e => e.id)).size, b.exercises.length);
    for (const e of b.exercises) { a(names.has(e.name) && e.sets > 0 && e.min < e.max, e.name); a.equal(seen[e.id] ?? e.sets, e.sets, p.id + ': ' + e.name); seen[e.id] = e.sets; }
  }
}
a.equal(R.buildWorkout(['x', 'Panturrilha em pé*4'], L.library(P, [])).exercises[0].id, P[2].exercises[4].id, 'reaproveita o id e as cargas');
const E3 = P.map((p, i) => i < 3 ? p : { ...p, exercises: [] });
a.equal(L.nextPlan(E3, [{ plan: 'C', start: 3 }]).id, 'A', 'pula fichas vazias');
a.equal(L.nextPlan(E3, [{ plan: 'A', start: 3 }]).id, 'B');
a.equal(L.nextPlan(P, [{ plan: 'C', start: 3 }], 5).id, 'A', 'programa novo começa no A');
const N2 = L.normalize({ plans: P, sessions: [], since: 7, prev: { plans: E3, since: 2 } });
a.equal(N2.since, 7); a.equal(N2.prev.plans.length, 5); a.equal(N2.prev.since, 2);
// parâmetros: 6 a 9 exercícios, cada músculo 2x por semana, 48 h entre uma vez e outra
const DAYS = { abcde: [0, 1, 2, 3, 4], livres: [0, 1, 2, 3, 4], ppl: [0, 1, 2, 3, 4, 5], supinf: [0, 1, 3, 4], inteiro: [0, 3] };
const ALSO = { 'Afundo com barra': ['Quadríceps'], 'Levantamento terra romeno': ['Glúteos'] };
const ALL = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Glúteos', 'Quadríceps', 'Posterior', 'Panturrilha', 'Trapézio', 'Antebraço'];
for (const p of R.PROGRAMS) {
  const W = p.w.map(w => R.buildWorkout(w, []).exercises), when = {};
  W.forEach(x => a(x.length >= 6 && x.length <= 9, p.id));
  DAYS[p.id].forEach((d, i) => new Set(W[i % W.length].flatMap(e => [L.muscle(e), ...(p.id === 'inteiro' ? ALSO[e.name] || [] : [])])).forEach(m => (when[m] ||= []).push(d)));
  for (const m of ALL) {
    if (p.id === 'inteiro' && ['Trapézio', 'Antebraço'].includes(m)) continue;
    a.equal((when[m] || []).length, 2, `${p.id}: ${m} ${when[m]}`);
    const [x, y] = when[m]; a(y - x >= 2 && x + 7 - y >= 2, `${p.id}: ${m} sem 48 h`);
  }
  // emendando o último treino com o primeiro
  if (W.length > 2) { const last = new Set(W.at(-1).map(L.muscle)); a(!W[0].some(e => last.has(L.muscle(e))), p.id + ' emenda'); }
}
const now = new Date(2026, 11, 23, 18).getTime(), did = h => [{ start: now - h * 36e5, items: [{ name: 'Hack', group: 'Pernas', sets: [{ w: 1, r: 1 }] }] }];
const hk = [{ name: 'Hack', group: 'Pernas' }], fx = [{ name: 'Cadeira flexora', group: 'Pernas' }];
a.deepEqual(L.resting(hk, did(24), now), ['Quadríceps']); a.deepEqual(L.resting(hk, did(47), now), []); a.deepEqual(L.resting(fx, did(24), now), []);
if (process.argv[2]) for (const p of R.PROGRAMS) console.log(p.id, p.w.map(w => { const x = R.buildWorkout(w, []).exercises; return `${x.length}ex ${x.reduce((n, e) => n + e.sets, 0)}s ${Math.round(x.reduce((n, e) => n + e.sets * (e.rest + 45), 0) / 60)}min`; }).join(' | '));
console.log('ok');
