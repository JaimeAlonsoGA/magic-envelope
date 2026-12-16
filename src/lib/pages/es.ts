import type { Pages } from "./types";

export const es: Pages = {
  event: {
    words: [
      "Te invitamos a [evento]. Abrimos puertas a las 19:00, empezamos a las 19:30 en punto y después hay algo de beber. Dinos si vienes, que contamos sillas.",
      "{name}, te guardamos sitio en [evento]. El programa está aquí abajo. Si no puedes, di que no y se lo damos a otra persona.",
      "Una tarde, tres ponentes y nadie habla más de diez minutos. [Evento], el [día], en [lugar]. Ven con alguien a quien le vaya a gustar.",
    ],
    qa: [
      ["¿Con cuánta antelación envío la invitación a un evento?", "Dos o tres semanas para algo de una tarde, y entre seis y ocho si la gente tiene que viajar. Dos días antes, reenvía el mismo enlace: siempre muestra la última versión."],
      ["¿Puedo controlar la entrada?", "Añade un bloque QR que lleve a tu lista o a tus entradas, y cada invitado lo enseña en el móvil. Magic Envelope no vende entradas ni las escanea."],
    ],
  },
  launch: {
    words: [
      "{name}, estás en la lista. [Producto] abre el [día] y este enlace funciona antes que el de nadie.",
      "Dos años, cuatro prototipos y un equipo con mucha paciencia. [Producto] ya está listo y queremos que seas de las primeras personas en probarlo.",
      "Sale el viernes. Tú lo tienes el jueves. [Enlace]",
    ],
    qa: [
      ["¿Cómo hago que una invitación de lanzamiento parezca exclusiva?", "Invita por nombre. Cada sobre va dirigido a una persona, así que se lee como un sitio en la lista y no como un envío masivo. El resto lo hacen una cuenta atrás y un solo enlace."],
      ["¿Pongo el precio en la invitación?", "Casi nunca. Di qué es, cuándo abre y qué gana quien llega pronto. El precio va en la página a la que lleva el enlace."],
    ],
  },
  letter: {
    words: [
      "He empezado esta carta cuatro veces. Esta es la versión sin chistes.",
      "No te escribo porque haya pasado algo. Te escribo porque no ha pasado nada, y quería que supieras que me acuerdo de ti igual.",
      "Cuando leas esto estaré en el tren. Aquí va lo que no supe decirte en la puerta.",
    ],
    qa: [
      ["¿Qué largo debe tener una carta?", "El que necesite. Aquí no hay límite, y media página sincera vale más que tres educadas."],
      ["¿Puedo enviar la misma carta a varias personas?", "Sí. Escribe {name} donde va el nombre y añade a tu gente: cada quien recibe su carta, con su nombre en el sobre."],
    ],
  },
  party: {
    words: [
      "Fiesta en mi casa el sábado, desde las 21:00 hasta que llame el vecino. Trae bebida y una canción que levante a cualquiera.",
      "Sin motivo, sin discursos y sin regalos. Solo el [día], en [lugar], y toda la gente que me cae bien en la misma habitación.",
      "{name}, dijiste que nunca hacemos nada. El [día] a las 22:00, en mi casa. Ahora te toca venir.",
    ],
    qa: [
      ["¿Qué tiene que decir una invitación de fiesta?", "A qué hora empieza, dónde es, qué hay que llevar y si se puede ir con alguien. Lo demás es adorno, y el adorno también cuenta."],
      ["¿Los invitados ven quién más viene?", "No. Cada invitado ve su respuesta y tú ves las de todos. Si quieres que se sepa, dilo en el grupo."],
    ],
  },
  birthday: {
    words: [
      "¡[Nombre] cumple [edad]! Tarta a las 17:00, juegos hasta las 19:00 y bolsa de chuches para el camino.",
      "El sábado cumplo [edad] y me niego a hacerlo a solas. Cenamos a las 21:30. Tu compañía es el regalo.",
      "Chsss. Es sorpresa. Estate en [lugar] a las 20:00, no a las 20:10, y no aparques en la puerta.",
    ],
    qa: [
      ["¿Cómo escribo una invitación de cumpleaños sorpresa?", "Pon la palabra sorpresa en la primera línea, cita a la gente media hora antes y di a quién escribir en lugar de al homenajeado. Con enlaces personales nadie la reenvía por error al grupo equivocado."],
      ["¿Cuánto dura un cumpleaños infantil?", "Hasta los siete años, dos horas bastan. Pon la hora de recogida en la invitación: es lo primero que buscan las familias."],
    ],
  },
  wedding: {
    words: [
      "Junto a nuestras familias, os invitamos a nuestra boda. La ceremonia es a las 18:00 y la cena, bajo los árboles.",
      "{name}, después de nueve años, dos ciudades y un gato muy terco, nos casamos. Queremos que estés.",
      "Será una boda pequeña, así que esta invitación es solo para ti. Confírmanos antes del [fecha] y pensamos las mesas.",
    ],
    qa: [
      ["¿Cuándo se envían las invitaciones de boda?", "Entre dos y tres meses antes, y antes si es en agosto o en un puente. Si la fecha se sabe con mucho tiempo, manda primero un save the date."],
      ["¿Cómo pido que confirmen antes de una fecha?", "El bloque de respuesta tiene fecha límite y se ve junto a los botones. Ponla una semana antes de cuando te pida el número el catering."],
      ["¿Dónde se pone el número de cuenta?", "En el bloque de regalos, con una frase amable delante. Si prefieres no ponerlo a la vista, escribe «pregúntanos» y mándalo a quien lo pida."],
    ],
  },
  dinner: {
    words: [
      "El viernes cenamos en casa. Hay mucha comida y pocas sillas, así que dinos si vienes.",
      "{name}, por fin me sale [plato]. Necesito testigos. El [día] a las 21:30.",
      "Seis personas, una mesa larga y los móviles en la entrada. Dime si hay algo que no comas.",
    ],
    qa: [
      ["¿Cómo pregunto por las alergias en la invitación?", "Con una línea en el texto: «dime si hay algo que no comas». Si pones tu WhatsApp o tu correo en la respuesta, pueden decir que sí y escribirte en el mismo momento."],
      ["¿Pongo el menú?", "Si es la razón para venir, sí: usa el programa para los platos. Si es sorpresa, di solo que nadie se irá con hambre."],
    ],
  },
  graduation: {
    words: [
      "Cuatro años, un TFG y más cafés de los que confesaré. Me he graduado. Ven a ayudarme a creérmelo.",
      "{name}, aguantaste mis quejas en cada examen. Esta fiesta también te la has ganado.",
      "[Nombre] lo ha conseguido. Después del acto comemos juntos, con un brindis muy orgulloso.",
    ],
    qa: [
      ["Acto y fiesta: ¿una invitación o dos?", "Una, con las dos horas en el programa y una línea que diga qué parte es solo para la familia. Si el salón de actos tiene plazas contadas, haz dos y nadie leerá sobre un acto al que no puede ir."],
      ["¿Cómo digo que no quiero regalos?", "En el bloque de regalos y sin rodeos: «sin regalos, con que vengas basta». Es más amable que dejar a la gente con la duda."],
    ],
  },
  baby: {
    words: [
      "Viene alguien muy pequeño y queremos celebrarlo mientras sus padres todavía duermen.",
      "{name}, ven al baby shower de [nombre]. Merienda, tarta y ningún juego vergonzoso, prometido.",
      "Queda poco. Ven a celebrar a [nombre] antes de que el bebé lo haga por nosotros.",
    ],
    qa: [
      ["¿Quién organiza un baby shower?", "Cualquiera cercano: una amiga, un hermano, la gente del trabajo. Firma con el nombre de quien organiza, así se sabe a quién escribir y los padres no tienen que hacer nada."],
      ["¿Cuándo se celebra?", "Entre uno y dos meses antes de la fecha prevista. En España muchas familias prefieren esperar a que nazca: el mismo diseño sirve para presentar al bebé, cambiando el texto."],
    ],
  },

  meetup: {
    title: "Invitaciones para meetups gratis online", h1: "Invitaciones para meetups",
    intro: "La invitación a un meetup tiene una misión: que cruce la puerta alguien que no conoce a nadie. Di para quién es, de qué van las charlas y qué pasa en la media hora de después.",
    example: ["{name}, nos vemos en Turno de Noche #12", "Dos charlas sobre bases de datos que nos despertaron a las tres de la mañana, empanada en medio y un rato para conocer a quien tengas al lado.", "El equipo de Turno de Noche", "Espacio Nueve", "Calle Curtidores 9, Madrid"],
    words: [
      "Dos charlas de quince minutos y luego cañas. ¿Es tu primera vez? Busca a quien lleva la acreditación roja.",
      "{name}, dijiste que vendrías al próximo. Este es el próximo. El [día] a las 19:00, en [lugar].",
      "Sin vender nada, sin reclutar desde el escenario. Solo gente que trabaja en [tema].",
    ],
    qa: [
      ["¿Qué hace buena la invitación a un meetup?", "Los títulos de las charlas, cuánto duran y si alguien que empieza se va a enterar. La gente decide por esas tres cosas, no por el local."],
      ["¿Cuánta gente dice que sí y luego no aparece?", "En eventos gratuitos, a menudo un tercio o más. Pide respuesta aquí, reenvía el enlace el día antes y pon sillas para dos tercios de los síes."],
      ["¿Puedo reutilizarla cada mes?", "Duplica la del mes pasado, cambia la fecha y las charlas, y comparte el enlace nuevo. La anterior sigue mostrando la edición anterior."],
    ],
  },
  hackathon: {
    title: "Invitaciones para hackathons gratis online", h1: "Invitaciones para hackathons",
    intro: "Nadie se apunta a un hackathon por el cartel. Se apunta porque las normas están claras, el fin de semana está pensado y sabe si puede dormir allí. Ponlo todo en un enlace.",
    example: ["48 horas para arreglar el bus", "Un conjunto de datos abierto, doce equipos y un jurado que va a trabajar en bus. Ven con equipo o búscalo en el desayuno.", "Laboratorio Calle Abierta", "La Cochera", "Calle del Garaje 40, Zaragoza"],
    words: [
      "Un fin de semana, un problema y ninguna diapositiva hasta el domingo. Ven por tu cuenta y a las diez tendrás equipo.",
      "{name}, nos falta alguien que dibuje. No que programe: que dibuje. El [día], en [lugar], con desayuno.",
      "Trae portátil, cargador y almohada. Nosotros ponemos wifi, enchufes, café y gente que se sabe la API.",
    ],
    qa: [
      ["¿Qué incluye la invitación a un hackathon?", "Horas de inicio y de cierre, tamaño de los equipos, de quién es lo que se construye, los premios y si se puede pasar la noche. En el programa cabe el fin de semana entero."],
      ["¿Cómo consigo que vengan perfiles de diseño?", "Dilo en la primera línea y con el perfil concreto. «Faltan personas que dibujen» funciona mejor que «todos los perfiles son bienvenidos»."],
      ["¿Puede tener cada equipo su invitación?", "Sí. Añade los equipos como invitados: cada uno recibe su enlace y responde una sola vez."],
    ],
  },
  demoday: {
    title: "Invitaciones para demo days gratis online", h1: "Invitaciones para un demo day",
    intro: "Quien invierte recibe diez de estas a la semana. Abre las que llevan su nombre, dicen quién presenta y se contestan sin rellenar un formulario.",
    example: ["{name}, siete empresas en una hora", "Siete equipos, cinco minutos cada uno y nada que no esté ya en manos de alguien. Después, vino con quienes lo han fundado.", "Aceleradora del Puerto", "La Lonja", "Muelle Viejo 1, Málaga"],
    words: [
      "Ocho demos. Ninguna diapositiva sobre el tamaño del mercado. El [día] a las 18:00, en [lugar].",
      "{name}, el tercer equipo construye justo aquello sobre lo que escribiste en marzo. Te guardamos sitio delante.",
      "Ven por las demos y quédate por las preguntas que no se hacen en una videollamada.",
    ],
    qa: [
      ["¿Cómo invito a inversores a un demo day?", "Por su nombre, tres semanas antes, con la lista de empresas y una línea de cada una. Añádelos como invitados y cada quien recibe un sobre a su nombre."],
      ["¿Cuánto debe durar?", "Menos de hora y media de demos. Pon el orden de los equipos en el programa, y quien solo tenga media hora sabrá cuál elegir."],
      ["¿Puede seguirse a distancia?", "Sí, con un bloque de enlace a la emisión. Haz una segunda invitación para quien lo vea desde casa y nadie se plantará en la puerta equivocada."],
    ],
  },
  workshop: {
    title: "Invitaciones para talleres gratis online", h1: "Invitaciones para talleres",
    intro: "La gente se apunta a un taller cuando se imagina saliendo con algo en la mano. Enseña lo que van a hacer, di el nivel y qué hay que traer.",
    example: ["Encuaderna tu propia libreta", "Tres horas, una aguja, hilo encerado y una libreta que se queda abierta. No hace falta haber cosido nunca.", "Inés, de Cuarto Papel", "Cuarto Papel", "Calle Guantería 22, Granada"],
    words: [
      "Llegas con una idea y te vas con [objeto]. El material está en la mesa. Ven con ropa que se pueda manchar.",
      "Ocho plazas, porque hay ocho sillas. Di que sí y una es tuya.",
      "{name}, a este se viene sin saber nada. Para eso están los primeros veinte minutos.",
    ],
    qa: [
      ["¿Cómo digo lo que hay que traer?", "En una línea aparte o en el primer punto del programa. Si lo escondes en un párrafo, dos personas llegarán sin ello."],
      ["¿Qué hago con las plazas limitadas?", "Di el número en el texto y vigila las respuestas, que llegan junto a cada nombre. Cuando se llene, cambia el texto: quien ya tiene el enlace lo verá actualizado."],
      ["¿Puedo cobrar el taller?", "Sí, por fuera: añade un enlace a tu página de pago. Magic Envelope no cobra ni se queda una parte."],
    ],
  },
  webinar: {
    title: "Invitaciones para webinars gratis online", h1: "Invitaciones para webinars",
    intro: "Un webinar compite con todo lo que hay en la misma pantalla. Promete una sola cosa útil, da la hora con su país y deja el enlace donde llegue el pulgar.",
    example: ["Entender un balance en 40 minutos", "En directo y con uno de verdad delante. Se puede preguntar en el chat desde el primer minuto.", "Nora Ibáñez", "Online", "El enlace está en la invitación"],
    words: [
      "Cuarenta minutos, un tema y las cámaras apagadas. Saldrás sabiendo [habilidad].",
      "{name}, esta es la sesión que pediste en la anterior. Miércoles, 18:00 en Madrid, 11:00 en Bogotá.",
      "Si solo puedes quedarte diez minutos, que sean los diez primeros.",
    ],
    qa: [
      ["¿Cómo indico la hora para varios países?", "Escríbela en el texto con las ciudades: «18:00 Madrid, 11:00 Bogotá, 13:00 Buenos Aires». La fecha de la invitación es la hora local de quien organiza."],
      ["¿Dónde va el enlace para conectarse?", "En un bloque de enlace debajo de la fecha. Vale el de Zoom, Meet o YouTube, y si cambia, actualizas la invitación y todo el mundo tiene el nuevo."],
      ["¿Cuándo conviene recordarlo?", "El día antes y una hora antes. Manda el mismo enlace: se abre con el botón que necesitan."],
    ],
  },
  opening: {
    title: "Invitaciones de inauguración gratis online", h1: "Invitaciones de inauguración",
    intro: "Un local solo se abre una vez. Antes de subir la persiana para todo el barrio, manda un sobre con su nombre a quien te ayudó, a los vecinos y a los primeros clientes, con una hora solo para ellos.",
    example: ["El horno ya está encendido", "Abrimos el sábado. El viernes estás tú, los primeros panes y una copa de algo frío.", "Marta y Joel", "Panadería Miga", "Paseo de la Estación 5, Vitoria"],
    words: [
      "La pintura está seca y la caja funciona. Ven a verlo antes que nadie.",
      "{name}, tú subiste cajas por esta escalera. Te toca cortar la cinta. El [día] a las 19:00.",
      "Abrimos el sábado a las 10:00. Si vienes el viernes a las 19:00, abrimos solo para ti.",
    ],
    qa: [
      ["¿A quién invito a una inauguración?", "A los vecinos, a los proveedores, a quien echó una mano y a clientes que vivan cerca. Son quienes vuelven un martes."],
      ["¿Antes o después de abrir al público?", "La tarde de antes es lo mejor. Tus invitados lo ven sin colas, descubres lo que falta y el primer día ya hay algo que contar."],
      ["¿Puedo ofrecer un descuento por venir?", "Sí: en el texto o con un QR que lleve a la oferta. Lo ve cualquiera que tenga el enlace, así que los códigos de un solo uso dáselos a cada persona."],
    ],
  },
  booklaunch: {
    title: "Invitaciones para la presentación de un libro", h1: "Invitaciones para presentar un libro",
    intro: "Una presentación es una lectura, una cola y un vino. Pon la cubierta arriba, di quién conversa con quién y aclara si el libro se puede comprar allí.",
    example: ["«El cuarto de la sal» ya está aquí", "Una lectura corta, una conversación más larga con Tomás Arce y un boli que escribe.", "Elena Marín", "Librería Dedalera", "Calle Mayor 18, Urueña"],
    words: [
      "Tardé seis años en escribirlo. Tú tardarás una tarde en saber por qué. El [día], en [librería].",
      "{name}, sales en los agradecimientos. Ven a buscar la página.",
      "Diez minutos de lectura, lo prometo. Luego vino, y firmo lo que me pongas delante.",
    ],
    qa: [
      ["¿Qué se pone en la invitación a una presentación?", "La cubierta, el título, quién acompaña, la librería y la hora. Añade una frase del libro: dice más que cualquier sinopsis."],
      ["¿Hay que comprar el libro?", "Dilo, sea lo que sea. «Habrá ejemplares a 18 €» quita la duda, y «ven aunque ya lo hayas leído» también."],
      ["¿Y los lectores de otras ciudades?", "Hazles una segunda invitación con el enlace a la emisión o para pedir un ejemplar firmado, y deja la primera para quien pueda estar en la sala."],
    ],
  },
  loveletter: {
    title: "Escribir una carta de amor online, gratis", h1: "Escribe una carta de amor",
    intro: "No tiene que rimar. Necesita una cosa que solo sepáis vosotros, una que nunca hayas dicho y su nombre en el sobre.",
    example: ["Para quien me roba la manta:", "He hecho cuentas: once años, cuatro pisos y una discusión por el mapa en la que tenías razón. Lo repetiría todo, mapa incluido.", "Con frío, pero contigo"],
    words: [
      "No tengo un gran motivo para escribirte. Dormías, la luz daba en tu lado de la cama y pensé: es esto.",
      "Me enamoré de ti un martes de lo más normal. Nunca te he dicho cuál.",
      "Si se me da mal decírtelo en voz alta es porque me miras y se me olvidan las palabras.",
    ],
    qa: [
      ["¿Cómo empiezo una carta de amor?", "Con un momento, no con una declaración. «¿Te acuerdas del autobús, lloviendo?» llega más lejos que «amor de mi vida», y solo puede ser para una persona."],
      ["¿Y cómo la termino?", "Di qué quieres que pase ahora, aunque sea pequeño: «te veo a las ocho», «guárdala». Y firma con el nombre que solo usa esa persona."],
      ["¿Es privada?", "El enlace no aparece en ningún sitio y pedimos a los buscadores que no lo guarden, pero quien lo tenga puede abrirla. Si quieres conservarla, descárgala e imprímela."],
    ],
  },
  thanks: {
    title: "Cartas de agradecimiento gratis online", h1: "Cartas de agradecimiento",
    intro: "Casi todas las notas dan las gracias por una cosa. Las que se guardan cuentan qué cambió esa cosa. Escríbela una vez, pon {name} donde va el nombre y cada quien recibe la suya.",
    example: ["Gracias, {name}", "Por las sillas, por la hora de más y por no decir nada de la tarta. El día fue lo que fue porque estabas.", "Clara y Hugo"],
    words: [
      "Gracias por venir. Y gracias por quedarte hasta apilar la última silla, que eso solo lo vimos nosotros.",
      "El [regalo] ya está en uso. Nos acordamos de ti cada vez que hace ese ruido.",
      "Dijiste que no era nada. Para mí sí lo fue.",
    ],
    qa: [
      ["¿Cuándo se envía un agradecimiento?", "En las dos semanas siguientes a una fiesta y hasta tres meses después de una boda. Más vale tarde que nunca, y no hace falta disculparse."],
      ["¿Cómo doy las gracias a muchos sin copiar y pegar?", "Escribe una carta con {name}, añade la lista y cada persona abre un sobre a su nombre. A las cinco que más se lo merecen, hazles una aparte."],
      ["¿Qué escribo si me regalaron dinero?", "Cuenta en qué se va a convertir. «Ya es la primera noche de nuestro viaje» da las gracias sin nombrar la cantidad."],
    ],
  },
  futureself: {
    title: "Carta a mi yo del futuro: escríbela gratis", h1: "Carta a tu yo del futuro",
    intro: "Escribe lo que te preocupa hoy, cómo es un miércoles cualquiera y qué esperas que haya cambiado. Magic Envelope no guarda la carta hasta una fecha: la abres cuando quieras, así que pon el día en el sobre y el enlace en tu calendario.",
    example: ["Querido yo de los cuarenta:", "Hoy me da miedo la llamada del lunes. Tú ya sabes cómo fue. Espero que sigas nadando y que hayas hecho las paces con mamá.", "Tú, a los treinta"],
    words: [
      "Hoy me preocupan tres cosas. Seguro que solo te acuerdas de una.",
      "No te rías de lo que quería. Yo no sabía lo que tú sabes.",
      "Si no salió bien, espero que por lo menos ya sea una buena historia.",
    ],
    qa: [
      ["¿Se puede enviar en una fecha concreta?", "Por sí sola, no. La carta existe desde que la guardas. Pon el enlace en tu calendario el día que quieras abrirla, o escribe «Abrir en 2036» en el sobre e imprímela."],
      ["¿Sobre qué escribo?", "Detalles corrientes: lo que pagas de alquiler, con quién comiste, la canción que no te quitas de la cabeza. Dentro de diez años sorprenden más que los propósitos."],
      ["¿Puede hacerlo una clase entera?", "Sí. Cada estudiante escribe la suya y guarda el enlace o una copia impresa. No hacen falta cuentas ni correos."],
    ],
  },
  ask: {
    title: "¿Quieres ser mi madrina? Cartas para pedirlo", h1: "Cartas de «¿quieres ser mi…?»",
    intro: "Dama de honor, testigo, madrina, padrino: es una pregunta que se hace una sola vez. Hazla en un sobre con su nombre y deja que conteste ahí mismo.",
    example: ["{name}, tengo una pregunta", "Me sujetaste el pelo en Lisboa y la mano en el hospital. ¿Me sujetas el ramo mientras digo que sí?", "Sara"],
    words: [
      "Puedo hacer esto sin muchas cosas. Sin ti, no. ¿Quieres ser mi [testigo / dama de honor]?",
      "Ya tenemos nombre, cuna y madrina. Dos de las tres todavía no lo saben. ¿Quieres ser una?",
      "El puesto no se paga, el horario es largo y el vestido es verde. ¿Vienes de dama de honor?",
    ],
    qa: [
      ["¿Cómo le pido a una amiga que sea mi dama de honor?", "Antes de anunciar la fecha, de una en una y con un motivo que solo valga para ella. Añade a tus amigas como invitadas, escribe {name} y cada una abre la suya."],
      ["¿Cómo pido que sea madrina o padrino?", "Di qué esperas: alguien en la ceremonia o alguien a quien llamar a las dos de la mañana cuando tenga quince años. Así es más fácil decir que sí, y decirlo en serio."],
      ["¿Y si dice que no?", "Déjale sitio. También puede responder «quizá» o «no», y una línea como «contestes lo que contestes, te quiero allí» pone la amistad por delante."],
    ],
  },
  housewarming: {
    title: "Invitaciones para estrenar casa gratis online", h1: "Invitaciones para estrenar casa",
    intro: "Dirección nueva, la mitad de las cajas cerradas y todo el mundo preguntando cuándo la enseñas. La invitación sirve también para que guarden dónde vives, así que ponle el mapa.",
    example: ["Cuidado con las cajas", "Tenemos mesa, nueve vasos y vistas al canal. Las sillas vienen de camino. Venid igual.", "Lena y Amir", "Tercero B, por fin", "Calle del Canal 27, Valladolid"],
    words: [
      "Nos hemos mudado. El sofá, no. Trae algo donde sentarte y ven a verlo.",
      "{name}, esta es la dirección nueva. El timbre no va: llama a la puerta, o grita.",
      "Pásate cuando quieras entre las 17:00 y las 22:00. Hay visita guiada cada hora y dura cuatro minutos.",
    ],
    qa: [
      ["¿Cuánto espero después de mudarme?", "Entre tres y seis semanas: la cocina funciona y todavía tienes excusa para las paredes vacías."],
      ["¿Qué contesto a «¿qué llevo?»?", "Contéstalo en la invitación, antes de que pregunten. Para eso está el bloque de regalos: «una planta difícil de matar» ayuda más que «nada, con que vengáis»."],
      ["¿Cómo explico cómo se llega?", "El bloque de lugar da a cada invitado un mapa y la ruta. Deja para el texto lo que un mapa no sabe: el timbre, el piso, el perro."],
    ],
  },
  christmas: {
    title: "Invitaciones para la cena de Navidad gratis", h1: "Invitaciones de Navidad",
    intro: "En diciembre todo el mundo tiene tres cenas la misma noche. Gana la invitación que llega primero, con hora y con quién trae el turrón.",
    example: ["Nochebuena en casa de la tía Jose", "Ya están fuera los platos buenos. Cenamos a las 21:00, a las 23:00 los niños hacen su función y nadie coge el coche.", "Tía Jose", "La casa amarilla", "Calle del Huerto 6, Soria"],
    words: [
      "Hay una silla con tu nombre. De verdad: los niños han hecho los carteles.",
      "{name}, la cena de empresa es el día 18. Ningún discurso de más de dos minutos.",
      "Amigo invisible, hasta 15 €, y que no haga ruido. Cenamos a las 21:30.",
    ],
    qa: [
      ["¿Cuándo se envía la invitación de la cena de empresa?", "A mediados de noviembre. Los jueves y viernes de diciembre son lo primero que se llena, en las agendas y en los restaurantes."],
      ["¿Cómo organizo quién trae qué?", "Usa el programa como lista: entrantes, Pili; postre, Jose. Todos ven la misma y, si cambia, no hay que mandar otro mensaje."],
      ["¿Sirve para la noche de Reyes o Nochevieja?", "Sí. Cambia la fecha y el título. Para Reyes, «a las 20:00 pasan Sus Majestades» en el programa y chocolate a las 21:00."],
    ],
  },
  halloween: {
    title: "Invitaciones de Halloween gratis online", h1: "Invitaciones de Halloween",
    intro: "Una invitación de Halloween tiene que inquietar un poco y dejar clarísimas dos cosas: si el disfraz es obligatorio y a qué hora se recoge a los niños.",
    example: ["Pasa. La puerta ya está abierta.", "El disfraz es obligatorio. Quien venga de calle baja primero al sótano.", "Los de arriba", "El número 13", "Callejón del Cuervo 13, Cuenca"],
    words: [
      "La última persona en irse el año pasado todavía no se ha ido. Ven a buscarla.",
      "{name}, sabe dónde vives. Nosotros solo tenemos tu teléfono. El [día] a las 22:00.",
      "De 17:30 a 19:30, caramelos y fantasmas pequeños. Desde las 22:00, quien no tema a la oscuridad.",
    ],
    qa: [
      ["¿Cómo propongo un tema para los disfraces?", "Con el bloque de vestimenta y unas cuantas fotos. «Cine de terror antes de 1990» da ideas. «Venid disfrazados» da once brujas."],
      ["¿Una sola fiesta para niños y adultos?", "Dos horarios en la misma invitación funcionan bien, como en el tercer texto. Si la noche va a dar miedo de verdad, haz otra aparte."],
      ["¿Qué estilos pegan con Halloween?", "Noche de miedo tiene el cielo y la luna; Gótico, letra de iglesia antigua; Cine, el telón rojo para una noche de películas."],
    ],
  },
  savethedate: {
    title: "Save the date gratis online", h1: "Save the date",
    intro: "Un save the date dice tres cosas: quién, cuándo y más o menos dónde. Lo demás espera a la invitación. Envíalo en cuanto la fecha sea segura, y ni un día antes.",
    example: ["Guardad el 19 de septiembre", "Nos casamos en Cadaqués. La invitación de verdad llegará más adelante. De momento, no reservéis nada.", "Bea y Carlos", "Junto al mar", "Cadaqués, Girona"],
    words: [
      "Reserva la fecha: [fecha], en [pueblo]. La invitación llegará luego. Los discursos, por desgracia, también.",
      "{name}, antes de que pidas las vacaciones: [fecha]. Nos casamos y vienes.",
      "Tenemos fecha, sitio y ninguna idea sobre las flores. Apúntatelo.",
    ],
    qa: [
      ["¿Con cuánta antelación se envía?", "Entre seis y ocho meses, y hasta un año si es fuera o en un puente. Si faltan menos de cuatro meses, sáltatelo y manda la invitación."],
      ["¿Tengo que invitar a quien lo recibe?", "Sí. Es una promesa: mándalo solo a quien esté seguro en la lista final."],
      ["¿Puedo convertirlo después en la invitación?", "Sí. Añade las horas, el mapa y la confirmación en el mismo y pulsa Actualizar: el enlace que guardaron abre ya la invitación completa, con la misma lista de invitados."],
    ],
  },
  baptism: {
    title: "Invitaciones de bautizo gratis online", h1: "Invitaciones de bautizo",
    intro: "Un bautizo tiene dos sitios y dos horas: la iglesia, donde se nota si llegas tarde, y la comida, donde no. Pon las dos en el programa y di quiénes son los padrinos.",
    example: ["El bautizo de Olivia", "A las doce en la pila y a las dos en la mesa. Sus padrinos son Ana y Guille, y ella no ha prometido nada.", "Cata y Jaime", "Iglesia de San Millán", "Plaza de San Millán, Segovia"],
    words: [
      "El [día] bautizamos a [nombre] y queremos que esté la gente que va a verle crecer.",
      "La ceremonia es a las 12:30 y es corta. La comida es a las 14:30 y no lo es.",
      "{name}, cogiste a [bebé] en brazos antes que nadie. Ven a ver cómo se moja.",
    ],
    qa: [
      ["¿En nombre de quién va la invitación?", "De los padres, o del bebé si os hace gracia: «me llamo Olivia y me bautizan». Nombrar a los padrinos es un detalle, porque ellos no pueden hacerlo."],
      ["¿Cómo invito a alguien solo a la comida?", "Haz dos invitaciones. Duplicar una lleva un minuto, y nadie lee sobre una parte a la que no está invitado."],
      ["¿Sirve como recordatorio?", "Descárgala como imagen e imprímela: con la fecha, la iglesia y los nombres, pasa directa al álbum o acompaña a los detalles."],
    ],
  },
  communion: {
    title: "Invitaciones de comunión gratis online", h1: "Invitaciones de comunión",
    intro: "La comunión es la primera fiesta que un niño ayuda a preparar de verdad. Deja que elija el color y el título, y quédate tú con la iglesia, la comida y los horarios.",
    example: ["Mi primera comunión", "Me sé todas las canciones y solo me pongo nerviosa en la segunda. Después hay comida y castillo hinchable.", "Gracia", "Parroquia de la Sagrada Familia", "Calle de la Abadía 2, Almería"],
    words: [
      "Hago la primera comunión y quiero que salgas en la foto. Con cariño, [nombre].",
      "[Nombre] hace la comunión el [día]. La misa es a las 12:00 y la comida a las 14:30, en [restaurante].",
      "{name}, la abuela hace la tarta y papá el discurso. Ven por la tarta.",
    ],
    qa: [
      ["¿Cuándo se envían las invitaciones de comunión?", "Unos dos meses antes. Los fines de semana de mayo coinciden con otras comuniones, y hay familias que tienen que elegir."],
      ["¿Cómo digo lo del regalo?", "Con una pista en el bloque de regalos: una idea, una lista o «con que vengas basta». La gente lo agradece, porque es lo primero que se pregunta."],
      ["¿Puede hacerla el niño o la niña?", "Sí, contigo al lado. Elegir estilo y escribir el título es lo divertido, y no hay que crear cuenta ni pagar nada."],
    ],
  },
  quinceanera: {
    title: "Invitaciones de XV años gratis online", h1: "Invitaciones de XV años",
    intro: "Misa, vals, cena y una corte que necesita saber qué ponerse. Unos quince llevan más logística que muchas bodas, y toda cabe detrás de un sobre.",
    example: ["Los quince de Valeria", "La misa es a las cinco, el vals a las ocho y después la pista es de todos.", "Valeria y sus papás", "Salón Las Palmas", "Avenida Reforma 812, Puebla"],
    words: [
      "Una noche, un vals y toda la gente que me vio crecer. Acompáñame en mis quince.",
      "Con la bendición de Dios y el apoyo de mis padres, te invito a celebrar mis XV años.",
      "{name}, eres parte de mi corte. El ensayo es el [día] y el color es [color]. No llegues tarde al vals.",
    ],
    qa: [
      ["¿Cómo le digo a la corte qué ponerse?", "Con el bloque de vestimenta y fotos del color y el corte. Haz una invitación aparte para damas y chambelanes, con los ensayos en el programa."],
      ["¿Se nombra a los padrinos?", "Sí, es su lugar de honor. Lo habitual es un texto que diga «con el apoyo de mis padrinos» y sus nombres."],
      ["¿Qué diferencia hay entre recepción y vals en el horario?", "Muchos invitados llegan directo al salón. Pon la misa, la recepción, la entrada y el vals con su hora, y nadie se perderá el momento importante."],
    ],
  },
};
