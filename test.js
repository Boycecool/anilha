// node test.js
const a = require('assert'), L = require('./logic.js');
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
const P = L.defaultPlans();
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
Object.assign(global, { CATALOG: L.CATALOG, fold: L.fold });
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
console.log('ok');
