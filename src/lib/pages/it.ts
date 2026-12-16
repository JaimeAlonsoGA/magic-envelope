import type { Pages } from "./types";

export const it: Pages = {
  event: {
    words: [
      "Ti invitiamo a [evento]. Porte aperte alle 19, si comincia alle 19:30 in punto e dopo si beve qualcosa. Dicci se vieni, che contiamo le sedie.",
      "{name}, ti teniamo un posto a [evento]. Il programma è qui sotto. Se non puoi, rispondi di no e lo diamo a qualcun altro.",
      "Una sera, tre voci, dieci minuti a testa. [Evento], il [giorno], a [luogo]. Porta qualcuno a cui piacerebbe.",
    ],
    qa: [
      ["Con quanto anticipo si manda l’invito a un evento?", "Due o tre settimane per una serata, sei o otto se c’è chi deve viaggiare. Due giorni prima rimanda lo stesso link: mostra sempre l’ultima versione."],
      ["Posso controllare gli ingressi?", "Aggiungi un blocco QR che porta alla tua lista o ai biglietti, e ognuno lo mostra dal telefono. Magic Envelope non vende biglietti e non li scansiona."],
    ],
  },
  launch: {
    words: [
      "{name}, sei in lista. [Prodotto] apre il [giorno], e questo link funziona prima di quello di tutti gli altri.",
      "Due anni, quattro prototipi e una squadra molto paziente. [Prodotto] è pronto, e vogliamo che tu sia tra le prime persone a provarlo.",
      "Esce venerdì. Per te, giovedì. [Link]",
    ],
    qa: [
      ["Come faccio a rendere esclusivo un invito a un lancio?", "Invita per nome. Ogni busta è indirizzata a una persona, quindi sembra un posto in lista e non un invio di massa. Al resto pensano un conto alla rovescia e un solo link."],
      ["Metto il prezzo nell’invito?", "Quasi mai. Di’ che cos’è, quando apre e che cosa ci guadagna chi arriva presto. Il prezzo sta nella pagina del link."],
    ],
  },
  letter: {
    words: [
      "Ho cominciato questa lettera quattro volte. Questa è la versione senza battute.",
      "Non ti scrivo perché è successo qualcosa. Ti scrivo perché non è successo niente, e volevo che sapessi che ti penso lo stesso.",
      "Quando leggerai queste righe sarò sul treno. Ecco quello che non ho saputo dirti sulla porta.",
    ],
    qa: [
      ["Quanto deve essere lunga una lettera?", "Quanto le serve. Qui non c’è limite, e mezza pagina sincera vale più di tre educate."],
      ["Posso mandare la stessa lettera a più persone?", "Sì. Scrivi {name} dove va il nome e aggiungi le persone: ognuna riceve la sua, con il nome sulla busta."],
    ],
  },
  party: {
    words: [
      "Festa da me sabato, dalle 21 finché non protesta il vicino. Porta da bere e una canzone che non lascia seduto nessuno.",
      "Nessun motivo, nessun discorso, nessun regalo. Solo il [giorno], a [luogo], e tutte le persone che mi piacciono nella stessa stanza.",
      "{name}, dici che non facciamo mai niente. Il [giorno] alle 21, da me. Adesso ti tocca venire.",
    ],
    qa: [
      ["Che cosa deve dire un invito a una festa?", "L’ora, l’indirizzo, che cosa portare e se si può venire con qualcuno. Il resto è decorazione, e anche quella conta."],
      ["Gli ospiti vedono chi altro viene?", "No. Ognuno vede la sua risposta e tu vedi quelle di tutti. Se vuoi dirlo, scrivilo nel gruppo."],
    ],
  },
  birthday: {
    words: [
      "[Nome] compie [età] anni! Torta alle 16:30, giochi fino alle 18:30 e un sacchetto di caramelle per il viaggio.",
      "Sabato compio [età] anni e mi rifiuto di farlo in solitaria. Si cena alle 20:30. Il regalo è la tua compagnia.",
      "Shh. È una sorpresa. Fatti trovare a [luogo] alle 20, non alle 20:10, e non parcheggiare davanti.",
    ],
    qa: [
      ["Come si scrive l’invito a una festa a sorpresa?", "Metti la parola sorpresa nella prima riga, dai appuntamento mezz’ora prima e di’ a chi scrivere al posto di chi festeggia. Con i link personali nessuno lo inoltra al gruppo sbagliato."],
      ["E per un diciottesimo?", "Oltre al luogo, scrivi l’ora del taglio della torta e fino a quando si resta: i genitori che accompagnano cercano proprio quello. Il dress code ha il suo blocco."],
    ],
  },
  wedding: {
    words: [
      "[Nome] e [nome] annunciano il loro matrimonio. La cerimonia è alle 16:30, e dopo vi aspettiamo a cena sotto gli alberi.",
      "{name}, dopo nove anni, due città e un gatto molto testardo, ci sposiamo. Ti vogliamo con noi.",
      "Saremo in pochi, quindi questo invito è solo per te. È gradita conferma entro il [data], così pensiamo ai tavoli.",
    ],
    qa: [
      ["Che differenza c’è tra partecipazione e invito?", "La partecipazione annuncia la cerimonia, l’invito apre anche il ricevimento. Qui puoi fare due versioni: duplica la prima, aggiungi la cena al programma e mandala solo a chi è a tavola."],
      ["Quando si mandano le partecipazioni?", "Circa tre mesi prima, di più se la data cade in agosto o in un ponte. La richiesta di conferma ha una scadenza, che si vede accanto ai pulsanti."],
    ],
  },
  dinner: {
    words: [
      "Venerdì si cena da noi. C’è tanto da mangiare e poche sedie, quindi dicci se vieni.",
      "{name}, finalmente mi riesce [piatto]. Mi servono testimoni. Il [giorno] alle 20:30.",
      "Sei persone, un tavolo lungo e i telefoni all’ingresso. Dimmi se c’è qualcosa che non mangi.",
    ],
    qa: [
      ["Come chiedo di allergie e intolleranze?", "Con una riga: «dimmi se c’è qualcosa che non mangi». Se metti WhatsApp o l’e-mail nella risposta, possono dire di sì e scriverti subito."],
      ["Scrivo il menù?", "Se è il motivo per venire, sì: usa il programma per le portate. Se è una sorpresa, prometti solo che nessuno andrà via con la fame."],
    ],
  },
  graduation: {
    words: [
      "Quattro anni, una tesi e più caffè di quanti ne confesserò. La laurea è arrivata. Vieni ad aiutarmi a crederci.",
      "{name}, hai ascoltato le mie lamentele prima di ogni esame. Questa festa te la sei guadagnata anche tu.",
      "[Nome] ce l’ha fatta. Dopo la proclamazione si pranza insieme, con un brindisi pieno d’orgoglio.",
    ],
    qa: [
      ["Discussione e festa: un invito o due?", "Uno solo, con le due ore nel programma. Scrivi l’aula e aggiungi che l’orario della discussione può slittare: succede quasi sempre."],
      ["Come do un tema alla festa di laurea?", "Con il colore della facoltà: scegli uno stile vicino, cambia l’accento e mostra la corona d’alloro nella foto. Il blocco del dress code fa il resto."],
    ],
  },
  baby: {
    words: [
      "Sta arrivando qualcuno di molto piccolo. Festeggiamo finché i genitori dormono ancora.",
      "{name}, vieni al baby shower di [nome]. Merenda, torta e nessun gioco imbarazzante, promesso.",
      "Manca poco. Vieni a festeggiare [nome] prima che sia il bebè a decidere l’orario.",
    ],
    qa: [
      ["Chi organizza un baby shower?", "Una persona vicina: un’amica, un fratello, i colleghi. Firma con il nome di chi organizza, così si sa a chi scrivere e i genitori non devono fare nulla."],
      ["Quando si fa?", "Uno o due mesi prima della data prevista. In molte famiglie italiane si preferisce aspettare la nascita: con un altro testo, lo stesso invito presenta il bebè."],
    ],
  },

  meetup: {
    title: "Inviti per meetup gratis online", h1: "Inviti per meetup",
    intro: "L’invito a un meetup ha un solo compito: far entrare chi non conosce nessuno. Di’ per chi è, di che cosa parlano gli interventi e che cosa succede nella mezz’ora dopo.",
    example: ["{name}, ci vediamo a Turno di notte #12", "Due interventi su database che ci hanno svegliato alle 3 di notte, pizza in mezzo e il tempo di conoscere chi hai accanto.", "Quelli di Turno di notte", "Spazio Nove", "Via dei Conciatori 9, Torino"],
    words: [
      "Due interventi da quindici minuti, poi pizza. È la tua prima volta? Cerca la persona con il cordino rosso.",
      "{name}, avevi promesso di venire al prossimo. È questo. Il [giorno] alle 19, a [luogo].",
      "Niente pitch, niente selezione dal palco. Solo persone che lavorano su [tema].",
    ],
    qa: [
      ["Che cosa rende buono l’invito a un meetup?", "I titoli degli interventi, quanto durano e se chi comincia adesso può seguirli. Si decide su quello, non sul posto."],
      ["Quanti dicono di sì e poi non vengono?", "Agli eventi gratuiti spesso un terzo o più. Chiedi la risposta qui, rimanda il link il giorno prima e prepara sedie per due terzi dei sì."],
      ["Posso riusarlo ogni mese?", "Duplica quello del mese scorso, cambia data e interventi e condividi il link nuovo. Il vecchio continua a mostrare la vecchia serata."],
    ],
  },
  hackathon: {
    title: "Inviti per hackathon gratis online", h1: "Inviti per hackathon",
    intro: "Nessuno si iscrive a un hackathon per la locandina. Ci si iscrive perché le regole sono chiare, il fine settimana è organizzato e si sa dove dormire. Metti tutto in un link.",
    example: ["48 ore per aggiustare il bus", "Dati aperti, dodici squadre e una giuria che va al lavoro in autobus. Vieni con una squadra o trovala a colazione.", "Laboratorio Strada Aperta", "Il Vecchio Deposito", "Via del Deposito 40, Bologna"],
    words: [
      "Un fine settimana, un problema e nessuna slide fino a domenica. Vieni senza squadra: alle 10 ce l’avrai.",
      "{name}, ci manca qualcuno che sappia disegnare. Non programmare: disegnare. Il [giorno], a [luogo], colazione compresa.",
      "Porta il portatile, il caricatore e un cuscino. Noi mettiamo wifi, prese, caffè e chi conosce l’API.",
    ],
    qa: [
      ["Che cosa scrivo nell’invito a un hackathon?", "Inizio e fine, quanti per squadra, di chi è ciò che si costruisce, i premi e se si può restare la notte. Nel programma ci sta tutto il fine settimana."],
      ["Come faccio venire anche chi fa design?", "Dillo nella prima riga, con la capacità che manca. «Cerchiamo chi sa disegnare» funziona meglio di «tutti i profili sono benvenuti»."],
      ["Ogni squadra può avere il suo invito?", "Sì. Aggiungi le squadre come ospiti: ognuna riceve il suo link e risponde una volta sola."],
    ],
  },
  demoday: {
    title: "Inviti per demo day gratis online", h1: "Inviti per un demo day",
    intro: "Chi investe ne riceve dieci a settimana. Apre quelli con il suo nome, che dicono chi presenta e a cui si risponde senza compilare moduli.",
    example: ["{name}, sette startup in un’ora", "Sette squadre, cinque minuti a testa e niente che non sia già in mano a qualcuno. Dopo, un bicchiere con chi le ha fondate.", "Acceleratore del Porto", "Magazzino 1", "Molo Vecchio 1, Genova"],
    words: [
      "Otto demo. Nessuna slide sulla dimensione del mercato. Il [giorno] alle 18, a [luogo].",
      "{name}, la terza squadra costruisce proprio quello di cui scrivevi a marzo. Ti teniamo un posto davanti.",
      "Vieni per le demo, resta per le domande che non si fanno in videochiamata.",
    ],
    qa: [
      ["Come invito degli investitori a un demo day?", "Per nome, tre settimane prima, con l’elenco delle startup e una riga per ciascuna. Aggiungili come ospiti: ognuno riceve una busta con il suo nome."],
      ["Quanto deve durare?", "Meno di un’ora e mezza di demo. Metti l’ordine delle squadre nel programma, così chi ha solo mezz’ora sa quale scegliere."],
      ["Si può seguire a distanza?", "Sì, con un link alla diretta. Fai un secondo invito per chi guarda da casa e nessuno si presenterà alla porta sbagliata."],
    ],
  },
  workshop: {
    title: "Inviti per workshop e laboratori gratis", h1: "Inviti per laboratori",
    intro: "Ci si iscrive a un laboratorio quando ci si immagina tornare a casa con qualcosa. Mostra l’oggetto, di’ il livello e che cosa bisogna portare.",
    example: ["Rilega il tuo quaderno", "Tre ore, un ago, filo cerato e un quaderno che resta aperto da solo. Non serve aver mai cucito.", "Ines, di Stanza Carta", "Stanza Carta", "Via dei Guantai 22, Napoli"],
    words: [
      "Arrivi con un’idea e te ne vai con [oggetto]. Il materiale è sul tavolo. Vestiti con qualcosa che si può sporcare.",
      "Otto posti, perché ci sono otto sedie. Di’ di sì e una è tua.",
      "{name}, per questo non devi sapere niente. I primi venti minuti servono a quello.",
    ],
    qa: [
      ["Come dico che cosa portare?", "In una riga a parte o come prima voce del programma. Nascosto in un paragrafo, due persone lo dimenticheranno."],
      ["Come gestisco i posti limitati?", "Scrivi il numero nel testo e segui le risposte, che arrivano accanto a ogni nome. Quando è pieno, cambia il testo: chi ha già il link lo vede."],
      ["Posso farlo pagare?", "Sì, altrove: aggiungi un link alla tua pagina di pagamento. Magic Envelope non incassa e non trattiene nulla."],
    ],
  },
  webinar: {
    title: "Inviti per webinar gratis online", h1: "Inviti per webinar",
    intro: "Un webinar compete con tutto quello che c’è sullo stesso schermo. Prometti una sola cosa utile, scrivi l’ora e metti il link dove arriva il pollice.",
    example: ["Leggere un bilancio in 40 minuti", "In diretta, con un bilancio vero davanti. Domande in chat dal primo minuto.", "Nora Vitali", "Online", "Il link è nell’invito"],
    words: [
      "Quaranta minuti, un argomento, telecamere spente. Alla fine saprai [competenza].",
      "{name}, è la sessione che avevi chiesto l’ultima volta. Mercoledì alle 18, ora italiana.",
      "Se puoi restare solo dieci minuti, fai che siano i primi dieci.",
    ],
    qa: [
      ["Come indico il fuso orario?", "Nel testo, con le città: «18:00 Roma, 17:00 Londra». La data dell’invito è nell’ora locale di chi organizza."],
      ["Dove va il link per collegarsi?", "In un blocco link sotto la data. Va bene Zoom, Meet o YouTube e, se cambia, aggiorni l’invito e tutti hanno quello nuovo."],
      ["Quando mando il promemoria?", "Il giorno prima e un’ora prima. Manda lo stesso link: si apre con il pulsante che serve."],
    ],
  },
  opening: {
    title: "Inviti per inaugurazioni gratis online", h1: "Inviti per un’inaugurazione",
    intro: "Un locale apre una volta sola. Prima di alzare la serranda per tutto il quartiere, manda una busta con il nome a chi ha aiutato, ai vicini e ai primi clienti, con un’ora solo per loro.",
    example: ["Il forno è acceso", "Apriamo sabato. Venerdì ci sei tu, il primo pane e un bicchiere di qualcosa di fresco.", "Marta e Gioele", "Panificio Mollica", "Viale della Stazione 5, Trento"],
    words: [
      "La vernice è asciutta e la cassa funziona. Vieni a vederlo prima di tutti.",
      "{name}, hai portato scatoloni su per questa scala. Il nastro lo tagli tu. Il [giorno] alle 19.",
      "Apriamo sabato alle 10. Se vieni venerdì alle 19, apriamo solo per te.",
    ],
    qa: [
      ["Chi invito a un’inaugurazione?", "I vicini, i fornitori, chi ha dato una mano e qualche cliente che abita vicino. Sono quelli che tornano di martedì."],
      ["Prima o dopo l’apertura al pubblico?", "La sera prima. Gli ospiti vedono tutto con calma, tu scopri che cosa manca e il primo giorno c’è già qualcosa da raccontare."],
      ["Posso offrire uno sconto a chi viene?", "Sì: nel testo o con un QR che porta all’offerta. Lo vede chiunque abbia il link, quindi i codici a uso singolo dalli a ciascuno."],
    ],
  },
  booklaunch: {
    title: "Inviti per la presentazione di un libro", h1: "Inviti per presentare un libro",
    intro: "Una presentazione è una lettura, una fila per la firma e un bicchiere di vino. Metti la copertina in alto, di’ chi dialoga con l’autore e se il libro si compra lì.",
    example: ["«La stanza del sale» è in libreria", "Una lettura breve, una conversazione più lunga con Tommaso Arri e una penna che scrive.", "Elena Marini", "Libreria Digitale Purpurea", "Via Maggiore 18, Mantova"],
    words: [
      "Ci ho messo sei anni a scriverlo. A te basterà una sera per sapere perché. Il [giorno], alla [libreria].",
      "{name}, sei nei ringraziamenti. Vieni a cercare la pagina.",
      "Dieci minuti di lettura, promesso. Poi vino, e firmo tutto quello che mi metti davanti.",
    ],
    qa: [
      ["Che cosa si scrive nell’invito?", "La copertina, il titolo, chi dialoga con l’autore, la libreria e l’ora. Aggiungi una frase del libro: dice più di una sinossi."],
      ["Bisogna comprare il libro?", "Dillo, qualunque sia la risposta. «Copie in sala a 18 €» toglie il dubbio, e anche «vieni anche se l’hai già letto»."],
      ["E chi legge da altre città?", "Fai un secondo invito per loro, con il link alla diretta o per ordinare una copia firmata."],
    ],
  },
  loveletter: {
    title: "Scrivere una lettera d’amore online, gratis", h1: "Scrivi una lettera d’amore",
    intro: "Non deve fare rima. Le serve una cosa che sapete solo voi due, una che non hai mai detto e il suo nome sulla busta.",
    example: ["A chi mi ruba la coperta,", "Ho fatto i conti: undici anni, quattro case e un litigio per la cartina in cui avevi ragione tu. Rifarei tutto, cartina compresa.", "Al freddo, ma con te"],
    words: [
      "Non ho un gran motivo per scriverti. Dormivi, la luce era dalla tua parte del letto e ho pensato: è questo.",
      "Ho cominciato ad amarti un martedì qualunque. Non ti ho mai detto quale.",
      "Se a voce te lo dico male, è perché mi guardi e mi dimentico le parole.",
    ],
    qa: [
      ["Come si comincia una lettera d’amore?", "Con un momento, non con una dichiarazione. «Ti ricordi l’autobus, sotto la pioggia?» arriva più lontano di «amore della mia vita», e vale per una persona sola."],
      ["E come si finisce?", "Di’ che cosa vuoi che succeda adesso, anche se è piccolo: «ci vediamo alle otto», «tienila». Poi firma con il nome che usa solo quella persona."],
      ["È privata?", "Il link non compare da nessuna parte e chiediamo ai motori di ricerca di ignorarlo, ma chi ce l’ha può aprirla. Per conservarla, scaricala e stampala."],
    ],
  },
  thanks: {
    title: "Lettere di ringraziamento gratis online", h1: "Lettere di ringraziamento",
    intro: "Quasi tutti i biglietti ringraziano per una cosa. Quelli che si conservano raccontano che cosa ha cambiato. Scrivilo una volta, metti {name} al posto del nome e ognuno riceve il suo.",
    example: ["Grazie, {name}", "Per le sedie, per l’ora in più e per non aver detto niente della torta. La giornata è stata quello che è stata perché c’eri tu.", "Chiara e Ugo"],
    words: [
      "Grazie per la tua presenza. E per aver resistito fino all’ultima sedia impilata: quello l’abbiamo visto solo noi.",
      "[Il regalo] è già in uso. Ti pensiamo ogni volta che fa quel rumore.",
      "Hai detto che non era niente. Per me era tantissimo.",
    ],
    qa: [
      ["Quando si manda un ringraziamento?", "Entro due settimane da una festa, fino a tre mesi dopo un matrimonio. Tardi è sempre meglio che mai, e non servono scuse."],
      ["Come ringrazio tante persone senza copiare e incollare?", "Scrivi una lettera con {name}, aggiungi la lista e ognuno apre una busta con il suo nome. Alle cinque che lo meritano di più, scrivine una a parte."],
      ["E per la busta con i soldi?", "Racconta che cosa diventerà. «È già la prima notte del nostro viaggio» ringrazia senza nominare la cifra."],
    ],
  },
  futureself: {
    title: "Lettera al me stesso del futuro, gratis", h1: "Una lettera al te del futuro",
    intro: "Scrivi che cosa ti preoccupa oggi, com’è un mercoledì qualunque e che cosa speri sia cambiato. Magic Envelope non trattiene la lettera fino a una data: la apri quando vuoi, quindi scrivi il giorno sulla busta e metti il link in calendario.",
    example: ["Caro me di quarant’anni,", "Oggi ho paura della telefonata di lunedì. Tu sai già com’è andata. Spero che nuoti ancora e che tu abbia fatto pace con la mamma.", "Tu, a trent’anni"],
    words: [
      "Oggi mi preoccupano tre cose. Scommetto che te ne ricordi una sola.",
      "Non ridere di quello che volevo. Io non sapevo quello che sai tu.",
      "Se non è andata bene, spero che almeno adesso sia una bella storia.",
    ],
    qa: [
      ["Può arrivare in una data precisa?", "Da sola no. La lettera esiste da quando la salvi. Metti il link in calendario nel giorno in cui vuoi aprirla, o scrivi «Da aprire nel 2036» sulla busta e stampala."],
      ["Di che cosa scrivo?", "Di dettagli comuni: quanto paghi d’affitto, con chi hai pranzato, la canzone che hai in testa. Tra dieci anni sorprendono più dei propositi."],
      ["Può farlo una classe intera?", "Sì. Ogni studente scrive la sua e conserva il link o una copia stampata, senza account né e-mail."],
    ],
  },
  ask: {
    title: "Vuoi essere la mia testimone? Lettere", h1: "Lettere «vuoi essere…?»",
    intro: "Testimone, damigella, madrina, padrino: è una domanda che si fa una volta sola. Falla in una busta con il suo nome e lascia che risponda lì.",
    example: ["{name}, ho una domanda", "Mi hai tenuto i capelli a Lisbona e la mano in ospedale. Mi tieni il bouquet mentre dico di sì?", "Sara"],
    words: [
      "Posso farlo senza tante cose. Senza di te no. Vuoi farmi da testimone?",
      "Abbiamo scelto un nome, una culla e una madrina. Due di loro non lo sanno ancora. Vuoi essere tu una delle due?",
      "Il lavoro non è pagato, l’orario è lungo e il vestito è verde. Vuoi essere la mia damigella?",
    ],
    qa: [
      ["Come chiedo a qualcuno di farmi da testimone?", "Prima di annunciare la data, una persona alla volta, con un motivo che vale solo per lei. Aggiungi gli amici come ospiti, scrivi {name} e ognuno apre la sua."],
      ["Come chiedo di fare da madrina o padrino?", "Di’ che cosa speri: qualcuno alla cerimonia o qualcuno da chiamare alle due di notte quando avrà quindici anni. Il sì è più facile, e più vero."],
      ["E se dice di no?", "Lascia spazio. Può rispondere anche «forse» o «no», e «qualunque cosa tu risponda, ti voglio lì» mette l’amicizia prima del ruolo."],
    ],
  },
  housewarming: {
    title: "Inviti per inaugurare casa gratis online", h1: "Inviti per l’inaugurazione di casa",
    intro: "Indirizzo nuovo, metà degli scatoloni chiusi e tutti che chiedono quando possono vederla. L’invito serve anche a salvare dove abiti, quindi mettici la mappa.",
    example: ["Attenti agli scatoloni", "Abbiamo un tavolo, nove bicchieri e la vista sul canale. Le sedie stanno arrivando. Venite lo stesso.", "Lena e Amir", "Terzo piano, finalmente", "Fondamenta del Canale 27, Chioggia"],
    words: [
      "Abbiamo traslocato. Il divano no. Porta qualcosa su cui sederti e vieni a vedere.",
      "{name}, questo è l’indirizzo nuovo. Il campanello non funziona: bussa, o urla.",
      "Passa quando vuoi tra le 17 e le 22. C’è una visita guidata ogni ora e dura quattro minuti.",
    ],
    qa: [
      ["Quanto aspettare dopo il trasloco?", "Da tre a sei settimane: la cucina funziona e le pareti vuote hanno ancora una scusa."],
      ["Che cosa rispondo a «che cosa porto»?", "Rispondi nell’invito, prima che lo chiedano. Il blocco regali serve a questo: «una pianta che non muore» aiuta più di «niente, basti tu»."],
      ["Come spiego la strada?", "Il blocco luogo dà a ognuno mappa e indicazioni. Lascia al testo quello che la mappa non sa: il citofono, la scala, il cane."],
    ],
  },
  christmas: {
    title: "Inviti per la cena di Natale gratis online", h1: "Inviti di Natale",
    intro: "A dicembre tutti hanno tre cene la stessa sera. Vince l’invito che arriva per primo, con l’ora e con chi porta il panettone.",
    example: ["Vigilia dalla zia Pina", "I piatti buoni sono già fuori. Si mangia alle 20, alle 22 recitano i bambini e nessuno torna in macchina.", "Zia Pina", "La casa gialla", "Vicolo dell’Orto 6, Arezzo"],
    words: [
      "C’è una sedia con il tuo nome. Davvero: i bambini hanno fatto i segnaposto.",
      "{name}, la cena aziendale è il 18. Nessun discorso oltre i due minuti.",
      "Regalo segreto, massimo 15 €, niente che faccia rumore. Si cena alle 20:30, poi tombola.",
    ],
    qa: [
      ["Quando si manda l’invito alla cena aziendale?", "A metà novembre. I giovedì e i venerdì di dicembre sono i primi a riempirsi, in agenda e al ristorante."],
      ["Come organizzo chi porta che cosa?", "Usa il programma come lista: antipasti, Pino; panettone, Pina. Tutti vedono la stessa e, se cambia, non serve un altro messaggio."],
      ["Va bene anche per la Befana o Capodanno?", "Sì: cambia data e titolo. Per Capodanno aggiungi un conto alla rovescia che finisce a mezzanotte."],
    ],
  },
  halloween: {
    title: "Inviti di Halloween gratis online", h1: "Inviti di Halloween",
    intro: "Un invito di Halloween deve inquietare un po’ ed essere chiarissimo su due cose: se il costume è obbligatorio e a che ora si vengono a prendere i bambini.",
    example: ["Entra. La porta è già aperta.", "Costume obbligatorio. Chi viene in borghese scende per primo in cantina.", "Quelli del piano di sopra", "Il numero 13", "Vicolo del Corvo 13, Triora"],
    words: [
      "L’ultima persona ad andarsene l’anno scorso non se n’è ancora andata. Vieni a cercarla.",
      "{name}, sa dove abiti. Noi abbiamo solo il tuo numero. Il [giorno] alle 21.",
      "Dalle 17 alle 19, dolcetti e piccoli fantasmi. Dalle 21, chi non ha paura del buio.",
    ],
    qa: [
      ["Come propongo un tema per i costumi?", "Con il blocco dress code e qualche foto. «Film horror prima del 1990» dà idee. «Venite in costume» dà undici streghe."],
      ["Una festa sola per bambini e adulti?", "Due orari nello stesso invito vanno bene, come nel terzo testo. Se la serata fa paura davvero, fanne un altro."],
      ["Quali stili vanno bene per Halloween?", "Notte da brividi ha il cielo e la luna, Gotico le lettere da chiesa antica e Cinema il sipario rosso, per una serata di film."],
    ],
  },
  savethedate: {
    title: "Save the date digitale gratis", h1: "Save the date",
    intro: "Un save the date dice tre cose: chi, quando e più o meno dove. Il resto aspetta la partecipazione. Mandalo appena la data è sicura, e non un giorno prima.",
    example: ["Tenete libero il 19 settembre", "Ci sposiamo a Polignano. La partecipazione vera arriverà. Per ora, non prenotate niente.", "Bea e Carlo", "Vicino al mare", "Polignano a Mare, Bari"],
    words: [
      "Segnatevi la data: [data], a [città]. La partecipazione arriverà. Anche i discorsi, purtroppo.",
      "{name}, prima di chiedere le ferie: [data]. Ci sposiamo e tu vieni.",
      "Abbiamo una data, un posto e nessuna idea per i fiori. Segnatevelo.",
    ],
    qa: [
      ["Con quanto anticipo si manda?", "Da sei a otto mesi, anche un anno se è all’estero o in alta stagione. Sotto i quattro mesi, saltalo e manda la partecipazione."],
      ["Devo invitare tutti quelli che lo ricevono?", "Sì. È una promessa: mandalo solo a chi è sicuro nella lista finale."],
      ["Può diventare la partecipazione?", "Sì. Aggiungi allo stesso gli orari, la mappa e la conferma e tocca Aggiorna: il link che tutti hanno salvato apre l’invito completo, con la stessa lista."],
    ],
  },
  baptism: {
    title: "Inviti per battesimo gratis online", h1: "Inviti per il battesimo",
    intro: "Un battesimo ha due luoghi e due orari: la chiesa, dove il ritardo si nota, e il pranzo, dove no. Metti tutti e due nel programma e di’ chi sono madrina e padrino.",
    example: ["Il battesimo di Olivia", "Alle 11 al fonte, alle 13 a tavola. Madrina e padrino sono Anna e Guido, e lei non ha promesso niente.", "Caterina e Giacomo", "Chiesa di San Martino", "Piazza San Martino, Lucca"],
    words: [
      "Il [giorno] battezziamo [nome], e vogliamo vicino chi lo vedrà crescere.",
      "La cerimonia è alle 11 ed è breve. Il pranzo è alle 13 e non lo è.",
      "{name}, hai tenuto in braccio [nome] tra i primi. Vieni a vedere quanto si bagna.",
    ],
    qa: [
      ["A nome di chi va l’invito?", "Dei genitori, o del bebè se vi fa sorridere: «Mi chiamo Olivia e mi battezzano». Nominare madrina e padrino è un pensiero gentile: loro non possono farlo."],
      ["Come invito qualcuno solo al pranzo?", "Fai due inviti. Duplicarne uno richiede un minuto, e nessuno legge di una parte a cui non è invitato."],
      ["Posso usarlo per le bomboniere?", "Scaricalo come immagine e stampalo in piccolo: data, chiesa e nome ci sono già, e sta bene accanto ai confetti."],
    ],
  },
  communion: {
    title: "Inviti per la prima comunione gratis online", h1: "Inviti per la prima comunione",
    intro: "La comunione è la prima festa che un bambino aiuta davvero a preparare. Lascia a lui il colore e il titolo, e tieni per te la chiesa, il pranzo e gli orari.",
    example: ["La mia prima comunione", "So tutti i canti e mi agito solo al secondo. Dopo ci sono il pranzo e i gonfiabili.", "Grazia", "Parrocchia della Sacra Famiglia", "Via dell’Abbazia 2, Orvieto"],
    words: [
      "Faccio la prima comunione e voglio che tu sia nella foto. Un bacio, [nome].",
      "[Nome] fa la prima comunione il [giorno]. La messa è alle 10:30 e il pranzo alle 13, a [luogo].",
      "{name}, la nonna fa la torta e papà il discorso. Vieni per la torta.",
    ],
    qa: [
      ["Quando si mandano gli inviti?", "Circa due mesi prima. A maggio le comunioni si accavallano, e i ristoranti chiedono presto il numero."],
      ["Serve anche per la cresima?", "Sì: cambia il titolo e la data. Per la cresima aggiungi il nome di madrina o padrino, e lascia che il testo lo scriva chi la fa."],
      ["Che cosa dico del regalo?", "Un indizio nel blocco regali: un’idea, una lista o «basta che tu venga». È la prima cosa che gli ospiti si chiedono."],
    ],
  },
};
