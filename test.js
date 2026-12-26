// node test.js
const a = require('assert'), X = require('./exercicios.js'), L = { ...require('./logic.js'), CATALOG: X.CATALOG };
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
a.equal(L.nextPlan([], []), null);
a.equal(L.nextPlan(P, []).id, 'A');
a.equal(L.nextPlan(P, [{ plan: 'E', start: 2 }, { plan: 'B', start: 1 }]).id, 'A');
a.equal(L.nextPlan(P, [{ plan: 'B', start: 3 }, { plan: 'apagada', start: 9 }]).id, 'C');
a.equal(L.nextPlan(P.map((p, i) => i ? p : { ...p, exercises: [] }), [{ plan: 'E', start: 3 }]).id, 'B', 'pula ficha vazia');
a.equal(L.num('22,5', 0, 999, 0), 22.5); a.equal(L.num('abc', 0, 9, 3), 3);
a.equal(new Date(L.weekStart(new Date(2026, 11, 27, 9))).getDate(), 21, 'domingo pertence à semana de segunda');
a.equal(L.normalize({}), null); a.equal(L.normalize({ v: 2, plans: P, sessions: [] }).plans[2].exercises.length, 5);
a.equal(new Set(L.CATALOG.map(e => e.id)).size, L.CATALOG.length);
const lib = L.library(P, []);
a.equal(lib.filter(e => e.name === 'Supino reto').length, 1); a.equal(lib.find(e => e.name === 'Supino reto').id, 'p1');
const ses = { id: 's', plan: 'livre', name: 'Treino livre', start: 5, items: [{ ex: 'z', name: 'Meu exercício', group: 'Costas', sets: [{ w: 30, r: 10 }] }] };
a.equal(L.library([], [ses]).find(e => e.id === 'z').group, 'Costas');
// migração da versão 1: saem as fichas prontas intactas, ficam as editadas e todo o histórico
const edited = JSON.parse(JSON.stringify(P)); edited[1].exercises[0].sets = 5;
let m = L.normalize({ v: 1, plans: [...edited, { id: 'xm', name: 'Minha', exercises: [{ id: 'q', name: 'Q' }] }], sessions: [ses, { ...ses, id: 'a', plan: 'A', start: 8 }], since: 9 });
a.deepEqual(m.plans.map(p => p.id), ['B', 'xm']); a.equal(m.sessions.length, 2); a.equal(m.sessions[1].plan, 'antiga'); a.equal(m.v, 2);
m = L.normalize({ v: 1, plans: P, sessions: [], prev: { plans: edited } }); a.deepEqual(m.plans.map(p => p.id), ['ant-B']);
a.equal(L.normalize({ v: 2, plans: P, sessions: [] }).plans.length, 5, 'na versão 2 nada é removido');
// dicas e trocas
const R = require('./tips.js'), names = new Set(L.CATALOG.map(e => e.name));
for (const n of [...R.SWAPS.flat(), ...Object.keys(R.TIPS)]) a(names.has(n), n);
a.equal(new Set(R.SWAPS.flat()).size, R.SWAPS.length * 2);
const now = new Date(2026, 11, 23, 18).getTime(), did = h => [{ start: now - h * 36e5, items: [{ name: 'Hack', group: 'Pernas', sets: [{ w: 1, r: 1 }] }] }];
const hk = [{ name: 'Hack', group: 'Pernas' }], fx = [{ name: 'Cadeira flexora', group: 'Pernas' }];
a.deepEqual(L.resting(hk, did(24), now), ['Quadríceps']); a.deepEqual(L.resting(hk, did(47), now), []); a.deepEqual(L.resting(fx, did(24), now), []);
// catálogo
a(L.CATALOG.length > 450); a.equal(new Set(L.CATALOG.map(e => X.fold(e.name))).size, L.CATALOG.length);
for (const e of L.CATALOG) a(e.name && e.id.length <= 40 && e.name.length <= 60 && X.GROUPS.includes(e.group) && e.min <= e.max && e.max <= 200, e.name);
for (const g of X.GROUPS) a(L.CATALOG.some(e => e.group === g), g);
a.deepEqual(L.unitOf('Prancha (segundos)').short, 's'); a.equal(L.unitOf('Supino').short, 'rep.');
a(/20 a 60 segundos/.test(L.suggest({ name: 'Prancha (segundos)', sets: 3, min: 20, max: 60, inc: 0 }, []).text));
m = L.normalize({ v: 2, plans: [], sessions: [{ ...ses, items: [{ ex: 'k', name: 'Mesa flexora', group: 'Pernas', sets: [{ w: 1, r: 1 }] }, { ex: 'y', name: 'Meu leg', group: 'Pernas', sets: [{ w: 1, r: 1 }] }] }] });
a.deepEqual(m.sessions[0].items.map(i => i.group), ['Posterior', 'Quadríceps'], 'Pernas vira músculo');
// exercícios próprios
const cu = { id: 'meu1', name: 'Remada do Zé', group: 'Costas', sets: 4, min: 6, max: 9, rest: 100, inc: 3 };
a.deepEqual(L.normalize({ v: 2, plans: [], sessions: [], custom: [cu, null] }).custom, [cu]); a.deepEqual(L.normalize({ v: 2, plans: [], sessions: [] }).custom, []);
a.equal(L.library([], [], [cu]).find(e => e.id === 'meu1').sets, 4);
a.equal(L.normalize({ v: 2, plans: [], sessions: [{ ...ses, items: [{ ...ses.items[0], sub: 'Supino' }] }] }).sessions[0].items[0].sub, 'Supino');
a.equal(L.normalize({ v: 1, plans: P, sessions: [] }, true).plans.length, 5, 'restaurar um backup antigo traz as fichas prontas');
// importar histórico: soma, não repete, junta pelo nome e não toca nas fichas
const it = (ex, name, w) => ({ ex, name, group: 'Peito', sets: [{ w, r: 8 }] }), base = { plans: [{ id: 'n1', name: 'Peito', exercises: [{ ...cu, id: 'novo', name: 'Supino reto' }] }], custom: [cu], sessions: [{ id: 's1', plan: 'n1', name: 'Peito', start: 10, end: 11, items: [it('novo', 'Supino reto', 50)] }] };
const inc = { sessions: [{ ...base.sessions[0] }, { id: 's0', plan: 'zz', name: 'peito', start: 5, end: 6, items: [it('velho', 'Supino Reto', 40)] }, { id: 's9', plan: 'n1', name: 'Outra', start: 7, end: 8, items: [it('u', 'Só meu', 9)] }], custom: [{ ...cu, id: 'outro' }, { ...cu, id: 'c2', name: 'Outro exercício' }] };
const M = L.mergeHistory(base, inc);
a.deepEqual([M.added, M.repeated, M.sessions.length, M.custom.length], [2, 1, 3, 2]); a.equal(L.historyOf(M.sessions, 'novo').length, 2); a.equal(M.sessions[1].plan, 'n1'); a.equal(M.sessions[2].plan, 'antiga');
a.equal(L.mergeHistory({ ...base, sessions: M.sessions }, inc).added, 0, 'importar duas vezes não duplica');
const csv = L.toCSV([{ ...base.sessions[0], name: 'A;"B" c', items: [it('q', '=1+1', 42.5)] }]).split('\r\n'); a.equal(csv.length, 2); a(csv[1].includes(`;"A;""B"" c";'=1+1;;Peito;1;42,5;8;repetições`), csv[1]);
console.log('ok');
