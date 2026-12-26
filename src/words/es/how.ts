import type { Format } from "../format.ts";
import type { CityFacts } from "../../know/facts.ts";
import type { Rules } from "../en/how.ts";
import { at } from "./time.ts";

const rule = (r: Rules, f: Format) =>
  `Una ciudad entra solo cuando al menos el ${f.percent(r.minReadable)} de los baños de su lista que cualquiera puede usar, que funcionan y que son algo más que un urinario tienen un horario que podemos leer.`;

export const how = {
  title: "Cómo lo sabemos",
  loading: "Cargando las listas.",
  intro: (date: string) =>
    `Esta página explica cómo decide el mapa qué iluminar, cómo se mide un recorrido a pie, de dónde sale la lista de cada ciudad y qué errores se le conocen. Cada cifra de la página se cuenta a partir de las listas cuando se construye el sitio, o en tu navegador cuando las listas se han cargado. Tomamos las listas el ${date}.`,
  contents: "En esta página",
  sections: {
    rules: "Qué significa «figura como abierto»",
    walk: "Cómo se mide el recorrido a pie",
    lists: "Las listas, una por una",
    night: "La noche, comprobada",
    privacy: "Qué hace la página con tu ubicación",
    wrong: "Avisar a una ciudad de que una entrada es errónea",
    numbers: "Las cifras como archivo",
    credits: "Créditos y licencias",
    missing: "Tu ciudad no está",
  },
  rules: {
    lead: "El mapa cuenta lo que dice una lista y nada más. Un baño figura como abierto en un minuto dado cuando se cumple todo esto:",
    all: [
      "Está en la lista de la propia ciudad, y no solo en OpenStreetMap.",
      "La lista no lo da por cerrado ni por fuera de servicio.",
      "Puede usarlo cualquiera. No es solo para clientes, ni un lugar donde haya que pedir el acceso.",
      "No es solo un urinario.",
      "El horario de la lista, para esa fecha y ese minuto, lo incluye.",
      "Ninguna segunda fuente que hayamos consultado dice lo contrario.",
    ],
    shutTitle: "Figura como cerrado y figura como fuera de servicio",
    shut: "Un baño figura como cerrado cuando su horario se puede leer y deja fuera ese minuto. Figura como fuera de servicio cuando la lista lo da por cerrado o por fuera de servicio. Ninguno de los dos ilumina una calle.",
    unknownTitle: "Horario desconocido",
    unknownLead:
      "Un baño se dibuja con horario desconocido cuando la lista no permite decidirlo. Ocurre cuando:",
    unknown: (r: Rules) => [
      "La lista no da ningún horario.",
      "La lista da un horario con palabras que no sabemos leer. En la tabla de más abajo se cuentan.",
      "Es un café, un mostrador de recepción u otro lugar donde hay que pedir el acceso, o un baño para clientes.",
      "Está en OpenStreetMap y no en la lista de la ciudad.",
      "La fecha es un día festivo en esa ciudad. Los baños que la lista da como abiertos las 24 horas siguen figurando como abiertos, y también los de las listas que dicen qué pasa en los festivos. Todo lo demás tiene horario desconocido.",
      `La lista tiene más de ${r.staleDays} días de antigüedad en esa fecha. Pasados ${r.deadDays} días no se ilumina nada y todos los baños tienen horario desconocido.`,
      "Hay un filtro activado (sin escalones, gratis o con cambiador) y la lista no lo dice. Un baño que la lista dice que no cumple la condición queda fuera del recuento.",
    ],
    newYork:
      'Nueva York tiene una regla propia. La lista de Parks da la mayoría de los baños como "8am-4pm, Open later seasonally". Del 1 de abril al 31 de octubre tratamos las horas fuera de 8:00 a 16:00 como horario desconocido. Del 1 de noviembre al 31 de marzo las damos por cerradas. La división sigue la definición que da el propio Parks Department de sus baños de temporada.',
    dark: "La parte oscura del mapa significa que ningún baño figura como abierto a esa distancia a pie. No significa que allí no haya ningún baño. Las listas también incluyen urinarios, y nunca se cuentan.",
    tableTitle: "Qué contiene cada lista",
    columns: [
      "Ciudad",
      "Entradas",
      "Fuera de servicio",
      "Pueden iluminar una calle",
      "Horario legible",
    ],
    rule,
    caption: (r: Rules, f: Format) =>
      `Las entradas de solo urinario no cuentan en ninguna columna. «Fuera de servicio» cuenta las entradas que la lista da por cerradas o por fuera de servicio. «Pueden iluminar una calle» cuenta las entradas en funcionamiento que puede usar cualquiera: no entran los cafés colaboradores ni los baños solo para clientes. «Horario legible» es la parte de esas entradas cuyo horario podemos leer. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `El recorrido se mide por las calles y los caminos de OpenStreetMap, a ${f.number(r.pace)} metros por segundo, o a ${f.number(r.slowPace)} cuando eliges un paso lento. Un recorrido de ${f.number(minutes)} minutos equivale a ${f.number(Math.round(minutes * 60 * r.pace))} metros, o a ${f.number(Math.round(minutes * 60 * r.slowPace))} metros a paso lento. Se usa el mismo paso para todo el mundo.`,
    join: (r: Rules) =>
      `Un baño se asocia a la calle más cercana que esté a menos de ${r.snapMetres} metros, nunca a través del agua ni de una vía por la que nadie pueda caminar, como una autopista. Se suma el tramo desde la puerta hasta esa calle. Un baño de OpenStreetMap que está a menos de ${r.sameMetres} metros de uno de la lista se toma por el mismo baño.`,
    inTime:
      "El reloj corre mientras caminas. Una calle se ilumina solo cuando el baño sigue figurando como abierto cuando llegues. En los últimos minutos antes del cierre, las calles iluminadas se encogen hacia la puerta.",
    leftOutTitle: "Lo que el recorrido deja fuera",
    leftOut: [
      "Semáforos y esperas en los pasos de peatones.",
      "Colas en la puerta.",
      "Escaleras y cuestas. Se usan los escalones que OpenStreetMap tiene cartografiados, y no se añade tiempo por ellos.",
      "Si el camino hasta el baño tiene escalones. El filtro «sin escalones» se refiere al baño, tal como lo describe la lista. El recorrido evita entonces los escalones que OpenStreetMap conoce. No sabe nada de bordillos, cuestas empinadas ni ascensores averiados, así que un baño sin escalón puede tener un camino que sí los tenga.",
      "El clima, la iluminación de la calle y si una calle parece segura.",
    ],
    unjoined:
      "Algunos baños de la lista no se han podido asociar a ninguna calle por la que se pueda caminar. Están en las listas y en los recuentos, y nunca iluminan una calle.",
    figure: {
      label: "Un punto, un baño y una calle que se acaba entre los dos",
      corner: "Tu punto",
      toilet: "Figura como abierto",
      end: "La calle se acaba",
      block: "Edificios",
      minutes: (n: number, f: Format) =>
        n === 1 ? "1 minuto" : `${f.number(n)} minutos`,
      line: "Línea recta",
      route: "El recorrido",
      caption: (straight: string, walk: string, straightMin: string, walkMin: string) =>
        `En línea recta, el baño está a ${straight} del punto (${straightMin} a pie). La calle en la que está el punto se acaba antes de llegar, así que el recorrido da la vuelta hasta la última calle transversal y continúa desde allí: ${walk} (${walkMin} a pie). El mapa usa el recorrido. Por eso un baño que parece cercano puede dejar a oscuras tu calle.`,
    },
    distanceTable: {
      columns: [
        "Ciudad",
        "Extracto de OpenStreetMap del",
        "Longitud de calles",
        "Baños de la lista sin calle asociada",
      ],
      km: (km: number, f: Format) => `${f.number(km)} km`,
    },
  },
  lists: {
    intro:
      "Cada lista la mantiene la ciudad o quien gestiona sus baños. Reducimos cada lista a un solo formato: leemos su horario, fusionamos las entradas que están en el mismo sitio y marcamos una como cerrada cuando la propia nota de la lista lo dice. No añadimos ningún baño ni cambiamos ningún horario. Las listas se descargan de nuevo cada noche, y un archivo se reescribe solo cuando algo ha cambiado. Cada ciudad es una fila. Ábrela para ver la fuente, la licencia, el texto de atribución y los errores que se le conocen.",
    row: {
      entries: (f: Format, n: number) =>
        `${f.number(n)} ${f.plural(n, { one: "entrada", other: "entradas" })}`,
      late: (f: Format, n: number, time: string) =>
        `${f.number(n)} ${n === 1 ? "figura como abierto" : "figuran como abiertos"} ${at(time)}`,
      taken: (date: string) => `Descargada el ${date}`,
    },
    short: (f: Format, n: number, atNight: number, time: string) =>
      `Esta lista tiene ${f.number(n)} ${f.plural(n, { one: "baño que puede iluminar", other: "baños que pueden iluminar" })} una calle${
        atNight === 0
          ? `, y ninguno figura como abierto ${at(time)}`
          : `, y ${f.number(atNight)} de ellos ${atNight === 1 ? "figura como abierto" : "figuran como abiertos"} ${at(time)}`
      }. Lo que el mapa muestra aquí son esos baños y las calles que los rodean. No es un mapa de la ciudad.`,
    kept: (owner: string) => `, mantenida por ${owner}. Licencia: `,
    credit: (text: string) => `Texto de atribución: ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `La descargamos el ${fetched}. Quien la mantiene la modificó por última vez el ${changed}.`
        : `La descargamos el ${fetched}. La lista no lleva fecha de modificación, así que no podemos demostrar que quien la mantiene la haya modificado en el último año.`,
    old: (days: number) =>
      `Esta lista tenía ${days} días de antigüedad en el momento de leerla.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} entradas. Para el ${day}, la lista da ${f.number(c.openAt23)} como abiertos ${at(late)} y ${f.number(c.openAt4)} ${at(early)}.`,
    wrongTitle: "Errores y omisiones conocidos",
    report: "Avisa a quien la mantiene de que una entrada es errónea:",
    noReport: "La lista no da ninguna dirección de contacto para avisos. Su página:",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} sucursales de bibliotecas públicas publican su horario de martes y jueves como "10:00 pm - 7:00 pm" donde quería decir 10:00 am. Consultamos todas esas páginas: cierran entre las 6 y las 8 de la tarde un miércoles. Nuestro programa de lectura rechaza un intervalo así y cada una de estas entradas queda marcada como contradicha.`,
        "Hudson River Park da en su propia página un horario más corto que el de la lista de la ciudad para los baños de Pier 45 y de Chelsea Waterside.",
        'La mayoría de los baños de Parks figuran con "8am-4pm, Open later seasonally". Ninguna página que no sea la de la propia ciudad dice que en invierno cierran después de las cuatro. La página de Bryant Park da horarios más tardíos, así que la lista se equivoca ahí.',
        "Grand Central Terminal y Moynihan Train Hall tienen baños públicos que esta lista no recoge con horario.",
        "Las canchas de tenis y los campos de golf son locales para clientes. A un desconocido pueden pedirle que pague o no dejarle entrar.",
      ],
      paris: () => [
        'En una muestra de entradas, 2 llevan un intervalo de relleno: "00h00 - 01h00" y "06h00 - 06h02".',
        "No pudimos comprobar ninguna sanisette una por una, porque nadie más escribe sobre una sola.",
      ],
      berlin: () => [
        "El propio archivo de la ciudad dice que algunos baños de 24 horas cierran con heladas fuertes. La lista no tiene ningún campo para eso, así que siguen figurando como abiertos.",
      ],
      vienna: () => [
        'Un baño de Donauinsel figura abierto las 24 horas, y el registro de la propia ciudad lo marca como "Wintersperre" (cierre invernal) en una columna que no leemos.',
        "El baño atendido por personal de Stephansplatz figura abierto las 24 horas. Wiener Linien dice que el horario con personal termina antes, y que de noche solo queda en uso una cabina accesible con llave Euro.",
      ],
      munich: () => [
        "El operador se negó a abrir las 24 horas los baños de las estaciones principales de U-Bahn. Un informe del ayuntamiento da su horario de 6:00 a 24:00 y no nombra los que revisamos.",
      ],
      lyon: () => [
        "La Place Guichard figura abierta de 6:00 a 2:00. La oficina de turismo da de 6:00 a 22:00.",
      ],
      hongkong: () => [
        'Todas las entradas con horario dicen "24 hours". El departamento dijo al Consejo Legislativo en diciembre de 2023 que sus baños públicos están en uso las 24 horas del día y son gratuitos. La lista no tiene precio, así que «gratis» se apoya en ese documento.',
        "Muchas entradas se editaron por última vez hace años. El departamento gestiona los baños y publica el registro él mismo, así que una entrada sin cambios sigue contando, y la fecha se muestra con el baño.",
        "No se fija ningún día festivo para Hong Kong, porque todas las entradas con horario dicen 24 horas.",
      ],
    } as Record<string, (c: CityFacts, f: Format) => string[]>,
  },
  night: {
    lead: "Una calle iluminada a las 23:00 se apoya en una sola línea de una lista. El 26 de diciembre de 2026 buscamos una segunda fuente para los baños que las listas dan como abiertos de noche.",
    method: [
      "En Nueva York miramos todas las entradas que figuran como abiertas a las 23:00 o a las 04:00 un miércoles de diciembre, y una muestra de baños de Parks con horario de 8:00 a 16:00. En las demás ciudades sacamos 25 entradas al azar entre las activas, con una semilla fija, para que el sorteo se pueda repetir.",
      "Para cada entrada buscamos una página escrita por alguien que no fuera quien mantiene la lista: el operador, el parque o la estación, una página del ayuntamiento, una noticia o un directorio de lugares con horario. Anotamos la dirección web, la fecha y unas palabras.",
      "Un veredicto es «confirmada» cuando una segunda fuente da un horario que incluye ese momento. Es «contradicha» cuando una segunda fuente dice que está cerrado entonces, o que la entrada no es lo que dice la lista. Es «nada encontrado» cuando no hay ninguna página utilizable, o las páginas no coinciden.",
      "No usamos OpenStreetMap como segunda fuente. Tampoco contamos los mapas de baños que copian los datos abiertos de la ciudad.",
    ],
    tableTitle: "Qué resultó",
    columns: [
      "Ciudad",
      "Entradas comprobadas",
      "Confirmadas",
      "Contradichas",
      "Nada encontrado",
    ],
    nightTitle: "Figuran como abiertos de noche",
    nightColumns: ["Ciudad", "A las 23:00", "A las 04:00"],
    nightCaption: (date: string) =>
      `Baños que figuran como abiertos el ${date}, sin contar las entradas contradichas.`,
    limits: [
      "Nadie ha ido a comprobarlo en persona. Un veredicto dice lo que decía una página el 26 de diciembre.",
      "Muchos locales tienen un horario especial entre el 24 de diciembre y el 1 de enero. Solo usamos la página de esos días cuando mostraba un miércoles normal.",
      "De la mayoría de las entradas de la muestra no encontramos nada. Una frase que diga que un baño de París, Berlín, Viena, Múnich o Lyon figura como abierto de noche se apoya solo en la lista.",
    ],
  },
  privacy: {
    lead: "Este sitio consiste solo en archivos estáticos. Ningún servidor recibe nada tuyo. Esto es lo que hace la página con tu ubicación:",
    items: [
      "Pide tu ubicación al navegador solo cuando pulsas el botón correspondiente, y el navegador te pregunta antes.",
      "Convierte la ubicación en un punto del mapa dentro de tu navegador. Si estás fuera de la ciudad, lo dice y no hace nada más.",
      "No envía la ubicación a ninguna parte. Una vez cargada la página, solo pide el archivo de calles y la lista de una ciudad cuando cambias de ciudad, y las listas y numbers.json en esta página y en Al caer la noche. Todo el mundo recibe los mismos archivos. La política de seguridad de contenido de la página solo permite conexiones con este sitio.",
      "No pone cookies ni guarda ajustes, cuentas ni analítica. El navegador guarda una copia de los archivos del propio sitio y de las ciudades y listas que has mirado, para que la página se abra sin conexión. Nada de eso contiene datos sobre ti.",
      "El punto que eliges, ya sea tocando el mapa, buscando un lugar o usando tu ubicación, se añade a la dirección de la página después del #, junto con los minutos, la hora y los filtros. Los navegadores no envían lo que viene después del #. Un enlace que copies incluye ese punto, así que envía el enlace solo si no te importa enviar ese lugar.",
      "Las imágenes que puedes guardar muestran la ciudad, la hora y el recuento. Nunca muestran una ubicación.",
    ],
  },
  wrong: {
    text: "Cada baño del mapa tiene un enlace a la página donde quien lo mantiene recibe avisos. Más arriba se nombra a quien mantiene cada lista, con esa dirección donde existe. Este sitio no recibe avisos ni guarda ninguno. Cuando escribas, indica el nombre del baño, el día y la hora, y lo que viste.",
  },
  numbers: {
    text: (monday: string, saturday: string, sunday: string) =>
      `Los recuentos y porcentajes de este sitio están en un solo archivo, para el ${monday}, el ${saturday} y el ${sunday}, hora a hora, con el filtro «sin escalones» y sin él. Se genera a partir de los mismos archivos que sirve el sitio.`,
    link: "numbers.json",
  },
  credits: {
    osm: "Las calles, el agua, los parques y los nombres vienen de OpenStreetMap, © colaboradores de OpenStreetMap, con la Open Database Licence.",
    fonts:
      "Las tipografías son Newsreader y Schibsted Grotesk, ambas con la SIL Open Font Licence.",
    code: "El código tiene licencia MIT. Los archivos de calles tienen la Open Database Licence. Cada lista conserva la licencia de quien la mantiene, indicada en su sección de más arriba.",
    madeBy: "Hecho por",
    author: "Amar Kushwaha",
    authorUrl: "https://amarkushwaha.com",
  },
  missing: {
    lead: "Una ciudad entra cuando se cumple todo esto:",
    needs: (r: Rules, f: Format) => [
      "Su propia lista cubre toda la ciudad.",
      rule(r, f),
      "Su licencia permite reutilizarla.",
      "Se modificó en el último año, o es un registro que se mantiene al día.",
      "La mantiene la ciudad o quien gestiona los baños, y no voluntarios.",
    ],
    none: "No hay un modo para el resto de lugares. Sin lista, no hay ciudad.",
    leftTitle: "Ciudades que miramos y dejamos fuera",
    leftDate: "A 26 de diciembre de 2026:",
    left: [
      "Londres: horario legible en 638 de 1919 entradas en funcionamiento, el 33 %. Edimburgo y York venían de la misma fuente, con horario en una cuarta parte aproximadamente.",
      "Ámsterdam: las condiciones de la ciudad permiten la reutilización y el registro está al día, pero solo 21 de las 43 entradas que podrían iluminar una calle tienen un horario legible, el 49 %.",
      'Edmonton: 79 de 135 entradas que podrían iluminar una calle tienen un horario legible, el 58,5 %, porque no se lee una entrada que dice "Hours may vary". La vista de mapa de la propia ciudad todavía dice "Accurate as of March 22, 2018".',
      "Ottawa: 76 de 186 entradas que podrían iluminar una calle tienen un horario legible, el 40,9 %. Los edificios de los parques están marcados como estacionales sin indicar el mes.",
      "Toronto: la lista dice cada día qué baños están cerrados por la temporada, pero solo 66 de sus 221 entradas en funcionamiento, el 29,9 %, dan horario. Puede que cambie en primavera.",
      "La Haya: el registro no lleva ninguna licencia.",
      'Canberra: la licencia no está confirmada, y 106 de 229 entradas dicen "during sport bookings/reserve hours", lo que deja legible alrededor del 54 %.',
      "Melbourne, Helsinki, Adelaida, Barcelona y Taipéi: las listas no tienen horario.",
      "Seúl: la entrada más reciente del archivo nacional es de 2020, así que no se mantiene al día.",
      "Sídney: la única copia a la que pudimos llegar no lleva ninguna licencia.",
      "Zúrich y Hamburgo: los servidores no respondieron, así que no se leyeron las listas.",
    ],
    letterTitle: "Un texto para enviar a un ayuntamiento",
    letterNote: "Pulsa el texto para seleccionarlo entero.",
    letter: [
      "Asunto: Baños públicos como datos abiertos",
      "A quien corresponda:",
      "Minutes to go es un mapa gratuito que muestra, hora a hora, qué calles quedan a pocos minutos a pie de un baño público. Solo puede usar listas que la propia ciudad publica.",
      "Les pedimos que publiquen los baños públicos de la ciudad como un archivo de datos abiertos con una fila por baño: su nombre, dirección y coordenadas, si funciona, quién puede usarlo y su horario de cada día de la semana, incluidas las noches y los días festivos. Les pedimos también que añadan una licencia que permita la reutilización y la fecha del último cambio, y que mantengan el archivo al día.",
      "Gracias.",
      "Un saludo.",
    ],
  },
};
