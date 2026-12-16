import type { Pages } from "./types";

export const pt: Pages = {
  event: {
    words: [
      "Queremos você em [evento]. As portas abrem às 19h, começamos às 19h30 em ponto e depois tem um drinque. Avise se vem, que a gente está contando cadeiras.",
      "{name}, seu lugar em [evento] está guardado. O programa está logo abaixo. Se não puder, diga não e passamos o lugar para outra pessoa.",
      "Uma noite, três pessoas no palco, dez minutos cada uma. [Evento], dia [dia], em [lugar]. Traga alguém que vá gostar.",
    ],
    qa: [
      ["Com quanta antecedência envio o convite de um evento?", "Duas a três semanas para algo à noite, seis a oito se tiver gente viajando. Dois dias antes, reenvie o mesmo link: ele sempre mostra a última versão."],
      ["Dá para controlar a entrada?", "Coloque um bloco QR que leve à sua lista ou aos ingressos, e cada convidado mostra no celular. O Magic Envelope não vende ingressos nem faz a leitura deles."],
    ],
  },
  launch: {
    words: [
      "{name}, você está na lista. [Produto] abre dia [dia], e este link funciona antes do de todo mundo.",
      "Dois anos, quatro protótipos e uma equipe muito paciente. [Produto] está pronto, e queremos você entre as primeiras pessoas a testar.",
      "Sai na sexta. Para você, na quinta. [Link]",
    ],
    qa: [
      ["Como deixar um convite de lançamento com cara de exclusivo?", "Convide pelo nome. Cada envelope é endereçado a uma pessoa, então parece um lugar na lista, não um disparo em massa. Uma contagem regressiva e um único link fazem o resto."],
      ["Coloco o preço no convite?", "Quase nunca. Diga o que é, quando abre e o que ganha quem chega cedo. O preço fica na página do link."],
    ],
  },
  letter: {
    words: [
      "Comecei esta carta quatro vezes. Esta é a versão sem piadas.",
      "Não escrevo porque aconteceu alguma coisa. Escrevo porque não aconteceu nada, e eu queria que você soubesse que penso em você mesmo assim.",
      "Quando você ler isto, vou estar na estrada. Aqui vai o que não consegui dizer na porta.",
    ],
    qa: [
      ["Que tamanho uma carta deve ter?", "O que ela precisar. Aqui não tem limite, e meia página sincera vale mais do que três educadas."],
      ["Posso mandar a mesma carta para várias pessoas?", "Pode. Escreva {name} onde vai o nome e adicione sua gente: cada um recebe a sua, com o nome no envelope."],
    ],
  },
  party: {
    words: [
      "Festa lá em casa no sábado, das 21h até o síndico ligar. Traga bebida e uma música que ninguém aguenta ouvir sentado.",
      "Sem motivo, sem discurso e sem presente. Só dia [dia], em [lugar], e todo mundo de quem eu gosto na mesma sala.",
      "{name}, você disse que a gente nunca faz nada. Dia [dia], 21h, na minha casa. Agora tem que vir.",
    ],
    qa: [
      ["O que um convite de festa precisa dizer?", "A hora, o endereço, o que levar e se pode levar alguém. O resto é enfeite, e enfeite também conta."],
      ["Os convidados veem quem mais vai?", "Não. Cada um vê a própria resposta e você vê as de todos. Se quiser contar, conte no grupo."],
    ],
  },
  birthday: {
    words: [
      "[Nome] faz [idade]! Parabéns às 17h, brincadeiras até as 19h e lembrancinha para levar.",
      "Sábado eu faço [idade] e me recuso a comemorar sem companhia. Jantar às 21h. Sua presença é o presente.",
      "Psiu. É surpresa. Esteja em [lugar] às 20h, não às 20h10, e não estacione na frente.",
    ],
    qa: [
      ["Como escrever um convite de festa surpresa?", "Ponha a palavra surpresa na primeira linha, marque meia hora antes e diga a quem escrever no lugar do aniversariante. Com links pessoais, ninguém encaminha para o grupo errado."],
      ["Quanto dura uma festa infantil?", "Para os pequenos, de duas a três horas. Em salão de festas, coloque também a hora do parabéns: é quando ninguém quer estar no trânsito."],
    ],
  },
  wedding: {
    words: [
      "Com a bênção de nossas famílias, convidamos você para o nosso casamento. A cerimônia é às 17h30, e o jantar, debaixo das árvores.",
      "{name}, depois de nove anos, duas cidades e um gato muito teimoso, vamos nos casar. Queremos você lá.",
      "Vai ser um casamento pequeno, então este convite é só para você. Confirme até [data] para a gente montar as mesas.",
    ],
    qa: [
      ["Quando enviar os convites de casamento?", "De dois a três meses antes. Para um destination wedding, mande um save the date com seis meses ou mais."],
      ["Como pedir a confirmação de presença até uma data?", "O bloco de resposta tem prazo, e ele aparece ao lado dos botões. Marque uma semana antes do dia em que o bufê pede o número."],
      ["Onde coloco a lista de presentes ou o Pix?", "No bloco de presentes, com uma frase carinhosa antes. Também dá para pôr um link para a lista da loja."],
    ],
  },
  dinner: {
    words: [
      "Jantar aqui em casa na sexta. Tem muita comida e pouca cadeira, então avise se vem.",
      "{name}, finalmente acertei [prato]. Preciso de testemunhas. Dia [dia], às 20h30.",
      "Seis pessoas, uma mesa comprida e os celulares na entrada. Me diga se tem algo que você não come.",
    ],
    qa: [
      ["Como perguntar sobre alergias no convite?", "Com uma linha: “me diga se tem algo que você não come”. Se você puser seu WhatsApp na resposta, a pessoa confirma e já escreve."],
      ["Conto o cardápio?", "Se for o motivo para vir, sim: use a agenda para os pratos. Se for surpresa, prometa só que ninguém sai com fome."],
    ],
  },
  graduation: {
    words: [
      "Quatro anos, um TCC e mais café do que eu confesso. Me formei. Vem me ajudar a acreditar.",
      "{name}, você ouviu minhas reclamações antes de cada prova. Esta festa também é sua.",
      "[Nome] conseguiu. Depois da colação, almoço com a família e um brinde cheio de orgulho.",
    ],
    qa: [
      ["Colação, culto e baile: um convite ou vários?", "Um só, com tudo na agenda, se for para as mesmas pessoas. Se o auditório tem lugares contados, faça um convite para a colação e outro para a festa."],
      ["Como digo que não quero presente?", "No bloco de presentes, sem rodeio: “sem presentes, sua presença basta”. É mais gentil do que deixar na dúvida."],
    ],
  },
  baby: {
    words: [
      "Tem alguém bem pequeno a caminho. Vamos comemorar enquanto os pais ainda dormem.",
      "{name}, vem para o chá de bebê de [nome]. Bolo, docinhos e nenhuma brincadeira constrangedora, prometo.",
      "Falta pouco. Vem celebrar [nome] antes que o bebê marque a data.",
    ],
    qa: [
      ["Chá de bebê, chá de fraldas ou chá revelação?", "No de bebê, pede-se o enxoval; no de fraldas, um tamanho para cada convidado; no revelação, descobre-se se é menino ou menina, e ele tem seu próprio modelo aqui."],
      ["Como peço o tamanho da fralda?", "Duplique o convite por tamanho (P, M e G), escreva o tamanho no bloco de presentes e divida a lista de convidados entre os três."],
    ],
  },

  meetup: {
    title: "Convite para meetup grátis online", h1: "Convites para meetup",
    intro: "O convite de um meetup tem uma missão: fazer entrar alguém que não conhece ninguém. Diga para quem é, do que tratam as palestras e o que acontece na meia hora depois.",
    example: ["{name}, até o Turno da Noite #12", "Duas palestras sobre bancos de dados que nos acordaram às 3 da manhã, pizza no meio e tempo para conhecer quem está do lado.", "Pessoal do Turno da Noite", "Galpão Nove", "Rua dos Curtumes, 9, São Paulo"],
    words: [
      "Duas palestras de quinze minutos e depois pizza. Primeira vez? Procure a pessoa do crachá vermelho.",
      "{name}, você disse que ia no próximo. Este é o próximo. Dia [dia], 19h, em [lugar].",
      "Sem pitch e sem recrutamento no palco. Só gente que trabalha com [tema].",
    ],
    qa: [
      ["O que faz um bom convite de meetup?", "O título das palestras, quanto duram e se quem está começando vai entender. As pessoas decidem por isso, não pelo local."],
      ["Quanta gente confirma e não aparece?", "Em evento grátis, muitas vezes um terço ou mais. Peça resposta aqui, reenvie o link na véspera e separe cadeiras para dois terços dos sins."],
      ["Posso usar o mesmo todo mês?", "Duplique o do mês passado, troque a data e as palestras, e compartilhe o link novo. O antigo continua mostrando a edição antiga."],
    ],
  },
  hackathon: {
    title: "Convite para hackathon grátis online", h1: "Convites para hackathon",
    intro: "Ninguém entra num hackathon por causa do cartaz. Entra porque as regras são claras, o fim de semana está organizado e dá para saber onde dormir. Ponha tudo isso num link.",
    example: ["48 horas para consertar o ônibus", "Uma base de dados aberta, doze equipes e um júri que anda de ônibus. Venha com time ou ache um no café da manhã.", "Laboratório Rua Aberta", "A Garagem", "Rua da Garagem, 40, Recife"],
    words: [
      "Um fim de semana, um problema e nenhum slide até domingo. Venha só e às 10h você já tem time.",
      "{name}, falta alguém que desenhe. Que programe, não: que desenhe. Dia [dia], em [lugar], com café da manhã.",
      "Traga notebook, carregador e travesseiro. A gente garante wifi, tomada, café e quem conhece a API.",
    ],
    qa: [
      ["O que vai no convite de um hackathon?", "Início e fim, tamanho das equipes, de quem é o que for criado, os prêmios e se dá para passar a noite. Na agenda cabe o fim de semana inteiro."],
      ["Como atrair gente de design?", "Diga na primeira linha, com a habilidade que falta. “Faltam pessoas que desenham” funciona melhor que “todos os perfis são bem-vindos”."],
      ["Cada equipe pode ter o próprio convite?", "Pode. Adicione as equipes como convidados: cada uma recebe um link e responde uma vez só."],
    ],
  },
  demoday: {
    title: "Convite para demo day grátis online", h1: "Convites para demo day",
    intro: "Quem investe recebe dez destes por semana. Abre os que trazem o próprio nome, dizem quem apresenta e se respondem sem formulário.",
    example: ["{name}, sete startups em uma hora", "Sete times, cinco minutos cada e nada que já não esteja na mão de alguém. Depois, um drinque com quem fundou.", "Aceleradora do Porto", "Armazém 1", "Cais Antigo, 1, Florianópolis"],
    words: [
      "Oito demos. Nenhum slide sobre o tamanho do mercado. Dia [dia], 18h, em [lugar].",
      "{name}, o terceiro time constrói aquilo sobre o que você escreveu em março. Seu lugar é na frente.",
      "Venha pelas demos e fique pelas perguntas que não se fazem por vídeo.",
    ],
    qa: [
      ["Como convidar investidores para um demo day?", "Pelo nome, três semanas antes, com a lista das startups e uma linha sobre cada uma. Adicione como convidados e cada um recebe um envelope endereçado a si."],
      ["Quanto deve durar?", "Menos de uma hora e meia de demos. Ponha a ordem dos times na agenda, e quem só tem meia hora sabe qual escolher."],
      ["Dá para assistir de longe?", "Dá, com um bloco de link para a transmissão. Faça um segundo convite para quem vai ver de casa e ninguém aparece na porta errada."],
    ],
  },
  workshop: {
    title: "Convite para oficina e workshop grátis", h1: "Convites para oficinas",
    intro: "As pessoas se inscrevem numa oficina quando se imaginam saindo com algo na mão. Mostre o que vão fazer, diga o nível e o que precisam trazer.",
    example: ["Encaderne o seu caderno", "Três horas, uma agulha, linha encerada e um caderno que fica aberto na mesa. Não precisa saber costurar.", "Inês, do Quarto de Papel", "Quarto de Papel", "Rua das Luvas, 22, Curitiba"],
    words: [
      "Você chega com uma ideia e sai com [objeto]. O material está na mesa. Venha com roupa que possa sujar.",
      "Oito vagas, porque são oito cadeiras. Diga sim e uma é sua.",
      "{name}, para esta não precisa saber nada. É para isso que existem os primeiros vinte minutos.",
    ],
    qa: [
      ["Como digo o que é preciso levar?", "Numa linha separada ou no primeiro item da agenda. Escondido num parágrafo, duas pessoas vão esquecer."],
      ["Como lidar com vagas limitadas?", "Diga o número no texto e acompanhe as respostas, que chegam ao lado de cada nome. Lotou? Mude o texto: quem já tem o link vê a mudança."],
      ["Posso cobrar pela oficina?", "Pode, por fora: ponha um link para o pagamento. O Magic Envelope não recebe nem fica com uma parte."],
    ],
  },
  webinar: {
    title: "Convite para webinar grátis online", h1: "Convites para webinar",
    intro: "Um webinar disputa atenção com tudo o que está na mesma tela. Prometa uma coisa útil, dê a hora de Brasília e deixe o link onde o polegar alcança.",
    example: ["Ler um balanço em 40 minutos", "Ao vivo, com um de verdade na tela. Perguntas no chat desde o primeiro minuto.", "Nora Vidal", "Online", "O link está no convite"],
    words: [
      "Quarenta minutos, um assunto e câmeras fechadas. Você sai sabendo [habilidade].",
      "{name}, esta é a sessão que você pediu na última. Quarta, 19h de Brasília, 22h de Lisboa.",
      "Se só puder ficar dez minutos, que sejam os dez primeiros.",
    ],
    qa: [
      ["Como mostro o fuso horário?", "No texto, com as cidades: “19h Brasília, 18h Manaus”. A data do convite é a hora local de quem organiza."],
      ["Onde vai o link da sala?", "Num bloco de link embaixo da data. Serve Zoom, Meet ou YouTube e, se mudar, você atualiza o convite e todos têm o novo."],
      ["Quando mandar o lembrete?", "Na véspera e uma hora antes. Mande o mesmo link: ele abre já com o botão que precisam."],
    ],
  },
  opening: {
    title: "Convite de inauguração grátis online", h1: "Convites de inauguração",
    intro: "Uma loja só abre uma vez. Antes de subir a porta para o bairro todo, mande um envelope com o nome a quem ajudou, aos vizinhos e aos primeiros clientes, com uma hora só para eles.",
    example: ["O forno já está aceso", "Abrimos no sábado. Na sexta, é só você, os primeiros pães e um copo de algo gelado.", "Marta e Joel", "Padaria Miolo", "Passeio da Estação, 5, Petrópolis"],
    words: [
      "A tinta secou e o caixa funciona. Venha ver antes de todo mundo.",
      "{name}, você carregou caixa por esta escada. Quem corta a fita é você. Dia [dia], às 19h.",
      "Abrimos no sábado às 10h. Se vier na sexta às 19h, abrimos só para você.",
    ],
    qa: [
      ["Quem convidar para uma inauguração?", "Vizinhos, fornecedores, quem deu uma mão e clientes que moram perto. São eles que voltam numa terça-feira."],
      ["Antes ou depois de abrir ao público?", "Na noite anterior. Os convidados veem tudo com calma, você descobre o que falta e o primeiro dia já começa com assunto."],
      ["Posso dar um desconto a quem vier?", "Pode: no texto ou com um QR para a oferta. Quem tiver o link vê, então entregue códigos de uso único pessoa por pessoa."],
    ],
  },
  booklaunch: {
    title: "Convite para lançamento de livro grátis", h1: "Convites para lançamento de livro",
    intro: "Um lançamento é uma leitura, uma fila de autógrafos e uma taça de vinho. Ponha a capa no alto, diga quem conversa com quem e se dá para comprar o livro na hora.",
    example: ["“O quarto do sal” chegou", "Uma leitura curta, uma conversa mais longa com Tomás Arruda e uma caneta que funciona.", "Helena Marinho", "Livraria Dedaleira", "Rua Direita, 18, Paraty"],
    words: [
      "Levei seis anos para escrever. Você vai levar uma noite para saber por quê. Dia [dia], na [livraria].",
      "{name}, você está nos agradecimentos. Venha achar a página.",
      "Dez minutos de leitura, prometo. Depois, vinho, e autografo o que me derem.",
    ],
    qa: [
      ["O que vai no convite?", "A capa, o título, quem participa, a livraria e a hora. Junte uma frase do livro: ela diz mais que a sinopse."],
      ["É preciso comprar o livro?", "Diga, seja qual for a resposta. “Exemplares a R$ 60 na hora” tira a dúvida, e “venha mesmo que já tenha lido” também."],
      ["E os leitores de outras cidades?", "Faça um segundo convite para eles, com o link da transmissão ou para pedir um exemplar autografado."],
    ],
  },
  loveletter: {
    title: "Escrever uma carta de amor online, grátis", h1: "Escreva uma carta de amor",
    intro: "Não precisa rimar. Precisa de uma coisa que só vocês dois sabem, uma que você nunca disse e o nome da pessoa no envelope.",
    example: ["Para quem rouba a coberta,", "Fiz as contas: onze anos, quatro apartamentos e uma briga por causa do mapa em que você tinha razão. Eu faria tudo de novo, com mapa e tudo.", "Com frio, mas com você"],
    words: [
      "Não tenho um grande motivo para escrever. Você dormia, a luz estava do seu lado da cama e eu pensei: é isto.",
      "Eu me apaixonei por você numa terça-feira bem comum. Nunca contei qual.",
      "Se eu digo isso mal em voz alta, é porque você me olha e eu esqueço as palavras.",
    ],
    qa: [
      ["Como começo uma carta de amor?", "Com um momento, não com uma declaração. “Lembra do ônibus, naquela chuva?” vai mais longe que “amor da minha vida”, e só serve para uma pessoa."],
      ["E como termino?", "Diga o que você quer que aconteça agora, mesmo que pequeno: “te vejo às oito”, “guarda esta”. E assine com o nome que só essa pessoa usa."],
      ["Serve para o Dia dos Namorados?", "Serve, e para uma quarta qualquer também. Para entregar em mãos, baixe como imagem, imprima e ponha num envelope de verdade."],
    ],
  },
  thanks: {
    title: "Carta de agradecimento grátis online", h1: "Cartas de agradecimento",
    intro: "Quase todo bilhete agradece por uma coisa. Os que a gente guarda contam o que aquela coisa mudou. Escreva uma vez, ponha {name} no lugar do nome e cada um recebe o seu.",
    example: ["Obrigada, {name}", "Pelas cadeiras, pela hora a mais e por não falar nada do bolo. O dia foi o que foi porque você estava nele.", "Clara e Hugo"],
    words: [
      "Que bom que você veio. E que ficou até empilhar a última cadeira, que isso só nós vimos.",
      "[O presente] já está em uso. A gente lembra de você toda vez que ele faz aquele barulho.",
      "Você disse que não foi nada. Para mim foi muito.",
    ],
    qa: [
      ["Quando mandar o agradecimento?", "Até duas semanas depois de uma festa e até três meses depois de um casamento. Tarde ainda é melhor que nunca, e não precisa de desculpa."],
      ["Como agradecer a muita gente sem copiar e colar?", "Escreva uma carta com {name}, adicione a lista e cada pessoa abre um envelope com o próprio nome. Para as cinco que mais merecem, faça uma à parte."],
      ["O que escrevo para quem deu dinheiro ou Pix?", "Conte no que vai virar. “Já é a primeira noite da nossa viagem” agradece sem falar de valor."],
    ],
  },
  futureself: {
    title: "Carta para o meu eu do futuro, grátis", h1: "Carta para o seu eu do futuro",
    intro: "Escreva o que preocupa você hoje, como é uma quarta-feira comum e o que espera que mude. O Magic Envelope não guarda a carta até uma data: você abre quando quiser, então anote o dia no envelope e o link na agenda.",
    example: ["Querido eu de quarenta anos,", "Hoje eu tenho medo da ligação de segunda. Você já sabe como foi. Espero que continue nadando e que tenha feito as pazes com a mãe.", "Você, aos trinta"],
    words: [
      "Hoje três coisas me preocupam. Aposto que você só lembra de uma.",
      "Não ria do que eu queria. Eu não sabia o que você sabe.",
      "Se não deu certo, espero que pelo menos já seja uma boa história.",
    ],
    qa: [
      ["Dá para enviar numa data marcada?", "Sozinha, não. A carta existe desde que você salva. Ponha o link na agenda no dia em que quer abrir, ou escreva “Abrir em 2036” no envelope e imprima."],
      ["Sobre o que escrevo?", "Detalhes comuns: quanto paga de aluguel, com quem almoçou, a música que não sai da cabeça. Daqui a dez anos, eles surpreendem mais que as metas."],
      ["Uma turma inteira pode fazer?", "Pode. Cada estudante escreve a sua e guarda o link ou uma cópia impressa, sem conta e sem e-mail."],
    ],
  },
  ask: {
    title: "Quer ser minha madrinha? Convites para padrinhos", h1: "Convites para padrinhos e madrinhas",
    intro: "Madrinha de casamento, padrinho de batismo, dama: é uma pergunta que se faz uma vez só. Faça num envelope com o nome da pessoa e deixe que ela responda ali mesmo.",
    example: ["{name}, tenho uma pergunta", "Você segurou meu cabelo em Lisboa e minha mão no hospital. Segura o buquê enquanto eu digo sim?", "Sara"],
    words: [
      "Posso fazer isto sem muita coisa. Sem você, não. Quer ser minha madrinha?",
      "Já escolhemos nome, berço e madrinha. Dois deles ainda não sabem. Quer ser uma?",
      "O cargo não é pago, o horário é longo e o vestido é verde. Aceita ser minha madrinha?",
    ],
    qa: [
      ["Quando convidar os padrinhos de casamento?", "De oito meses a um ano antes, para dar tempo de organizar roupa e viagem. Faça antes de divulgar a data, um por um."],
      ["Como informo a cor do vestido e do terno?", "No bloco de traje, com fotos da cor. Assim o convite já serve de consulta quando forem escolher a roupa."],
      ["Posso convidar um casal junto?", "Pode. Ponha os dois nomes como um convidado só, “Ana e Rui”, e o envelope chega aos dois."],
    ],
  },
  housewarming: {
    title: "Convite para chá de casa nova grátis", h1: "Convites de chá de casa nova",
    intro: "Endereço novo, metade das caixas fechadas e todo mundo perguntando quando pode ver. O convite também serve para salvarem onde você mora, então ponha o mapa.",
    example: ["Cuidado com as caixas", "Temos mesa, nove copos e vista para o canal. As cadeiras estão a caminho. Venham assim mesmo.", "Lena e Amir", "Apartamento 32, enfim", "Rua do Canal, 27, Santos"],
    words: [
      "A gente se mudou. O sofá, não. Traga onde sentar e venha ver.",
      "{name}, este é o endereço novo. O interfone não funciona: bata na porta, ou grite.",
      "Passe quando quiser entre 17h e 22h. Tem visita guiada de hora em hora e dura quatro minutos.",
    ],
    qa: [
      ["Chá de casa nova ou open house?", "No chá, os convidados ajudam com algo para a casa. No open house, é só passar e conhecer. Diga qual é no título, porque muda o que as pessoas levam."],
      ["Como evito ganhar cinco tábuas de carne?", "Ponha a lista no bloco de presentes ou um link para a da loja. “Faltam panos de prato e um abridor” já resolve."],
      ["Como explico o caminho?", "O bloco de local dá a cada um o mapa e a rota. Deixe no texto o que o mapa não sabe: a portaria, o bloco, o cachorro."],
    ],
  },
  christmas: {
    title: "Convite para ceia de Natal grátis online", h1: "Convites de Natal",
    intro: "Em dezembro todo mundo tem três confraternizações na mesma noite. Ganha o convite que chega primeiro, com hora e com quem leva a rabanada.",
    example: ["Véspera de Natal na tia Jô", "Os pratos bons já saíram do armário. A ceia é à meia-noite, as crianças se apresentam às 22h e ninguém volta dirigindo.", "Tia Jô", "A casa amarela", "Rua do Pomar, 6, Gramado"],
    words: [
      "Tem uma cadeira com o seu nome. De verdade: as crianças fizeram as plaquinhas.",
      "{name}, a confraternização da firma é dia 18. Nenhum discurso com mais de dois minutos.",
      "Amigo secreto, até R$ 80, e nada que faça barulho. Ceia às 22h.",
    ],
    qa: [
      ["Quando mandar o convite da confraternização?", "Em meados de novembro. As quintas e sextas de dezembro são as primeiras a lotar, na agenda e nos restaurantes."],
      ["Como organizo quem leva o quê?", "Use a agenda como lista: farofa, Paulo; rabanada, Jô. Todos veem a mesma, e mudar não pede mensagem nova."],
      ["E para o amigo secreto?", "Escreva o valor máximo e a hora da troca. O sorteio você faz por fora: o convite leva as regras e o dia."],
    ],
  },
  halloween: {
    title: "Convite de Halloween grátis online", h1: "Convites de Halloween",
    intro: "Um convite de Halloween tem que assustar um pouco e deixar claríssimas duas coisas: se a fantasia é obrigatória e a que horas buscar as crianças.",
    example: ["Entre. A porta já está aberta.", "Fantasia obrigatória. Quem vier sem desce primeiro ao porão.", "O pessoal do andar de cima", "Número 13", "Beco do Corvo, 13, Ouro Preto"],
    words: [
      "A última pessoa a ir embora no ano passado ainda não foi. Venha procurar.",
      "{name}, ela sabe onde você mora. Nós só temos o seu telefone. Dia [dia], às 21h.",
      "Das 17h às 19h, doces e fantasminhas. A partir das 21h, quem não tem medo do escuro.",
    ],
    qa: [
      ["Como sugerir um tema para as fantasias?", "Com o bloco de traje e algumas fotos. “Filmes de terror antes de 1990” dá ideias. “Venha fantasiado” dá onze bruxas."],
      ["Uma festa só para crianças e adultos?", "Dois horários no mesmo convite funcionam bem, como no terceiro texto. Se a noite for assustar de verdade, faça outro."],
      ["Dá para comemorar o Dia do Saci também?", "Dá, cai no mesmo 31 de outubro. Troque o título e o texto, e escolha um estilo com mata em vez de abóbora, como Botânico."],
    ],
  },
  savethedate: {
    title: "Save the date grátis online", h1: "Save the date",
    intro: "Um save the date diz três coisas: quem, quando e mais ou menos onde. O resto espera o convite. Mande assim que a data for certa, e nem um dia antes.",
    example: ["Guardem o dia 19 de setembro", "Vamos nos casar em Búzios. O convite de verdade chega depois. Por enquanto, não marquem nada.", "Bia e Caio", "À beira-mar", "Búzios, Rio de Janeiro"],
    words: [
      "Reserve a data: [data], em [cidade]. O convite vem depois. Os discursos, infelizmente, também.",
      "{name}, antes de marcar as férias: [data]. Vamos casar e você vem.",
      "Temos data, lugar e nenhuma ideia sobre as flores. Anote aí.",
    ],
    qa: [
      ["Com quanta antecedência mando?", "De seis a oito meses, e até um ano se for em outra cidade ou num feriado. Com menos de quatro meses, pule e mande o convite."],
      ["Preciso convidar todo mundo que recebe?", "Precisa. É uma promessa: mande só para quem está certo na lista final."],
      ["Ele pode virar o convite depois?", "Pode. Ponha no mesmo os horários, o mapa e a confirmação e toque em Atualizar: o link que todos guardaram passa a abrir o convite completo, com a mesma lista."],
    ],
  },
  baptism: {
    title: "Convite de batizado grátis online", h1: "Convites de batizado",
    intro: "Um batizado tem dois lugares e dois horários: a igreja, onde o atraso aparece, e o almoço, onde não. Ponha os dois na agenda e diga quem são os padrinhos.",
    example: ["O batizado da Olívia", "Às 11h na pia e às 13h à mesa. Os padrinhos são Ana e Gui, e ela não prometeu nada.", "Cátia e Jaime", "Igreja de São Francisco", "Largo de São Francisco, São João del-Rei"],
    words: [
      "Dia [dia] vamos batizar [nome], e queremos por perto quem vai ver essa criança crescer.",
      "A cerimônia é às 11h e é curta. O almoço é às 13h e não é.",
      "{name}, você foi das primeiras pessoas a pegar [bebê] no colo. Venha ver o banho.",
    ],
    qa: [
      ["Em nome de quem vai o convite?", "Dos pais, ou do bebê, se acharem graça: “Meu nome é Olívia e vou ser batizada”. Citar os padrinhos é um carinho, porque eles não podem fazer isso."],
      ["Como convido alguém só para o almoço?", "Faça dois convites. Duplicar leva um minuto, e ninguém lê sobre uma parte para a qual não foi chamado."],
      ["Serve de lembrancinha?", "Baixe como imagem e imprima pequeno: com a data, a igreja e o nome, vai junto com o bem-nascido ou direto para o álbum."],
    ],
  },
  communion: {
    title: "Convite de primeira comunhão grátis online", h1: "Convites de primeira comunhão",
    intro: "A primeira comunhão é a primeira festa que uma criança ajuda de verdade a preparar. Deixe com ela a cor e o título, e fique com a igreja, o almoço e os horários.",
    example: ["Minha primeira comunhão", "Já sei todos os cantos e só fico nervosa no segundo. Depois tem almoço e pula-pula.", "Graça", "Paróquia da Sagrada Família", "Rua da Abadia, 2, Mariana"],
    words: [
      "Vou fazer a primeira comunhão e quero você na foto. Um beijo, [nome].",
      "[Nome] faz a primeira comunhão dia [dia]. A missa é às 10h e o almoço às 12h30, em [lugar].",
      "{name}, a vovó faz o bolo e o papai faz o discurso. Venha pelo bolo.",
    ],
    qa: [
      ["Quando mandar os convites?", "De um a dois meses antes. A turma da catequese costuma receber a comunhão junto, então os amigos da igreja já têm o dia ocupado."],
      ["Como falo do presente?", "Uma pista no bloco de presentes: uma ideia, uma lista ou “sua presença basta”. É a primeira dúvida de quem recebe."],
      ["A criança pode fazer o convite?", "Pode, com você do lado. Escolher o estilo e escrever o título é a parte divertida, e não tem conta para criar nem nada para pagar."],
    ],
  },
  quinceanera: {
    title: "Convite de 15 anos grátis online", h1: "Convites de 15 anos",
    intro: "Valsa, troca de vestido, quinze amigas e um salão inteiro esperando a hora certa. Uma festa de debutante tem mais logística que muito casamento, e tudo cabe atrás de um envelope.",
    example: ["Os 15 da Valentina", "Recepção às 20h, valsa às 22h e depois a pista é de todo mundo.", "Valentina e seus pais", "Salão das Palmeiras", "Avenida Central, 812, Goiânia"],
    words: [
      "Uma noite, uma valsa e todo mundo que me viu crescer. Vem comemorar os meus 15 anos.",
      "Com carinho, meus pais e eu convidamos você para a festa dos meus 15 anos. Traje: esporte fino.",
      "{name}, você é uma das minhas quinze. O ensaio é dia [dia] e a cor é [cor]. Não se atrase para a valsa.",
    ],
    qa: [
      ["Como explico o traje?", "No bloco de traje, com fotos. “Passeio completo” confunde muita gente; três imagens resolvem."],
      ["Como aviso as quinze amigas sobre os ensaios?", "Faça um convite só para elas, com os ensaios na agenda e a cor do vestido. Cada uma recebe o link com o próprio nome."],
      ["Com quanta antecedência enviar?", "De um a dois meses. Se a lista do salão fecha antes, ponha o prazo no bloco de resposta e ele aparece ao lado dos botões."],
    ],
  },
};
