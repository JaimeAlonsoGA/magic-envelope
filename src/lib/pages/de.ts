import type { Pages } from "./types";

export const de: Pages = {
  event: {
    words: [
      "Wir laden dich zu [Event] ein. Einlass um 19 Uhr, Beginn pünktlich um 19:30 Uhr, danach gibt es etwas zu trinken. Sag uns, ob du kommst, wir zählen Stühle.",
      "{name}, bei [Event] ist ein Platz für dich frei. Das Programm steht hier unten. Wenn du nicht kannst, sag ab, dann geben wir ihn weiter.",
      "Ein Abend, drei Stimmen, je zehn Minuten. [Event], am [Tag], im [Ort]. Bring jemanden mit, dem das gefällt.",
    ],
    qa: [
      ["Wie früh verschicke ich eine Einladung zum Event?", "Zwei bis drei Wochen vor einem Abend, sechs bis acht, wenn Leute anreisen. Schick zwei Tage vorher denselben Link noch einmal: Er zeigt immer den neuesten Stand."],
      ["Kann ich den Einlass kontrollieren?", "Füge einen QR-Block hinzu, der zu deiner Liste oder zum Ticket führt, und jeder zeigt ihn am Handy. Magic Envelope verkauft keine Tickets und scannt auch keine."],
    ],
  },
  launch: {
    words: [
      "{name}, du stehst auf der Liste. [Produkt] startet am [Tag], und dieser Link geht früher als alle anderen.",
      "Zwei Jahre, vier Prototypen und ein sehr geduldiges Team. [Produkt] ist fertig, und du sollst es als eine der ersten Personen ausprobieren.",
      "Freitag ist Start. Für dich schon am Donnerstag. [Link]",
    ],
    qa: [
      ["Wie wirkt eine Launch-Einladung exklusiv?", "Lade mit Namen ein. Jeder Umschlag ist an eine Person adressiert, das liest sich wie ein Platz auf der Liste und nicht wie ein Newsletter. Ein Countdown und ein einziger Link machen den Rest."],
      ["Gehört der Preis in die Einladung?", "Meistens nicht. Sag, was es ist, wann es losgeht und was man davon hat, früh dabei zu sein. Der Preis steht auf der Seite hinter dem Link."],
    ],
  },
  letter: {
    words: [
      "Diesen Brief habe ich viermal angefangen. Das hier ist die Fassung ohne Witze.",
      "Ich schreibe nicht, weil etwas passiert ist. Ich schreibe, weil nichts passiert ist und ich trotzdem an dich denke.",
      "Wenn du das liest, sitze ich im Zug. Hier steht, was ich an der Tür nicht herausgebracht habe.",
    ],
    qa: [
      ["Wie lang sollte ein Brief sein?", "So lang, wie er etwas zu sagen hat. Hier gibt es keine Grenze, und eine halbe ehrliche Seite ist besser als drei höfliche."],
      ["Kann ich denselben Brief an mehrere schicken?", "Ja. Schreib {name} dorthin, wo der Name steht, und füge deine Leute hinzu: Jeder bekommt seinen eigenen, mit dem Namen auf dem Umschlag."],
    ],
  },
  party: {
    words: [
      "Party bei mir am Samstag, ab 20 Uhr, bis die Nachbarn klingeln. Bring etwas zu trinken mit und ein Lied, bei dem niemand sitzen bleibt.",
      "Kein Anlass, keine Reden, keine Geschenke. Nur der [Tag], im [Ort], und alle, die ich mag, in einem Raum.",
      "{name}, du sagst, wir machen nie was. Am [Tag] um 20 Uhr bei mir. Jetzt musst du kommen.",
    ],
    qa: [
      ["Was gehört in eine Partyeinladung?", "Wann es losgeht, wo es ist, was man mitbringt und ob man jemanden mitbringen darf. Der Rest ist Deko, und Deko zählt auch."],
      ["Sehen Gäste, wer sonst kommt?", "Nein. Jeder sieht die eigene Antwort, du siehst alle. Wenn du es verraten willst, dann in der Gruppe."],
    ],
  },
  birthday: {
    words: [
      "[Name] wird [Alter]! Kuchen um 15 Uhr, Spiele bis 18 Uhr und eine Tüte Süßes für den Heimweg.",
      "Am Samstag werde ich [Alter] und weigere mich, das ohne euch zu tun. Essen um 19 Uhr. Deine Gesellschaft ist das Geschenk.",
      "Psst. Es ist eine Überraschung. Sei um 18 Uhr im [Ort], nicht um zehn nach, und park nicht vor der Tür.",
    ],
    qa: [
      ["Wie schreibe ich eine Einladung zur Überraschungsparty?", "Schreib das Wort Überraschung in die erste Zeile, bestell alle eine halbe Stunde früher und nenn die Person, bei der man zusagt. Mit persönlichen Links leitet sie niemand aus Versehen an die falsche Gruppe weiter."],
      ["Wie viele Kinder lade ich zum Kindergeburtstag ein?", "Eine alte Faustregel: so viele, wie das Kind alt wird. Schreib die Abholzeit dazu, danach suchen Eltern zuerst."],
    ],
  },
  wedding: {
    words: [
      "Wir heiraten und möchten das mit euch feiern. Die Trauung beginnt um 14 Uhr, das Essen gibt es unter den Bäumen.",
      "{name}, nach neun Jahren, zwei Städten und einer sehr sturen Katze heiraten wir. Wir hätten dich gern dabei.",
      "Wir feiern klein, deshalb gilt diese Einladung nur für dich. Bitte sag bis zum [Datum] Bescheid, wegen der Tische.",
    ],
    qa: [
      ["Wann verschickt man Hochzeitseinladungen?", "Etwa drei Monate vorher, in der Ferienzeit früher. Steht der Termin schon lange fest, schick zuerst ein Save the Date."],
      ["Standesamt, freie Trauung, Feier: Wie lade ich nur zu einem Teil ein?", "Mit zwei Einladungen: Dupliziere die erste, kürz das Programm und teil die Gästeliste auf. So liest niemand von einem Teil, zu dem er nicht eingeladen ist."],
    ],
  },
  dinner: {
    words: [
      "Am Freitag gibt es Essen bei uns. Viel zu essen, wenige Stühle, also sag uns, ob du kommst.",
      "{name}, mir gelingt endlich [Gericht]. Ich brauche Zeugen. Am [Tag] um 19 Uhr.",
      "Sechs Leute, ein langer Tisch, die Handys bleiben im Flur. Sag mir, wenn du etwas nicht isst.",
    ],
    qa: [
      ["Wie frage ich nach Allergien?", "Mit einer Zeile: „Sag mir, wenn du etwas nicht isst.“ Steht deine WhatsApp-Nummer oder E-Mail bei der Antwort, können Gäste zusagen und dir gleich schreiben."],
      ["Verrate ich das Menü?", "Wenn es der Grund zum Kommen ist, ja: Das Programm eignet sich gut für die Gänge. Soll es eine Überraschung sein, versprich nur, dass niemand hungrig geht."],
    ],
  },
  graduation: {
    words: [
      "Vier Jahre, eine Abschlussarbeit und mehr Kaffee, als ich zugebe. Ich bin fertig. Komm und hilf mir, es zu glauben.",
      "{name}, du hast dir vor jeder Prüfung mein Jammern angehört. Diese Feier hast du dir genauso verdient.",
      "[Name] hat es geschafft. Nach der Zeugnisübergabe essen wir zusammen und stoßen sehr stolz an.",
    ],
    qa: [
      ["Verleihung und Feier: eine Einladung oder zwei?", "Eine, mit beiden Uhrzeiten im Programm. Wenn es in der Aula pro Familie nur wenige Karten gibt, mach zwei, dann gibt es keine Missverständnisse."],
      ["Passt das auch für Abi und Ausbildung?", "Ja. Ändere den Titel: „Ich habe mein Abi“ oder „Gesellenbrief, endlich“. Der Rest bleibt, auch der Countdown."],
    ],
  },
  baby: {
    words: [
      "Da ist jemand sehr Kleines unterwegs. Feiern wir, solange die Eltern noch schlafen.",
      "{name}, komm zur Babyparty für [Name]. Kaffee, Kuchen und kein einziges peinliches Spiel, versprochen.",
      "Nicht mehr lange. Komm und feiere [Name], bevor das Baby die Uhrzeit bestimmt.",
    ],
    qa: [
      ["Wer richtet eine Babyparty aus?", "Jemand, der den Eltern nahesteht: eine Freundin, ein Bruder, das Kollegium. Unterschreib mit dem Namen der Person, die alles organisiert, dann haben die Eltern Ruhe."],
      ["Vor oder nach der Geburt?", "Beides geht. Manche Familien feiern ungern vorher: Dann wird aus derselben Einladung mit anderem Text eine Willkommensparty, bei der alle das Baby sehen."],
    ],
  },

  meetup: {
    title: "Kostenlose Meetup-Einladungen online", h1: "Einladungen zum Meetup",
    intro: "Eine Meetup-Einladung hat eine Aufgabe: jemanden durch die Tür zu bringen, der niemanden kennt. Sag, für wen es ist, worum es in den Vorträgen geht und was in der halben Stunde danach passiert.",
    example: ["{name}, wir sehen uns bei Nachtschicht #12", "Zwei Vorträge über Datenbanken, die uns um 3 Uhr geweckt haben, dazwischen Pizza und Zeit für die Person neben dir.", "Das Nachtschicht-Team", "Halle Neun", "Gerberstraße 9, Leipzig"],
    words: [
      "Zwei Vorträge, je fünfzehn Minuten, dann Pizza. Zum ersten Mal da? Such die Person mit dem roten Band.",
      "{name}, du wolltest zum nächsten kommen. Das hier ist das nächste. Am [Tag] um 19 Uhr, im [Ort].",
      "Keine Pitches, kein Recruiting von der Bühne. Nur Leute, die an [Thema] arbeiten.",
    ],
    qa: [
      ["Was macht eine gute Meetup-Einladung aus?", "Die Titel der Vorträge, ihre Länge und ob man als Anfängerin oder Anfänger mitkommt. Danach entscheiden Leute, nicht nach dem Ort."],
      ["Wie viele sagen zu und kommen nicht?", "Bei kostenlosen Abenden oft ein Drittel oder mehr. Frag hier nach einer Antwort, schick den Link am Vortag noch einmal und stell Stühle für zwei Drittel der Zusagen hin."],
      ["Kann ich sie jeden Monat wiederverwenden?", "Dupliziere die vom letzten Monat, ändere Datum und Vorträge und teile den neuen Link. Der alte zeigt weiter den alten Abend."],
    ],
  },
  hackathon: {
    title: "Kostenlose Hackathon-Einladungen online", h1: "Einladungen zum Hackathon",
    intro: "Niemand meldet sich wegen des Plakats an. Leute kommen, weil die Regeln klar sind, das Wochenende geplant ist und sie wissen, wo sie schlafen. Das passt alles hinter einen Link.",
    example: ["48 Stunden für den Bus", "Offene Daten, zwölf Teams und eine Jury, die mit dem Bus zur Arbeit fährt. Komm mit Team oder finde eins beim Frühstück.", "Labor Offene Straße", "Altes Depot", "Depotstraße 40, Dortmund"],
    words: [
      "Ein Wochenende, ein Problem, keine Folien bis Sonntag. Komm ohne Team, um 10 Uhr hast du eins.",
      "{name}, uns fehlt jemand, der zeichnet. Nicht programmiert: zeichnet. Am [Tag], im [Ort], Frühstück inklusive.",
      "Bring Laptop, Ladekabel und Kissen mit. WLAN, Strom, Kaffee und Leute, die die API kennen, haben wir.",
    ],
    qa: [
      ["Was gehört in eine Hackathon-Einladung?", "Anfang und Ende, Teamgröße, wem das Ergebnis gehört, die Preise und ob man übernachten kann. Ins Programm passt das ganze Wochenende."],
      ["Wie kommen auch Leute aus dem Design?", "Sag es in der ersten Zeile und nenn, was fehlt. „Wir suchen Leute, die zeichnen“ wirkt besser als „alle Profile willkommen“."],
      ["Kann jedes Team eine eigene Einladung haben?", "Ja. Trag die Teams als Gäste ein: Jedes bekommt seinen Link und antwortet einmal."],
    ],
  },
  demoday: {
    title: "Kostenlose Demo-Day-Einladungen online", h1: "Einladungen zum Demo Day",
    intro: "Wer investiert, bekommt davon zehn pro Woche. Geöffnet werden die mit dem eigenen Namen, die sagen, wer vorstellt, und auf die man ohne Formular antwortet.",
    example: ["{name}, sieben Start-ups in einer Stunde", "Sieben Teams, je fünf Minuten, und nichts, was nicht schon jemand benutzt. Danach ein Glas mit den Leuten dahinter.", "Hafen-Accelerator", "Speicher 1", "Alter Kai 1, Bremen"],
    words: [
      "Acht Demos. Keine Folie über die Größe des Marktes. Am [Tag] um 18 Uhr, im [Ort].",
      "{name}, das dritte Team baut genau das, worüber Sie im März geschrieben haben. Vorne ist ein Platz für Sie frei.",
      "Kommen Sie wegen der Demos und bleiben Sie für die Fragen, die man im Videocall nicht stellt.",
    ],
    qa: [
      ["Wie lade ich Investorinnen und Investoren ein?", "Mit Namen, drei Wochen vorher, mit der Liste der Start-ups und je einer Zeile. Trag sie als Gäste ein, dann bekommt jede Person einen Umschlag mit ihrem Namen."],
      ["Wie lange sollte er dauern?", "Unter anderthalb Stunden Demos. Schreib die Reihenfolge ins Programm, dann weiß, wer nur eine halbe Stunde hat, welche."],
      ["Geht es auch aus der Ferne?", "Ja, mit einem Link zum Stream. Mach dafür eine zweite Einladung, dann steht niemand vor der falschen Tür."],
    ],
  },
  workshop: {
    title: "Kostenlose Workshop-Einladungen online", h1: "Einladungen zum Workshop",
    intro: "Leute melden sich an, wenn sie sich vorstellen können, mit etwas in der Hand nach Hause zu gehen. Zeig das Ergebnis, nenn das Niveau und sag, was man mitbringt.",
    example: ["Binde dein eigenes Notizbuch", "Drei Stunden, eine Nadel, gewachster Faden und ein Heft, das offen liegen bleibt. Nähen musst du nicht können.", "Ines vom Papierzimmer", "Papierzimmer", "Handschuhgasse 22, Regensburg"],
    words: [
      "Du kommst mit einer Idee und gehst mit [Ding]. Das Material liegt auf dem Tisch. Zieh etwas an, das schmutzig werden darf.",
      "Acht Plätze, weil es acht Stühle gibt. Sag zu, und einer gehört dir.",
      "{name}, hierfür musst du nichts können. Dafür sind die ersten zwanzig Minuten da.",
    ],
    qa: [
      ["Wie sage ich, was mitzubringen ist?", "In einer eigenen Zeile oder als ersten Punkt im Programm. In einem Absatz versteckt, vergessen es zwei."],
      ["Was tun bei begrenzten Plätzen?", "Nenn die Zahl im Text und behalte die Antworten im Blick, sie stehen neben jedem Namen. Wenn es voll ist, ändere den Text: Wer den Link hat, sieht es."],
      ["Darf der Workshop etwas kosten?", "Ja, bezahlt wird woanders: Füge einen Link zu deiner Zahlungsseite hinzu. Magic Envelope nimmt kein Geld ein und behält nichts."],
    ],
  },
  webinar: {
    title: "Kostenlose Webinar-Einladungen online", h1: "Einladungen zum Webinar",
    intro: "Ein Webinar konkurriert mit allem anderen auf demselben Bildschirm. Versprich eine nützliche Sache, nenn die Uhrzeit und leg den Link dorthin, wo der Daumen ihn findet.",
    example: ["Eine Bilanz lesen in 40 Minuten", "Live, mit einer echten vor uns. Fragen im Chat ab der ersten Minute.", "Nora Weiß", "Online", "Der Link steht in der Einladung"],
    words: [
      "Vierzig Minuten, ein Thema, Kameras aus. Danach kannst du [Fähigkeit].",
      "{name}, das ist die Runde, die du dir beim letzten Mal gewünscht hast. Mittwoch, 17 Uhr, Berliner Zeit.",
      "Wenn du nur zehn Minuten hast, nimm die ersten zehn.",
    ],
    qa: [
      ["Wie gebe ich die Zeitzone an?", "Im Text, mit Städten: „17 Uhr Berlin, 16 Uhr London“. Das Datum der Einladung ist die Ortszeit der Person, die einlädt."],
      ["Wohin kommt der Link zum Einwählen?", "In einen Link-Block unter dem Datum. Zoom, Meet oder YouTube, alles geht, und wenn er sich ändert, aktualisierst du die Einladung und alle haben den neuen."],
      ["Wann erinnere ich?", "Am Vortag und eine Stunde vorher. Schick denselben Link: Er öffnet sich mit dem Knopf, den man braucht."],
    ],
  },
  opening: {
    title: "Kostenlose Einladungen zur Eröffnung", h1: "Einladungen zur Eröffnung",
    intro: "Ein Laden eröffnet nur einmal. Bevor die Tür für alle aufgeht, schick allen, die geholfen haben, der Nachbarschaft und den ersten Stammgästen einen Umschlag mit ihrem Namen und einer Stunde nur für sie.",
    example: ["Der Ofen ist an", "Am Samstag eröffnen wir. Am Freitag sind nur du, die ersten Brote und ein Glas mit etwas Kaltem da.", "Marta und Joel", "Bäckerei Krume", "Bahnhofsallee 5, Freiburg"],
    words: [
      "Die Farbe ist trocken und die Kasse geht. Komm und sieh es dir vor allen anderen an.",
      "{name}, du hast Kisten diese Treppe hochgetragen. Du schneidest das Band durch. Am [Tag] um 19 Uhr.",
      "Wir öffnen am Samstag um 10 Uhr. Kommst du am Freitag um 19 Uhr, öffnen wir nur für dich.",
    ],
    qa: [
      ["Wen lade ich zur Eröffnung ein?", "Nachbarschaft, Lieferanten, alle, die mit angepackt haben, und ein paar Leute, die um die Ecke wohnen. Sie kommen auch an einem Dienstag wieder."],
      ["Vor oder nach dem ersten Verkaufstag?", "Am Abend davor. Deine Gäste sehen alles in Ruhe, du merkst, was fehlt, und am ersten Tag gibt es schon etwas zu erzählen."],
      ["Kann ich einen Rabatt anbieten?", "Ja: im Text oder mit einem QR-Code zum Angebot. Alle mit dem Link sehen ihn, einmalige Codes gibst du also besser einzeln weiter."],
    ],
  },
  booklaunch: {
    title: "Kostenlose Einladung zur Buchpremiere", h1: "Einladungen zur Buchpremiere",
    intro: "Eine Buchpremiere ist eine Lesung, eine Schlange und ein Glas Wein. Setz das Cover nach oben, sag, wer das Gespräch führt und ob man das Buch dort kaufen kann.",
    example: ["„Das Salzzimmer“ ist da", "Eine kurze Lesung, ein längeres Gespräch mit Thomas Arndt und ein Stift, der schreibt.", "Helene Marsch", "Buchhandlung Fingerhut", "Hauptstraße 18, Marburg"],
    words: [
      "Ich habe sechs Jahre daran geschrieben. Du brauchst einen Abend, um zu erfahren, warum. Am [Tag], in der [Buchhandlung].",
      "{name}, du stehst in der Danksagung. Komm und such die Seite.",
      "Zehn Minuten Lesung, versprochen. Dann Wein, und ich signiere alles, was man mir hinlegt.",
    ],
    qa: [
      ["Was steht in der Einladung?", "Cover, Titel, wer moderiert, die Buchhandlung und die Uhrzeit. Dazu ein Satz aus dem Buch: Er sagt mehr als jeder Klappentext."],
      ["Muss man das Buch kaufen?", "Sag es so oder so. „Exemplare vor Ort für 22 €“ nimmt den Zweifel, „komm auch, wenn du es schon gelesen hast“ genauso."],
      ["Und wer in einer anderen Stadt liest?", "Bekommt eine zweite Einladung, mit dem Link zum Stream oder zur Bestellung eines signierten Exemplars."],
    ],
  },
  loveletter: {
    title: "Liebesbrief online schreiben, kostenlos", h1: "Einen Liebesbrief schreiben",
    intro: "Er muss sich nicht reimen. Er braucht eine Sache, die nur ihr zwei wisst, eine, die du nie gesagt hast, und den Namen auf dem Umschlag.",
    example: ["An die Person, die mir die Decke klaut:", "Ich habe nachgerechnet: elf Jahre, vier Wohnungen und ein Streit über die Karte, bei dem du recht hattest. Ich würde alles wieder tun, auch das mit der Karte.", "Frierend, aber deins"],
    words: [
      "Ich habe keinen großen Grund zu schreiben. Du hast geschlafen, das Licht lag auf deiner Seite, und ich dachte: Das ist es.",
      "Ich habe mich an einem ganz gewöhnlichen Dienstag in dich verliebt. An welchem, habe ich dir nie gesagt.",
      "Wenn ich es laut so schlecht sage, dann, weil du mich ansiehst und mir die Wörter fehlen.",
    ],
    qa: [
      ["Wie fange ich einen Liebesbrief an?", "Mit einem Moment, nicht mit einer Erklärung. „Weißt du noch, der Bus im Regen?“ kommt weiter als „Liebe meines Lebens“, und passt nur zu einem Menschen."],
      ["Und wie höre ich auf?", "Sag, was als Nächstes passieren soll, auch etwas Kleines: „Bis um acht“, „Heb ihn auf“. Dann unterschreib mit dem Namen, den nur dieser Mensch benutzt."],
      ["Ist er privat?", "Der Link steht nirgends, und wir bitten Suchmaschinen, ihn nicht aufzunehmen. Wer ihn hat, kann den Brief aber öffnen. Zum Aufheben: herunterladen und ausdrucken."],
    ],
  },
  thanks: {
    title: "Dankesbrief online schreiben, kostenlos", h1: "Dankesbriefe",
    intro: "Die meisten Dankeskarten danken für ein Ding. Aufgehoben werden die, die erzählen, was es verändert hat. Schreib ihn einmal, setz {name} ein, und alle bekommen ihren eigenen.",
    example: ["Danke, {name}", "Für die Stühle, für die Stunde mehr und dafür, dass du nichts zum Kuchen gesagt hast. Der Tag war so, weil du dabei warst.", "Clara und Hugo"],
    words: [
      "Danke, dass du da warst. Und dass du geblieben bist, bis der letzte Stuhl gestapelt war, das haben nur wir gesehen.",
      "[Das Geschenk] ist schon im Einsatz. Wir denken an dich, jedes Mal, wenn es dieses Geräusch macht.",
      "Du hast gesagt, das war doch nichts. Für mich war es viel.",
    ],
    qa: [
      ["Wann verschickt man Dankesbriefe?", "Innerhalb von zwei Wochen nach einer Feier, nach einer Hochzeit bis zu drei Monate später. Spät ist besser als nie und braucht keine Entschuldigung."],
      ["Wie danke ich vielen, ohne zu kopieren?", "Schreib einen Brief mit {name}, füge die Liste hinzu, und jede Person öffnet einen Umschlag mit ihrem Namen. Für die fünf wichtigsten schreibst du einen eigenen."],
      ["Wie bedanke ich mich für Geld?", "Erzähl, was daraus wird. „Es ist jetzt die erste Nacht unserer Reise“ sagt Danke, ohne den Betrag zu nennen."],
    ],
  },
  futureself: {
    title: "Brief an mein zukünftiges Ich, kostenlos", h1: "Ein Brief an dein zukünftiges Ich",
    intro: "Schreib auf, was dir heute Sorgen macht, wie ein normaler Mittwoch aussieht und was hoffentlich anders ist. Magic Envelope hält den Brief nicht bis zu einem Datum zurück: Du öffnest ihn, wann du willst. Schreib den Tag also auf den Umschlag und leg den Link in deinen Kalender.",
    example: ["Liebes Ich mit vierzig,", "heute habe ich Angst vor dem Anruf am Montag. Du weißt schon, wie er war. Ich hoffe, du schwimmst noch und hast dich mit Mama vertragen.", "Du, mit dreißig"],
    words: [
      "Heute machen mir drei Dinge Sorgen. Ich wette, du erinnerst dich nur an eins.",
      "Lach nicht über das, was ich wollte. Ich wusste nicht, was du weißt.",
      "Falls es nicht geklappt hat, ist es jetzt hoffentlich wenigstens eine gute Geschichte.",
    ],
    qa: [
      ["Kann er an einem bestimmten Tag ankommen?", "Von selbst nicht. Der Brief ist da, sobald du ihn speicherst. Leg den Link an dem Tag in den Kalender, an dem du ihn öffnen willst, oder schreib „2036 öffnen“ auf den Umschlag und druck ihn aus."],
      ["Worüber schreibe ich?", "Über gewöhnliche Dinge: deine Miete, mit wem du Mittag gegessen hast, das Lied im Kopf. In zehn Jahren überrascht das mehr als jeder Vorsatz."],
      ["Geht das mit einer ganzen Klasse?", "Ja. Alle schreiben ihren eigenen und behalten den Link oder einen Ausdruck. Konten und E-Mail-Adressen braucht es nicht."],
    ],
  },
  ask: {
    title: "Willst du meine Trauzeugin sein? Briefe", h1: "„Willst du …?“-Briefe",
    intro: "Trauzeugin, Brautjungfer, Patentante, Pate: Diese Frage stellt man einem Menschen nur einmal. Stell sie in einem Umschlag mit dem Namen, und die Antwort kommt an derselben Stelle.",
    example: ["{name}, ich habe eine Frage", "Du hast mir in Lissabon die Haare gehalten und im Krankenhaus die Hand. Hältst du den Strauß, während ich Ja sage?", "Sara"],
    words: [
      "Ich kann das ohne vieles. Ohne dich nicht. Willst du meine Trauzeugin sein?",
      "Wir haben einen Namen, ein Bettchen und eine Patentante ausgesucht. Zwei davon wissen es noch nicht. Magst du eine sein?",
      "Bezahlt wird nicht, die Arbeitszeit ist lang und das Kleid ist grün. Wirst du meine Brautjungfer?",
    ],
    qa: [
      ["Wie frage ich jemanden als Trauzeugen?", "Bevor der Termin öffentlich ist, einzeln und mit einem Grund, der nur zu dieser Person passt. Trag deine Leute als Gäste ein, schreib {name}, und jeder öffnet den eigenen Brief."],
      ["Wie frage ich, ob jemand Pate werden will?", "Sag, was du dir erhoffst: jemanden in der Kirche oder jemanden, den man mit fünfzehn nachts um zwei anrufen kann. Dann fällt das Ja leichter und ist ernst gemeint."],
      ["Und wenn die Antwort Nein ist?", "Lass Platz dafür. Man kann auch mit „Vielleicht“ oder „Nein“ antworten, und „egal, was du sagst, ich will dich dabeihaben“ stellt die Freundschaft vor das Amt."],
    ],
  },
  housewarming: {
    title: "Kostenlose Einladung zur Einweihungsparty", h1: "Einladungen zur Einweihungsparty",
    intro: "Neue Adresse, die Hälfte der Kartons noch zu, und alle fragen, wann sie gucken dürfen. Mit der Einladung speichern sie auch gleich, wo du wohnst, also gehört die Karte dazu.",
    example: ["Vorsicht, Kartons", "Wir haben einen Tisch, neun Gläser und Blick auf den Kanal. Die Stühle sind unterwegs. Kommt trotzdem.", "Lena und Amir", "Dritter Stock, endlich", "Kanalufer 27, Münster"],
    words: [
      "Wir sind umgezogen. Das Sofa nicht. Bring etwas zum Sitzen mit und sieh es dir an.",
      "{name}, das ist die neue Adresse. Die Klingel geht nicht: klopf, oder ruf hoch.",
      "Komm einfach zwischen 17 und 22 Uhr vorbei. Führungen zu jeder vollen Stunde, Dauer: vier Minuten.",
    ],
    qa: [
      ["Wie lange nach dem Umzug feiert man?", "Drei bis sechs Wochen: Die Küche läuft, und für die leeren Wände gibt es noch eine Ausrede."],
      ["Was antworte ich auf „Was soll ich mitbringen?“", "Antworte in der Einladung, bevor jemand fragt. Brot und Salz sind Tradition, aber „eine Pflanze, die nicht eingeht“ im Geschenke-Block hilft auch."],
      ["Wie erkläre ich den Weg?", "Der Ort-Block gibt allen eine Karte und die Route. In den Text gehört, was keine Karte weiß: die Klingel, das Hinterhaus, der Hund."],
    ],
  },
  christmas: {
    title: "Kostenlose Einladung zur Weihnachtsfeier", h1: "Einladungen zu Weihnachten",
    intro: "Im Dezember haben alle drei Feiern am selben Abend. Es gewinnt die Einladung, die zuerst kommt, mit Uhrzeit und der Frage, wer die Plätzchen backt.",
    example: ["Heiligabend bei Tante Jo", "Die guten Teller stehen schon da. Um 18 Uhr gibt es Essen, um 20 Uhr spielen die Kinder vor, und niemand muss noch fahren.", "Tante Jo", "Das gelbe Haus", "Obstgarten 6, Quedlinburg"],
    words: [
      "Hier steht ein Stuhl mit deinem Namen. Wirklich: Die Kinder haben Schilder gebastelt.",
      "{name}, die Weihnachtsfeier ist am 18. Keine Rede dauert länger als zwei Minuten.",
      "Wichteln bis 15 €, bitte nichts, was Geräusche macht. Essen um 19 Uhr.",
    ],
    qa: [
      ["Wann lädt man zur Weihnachtsfeier ein?", "In Firmen Anfang bis Mitte November. Die Donnerstage und Freitage im Dezember sind zuerst weg, im Kalender und im Restaurant."],
      ["Wie regle ich, wer was mitbringt?", "Nimm das Programm als Liste: Kartoffelsalat, Paul; Plätzchen, Jo. Alle sehen dieselbe, und wenn sich etwas ändert, braucht es keine neue Nachricht."],
      ["Geht das auch für Adventskaffee oder Silvester?", "Ja: Datum und Titel ändern. Für Silvester passt ein Countdown, der um Mitternacht endet."],
    ],
  },
  halloween: {
    title: "Kostenlose Halloween-Einladungen online", h1: "Halloween-Einladungen",
    intro: "Eine Halloween-Einladung soll ein wenig gruseln und zwei Dinge ganz klar sagen: ob man verkleidet kommen muss und wann die Kinder abgeholt werden.",
    example: ["Komm rein. Die Tür ist schon offen.", "Verkleidung ist Pflicht. Wer ohne kommt, geht zuerst in den Keller.", "Die von oben", "Hausnummer 13", "Rabengasse 13, Goslar"],
    words: [
      "Wer letztes Jahr als Letztes gegangen ist, ist noch nicht weg. Komm und such mit.",
      "{name}, es weiß, wo du wohnst. Wir haben nur deine Nummer. Am [Tag] um 20 Uhr.",
      "Von 16 bis 18 Uhr Süßes und kleine Gespenster. Ab 20 Uhr alle, die keine Angst im Dunkeln haben.",
    ],
    qa: [
      ["Wie gebe ich ein Motto für die Kostüme vor?", "Mit dem Dresscode-Block und ein paar Bildern. „Horrorfilme vor 1990“ bringt Ideen. „Kommt verkleidet“ bringt elf Hexen."],
      ["Eine Party für Kinder und Erwachsene?", "Zwei Uhrzeiten in einer Einladung gehen gut, wie im dritten Text. Wird der Abend wirklich gruselig, mach eine zweite."],
      ["Darf man an Halloween überall lange feiern?", "Der 1. November ist in mehreren Bundesländern ein stiller Feiertag, an dem öffentliche Tanzveranstaltungen eingeschränkt sein können. Zu Hause reicht es meist, die Nachbarn mit einzuladen."],
    ],
  },
  savethedate: {
    title: "Kostenlose Save-the-Date-Karten online", h1: "Save the Date",
    intro: "Ein Save the Date sagt drei Dinge: wer, wann und ungefähr wo. Alles andere hat Zeit bis zur Einladung. Schick es, sobald der Termin sicher ist, und keinen Tag früher.",
    example: ["Haltet den 19. September frei", "Wir heiraten auf Rügen. Die richtige Einladung kommt noch. Bis dahin: bitte nichts buchen.", "Bea und Carl", "Am Meer", "Binz, Rügen"],
    words: [
      "Merkt euch den Tag: [Datum], in [Ort]. Die Einladung folgt. Die Reden leider auch.",
      "{name}, bevor du Urlaub einreichst: [Datum]. Wir heiraten, und du kommst.",
      "Wir haben einen Termin, einen Ort und keine Ahnung von Blumen. Tragt es euch ein.",
    ],
    qa: [
      ["Wie früh schickt man ein Save the Date?", "Sechs bis acht Monate vorher, bei einer Feier im Ausland oder am Brückentag auch ein Jahr. Bei weniger als vier Monaten schick gleich die Einladung."],
      ["Muss ich alle einladen, die eins bekommen?", "Ja. Es ist ein Versprechen: Schick es nur an Leute, die sicher auf der Liste bleiben."],
      ["Kann daraus später die Einladung werden?", "Ja. Ergänze in derselben Uhrzeiten, Karte und Antwort und tippe auf Aktualisieren: Der Link, den alle gespeichert haben, öffnet dann die ganze Einladung, mit derselben Gästeliste."],
    ],
  },
  baptism: {
    title: "Kostenlose Taufeinladungen online", h1: "Einladungen zur Taufe",
    intro: "Eine Taufe hat zwei Orte und zwei Uhrzeiten: die Kirche, wo Zuspätkommen auffällt, und das Essen, wo es das nicht tut. Beides gehört ins Programm, und die Patinnen und Paten in den Text.",
    example: ["Olivias Taufe", "Um 11 Uhr am Taufbecken, um 13 Uhr am Tisch. Anna und Georg übernehmen das Patenamt, und sie selbst hat nichts versprochen.", "Katrin und Jakob", "St.-Martins-Kirche", "Martinsplatz, Celle"],
    words: [
      "Am [Tag] taufen wir [Name] und hätten gern die Menschen dabei, die beim Großwerden zusehen.",
      "Der Gottesdienst ist um 11 Uhr und kurz. Das Essen ist um 13 Uhr und lang.",
      "{name}, du hattest [Name] ganz am Anfang schon im Arm. Komm und sieh zu, wie nass man dabei wird.",
    ],
    qa: [
      ["In wessen Namen schreibt man?", "Im Namen der Eltern oder, wenn euch das gefällt, des Babys: „Ich heiße Olivia und werde getauft“. Die Paten zu nennen ist nett, selbst können sie es ja nicht tun."],
      ["Wie lade ich jemanden nur zum Essen ein?", "Mit einer zweiten Einladung. Duplizieren dauert eine Minute, und niemand liest von einem Teil, zu dem er nicht gehört."],
      ["Wohin mit dem Taufspruch?", "In einen eigenen Textblock, zentriert, über die Uhrzeit. Ausgedruckt wird die Einladung so zum Erinnerungsblatt fürs Album."],
    ],
  },
  communion: {
    title: "Kostenlose Einladungen zur Erstkommunion", h1: "Einladungen zur Erstkommunion",
    intro: "Die Erstkommunion ist das erste Fest, das ein Kind wirklich mitplant. Lass ihm Farbe und Titel und behalte Kirche, Essen und Uhrzeiten.",
    example: ["Meine Erstkommunion", "Ich kann alle Lieder und bin nur beim zweiten aufgeregt. Danach gibt es Essen und eine Hüpfburg.", "Greta", "Pfarrkirche Heilige Familie", "Abteistraße 2, Fulda"],
    words: [
      "Ich gehe zur Erstkommunion und möchte, dass du mit aufs Foto kommst. Liebe Grüße, [Name].",
      "[Name] feiert am [Tag] Erstkommunion. Der Gottesdienst ist um 10 Uhr, das Essen um 12:30 Uhr im [Ort].",
      "{name}, Oma macht den Kuchen und Papa die Rede. Komm wegen des Kuchens.",
    ],
    qa: [
      ["Wann verschickt man die Einladungen?", "Etwa zwei Monate vorher. Oft ist der Weiße Sonntag nach Ostern der Termin, und Lokale sind früh ausgebucht."],
      ["Passt das auch zur Konfirmation oder Firmung?", "Ja: Titel und Datum ändern. Mit vierzehn schreibt man den Text allerdings lieber selbst, lass also nur den Entwurf stehen."],
      ["Was sage ich zu Geschenken?", "Einen Hinweis in den Geschenke-Block: eine Idee, eine Liste oder „schön, wenn du kommst“. Danach fragen Gäste zuerst."],
    ],
  },
};
