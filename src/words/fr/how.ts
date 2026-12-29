import type { Format } from "../format.ts";
import type { CityFacts } from "../../know/facts.ts";
import type { Rules } from "../en/how.ts";

const ADDED: [RegExp, string][] = [
  [
    /Data changed: opening hours read into another format, entries at one spot merged\./,
    "Données modifiées : horaires lus dans un autre format, entrées d’un même lieu fusionnées.",
  ],
  [
    /This adapted list is made available under the ODbL\./,
    "Cette liste adaptée est mise à disposition sous licence ODbL.",
  ],
  [
    /The City does not warrant that the data are complete or accurate, and the dataset page says it may not reflect real-time conditions\./,
    "La Ville ne garantit pas que les données sont complètes ou exactes, et la page du jeu de données dit qu’elles peuvent ne pas refléter la situation en temps réel.",
  ],
  [
    /Hours and places are shown as the list gives them\./,
    "Les horaires et les lieux sont montrés tels que la liste les donne.",
  ],
  [/The licence asks for no credit\./, "La licence n’exige aucune mention."],
];

/** The credit line as the licence words it, with the sentences we added put into French. */
const creditText = (text: string) =>
  ADDED.reduce((out, [from, to]) => out.replace(from, to), text);

const rule = (r: Rules, f: Format) =>
  `Une ville n’est retenue que si au moins ${f.number(Math.round(r.minReadable * 100))} % des toilettes de sa liste qui fonctionnent, que la liste ne marque ni comme réservées aux clients ni comme un endroit où l’on demande, et qui sont autre chose qu’un urinoir ont des horaires que nous savons lire.`;

export const how = {
  title: "Sources et méthode",
  loading: "Chargement des listes.",
  intro: (date: string) =>
    `Cette page explique comment la carte décide ce qu’elle éclaire, comment une marche est mesurée, d’où vient la liste de chaque ville et ce qu’on y sait d’erroné. Chaque chiffre est compté à partir des listes à la construction du site, ou dans votre navigateur une fois les listes chargées. Les listes ont été récupérées le ${date}.`,
  contents: "Sur cette page",
  sections: {
    rules: "Ce que veut dire « indiquée comme ouverte »",
    walk: "Comment la marche est mesurée",
    lists: "Les listes, une par une",
    night: "La nuit, vérifiée",
    privacy: "Ce que la page fait de votre position",
    wrong: "Signaler à une ville qu’une entrée est fausse",
    numbers: "Les chiffres en fichier",
    credits: "Crédits et licences",
    missing: "Votre ville n’y figure pas",
  },
  rules: {
    lead: "La carte rapporte ce que dit une liste, rien de plus. Des toilettes sont indiquées comme ouvertes à une minute donnée lorsque tout ceci est vrai :",
    all: [
      "Elles figurent sur la liste de la ville elle-même, et pas seulement sur OpenStreetMap.",
      "La liste ne les donne pas comme fermées ou hors service.",
      "La liste ne dit pas qu’elles sont réservées aux clients ni qu’il faut demander pour y entrer. Quand la liste ne dit rien de qui peut les utiliser, nous les comptons, et la fiche précise que la liste ne le dit pas. Certaines de ces toilettes se trouvent dans des lieux qui servent des clients, comme des stations-service, des snacks ou des équipements sportifs. Elles figurent sur la liste de la ville elle-même : elles restent donc dans le chiffre, et la fiche dit de quel genre de lieu il s’agit.",
      "Ce n’est pas un simple urinoir.",
      "Les horaires de la liste, pour cette date et cette minute, les comprennent.",
      "Aucune seconde source que nous avons consultée ne dit le contraire.",
    ],
    shutTitle: "Indiquées comme fermées, et indiquées comme hors service",
    shut: "Des toilettes sont indiquées comme fermées quand leurs horaires sont lisibles et ne comprennent pas cette minute. Elles sont indiquées comme hors service quand la liste les donne pour fermées ou hors service. Ni les unes ni les autres n’éclairent une rue.",
    unknownTitle: "Horaires inconnus",
    unknownLead:
      "Des toilettes sont dessinées en horaires inconnus quand la liste ne permet pas de trancher. C’est le cas quand :",
    unknown: (r: Rules) => [
      "La liste ne donne aucun horaire pour elles.",
      "La liste donne des horaires en des termes que nous ne savons pas lire. Nous les comptons dans le tableau ci-dessous.",
      "La liste dit que c’est un café, un comptoir d’accueil ou un autre endroit où l’on demande, ou des toilettes pour les clients.",
      "Elles sont sur OpenStreetMap et pas sur la liste de la ville.",
      "La date est un jour férié dans cette ville. Les toilettes que la liste donne ouvertes jour et nuit restent indiquées comme ouvertes, de même que celles pour lesquelles la liste dit ce qui se passe les jours fériés. Tout le reste est en horaires inconnus.",
      `La liste a plus de ${r.staleDays} jours à cette date, comptés depuis le jour où nous l’avons lue et non depuis la dernière modification par son propriétaire. Au-delà de ${r.deadDays} jours, rien n’est éclairé et toutes les toilettes sont en horaires inconnus.`,
      "Un filtre est activé (de plain-pied, gratuites ou table à langer) et la liste ne dit rien. Des toilettes dont la liste dit qu’elles n’ont pas cet équipement sortent du décompte.",
    ],
    newYork:
      "Une règle de New York demande une phrase à part. La liste des Parks donne la plupart des toilettes comme « 8am-4pm, Open later seasonally » et ne nomme aucun mois. Les définitions d’indicateurs du Parks Department, dans le Mayor’s Management Report, comptent les toilettes en service « from April 1st to October 31st », et les pages des Parks n’en disent pas plus que « open later seasonally ». Du 1er avril au 31 octobre, nous traitons donc les heures en dehors de 8 h à 16 h comme des horaires inconnus, et du 1er novembre au 31 mars comme indiquées fermées. Les mois sont les nôtres, tirés de ce rapport.",
    newYorkSource: "Les définitions d’indicateurs du Parks Department",
    dark: "La partie sombre de la carte veut dire que rien n’est indiqué comme ouvert dans les minutes que vous avez choisies. Cela ne veut pas dire qu’il n’y a pas de toilettes. Les urinoirs figurent aussi dans les listes, et ils ne sont jamais comptés.",
    tableTitle: "Ce que contient chaque liste",
    columns: [
      "Ville",
      "Entrées",
      "Hors service",
      "Peuvent éclairer une rue",
      "Horaires lisibles",
    ],
    rule,
    caption: (r: Rules, f: Format) =>
      `Les entrées qui ne sont que des urinoirs sont exclues de toutes les colonnes. « Hors service » compte les entrées que la liste donne pour fermées ou hors service. « Peuvent éclairer une rue » compte les entrées qui fonctionnent et que la liste ne marque ni comme réservées aux clients ni comme un endroit où l’on demande : les cafés partenaires et les toilettes réservées aux clients n’en font pas partie. « Horaires lisibles » est la part de ces entrées dont nous savons lire les horaires. ${rule(r, f)}`,
    share: (n: number, of: number, f: Format) => f.percent(of > 0 ? n / of : 0),
  },
  walk: {
    pace: (r: Rules, f: Format, minutes: number) =>
      `Une marche se mesure le long des rues et des chemins d’OpenStreetMap, à ${f.number(r.pace)} mètre par seconde, ou ${f.number(r.slowPace)} quand vous choisissez une marche lente. Une marche de ${f.number(minutes)} minutes fait ${f.number(Math.round(minutes * 60 * r.pace))} mètres, ou ${f.number(Math.round(minutes * 60 * r.slowPace))} mètres en marchant lentement. Le même pas est utilisé pour tout le monde.`,
    join: (r: Rules) =>
      `Des toilettes sont rattachées à la rue la plus proche dans un rayon de ${r.snapMetres} mètres, jamais en traversant l’eau ni une route où personne ne peut marcher, comme une autoroute. Quand leur adresse nomme une autre rue qui passe presque aussi près, elles sont rattachées à celle-là aussi. La marche entre la porte et cette rue compte. Des toilettes d’OpenStreetMap situées à moins de ${r.sameMetres} mètres de toilettes de la liste sont considérées comme les mêmes.`,
    inTime:
      "L’horloge tourne pendant que vous marchez. Une rue n’est éclairée que si les toilettes restent indiquées comme ouvertes jusqu’à votre arrivée. Dans les dernières minutes avant la fermeture, les rues éclairées se resserrent autour de la porte.",
    leftOutTitle: "Ce que la marche laisse de côté",
    leftOut: [
      "Les feux et l’attente aux passages piétons.",
      "Les files d’attente à la porte.",
      "Les escaliers et les pentes. Les marches qu’OpenStreetMap a cartographiées sont utilisées, sans temps ajouté.",
      "La rue derrière des toilettes. Depuis une rue voisine que leur adresse ne nomme pas, le chemin montré peut être plus long que le vrai.",
      "Le fait que le chemin lui-même soit de plain-pied. Le filtre « de plain-pied » concerne les toilettes, telles que la liste les décrit. La marche évite ensuite les marches qu’OpenStreetMap connaît. Elle ne sait rien des bordures de trottoir, des fortes pentes ni d’un ascenseur en panne : des toilettes sans marche peuvent donc avoir un chemin qui en comporte.",
      "La météo, l’heure dans la rue, et le fait qu’une rue paraisse sûre ou non.",
    ],
    unjoined:
      "Certaines toilettes de la liste n’ont pas pu être rattachées à une rue où l’on peut marcher. Elles sont dans les listes et dans les décomptes, et n’éclairent jamais une rue.",
    figure: {
      label: "Un endroit, des toilettes, et une rue qui s’arrête entre les deux",
      corner: "Votre endroit",
      toilet: "Indiqué ouvert",
      end: "La rue s’arrête",
      block: "Immeubles",
      minutes: (n: number, f: Format) =>
        n === 1 ? "1 minute" : `${f.number(n)} minutes`,
      line: "Ligne droite",
      route: "La marche",
      caption: (straight: string, walk: string, straightMin: string, walkMin: string) =>
        `En ligne droite, les toilettes sont à ${straight} de l’endroit, soit environ ${straightMin}. La rue où se trouve l’endroit s’arrête avant de les atteindre : la marche revient donc à la dernière rue transversale, monte, puis longe le bloc, ce qui fait ${walk}, soit environ ${walkMin}. La carte utilise la marche. C’est pourquoi des toilettes qui paraissent proches peuvent laisser votre rue dans l’ombre.`,
    },
    distanceTable: {
      columns: [
        "Ville",
        "Extrait d’OpenStreetMap du",
        "Longueur des rues",
        "Toilettes de la liste qu’aucune rue ne rejoint",
      ],
      km: (km: number, f: Format) => `${f.number(km)} km`,
    },
  },
  lists: {
    intro:
      "Chaque liste est tenue par la ville ou par celui qui gère ses toilettes. Nous ramenons chaque liste à un seul format : nous lisons ses horaires, nous fusionnons les entrées situées au même endroit, et nous en marquons une comme fermée quand la note de la liste le dit. Nous n’ajoutons aucune toilette et ne changeons aucun horaire. Les listes sont récupérées de nouveau chaque nuit, et un fichier n’est réécrit que si quelque chose y a changé. Chaque ville tient sur une ligne. Ouvrez-la pour voir la source, la licence, la mention à citer et ce qu’on sait d’erroné ou de manquant.",
    row: {
      entries: (f: Format, n: number) =>
        `${f.number(n)} ${f.plural(n, { one: "entrée", other: "entrées" })}`,
      late: (f: Format, n: number, time: string) =>
        `${f.number(n)} indiquées comme ouvertes à ${time}`,
      taken: (date: string) => `Récupérée le ${date}`,
    },
    short: (f: Format, n: number, atNight: number, time: string) =>
      `Cette liste compte ${f.number(n)} ${f.plural(n, { one: "toilette qui peut", other: "toilettes qui peuvent" })} éclairer une rue${
        atNight === 0
          ? `, et aucune n’est indiquée comme ouverte à ${time}`
          : `, et ${f.number(atNight)} ${atNight === 1 ? "est indiquée comme ouverte" : "sont indiquées comme ouvertes"} à ${time}`
      }. Ce que la carte montre ici, ce sont ces toilettes et les rues qui les entourent. Ce n’est pas une carte de la ville.`,
    kept: (owner: string) => `, tenue par ${owner}. Licence : `,
    creditText,
    credit: (text: string) => `Mention à citer : ${text}`,
    taken: (fetched: string, changed: string | null) =>
      changed
        ? `Nous l’avons récupérée le ${fetched}. Son propriétaire l’a modifiée pour la dernière fois le ${changed}.`
        : `Nous l’avons récupérée le ${fetched}. La liste ne porte pas de date de modification : nous ne pouvons donc pas montrer que son propriétaire l’a modifiée au cours de la dernière année.`,
    old: (days: number) =>
      `Cette liste a ${days.toLocaleString("fr")} jours au moment de la lecture.`,
    counts: (f: Format, c: CityFacts, day: string, late: string, early: string) =>
      `${f.number(c.listed)} entrées. Pour le ${day}, elle en donne ${f.number(c.openAt23)} comme ouvertes à ${late} et ${f.number(c.openAt4)} à ${early}.`,
    wrongTitle: "Erreurs ou manques connus",
    report: "Signaler au propriétaire qu’une entrée est fausse :",
    noReport:
      "Nous n’avons trouvé aucune adresse qui atteigne celui qui tient cette liste. La page de la liste elle-même :",
    known: {
      newyork: (c: CityFacts, f: Format) => [
        `${f.number(c.contradictedLibraries)} bibliothèques publiques impriment leurs horaires du mardi et du jeudi « 10:00 pm - 7:00 pm » là où il fallait lire 10:00 am. Nous avons ouvert chacune de ces pages : elles ferment entre 18 h et 20 h un mercredi. Notre lecteur refuse une telle plage, et chacune de ces entrées est marquée comme contredite.`,
        "Le Hudson River Park donne au Pier 45 et aux toilettes de Chelsea Waterside des horaires plus courts sur sa propre page que ceux de la liste de la ville.",
        "La plupart des toilettes des Parks portent « 8am-4pm, Open later seasonally ». Aucune page autre que celle de la ville ne dit qu’elles sont fermées après 16 h en hiver. La page de Bryant Park donne des horaires plus tardifs : la liste y est donc fausse.",
        "Grand Central Terminal et Moynihan Train Hall ont des toilettes publiques que cette liste ne porte pas avec des horaires.",
        "Les installations de tennis et de golf sont des lieux pour clients. Un inconnu peut devoir payer, ou se voir refuser l’entrée.",
        "Des toilettes que la liste marque « Seasonal » et pour lesquelles elle donne des horaires simples sont comptées en horaires inconnus, parce que la liste nomme une saison sans dire quand elle a lieu.",
      ],
      paris: () => [
        "Dans un échantillon d’entrées, 2 portent une plage de remplissage : « 00h00 - 01h00 » et « 06h00 - 06h02 ».",
        "Aucune sanisette n’a pu être vérifiée une par une, parce que personne d’autre n’écrit sur chacune d’elles.",
      ],
      berlin: () => [
        "Le fichier de la ville dit que certaines toilettes ouvertes 24 h sur 24 ferment en cas de gel intense. La liste n’a pas de champ pour cela : elles restent donc indiquées comme ouvertes.",
      ],
      vienna: () => [
        "Des toilettes de la Donauinsel sont indiquées jour et nuit, et le registre de la ville les marque « Wintersperre » dans une colonne que nous ne lisons pas.",
        "Les toilettes avec personnel de la Stephansplatz sont indiquées jour et nuit. Wiener Linien dit que les heures de présence s’arrêtent plus tôt, et que la nuit seule une cabine accessible avec une clé Euro reste en service.",
        "La liste marque de nombreuses toilettes « Wintersperre » sans donner de mois. Le service des toilettes de la ville dit que la fermeture va d’environ novembre à fin février (MA 48, cité par meinbezirk.at le 6 janvier 2026). Nous indiquons ces toilettes comme fermées de décembre à février, comme ouvertes de juin à août, et en horaires inconnus les mois intermédiaires.",
      ],
      munich: () => [
        "L’exploitant a refusé l’ouverture 24 h sur 24 des toilettes des stations de U-Bahn du centre. Un rapport du conseil municipal donne leurs horaires de 6 h à minuit, sans nommer celles de notre échantillon.",
        "La liste donne les salles pour hommes et pour femmes d’un même endroit comme des lignes séparées. Nous les comptons comme une seule toilette quand leur position, leurs horaires et leur prix sont les mêmes : la liste a donc plus de lignes que la carte n’a de toilettes.",
      ],
      lyon: () => [
        "La place Guichard est indiquée de 6 h à 2 h. L’office de tourisme donne de 6 h à 22 h.",
      ],
      cologne: () => [
        "La dernière modification de cette liste par son propriétaire date du 27 novembre 2025. La liste est servie en direct : nous en déduisons que rien n’a changé depuis, et la règle d’âge compte à partir du jour où nous l’avons récupérée.",
      ],
      hongkong: () => [
        "Toutes les entrées avec horaires disent « 24 hours ». Le département a dit au Conseil législatif en décembre 2023 que ses toilettes publiques sont en service 24 heures sur 24 et gratuites. La liste n’a pas de prix : « gratuit » repose donc sur ce document.",
        "Beaucoup d’entrées ont été modifiées pour la dernière fois il y a des années. Le département gère les toilettes et publie lui-même le registre : une entrée inchangée compte donc quand même, et la date est montrée avec les toilettes.",
        "Aucun jour férié n’est défini pour Hong Kong, parce que toutes les entrées avec horaires disent 24 heures.",
      ],
    } as Record<string, (c: CityFacts, f: Format) => string[]>,
  },
  night: {
    lead: "Une rue éclairée à 23:00 repose sur une seule ligne d’une liste. Le 26 décembre 2026, nous avons cherché une seconde source pour les toilettes que les listes donnent ouvertes tard.",
    method: [
      "À New York, nous avons examiné chaque entrée indiquée comme ouverte à 23:00 ou à 04:00 un mercredi de décembre, ainsi qu’un échantillon de toilettes des Parks indiquées de 8 h à 16 h. Dans les autres villes, nous avons tiré 25 entrées au hasard parmi les entrées actives, avec une graine fixe : le tirage peut donc être refait. Le fichier des verdicts de Vienne compte 22 entrées et non 25. Nous n’avons pas gardé trace de ce qu’il est advenu des trois autres : le tableau en compte donc 22.",
      "Une seconde source est une page écrite par celui qui exploite les toilettes, ou par le lieu qui donne les horaires auxquels un visiteur peut y accéder : l’association du parc, le terminal, la municipalité qui gère les toilettes de rue. Un annuaire de lieux, une page sur le magasin d’à côté et une page qui ne dit rien des toilettes ne comptent pas, quels que soient les horaires que donne la gare ou le lieu. Nous avons noté l’adresse, la date et quelques mots.",
      "Un verdict est « confirmé » quand une telle page donne des horaires qui comprennent le moment. Il est « contredit » quand elle dit que les toilettes sont fermées à ce moment-là, ou que l’entrée n’est pas ce que dit la liste. Il est « rien trouvé » quand il n’y a pas de telle page, ou que les pages se contredisent. Un office de tourisme ou un annuaire de lieux qui contredit une liste n’est pas une seconde source ; quand cela arrive, nous le disons sous « Erreurs ou manques connus ».",
      "OpenStreetMap n’a pas servi de seconde source. Les cartes de toilettes qui recopient les données ouvertes de la ville n’ont pas été comptées non plus.",
    ],
    tableTitle: "Ce que cela a donné",
    columns: ["Ville", "Entrées vérifiées", "Confirmées", "Contredites", "Rien trouvé"],
    nightTitle: "Indiquées comme ouvertes tard",
    nightColumns: [
      "Ville",
      "Entrées dont les horaires comprennent 23:00",
      "Affichées comme indiquées ouvertes",
      "Dont confirmées par une seconde source",
      "Écartées : une seconde source les contredit",
      "Écartées : la liste dit de demander ou les réserve aux clients",
      "Écartées : autre raison",
    ],
    nightCaption: (date: string) =>
      `Pour le ${date}. Dans chaque ligne, la deuxième colonne est la somme de la troisième, de la cinquième, de la sixième et de la septième. La quatrième fait partie de la troisième. Les chiffres viennent des listes, au moment où la page est construite.`,
    limits: [
      "Personne ne s’est rendu devant une porte. Un verdict dit ce qu’une page disait le 26 décembre.",
      "Beaucoup de lieux ont des horaires spéciaux entre le 24 décembre et le 1er janvier. Une page prévue pour ces jours n’a servi que si elle montrait un mercredi ordinaire.",
      "Pour la plupart des entrées de l’échantillon, rien n’a été trouvé. Une phrase disant que des toilettes de Paris, de Berlin, de Vienne, de Munich ou de Lyon sont indiquées comme ouvertes la nuit repose sur la liste seule.",
    ],
  },
  privacy: {
    lead: "Ce site est fait de fichiers statiques. Aucun serveur ne prend quoi que ce soit chez vous. Voici ce que la page fait de l’endroit où vous êtes :",
    items: [
      "Elle ne demande votre position au navigateur que lorsque vous appuyez sur le bouton prévu, et le navigateur vous demande d’abord.",
      "Elle transforme la position en un endroit de la carte dans votre navigateur. Si vous êtes hors de la ville, elle le dit et ne fait rien d’autre.",
      "Elle n’envoie la position nulle part. Une fois la page chargée, elle ne demande que le fichier des rues et la liste d’une ville quand vous changez de ville, ainsi que les listes et numbers.json sur cette page et sur « Une fois la nuit tombée ». Tout le monde reçoit les mêmes fichiers. La politique de sécurité du contenu de la page n’autorise que les connexions à ce site.",
      "Elle ne dépose aucun cookie et n’a ni comptes ni statistiques de visite. Le navigateur enregistre une copie des fichiers du site, ainsi que des villes et des listes que vous avez consultées, pour que la page s’ouvre sans réseau. Rien de tout cela ne vous concerne.",
      "Cet appareil retient la dernière ville que vous avez utilisée, avec ses minutes et ses filtres, dans l’espace de stockage du navigateur, pour que la page s’ouvre dessus et puisse figurer sur un écran d’accueil. Il ne garde jamais une position, un endroit ni une heure, et rien n’est envoyé. Le menu a un bouton qui les fait oublier, et une fenêtre privée ne garde rien.",
      "L’endroit que vous choisissez, en touchant la carte, en cherchant ou par votre position, est écrit dans l’adresse après le #, avec les minutes, l’heure et les filtres. Les navigateurs n’envoient pas ce qui suit le #. Un lien que vous copiez porte cet endroit avec lui : n’envoyez le lien que si vous acceptez d’envoyer ce lieu.",
      "Les images que vous pouvez enregistrer montrent la ville, l’heure et le nombre. Elles ne montrent jamais une position.",
    ],
  },
  wrong: {
    text: "Chaque toilette de la carte a un lien vers la page où son propriétaire reçoit les signalements. Quand nous n’en avons trouvé aucune, le lien mène à la page de la liste elle-même, et la fiche le dit. Le propriétaire de chaque liste est nommé plus haut. Ce site ne reçoit aucun signalement et n’en garde aucun. Quand vous écrivez, donnez le nom des toilettes, le jour et l’heure, et ce que vous avez vu.",
  },
  numbers: {
    text: (wednesday: string, saturday: string, sunday: string) =>
      `Les décomptes et les parts de ce site sont dans un seul fichier, pour le ${wednesday}, le ${saturday} et le ${sunday}, heure par heure, avec et sans le filtre « de plain-pied ». Il est fait à partir des mêmes fichiers que ceux que sert le site. Tout tableau de ce site qui ne porte pas sur votre propre jour utilise le mercredi : le premier qui suit la construction du site et qui n’est un jour férié dans aucune des villes.`,
    link: "numbers.json",
  },
  credits: {
    osm: "Les rues, l’eau, les parcs et les noms viennent d’OpenStreetMap, © contributeurs d’OpenStreetMap, sous Open Database Licence.",
    fonts:
      "Les polices sont Newsreader et Schibsted Grotesk, toutes deux sous SIL Open Font Licence.",
    code: "Le code est sous licence MIT. Les fichiers de rues sont sous Open Database Licence. Chaque liste garde la licence de son propriétaire, donnée dans sa section plus haut.",
    madeBy: "Réalisé par",
    author: "Amar Kushwaha",
    authorUrl: "https://amarkushwaha.com",
  },
  missing: {
    lead: "Une ville est retenue quand tout ceci est vrai :",
    needs: (r: Rules, f: Format) => [
      "Sa propre liste couvre toute la ville.",
      rule(r, f),
      "Sa licence permet la réutilisation.",
      "Elle a été modifiée au cours de la dernière année, ou c’est un registre tenu à jour en continu.",
      "Elle est tenue par la ville ou par celui qui gère les toilettes, et non par des bénévoles.",
    ],
    none: "Il n’y a pas de solution de repli pour le reste du monde. Sans liste, pas de ville.",
    small: (items: string, most: string) =>
      `La première de ces règles n’est pas remplie par toutes les listes que nous avons retenues. ${items} sont des listes courtes, avec moins de ${most} toilettes pouvant éclairer une rue (le nombre figure entre parenthèses). Nous les avons retenues pour les toilettes qu’elles donnent, et chacune dit dans sa ligne et sur sa page que ce n’est pas une carte de la ville. Sur la carte, seules ces toilettes et les rues qui les entourent sont dessinées.`,
    leftTitle: "Villes examinées et écartées",
    leftDate: "Au 26 décembre 2026 :",
    left: [
      "Londres : horaires lisibles pour 638 des 1 919 entrées qui fonctionnent, soit 33 %. Édimbourg et York venaient de la même source, avec des horaires pour environ un quart.",
      "Amsterdam : les conditions de la ville permettent la réutilisation et le registre est tenu à jour, mais seules 21 des 43 entrées qui pourraient éclairer une rue ont des horaires lisibles, soit 49 %.",
      "Edmonton : 79 des 135 entrées qui pourraient éclairer une rue ont des horaires lisibles, soit 58,5 %, parce qu’une entrée dont la liste dit « Hours may vary » n’est pas lue. La carte de la ville affiche encore « Accurate as of March 22, 2018 ».",
      "Ottawa : 76 des 186 entrées qui pourraient éclairer une rue ont des horaires lisibles, soit 40,9 %. Les bâtiments des parcs sont marqués comme saisonniers, sans mois.",
      "Toronto : la liste indique chaque jour quelles toilettes sont fermées pour la saison, mais seules 66 de ses 221 entrées qui fonctionnent, soit 29,9 %, donnent des horaires. Elle pourrait passer au printemps.",
      "La Haye : le registre ne porte aucune licence.",
      "Canberra : la licence n’est pas confirmée, et 106 des 229 entrées disent « during sport bookings/reserve hours », ce qui laisse environ 54 % de lisibles.",
      "Melbourne, Helsinki, Adélaïde, Barcelone et Taipei : les listes n’ont pas d’horaires d’ouverture.",
      "Séoul : l’entrée la plus récente du fichier national date de 2020, il n’est donc pas tenu à jour.",
      "Sydney : la seule copie que nous avons pu atteindre ne porte aucune licence.",
      "Zurich et Hambourg : les serveurs n’ont pas répondu, les listes n’ont donc pas été lues.",
    ],
    letterTitle: "Un texte à envoyer à une mairie",
    letterNote: "Cliquez sur le texte pour le sélectionner en entier.",
    letter: [
      "Objet : Toilettes publiques en données ouvertes",
      "Madame, Monsieur,",
      "Minutes to go est une carte gratuite qui montre, heure par heure, quelles rues se trouvent à quelques minutes à pied de toilettes publiques. Elle ne peut utiliser que des listes qu’une ville publie elle-même.",
      "Nous vous demandons de publier les toilettes publiques de la ville sous forme d’un fichier de données ouvertes, avec une ligne par toilette : son nom, son adresse et sa position, si elle fonctionne, qui peut l’utiliser, et ses horaires d’ouverture pour chaque jour de la semaine, nuits et jours fériés compris. Merci d’y joindre une licence qui permette la réutilisation et la date de la dernière modification, et de tenir le fichier à jour.",
      "Avec nos remerciements.",
    ],
  },
};
