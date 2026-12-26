'use strict';
const KEY = 'anilha.v2';           // o armazenamento é compartilhado no mesmo github.io, daí o prefixo
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dstr = (t, o = { day: '2-digit', month: 'short' }) => new Date(t).toLocaleDateString('pt-BR', o).replace('.', '');
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

let db = load(), tab = 'treino', sub = null, chartEx = null, pick = null, incoming = null, wake = null, audio = null;
function parse(raw) {
  try { const d = JSON.parse(raw), n = normalize(d); if (n) n.active = d.active || null; return n; } catch { return null; }
}
function load() {
  const raw = localStorage.getItem(KEY), d = raw ? parse(raw) : migrate();
  if (raw && !d) localStorage.setItem(KEY + '.corrompido', raw);
  return d || { v: 2, plans: [], sessions: [], custom: [], active: null };
}
/** Traz os dados da versão 1, que tinha perfis. Os originais ficam guardados, sem uso. */
function migrate() {
  let cur = '1'; try { cur = JSON.parse(localStorage.getItem('anilha.pessoas')).cur; } catch { /* nunca teve perfis */ }
  const main = cur === '1' ? 'anilha.v1' : 'anilha.v1.' + cur, busy = d => d.sessions.length + (d.active ? 1 : 0);
  const all = Object.keys(localStorage).filter(k => /^anilha\.v1(\.|$)/.test(k) && !k.endsWith('.corrompido')).map(k => ({ k, d: parse(localStorage.getItem(k)) })).filter(x => x.d);
  const mine = all.find(x => x.k === main);
  if (mine && busy(mine.d)) return mine.d;
  return (all.sort((a, b) => busy(b.d) - busy(a.d))[0] || {}).d || null;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { toast('Não foi possível salvar. Exporte um backup.'); }
}
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
const plan = id => db.plans.find(p => p.id === id);
/* A letra e a cor vêm da posição da ficha na lista. */
const place = id => db.plans.findIndex(p => p.id === id), pc = id => 'p' + (place(id) < 0 ? 'X' : 'ABCDE'[place(id) % 5]);
const letter = (id, name = '') => { const i = place(id); return i >= 0 && i < 26 ? String.fromCharCode(65 + i) : ([...name.trim()][0] || 'T').toUpperCase(); };
const plate = (id, name = '', cls = '') => `<span class="plate ${pc(id)} ${cls}" aria-hidden="true"><b>${esc(letter(id, name))}</b></span>`;
const setTxt = (s, name) => { const u = unitOf(name).short; return s.w ? `${fmt(s.w)} × ${s.r}${u === 'rep.' ? '' : ' ' + u}` : `${s.r} ${u}`; };

/* ---------- telas ---------- */
function render(keep) {
  const chips = $('.chips'), cx = chips ? chips.scrollLeft : 0, y = scrollY, inWorkout = tab === 'treino' && db.active;
  $('#view').innerHTML = incoming ? vIncoming() : pick ? vPick() : tab === 'treino' ? (db.active ? vWorkout() : vHome()) : tab === 'fichas' ? (sub ? vPlan() : vPlans()) : tab === 'evolucao' ? vProgress() : (sub ? vSession() : vHistory());
  $('#tabs').innerHTML = [['treino', 'Treino'], ['fichas', 'Fichas'], ['evolucao', 'Evolução'], ['historico', 'Histórico']]
    .map(([k, l]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}</button>`).join('');
  document.body.classList.toggle('working', !!inWorkout);
  if (pick && !pick.form && keep) $('.chips').scrollLeft = cx;
  scrollTo(0, keep ? y : 0);
  tick();
}
function vHome() {
  const n = nextPlan(db.plans, db.sessions), wk = db.sessions.filter(s => s.start >= weekStart(Date.now())).length;
  if (!n) {
    const p = db.plans[0];
    return `<section class="hero empty"><h1>${p ? esc(p.name) : 'Crie sua primeira ficha'}</h1><p>${p ? 'Esta ficha ainda não tem exercícios.' : 'Dê um nome, escolha os exercícios e comece a treinar.'}</p>
      ${p ? `<button class="go pE" data-a="edit" data-v="${esc(p.id)}">Adicionar exercícios</button>` : '<button class="go pE" data-a="newplan">Criar ficha</button>'}</section>`;
  }
  const lastOf = id => db.sessions.filter(s => s.plan === id).reduce((a, s) => Math.max(a, s.start), 0);
  const rest = p => resting(p.exercises, db.sessions, Date.now()).join(', '), others = db.plans.filter(p => p !== n && p.exercises.length);
  return `<section class="hero">${plate(n.id, n.name, 'big')}
    <h1>${esc(n.name)}</h1><p>${plural(n.exercises.length, 'exercício', 'exercícios')}, ${plural(n.exercises.reduce((a, e) => a + e.sets, 0), 'série', 'séries')}</p>
    ${rest(n) ? `<p class="warn">Ainda sem 48 h de descanso: ${rest(n)}. Se puder, espere ou escolha outra ficha.</p>` : ''}
    <button class="go ${pc(n.id)}" data-a="start" data-v="${esc(n.id)}">Começar treino ${letter(n.id, n.name)}</button></section>
    ${others.length ? `<h2>Outras fichas</h2><ul class="list">${others.map(p => `<li><button class="row" data-a="start" data-v="${esc(p.id)}">${plate(p.id, p.name)}<span><strong>${esc(p.name)}</strong><small>${lastOf(p.id) ? 'Último em ' + dstr(lastOf(p.id)) : 'Ainda não feito'}</small>${rest(p) ? `<small class="warn">Descansando: ${rest(p)}</small>` : ''}</span></button></li>`).join('')}</ul>` : ''}
    <button class="go alt" data-a="newplan">Criar ficha</button>
    <p class="note">${wk ? plural(wk, 'treino feito', 'treinos feitos') + ' nesta semana.' : 'Nenhum treino nesta semana ainda.'}</p>`;
}
function vWorkout() {
  const a = db.active;
  const done = a.items.reduce((n, i) => n + i.sets.filter(s => s.done).length, 0), all = a.items.reduce((n, i) => n + i.sets.length, 0);
  return `<header class="bar">${plate(a.plan, a.name)}<div><h1>${esc(a.name)}</h1><small>${done} de ${plural(all, 'série', 'séries')}</small></div>
    <button class="ghost" data-a="discard">Descartar</button></header>
    <div class="exs">${a.items.map((it, i) => vItem(it, i, a.open === i)).join('') || '<p class="note">Nenhum exercício ainda. Adicione o primeiro para começar.</p>'}</div>
    <button class="go alt" data-a="addex">Adicionar exercício</button>
    <button class="go ${pc(a.plan)}" data-a="finish">Finalizar treino</button>`;
}
function vItem(it, i, open) {
  const n = it.sets.filter(s => s.done).length, bw = !it.inc;
  const head = `<button class="exh" data-a="open" data-v="${i}" aria-expanded="${open}"><strong>${esc(it.name)}</strong>
    <span class="dots" aria-label="${n} de ${it.sets.length} séries feitas">${it.sets.map(s => `<i class="${s.done ? 'on' : ''}"></i>`).join('')}</span></button>`;
  if (!open) return `<article class="ex ${pc(db.active.plan)} ${n === it.sets.length ? 'full' : ''}">${head}</article>`;
  const c = it.sets[db.active.cur];
  const step = (f, l, v, m) => `<div class="step"><label for="f-${f}">${l}</label><div><button data-a="step" data-f="${f}" data-v="-1" aria-label="Diminuir ${l}">−</button>
    <input id="f-${f}" data-c="${f}" inputmode="${m}" autocomplete="off" value="${v == null ? '' : f === 'w' ? String(v).replace('.', ',') : v}" placeholder="–"><button data-a="step" data-f="${f}" data-v="1" aria-label="Aumentar ${l}">+</button></div></div>`;
  return `<article class="ex open ${pc(db.active.plan)}">${head}
    ${it.sub ? `<p class="sub">Só hoje, no lugar de ${esc(it.sub)}</p>` : ''}<p class="tip ${it.kind}">${esc(it.tip)}</p>${tipFor(it.name) ? `<details class="how"><summary>Como fazer</summary><p>${tipFor(it.name)}</p></details>` : ''}
    <ol class="sets">${it.sets.map((s, k) => `<li><button data-a="pick" data-v="${k}" class="${s.done ? 'done' : ''}" ${k === db.active.cur ? 'aria-current="true"' : ''}>
      <span>Série ${k + 1}</span><b data-set="${k}">${s.w == null ? '–' : setTxt(s, it.name)}</b><small>${it.prev[k] ? 'antes ' + setTxt(it.prev[k], it.name) : ''}</small><em>${s.done ? 'Feita' : ''}</em></button></li>`).join('')}</ol>
    ${c ? `<div class="edit">${bw ? '' : step('w', 'kg', c.w, 'decimal')}${step('r', unitOf(it.name).label, c.r, 'numeric')}</div>
    <button class="go ${pc(db.active.plan)}" data-a="done">${c.done ? 'Salvar série ' : 'Concluir série '}${db.active.cur + 1}</button>` : ''}
    ${n < it.sets.length ? '<button class="go alt" data-a="swap">Aparelho ocupado? Trocar só hoje</button>' : ''}
    <div class="mini">${it.orig && !n ? `<button data-a="unswap">Voltar para ${esc(it.sub)}</button>` : ''}<button data-a="addset">Mais uma série</button>${it.sets.length > 1 ? '<button data-a="delset">Tirar última</button>' : ''}<button data-a="rmitem">Tirar exercício</button></div></article>`;
}
function vPlans() {
  return `<h1 class="title">Fichas</h1>${db.plans.length ? `<ul class="list">${db.plans.map(p => `<li><button class="row" data-a="sub" data-v="${esc(p.id)}">${plate(p.id, p.name)}<span><strong>${esc(p.name)}</strong><small>${p.exercises.map(e => esc(e.name)).join(', ') || 'Sem exercícios'}</small></span></button></li>`).join('')}</ul>` : '<p class="note">Você ainda não tem fichas.</p>'}
    <button class="go pE" data-a="newplan">Criar ficha</button>
    <h2>Backup</h2><p class="note">Seus treinos ficam só neste aparelho. Exporte de vez em quando e guarde no app Arquivos.</p>
    ${ioBlock('tudo')}`;
}
function vPlan() {
  const p = plan(sub), f = (i, k, l, v, m = 'numeric') => `<label>${l}<input data-e="${i}" data-k="${k}" inputmode="${m}" value="${String(v).replace('.', ',')}"></label>`;
  return `<header class="bar"><button class="ghost" data-a="back">Voltar</button>${plate(p.id, p.name)}</header>
    <label class="wide">Nome da ficha<input data-k="plan" maxlength="40" value="${esc(p.name)}"></label>
    ${p.exercises.map((e, i) => `<fieldset><legend>Exercício ${i + 1}</legend>
      <label class="wide">Nome<input data-e="${i}" data-k="name" maxlength="60" value="${esc(e.name)}"></label>
      <div class="grid"><label>Grupo<select data-e="${i}" data-k="group">${GROUPS.map(g => `<option ${g === e.group ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      ${f(i, 'sets', 'Séries', e.sets)}${f(i, 'rest', 'Descanso (s)', e.rest)}${f(i, 'min', 'Rep. mín.', e.min)}${f(i, 'max', 'Rep. máx.', e.max)}${f(i, 'inc', 'Subir (kg)', e.inc, 'decimal')}</div>
      <div class="mini">${i ? `<button data-a="up" data-v="${i}">Mover para cima</button>` : ''}<button data-a="rmex" data-v="${i}">Remover</button></div></fieldset>`).join('')}
    <button class="go ${pc(p.id)}" data-a="addex">Adicionar exercício</button>
    <p class="note">Em "Subir (kg)", use 0 para exercícios com o peso do corpo. Mudanças valem a partir do próximo treino.</p>
    <div class="mini">${place(p.id) ? '<button data-a="upplan">Mover ficha para antes</button>' : ''}<button data-a="rmplan">Apagar ficha</button></div>`;
}
function exerciseIndex() {
  const m = new Map();
  for (const s of [...db.sessions].sort((a, b) => a.start - b.start)) for (const i of s.items) if (i.sets.length) m.set(i.ex, i.name);
  for (const p of db.plans) for (const e of p.exercises) if (m.has(e.id)) m.set(e.id, e.name);
  return m;
}
function vProgress() {
  const idx = exerciseIndex();
  if (!idx.size) return `<h1 class="title">Evolução</h1><p class="note">Conclua o primeiro treino e suas cargas aparecem aqui.</p>${ioHistory('A evolução é calculada a partir dele.')}`;
  if (!idx.has(chartEx)) chartEx = idx.keys().next().value;
  const h = historyOf(db.sessions, chartEx), bw = h.every(x => topW(x.sets) === 0);
  const pts = h.map(x => ({ t: x.date, v: bw ? Math.max(...x.sets.map(s => s.r)) : topW(x.sets), sets: x.sets }));
  const best = pts.reduce((a, p) => p.v > a.v ? p : a), un = unitOf(idx.get(chartEx)), u = bw ? un.short : 'kg', g = setsByGroup(db.sessions, weekStart(Date.now())), mx = Math.max(1, ...g.map(x => x[1]));
  return `<h1 class="title">Evolução</h1>
    <label class="wide">Exercício<select data-k="chart">${[...idx].map(([k, n]) => `<option value="${esc(k)}" ${k === chartEx ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="rec"><b>${fmt(best.v)} ${u}</b><span>Recorde, em ${dstr(best.t)}</span></div>
    <h2>${bw ? `Mais ${un.label} em uma série` : 'Maior carga por treino (kg)'}</h2>${chart(pts.slice(-20), u)}
    <details><summary>Ver todos os registros</summary><table><tbody>${[...pts].reverse().map(p => `<tr><th scope="row">${dstr(p.t, { day: '2-digit', month: '2-digit', year: '2-digit' })}</th><td>${p.sets.map(s => setTxt(s, idx.get(chartEx))).join(' / ')}</td></tr>`).join('')}</tbody></table></details>
    <h2>Séries e frequência na semana</h2>${g.length ? `<ul class="bars">${g.map(([n, v, d]) => `<li><span>${n}</span><i><u style="width:${v / mx * 100}%"></u></i><b>${v}</b><small>${d}x</small></li>`).join('')}</ul>` : '<p class="note">Nenhuma série nesta semana ainda.</p>'}
    ${ioHistory('A evolução é calculada a partir dele.')}`;
}
function chart(p, u) {
  const W = 360, H = 190, L = 38, R = 14, T = 14, B = 26, vs = p.map(x => x.v);
  let lo = Math.min(...vs), hi = Math.max(...vs); const flat = hi === lo;
  const raw = Math.max((hi - lo) / 3, 1), mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map(k => k * mag).find(k => k >= raw);
  lo = Math.max(0, Math.floor(lo / st) * st - (flat ? st : 0)); hi = Math.ceil(hi / st) * st + (flat ? st : 0); if (hi <= lo) hi = lo + st;
  const x = i => p.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (p.length - 1), y = v => T + (hi - v) * (H - T - B) / (hi - lo);
  let grid = ''; for (let v = lo; v <= hi + 1e-9; v += st) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  const w = (W - L - R) / Math.max(1, p.length - 1), n = p.length - 1;
  return `<div class="chart"><p class="tipc" aria-live="polite">${dstr(p[n].t)}: <b>${fmt(p[n].v)} ${u}</b></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${fmt(vs[0])} a ${fmt(vs[n])} ${u} em ${plural(p.length, 'treino', 'treinos')}">
    <g class="grid">${grid}<text x="${n ? L : x(0)}" y="${H - 6}" ${n ? '' : 'text-anchor="middle"'}>${dstr(p[0].t)}</text>${n ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${dstr(p[n].t)}</text>` : ''}</g>
    <polyline points="${p.map((q, i) => x(i) + ',' + y(q.v)).join(' ')}"/>
    ${p.map((q, i) => `<circle class="${i === n ? 'sel' : ''}" cx="${x(i)}" cy="${y(q.v)}" r="4"/>`).join('')}
    ${p.map((q, i) => `<rect class="hit" x="${x(i) - w / 2}" y="0" width="${w}" height="${H}" data-i="${i}" data-t="${dstr(q.t)}" data-n="${fmt(q.v)} ${u}"/>`).join('')}</svg></div>`;
}
function vHistory() {
  const l = [...db.sessions].sort((a, b) => b.start - a.start);
  return `<h1 class="title">Histórico</h1>${l.length ? `<ul class="list">${l.map(s => `<li><button class="row" data-a="sub" data-v="${esc(s.id)}">${plate(s.plan, s.name)}<span><strong>${esc(s.name)}</strong><small>${dstr(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}</small></span></button></li>`).join('')}</ul>` : '<p class="note">Seus treinos concluídos aparecem aqui.</p>'}
    ${ioHistory('Os gráficos da Evolução vêm do histórico e vão junto.')}`;
}
function vSession() {
  const s = db.sessions.find(x => x.id === sub); if (!s) { sub = null; return vHistory(); }
  const vol = s.items.reduce((a, i) => a + i.sets.reduce((b, x) => b + x.w * x.r, 0), 0);
  return `<header class="bar"><button class="ghost" data-a="back">Voltar</button>${plate(s.plan, s.name)}</header><h1 class="title">${esc(s.name)}</h1>
    <p class="note">${dstr(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${Math.max(1, Math.round((s.end - s.start) / 6e4))} min${vol ? `, ${fmt(Math.round(vol))} kg no total` : ''}</p>
    <table><tbody>${s.items.map(i => `<tr><th scope="row">${esc(i.name)}${i.sub ? `<small class="sub">No lugar de ${esc(i.sub)}</small>` : ''}</th><td>${i.sets.map(s => setTxt(s, i.name)).join('<br>')}</td></tr>`).join('')}</tbody></table>
    <div class="mini"><button data-a="rmsession">Apagar este treino</button></div>`;
}

/* ---------- escolher exercícios (treino em andamento ou ficha) ---------- */
const target = () => tab === 'treino' ? db.active.items.map(i => ({ id: i.ex, name: i.name })) : plan(sub).exercises;
function openPick(swap = null) {
  const has = target();
  pick = { q: '', g: swap === null ? '' : muscle(db.active.items[swap]), swap, sel: [], lib: library(db.plans, db.sessions, db.custom).filter(e => !has.some(h => h.id === e.id || fold(h.name) === fold(e.name))) };
  const alias = new Map(CATALOG.map(e => [fold(e.name), e.alias]));
  pick.text = new Map(pick.lib.map(e => [e, fold(`${e.name} ${alias.get(fold(e.name)) || ''} ${e.group}`)]));
  render();
}
const UNITS = ['repetições', 'segundos', 'minutos', 'metros'], bare = n => n.replace(/ \((segundos|minutos|metros)\)$/, '');
const mine = e => db.custom.some(c => c.id === e.id);
/** Formulário para criar ou editar um exercício próprio. */
function vForm(f) {
  const opt = (l, v) => l.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join(''), n = (k, l, v, m = 'numeric') => `<label>${l}<input id="x-${k}" inputmode="${m}" autocomplete="off" value="${String(v).replace('.', ',')}"></label>`;
  return `<header class="bar"><button class="ghost" data-a="closeform">Voltar</button></header><h1 class="title">${f.id ? 'Editar exercício' : 'Criar exercício'}</h1>
    <label class="wide">Nome<input id="x-name" maxlength="45" autocomplete="off" value="${esc(bare(f.name))}"></label>
    <label class="wide">Músculo principal<select id="x-group">${f.group ? '' : '<option value="">Escolha</option>'}${opt(GROUPS, f.group)}</select></label>
    <label class="wide">Carga<select id="x-load"><option value="1">Com peso (kg)</option><option value="0" ${f.inc ? '' : 'selected'}>Peso do corpo, sem kg</option></select></label>
    <label class="wide">Contar em<select id="x-unit">${opt(UNITS, unitOf(f.name).label)}</select></label>
    <div class="grid">${n('sets', 'Séries', f.sets)}${n('min', 'Mínimo', f.min)}${n('max', 'Máximo', f.max)}${n('rest', 'Descanso (s)', f.rest)}${n('inc', 'Subir (kg)', f.inc || 2, 'decimal')}</div>
    <p class="note">Mínimo e máximo valem para cada série. "Subir" é quanto o app aumenta quando você fecha todas as séries no máximo.</p>
    <button class="go pE" data-a="saveform">${f.id ? 'Salvar alterações' : 'Criar exercício'}</button>
    ${f.id ? '<div class="mini"><button data-a="rmform">Apagar da lista</button></div>' : ''}`;
}
function vPick() {
  if (pick.form) return vForm(pick.form);
  return `<header class="bar"><button class="ghost" data-a="closepick">Voltar</button></header><h1 class="title">${pick.swap === null ? 'Escolha os exercícios' : 'Trocar só hoje'}</h1>${pick.swap === null ? '' : `<p class="note">No lugar de ${esc(origin().sub || origin().name)}. Toque no exercício que você vai fazer. Sua ficha não muda.</p>`}
    <label class="wide">Buscar ou criar<input id="q" type="search" placeholder="Ex.: supino, polia, graviton" maxlength="60" autocomplete="off" value="${esc(pick.q)}"></label>
    <div class="chips" role="group" aria-label="Grupo muscular">${GROUPS.map(g => `<button data-a="group" data-v="${g}" aria-pressed="${pick.g === g}">${g}</button>`).join('')}</div>
    <button class="go alt" data-a="newform">Criar exercício do zero</button>
    <div id="plist">${pickList()}</div>${pick.sel.length ? `<div class="dock"><button class="go pE" data-a="addsel">Adicionar ${plural(pick.sel.length, 'exercício', 'exercícios')}</button></div>` : ''}`;
}
const origin = () => db.active.items[pick.swap];
function pickList() {
  const q = fold(pick.q), words = q.split(/\s+/).filter(Boolean);
  const l = pick.lib.filter(e => (!pick.g || e.group === pick.g) && words.every(w => pick.text.get(e).includes(w)));
  // Primeiro os nomes que começam com a busca, depois os que a contêm, por fim os apelidos.
  const rank = e => { const n = fold(e.name); return n.startsWith(q) ? 0 : n.includes(q) ? 1 : words.every(w => n.includes(w)) ? 2 : 3; };
  if (q) l.sort((a, b) => rank(a) - rank(b));
  const exists = [...pick.lib, ...target()].some(e => fold(e.name) === q);
  const sw = pick.swap !== null, row = e => { const n = pick.sel.indexOf(e) + 1; return `<li class="pickrow">${mine(e) ? `<button class="ghost" data-a="editform" data-v="${esc(e.id)}" aria-label="Editar ${esc(e.name)}">Editar</button>` : ''}<button class="opt" data-a="${sw ? 'swapto' : 'toggle'}" data-v="${esc(e.id)}" ${sw ? '' : `aria-pressed="${!!n}"`}><span>${esc(e.name)}${q ? `<small>${e.group}</small>` : ''}</span>${sw ? '' : `<b>${n || ''}</b>`}</button></li>`; };
  const eq = sw && !q ? pick.lib.find(e => fold(e.name) === fold(swapFor(origin().name) || '')) : null;
  const lists = q || pick.g ? `<ul class="list">${l.map(row).join('')}</ul>` : [['Criados por você', l.filter(mine)], ...GROUPS.map(g => [g, l.filter(e => e.group === g && !mine(e))])].filter(x => x[1].length).map(([g, x]) => `<h2>${g}</h2><ul class="list">${x.map(row).join('')}</ul>`).join('');
  return `${eq ? `<h2>Mais parecido</h2><ul class="list">${row(eq)}</ul><h2>${pick.g || 'Todos'}</h2>` : ''}<p class="note">${plural(l.length, 'exercício', 'exercícios')}</p>${lists}
    ${q && !exists ? `<div class="mini"><button data-a="newform">Criar "${esc(pick.q.trim())}"</button></div>` : !l.length ? '<p class="note">Nada encontrado aqui, ou já está na ficha.</p>' : ''}`;
}

/* ---------- treino ---------- */
function mkItem(e) {
  const h = historyOf(db.sessions, e.id), s = suggest(e, h);
  return { ex: e.id, name: e.name, group: e.group, rest: e.rest, inc: e.inc, tip: s.text, kind: s.kind, prev: h.length ? h[h.length - 1].sets : [], sets: s.sets.map(x => ({ ...x, done: false })) };
}
function start(id) {
  const p = plan(id);
  if (!p.exercises.length) { tab = 'fichas'; sub = id; toast('Adicione exercícios a esta ficha primeiro.'); return render(); }
  db.active = { plan: id, name: p.name, start: Date.now(), open: 0, cur: 0, timer: null, items: p.exercises.map(mkItem) };
  save(); keepAwake(); render();
}
/** Troca pontual: vale só para o treino em andamento, a ficha fica como está.
 *  As séries já feitas continuam no exercício original; as que faltam vão para o substituto. */
function swapTo(e) {
  const a = db.active, i = pick.swap, it = a.items[i], done = it.sets.filter(s => s.done), n = mkItem({ ...e, sets: it.sets.length - done.length });
  n.sub = it.sub || it.name;
  if (done.length) { it.sets = done; a.items.splice(i + 1, 0, n); a.open = i + 1; } else { n.orig = it.orig || it; a.items[i] = n; a.open = i; }
  a.cur = 0; pick = null; save(); render(); $('.ex.open').scrollIntoView({ block: 'center' }); toast(`Trocado só hoje por ${e.name}.`);
}
const item = () => db.active.items[db.active.open];
function setVal(f, v) {
  const a = db.active, it = item(), s = it.sets[a.cur], old = s.w;
  s[f] = v;
  // Mudou a carga: as séries seguintes que tinham a mesma carga acompanham.
  if (f === 'w') for (let k = a.cur + 1; k < it.sets.length; k++) if (!it.sets[k].done && (it.sets[k].w == null || it.sets[k].w === old)) it.sets[k].w = v;
  it.sets.forEach((x, k) => { const e = $(`[data-set="${k}"]`); if (e) e.textContent = x.w == null ? '–' : setTxt(x, it.name); });
  save();
}
function complete() {
  const a = db.active, it = item(), s = it.sets[a.cur];
  if (s.w == null) { toast('Informe a carga desta série.'); return $('#f-w').focus(); }
  if (!s.r) { toast('Informe as repetições.'); return $('#f-r').focus(); }
  const fresh = !s.done; s.done = true;
  let k = it.sets.findIndex(x => !x.done), moved = false;
  if (k < 0) {
    const n = a.items.length, o = [...Array(n).keys()].map(j => (a.open + 1 + j) % n).find(j => a.items[j].sets.some(x => !x.done));
    if (o === undefined) { a.cur = -1; toast('Todas as séries feitas. Pode finalizar.'); }
    else { a.open = o; k = a.items[o].sets.findIndex(x => !x.done); moved = true; }
  }
  if (k >= 0) a.cur = k;
  if (fresh && it.rest && k >= 0) a.timer = { end: Date.now() + it.rest * 1000, total: it.rest, rang: false };
  save(); render(true);
  if (moved) $('.ex.open').scrollIntoView({ block: 'center' });
}
function finish() {
  const a = db.active, items = a.items.map(i => ({ ex: i.ex, name: i.name, group: i.group, ...(i.sub ? { sub: i.sub } : {}), sets: i.sets.filter(s => s.done).map(({ w, r }) => ({ w, r })) })).filter(i => i.sets.length);
  if (!items.length) return toast('Conclua ao menos uma série antes de finalizar.');
  const left = a.items.reduce((n, i) => n + i.sets.filter(s => !s.done).length, 0);
  if (left && !confirm(`${left === 1 ? 'Falta 1 série' : `Faltam ${left} séries`}. Finalizar mesmo assim?`)) return;
  const recs = items.filter(i => { const h = historyOf(db.sessions, i.ex); return h.length && topW(i.sets) > Math.max(...h.map(x => topW(x.sets))); }).length;
  db.sessions.push({ id: uid(), plan: a.plan, name: a.name, start: a.start, end: Date.now(), items });
  db.active = null; save(); release(); render();
  toast(recs ? `Treino salvo com ${plural(recs, 'recorde de carga', 'recordes de carga')}!` : 'Treino salvo.');
}

/* ---------- descanso ---------- */
function tick() {
  const t = db.active && db.active.timer, el = $('#timer');
  if (!t) { el.hidden = true; return; }
  const left = Math.ceil((t.end - Date.now()) / 1000);
  if (left <= 0 && !t.rang) { t.rang = true; save(); if (left > -3) beep(); }
  if (left < -60) { db.active.timer = null; save(); el.hidden = true; return; }
  if (el.hidden || !el.firstChild) {
    el.innerHTML = '<i></i><b></b><span></span><button data-a="more">+15 s</button><button data-a="skip"></button>'; el.hidden = false;
  }
  el.classList.toggle('over', left <= 0);
  el.children[0].style.transform = `scaleX(${Math.max(0, Math.min(1, left / t.total))})`;
  el.children[1].textContent = mmss(Math.max(0, left));
  el.children[2].textContent = left > 0 ? 'Descanso' : 'Hora da próxima série';
  el.children[4].textContent = left > 0 ? 'Pular' : 'Fechar';
}
setInterval(tick, 250);
function unlockAudio() {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { /* sem som */ }
}
function beep() {
  if (!audio) return;
  [0, .25, .5].forEach((d, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
    o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2);
  });
}
async function keepAwake() {
  if (!db.active || document.hidden || (wake && !wake.released) || !navigator.wakeLock) return;
  try { wake = await navigator.wakeLock.request('screen'); if (!db.active) release(); } catch { /* o sistema pode recusar */ }
}
function release() { if (wake) wake.release().catch(() => {}); wake = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { keepAwake(); tick(); } });

/* ---------- backup ---------- */
/* Dois modos: 'tudo' substitui o app inteiro; 'historico' só soma treinos registrados. */
const payload = mode => mode === 'tudo' ? { ...db, active: null } : { v: 2, tipo: 'historico', plans: [], sessions: db.sessions, custom: db.custom };
const today = () => new Date().toLocaleDateString('sv');
async function shareFile(name, content, type) {
  const file = new File([content], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1e4);
}
/** Botões de levar e trazer, usados em Fichas, Histórico e Evolução. */
function ioBlock(mode) {
  const all = mode === 'tudo', what = all ? 'backup' : 'histórico', any = all || db.sessions.length;
  return `<div class="mini">${any ? `<button data-a="export" data-v="${mode}">Exportar ${what}</button>` : ''}<label class="file">${all ? 'Restaurar backup' : 'Importar histórico'}<input id="bkfile" data-mode="${mode}" type="file"></label>${!all && any ? '<button data-a="csv">Baixar planilha</button>' : ''}</div>
    <details><summary>Copiar ou colar como texto</summary>
      <p class="note">Use se o arquivo não abrir, ou para passar os treinos do Safari para o ícone da tela de início: copie em um e cole no outro.</p>
      ${any ? `<div class="mini"><button data-a="copybackup" data-v="${mode}">Copiar ${what}</button></div>` : ''}
      <label class="wide paste">Cole aqui o texto<textarea id="bktext" rows="4" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label>
      <div class="mini"><button data-a="pastebackup" data-v="${mode}">${all ? 'Restaurar do texto' : 'Importar do texto'}</button></div></details>`;
}
const ioHistory = note => `<h2>Levar ou trazer o histórico</h2><p class="note">${note} Importar soma os treinos aos que já estão aqui, sem repetir e sem mudar suas fichas.</p>${ioBlock('historico')}`;
/** Lê o texto e pede confirmação na própria tela: no iPhone, o aviso do sistema pode não abrir
 *  logo depois do seletor de arquivos. */
function readBackup(text, mode) {
  let raw = null, d = null; try { raw = JSON.parse(text.trim()); d = normalize(raw, true); } catch { /* não é JSON */ }
  if (!d) return toast(text.trim() ? 'Isto não é um arquivo do Anilha, ou ele está incompleto.' : 'Não há nada para importar.');
  // Um arquivo só de histórico nunca substitui o app, mesmo se aberto em "Restaurar backup".
  if (raw.tipo === 'historico') mode = 'historico';
  if (mode === 'historico' && !d.sessions.length) return toast('Este arquivo não tem treinos registrados.');
  incoming = mode === 'historico' ? { merge: mergeHistory(db, d), d } : { d }; render();
}
function vIncoming() {
  const { d, merge: m } = incoming, last = d.sessions.reduce((a, s) => Math.max(a, s.start), 0), sum = x => `${plural(x.plans.length, 'ficha', 'fichas')} e ${plural(x.sessions.length, 'treino registrado', 'treinos registrados')}`;
  const until = last ? `, o último em ${dstr(last, { day: 'numeric', month: 'long', year: 'numeric' })}` : '', cancel = '<button class="go alt" data-a="cancelbackup">Cancelar</button>';
  if (m) return `<h1 class="title">Importar histórico</h1><p>O arquivo tem <strong>${plural(d.sessions.length, 'treino registrado', 'treinos registrados')}</strong>${until}.</p>
    <p class="note">${m.added ? `${plural(m.added, 'treino novo será somado', 'treinos novos serão somados')}. Seu histórico ficará com ${m.sessions.length} no total.` : 'Todos já estão no app, não há nada novo para somar.'}${m.added && m.repeated ? ` ${plural(m.repeated, 'repetido fica', 'repetidos ficam')} de fora.` : ''} Suas fichas não mudam, e a evolução é recalculada.</p>
    ${m.added ? `<button class="go pE" data-a="applybackup">Importar ${plural(m.added, 'treino', 'treinos')}</button>` : ''}${cancel}`;
  return `<h1 class="title">Restaurar backup</h1><p>O backup tem <strong>${sum(d)}</strong>${until}.</p>
    ${d.plans.length ? `<p class="note">Fichas: ${d.plans.map(p => esc(p.name)).join(', ')}.</p>` : ''}
    <p class="note warn">Ele substitui o que está no app agora: ${sum(db)}${db.active ? ', além do treino em andamento' : ''}.</p>
    <button class="go pE" data-a="applybackup">Restaurar este backup</button>${cancel}`;
}
function readFile(input) {
  const f = input.files && input.files[0]; if (!f) return;
  const r = new FileReader();
  const mode = input.dataset.mode;
  r.onload = () => readBackup(String(r.result), mode); r.onerror = () => toast('O iPhone não deixou ler o arquivo. Use a opção de colar o texto.');
  r.readAsText(f); input.value = '';
}

/* ---------- eventos ---------- */
/** Uma ficha criada e abandonada sem nome nem exercícios não fica na lista. */
function tidy() {
  const p = tab === 'fichas' && sub && plan(sub);
  if (p && !p.exercises.length && p.name === 'Nova ficha') { db.plans = db.plans.filter(x => x !== p); save(); }
}
const actions = {
  swap: () => openPick(db.active.open), swapto: v => swapTo(pick.lib.find(e => e.id === v)),
  unswap: () => { const a = db.active; a.items[a.open] = item().orig; a.cur = 0; save(); render(true); },
  edit: v => { tab = 'fichas'; sub = v; render(); }, tab: v => { tidy(); incoming = null; tab = v; sub = pick = null; render(); }, sub: v => { sub = v; render(); }, back: () => { tidy(); sub = null; render(); },
  start, finish, done: complete, export: v => shareFile(`anilha-${v === 'tudo' ? '' : 'historico-'}${today()}.json`, JSON.stringify(payload(v), null, 1), 'application/json'),
  csv: () => shareFile(`anilha-historico-${today()}.csv`, toCSV(db.sessions), 'text/csv'),
  pastebackup: v => readBackup($('#bktext').value, v), cancelbackup: () => { incoming = null; render(); },
  applybackup: () => {
    const m = incoming.merge;
    if (m) { db.sessions = m.sessions; db.custom = m.custom; incoming = null; save(); render(); return toast(`${plural(m.added, 'treino importado', 'treinos importados')}.`); }
    db = incoming.d; incoming = sub = pick = chartEx = null; tab = 'treino'; save(); release(); render(); toast('Backup restaurado.'); },
  copybackup: async v => {
    const text = JSON.stringify(payload(v));
    try { await navigator.clipboard.writeText(text); toast('Copiado. Cole onde quiser guardar.'); }
    catch { const e = $('#bktext'); e.value = text; e.focus(); e.select(); toast('Texto selecionado. Toque em Copiar.'); }
  },
  newplan: () => {
    const id = uid(); db.plans.push({ id, name: 'Nova ficha', exercises: [] }); tab = 'fichas'; sub = id; save(); render();
    const f = $('[data-k=plan]'); f.focus(); f.select();
  },
  upplan: () => { const i = place(sub); db.plans.splice(i - 1, 0, db.plans.splice(i, 1)[0]); save(); render(true); },
  rmplan: () => { if (confirm(`Apagar a ficha ${plan(sub).name}? O histórico continua salvo.`)) { db.plans = db.plans.filter(p => p.id !== sub); sub = null; save(); render(); } },
  closepick: () => { pick = null; render(); },
  group: v => { pick.g = pick.g === v ? '' : v; render(true); },
  toggle: v => { const e = pick.lib.find(x => x.id === v), i = pick.sel.indexOf(e); i < 0 ? pick.sel.push(e) : pick.sel.splice(i, 1); render(true); },
  newform: () => { pick.form = { name: pick.q.trim().slice(0, 45), group: pick.g, sets: 3, min: 8, max: 12, rest: 90, inc: 2 }; render(); if (!pick.form.name) $('#x-name').focus(); },
  editform: v => { pick.form = { ...db.custom.find(e => e.id === v) }; render(); },
  closeform: () => { pick.form = null; render(); },
  saveform: () => {
    const f = pick.form, val = k => $('#x-' + k).value, base = val('name').trim(), unit = val('unit');
    if (!base) { toast('Dê um nome ao exercício.'); return $('#x-name').focus(); }
    if (!val('group')) { toast('Escolha o músculo principal.'); return $('#x-group').focus(); }
    const name = unit === UNITS[0] ? base : `${bare(base)} (${unit})`, int = (k, lo, hi) => Math.round(num(val(k), lo, hi, f[k]));
    if (library(db.plans, db.sessions, db.custom).some(e => e.id !== f.id && fold(e.name) === fold(name))) return toast('Já existe um exercício com esse nome.');
    const min = int('min', 1, 100), e = { id: f.id || uid(), name, group: val('group'), sets: int('sets', 1, 12), min, max: Math.max(min, int('max', 1, 100)), rest: int('rest', 0, 600), inc: val('load') === '1' ? num(val('inc'), .25, 50, 2) : 0 };
    if (f.id) {
      db.custom = db.custom.map(c => c.id === f.id ? e : c);
      // Nome e músculo mudam também nas fichas e no histórico; séries e repetições de cada ficha ficam.
      for (const p of db.plans) for (const x of p.exercises) if (x.id === e.id) { x.name = name; x.group = e.group; }
      for (const s of db.sessions) for (const x of s.items) if (x.ex === e.id) { x.name = name; x.group = e.group; }
    } else db.custom.push(e);
    const old = pick.lib.find(x => x.id === e.id), at = pick.sel.indexOf(old);
    pick.lib = [e, ...pick.lib.filter(x => x !== old)]; pick.text.set(e, fold(e.name + ' ' + e.group));
    if (!f.id && pick.swap !== null) { save(); return swapTo(e); }
    if (!f.id) pick.sel.push(e); else if (at >= 0) pick.sel[at] = e;
    pick.form = null; pick.q = ''; pick.g = ''; save(); render(); toast(f.id ? 'Exercício atualizado.' : 'Exercício criado e marcado.');
  },
  rmform: () => {
    const f = pick.form; if (!confirm(`Apagar ${f.name} da lista? Ele continua nas fichas e no histórico em que já está.`)) return;
    db.custom = db.custom.filter(c => c.id !== f.id); pick.lib = pick.lib.filter(e => e.id !== f.id); pick.sel = pick.sel.filter(e => e.id !== f.id); pick.form = null; save(); render(); toast('Apagado da lista.');
  },
  addsel: () => {
    const sel = pick.sel; pick = null;
    if (tab === 'treino') {
      const a = db.active, n = a.items.length; a.items.push(...sel.map(mkItem));
      if (a.open < 0 || a.cur < 0) { a.open = n; a.cur = 0; }
    } else plan(sub).exercises.push(...sel.map(({ alias, ...e }) => e));
    save(); render();
  },
  rmitem: () => {
    const a = db.active; if (item().sets.some(s => s.done) && !confirm('Tirar este exercício? As séries feitas nele serão perdidas.')) return;
    a.items.splice(a.open, 1); a.open = a.items.findIndex(i => i.sets.some(s => !s.done)); a.cur = a.open < 0 ? -1 : item().sets.findIndex(s => !s.done); save(); render(true);
  },
  discard: () => { if (!db.active.items.some(i => i.sets.some(s => s.done)) || confirm('Descartar este treino? As séries marcadas serão perdidas.')) { db.active = null; save(); release(); render(); } },
  open: v => { const a = db.active; if (a.open === +v) { a.open = -1; } else { a.open = +v; a.cur = Math.max(0, item().sets.findIndex(s => !s.done)); } save(); render(true); },
  pick: v => { db.active.cur = +v; save(); render(true); },
  step: (v, b) => {
    const f = b.dataset.f, it = item(), s = it.sets[db.active.cur];
    setVal(f, f === 'w' ? num((s.w || 0) + v * it.inc, 0, 999, 0) : num(s.r + v * unitOf(it.name).step, 0, 200, 0));
    $('#f-' + f).value = String(s[f]).replace('.', ',');
  },
  addset: () => { const a = db.active, it = item(), l = it.sets[it.sets.length - 1]; if (it.sets.length < 12) { it.sets.push({ w: l.w, r: l.r, done: false }); a.cur = it.sets.findIndex(s => !s.done); save(); render(true); } },
  delset: () => { const a = db.active, it = item(); if (it.sets[it.sets.length - 1].done && !confirm('A última série já foi feita. Tirar mesmo assim?')) return; it.sets.pop(); a.cur = Math.min(a.cur, it.sets.length - 1); save(); render(true); },
  more: () => { const t = db.active.timer; t.end = Math.max(t.end, Date.now()) + 15000; t.total = Math.max(t.total, Math.ceil((t.end - Date.now()) / 1000)); t.rang = false; save(); tick(); },
  skip: () => { db.active.timer = null; save(); tick(); },
  addex: () => openPick(),
  rmex: v => { const l = plan(sub).exercises; if (confirm(`Remover ${l[v].name} da ficha? O histórico continua salvo.`)) { l.splice(v, 1); save(); render(true); } },
  up: v => { const l = plan(sub).exercises; l.splice(v - 1, 0, l.splice(v, 1)[0]); save(); render(true); },
  rmsession: () => { if (confirm('Apagar este treino do histórico?')) { db.sessions = db.sessions.filter(s => s.id !== sub); sub = null; save(); render(); } },
};
document.addEventListener('click', e => {
  if (db.active) { unlockAudio(); keepAwake(); }
  const b = e.target.closest('[data-a]'); if (b) actions[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('focusin', e => { if (e.target.dataset.c) e.target.select(); });
// 'input' (e não 'change') para nada se perder se o app for fechado no meio.
document.addEventListener('input', e => {
  const { c, e: i, k } = e.target.dataset, v = e.target.value;
  if (e.target.id === 'q') { pick.q = v; $('#plist').innerHTML = pickList(); }
  else if (c === 'w') setVal('w', num(v, 0, 999, null));
  else if (c === 'r') setVal('r', num(v, 0, 200, 0) | 0);
  else if (k === 'chart') { chartEx = v; render(true); }
  else if (k === 'plan') { plan(sub).name = v.trim() || 'Ficha'; save(); }
  else if (k === 'name') { plan(sub).exercises[i].name = v.trim() || 'Exercício'; save(); }
  else if (k === 'group') { plan(sub).exercises[i].group = v; save(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'bkfile') return readFile(e.target);
  const { e: i, k } = e.target.dataset, lim = { sets: [1, 12], min: [1, 100], max: [1, 100], rest: [0, 600], inc: [0, 50] }[k];
  if (!lim) return;
  const x = plan(sub).exercises[i], n = num(e.target.value, lim[0], lim[1], x[k]);
  x[k] = k === 'inc' ? n : Math.round(n);
  if (k === 'min' && x.max < x.min) x.max = x.min;
  if (k === 'max' && x.min > x.max) x.min = x.max;
  for (const f of ['min', 'max', k]) $(`[data-e="${i}"][data-k="${f}"]`).value = String(x[f]).replace('.', ',');
  save();
});
function probe(e) {
  const h = e.target.closest && e.target.closest('.hit'); if (!h) return;
  document.querySelectorAll('.chart circle').forEach((c, i) => c.classList.toggle('sel', i === +h.dataset.i));
  $('.tipc').innerHTML = `${h.dataset.t}: <b>${h.dataset.n}</b>`;
}
document.addEventListener('pointerover', probe); document.addEventListener('pointerdown', probe);

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => r.addEventListener('updatefound', () => {
  const w = r.installing, had = navigator.serviceWorker.controller;
  w.addEventListener('statechange', () => { if (w.state === 'installed' && had) toast('Nova versão pronta. Feche o app e abra de novo.'); });
})).catch(() => {});
save(); render(); keepAwake();
