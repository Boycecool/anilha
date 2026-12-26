'use strict';
// Regras de treino, sem tela: testadas em test.js.
const GROUPS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Glúteos', 'Trapézio', 'Antebraço', 'Pescoço'];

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

/** Próxima ficha, na ordem em que elas estão na lista. */
function nextPlan(all, sessions) {
  const plans = all.filter(p => p.exercises.length), ids = plans.map(p => p.id);
  const last = sessions.filter(s => ids.includes(s.plan)).reduce((a, s) => !a || s.start > a.start ? s : a, null);
  return plans[last ? (ids.indexOf(last.plan) + 1) % plans.length : 0] || null;
}
function weekStart(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime();
}
/** Músculo principal: "Pernas" é grande demais para controlar descanso, então vira três. */
function muscle({ name, group }) {
  if (group !== 'Pernas') return group;
  const n = fold(name);
  return /panturrilha/.test(n) ? 'Panturrilha' : /flexora|nordica|romeno|stiff|bom dia/.test(n) ? 'Posterior' : /abdutora|adutora/.test(n) ? 'Quadril' : 'Quadríceps';
}
/** Por músculo: [nome, séries, em quantos dias]. */
function setsByGroup(sessions, from) {
  const m = {};
  for (const s of sessions) if (s.start >= from) for (const it of s.items) {
    const g = m[muscle(it)] ||= { n: 0, d: new Set() }; g.n += it.sets.length; g.d.add(new Date(s.start).toDateString());
  }
  return Object.entries(m).map(([g, x]) => [g, x.n, x.d.size]).sort((a, b) => b[1] - a[1]);
}
/** Músculos do treino ainda sem 48 h de descanso. Conta em dias (hoje ou ontem), para não
 *  reclamar de quem treinou segunda às 19h e volta quarta às 18h. */
function resting(exercises, sessions, now) {
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1);
  const busy = new Set();
  for (const s of sessions) if (s.start >= d.getTime()) for (const i of s.items) if (i.sets.length) busy.add(muscle(i));
  return [...new Set(exercises.map(muscle))].filter(m => busy.has(m));
}
/* Assinaturas das fichas prontas que o app já trouxe. Na migração, as que ninguém editou saem. */
const PRESETS = new Set('109eu7r 1boca94 1t86h77 1qzghge 1mo8p2n wifxn6 1oklygr 13h6zl1 zpzotw qvv3jw 1j53ahk 1bzt5et 126urg7 1nur87u 1k1tjzv 1plre59 lwd4y0 bi13ga 1s8wcyx 6az4xv 1jt0wug 1uizpk3 6n9qz7 13nxtn2 1qstr1x 19msspk 1oodh9b 1mnh5zw 4t619d q51yhf m8lpli 1sg641c 1vtfesj izr0j2 dl69g 1s31tld 1lqy6k0 egbm1g 1ji6kph 17wc2q 1nna904 ce8k27 1iwefn'.split(' '));
function signature(p) {
  let x = 2166136261;
  for (const c of p.exercises.map(e => [e.name, e.sets, e.min, e.max, e.rest, e.inc].join('|')).join('\n')) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0;
  return x.toString(36);
}
/** Confere dados salvos ou um backup, de qualquer versão; devolve null se não servir. */
function normalize(d) {
  if (!d || !Array.isArray(d.plans) || !Array.isArray(d.sessions)) return null;
  const str = (v, m) => String(v ?? '').slice(0, m), grp = g => GROUPS.includes(g) ? g : GROUPS[0], seen = new Set();
  const normPlans = l => l.filter(p => p && p.id).map(p => ({ id: str(p.id, 40), name: str(p.name, 40) || 'Ficha', exercises: (Array.isArray(p.exercises) ? p.exercises : []).filter(x => x && x.id).map(x => {
    const min = int(x.min, 1, 100, 8);
    return { id: str(x.id, 40), name: str(x.name, 60) || 'Exercício', group: grp(x.group), sets: int(x.sets, 1, 12, 3), min,
      max: Math.max(min, int(x.max, 1, 100, 12)), rest: int(x.rest, 0, 600, 90), inc: num(x.inc, 0, 50, 2) };
  }) }));
  let plans = normPlans(d.plans);
  const sessions = d.sessions.filter(s => s && s.plan && Number.isFinite(s.start) && Array.isArray(s.items)).map(s => ({
    id: str(s.id, 40) || 's' + s.start, plan: str(s.plan, 40), name: str(s.name, 40) || 'Treino', start: s.start, end: Number.isFinite(s.end) ? s.end : s.start,
    items: s.items.filter(i => i && Array.isArray(i.sets)).map(i => ({ ex: str(i.ex, 40), name: str(i.name, 60), group: grp(i.group),
      sets: i.sets.filter(Boolean).map(x => ({ w: num(x.w, 0, 999, 0), r: int(x.r, 0, 200, 0) })) })) }));
  if (d.v !== 2) {
    const own = p => p.exercises.length && !PRESETS.has(signature(p));
    const old = d.prev && Array.isArray(d.prev.plans) ? normPlans(d.prev.plans).map(p => ({ ...p, id: 'ant-' + p.id })) : [];
    plans = [...plans, ...old].filter(own);
    // Treinos de um programa anterior usavam as mesmas letras: não são da ficha atual.
    for (const s of sessions) if (/^[A-E]$/.test(s.plan) && s.start < (d.since || 0)) s.plan = 'antiga';
  }
  plans = plans.filter(p => !seen.has(p.id) && seen.add(p.id));
  return { v: 2, plans, sessions, active: null };
}
if (typeof module !== 'undefined') module.exports = { PRESETS, signature, muscle, resting, CATALOG, fold, library, fromItem, num, historyOf, suggest, nextPlan, weekStart, setsByGroup, normalize };
