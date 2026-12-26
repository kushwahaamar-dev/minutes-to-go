import type { Format } from "../format.ts";

export const dark = {
  title: "Une fois la nuit tombée",
  intro: (cities: string) =>
    `${cities} villes à la même heure locale, sur une seule horloge. Celle dont le plus de fenêtres changent entre 14:00 et 23:00 vient en premier.`,
  when: (day: string) => `${day}.`,
  key: {
    lead: "Une fenêtre pour chacune des toilettes de la liste.",
    open: "indiquées comme ouvertes",
    unsure: "horaires inconnus",
    shut: "indiquées comme fermées",
  },
  play: "Lire à partir de 14:00",
  stop: "Arrêter",
  clock: "Heure, la même dans toutes les villes",
  of: (f: Format, open: number, listed: number) =>
    `${f.count(open)} sur ${f.number(listed)}`,
  ofListed: (listed: string) => `sur ${listed} indiquées comme ouvertes`,
  streets: (percent: string, time: string) =>
    `À ${time}, depuis ${percent} de ses rues, on en atteint une à pied en moins de 10 minutes.`,
  loading: "Chargement des listes.",
  failed: "Les listes n’ont pas pu être chargées.",
  table: {
    title: "Les mêmes chiffres en tableau",
    caption: (day: string, time: string) =>
      `${day}, ${time}. Les rues sont comptées à l’heure pile.`,
    city: "Ville",
    listed: "Dans la liste",
    known: "Horaires lisibles",
    open: "Indiquées comme ouvertes",
    streets: "Rues à moins de 10 minutes",
    change: "Fenêtres qui changent, de 14:00 à 23:00",
    changed: (changed: string, readable: string, percent: string) =>
      `${changed} sur ${readable}, ${percent}`,
  },
  files: {
    title: "Les chiffres en fichiers",
    text: "Chaque ville, chaque heure de la journée, tels qu’ils ont été comptés pour cette page.",
    csv: "CSV",
    json: "JSON",
    full: "Le fichier complet des chiffres",
  },
  how: {
    title: "Comment ces chiffres ont été comptés",
    counted: (day: string) =>
      `Nous comptons des toilettes lorsque la liste de la ville indique qu’elles fonctionnent, que tout le monde peut les utiliser, qu’elles ne sont pas seulement un urinoir, et que leurs horaires pour le ${day} comprennent la minute en question. Les entrées sans horaires, celles dont nous ne savons pas lire les horaires et les toilettes réservées aux clients ne sont pas dans ce décompte. La part de rues se calcule sur la longueur des rues praticables à pied d’après OpenStreetMap, à 1,2 mètre par seconde, à moins de 10 minutes de toilettes comptées ainsi. Rien n’est ajouté pour les feux, les escaliers ou les files d’attente.`,
    sentences:
      "La phrase sous une ville ne dit que ce que nous avons vérifié auprès d’une seconde source. Là où nous n’avons pas vérifié, il n’y a pas de phrase.",
  },
  ranking: {
    title: "Comment les villes sont classées",
    text: "Une fenêtre change quand la liste donne des toilettes comme ouvertes à l’une des deux heures et pas à l’autre. Seules comptent les entrées dont nous savons lire les horaires, et la ville où le plus de fenêtres changent passe en premier. Une longue liste fait changer plus de fenêtres qu’une courte : le tableau donne donc aussi la part. Les listes ne se ressemblent pas. Certaines ne citent que les toilettes gérées par la ville, d’autres y ajoutent gares, parcs et bibliothèques. Une liste courte peut faire paraître une ville sombre, et une liste qui annonce 24 heures sur 24 pour tout peut la faire paraître éclairée.",
  },
  pictureRule: (shown: string, all: string) =>
    `L’image montre ${shown} des ${all} villes, celles qui se ressemblent le moins. Elle commence par la ville dont les fenêtres changent le plus. Chacune des suivantes est la ville dont les parts de fenêtres indiquées comme ouvertes à 14:00 et à 23:00 sont les plus éloignées de celles de toutes les villes déjà choisies.`,
  nights: {
    newyork:
      "La liste est faite en grande partie de toilettes des parcs (Parks), indiquées de 8 h à 16 h. Sur les 26 entrées dont les horaires comprennent 23 h un mercredi de décembre, une seconde source en a confirmé 12 et contredit 8.",
    paris:
      "La liste compte 156 sanisettes indiquées comme ouvertes jour et nuit. L’office de tourisme en donne près de 150, sur quelque 400, comme ouvertes jour et nuit. Nous n’avons pu en vérifier aucune.",
    berlin:
      "Aucune page autre que celle de la ville ne donne les horaires de la moindre de ces toilettes. Son fichier précise que certaines toilettes ouvertes 24 h sur 24 ferment en cas de gel intense.",
    vienna:
      "Sur 25 entrées vérifiées, 2 ont été contredites. Les toilettes de la Donauinsel sont marquées fermées pour l’hiver dans le registre de la ville, et celles de la Stephansplatz n’ont de personnel que jusqu’à 23 h.",
    munich:
      "Un rapport du conseil municipal d’octobre 2025 donne les toilettes des stations de U-Bahn du centre comme ouvertes de 6 h à 24 h, et dit que l’exploitant a refusé une ouverture 24 h sur 24. Sur 25 entrées vérifiées, 2 avaient une seconde source.",
    lyon: "Sur 25 entrées vérifiées, 1 avait une seconde source et 1 a été contredite : l’office de tourisme donne la place Guichard de 6 h à 22 h là où la liste dit de 6 h à 2 h.",
  } as Record<string, string>,
  off: "Hong Kong n’est pas dessinée ici à cause des conditions d’utilisation de ses données ouvertes. Son département de l’hygiène a pourtant déclaré au Conseil législatif en décembre 2023 que toutes ses toilettes publiques sont ouvertes 24 heures sur 24 (document CB(2)1125/2023(03)).",
  picture: "Une image de cette heure",
};
