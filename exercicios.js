'use strict';
/* Catálogo de exercícios. Cada bloco: [grupo, descanso (s), rep. mín., rep. máx., subir (kg; 0 = peso do corpo), nomes].
   Depois de "=" vêm apelidos, usados só na busca. "(segundos)", "(minutos)" e "(metros)" no fim do nome
   mudam a unidade das repetições. Não renomeie: o histórico de cada pessoa é ligado ao nome. */
const GROUPS = ['Peito', 'Costas', 'Lombar', 'Trapézio', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Quadríceps', 'Posterior', 'Glúteos', 'Adutores', 'Panturrilha', 'Pescoço', 'Corpo todo', 'Cardio'];
const CATALOG_SRC = [
  // PEITO
  ['Peito', 90, 8, 12, 2, `Supino reto=supino com barra, bench press|Supino inclinado=supino inclinado com barra|Supino declinado=supino declinado com barra
    Supino reto com halteres=dumbbell press|Supino inclinado com halteres|Supino declinado com halteres|Supino com pegada neutra=supino martelo halteres|Supino inclinado com pegada neutra=supino inclinado martelo
    Supino unilateral com halter|Supino reto no Smith=barra guiada|Supino inclinado no Smith=barra guiada|Supino declinado no Smith=barra guiada|Supino com pegada aberta|Supino com pausa
    Supino guilhotina=supino no pescoço|Supino no chão com barra=floor press|Supino no chão com halteres=floor press|Supino squeeze=hex press, supino com halteres juntos
    Crucifixo com halteres=crucifixo reto, fly|Crucifixo inclinado com halteres=fly inclinado|Crucifixo declinado com halteres|Pullover com halter|Pullover com barra`],
  ['Peito', 120, 8, 12, 5, `Supino na máquina=chest press, supino vertical, supino sentado|Supino inclinado na máquina=chest press inclinado|Supino declinado na máquina
    Supino articulado=supino convergente, hammer|Supino inclinado articulado=hammer inclinado|Supino declinado articulado=hammer declinado`],
  ['Peito', 60, 10, 15, 5, `Crucifixo na máquina=voador, peck deck, pec deck, fly|Voador unilateral=peck deck unilateral`],
  ['Peito', 60, 10, 15, 2.5, `Crossover=cross over, polia alta, cabo|Crossover na polia média|Crossover na polia baixa=cross baixo, peito superior|Crossover unilateral|Crucifixo na polia deitado=fly no cabo, crucifixo no banco
    Crucifixo inclinado na polia|Supino na polia=supino no cabo, cross press|Supino inclinado na polia|Svend press=aperto de anilha`],
  ['Peito', 60, 8, 20, 0, `Flexão de braço=flexão, push up, apoio|Flexão com pegada aberta|Flexão inclinada=mãos elevadas, no banco|Flexão declinada=pés elevados|Flexão com joelhos apoiados
    Flexão com palma=flexão explosiva, pliométrica|Flexão no TRX=suspensa|Flexão arqueiro|Flexão com uma mão|Crucifixo no TRX`],
  ['Peito', 90, 6, 12, 0, `Paralelas para peito=mergulho, dip, tronco inclinado`], ['Peito', 90, 6, 12, 2.5, `Paralelas com peso=mergulho com carga|Flexão com peso=anilha nas costas`],
  // COSTAS
  ['Costas', 90, 8, 12, 5, `Puxada frontal=puxador, pulley frente, lat pulldown, pulley costas|Puxada com triângulo=pulley triângulo, pegada fechada neutra|Puxada aberta=pulley aberto|Puxada supinada=pulley invertido, pegada supinada
    Puxada neutra=barra romana, pegada neutra|Puxada fechada=pulley fechado|Puxada atrás da nuca=pulley costas, pulley atrás|Puxada unilateral=pulley unilateral|Puxada articulada=puxada convergente, hammer|Puxada na máquina
    Remada baixa=remada sentada, remada no cabo, triângulo|Remada baixa aberta=remada sentada com barra|Remada baixa supinada|Remada baixa unilateral|Remada na máquina=remada sentada máquina|Remada articulada=remada convergente, hammer
    Remada alta articulada=high row|Remada unilateral na máquina|Remada na polia alta=high row, ajoelhado`],
  ['Costas', 60, 10, 15, 2.5, `Pulldown=pull down, straight arm, braço estendido|Pulldown com corda=braço estendido|Pullover na polia|Pullover na máquina`],
  ['Costas', 120, 6, 10, 2, `Remada cavalinho com apoio=t-bar, remada T, apoio no peito|Remada Pendlay com déficit|Remada Pendlay|Remada curvada=remada com barra, bent over row|Remada curvada supinada=yates, pegada invertida
    Remada unilateral=serrote, remada serrote, halter|Remada cavalinho=t-bar, remada T|Remada curvada com halteres|Remada curvada no Smith=barra guiada|Remada no banco inclinado=apoio no peito com halteres, seal row
    Remada seal=barra deitado no banco|Remada Meadows=landmine unilateral|Remada unilateral na barra T|Remada com kettlebell|Remada renegada=renegade row, prancha com remada`],
  ['Costas', 120, 5, 12, 0, `Barra fixa=pull up, pegada pronada|Barra fixa neutra=pull up neutro|Barra fixa supinada=chin up|Barra fixa aberta|Barra fixa com elástico|Muscle up|Remada invertida=remada australiana, no Smith|Remada no TRX=suspensa|Barra fixa escapular=retração de escápulas`],
  ['Costas', 120, 5, 10, 2.5, `Barra fixa com peso=cinto, lastro`], ['Costas', 90, 6, 12, 5, `Barra fixa assistida=graviton, gravitron, máquina assistida`],
  ['Costas', 150, 5, 8, 5, `Levantamento terra=deadlift, terra convencional|Levantamento terra parcial=rack pull|Levantamento terra com déficit|Levantamento terra com barra hexagonal=trap bar|Levantamento terra no Smith=barra guiada`],
  // LOMBAR
  ['Lombar', 60, 10, 15, 0, `Extensão lombar no banco romano=hiperextensão, banco 45 graus|Extensão lombar no chão=superman|Extensão lombar na bola|Perdigueiro=bird dog`],
  ['Lombar', 60, 10, 15, 2.5, `Extensão lombar com peso=hiperextensão com anilha`], ['Lombar', 60, 10, 15, 5, `Extensão lombar na máquina=cadeira extensora lombar|Hiperextensão reversa=reverse hyper`],
  // TRAPÉZIO
  ['Trapézio', 90, 10, 15, 5, `Encolhimento=encolhimento com barra, shrug|Encolhimento com barra hexagonal=trap bar|Encolhimento com pegada aberta|Encolhimento no Smith=barra guiada|Encolhimento por trás=barra atrás|Encolhimento na máquina|Encolhimento na polia`],
  ['Trapézio', 60, 10, 15, 2, `Encolhimento com halteres=shrug halter|Encolhimento no banco inclinado|Elevação Y no banco inclinado=trapézio inferior|Elevação T no banco inclinado=trapézio médio`],
  // OMBROS
  ['Ombros', 90, 8, 12, 2, `Desenvolvimento com halteres=shoulder press|Desenvolvimento com barra=militar, press militar|Desenvolvimento em pé com barra=militar em pé, overhead press|Desenvolvimento em pé com halteres|Desenvolvimento Arnold=arnold press
    Desenvolvimento por trás da nuca|Desenvolvimento unilateral com halter|Desenvolvimento com pegada neutra=martelo|Desenvolvimento no Smith=barra guiada|Desenvolvimento com kettlebell|Desenvolvimento landmine=barra no canto|Push press
    Remada alta=remada em pé, upright row|Remada alta com halteres|Remada alta na polia|Remada alta no Smith`],
  ['Ombros', 90, 8, 12, 5, `Desenvolvimento na máquina=shoulder press máquina|Desenvolvimento articulado=hammer, convergente`],
  ['Ombros', 60, 10, 15, 1, `Elevação lateral=abdução de ombro|Elevação lateral sentado|Elevação lateral unilateral|Elevação lateral apoiada no banco=inclinada, lean|Elevação lateral deitado|Elevação frontal=halteres|Elevação frontal com barra|Elevação frontal com anilha
    Elevação frontal com pegada neutra=martelo|Elevação frontal no banco inclinado|Crucifixo inverso=crucifixo invertido, voador inverso, posterior de ombro|Crucifixo inverso no banco inclinado|Crucifixo inverso sentado|Elevação no plano da escápula=scaption
    Rotação externa com halter=manguito rotador|Cuban press=rotação cubana|Remada para ombro posterior=rear delt row`],
  ['Ombros', 60, 12, 20, 2.5, `Elevação lateral na polia=cabo|Elevação posterior na polia=crucifixo inverso na polia, cabo|Elevação frontal na polia=cabo|Face pull=corda no rosto|Crucifixo inverso no crossover=polias cruzadas
    Rotação externa na polia=manguito rotador|Rotação interna na polia=manguito rotador|Desenvolvimento na polia`],
  ['Ombros', 60, 10, 15, 5, `Elevação lateral na máquina|Crucifixo inverso na máquina=voador inverso, peck deck inverso, reverse fly`], ['Ombros', 90, 5, 12, 0, `Flexão em parada de mão=handstand push up|Flexão pike`],
  // BÍCEPS
  ['Bíceps', 60, 8, 12, 2, `Rosca direta=rosca com barra, curl|Rosca direta com barra W=barra EZ|Rosca direta com pegada aberta|Rosca direta com pegada fechada|Rosca direta com halteres=rosca simultânea|Rosca alternada=halteres|Rosca alternada sentado
    Rosca martelo=hammer curl|Rosca martelo cruzada=cross body|Rosca Scott=preacher, banco scott|Rosca Scott com barra W=barra EZ|Rosca Scott martelo|Rosca concentrada|Rosca inclinada com halteres=banco inclinado, incline curl|Rosca martelo no banco inclinado
    Rosca spider=rosca aranha|Rosca drag=drag curl|Rosca Zottman|Rosca 21|Rosca com anilha`],
  ['Bíceps', 60, 10, 15, 2.5, `Rosca bayesiana=bayesian, cabo atrás|Rosca na polia=rosca no cabo, rosca direta polia|Rosca na polia com corda=martelo na polia|Rosca unilateral na polia|Rosca Scott na polia|Rosca na polia alta=rosca crucifixo, duplo bíceps|Rosca deitado na polia`],
  ['Bíceps', 60, 15, 20, 1, `Rosca Scott com halter=unilateral`], ['Bíceps', 60, 8, 12, 5, `Rosca Scott na máquina|Rosca na máquina=bíceps máquina`], ['Bíceps', 60, 8, 15, 0, `Rosca no TRX=suspensa`],
  // TRÍCEPS
  ['Tríceps', 75, 10, 15, 2.5, `Tríceps francês na polia=overhead, corda acima da cabeça`],
  ['Tríceps', 60, 8, 12, 2.5, `Tríceps na corda=pulley corda, pushdown|Tríceps na barra=tríceps pulley, pushdown|Tríceps na barra V=pulley|Tríceps inverso na polia=pegada supinada|Tríceps unilateral na polia|Tríceps coice na polia=kickback|Tríceps testa na polia
    Tríceps testa=skull crusher, barra W|Tríceps testa com halteres|Tríceps testa no banco inclinado|Tríceps testa no banco declinado|Tríceps francês=halter acima da cabeça|Tríceps francês unilateral|Tríceps francês com barra=barra W
    Tríceps coice=kickback, halter|Supino fechado=pegada fechada, close grip|Supino fechado no Smith|Supino fechado com halteres|JM press|Tate press`],
  ['Tríceps', 75, 8, 12, 5, `Tríceps na máquina=extensão de tríceps|Paralelas na máquina=dip machine, mergulho máquina|Paralelas assistidas=graviton, gravitron`],
  ['Tríceps', 90, 6, 15, 0, `Mergulho no banco=tríceps banco, bench dip|Paralelas=dip, mergulho|Flexão diamante=flexão fechada|Tríceps no TRX=suspenso`], ['Tríceps', 75, 8, 15, 5, `Mergulho no banco com peso=tríceps banco com anilha`],
  // ANTEBRAÇO
  ['Antebraço', 60, 12, 20, 1, `Rosca de punho=flexão de punho, halter|Rosca de punho inversa=extensão de punho, halter|Rolo de punho=wrist roller|Rosca de punho com barra|Rosca de punho inversa com barra|Rosca de punho por trás=barra atrás|Rosca de punho na polia
    Pronação e supinação com halter|Desvio radial com halter`],
  ['Antebraço', 60, 8, 12, 2, `Rosca inversa=pegada pronada, barra|Rosca inversa com barra W|Rosca inversa na polia|Rosca inversa com halteres|Rosca inversa no banco Scott`],
  ['Antebraço', 60, 12, 20, 2.5, `Hand grip=apertador de mão`], ['Antebraço', 60, 20, 45, 2.5, `Pinça com anilha (segundos)=plate pinch|Sustentação com barra (segundos)=pegada isométrica`], ['Antebraço', 60, 20, 60, 0, `Suspensão na barra (segundos)=dead hang, pendurado`],
  // ABDÔMEN
  ['Abdômen', 45, 12, 20, 0, `Abdominal=crunch, abdominal reto, supra|Abdominal infra=elevação de quadril, reverse crunch|Elevação de pernas=no chão, no banco|Abdominal bicicleta|Abdominal completo=sit up|Abdominal remador|Abdominal canivete=v-up|Abdominal oblíquo=cruzado
    Abdominal no banco declinado=prancha declinada|Abdominal na bola=bola suíça|Toque no calcanhar=heel touch|Abdominal borboleta|Tesoura=flutter kick|Dead bug=inseto morto|Mountain climber=escalador|Abdominal no TRX=suspenso|Abdominal com pernas elevadas`],
  ['Abdômen', 60, 8, 15, 0, `Elevação de pernas na barra=pendurado, hanging leg raise|Elevação de joelhos na barra=pendurado|Elevação de pernas na paralela=cadeira romana|Elevação de joelhos na paralela=cadeira romana, capitão|Abdominal com roda=ab wheel, rolinho|Pés na barra=toes to bar|Dragon flag`],
  ['Abdômen', 45, 10, 15, 5, `Abdominal na polia=crunch na polia, corda, ajoelhado|Abdominal na máquina=crunch máquina|Abdominal em pé na polia|Rotação de tronco na máquina=oblíquo máquina|Abdominal infra na polia`],
  ['Abdômen', 60, 10, 15, 2.5, `Abdominal com anilha=com peso|Abdominal declinado com peso|Rotação russa=russian twist|Lenhador na polia alta=wood chop|Lenhador na polia baixa=wood chop|Pallof press=antirrotação|Flexão lateral com halter=oblíquo|Flexão lateral na polia=oblíquo|Rotação landmine=barra no canto|Moinho com kettlebell=windmill`],
  ['Abdômen', 45, 20, 60, 0, `Prancha (segundos)=plank, isometria|Prancha lateral (segundos)=side plank|Prancha com braços estendidos (segundos)|Prancha no TRX (segundos)|Canoa (segundos)=hollow body|Abdominal em L (segundos)=l-sit|Vácuo abdominal (segundos)=stomach vacuum`], ['Abdômen', 60, 20, 60, 2.5, `Prancha com peso (segundos)`],
  // QUADRÍCEPS
  ['Quadríceps', 120, 8, 12, 5, `Agachamento livre=squat, agachamento com barra|Agachamento no Smith=barra guiada|Hack=hack machine, agachamento hack|Leg press=leg 45|Agachamento frontal=front squat|Agachamento com barra baixa=low bar|Agachamento com pausa|Agachamento no banco=box squat, caixa
    Agachamento com barra hexagonal=trap bar|Agachamento Zercher|Agachamento overhead=barra acima da cabeça|Agachamento com barra segura=safety bar|Agachamento frontal no Smith|Hack com barra=barra atrás das pernas|Agachamento com cinto=belt squat
    Agachamento pêndulo=pendulum squat|Agachamento na máquina=squat machine|Agachamento V=v-squat|Hack invertido|Leg press horizontal=leg press sentado|Leg press 90=leg press vertical|Leg press unilateral|Leg press com pés baixos|Leg press com pés juntos`],
  ['Quadríceps', 90, 10, 12, 2, `Afundo=avanço, split squat, halteres|Agachamento búlgaro=bulgarian, pé elevado|Passada=caminhando, walking lunge, avanço|Agachamento búlgaro com barra|Agachamento búlgaro no Smith|Afundo no Smith=barra guiada|Afundo reverso=recuo, passada para trás|Passada com barra
    Agachamento goblet=taça, halter|Agachamento com halteres|Agachamento com kettlebell|Agachamento landmine=barra no canto|Subida no banco=step up, subida no caixote|Agachamento sissy com peso`],
  ['Quadríceps', 60, 10, 15, 5, `Cadeira extensora=leg extension, extensora|Cadeira extensora unilateral|Extensão de joelho na polia`],
  ['Quadríceps', 60, 8, 20, 0, `Agachamento sem peso=peso do corpo, livre|Agachamento sissy=sissy squat|Agachamento pistola=pistol squat, uma perna|Afundo sem peso|Agachamento com salto=jump squat|Agachamento no TRX=suspenso|Nórdica reversa=reverse nordic`], ['Quadríceps', 60, 20, 60, 0, `Agachamento na parede (segundos)=wall sit, cadeirinha, isometria`],
  // POSTERIOR
  ['Posterior', 120, 8, 12, 5, `Stiff=stiff com barra, perna estendida`], ['Posterior', 150, 6, 10, 5, `Levantamento terra romeno=RDL, romanian deadlift`], ['Posterior', 120, 8, 12, 2, `Bom dia com barra=good morning|Bom dia no Smith|Bom dia sentado|Stiff com halteres|Stiff no Smith=barra guiada|Stiff unilateral=uma perna, halter|Stiff na polia|Terra romeno com halteres=RDL halter|Stiff com déficit`],
  ['Posterior', 60, 10, 15, 5, `Mesa flexora=flexora deitado, leg curl|Cadeira flexora=flexora sentado, seated leg curl|Mesa flexora unilateral|Cadeira flexora unilateral|Flexora em pé=flexora vertical unilateral|Flexão de joelho na polia=flexora no cabo, caneleira`],
  ['Posterior', 60, 10, 15, 1, `Flexão de joelho com halter=mesa flexora com halter|Flexão de joelho com caneleira`], ['Posterior', 120, 4, 10, 0, `Flexão nórdica=nordic curl`], ['Posterior', 90, 8, 15, 0, `Glute ham raise=GHD|Flexão de joelho na bola=bola suíça|Flexão de joelho no TRX=suspenso|Flexão de joelho deslizante=slide, toalha`],
  // GLÚTEOS
  ['Glúteos', 120, 8, 12, 5, `Elevação pélvica=hip thrust, barra|Afundo com barra=avanço, lunge|Elevação pélvica na máquina=hip thrust máquina|Elevação pélvica no Smith=barra guiada|Ponte de glúteos com barra=glute bridge|Leg press com pés altos|Agachamento sumô com barra`],
  ['Glúteos', 120, 6, 10, 5, `Levantamento terra sumô=sumo deadlift`],
  ['Glúteos', 90, 10, 15, 2, `Elevação pélvica unilateral=hip thrust uma perna|Elevação pélvica com halter|Agachamento sumô=halter, plié|Afundo cruzado=curtsy lunge, reverência|Balanço com kettlebell=kettlebell swing|Subida lateral no banco=step up lateral|Agachamento sumô com kettlebell`],
  ['Glúteos', 60, 10, 15, 5, `Cadeira abdutora=abdução, máquina abdutora|Cadeira abdutora inclinado à frente|Glúteo na máquina=coice máquina, kickback|Glúteo em pé na máquina|Abdução em pé na máquina`],
  ['Glúteos', 60, 12, 15, 2.5, `Coice na polia=glúteo no cabo, kickback|Abdução na polia=glúteo médio, cabo|Extensão de quadril na polia=pull through, corda entre as pernas`],
  ['Glúteos', 45, 12, 20, 1, `Coice com caneleira=glúteo quatro apoios|Abdução com caneleira=deitado de lado|Extensão de quadril com caneleira|Abdução quatro apoios com caneleira=fire hydrant, hidrante`],
  ['Glúteos', 45, 15, 25, 0, `Ponte de glúteos=glute bridge, elevação pélvica no chão|Ponte de glúteos unilateral|Glúteo quatro apoios=coice|Concha=ostra, clam shell|Abdução com miniband=elástico|Caminhada lateral com miniband=elástico|Frog pump=ponte sapinho|Abdução deitado=elevação lateral de perna`],
  // ADUTORES
  ['Adutores', 60, 10, 15, 5, `Cadeira adutora=adução, máquina adutora`], ['Adutores', 60, 12, 15, 2.5, `Adução na polia=cabo|Adução em pé na máquina`], ['Adutores', 90, 8, 12, 2, `Agachamento cossaco=cossack squat|Afundo lateral=avanço lateral, side lunge`], ['Adutores', 45, 12, 20, 1, `Adução com caneleira=deitado de lado`], ['Adutores', 45, 8, 15, 0, `Adução com bola=aperto de bola`], ['Adutores', 45, 15, 40, 0, `Prancha Copenhagen (segundos)=copenhagen plank`],
  // PANTURRILHA
  ['Panturrilha', 60, 10, 15, 5, `Panturrilha em pé=gêmeos, gastrocnêmio, calf raise|Panturrilha sentado=gêmeos sentado, sóleo, banco|Panturrilha no leg press=gêmeos|Panturrilha no Smith=barra guiada|Panturrilha no hack|Panturrilha burrico=donkey calf raise|Panturrilha com barra|Panturrilha horizontal na máquina|Panturrilha unilateral na máquina`],
  ['Panturrilha', 60, 12, 20, 2, `Panturrilha em pé com halteres|Panturrilha unilateral com halter|Panturrilha sentado com halteres|Tibial anterior com peso=canela`], ['Panturrilha', 45, 15, 30, 0, `Panturrilha no degrau=step, peso do corpo|Tibial anterior na parede=canela`],
  // PESCOÇO
  ['Pescoço', 60, 15, 20, 1, `Flexão de pescoço=anilha|Extensão de pescoço=anilha|Flexão lateral de pescoço|Extensão de pescoço com arnês=neck harness`], ['Pescoço', 60, 10, 15, 2.5, `Pescoço na máquina=four way neck`], ['Pescoço', 45, 10, 30, 0, `Isometria de pescoço (segundos)`],
  // CORPO TODO
  ['Corpo todo', 120, 3, 6, 2.5, `Arremesso=clean and jerk|Arranco=snatch|Arranco com halter=dumbbell snatch|Arranco com kettlebell|Metida ao peito=power clean, clean|Metida ao peito suspensa=hang clean|Arranco suspenso=hang snatch|Puxada alta com barra=high pull, clean pull|Clean com kettlebell|Levantamento turco=turkish get up`],
  ['Corpo todo', 90, 8, 12, 2.5, `Thruster=agachamento com desenvolvimento|Thruster com halteres|Clean e desenvolvimento com halteres|Man maker|Devil press|Wall ball=bola na parede, medicine ball|Slam ball=arremesso de bola no chão`],
  ['Corpo todo', 60, 8, 20, 0, `Burpee|Salto na caixa=box jump|Polichinelo=jumping jack|Engatinhar do urso=bear crawl|Virada de pneu`], ['Corpo todo', 90, 20, 40, 2.5, `Caminhada do fazendeiro (metros)=farmer walk|Caminhada com carga acima da cabeça (metros)=overhead carry|Caminhada com carga de um lado (metros)=suitcase carry`], ['Corpo todo', 90, 15, 30, 5, `Empurrar trenó (metros)=sled push|Puxar trenó (metros)=sled pull`], ['Corpo todo', 60, 20, 40, 0, `Corda naval (segundos)=battle rope|Escalada na corda (metros)=rope climb`],
  // CARDIO
  ['Cardio', 0, 20, 40, 0, `Esteira (minutos)=corrida, caminhada, treadmill|Esteira inclinada (minutos)=caminhada inclinada|Bicicleta ergométrica (minutos)=bike vertical|Bicicleta horizontal (minutos)=bike reclinada|Spinning (minutos)=bike indoor, ciclismo|Elíptico (minutos)=transport|Escada (minutos)=simulador de escada, stairmaster|Natação (minutos)`],
  ['Cardio', 60, 5, 20, 0, `Remo ergômetro (minutos)=remo indoor, rower|Air bike (minutos)=assault bike|Ski erg (minutos)=esqui|Pular corda (minutos)=corda|Boxe no saco (minutos)=saco de pancada`],
];
function fold(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
const CATALOG = CATALOG_SRC.flatMap(([group, rest, min, max, inc, list]) => list.split(/[|\n]/).map(x => {
  const [name, alias = ''] = x.trim().split('=');
  return { id: ('c-' + fold(name).replace(/[^a-z0-9]+/g, '-')).slice(0, 40).replace(/-$/, ''), name, group, sets: group === 'Cardio' ? 1 : 3, min, max, rest, inc, alias };
}));
if (typeof module !== 'undefined') module.exports = { GROUPS, CATALOG, fold };
