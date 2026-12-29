import type { LineKind, State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";
import { laterDay } from "../later.ts";
import { note } from "./notes.ts";

const endText = (f: Format, end: number) => (end === 1440 ? "minuit" : f.time(end));

const untilText = (f: Format, until: number, today: string) =>
  until > 1440
    ? `${laterDay(f, until, today) ?? "demain"} à ${f.time(until)}`
    : endText(f, until);

/** « vendredi 8 janvier » prend l’article, « vendredi », « demain » et « 8:00 » non. */
const dated = (when: string) => /^\p{L}+ \d/u.test(when);
const jusqua = (when: string) => (dated(when) ? `jusqu’au ${when}` : `jusqu’à ${when}`);
const apartir = (when: string) =>
  dated(when) ? `à partir du ${when}` : `à partir de ${when}`;

const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

const minutesOf = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;

export const corner = {
  title: "Cet endroit",
  at: (first: string, second: string | null) =>
    second ? `${first}, au croisement avec ${second}` : first,
  late: (minutes: number) =>
    `Rien à moins de ${minutes} minutes à pied d’ici n’est encore indiqué comme ouvert à votre arrivée.`,
  beyond: (minutes: number) =>
    `C’est plus loin que les ${minutes} minutes que vous avez choisies.`,
  leaveBy: (time: string) => `Partez au plus tard à ${time} pour arriver à temps.`,
  nearerUnsure: (walk: number, name: string) =>
    `Des toilettes plus proches, à ${minutesOf(walk)} à pied, ont des horaires inconnus : ${name}.`,
  nearerSilent: (walk: number, what: string, name: string) =>
    `Des toilettes plus proches, à ${minutesOf(walk)} à pied, sont indiquées comme ouvertes, mais la liste ne dit rien sur ${what} : ${name}.`,
  nearest: (walk: number, name: string) =>
    `Les toilettes les plus proches indiquées comme ouvertes sont à ${minutesOf(walk)} à pied : ${name}.`,
  nothingNear:
    "D’ici, aucune toilette indiquée comme ouverte n’est atteignable à pied à temps.",
  withoutFilter: (filter: string, far: number, walk: number, name: string) =>
    `Le filtre « ${filter} » est activé : aucune toilette n’est indiquée comme ouverte à moins de ${far} minutes d’ici. Sans lui, les plus proches sont à ${minutesOf(walk)} à pied : ${name}.`,
  startsAway: (distance: string) =>
    `La marche commence dans la rue la plus proche, à ${distance} de l’endroit que vous avez choisi.`,
  startsAwaySteps: (distance: string) =>
    `Avec « de plain-pied » activé, les rues de l’endroit choisi ne mènent nulle part. La marche commence à ${distance}, dans la rue la plus proche qui mène quelque part.`,
  startsAwayIsland: (distance: string) =>
    `La rue de l’endroit choisi est coupée des autres. La marche commence à ${distance}, dans la rue la plus proche qui est reliée au reste.`,
  noStreet: "Nous ne connaissons aucune rue près de cet endroit.",
  working: "Calcul en cours pour cet endroit.",
  day: (minutes: number, spans: string) =>
    `Ce jour-là, des toilettes sont indiquées comme ouvertes à moins de ${minutes} minutes à pied d’ici ${spans}.`,
  span: (f: Format, from: number, to: number) =>
    from === 0 && to === 1440 ? "jour et nuit" : `de ${f.time(from)} à ${endText(f, to)}`,
  list: "Toilettes les plus proches",
  walk,
  way: "Le trajet est tracé sur la carte.",
  wayWithSteps: "Le trajet est tracé sur la carte. Il comporte des escaliers.",
  ways: {
    title: "Le trajet en mots",
    titleTo: (name: string) => `Le trajet vers ${name}, en mots`,
    compass: [
      "vers le nord",
      "vers le nord-est",
      "vers l’est",
      "vers le sud-est",
      "vers le sud",
      "vers le sud-ouest",
      "vers l’ouest",
      "vers le nord-ouest",
    ],
    on: (name: string) => `sur ${name}`,
    onKind: {
      street: "dans une rue sans nom",
      main: "sur une grande route sans nom",
      path: "sur un chemin",
      steps: "par un escalier",
      square: "à travers une place",
      bridge: "sur un pont",
    } satisfies Record<LineKind, string>,
    into: (name: string) => `sur ${name}`,
    intoKind: {
      street: "dans une rue sans nom",
      main: "sur une grande route sans nom",
      path: "sur un chemin",
      steps: "dans un escalier",
      square: "sur une place",
      bridge: "sur un pont",
    } satisfies Record<LineKind, string>,
    start: (direction: string, where: string, distance: string) =>
      `Marchez ${direction} ${where} pendant ${distance}.`,
    turns: {
      straight: "Continuez tout droit",
      slightLeft: "Tournez légèrement à gauche",
      slightRight: "Tournez légèrement à droite",
      left: "Tournez à gauche",
      right: "Tournez à droite",
      sharpLeft: "Tournez nettement à gauche",
      sharpRight: "Tournez nettement à droite",
      back: "Faites demi-tour",
    },
    then: (turn: string, where: string | null, distance: string) =>
      where ? `${turn} ${where}, ${distance}.` : `${turn}, ${distance}.`,
    steps: (turn: string | null, name: string | null, distance: string) =>
      `${turn ? `${turn}, puis prenez` : "Prenez"} l’escalier${name ? ` sur ${name}` : ""}, ${distance}.`,
    side: { left: "à gauche", right: "à droite", ahead: "droit devant" },
    arrive: {
      left: "C’est à gauche.",
      right: "C’est à droite.",
      ahead: "C’est droit devant.",
      here: "Vous y êtes.",
    },
    door: (distance: string, side: string) =>
      `La porte est ${distance} plus loin, ${side}.`,
    close: (distance: string, side: string) => `C’est à ${distance} d’ici, ${side}.`,
  },
  state: {
    open: (until: string | null) =>
      until
        ? `Selon la liste, ouvert ${jusqua(until)}`
        : "Selon la liste, ouvert jour et nuit",
    unsure: "Horaires inconnus",
    shut: "Selon la liste, fermé",
    out: "Selon la liste, hors service",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  silent: (what: string) => `Selon la liste, ouvert. Rien sur ${what}`,
  openLate: (until: string) =>
    `Selon la liste, ouvert ${jusqua(until)}, donc avant votre arrivée`,
  untilText,
  onlyMapped: "Uniquement sur OpenStreetMap",
};

export const toilet = {
  kinds: {
    street: "Toilettes de rue",
    park: "Parc",
    library: "Bibliothèque",
    station: "Gare ou station",
    market: "Marché",
    cemetery: "Cimetière",
    building: "Bâtiment",
    petrol: "Station-service",
    snackbar: "Snack ou kiosque",
    cafe: "Café ou restaurant",
    bus: "Gare routière",
    plaza: "Esplanade privée",
    sports: "Équipement sportif",
    other: "Toilettes",
  } satisfies Record<ToiletKind, string>,
  kindWith: (kind: string, term: string) => `${kind} (${term})`,
  kindNote: {
    plaza: "Un espace public situé dans un immeuble privé.",
  } as Partial<Record<ToiletKind, string>>,
  openUntil: (until: string) => `Selon la liste, ouvert ${jusqua(until)}.`,
  openLate: (until: string) =>
    `Selon la liste, ouvert ${jusqua(until)}, donc avant que vous puissiez y arriver depuis cet endroit.`,
  openAlways: "Selon la liste, ouvert jour et nuit.",
  shutUntil: (at: string) =>
    `Selon la liste, fermé. L’ouverture est indiquée ${apartir(at)}.`,
  shut: "Selon la liste, fermé.",
  out: "Selon la liste, hors service.",
  unsure: "La liste ne donne pas d’horaires lisibles pour ce moment.",
  onlyMapped:
    "Présent uniquement sur OpenStreetMap, pas sur la liste de la ville. Ses horaires sont inconnus.",
  facts: {
    walk: "Marche depuis cet endroit",
    price: "Tarif",
    stepFree: "De plain-pied",
    baby: "Table à langer",
    who: "Qui peut y aller",
  },
  yes: "Oui",
  no: "Non",
  unknown: "La liste ne le dit pas",
  listSays: { yes: "Oui, selon la liste", no: "Non, selon la liste" },
  noList:
    "Aucune liste ne dit si des toilettes demandent une clé ou sont hors service aujourd’hui, et nous non plus.",
  free: "Gratuit",
  notFree: "Payant",
  walk,
  access: {
    public: "Tout le monde",
    ask: "Demander au personnel",
    customers: "Réservé aux clients",
  },
  accessUnsaid: "La liste ne dit pas qui peut y aller.",
  takeMe: {
    label: "Y aller",
    says: {
      apple:
        "Ouvre Plans d’Apple avec l’itinéraire à pied jusqu’à ces toilettes. Rien n’est envoyé avant que vous appuyiez.",
      phone:
        "Ouvre l’application de cartes de votre téléphone sur ces toilettes. Rien n’est envoyé avant que vous appuyiez.",
      osm: "Ouvre OpenStreetMap sur ces toilettes. Rien n’est envoyé avant que vous appuyiez.",
    },
  },
  hours: {
    title: "Horaires",
    cityWords: "Ce qu’écrit la ville\u00a0",
    ourReading: "Tels que nous les lisons",
    none: "La liste ne donne pas d’horaires.",
    unread: "Nous n’avons pas pu lire ces horaires, ils ne sont donc pas utilisés.",
    shut: "Fermé",
    unclear: "La liste ne le dit pas",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `du ${f.weekday(from)} au ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      from === 0 && to === 1440
        ? "Jour et nuit"
        : `de ${f.time(from)} à ${to > 1440 ? `${f.time(to)} le lendemain` : endText(f, to)}`,
    season: (f: Format, from: string, to: string) =>
      `du ${f.monthDay(from)} au ${f.monthDay(to)}`,
    outsideShut:
      "En dehors de ces horaires, la liste indique ces toilettes comme fermées.",
    outsideUnsure:
      "La liste mentionne des horaires plus tardifs à cette saison sans dire lesquels.",
    holidays: {
      same: "Ces horaires restent les mêmes les jours fériés.",
      shut: "Fermé les jours fériés.",
      none: "La liste ne dit pas ce qui se passe les jours fériés. Ces jours-là, nous affichons toutes les toilettes en horaires inconnus, sauf celles que la liste donne ouvertes jour et nuit.",
    },
    noSeason:
      "À cette date, la liste ne donne pas d’horaires : ces toilettes sont donc indiquées comme fermées.",
  },
  sourceTitle: "D’où vient cette information",
  urinal: "Urinoir seulement. Non compté.",
  unjoined: "Nous n’avons pas pu relier ces toilettes à une rue où l’on peut marcher.",
  from: (f: Format, title: string, owner: string, fetched: string) =>
    `Source : la liste « ${title} », tenue par ${owner}. Récupérée le ${f.date(fetched)}.`,
  touched: (f: Format, date: string) =>
    `Cette entrée a été modifiée pour la dernière fois le ${f.date(date)}.`,
  second: {
    title: "Une seconde source",
    note,
    checked: (f: Format, date: string) => `Vérifié le ${f.date(date)} :`,
    verdicts: {
      confirmed: "horaires confirmés",
      contradicted:
        "d’autres horaires sont donnés, donc ces toilettes ne sont pas comptées parmi les toilettes indiquées comme ouvertes",
      "nothing found": "rien trouvé qui confirme ou contredise les horaires",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap donne d’autres horaires pour ce lieu : ${hours}. La carte suit la liste de la ville.`,
    same: (hours: string) =>
      `OpenStreetMap donne les mêmes horaires pour ce lieu : ${hours}. Tout le monde peut la modifier : elle ne compte donc pas comme seconde source.`,
    unread: (hours: string) =>
      `OpenStreetMap donne ces horaires pour ce lieu : ${hours}. Nous n’avons pas pu les comparer à la liste.`,
    link: "Voir sur OpenStreetMap",
  },
  listPage: "La page de la liste pour cette entrée",
  report: "Signaler une erreur à la ville",
  noReport:
    "Nous n’avons trouvé aucune page qui atteigne celui qui tient cette liste. La page de la liste elle-même :",
  back: "Retour à cet endroit",
};
