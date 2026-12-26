'use strict';
const KEY = 'anilha.v1';           // o armazenamento é compartilhado no mesmo github.io, daí o prefixo
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dstr = (t, o = { day: '2-digit', month: 'short' }) => new Date(t).toLocaleDateString('pt-BR', o).replace('.', '');
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* Pessoas: a primeira usa KEY, onde já estavam os dados; as outras, KEY.<id>. */
const PKEY = 'anilha.pessoas', keyOf = id => id === '1' ? KEY : KEY + '.' + id;
let people = loadPeople();
function loadPeople() {
  try {
    const d = JSON.parse(localStorage.getItem(PKEY)), list = d.list.filter(p => p && p.id).map(p => ({ id: String(p.id), name: String(p.name || 'Sem nome').slice(0, 30) }));
    if (list.length) return { cur: list.some(p => p.id === d.cur) ? d.cur : list[0].id, list };
  } catch { /* primeira vez, ou lista ilegível: refaz pelos dados que existem */ }
  const ids = Object.keys(localStorage).filter(k => k.startsWith(KEY + '.') && !k.endsWith('.corrompido')).map(k => k.slice(KEY.length + 1));
  return { cur: '1', list: [{ id: '1', name: 'Você' }, ...ids.map((id, i) => ({ id, name: 'Perfil ' + (i + 2) }))] };
}
const me = () => people.list.find(p => p.id === people.cur);
function savePeople() {
  try { localStorage.setItem(PKEY, JSON.stringify(people)); return true; } catch { toast('Não foi possível salvar. Exporte um backup.'); return false; }
}
let who = false, ready = null, db = load(), tab = 'treino', sub = null, chartEx = null, pick = null, wake = null, audio = null;
function load(id = people.cur) {
  const raw = localStorage.getItem(keyOf(id));
  if (raw) {
    try { const d = JSON.parse(raw), n = normalize(d); if (n) { n.active = d.active || null; return n; } } catch { /* segue abaixo */ }
    localStorage.setItem(keyOf(id) + '.corrompido', raw);
  }
  return { v: 1, plans: starterPlans(), sessions: [], active: null };
}
function save() {
  try { localStorage.setItem(keyOf(people.cur), JSON.stringify(db)); } catch { toast('Não foi possível salvar. Exporte um backup.'); }
}
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
const plan = id => db.plans.find(p => p.id === id);
const isAbc = id => LETTERS.includes(id), pc = id => 'p' + (isAbc(id) ? id : 'X');
const plate = (id, name = '', cls = '') => `<span class="plate ${pc(id)} ${cls}" aria-hidden="true"><b>${isAbc(id) ? id : esc([...name.trim()][0] || 'T').toUpperCase()}</b></span>`;
const FREE = 'livre', custom = () => db.plans.filter(p => !isAbc(p.id));
const setTxt = s => s.w ? `${fmt(s.w)} × ${s.r}` : `${s.r} rep.`;

/* ---------- telas ---------- */
function render(keep) {
  const y = scrollY, inWorkout = tab === 'treino' && db.active;
  $('#view').innerHTML = who ? vPeople() : pick ? vPick() : ready ? vReady() : tab === 'treino' ? (db.active ? vWorkout() : vHome()) : tab === 'fichas' ? (sub ? vPlan() : vPlans()) : tab === 'evolucao' ? vProgress() : (sub ? vSession() : vHistory());
  $('#tabs').innerHTML = [['treino', 'Treino'], ['fichas', 'Fichas'], ['evolucao', 'Evolução'], ['historico', 'Histórico']]
    .map(([k, l]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}</button>`).join('');
  document.body.classList.toggle('working', !!inWorkout);
  scrollTo(0, keep ? y : 0);
  tick();
}
const chip = () => `<button class="me" data-a="people"><b>${esc(me().name)}</b><span>Trocar perfil</span></button>`;
function vPeople() {
  return `<header class="bar"><button class="ghost" data-a="closepeople">Voltar</button></header><h1 class="title">Perfis</h1>
    <ul class="list">${people.list.map(p => { const d = p.id === people.cur ? db : load(p.id); return `<li><button class="row" data-a="person" data-v="${esc(p.id)}" ${p.id === people.cur ? 'aria-current="true"' : ''}>${plate('x', p.name)}<span><strong>${esc(p.name)}</strong><small>${d.active ? 'Treino em andamento' : d.sessions.length ? plural(d.sessions.length, 'treino feito', 'treinos feitos') : 'Nenhum treino ainda'}</small></span>${p.id === people.cur ? '<em>Em uso</em>' : ''}</button></li>`; }).join('')}</ul>
    <h2>Novo perfil</h2><label class="wide">Nome<input id="newp" maxlength="30" autocomplete="off"></label>
    <label class="check"><input type="checkbox" id="copyp"><span>Começar com as fichas de ${esc(me().name)}</span></label>
    <button class="go pE" data-a="addperson">Criar perfil</button>
    <h2>Perfil em uso</h2><label class="wide">Nome<input data-k="person" maxlength="30" autocomplete="off" value="${esc(me().name)}"></label>
    ${people.list.length > 1 ? '<div class="mini"><button data-a="rmperson">Apagar este perfil</button></div>' : ''}
    <p class="note">Cada perfil tem suas fichas, cargas e histórico. Não há senha: quem usa este iPhone vê todos.</p>`;
}
function switchTo(id) {
  people.cur = id; db = load(); tab = 'treino'; sub = pick = chartEx = ready = null; who = false;
  savePeople(); if (db.active) keepAwake(); else release(); render();
}
function vHome() {
  const n = nextPlan(db.plans, db.sessions, db.since), wk = db.sessions.filter(s => s.start >= weekStart(Date.now())).length;
  const lastOf = id => db.sessions.filter(s => s.plan === id && (!isAbc(id) || s.start >= (db.since || 0))).reduce((a, s) => Math.max(a, s.start), 0);
  const rest = p => resting(p.exercises, db.sessions, Date.now()).join(', ');
  const cnt = p => plural(p.exercises.length, 'exercício', 'exercícios');
  const rows = l => `<ul class="list">${l.map(p => `<li><button class="row" data-a="start" data-v="${esc(p.id)}">${plate(p.id, p.name)}<span><strong>${esc(p.name)}</strong><small>${lastOf(p.id) ? 'Último em ' + dstr(lastOf(p.id)) : 'Ainda não feito'}</small>${rest(p) ? `<small class="warn">Descansando: ${rest(p)}</small>` : ''}</span></button></li>`).join('')}</ul>`;
  return `${chip()}<section class="hero">${plate(n.id, '', 'big')}
    <h1>${esc(n.name)}</h1><p>${cnt(n)}, ${plural(n.exercises.reduce((a, e) => a + e.sets, 0), 'série', 'séries')}</p>
    ${rest(n) ? `<p class="warn">Ainda sem 48 h de descanso: ${rest(n)}. Se puder, espere ou escolha outra ficha.</p>` : ''}
    <button class="go p${n.id}" data-a="start" data-v="${n.id}">Começar treino ${n.id}</button>
    <button class="go alt" data-a="free">Montar treino na hora</button></section>
    ${custom().length ? `<h2>Treinos salvos</h2>${rows(custom())}` : ''}
    <h2>Outras fichas</h2>
    ${rows(db.plans.filter(p => isAbc(p.id) && p.id !== n.id && p.exercises.length))}
    <div class="mini"><button data-a="ready" data-v="list">Ver treinos prontos</button></div>
    <p class="note">${wk ? plural(wk, 'treino feito', 'treinos feitos') + ' nesta semana.' : 'Nenhum treino nesta semana ainda.'}</p>`;
}
function vWorkout() {
  const a = db.active;
  const done = a.items.reduce((n, i) => n + i.sets.filter(s => s.done).length, 0), all = a.items.reduce((n, i) => n + i.sets.length, 0);
  return `${people.list.length > 1 ? chip() : ''}<header class="bar">${plate(a.plan, a.name)}<div><h1>${esc(a.name)}</h1><small>${done} de ${plural(all, 'série', 'séries')}</small></div>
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
    <p class="tip ${it.kind}">${esc(it.tip)}</p>${tipFor(it.name) ? `<details class="how"><summary>Como fazer</summary><p>${tipFor(it.name)}</p></details>` : ''}
    <ol class="sets">${it.sets.map((s, k) => `<li><button data-a="pick" data-v="${k}" class="${s.done ? 'done' : ''}" ${k === db.active.cur ? 'aria-current="true"' : ''}>
      <span>Série ${k + 1}</span><b data-set="${k}">${s.w == null ? '–' : setTxt(s)}</b><small>${it.prev[k] ? 'antes ' + setTxt(it.prev[k]) : ''}</small><em>${s.done ? 'Feita' : ''}</em></button></li>`).join('')}</ol>
    ${c ? `<div class="edit">${bw ? '' : step('w', 'kg', c.w, 'decimal')}${step('r', 'repetições', c.r, 'numeric')}</div>
    <button class="go ${pc(db.active.plan)}" data-a="done">${c.done ? 'Salvar série ' : 'Concluir série '}${db.active.cur + 1}</button>` : ''}
    <div class="mini"><button data-a="addset">Mais uma série</button>${it.sets.length > 1 ? '<button data-a="delset">Tirar última</button>' : ''}<button data-a="rmitem">Tirar exercício</button>${swapOf(it) ? `<button data-a="swap">Trocar por ${swapOf(it)}</button>` : ''}</div></article>`;
}
function vPlans() {
  const rows = l => `<ul class="list">${l.map(p => `<li><button class="row" data-a="sub" data-v="${esc(p.id)}">${plate(p.id, p.name)}<span><strong>${esc(p.name)}</strong><small>${p.exercises.map(e => esc(e.name)).join(', ') || 'Sem exercícios'}</small></span></button></li>`).join('')}</ul>`;
  return `<h1 class="title">Fichas</h1><button class="go pE" data-a="ready" data-v="list">Ver treinos prontos</button>
    ${db.prev ? '<div class="mini"><button data-a="undoprogram">Voltar às fichas anteriores</button></div>' : ''}<h2>Suas fichas</h2>${rows(db.plans.filter(p => isAbc(p.id)))}
    <h2>Treinos salvos</h2>${custom().length ? rows(custom()) : '<p class="note">Treinos avulsos que você quer repetir, como um treino rápido ou de viagem.</p>'}
    <div class="mini"><button data-a="newplan">Criar treino</button></div>
    <h2>Backup</h2><p class="note">Os treinos ficam só neste aparelho. Exporte de vez em quando e guarde no app Arquivos.${people.list.length > 1 ? ` O backup é só do perfil em uso, ${esc(me().name)}: exporte um para cada pessoa.` : ''}</p>
    <div class="mini"><button data-a="export">Exportar backup</button><button data-a="import">Restaurar backup</button></div>`;
}
function vPlan() {
  const p = plan(sub), f = (i, k, l, v, m = 'numeric') => `<label>${l}<input data-e="${i}" data-k="${k}" inputmode="${m}" value="${String(v).replace('.', ',')}"></label>`;
  return `<header class="bar"><button class="ghost" data-a="back">Voltar</button>${plate(p.id, p.name)}</header>
    <label class="wide">${isAbc(p.id) ? 'Nome da ficha ' + p.id : 'Nome do treino'}<input data-k="plan" maxlength="40" value="${esc(p.name)}"></label>
    ${p.exercises.map((e, i) => `<fieldset><legend>Exercício ${i + 1}</legend>
      <label class="wide">Nome<input data-e="${i}" data-k="name" maxlength="60" value="${esc(e.name)}"></label>
      <div class="grid"><label>Grupo<select data-e="${i}" data-k="group">${GROUPS.map(g => `<option ${g === e.group ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      ${f(i, 'sets', 'Séries', e.sets)}${f(i, 'rest', 'Descanso (s)', e.rest)}${f(i, 'min', 'Rep. mín.', e.min)}${f(i, 'max', 'Rep. máx.', e.max)}${f(i, 'inc', 'Subir (kg)', e.inc, 'decimal')}</div>
      <div class="mini">${i ? `<button data-a="up" data-v="${i}">Mover para cima</button>` : ''}<button data-a="rmex" data-v="${i}">Remover</button></div></fieldset>`).join('')}
    <button class="go ${pc(p.id)}" data-a="addex">Adicionar exercício</button>
    <p class="note">Em "Subir (kg)", use 0 para exercícios com o peso do corpo. Mudanças valem a partir do próximo treino.</p>
    ${isAbc(p.id) ? '' : '<div class="mini"><button data-a="rmplan">Apagar treino salvo</button></div>'}`;
}
function exerciseIndex() {
  const m = new Map();
  for (const s of [...db.sessions].sort((a, b) => a.start - b.start)) for (const i of s.items) if (i.sets.length) m.set(i.ex, i.name);
  for (const p of db.plans) for (const e of p.exercises) if (m.has(e.id)) m.set(e.id, e.name);
  return m;
}
function vProgress() {
  const idx = exerciseIndex();
  if (!idx.size) return `<h1 class="title">Evolução</h1><p class="note">Conclua o primeiro treino e suas cargas aparecem aqui.</p>`;
  if (!idx.has(chartEx)) chartEx = idx.keys().next().value;
  const h = historyOf(db.sessions, chartEx), bw = h.every(x => topW(x.sets) === 0);
  const pts = h.map(x => ({ t: x.date, v: bw ? Math.max(...x.sets.map(s => s.r)) : topW(x.sets), sets: x.sets }));
  const best = pts.reduce((a, p) => p.v > a.v ? p : a), u = bw ? 'rep.' : 'kg', g = setsByGroup(db.sessions, weekStart(Date.now())), mx = Math.max(1, ...g.map(x => x[1]));
  return `<h1 class="title">Evolução</h1>
    <label class="wide">Exercício<select data-k="chart">${[...idx].map(([k, n]) => `<option value="${esc(k)}" ${k === chartEx ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="rec"><b>${fmt(best.v)} ${u}</b><span>Recorde, em ${dstr(best.t)}</span></div>
    <h2>${bw ? 'Mais repetições em uma série' : 'Maior carga por treino (kg)'}</h2>${chart(pts.slice(-20), u)}
    <details><summary>Ver todos os registros</summary><table><tbody>${[...pts].reverse().map(p => `<tr><th scope="row">${dstr(p.t, { day: '2-digit', month: '2-digit', year: '2-digit' })}</th><td>${p.sets.map(setTxt).join(' / ')}</td></tr>`).join('')}</tbody></table></details>
    <h2>Séries e frequência na semana</h2>${g.length ? `<ul class="bars">${g.map(([n, v, d]) => `<li><span>${n}</span><i><u style="width:${v / mx * 100}%"></u></i><b>${v}</b><small>${d}x</small></li>`).join('')}</ul>` : '<p class="note">Nenhuma série nesta semana ainda.</p>'}`;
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
  return `<h1 class="title">Histórico</h1>${l.length ? `<ul class="list">${l.map(s => `<li><button class="row" data-a="sub" data-v="${esc(s.id)}">${plate(s.plan, s.name)}<span><strong>${esc(s.name)}</strong><small>${dstr(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}</small></span></button></li>`).join('')}</ul>` : '<p class="note">Seus treinos concluídos aparecem aqui.</p>'}`;
}
function vSession() {
  const s = db.sessions.find(x => x.id === sub); if (!s) { sub = null; return vHistory(); }
  const vol = s.items.reduce((a, i) => a + i.sets.reduce((b, x) => b + x.w * x.r, 0), 0);
  return `<header class="bar"><button class="ghost" data-a="back">Voltar</button>${plate(s.plan, s.name)}</header><h1 class="title">${esc(s.name)}</h1>
    <p class="note">${dstr(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${Math.max(1, Math.round((s.end - s.start) / 6e4))} min${vol ? `, ${fmt(Math.round(vol))} kg no total` : ''}</p>
    ${plan(s.plan) ? '' : `<div class="save"><label class="wide">Quer repetir este treino? Dê um nome a ele<input id="pname" maxlength="40" placeholder="Ex.: Treino rápido"></label><button class="go pX" data-a="saveprofile">Salvar treino</button></div>`}
    <table><tbody>${s.items.map(i => `<tr><th scope="row">${esc(i.name)}</th><td>${i.sets.map(setTxt).join('<br>')}</td></tr>`).join('')}</tbody></table>
    <div class="mini"><button data-a="rmsession">Apagar este treino</button></div>`;
}

/* ---------- treinos prontos ---------- */
function vReady() {
  const back = to => `<header class="bar"><button class="ghost" data-a="ready" data-v="${to}">Voltar</button></header>`;
  const p = PROGRAMS.find(x => x.id === ready);
  if (!p) return `${back('')}<h1 class="title">Treinos prontos</h1>
    <ul class="list">${PROGRAMS.map(x => `<li><button class="row" data-a="ready" data-v="${x.id}">${plate('x', String(x.w.length))}<span><strong>${x.name}</strong><small>${x.days}</small></span></button></li>`).join('')}</ul>
    <p class="note">De 6 a 9 exercícios por treino, com cada músculo treinado duas vezes por semana e 48 h de descanso entre elas.</p>
    <p class="note">Exercícios escolhidos principalmente a partir do guia The Muscle Ladder, de Jeff Nippard. O guia não define treinos: a divisão, as séries, as repetições e os descansos são deste app. Ajuste ao seu nível e pare se sentir dor.</p>`;
  const lib = library(db.plans, db.sessions);
  return `${back('list')}<h1 class="title">${p.name}</h1><p>${p.about}</p><p class="note"><strong>${p.days}.</strong> ${p.week}. Cada músculo treina duas vezes, com pelo menos 48 h de descanso.</p>
    <button class="go pE" data-a="useprogram">Usar nas minhas fichas</button>
    ${p.w.map((w, i) => { const b = buildWorkout(w, lib); return `<section><h2>${LETTERS[i]}: ${b.name}</h2><ul class="exl">${b.exercises.map(e => `<li><details><summary><span>${e.name}</span><b>${e.sets} × ${e.min} a ${e.max}</b></summary><p>${tipFor(e.name)} Descanso de ${mmss(e.rest)}.</p></details></li>`).join('')}</ul>
      <div class="mini"><button data-a="savew" data-v="${i}">Salvar só este treino</button></div></section>`; }).join('')}`;
}
/** Reserva do exercício, se ele ainda não começou e a reserva não está no treino. */
function swapOf(it) {
  const s = swapFor(it.name);
  return s && !it.sets.some(x => x.done) && !db.active.items.some(i => fold(i.name) === fold(s)) ? s : null;
}

/* ---------- escolher exercícios (treino em andamento ou ficha) ---------- */
const target = () => tab === 'treino' ? db.active.items.map(i => ({ id: i.ex, name: i.name })) : plan(sub).exercises;
function openPick() {
  const has = target();
  pick = { q: '', g: '', sel: [], lib: library(db.plans, db.sessions).filter(e => !has.some(h => h.id === e.id || fold(h.name) === fold(e.name))) };
  render();
}
function vPick() {
  return `<header class="bar"><button class="ghost" data-a="closepick">Voltar</button></header><h1 class="title">Escolha os exercícios</h1>
    <label class="wide">Buscar ou criar<input id="q" type="search" maxlength="60" autocomplete="off" value="${esc(pick.q)}"></label>
    <div class="chips" role="group" aria-label="Grupo muscular">${GROUPS.map(g => `<button data-a="group" data-v="${g}" aria-pressed="${pick.g === g}">${g}</button>`).join('')}</div>
    <div id="plist">${pickList()}</div>${pick.sel.length ? `<div class="dock"><button class="go pE" data-a="addsel">Adicionar ${plural(pick.sel.length, 'exercício', 'exercícios')}</button></div>` : ''}`;
}
function pickList() {
  const q = fold(pick.q), l = pick.lib.filter(e => (!pick.g || e.group === pick.g) && fold(e.name).includes(q));
  const exists = [...pick.lib, ...target()].some(e => fold(e.name) === q);
  return `<ul class="list">${l.map(e => { const n = pick.sel.indexOf(e) + 1; return `<li><button class="opt" data-a="toggle" data-v="${esc(e.id)}" aria-pressed="${!!n}"><span>${esc(e.name)}<small>${e.group}</small></span><b>${n || ''}</b></button></li>`; }).join('')}</ul>
    ${q && !exists ? `<div class="mini"><button data-a="create">Criar "${esc(pick.q.trim())}"${pick.g ? ' em ' + pick.g : ''}</button></div>` : !l.length ? '<p class="note">Nada encontrado neste grupo, ou já está no treino.</p>' : ''}`;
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
const item = () => db.active.items[db.active.open];
function setVal(f, v) {
  const a = db.active, it = item(), s = it.sets[a.cur], old = s.w;
  s[f] = v;
  // Mudou a carga: as séries seguintes que tinham a mesma carga acompanham.
  if (f === 'w') for (let k = a.cur + 1; k < it.sets.length; k++) if (!it.sets[k].done && (it.sets[k].w == null || it.sets[k].w === old)) it.sets[k].w = v;
  it.sets.forEach((x, k) => { const e = $(`[data-set="${k}"]`); if (e) e.textContent = x.w == null ? '–' : setTxt(x); });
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
  const a = db.active, items = a.items.map(i => ({ ex: i.ex, name: i.name, group: i.group, sets: i.sets.filter(s => s.done).map(({ w, r }) => ({ w, r })) })).filter(i => i.sets.length);
  if (!items.length) return toast('Conclua ao menos uma série antes de finalizar.');
  const left = a.items.reduce((n, i) => n + i.sets.filter(s => !s.done).length, 0);
  if (left && !confirm(`${left === 1 ? 'Falta 1 série' : `Faltam ${left} séries`}. Finalizar mesmo assim?`)) return;
  const recs = items.filter(i => { const h = historyOf(db.sessions, i.ex); return h.length && topW(i.sets) > Math.max(...h.map(x => topW(x.sets))); }).length;
  const id = uid(), free = !plan(a.plan);
  db.sessions.push({ id, plan: a.plan, name: a.name, start: a.start, end: Date.now(), items });
  db.active = null; if (free) { tab = 'historico'; sub = id; } save(); release(); render();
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
async function exportData() {
  const name = `anilha-${people.list.length > 1 ? (fold(me().name).replace(/[^a-z0-9]+/g, '-') || 'perfil') + '-' : ''}${new Date().toLocaleDateString('sv')}.json`, file = new File([JSON.stringify({ ...db, active: null }, null, 1)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1e4);
}
function importData() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    let d = null; try { d = normalize(JSON.parse(await i.files[0].text())); } catch { /* arquivo inválido */ }
    if (!d) return toast('Este arquivo não é um backup do Anilha.');
    if (!confirm(`O backup tem ${plural(d.sessions.length, 'treino', 'treinos')}. Ele substitui as fichas e o histórico ${people.list.length > 1 ? 'do perfil ' + me().name : 'deste aparelho'}. Continuar?`)) return;
    db = d; sub = pick = null; save(); release(); render(); toast('Backup restaurado.');
  };
  i.click();
}

/* ---------- eventos ---------- */
const actions = {
  ready: v => { ready = v || null; if (v) { tab = 'fichas'; sub = null; } render(); },
  useprogram: () => {
    const p = PROGRAMS.find(x => x.id === ready), lib = library(db.plans, db.sessions);
    if (!confirm(`Colocar "${p.name}" nas fichas A a ${LETTERS[p.w.length - 1]}? Suas fichas atuais saem, mas dá para voltar a elas. Histórico e treinos salvos não mudam.`)) return;
    db.prev = { plans: db.plans.filter(x => isAbc(x.id)), since: db.since || 0 };
    db.plans = [...LETTERS.map((id, i) => p.w[i] ? { id, ...buildWorkout(p.w[i], lib) } : { id, name: 'Treino ' + id, exercises: [] }), ...custom()];
    db.since = Date.now(); ready = null; tab = 'treino'; save(); render(); toast('Programa pronto. Comece pelo treino A.');
  },
  undoprogram: () => {
    if (!confirm('Voltar às fichas anteriores? As atuais ficam guardadas no lugar delas.')) return;
    const now = { plans: db.plans.filter(x => isAbc(x.id)), since: db.since || 0 };
    db.plans = [...db.prev.plans, ...custom()]; db.since = db.prev.since; db.prev = now; save(); render(); toast('Fichas anteriores de volta.');
  },
  savew: v => {
    const w = buildWorkout(PROGRAMS.find(x => x.id === ready).w[v], library(db.plans, db.sessions));
    const same = custom().filter(p => p.name.replace(/ \d+$/, '') === w.name.replace(/ \d+$/, '')), key = p => p.exercises.map(e => e.name).join();
    if (same.some(p => key(p) === key(w))) return toast('Você já salvou este treino.');
    if (same.some(p => p.name === w.name)) w.name += ' ' + (same.length + 1);
    db.plans.push({ id: 'x' + uid(), ...w }); save(); toast('Salvo. Ele aparece em Treinos salvos.');
  },
  swap: () => {
    const a = db.active, it = item(); a.items[a.open] = mkItem(exByName(swapOf(it), it.sets.length, library(db.plans, db.sessions))); a.cur = 0; save(); render(true);
  },
  people: () => { who = true; render(); }, closepeople: () => { who = false; render(); }, person: v => switchTo(v),
  addperson: () => {
    const name = $('#newp').value.trim(); if (!name) { toast('Digite o nome da pessoa.'); return $('#newp').focus(); }
    if (people.list.some(p => fold(p.name) === fold(name))) return toast('Já existe um perfil com esse nome.');
    const id = uid(), d = { v: 1, plans: $('#copyp').checked ? db.plans : starterPlans(), sessions: [], active: null };
    try { localStorage.setItem(keyOf(id), JSON.stringify(d)); } catch { return toast('Sem espaço para criar outro perfil.'); }
    people.list.push({ id, name }); switchTo(id); toast(`Perfil ${name} criado.`);
  },
  rmperson: () => {
    const p = me(); if (!confirm(`Apagar o perfil ${p.name}, com ${plural(db.sessions.length, 'treino', 'treinos')} e todas as fichas? Não dá para desfazer.`)) return;
    people.list = people.list.filter(x => x !== p); people.cur = people.list[0].id;
    if (savePeople()) localStorage.removeItem(keyOf(p.id));
    switchTo(people.cur); toast(`Perfil ${p.name} apagado.`);
  },
  tab: v => { who = false; ready = null; tab = v; sub = pick = null; render(); }, sub: v => { sub = v; render(); }, back: () => { sub = null; render(); },
  start, finish, done: complete, export: exportData, import: importData,
  free: () => { db.active = { plan: FREE, name: 'Treino livre', start: Date.now(), open: -1, cur: 0, timer: null, items: [] }; save(); keepAwake(); openPick(); },
  newplan: () => { const id = 'x' + uid(); db.plans.push({ id, name: 'Novo treino', exercises: [] }); sub = id; save(); render(); const f = $('[data-k=plan]'); f.focus(); f.select(); },
  rmplan: () => { if (confirm(`Apagar o treino salvo ${plan(sub).name}? O histórico continua salvo.`)) { db.plans = db.plans.filter(p => p.id !== sub); sub = null; save(); render(); } },
  saveprofile: () => {
    const name = $('#pname').value.trim(), s = db.sessions.find(x => x.id === sub); if (!name) { toast('Dê um nome ao treino.'); return $('#pname').focus(); }
    const id = 'x' + uid(), lib = library(db.plans, db.sessions);
    db.plans.push({ id, name, exercises: s.items.map(i => ({ ...(lib.find(e => e.id === i.ex) || fromItem(i)), name: i.name, sets: Math.min(12, i.sets.length) })) });
    s.plan = id; s.name = name; save(); render(); toast('Treino salvo para repetir. Ele aparece na aba Treino.');
  },
  closepick: () => { pick = null; render(); },
  group: v => { pick.g = pick.g === v ? '' : v; render(true); },
  toggle: v => { const e = pick.lib.find(x => x.id === v), i = pick.sel.indexOf(e); i < 0 ? pick.sel.push(e) : pick.sel.splice(i, 1); render(true); },
  create: () => {
    if (!pick.g) return toast('Escolha antes o grupo muscular.');
    const e = { id: uid(), name: pick.q.trim(), group: pick.g, sets: 3, min: 8, max: 12, rest: 90, inc: 2 };
    pick.lib.unshift(e); pick.sel.push(e); pick.q = ''; render(true);
  },
  addsel: () => {
    const sel = pick.sel; pick = null;
    if (tab === 'treino') {
      const a = db.active, n = a.items.length; a.items.push(...sel.map(mkItem));
      if (a.open < 0 || a.cur < 0) { a.open = n; a.cur = 0; }
    } else plan(sub).exercises.push(...sel.map(e => ({ ...e })));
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
    setVal(f, f === 'w' ? num((s.w || 0) + v * it.inc, 0, 999, 0) : num(s.r + +v, 0, 200, 0));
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
  else if (k === 'person') { me().name = v.trim() || 'Sem nome'; savePeople(); }
  else if (k === 'plan') { plan(sub).name = v.trim() || (isAbc(sub) ? 'Treino ' + sub : 'Treino salvo'); save(); }
  else if (k === 'name') { plan(sub).exercises[i].name = v.trim() || 'Exercício'; save(); }
  else if (k === 'group') { plan(sub).exercises[i].group = v; save(); }
});
document.addEventListener('change', e => {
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
render(); keepAwake();
