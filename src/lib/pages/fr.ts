import type { Pages } from "./types";

export const fr: Pages = {
  event: {
    words: [
      "Nous vous invitons à [événement]. Ouverture des portes à 19 h, début à 19 h 30 précises, et un verre ensuite. Dites-nous si vous venez : on compte les chaises.",
      "{name}, une place vous attend à [événement]. Le programme est juste en dessous. Si vous ne pouvez pas venir, dites non et nous la donnerons à quelqu’un d’autre.",
      "Un soir, trois voix, dix minutes chacune. [Événement], le [jour], à [lieu]. Venez avec quelqu’un à qui ça plairait.",
    ],
    qa: [
      ["Combien de temps à l’avance envoyer une invitation à un événement ?", "Deux à trois semaines pour une soirée, six à huit si l’on vient de loin. Renvoyez le même lien deux jours avant : il montre toujours la dernière version."],
      ["Puis-je contrôler les entrées ?", "Ajoutez un bloc QR vers votre liste ou votre billetterie, et chacun le présente sur son téléphone. Magic Envelope ne vend pas de billets et ne les scanne pas."],
    ],
  },
  launch: {
    words: [
      "{name}, vous êtes sur la liste. [Produit] ouvre le [jour], et ce lien marche avant tous les autres.",
      "Deux ans, quatre prototypes et une équipe très patiente. [Produit] est prêt, et nous voulons que vous soyez parmi les premiers à l’essayer.",
      "Sortie vendredi. Pour vous, c’est jeudi. [Lien]",
    ],
    qa: [
      ["Comment rendre une invitation de lancement vraiment exclusive ?", "Invitez par le nom. Chaque enveloppe est adressée à une personne, elle se lit donc comme une place sur la liste et non comme un envoi en masse. Un compte à rebours et un seul lien font le reste."],
      ["Faut-il indiquer le prix ?", "En général, non. Dites ce que c’est, quand ça ouvre et ce que gagnent les premiers. Le prix a sa place sur la page du lien."],
    ],
  },
  letter: {
    words: [
      "J’ai recommencé cette lettre quatre fois. Voici la version sans les blagues.",
      "Je ne t’écris pas parce qu’il s’est passé quelque chose. Je t’écris parce qu’il ne s’est rien passé, et que je pense à toi quand même.",
      "Quand tu liras ceci, je serai dans le train. Voilà ce que je n’ai pas su te dire sur le pas de la porte.",
    ],
    qa: [
      ["Quelle longueur pour une lettre ?", "Celle qu’il lui faut. Il n’y a pas de limite ici, et une demi-page sincère vaut mieux que trois pages polies."],
      ["Puis-je envoyer la même lettre à plusieurs personnes ?", "Oui. Écrivez {name} à la place du prénom et ajoutez vos proches : chacun reçoit sa lettre, avec son nom sur l’enveloppe."],
    ],
  },
  party: {
    words: [
      "Fête chez moi samedi, de 21 h jusqu’à ce que les voisins se plaignent. Apporte à boire et une chanson sur laquelle personne ne reste assis.",
      "Aucune raison, aucun discours, aucun cadeau. Juste le [jour], à [lieu], et tous les gens que j’aime dans la même pièce.",
      "{name}, tu dis qu’on ne fait jamais rien. Le [jour] à 21 h, chez moi. Tu n’as plus d’excuse.",
    ],
    qa: [
      ["Que doit dire une invitation à une fête ?", "L’heure, l’adresse, ce qu’il faut apporter et si l’on peut venir accompagné. Le reste est décoratif, et le décor compte aussi."],
      ["Les invités voient-ils qui vient ?", "Non. Chacun voit sa réponse et vous voyez celles de tout le monde. Pour partager la liste, dites-le dans le groupe."],
    ],
  },
  birthday: {
    words: [
      "[Prénom] fête ses [âge] ans ! Gâteau à 16 h, jeux jusqu’à 18 h et un sachet de bonbons pour la route.",
      "Samedi, j’ai [âge] ans et je refuse de les fêter en solo. On dîne à 20 h 30. Ta présence est le cadeau.",
      "Chut. C’est une surprise. Sois à [lieu] à 20 h, pas à 20 h 10, et ne te gare pas devant.",
    ],
    qa: [
      ["Comment écrire une invitation à un anniversaire surprise ?", "Mettez le mot surprise dès la première ligne, donnez rendez-vous une demi-heure avant et dites à qui écrire. Avec des liens personnels, personne ne la transfère par erreur au mauvais groupe."],
      ["Combien de temps dure un anniversaire d’enfant ?", "Jusqu’à sept ans, deux heures suffisent, de 15 h à 17 h par exemple. Indiquez l’heure de fin : c’est ce que les parents cherchent d’abord."],
    ],
  },
  wedding: {
    words: [
      "Avec leurs familles, [prénom] et [prénom] ont la joie de vous inviter à leur mariage. La cérémonie est à 16 h, et le vin d’honneur suit dans le jardin.",
      "{name}, après neuf ans, deux villes et un chat très têtu, nous nous marions. Nous serions heureux de vous avoir près de nous.",
      "Nous serons peu nombreux, cette invitation ne vaut donc que pour vous. Merci de répondre avant le [date], pour le plan de table.",
    ],
    qa: [
      ["Quand envoyer les faire-part de mariage ?", "Trois à quatre mois avant, et dès que possible pour un week-end de mai ou de juillet. Si la date est fixée longtemps à l’avance, envoyez d’abord un save the date."],
      ["Comment inviter certains au vin d’honneur et d’autres au dîner ?", "Faites deux versions : dupliquez le faire-part, retirez le dîner du programme et répartissez la liste. Personne ne découvre une soirée à laquelle il n’est pas convié."],
    ],
  },
  dinner: {
    words: [
      "Dîner à la maison vendredi. Beaucoup à manger, peu de chaises : dis-nous si tu viens.",
      "{name}, j’ai enfin réussi [plat]. Il me faut des témoins. Le [jour] à 20 h.",
      "Six personnes, une grande table, les téléphones dans l’entrée. Dis-moi s’il y a des choses que tu ne manges pas.",
    ],
    qa: [
      ["Comment demander les allergies dans une invitation ?", "Une ligne suffit : « dis-moi s’il y a des choses que tu ne manges pas ». Avec votre WhatsApp ou votre e-mail dans la réponse, on dit oui et on vous écrit dans la foulée."],
      ["Faut-il annoncer le menu ?", "S’il donne envie de venir, oui : le programme sert très bien aux plats. Si c’est une surprise, promettez seulement que personne ne repartira avec la faim."],
    ],
  },
  graduation: {
    words: [
      "Quatre ans, un mémoire et plus de cafés que je n’en avouerai. J’ai mon diplôme. Viens m’aider à y croire.",
      "{name}, tu m’as écouté râler avant chaque examen. Cette fête, tu l’as méritée aussi.",
      "[Prénom] a réussi. Retrouvons-nous après la cérémonie pour déjeuner, avec un toast très fier.",
    ],
    qa: [
      ["Cérémonie et fête : une ou deux invitations ?", "Une seule, avec les deux horaires au programme et une ligne qui précise ce qui est réservé à la famille. Si l’amphithéâtre a peu de places, faites-en deux."],
      ["Et pour une soutenance de thèse ?", "Indiquez la salle, l’heure de la soutenance et celle du pot. Beaucoup ne viendront qu’au second, autant leur donner la bonne heure."],
    ],
  },
  baby: {
    words: [
      "Quelqu’un de tout petit est en route. Fêtons ça tant que ses parents dorment encore.",
      "{name}, viens à la baby shower de [prénom]. Du thé, du gâteau et aucun jeu gênant, promis.",
      "Plus que quelques semaines. Viens fêter [prénom] avant que le bébé ne décide de l’horaire.",
    ],
    qa: [
      ["Qui organise une baby shower ?", "Un proche : une amie, un frère, des collègues. Signez du nom de qui organise, pour que l’on sache à qui écrire sans déranger les parents."],
      ["À quel moment la faire ?", "Entre un et deux mois avant le terme. Certaines familles préfèrent attendre la naissance : la même invitation devient alors une présentation du bébé, en changeant le texte."],
    ],
  },

  meetup: {
    title: "Invitation meetup gratuite en ligne", h1: "Invitations de meetup",
    intro: "Une invitation de meetup a une seule mission : faire entrer quelqu’un qui ne connaît personne. Dites à qui il s’adresse, de quoi parlent les talks et ce qui se passe dans la demi-heure d’après.",
    example: ["{name}, rendez-vous à Équipe de nuit nº 12", "Deux talks sur des bases de données qui nous ont réveillés à 3 h du matin, des pizzas au milieu et le temps de parler à sa voisine ou à son voisin.", "L’Équipe de nuit", "Atelier Neuf", "9 rue des Tanneurs, Lyon"],
    words: [
      "Deux talks de quinze minutes, puis des pizzas. Première fois ? Cherche la personne au badge rouge.",
      "{name}, tu avais dit que tu viendrais au prochain. C’est le prochain. Le [jour] à 19 h, à [lieu].",
      "Pas de pitch, pas de recrutement sur scène. Juste des gens qui travaillent sur [sujet].",
    ],
    qa: [
      ["Qu’est-ce qu’une bonne invitation de meetup ?", "Le titre des talks, leur durée et si l’on peut venir en débutant. On se décide là-dessus, pas sur la salle."],
      ["Combien de personnes disent oui sans venir ?", "Pour un événement gratuit, souvent un tiers ou plus. Demandez une réponse ici, renvoyez le lien la veille et sortez des chaises pour les deux tiers des oui."],
      ["Puis-je la réutiliser chaque mois ?", "Dupliquez celle du mois dernier, changez la date et les talks, puis partagez le nouveau lien. L’ancien continue d’afficher l’ancienne édition."],
    ],
  },
  hackathon: {
    title: "Invitation hackathon gratuite en ligne", h1: "Invitations de hackathon",
    intro: "On ne s’inscrit pas à un hackathon pour l’affiche. On s’inscrit parce que les règles sont claires, que le week-end est organisé et qu’on sait où dormir. Mettez tout cela derrière un seul lien.",
    example: ["48 heures pour réparer le bus", "Un jeu de données ouvert, douze équipes et un jury qui prend le bus. Viens en équipe ou trouves-en une au petit-déjeuner.", "Labo Rue Ouverte", "L’Ancien Dépôt", "40 rue du Garage, Lille"],
    words: [
      "Un week-end, un problème, aucune diapo avant dimanche. Viens sans équipe, tu en auras une à 10 h.",
      "{name}, il nous manque quelqu’un qui dessine. Pas qui code : qui dessine. Le [jour], à [lieu], petit-déjeuner compris.",
      "Apporte ton ordinateur, un chargeur et un oreiller. On fournit le wifi, les prises, le café et des gens qui connaissent l’API.",
    ],
    qa: [
      ["Que mettre dans une invitation de hackathon ?", "Le début et la fin, la taille des équipes, à qui appartient ce qui est créé, les prix et si l’on peut dormir sur place. Le programme contient tout le week-end."],
      ["Comment attirer aussi des designers ?", "Dites-le dès la première ligne, avec le talent qui manque. « Nos équipes cherchent des gens qui dessinent » marche mieux que « tous profils bienvenus »."],
      ["Chaque équipe peut-elle avoir son invitation ?", "Oui. Ajoutez les équipes comme invités : chacune reçoit son lien et répond une seule fois."],
    ],
  },
  demoday: {
    title: "Invitation demo day gratuite en ligne", h1: "Invitations de demo day",
    intro: "Les investisseurs en reçoivent dix par semaine. Ils ouvrent celles qui portent leur nom, disent qui présente et se répondent sans remplir de formulaire.",
    example: ["{name}, sept start-up en une heure", "Sept équipes, cinq minutes chacune, et rien qui ne soit déjà entre les mains de quelqu’un. Un verre avec les fondateurs ensuite.", "Accélérateur du Port", "La Halle aux Grains", "1 quai Vieux, Nantes"],
    words: [
      "Huit démos. Aucune diapo sur la taille du marché. Le [jour] à 18 h, à [lieu].",
      "{name}, la troisième équipe construit ce dont vous parliez en mars. Une place vous attend devant.",
      "Venez pour les démos, restez pour les questions qu’on ne pose pas en visio.",
    ],
    qa: [
      ["Comment inviter des investisseurs à un demo day ?", "Par leur nom, trois semaines avant, avec la liste des start-up et une ligne pour chacune. Ajoutez-les comme invités : chacun reçoit une enveloppe à son nom."],
      ["Combien de temps doit-il durer ?", "Moins d’une heure et demie de démos. Donnez l’ordre de passage au programme : qui n’a qu’une demi-heure saura laquelle choisir."],
      ["Peut-on le suivre à distance ?", "Oui, avec un bloc lien vers la diffusion. Faites une deuxième invitation pour le public à distance, et personne ne se trompera de porte."],
    ],
  },
  workshop: {
    title: "Invitation atelier gratuite en ligne", h1: "Invitations d’atelier",
    intro: "On s’inscrit à un atelier quand on s’imagine repartir avec quelque chose. Montrez l’objet, dites à quel niveau il s’adresse et ce qu’il faut apporter.",
    example: ["Relie ton propre carnet", "Trois heures, une aiguille, du fil ciré et un carnet qui reste ouvert à plat. Aucune expérience de couture nécessaire.", "Inès, de Chambre Papier", "Chambre Papier", "22 rue des Gantiers, Grenoble"],
    words: [
      "Tu arrives avec une idée, tu repars avec [objet]. Le matériel est sur la table. Viens avec des habits qui ne craignent rien.",
      "Huit places, parce qu’il y a huit chaises. Réponds oui et l’une d’elles est à toi.",
      "{name}, pour celui-ci, inutile de savoir quoi que ce soit. Les vingt premières minutes sont là pour ça.",
    ],
    qa: [
      ["Comment préciser ce qu’il faut apporter ?", "Sur une ligne à part, ou en première étape du programme. Noyé dans un paragraphe, deux personnes l’oublieront."],
      ["Comment gérer un nombre de places limité ?", "Annoncez-le dans le texte et suivez les réponses, qui s’affichent à côté de chaque nom. Une fois complet, changez le texte : les liens déjà envoyés le montrent."],
      ["L’atelier peut-il être payant ?", "Oui, ailleurs : ajoutez un lien vers votre page de paiement. Magic Envelope n’encaisse rien et ne prend aucune commission."],
    ],
  },
  webinar: {
    title: "Invitation webinaire gratuite en ligne", h1: "Invitations de webinaire",
    intro: "Un webinaire est en concurrence avec tout ce qui s’affiche sur le même écran. Promettez une seule chose utile, donnez l’heure et placez le lien là où le pouce le trouve.",
    example: ["Lire un bilan en 40 minutes", "En direct, avec un vrai bilan sous les yeux. Questions dans le chat dès la première minute.", "Nora Vasseur", "En ligne", "Le lien est dans l’invitation"],
    words: [
      "Quarante minutes, un sujet, caméras éteintes. Vous repartirez en sachant [compétence].",
      "{name}, voici la session que vous aviez demandée la dernière fois. Mercredi, 18 h à Paris, 12 h à Montréal.",
      "Si vous n’avez que dix minutes, prenez les dix premières.",
    ],
    qa: [
      ["Comment indiquer le fuseau horaire ?", "Dans le texte, avec les villes : « 18 h Paris, 12 h Montréal ». La date de l’invitation est à l’heure locale de qui organise."],
      ["Où mettre le lien de connexion ?", "Dans un bloc lien sous la date : Zoom, Meet ou YouTube. S’il change, mettez l’invitation à jour et tout le monde a le bon."],
      ["Quand envoyer un rappel ?", "La veille et une heure avant. Renvoyez le même lien : il s’ouvre sur le bouton dont on a besoin."],
    ],
  },
  opening: {
    title: "Invitation inauguration gratuite en ligne", h1: "Invitations d’inauguration",
    intro: "Un lieu n’ouvre qu’une fois. Avant de lever le rideau pour tout le quartier, envoyez une enveloppe à leur nom à ceux qui ont aidé, aux voisins et aux premiers clients, avec une heure rien que pour eux.",
    example: ["Le four est allumé", "Nous ouvrons samedi. Vendredi, il n’y a que vous, les premiers pains et un verre de quelque chose de frais.", "Marthe et Joël", "Boulangerie La Mie", "5 cours de la Gare, Annecy"],
    words: [
      "La peinture est sèche et la caisse fonctionne. Venez voir avant tout le monde.",
      "{name}, vous avez monté des cartons dans cet escalier. C’est vous qui coupez le ruban. Le [jour] à 19 h.",
      "Nous ouvrons samedi à 10 h. Vendredi à 19 h, nous ouvrons rien que pour vous.",
    ],
    qa: [
      ["Qui inviter à une inauguration ?", "Les voisins, les fournisseurs, ceux qui ont prêté main-forte et quelques clients du quartier. Ce sont eux qui reviennent un mardi."],
      ["Avant ou après la vraie ouverture ?", "La veille au soir est idéale. Vos invités découvrent les lieux au calme, vous voyez ce qui manque et le premier jour a déjà son histoire."],
      ["Inauguration ou crémaillère ?", "L’inauguration est pour un commerce, un atelier ou un bureau. Pour un logement, c’est une pendaison de crémaillère, qui a son propre modèle."],
    ],
  },
  booklaunch: {
    title: "Invitation lancement de livre gratuite", h1: "Invitations pour un lancement de livre",
    intro: "Un lancement de livre, c’est une lecture, une file d’attente et un verre. Mettez la couverture en haut, dites qui mène la conversation et si l’on peut acheter le livre sur place.",
    example: ["« La Chambre de sel » est en librairie", "Une courte lecture, une conversation plus longue avec Thomas Arnaud et un stylo qui marche.", "Hélène Marchand", "Librairie La Digitale", "18 Grande Rue, Dijon"],
    words: [
      "J’ai mis six ans à l’écrire. Il vous faudra une soirée pour savoir pourquoi. Le [jour], à [librairie].",
      "{name}, vous êtes dans les remerciements. Venez chercher la page.",
      "Dix minutes de lecture, promis. Puis du vin, et je signe tout ce qu’on me tend.",
    ],
    qa: [
      ["Que mettre sur l’invitation ?", "La couverture, le titre, qui vous accompagne, la librairie et l’heure. Ajoutez une phrase du livre : elle en dit plus qu’un résumé."],
      ["Faut-il acheter le livre pour venir ?", "Dites-le clairement. « Exemplaires sur place, 18 € » lève le doute, « venez même si vous l’avez déjà lu » aussi."],
      ["Et les lecteurs des autres villes ?", "Faites-leur une deuxième invitation, avec un lien vers la diffusion ou pour commander un exemplaire dédicacé."],
    ],
  },
  loveletter: {
    title: "Écrire une lettre d’amour en ligne, gratuit", h1: "Écrire une lettre d’amour",
    intro: "Elle n’a pas besoin de rimer. Il lui faut une chose que vous êtes deux à savoir, une chose que vous n’avez jamais dite, et son nom sur l’enveloppe.",
    example: ["À qui me vole la couette,", "J’ai compté : onze ans, quatre appartements et une dispute à propos de la carte où tu avais raison. Je referais tout, la carte comprise.", "J’ai froid, mais je t’aime"],
    words: [
      "Je n’ai pas de grande raison de t’écrire. Tu dormais, la lumière était de ton côté du lit, et j’ai pensé : c’est ça.",
      "J’ai commencé à t’aimer un mardi tout à fait ordinaire. Je ne t’ai jamais dit lequel.",
      "Si je te le dis mal à voix haute, c’est que tu me regardes et que j’oublie les mots.",
    ],
    qa: [
      ["Comment commencer une lettre d’amour ?", "Par un moment, pas par une déclaration. « Tu te souviens du bus, sous la pluie ? » va plus loin que « mon grand amour », et ne peut s’adresser qu’à une personne."],
      ["Comment la terminer ?", "Dites ce que vous voulez pour la suite, même tout petit : « à ce soir huit heures », « garde-la ». Puis signez du nom qu’il n’y a que cette personne à utiliser."],
      ["Est-elle privée ?", "Le lien n’apparaît nulle part et nous demandons aux moteurs de recherche de l’ignorer, mais qui l’a peut l’ouvrir. Pour la conserver, téléchargez-la et imprimez-la."],
    ],
  },
  thanks: {
    title: "Lettre de remerciement gratuite en ligne", h1: "Lettres de remerciement",
    intro: "La plupart des mots de remerciement parlent d’un objet. Ceux que l’on garde racontent ce qu’il a changé. Écrivez-en un, mettez {name} à la place du prénom, et chacun reçoit le sien.",
    example: ["Merci, {name}", "Pour les chaises, pour l’heure en plus et pour n’avoir rien dit du gâteau. Cette journée a été ce qu’elle a été parce que tu y étais.", "Claire et Hugo"],
    words: [
      "Merci pour ta présence. Et merci d’avoir tenu jusqu’à la dernière chaise empilée : ça, il n’y a que nous qui l’ayons vu.",
      "[Le cadeau] sert déjà. On pense à toi chaque fois qu’il fait ce bruit.",
      "Tu as dit que ce n’était rien. Pour moi, ce n’était pas rien.",
    ],
    qa: [
      ["Quand envoyer un remerciement ?", "Dans les deux semaines après une fête, jusqu’à trois mois après un mariage. En retard vaut toujours mieux que jamais, et sans s’excuser."],
      ["Comment remercier beaucoup de monde sans copier-coller ?", "Écrivez une lettre avec {name}, ajoutez la liste, et chacun ouvre une enveloppe à son nom. Pour les cinq qui le méritent le plus, faites-en une à part."],
      ["Et pour un cadeau en argent ou une cagnotte ?", "Dites ce qu’il va devenir. « C’est déjà la première nuit de notre voyage » remercie sans citer de somme."],
    ],
  },
  futureself: {
    title: "Lettre à mon moi du futur, gratuite", h1: "Une lettre à ton moi du futur",
    intro: "Écris ce qui t’inquiète aujourd’hui, à quoi ressemble un mercredi banal et ce que tu espères voir changer. Magic Envelope ne garde pas la lettre jusqu’à une date : tu l’ouvres quand tu veux, alors note le jour sur l’enveloppe et le lien dans ton agenda.",
    example: ["Cher moi de quarante ans,", "Aujourd’hui, l’appel de lundi me fait peur. Toi, tu sais déjà comment il s’est passé. J’espère que tu nages toujours, et que tu t’es réconcilié avec maman.", "Toi, à trente ans"],
    words: [
      "Aujourd’hui, trois choses m’inquiètent. Je parie que tu ne te souviens que d’une.",
      "Ne ris pas de ce que je voulais. Je ne savais pas ce que tu sais.",
      "Si ça n’a pas marché, j’espère qu’au moins ça fait une bonne histoire.",
    ],
    qa: [
      ["Peut-elle être envoyée à une date précise ?", "Pas toute seule. La lettre existe dès que tu l’enregistres. Mets le lien dans ton agenda au jour voulu, ou écris « À ouvrir en 2036 » sur l’enveloppe et imprime-la."],
      ["De quoi parler ?", "De détails ordinaires : ton loyer, avec qui tu as déjeuné, la chanson qui ne te quitte pas. Dans dix ans, ils surprennent plus que les résolutions."],
      ["Toute une classe peut-elle le faire ?", "Oui. Chaque élève écrit la sienne et garde le lien ou une copie imprimée, sans compte ni adresse e-mail."],
    ],
  },
  ask: {
    title: "Veux-tu être mon témoin ? Lettres de demande", h1: "Lettres « veux-tu être… ? »",
    intro: "Témoin, demoiselle d’honneur, marraine, parrain : on ne pose cette question qu’une fois. Posez-la dans une enveloppe à son nom, et laissez la réponse se faire au même endroit.",
    example: ["{name}, j’ai une question", "Tu m’as tenu les cheveux à Lisbonne et la main à l’hôpital. Tu tiens le bouquet pendant que je dis oui ?", "Sarah"],
    words: [
      "Je peux faire ça sans beaucoup de choses. Pas sans toi. Veux-tu être mon témoin ?",
      "On a choisi un prénom, un berceau et une marraine. Deux d’entre eux ne le savent pas encore. Tu veux bien en être une ?",
      "Le poste n’est pas payé, les horaires sont longs et la robe est verte. Tu veux être ma demoiselle d’honneur ?",
    ],
    qa: [
      ["Comment demander à quelqu’un d’être son témoin ?", "Avant d’annoncer la date, une personne à la fois, avec une raison qui ne va qu’à elle. Ajoutez vos proches comme invités, écrivez {name}, et chacun ouvre la sienne."],
      ["Comment demander à quelqu’un d’être parrain ou marraine ?", "Dites ce que vous espérez : quelqu’un à la cérémonie, ou quelqu’un à appeler à deux heures du matin quand l’enfant aura quinze ans. Le oui est plus facile, et plus vrai."],
      ["Et si la réponse est non ?", "Laissez la porte ouverte. On peut aussi répondre « peut-être » ou « non », et « quoi que tu répondes, je te veux là » met l’amitié avant le rôle."],
    ],
  },
  housewarming: {
    title: "Invitation pendaison de crémaillère gratuite", h1: "Invitations de pendaison de crémaillère",
    intro: "Une nouvelle adresse, la moitié des cartons fermés et tout le monde qui veut visiter. L’invitation sert aussi à enregistrer où vous habitez : mettez-y le plan.",
    example: ["Attention aux cartons", "Nous avons une table, neuf verres et vue sur le canal. Les chaises arrivent. Venez quand même.", "Léna et Amir", "Troisième gauche, enfin", "27 quai du Canal, Strasbourg"],
    words: [
      "Nous avons déménagé. Le canapé, non. Apporte de quoi t’asseoir et viens voir.",
      "{name}, voici la nouvelle adresse. La sonnette ne marche pas : frappe, ou crie.",
      "Passe quand tu veux entre 17 h et 22 h. Visite guidée toutes les heures, durée : quatre minutes.",
    ],
    qa: [
      ["Quand faire sa crémaillère ?", "Trois à six semaines après l’emménagement : la cuisine marche et les murs nus ont encore une excuse."],
      ["Que répondre à « j’apporte quoi ? »", "Répondez-y dans l’invitation, avant la question. Le bloc cadeaux est fait pour ça : « une plante increvable » aide plus que « rien, juste toi »."],
      ["Comment expliquer l’accès ?", "Le bloc lieu donne à chacun un plan et l’itinéraire. Gardez le texte pour ce qu’un plan ignore : le digicode, l’étage, le chien."],
    ],
  },
  christmas: {
    title: "Invitation repas de Noël gratuite en ligne", h1: "Invitations de Noël",
    intro: "En décembre, tout le monde a trois dîners le même soir. C’est l’invitation arrivée la première, avec une heure et qui apporte la bûche, qui l’emporte.",
    example: ["Réveillon chez tante Jo", "Les belles assiettes sont sorties. On mange à 20 h, les enfants font leur spectacle à 22 h et personne ne reprend la route.", "Tante Jo", "La maison jaune", "6 chemin du Verger, Colmar"],
    words: [
      "Il y a une chaise à ton nom. Vraiment : les enfants ont fait les étiquettes.",
      "{name}, le repas de fin d’année est le 18. Aucun discours de plus de deux minutes.",
      "Père Noël secret, 15 € maximum, rien qui fasse du bruit. On mange à 20 h 30.",
    ],
    qa: [
      ["Quand envoyer l’invitation au repas de fin d’année ?", "À la mi-novembre pour une entreprise, fin novembre pour la famille. Les jeudis et vendredis de décembre partent en premier."],
      ["Comment organiser qui apporte quoi ?", "Servez-vous du programme comme d’une liste : huîtres, Paul ; bûche, Jo. Tout le monde voit la même, sans nouveau message quand elle change."],
      ["Peut-on l’utiliser pour le Nouvel An ?", "Oui : changez la date et le titre, et ajoutez un compte à rebours qui finit à minuit."],
    ],
  },
  halloween: {
    title: "Invitation Halloween gratuite en ligne", h1: "Invitations d’Halloween",
    intro: "Une invitation d’Halloween doit inquiéter un peu et être très claire sur deux points : le déguisement est-il obligatoire, et à quelle heure vient-on chercher les enfants.",
    example: ["Entrez. La porte est déjà ouverte.", "Déguisement obligatoire. Qui vient en civil descend d’abord à la cave.", "Ceux d’en haut", "Le numéro 13", "13 ruelle du Corbeau, Carcassonne"],
    words: [
      "La dernière personne à partir l’an dernier n’est toujours pas partie. Viens la chercher.",
      "{name}, elle sait où tu habites. Nous, on n’a que ton numéro. Le [jour] à 21 h.",
      "De 17 h à 19 h, bonbons et petits fantômes. À partir de 21 h, ceux qui n’ont pas peur du noir.",
    ],
    qa: [
      ["Comment donner un thème aux déguisements ?", "Avec le bloc tenue et quelques photos. « Films d’horreur d’avant 1990 » donne des idées. « Venez déguisés » donne onze sorcières."],
      ["Une seule fête pour petits et grands ?", "Deux horaires sur la même invitation vont très bien, comme dans le troisième texte. Si la soirée fait vraiment peur, faites-en une autre."],
      ["Quels styles pour Halloween ?", "Nuit d’effroi a le ciel et la lune, Gothique les lettres d’église et Cinéma le rideau rouge, pour une soirée films."],
    ],
  },
  savethedate: {
    title: "Save the date gratuit en ligne", h1: "Save the date",
    intro: "Un save the date dit trois choses : qui, quand et à peu près où. Le reste attend le faire-part. Envoyez-le dès que la date est sûre, pas un jour avant.",
    example: ["Gardez le 19 septembre", "Nous nous marions à Cassis. Le vrai faire-part suivra. D’ici là, ne réservez rien.", "Béa et Charles", "Au bord de l’eau", "Cassis, Bouches-du-Rhône"],
    words: [
      "Réservez la date : [date], à [ville]. Le faire-part suivra. Les discours aussi, hélas.",
      "{name}, avant de poser tes congés : [date]. On se marie et tu viens.",
      "Nous avons une date, un lieu et aucune idée pour les fleurs. Notez-le.",
    ],
    qa: [
      ["Combien de temps à l’avance l’envoyer ?", "Six à huit mois, et jusqu’à un an à l’étranger ou sur un pont de mai. À moins de quatre mois, passez directement au faire-part."],
      ["Faut-il inviter tous ceux qui le reçoivent ?", "Oui. C’est une promesse : envoyez-le seulement à ceux qui sont sûrs d’être sur la liste."],
      ["Peut-il devenir le faire-part ?", "Oui. Ajoutez au même les horaires, le plan et la réponse, puis touchez Mettre à jour : le lien que chacun a gardé ouvre alors le faire-part complet, avec la même liste."],
    ],
  },
  baptism: {
    title: "Faire-part de baptême gratuit en ligne", h1: "Invitations de baptême",
    intro: "Un baptême, c’est deux lieux et deux heures : l’église, où un retard se remarque, et le déjeuner, où il passe. Mettez les deux au programme et nommez le parrain et la marraine.",
    example: ["Le baptême d’Olivia", "À 11 h devant les fonts, à 13 h à table. Anne et Guillaume sont ses parrain et marraine, et elle n’a rien promis.", "Catherine et Jacques", "Église Saint-Martin", "Place Saint-Martin, Beaune"],
    words: [
      "Le [jour], nous baptisons [prénom], et nous voulons près de nous ceux qui vont le voir grandir.",
      "La cérémonie est à 11 h, et elle est courte. Le déjeuner est à 13 h, et il ne l’est pas.",
      "{name}, tu as été parmi les premiers à tenir [prénom]. Viens le voir se faire mouiller.",
    ],
    qa: [
      ["Au nom de qui écrire ?", "Des parents, ou du bébé si cela vous amuse : « Je m’appelle Olivia et on me baptise ». Nommer parrain et marraine est une attention, eux ne peuvent pas le faire."],
      ["Comment inviter seulement au déjeuner ?", "Faites deux invitations. En dupliquer une prend une minute, et personne ne lit une partie qui ne le concerne pas."],
      ["Et pour accompagner les dragées ?", "Téléchargez l’invitation en image et imprimez-la en petit : la date, l’église et le prénom y sont déjà."],
    ],
  },
  communion: {
    title: "Invitation communion gratuite en ligne", h1: "Invitations de communion",
    intro: "La communion est la première fête qu’un enfant prépare vraiment avec vous. Laissez-lui le choix de la couleur et du titre, gardez l’église, le repas et les horaires.",
    example: ["Ma première communion", "Je connais tous les chants et je n’ai le trac que pour le deuxième. Après, il y a un déjeuner et un château gonflable.", "Grâce", "Église de la Sainte-Famille", "2 rue de l’Abbaye, Vannes"],
    words: [
      "Je fais ma première communion et je veux que tu sois sur la photo. Je t’embrasse, [prénom].",
      "[Prénom] fait sa première communion le [jour]. La messe est à 10 h 30, et le déjeuner à 13 h, à [lieu].",
      "{name}, mamie fait le gâteau et papa le discours. Viens pour le gâteau.",
    ],
    qa: [
      ["Quand envoyer les invitations de communion ?", "Environ deux mois avant. En mai et en juin, les ponts et les autres communions remplissent vite les week-ends."],
      ["Que dire des cadeaux ?", "Une piste dans le bloc cadeaux : une idée, une liste ou « ta présence suffit ». C’est la première question que se posent les invités."],
      ["Communion et profession de foi, même invitation ?", "Le modèle convient aux deux : changez le titre. Pour une profession de foi, l’adolescent préférera sans doute écrire le texte lui-même."],
    ],
  },
};
