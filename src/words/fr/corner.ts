import { toilet as english } from "../en/corner.ts";
import type { State, ToiletKind } from "../../core/types.ts";
import type { Format } from "../format.ts";

const endText = (f: Format, end: number) => (end === 1440 ? "minuit" : f.time(end));

const untilText = (f: Format, until: number) =>
  until > 1440 ? `demain à ${f.time(until)}` : endText(f, until);

const walk = (minutes: number, distance: string) => `${minutes} min, ${distance}`;

const minutesOf = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;

export const corner = {
  title: "Cet endroit",
  at: (first: string, second: string | null) =>
    second ? `${first}, au croisement avec ${second}` : first,
  open: (f: Format, minutes: number, until: number | null) =>
    until === null
      ? `Des toilettes sont indiquées comme ouvertes à moins de ${minutes} minutes d’ici, jour et nuit.`
      : `Des toilettes sont indiquées comme ouvertes à moins de ${minutes} minutes d’ici, jusqu’à ${untilText(f, until)}.`,
  none: (minutes: number, time: string) =>
    `À ${time}, rien n’est indiqué comme ouvert à moins de ${minutes} minutes à pied d’ici.`,
  late: (minutes: number) =>
    `Rien à moins de ${minutes} minutes à pied d’ici n’est encore indiqué comme ouvert à votre arrivée.`,
  leaveBy: (time: string) => `Partez au plus tard à ${time} pour arriver à temps.`,
  nearest: (walk: number, name: string) =>
    `Les toilettes les plus proches indiquées comme ouvertes sont à ${minutesOf(walk)} à pied : ${name}.`,
  nothingNear:
    "D’ici, aucune toilette indiquée comme ouverte n’est atteignable à pied à temps.",
  noStreet: "Nous ne connaissons aucune rue près de cet endroit.",
  working: "Calcul en cours pour cet endroit.",
  day: (minutes: number, spans: string) =>
    `Ce jour-là, des toilettes sont indiquées comme ouvertes à moins de ${minutes} minutes à pied d’ici ${spans}.`,
  dayNever: (minutes: number) =>
    `Ce jour-là, rien n’est indiqué comme ouvert à moins de ${minutes} minutes à pied d’ici.`,
  dayAll: "toute la journée",
  span: (f: Format, from: number, to: number) => `de ${f.time(from)} à ${endText(f, to)}`,
  list: "Toilettes les plus proches",
  walk,
  way: "Le trajet est tracé sur la carte.",
  wayWithSteps: "Le trajet est tracé sur la carte. Il comporte des escaliers.",
  state: {
    open: (until: string | null) =>
      until
        ? `Selon la liste, ouvert jusqu’à ${until}`
        : "Selon la liste, ouvert jour et nuit",
    unsure: "Horaires inconnus",
    shut: "Selon la liste, fermé",
    out: "Selon la liste, hors service",
  } satisfies Record<State, string | ((until: string | null) => string)>,
  openLate: (until: string) =>
    `Selon la liste, ouvert jusqu’à ${until}, donc avant votre arrivée`,
  untilText,
  nextDay: "demain",
  onlyMapped: "Uniquement sur OpenStreetMap",
};

export const toilet = {
  kinds: {
    ...english.kinds, // English until translated
    street: "Toilettes de rue",
    park: "Parc",
    library: "Bibliothèque",
    station: "Gare ou station",
    market: "Marché",
    cemetery: "Cimetière",
    building: "Bâtiment",
    other: "Toilettes",
  } satisfies Record<ToiletKind, string>,
  openUntil: (until: string) => `Selon la liste, ouvert jusqu’à ${until}.`,
  openLate: (until: string) =>
    `Selon la liste, ouvert jusqu’à ${until}, donc avant que vous puissiez y arriver depuis cet endroit.`,
  openAlways: "Selon la liste, ouvert jour et nuit.",
  shutUntil: (at: string) =>
    `Selon la liste, fermé. L’ouverture est indiquée à partir de ${at}.`,
  shut: "Selon la liste, fermé.",
  out: "Selon la liste, hors service.",
  unsure: "La liste ne donne pas d’horaires lisibles pour ce moment.",
  onlyMapped:
    "Présent uniquement sur OpenStreetMap, pas sur la liste de la ville. Aucun horaire n’est donné.",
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
  free: "Gratuit",
  notFree: "Payant",
  walk,
  access: {
    public: "Tout le monde",
    ask: "Demander au personnel",
    customers: "Réservé aux clients",
  },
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
    cityWords: "Ce qu’écrit la ville",
    ourReading: "Tels que nous les lisons",
    none: "La liste ne donne pas d’horaires.",
    unread: "Nous n’avons pas pu lire ces horaires, ils ne sont donc pas utilisés.",
    shut: "Fermé",
    unclear: "La liste ne le dit pas",
    days: (f: Format, from: number, to: number) =>
      from === to ? f.weekday(from) : `du ${f.weekday(from)} au ${f.weekday(to)}`,
    span: (f: Format, from: number, to: number) =>
      `de ${f.time(from)} à ${to > 1440 ? `${f.time(to)} le lendemain` : endText(f, to)}`,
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
    checked: (f: Format, date: string) => `Consultée le ${f.date(date)} :`,
    verdicts: {
      confirmed: "a confirmé les horaires",
      contradicted:
        "donne d’autres horaires, donc ces toilettes ne sont pas comptées comme ouvertes selon la liste",
      "nothing found": "n’a rien trouvé qui les confirme ou les contredise",
    },
  },
  osm: {
    title: "OpenStreetMap",
    differs: (hours: string) =>
      `OpenStreetMap donne d’autres horaires pour ce lieu : ${hours}. La carte suit la liste de la ville.`,
    same: (hours: string) =>
      `OpenStreetMap donne les mêmes horaires pour ce lieu : ${hours}.`,
    unread: (hours: string) =>
      `OpenStreetMap donne ces horaires pour ce lieu : ${hours}. Nous n’avons pas pu les comparer à la liste.`,
    link: "Voir sur OpenStreetMap",
  },
  listPage: "La page de la liste pour cette entrée",
  report: "Signaler une erreur à la ville",
  noReport:
    "Cette liste n’a pas de page pour les corrections. Écrivez au service de la ville qui la tient.",
  back: "Retour à cet endroit",
};
