/**
 * Example invitations for the public pages: three per occasion, each a different celebration, written in
 * every language rather than translated. People, places and addresses are made up. The order follows the
 * occasion's `styles` in lib/occasions.ts (the first birthday goes on the first birthday style, and so on).
 *
 * Dates are rules ("a Saturday in March at 17:00"), so an example is never in the past.
 */
import { newBlock } from "./blocks";
import { KINDS, type Block, type Card, type Kind, type Lang } from "./model";
import { OCCASION } from "./occasions";
import { fullPage } from "./pages";
import type { First } from "./pages/types";
import { pagedIn, type PagedKind } from "./paths";
import { STYLE_IDS, type StyleId } from "./styles";

/** Title, text, signature, and (except on a letter) the place and its address. */
type Sample = [title: string, text: string, sign: string, place?: string, address?: string];
type Three = [Sample, Sample, Sample];
/** The day is a weekday (0–6, in the month's second week) or, above that, a day of the month. */
type When = [month: number, day: number, time: string];

const WHEN: Record<Exclude<First, "letter">, [When, When, When]> = {
  birthday: [[3, 6, "17:00"], [5, 5, "21:00"], [10, 0, "12:00"]],
  wedding: [[9, 6, "17:30"], [6, 6, "12:30"], [11, 6, "18:00"]],
  party: [[7, 6, "20:00"], [12, 4, "21:30"], [10, 31, "22:00"]],
  baby: [[4, 0, "17:00"], [2, 6, "16:30"], [5, 0, "11:30"]],
  dinner: [[6, 5, "21:00"], [11, 6, "20:30"], [1, 4, "20:00"]],
  graduation: [[6, 5, "20:00"], [7, 6, "13:30"], [6, 4, "19:00"]],
  event: [[3, 4, "19:30"], [5, 6, "10:30"], [2, 2, "18:30"]],
  launch: [[4, 2, "18:00"], [10, 5, "20:00"], [5, 4, "19:30"]],
};

const en: Record<First, Three> = {
  birthday: [
    ["Vera is turning 6!", "Cake, a bouncy castle and a magician who may need help. Please bring socks.", "Vera, with Mum and Dad", "Jungle Jim's Play Barn", "14 Mill Lane, Bristol"],
    ["Dan's big 4-0", "Dinner first, dancing after. No presents, just bring your best story about Dan.", "Priya", "The Copper Room", "8 Canal Street, Manchester"],
    ["Grandad Joe is 80", "Sunday lunch with the whole family and the photo albums. Keep it quiet: it's a surprise!", "Ruth and Colin", "The Walnut Tree", "3 Church Road, Ludlow"],
  ],
  wedding: [
    ["Lucy & Tom", "We're getting married! Join us for the ceremony, then supper under the trees.", "Lucy and Tom", "Alder Farm", "Brook Lane, Painswick"],
    ["Hannah & Grace", "A small ceremony by the sea, a long lunch and a very short speech.", "Hannah and Grace", "The Boathouse", "2 Harbour Walk, Whitby"],
    ["Amir & Sophie", "Black tie, a jazz band and champagne at midnight. Please save us a dance.", "Amir and Sophie", "The Astor Ballroom", "40 King Street, London"],
  ],
  party: [
    ["Summer party at ours", "The barbecue is on at eight. Bring something cold and a song for the playlist.", "Nell and Max", "Our garden", "27 Orchard Road, Leeds"],
    ["New flat, first party", "The sofa hasn't arrived, so there's plenty of room to dance.", "Jonah", "Flat 5B", "91 Station Street, Glasgow"],
    ["Halloween at the Printworks", "Come in costume. The best one takes home the pumpkin.", "Iris", "The Old Printworks", "12 Foundry Yard, Sheffield"],
  ],
  baby: [
    ["A baby shower for Emma", "Tea, scones and a name sweepstake. We think it's a girl, but nobody's telling.", "Jess and Olivia", "Jess's house", "6 Elm Close, Bath"],
    ["Baby Noah is on his way", "Come and spoil the parents-to-be before the sleepless nights begin.", "Auntie Kate", "The Rose Café", "19 Market Place, York"],
    ["Brunch for Sara and the twins", "Two of everything, pancakes included. The gift list is at the café.", "Maya", "The Glasshouse", "Botanic Walk, Cambridge"],
  ],
  dinner: [
    ["Dinner in the garden", "Pasta, our own tomatoes and the good wine. Bring a jumper for later.", "Clara and Ed", "Our place", "33 Vine Street, Brighton"],
    ["Thirty years together", "An anniversary dinner with the people who were there at the start.", "Margaret and Alan", "The White Hart", "1 Bridge Street, Stamford"],
    ["Supper club no. 4", "Six seats, five courses and one theme: everything smoked.", "Theo", "Theo's kitchen", "Flat 2, 58 Dock Road, Liverpool"],
  ],
  graduation: [
    ["Maya did it!", "Five years of medicine, one very good excuse for a party. Call her doctor.", "The Osei family", "The Lantern Bar", "22 College Green, Dublin"],
    ["Ben's graduation lunch", "The gown goes back at one, so lunch is at half past. Come hungry.", "Ben", "The Riverside", "5 Quayside, Durham"],
    ["Class of Design: last night", "The show comes down, the music goes up. Families welcome until ten.", "Ana, Leo and Kit", "Studio 3", "The Art School, Falmouth"],
  ],
  event: [
    ["Film club: Metropolis", "The 1927 classic with live piano, then a drink and a good argument.", "The Thursday Film Club", "The Picture House", "7 Castle Street, Norwich"],
    ["Pottery for beginners", "Two hours, one wheel each, and a bowl to take home. Aprons provided.", "Mud & Co.", "Mud & Co. studio", "Unit 4, Forge Lane, Stroud"],
    ["Small talks on big cities", "Three speakers, ten minutes each, on streets made for people.", "City Lab", "The Reading Room", "15 Library Walk, Manchester"],
  ],
  launch: [
    ["Tiller opens its beta", "The planner we built for small boats. Fifty invitations, and this one is yours.", "The Tiller team", "Live demo and drinks", "Pier 9, 2 Quay Road, Southampton"],
    ["“Low Tide”, the new single", "Hear it a week before anyone else, played loud and followed by questions.", "Mara Finn", "The Basement", "64 North Street, Brighton"],
    ["Opening night: Paper Cities", "Forty models, one bar and the artist in the room.", "Gallery Nine", "Gallery Nine", "9 Wharf Street, London"],
  ],
  letter: [
    ["Dear Grandma,", "I made your lemon cake on Sunday. It sank in the middle, just like yours, and we ate all of it. I'll bring the next one in person.", "Your Ellie"],
    ["Sam,", "Ten years ago you lent me your coat and I missed my train. Best train I ever missed. Happy anniversary.", "Alex"],
    ["To the new owners,", "The back door sticks when it rains, the robin likes raisins, and the light in the kitchen is best at eight. Be happy here.", "The Harrises"],
  ],
};

const es: Record<First, Three> = {
  birthday: [
    ["¡Vera cumple 6!", "Habrá tarta, castillo hinchable y un mago que necesita ayudantes. Traed calcetines.", "Vera, con mamá y papá", "Chiquipark", "Calle del Molino 14, Getafe"],
    ["Los 40 de Dani", "Primero cenamos, luego bailamos. Sin regalos: trae tu mejor historia con él.", "Laura", "Sala Cobre", "Calle Canal 8, Valencia"],
    ["El abuelo Pepe cumple 80", "Comida con toda la familia y los álbumes de fotos. Es sorpresa, ¡no digas nada!", "Rosa y Julián", "Mesón El Nogal", "Plaza de la Iglesia 3, Segovia"],
  ],
  wedding: [
    ["Lucía y Tomás", "¡Nos casamos! Ceremonia en el jardín y cena bajo los árboles.", "Lucía y Tomás", "Finca La Alameda", "Camino del Arroyo s/n, Aranjuez"],
    ["Marta y Elena", "Una ceremonia pequeña junto al mar, una comida larga y un discurso muy corto.", "Marta y Elena", "La Casa del Puerto", "Paseo del Faro 2, Cadaqués"],
    ["Álvaro y Sofía", "De etiqueta, con banda de jazz y churros a medianoche. Resérvanos un baile.", "Álvaro y Sofía", "Salón Astoria", "Calle del Rey 40, Madrid"],
  ],
  party: [
    ["Fiesta de verano en casa", "La barbacoa se enciende a las ocho. Trae algo frío y una canción para la lista.", "Nerea y Max", "Nuestra terraza", "Calle del Huerto 27, Zaragoza"],
    ["Piso nuevo, primera fiesta", "El sofá aún no ha llegado, así que hay sitio de sobra para bailar.", "Jon", "4.º B", "Calle de la Estación 91, Bilbao"],
    ["Halloween en la imprenta", "Ven disfrazado. El mejor disfraz se lleva la calabaza.", "Irene", "La Antigua Imprenta", "Patio de la Fundición 12, Barcelona"],
  ],
  baby: [
    ["Baby shower de Ema", "Merienda, juegos y porra de nombres. Creemos que es niña, pero nadie suelta prenda.", "Julia y Olga", "Casa de Julia", "Calle del Olmo 6, Granada"],
    ["Noé viene en camino", "Ven a mimar a los futuros papás antes de que empiecen las noches en vela.", "La tía Carmen", "Café La Rosa", "Plaza del Mercado 19, Salamanca"],
    ["Brunch para Sara y los mellizos", "Dos de todo, tortitas incluidas. La lista de regalos está en el café.", "Maya", "El Invernadero", "Paseo del Botánico 1, Málaga"],
  ],
  dinner: [
    ["Cena en el jardín", "Pasta, tomates de la huerta y el vino bueno. Trae una chaqueta para luego.", "Clara y Edu", "En casa", "Calle de la Viña 33, Logroño"],
    ["Treinta años juntos", "Una cena de aniversario con quienes estuvisteis desde el principio.", "Margarita y Alfonso", "Casa Blanca", "Calle del Puente 1, Ronda"],
    ["Cena clandestina n.º 4", "Seis sillas, cinco platos y un solo tema: todo ahumado.", "Teo", "La cocina de Teo", "Calle del Dique 58, 2.º, Gijón"],
  ],
  graduation: [
    ["¡Maya lo ha conseguido!", "Cinco años de enfermería y prácticas bien merecen una fiesta.", "La familia Ortega", "Bar La Linterna", "Plaza del Colegio 22, Murcia"],
    ["Comida de graduación de Bruno", "La toga se devuelve a la una y a y media nos sentamos a la mesa. Venid con hambre.", "Bruno", "La Ribera", "Paseo del Río 5, Salamanca"],
    ["Promoción de Diseño: última noche", "Desmontamos la exposición y subimos la música. Familias bienvenidas.", "Ana, Leo y Quique", "Aula 3", "Escuela de Arte, Cuenca"],
  ],
  event: [
    ["Cinefórum: Metrópolis", "El clásico de 1927 con piano en directo y, después, una caña y buena discusión.", "Cineclub de los jueves", "Cine Imperial", "Calle del Castillo 7, Burgos"],
    ["Cerámica para principiantes", "Dos horas, un torno para cada uno y un cuenco para llevar a casa.", "Taller Barro", "Taller Barro", "Calle de la Fragua 4, Talavera"],
    ["Charlas cortas, ciudades grandes", "Tres ponentes y diez minutos cada uno sobre calles hechas para la gente.", "Laboratorio Urbano", "Sala de lectura", "Paseo de la Biblioteca 15, Vitoria"],
  ],
  launch: [
    ["Timón abre su beta", "El planificador para barcos pequeños. Hay cincuenta invitaciones y esta es la tuya.", "El equipo de Timón", "Demo en directo y copas", "Muelle 9, Vigo"],
    ["«Marea baja», el nuevo single", "Escúchalo una semana antes que nadie, a todo volumen y con preguntas al final.", "Mara Fin", "El Sótano", "Calle del Norte 64, Madrid"],
    ["Inauguración: Ciudades de papel", "Cuarenta maquetas, una barra y la artista en la sala.", "Galería Nueve", "Galería Nueve", "Calle del Muelle 9, Barcelona"],
  ],
  letter: [
    ["Querida abuela:", "El domingo hice tu bizcocho de limón. Se hundió por el centro, como el tuyo, y no quedó ni una miga. El próximo te lo llevo en persona.", "Tu Elia"],
    ["Samu:", "Hace diez años me dejaste tu abrigo y perdí el tren. El mejor tren que he perdido. Feliz aniversario.", "Álex"],
    ["A quienes vivís aquí ahora:", "La puerta de atrás se atasca cuando llueve, al petirrojo le gustan las pasas y la mejor luz de la cocina es la de las ocho. Sed felices.", "La familia Herrera"],
  ],
};

const fr: Record<First, Three> = {
  birthday: [
    ["Véra fête ses 6 ans !", "Gâteau, château gonflable et un magicien qui cherche des assistants. Prévoyez des chaussettes.", "Véra, avec papa et maman", "Chiquipark", "14 rue du Moulin, Nantes"],
    ["Les 40 ans de Damien", "On dîne, puis on danse. Pas de cadeau : apportez votre meilleure anecdote sur lui.", "Pauline", "La Salle Cuivre", "8 quai du Canal, Toulouse"],
    ["Papi Jo a 80 ans", "Déjeuner en famille avec les albums photo. Chut, c’est une surprise !", "Rose et Colin", "L’Auberge du Noyer", "3 place de l’Église, Beaune"],
  ],
  wedding: [
    ["Lucie & Thomas", "Nous nous marions ! Cérémonie au jardin, puis dîner sous les arbres.", "Lucie et Thomas", "Domaine des Aulnes", "Chemin du Ruisseau, Amboise"],
    ["Hélène & Garance", "Une petite cérémonie face à la mer, un long déjeuner et un tout petit discours.", "Hélène et Garance", "La Maison du Port", "2 promenade du Phare, Cancale"],
    ["Amir & Sophie", "Tenue de soirée, orchestre de jazz et champagne à minuit. Gardez-nous une danse.", "Amir et Sophie", "Salons Astor", "40 rue Royale, Lyon"],
  ],
  party: [
    ["Fête d’été à la maison", "Le barbecue démarre à vingt heures. Apportez du frais et une chanson.", "Nell et Max", "Notre jardin", "27 rue du Verger, Angers"],
    ["On pend la crémaillère", "Le canapé n’est pas encore arrivé : il y a toute la place pour danser.", "Jonas", "5e étage, porte B", "91 rue de la Gare, Lille"],
    ["Halloween à l’imprimerie", "Venez déguisés. Le meilleur costume repart avec la citrouille.", "Iris", "L’Ancienne Imprimerie", "12 cour de la Fonderie, Strasbourg"],
  ],
  baby: [
    ["La baby shower d’Emma", "Goûter, jeux et paris sur le prénom. On pense à une fille, mais personne ne dit rien.", "Jeanne et Olivia", "Chez Jeanne", "6 allée des Ormes, Tours"],
    ["Noé arrive bientôt", "Venez chouchouter les futurs parents avant les nuits blanches.", "Tata Cathy", "Café de la Rose", "19 place du Marché, Colmar"],
    ["Brunch pour Sara et les jumeaux", "Tout en double, même les pancakes. La liste de naissance est au café.", "Maya", "La Serre", "1 allée du Jardin botanique, Montpellier"],
  ],
  dinner: [
    ["Dîner au jardin", "Des pâtes, nos tomates et le bon vin. Prenez un pull pour la fin de soirée.", "Claire et Édouard", "À la maison", "33 rue de la Vigne, Avignon"],
    ["Trente ans ensemble", "Un dîner d’anniversaire avec ceux qui étaient là au tout début.", "Marguerite et Alain", "Le Cerf blanc", "1 rue du Pont, Sarlat"],
    ["Table secrète n° 4", "Six couverts, cinq plats et un seul thème : le fumé.", "Théo", "La cuisine de Théo", "58 rue du Dock, Marseille"],
  ],
  graduation: [
    ["Maya est diplômée !", "Cinq ans d’études, une très bonne excuse pour faire la fête.", "La famille Osei", "Bar La Lanterne", "22 place du Collège, Rennes"],
    ["Le déjeuner de diplôme de Ben", "On rend la toge à treize heures, puis on passe à table. Venez affamés.", "Ben", "Au Bord de l’eau", "5 quai des Tanneurs, Strasbourg"],
    ["Promo Design : dernière nuit", "On démonte l’expo et on monte le son. Les familles sont les bienvenues.", "Ana, Léo et Kim", "Atelier 3", "École d’art, Saint-Étienne"],
  ],
  event: [
    ["Ciné-club : Metropolis", "Le classique de 1927 avec piano en direct, puis un verre et un bon débat.", "Le Ciné-club du jeudi", "Cinéma Le Royal", "7 rue du Château, Dijon"],
    ["Poterie pour débutants", "Deux heures, un tour chacun et un bol à rapporter. Tabliers fournis.", "L’Atelier Terre", "L’Atelier Terre", "4 rue de la Forge, Vallauris"],
    ["Petites conférences, grandes villes", "Trois intervenants, dix minutes chacun, sur des rues faites pour les gens.", "Labo Ville", "La Salle de lecture", "15 allée de la Bibliothèque, Grenoble"],
  ],
  launch: [
    ["Tiller ouvre sa bêta", "Le planificateur pour petits bateaux. Cinquante invitations, et voici la vôtre.", "L’équipe Tiller", "Démo en direct et apéro", "Quai 9, La Rochelle"],
    ["« Marée basse », le nouveau single", "À écouter une semaine avant tout le monde, très fort, puis place aux questions.", "Mara Fine", "Le Sous-sol", "64 rue du Nord, Paris"],
    ["Vernissage : Villes de papier", "Quarante maquettes, un bar et l’artiste dans la salle.", "Galerie Neuf", "Galerie Neuf", "9 quai des Arts, Bordeaux"],
  ],
  letter: [
    ["Chère Mamie,", "Dimanche, j’ai fait ton gâteau au citron. Il s’est affaissé au milieu, comme le tien, et il n’en est rien resté. Le prochain, je te l’apporte.", "Ton Élie"],
    ["Sam,", "Il y a dix ans, tu m’as prêté ton manteau et j’ai raté mon train. Le plus beau train que j’aie raté. Joyeux anniversaire à nous.", "Alex"],
    ["À ceux qui habitent ici maintenant,", "La porte du fond coince quand il pleut, le rouge-gorge aime les raisins secs et la cuisine est belle à huit heures. Soyez heureux.", "La famille Hébert"],
  ],
};

const pt: Record<First, Three> = {
  birthday: [
    ["A Vera faz 6 anos!", "Vai ter bolo, pula-pula e um mágico que precisa de ajudantes. Tragam meias.", "Vera, com a mamãe e o papai", "Chiquipark", "Rua do Moinho, 14, Campinas"],
    ["Os 40 do Daniel", "Primeiro o jantar, depois a pista. Sem presentes: traga sua melhor história com ele.", "Priscila", "Sala Cobre", "Rua do Canal, 8, Recife"],
    ["O vovô Zé faz 80", "Almoço com a família toda e os álbuns de fotos. É surpresa, não conte nada!", "Rute e Carlos", "Cantina da Nogueira", "Praça da Matriz, 3, Tiradentes"],
  ],
  wedding: [
    ["Lúcia & Tomás", "Vamos nos casar! Cerimônia no jardim e jantar debaixo das árvores.", "Lúcia e Tomás", "Fazenda Alameda", "Estrada do Riacho, km 2, Itu"],
    ["Helena & Graça", "Uma cerimônia pequena à beira-mar, um almoço longo e um discurso curtinho.", "Helena e Graça", "Casa do Porto", "Rua do Farol, 2, Paraty"],
    ["Amir & Sofia", "Traje de gala, banda de jazz e brigadeiro à meia-noite. Guarde uma dança para nós.", "Amir e Sofia", "Salão Astor", "Rua do Rei, 40, São Paulo"],
  ],
  party: [
    ["Festa de inverno lá em casa", "A fogueira acende às oito. Traga algo para beber e uma música para a lista.", "Nina e Max", "Nosso quintal", "Rua do Pomar, 27, Belo Horizonte"],
    ["Apê novo, primeira festa", "O sofá ainda não chegou, então sobra espaço para dançar.", "João", "Apto. 52", "Rua da Estação, 91, Curitiba"],
    ["Halloween na gráfica", "Venha de fantasia. A melhor leva a abóbora para casa.", "Íris", "Antiga Gráfica", "Pátio da Fundição, 12, Porto Alegre"],
  ],
  baby: [
    ["Chá de bebê da Ema", "Lanche, brincadeiras e bolão do nome. Achamos que é menina, mas ninguém conta.", "Júlia e Olívia", "Casa da Júlia", "Rua dos Ipês, 6, Goiânia"],
    ["O Noé está chegando", "Venha mimar os futuros papais antes das noites sem dormir.", "Tia Cátia", "Café da Rosa", "Praça do Mercado, 19, Florianópolis"],
    ["Brunch para a Sara e os gêmeos", "Tudo em dobro, até as panquecas. A lista de presentes está no café.", "Maia", "A Estufa", "Alameda do Jardim Botânico, 1, Curitiba"],
  ],
  dinner: [
    ["Jantar no jardim", "Massa, tomates da horta e o vinho bom. Traga um casaco para depois.", "Clara e Edu", "Nossa casa", "Rua da Videira, 33, Bento Gonçalves"],
    ["Trinta anos juntos", "Um jantar de aniversário de casamento com quem estava lá no começo.", "Margarida e Alan", "Casa Branca", "Rua da Ponte, 1, Ouro Preto"],
    ["Jantar secreto nº 4", "Seis lugares, cinco pratos e um só tema: tudo defumado.", "Téo", "Cozinha do Téo", "Rua do Cais, 58, Santos"],
  ],
  graduation: [
    ["A Maia se formou!", "Cinco anos de enfermagem e uma ótima desculpa para festejar.", "Família Osório", "Bar Lanterna", "Praça do Colégio, 22, Salvador"],
    ["Almoço de formatura do Beto", "A beca volta à uma, e o almoço sai logo depois. Venha com fome.", "Beto", "Beira-Rio", "Rua do Cais, 5, Belém"],
    ["Turma de Design: última noite", "A exposição sai da parede e o som sobe. Famílias são bem-vindas.", "Ana, Léo e Quico", "Ateliê 3", "Escola de Artes, Olinda"],
  ],
  event: [
    ["Cineclube: Metrópolis", "O clássico de 1927 com piano ao vivo e, depois, um chope e boa conversa.", "Cineclube das quintas", "Cine Imperial", "Rua do Castelo, 7, Niterói"],
    ["Cerâmica para iniciantes", "Duas horas, um torno para cada um e uma tigela para levar.", "Ateliê Barro", "Ateliê Barro", "Rua da Forja, 4, Cunha"],
    ["Conversas curtas, cidades grandes", "Três convidados, dez minutos cada, sobre ruas feitas para gente.", "Lab Cidade", "Sala de Leitura", "Passeio da Biblioteca, 15, Brasília"],
  ],
  launch: [
    ["O Timão abre o beta", "O planejador para barcos pequenos. São cinquenta convites, e este é o seu.", "Equipe Timão", "Demonstração ao vivo e drinques", "Píer 9, Santos"],
    ["“Maré Baixa”, o novo single", "Ouça uma semana antes de todo mundo, no volume máximo, e depois pergunte.", "Mara Fin", "O Porão", "Rua do Norte, 64, São Paulo"],
    ["Abertura: Cidades de papel", "Quarenta maquetes, um bar e a artista na sala.", "Galeria Nove", "Galeria Nove", "Rua do Cais, 9, Rio de Janeiro"],
  ],
  letter: [
    ["Querida vó,", "No domingo fiz o seu bolo de limão. Afundou no meio, igual ao seu, e não sobrou nada. O próximo eu levo pessoalmente.", "Sua Élia"],
    ["Sam,", "Há dez anos você me emprestou seu casaco e eu perdi o trem. O melhor trem que já perdi. Feliz aniversário para nós.", "Alex"],
    ["Para quem mora aqui agora,", "A porta dos fundos emperra quando chove, o sabiá gosta de mamão e a melhor luz da cozinha é a das oito. Sejam felizes.", "Família Ferreira"],
  ],
};

const it: Record<First, Three> = {
  birthday: [
    ["Vera compie 6 anni!", "Torta, gonfiabili e un mago in cerca di aiutanti. Portate i calzini.", "Vera, con mamma e papà", "Chiquipark", "Via del Mulino 14, Modena"],
    ["I 40 di Dario", "Prima si cena, poi si balla. Niente regali: porta la tua storia più bella con lui.", "Paola", "Sala Rame", "Via del Canale 8, Torino"],
    ["Nonno Beppe fa 80", "Pranzo con tutta la famiglia e gli album di foto. È una sorpresa, acqua in bocca!", "Rita e Corrado", "Trattoria del Noce", "Piazza della Chiesa 3, Lucca"],
  ],
  wedding: [
    ["Lucia & Tommaso", "Ci sposiamo! Cerimonia in giardino e cena sotto gli alberi.", "Lucia e Tommaso", "Tenuta degli Ontani", "Strada del Ruscello 2, Montepulciano"],
    ["Elena & Grazia", "Una cerimonia piccola davanti al mare, un pranzo lungo e un discorso brevissimo.", "Elena e Grazia", "La Casa del Porto", "Passeggiata del Faro 2, Camogli"],
    ["Amir & Sofia", "Abito da sera, orchestra jazz e spaghettata a mezzanotte. Teneteci un ballo.", "Amir e Sofia", "Salone Astoria", "Via del Re 40, Milano"],
  ],
  party: [
    ["Festa d’estate da noi", "La griglia si accende alle otto. Porta qualcosa di fresco e una canzone.", "Nella e Max", "Il nostro giardino", "Via del Frutteto 27, Bologna"],
    ["Casa nuova, prima festa", "Il divano non è ancora arrivato, quindi c’è un sacco di spazio per ballare.", "Gianni", "Interno 5", "Via della Stazione 91, Padova"],
    ["Halloween in tipografia", "Vieni in maschera. La più bella si porta a casa la zucca.", "Iris", "La Vecchia Tipografia", "Cortile della Fonderia 12, Genova"],
  ],
  baby: [
    ["Il baby shower di Emma", "Merenda, giochi e scommesse sul nome. Pensiamo sia femmina, ma nessuno parla.", "Giulia e Olivia", "Da Giulia", "Via degli Olmi 6, Verona"],
    ["Noè sta arrivando", "Vieni a coccolare i futuri genitori prima delle notti in bianco.", "Zia Caterina", "Caffè della Rosa", "Piazza del Mercato 19, Trento"],
    ["Brunch per Sara e i gemelli", "Tutto doppio, pancake compresi. La lista nascita è al caffè.", "Maia", "La Serra", "Viale dell’Orto Botanico 1, Padova"],
  ],
  dinner: [
    ["Cena in giardino", "Pasta, pomodori dell’orto e il vino buono. Porta una maglia per dopo.", "Chiara ed Edo", "Casa nostra", "Via della Vigna 33, Asti"],
    ["Trent’anni insieme", "Una cena di anniversario con chi c’era fin dall’inizio.", "Margherita e Aldo", "Il Cervo Bianco", "Via del Ponte 1, Bassano del Grappa"],
    ["Cena segreta n. 4", "Sei posti, cinque portate e un solo tema: l’affumicato.", "Teo", "La cucina di Teo", "Via del Molo 58, Trieste"],
  ],
  graduation: [
    ["Maia si è laureata!", "Cinque anni di esami e un’ottima scusa per fare festa. Chiamatela dottoressa.", "La famiglia Orsini", "Bar La Lanterna", "Piazza del Collegio 22, Pisa"],
    ["Il pranzo di laurea di Bruno", "Discussione a mezzogiorno, a tavola all’una e mezza. Venite affamati.", "Bruno", "Al Lungofiume", "Lungofiume 5, Pavia"],
    ["Corso di Design: ultima notte", "Smontiamo la mostra e alziamo il volume. Le famiglie sono benvenute.", "Anna, Leo e Kim", "Aula 3", "Scuola d’Arte, Urbino"],
  ],
  event: [
    ["Cineforum: Metropolis", "Il classico del 1927 con pianoforte dal vivo, poi una birra e due chiacchiere.", "Il Cineforum del giovedì", "Cinema Imperiale", "Via del Castello 7, Ferrara"],
    ["Ceramica per principianti", "Due ore, un tornio a testa e una ciotola da portare a casa.", "Bottega Terra", "Bottega Terra", "Via della Fucina 4, Faenza"],
    ["Piccoli discorsi, grandi città", "Tre relatori, dieci minuti ciascuno, su strade fatte per le persone.", "Laboratorio Città", "Sala di lettura", "Viale della Biblioteca 15, Bari"],
  ],
  launch: [
    ["Timone apre la beta", "Il planner per barche piccole. Cinquanta inviti, e questo è il tuo.", "Il team di Timone", "Demo dal vivo e aperitivo", "Molo 9, La Spezia"],
    ["«Bassa marea», il nuovo singolo", "Ascoltalo una settimana prima di tutti, a volume alto, poi spazio alle domande.", "Mara Fini", "Il Seminterrato", "Via del Nord 64, Roma"],
    ["Inaugurazione: Città di carta", "Quaranta modellini, un bar e l’artista in sala.", "Galleria Nove", "Galleria Nove", "Via del Molo 9, Napoli"],
  ],
  letter: [
    ["Cara nonna,", "Domenica ho fatto la tua torta al limone. Si è afflosciata al centro, come la tua, e non ne è rimasta una briciola. La prossima te la porto io.", "La tua Elia"],
    ["Sam,", "Dieci anni fa mi hai prestato il cappotto e ho perso il treno. Il treno più bello che abbia mai perso. Buon anniversario.", "Ale"],
    ["A chi abita qui adesso,", "La porta sul retro si blocca quando piove, al pettirosso piace l’uvetta e la luce migliore in cucina è quella delle otto. Siate felici.", "La famiglia Ferri"],
  ],
};

const de: Record<First, Three> = {
  birthday: [
    ["Vera wird 6!", "Es gibt Torte, eine Hüpfburg und einen Zauberer, der Hilfe braucht. Bitte Socken mitbringen.", "Vera mit Mama und Papa", "Chiquipark", "Mühlenweg 14, Kassel"],
    ["Daniel wird 40", "Erst essen wir, dann tanzen wir. Keine Geschenke, nur deine beste Geschichte über ihn.", "Petra", "Kupfersaal", "Kanalstraße 8, Leipzig"],
    ["Opa Jupp wird 80", "Mittagessen mit der ganzen Familie und den Fotoalben. Psst, es ist eine Überraschung!", "Ruth und Konrad", "Gasthof Zum Nussbaum", "Kirchplatz 3, Celle"],
  ],
  wedding: [
    ["Lucie & Tom", "Wir heiraten! Trauung im Garten, danach Abendessen unter den Bäumen.", "Lucie und Tom", "Gut Erlenhof", "Am Bach 2, Potsdam"],
    ["Hanna & Greta", "Eine kleine Trauung am Meer, ein langes Mittagessen und eine sehr kurze Rede.", "Hanna und Greta", "Haus am Hafen", "Leuchtturmweg 2, Warnemünde"],
    ["Amir & Sophie", "Abendgarderobe, Jazzband und Mitternachtssuppe. Haltet uns einen Tanz frei.", "Amir und Sophie", "Astoria-Saal", "Königstraße 40, Hamburg"],
  ],
  party: [
    ["Sommerfest bei uns", "Um acht brennt der Grill. Bring etwas Kaltes mit und ein Lied für die Playlist.", "Nele und Max", "Unser Garten", "Obstgartenweg 27, Freiburg"],
    ["Neue Wohnung, erste Party", "Das Sofa ist noch nicht da. Umso mehr Platz zum Tanzen.", "Jonas", "5. Stock links", "Bahnhofstraße 91, Köln"],
    ["Halloween in der Druckerei", "Komm verkleidet. Das beste Kostüm nimmt den Kürbis mit nach Hause.", "Iris", "Alte Druckerei", "Gießereihof 12, Berlin"],
  ],
  baby: [
    ["Babyparty für Emma", "Kuchen, Spiele und Namenswetten. Wir tippen auf ein Mädchen, aber niemand verrät etwas.", "Jule und Olivia", "Bei Jule", "Ulmenweg 6, Münster"],
    ["Noah ist unterwegs", "Kommt und verwöhnt die werdenden Eltern, bevor die schlaflosen Nächte anfangen.", "Tante Katrin", "Café Rose", "Marktplatz 19, Bamberg"],
    ["Brunch für Sara und die Zwillinge", "Alles doppelt, auch die Pfannkuchen. Die Wunschliste liegt im Café.", "Maja", "Das Gewächshaus", "Am Botanischen Garten 1, Jena"],
  ],
  dinner: [
    ["Abendessen im Garten", "Pasta, eigene Tomaten und der gute Wein. Pack einen Pulli für später ein.", "Clara und Edgar", "Bei uns", "Rebenstraße 33, Mainz"],
    ["Dreißig Jahre zusammen", "Ein Essen zum Hochzeitstag mit allen, die von Anfang an dabei waren.", "Margarete und Alwin", "Zum Weißen Hirsch", "Brückenstraße 1, Würzburg"],
    ["Supper Club Nr. 4", "Sechs Plätze, fünf Gänge und ein Thema: alles geräuchert.", "Theo", "Theos Küche", "Hafenstraße 58, Bremen"],
  ],
  graduation: [
    ["Maja hat es geschafft!", "Fünf Jahre Studium sind der beste Grund für ein Fest.", "Familie Ostermann", "Bar Laterne", "Kollegienplatz 22, Göttingen"],
    ["Bens Abschlussessen", "Um eins gibt es die Urkunde, um halb zwei das Essen. Bringt Hunger mit.", "Ben", "Am Ufer", "Uferstraße 5, Heidelberg"],
    ["Abschluss Design: letzte Nacht", "Die Ausstellung kommt runter, die Musik wird lauter. Familien sind willkommen.", "Anna, Leo und Kim", "Atelier 3", "Kunsthochschule, Halle"],
  ],
  event: [
    ["Filmclub: Metropolis", "Der Klassiker von 1927 mit Livepiano, danach ein Bier und eine gute Debatte.", "Der Donnerstags-Filmclub", "Lichtspielhaus", "Schlossstraße 7, Weimar"],
    ["Töpfern für Anfänger", "Zwei Stunden, eine Scheibe für jeden und eine Schale zum Mitnehmen.", "Werkstatt Ton", "Werkstatt Ton", "Schmiedegasse 4, Höhr-Grenzhausen"],
    ["Kurze Vorträge, große Städte", "Drei Gäste, je zehn Minuten, über Straßen für Menschen.", "Stadtlabor", "Der Lesesaal", "Bibliotheksweg 15, Dortmund"],
  ],
  launch: [
    ["Pinne startet die Beta", "Der Planer für kleine Boote. Fünfzig Einladungen, und das ist deine.", "Das Pinne-Team", "Live-Demo und Drinks", "Pier 9, Kiel"],
    ["„Ebbe“, die neue Single", "Hör sie eine Woche vor allen anderen, richtig laut und mit Fragen danach.", "Mara Finn", "Der Keller", "Nordstraße 64, Berlin"],
    ["Vernissage: Städte aus Papier", "Vierzig Modelle, eine Bar und die Künstlerin im Raum.", "Galerie Neun", "Galerie Neun", "Speicherstraße 9, Düsseldorf"],
  ],
  letter: [
    ["Liebe Oma,", "am Sonntag habe ich deinen Zitronenkuchen gebacken. In der Mitte ist er eingefallen, genau wie deiner, und kein Krümel blieb übrig. Den nächsten bringe ich dir selbst.", "Deine Elli"],
    ["Sam,", "vor zehn Jahren hast du mir deinen Mantel geliehen und ich habe meinen Zug verpasst. Den schönsten Zug meines Lebens. Alles Liebe zum Jahrestag.", "Alex"],
    ["An alle, die jetzt hier wohnen,", "die Hintertür klemmt bei Regen, das Rotkehlchen mag Rosinen und das beste Licht in der Küche ist um acht. Werdet glücklich hier.", "Familie Harms"],
  ],
};

const SAMPLES: Record<Lang, Record<First, Three>> = { en, es, fr, pt, it, de };

/** The next such day, at least two weeks away: a believable date to be invited to. */
function next([month, day, time]: When, now: Date) {
  for (let year = now.getUTCFullYear(); ; year++) {
    const d = new Date(Date.UTC(year, month - 1, day > 6 ? day : 8));
    if (day <= 6) d.setUTCDate(d.getUTCDate() + ((day - d.getUTCDay() + 7) % 7));
    if (d.getTime() - now.getTime() > 14 * 864e5) return `${d.toISOString().slice(0, 10)}T${time}`;
  }
}

/** When each of the later occasions would be. The ones that are letters, or have nowhere to go, aren't here. */
const LATER: Partial<Record<PagedKind, When>> = {
  meetup: [2, 4, "19:00"], hackathon: [10, 5, "18:00"], demoday: [6, 4, "18:00"], workshop: [3, 6, "10:30"], webinar: [2, 3, "18:00"],
  opening: [4, 5, "19:00"], booklaunch: [10, 4, "19:30"], housewarming: [5, 6, "18:00"], christmas: [12, 24, "20:00"], halloween: [10, 31, "21:00"],
  savethedate: [9, 19, ""], baptism: [5, 0, "11:00"], communion: [5, 6, "12:00"], quinceanera: [8, 6, "17:00"],
};

const put = (kind: PagedKind, i: number) => (type: Block["type"], patch: object) => ({ ...newBlock(type), id: `${kind}-${i}-${type}`, ...patch }) as Block;

/** The one example of an occasion whose page brings its own, in any style: people read it as it would arrive. */
function ownExample(kind: PagedKind, lang: Lang, style: StyleId, now: Date): Card | null {
  const page = fullPage(lang, kind);
  if (!page) return null;
  const [title, text, sign, place, address] = page.example;
  const at = LATER[kind], letter = !at, add = put(kind, 0);
  const fill = (s: string) => s.replaceAll("{name}", NAME[lang]);
  return {
    v: 1, lang, kind, style, seal: OCCASION[kind].seal, sealShape: "scallop",
    blocks: [
      add("heading", { text: fill(title), size: letter ? "md" : "xl" }),
      add("text", { text: fill(text), align: letter ? "left" : "center" }),
      ...(at ? [add("date", { start: next(at, now).replace(/T$/, ""), interactive: false }), ...(place ? [add("place", { name: place, address: address ?? "", interactive: false })] : [])] : []),
      add("signature", { text: sign }),
    ],
  };
}
/** Who the examples are addressed to: what a guest sees is a name, never a {name}. */
export const NAME: Record<Lang, string> = { en: "Robin", es: "Álex", fr: "Camille", pt: "Duda", it: "Andrea", de: "Kim" };

/** One example as a letter. Nothing in it can be tapped: it's there to be read. */
export function sampleCard(kind: PagedKind, lang: Lang, i: 0 | 1 | 2 = 0, now = new Date()): Card {
  const own = ownExample(kind, lang, OCCASION[kind].styles[i], now);
  if (own) return own;
  const k = kind as First;
  const [title, text, sign, place, address] = SAMPLES[lang][k][i];
  const add = put(kind, i);
  return {
    v: 1, lang, kind, style: OCCASION[kind].styles[i], seal: OCCASION[kind].seal, sealShape: "scallop",
    blocks: [
      add("heading", { text: title, size: k === "letter" ? "md" : "xl" }),
      add("text", { text, align: k === "letter" ? "left" : "center" }),
      ...(k === "letter" ? [] : [
        add("date", { start: next(WHEN[k][i], now), interactive: false }),
        add("place", { name: place, address, interactive: false }),
      ]),
      add("signature", { text: sign }),
    ],
  };
}

export const samples = (kind: PagedKind, lang: Lang) => ([0, 1, 2] as const).map((i) => sampleCard(kind, lang, i));

/** An example in each style: the occasion with a page that the style suits best, spread so neighbours differ. */
export function styleSamples(lang: Lang): { style: StyleId; card: Card; kinds: Kind[] }[] {
  const used = new Map<string, number>();
  return STYLE_IDS.map((style) => {
    const kinds = pagedIn(lang).map((k) => ({ k, at: OCCASION[k].styles.indexOf(style) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.k);
    const pool = kinds.length ? kinds : pagedIn(lang).slice(0, 4);
    const options = pool.flatMap((k) => (fullPage(lang, k) ? [0] : [0, 1, 2]).map((i) => ({ k, i: i as 0 | 1 | 2 })));
    const pick = options.reduce((a, b) => ((used.get(`${b.k}${b.i}`) ?? 0) < (used.get(`${a.k}${a.i}`) ?? 0) ? b : a));
    used.set(`${pick.k}${pick.i}`, (used.get(`${pick.k}${pick.i}`) ?? 0) + 1);
    return { style, card: { ...sampleCard(pick.k, lang, pick.i), style }, kinds: kinds.length ? kinds.slice(0, 3) : KINDS.filter((k) => OCCASION[k].styles.includes(style)).slice(0, 3) };
  });
}
