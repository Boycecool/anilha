'use strict';
/* Dicas (com nossas palavras) e exercícios equivalentes, a partir do guia
   "The Muscle Ladder: Jeff Nippard's Best Exercise for Each Muscle". */

/* Primeira opção e reserva: o app oferece a troca quando o aparelho está ocupado. */
const SWAPS = [
  ['Supino na máquina', 'Supino inclinado com halteres'], ['Elevação lateral na polia', 'Elevação lateral apoiada no banco'],
  ['Puxada com triângulo', 'Barra fixa neutra'], ['Remada cavalinho com apoio', 'Remada Pendlay com déficit'],
  ['Rosca bayesiana', 'Rosca Scott com halter'], ['Tríceps francês na polia', 'Tríceps testa'], ['Rosca de punho', 'Rolo de punho'],
  ['Encolhimento com barra hexagonal', 'Encolhimento com pegada aberta'], ['Abdominal na polia', 'Abdominal com anilha'],
  ['Bom dia com barra', 'Levantamento terra romeno'], ['Hack', 'Agachamento livre'], ['Afundo com barra', 'Elevação pélvica'],
  ['Cadeira flexora', 'Flexão nórdica'], ['Panturrilha em pé', 'Panturrilha no leg press'],
];

const TIPS = {
  'Supino na máquina': 'Comece cada repetição com o peito bem alongado. A trajetória é fixa, então dá para chegar perto da falha sem ajudante.',
  'Supino inclinado com halteres': 'Desça até sentir o peito alongar: os halteres permitem ir mais fundo que a barra.',
  'Elevação lateral na polia': 'Um braço por vez, com a polia na altura da mão. Se o antebraço cansar antes do ombro, use uma tornozeleira presa ao punho.',
  'Elevação lateral apoiada no banco': 'Incline o corpo apoiado em um banco ou parede, para o ombro trabalhar desde o começo do movimento. Um braço por vez.',
  'Elevação posterior na polia': 'Incline o tronco um pouco à frente e abra o braço para o lado. Um braço por vez.',
  'Puxada com triângulo': 'Leve os cotovelos para baixo, não para trás, e evite balançar o tronco. Aproveite o alongamento lá em cima.',
  'Barra fixa neutra': 'Palmas viradas uma para a outra. Se não passar de umas 6 repetições, use elástico ou a máquina assistida.',
  'Remada cavalinho com apoio': 'Peito firme no apoio. Deixe as costas alongarem embaixo antes de puxar.',
  'Remada Pendlay com déficit': 'Suba em uma anilha, tronco paralelo ao chão, e puxe a barra até o abdômen. Ela volta ao chão a cada repetição.',
  'Rosca bayesiana': 'De costas para a polia, na altura do punho, dê dois passos à frente para o braço começar atrás do corpo. Comece pelo braço mais fraco e repita o número no outro.',
  'Rosca Scott com halter': 'Cotovelo preso no apoio, um braço por vez. Funciona bem no fim do treino, com 15 a 20 repetições.',
  'Tríceps francês na polia': 'Braços acima da cabeça. Deixe o tríceps alongar bem antes de estender.',
  'Tríceps testa': 'Braços levemente inclinados para trás. Desça a barra atrás da cabeça, sem mexer a parte de cima do braço.',
  'Rosca de punho': 'Antebraço apoiado no banco, palma para cima e mão para fora da borda.',
  'Rosca de punho inversa': 'Antebraço apoiado no banco, palma para baixo e mão para fora da borda.',
  'Rolo de punho': 'Enrole a corda até o alto e desça controlando. Mantenha o rolo perto do peito para poupar os ombros.',
  'Flexão de pescoço': 'Aqueça bem antes e comece leve. Proteja a cabeça com uma toalha se usar anilha.',
  'Extensão de pescoço': 'Aqueça bem antes e comece leve. Proteja a cabeça com uma toalha se usar anilha.',
  'Encolhimento com barra hexagonal': 'Leve os ombros para cima e para dentro, como se fossem tocar as orelhas.',
  'Encolhimento com pegada aberta': 'Pegada bem aberta na barra. Leve os ombros para cima e para dentro.',
  'Abdominal na polia': 'Devagar, sem puxar com os braços. Alongue em cima e arredonde as costas no final.',
  'Abdominal com anilha': 'Anilha junto ao peito. Aproxime as costelas da bacia.',
  'Bom dia com barra': 'Nunca fez? Comece só com a barra e suba a carga devagar. Mesmo com prática, ela fica bem abaixo da do agachamento.',
  'Levantamento terra romeno': 'Quadril para trás e joelhos quase retos. Pega posterior de coxa, glúteos e lombar.',
  'Hack': 'Teste a posição dos pés até achar a mais confortável, com tensão constante no quadríceps.',
  'Agachamento livre': 'Exige mais técnica que o hack. Suba a carga aos poucos.',
  'Afundo com barra': 'Passos médios a longos, para o glúteo alongar e trabalhar mais. Conte as repetições de cada perna.',
  'Elevação pélvica': 'A parte mais difícil é em cima: contraia os glúteos no topo.',
  'Cadeira flexora': 'Incline o tronco à frente, sobre o apoio, para alongar mais o posterior.',
  'Flexão nórdica': 'Peça para alguém segurar seus pés. Aumente a descida aos poucos; um elástico no peito ajuda no começo.',
  'Panturrilha em pé': 'Priorize o alongamento embaixo. Se ela não cresce, faça só a metade de baixo por um ou dois meses.',
  'Panturrilha no leg press': 'Joelhos estendidos. Pause embaixo, no alongamento; não precisa subir tudo.',
};

/** Exercício pronto para uso, com o id que a pessoa já tem para aquele nome (mantém as cargas). */
function exByName(name, sets, lib) {
  const c = CATALOG.find(e => e.name === name), own = lib.find(e => fold(e.name) === fold(name));
  return { ...c, id: own ? own.id : c.id, sets };
}
function tipFor(name) { const k = Object.keys(TIPS).find(t => fold(t) === fold(name)); return k ? TIPS[k] : ''; }
function swapFor(name) { const p = SWAPS.find(p => p.some(n => fold(n) === fold(name))); return p ? p.find(n => fold(n) !== fold(name)) : null; }
if (typeof module !== 'undefined') module.exports = { SWAPS, TIPS, exByName, tipFor, swapFor };
