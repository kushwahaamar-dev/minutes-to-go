/**
 * Real rows from the Strasbourg list of 2026-12-26: the name, the `periods` text as the city
 * publishes it, and what it says for 2026-12-26, worked out by hand before the reader saw it.
 * Notation as in ../notation.ts. Dated seasons of 2024 to 2026 have all ended, and a
 * period called "JOURS FERIES" is never the week, so those rows are unread.
 */
export const ROWS: [name: string, periods: string | null, answer: string][] = [
  [
    "Toilettes Plan d'eau du Baggersee",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "19:00", "dayOfWeek": "0", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "1", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "2", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "3", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "4", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "5", "startHour": "12:00"}, {"endHour": "19:00", "dayOfWeek": "6", "startHour": "12:00"}], "periodName": {"en_US": "Summer season", "es_ES": "Temporada de verano", "fr_FR": "Période estivale", "de_DE": "Sommerzeit"}}]',
    "unread",
  ],
  [
    "Toilettes Parking Saint Nicolas",
    '[{"alwaysOpen": 1, "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 00:00-24:00",
  ],
  [
    "Toilettes publiques Saint-Guillaume",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "07:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Öffentliche Toiletten in Saint-Guillaume"}}]',
    "Mo-Su 07:00-20:00",
  ],
  [
    "Toilettes publiques Parc de la Citadelle",
    '[{"endDate": "2025-04-30", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"en_US": "Winter period", "es_ES": "Temporada de invierno", "fr_FR": "Période hivernale", "de_DE": "Winterzeit"}, "startDate": "2024-11-02"}, {"endDate": "2025-10-31", "alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "Saison estivale"}, "startDate": "2025-05-02"}, {"endDate": "2055-12-31", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "JOURS FERIES"}, "startDate": "2024-01-01"}]',
    "unread",
  ],
  [
    "Toilettes publiques Marne",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "13:30", "dayOfWeek": "1", "startHour": "06:00"}, {"endHour": "13:30", "dayOfWeek": "5", "startHour": "06:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Tu,Sa 06:00-13:30",
  ],
  [
    "Toilettes André Maurois",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "13:30", "dayOfWeek": "5", "startHour": "06:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Sa 06:00-13:30",
  ],
  [
    "Toilettes Parc des Romains",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "22:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "5", "startHour": "07:00"}, {"endHour": "22:00", "dayOfWeek": "6", "startHour": "07:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 07:00-22:00",
  ],
  ["Toilettes publiques place Arnold", null, "none"],
  [
    "Toilettes publiques parking Centre Opéra Broglie",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "18:00", "dayOfWeek": "0", "startHour": "06:00"}, {"endHour": "18:00", "dayOfWeek": "1", "startHour": "06:00"}, {"endHour": "18:00", "dayOfWeek": "2", "startHour": "06:00"}, {"endHour": "18:00", "dayOfWeek": "3", "startHour": "06:00"}, {"endHour": "18:00", "dayOfWeek": "4", "startHour": "06:00"}, {"endHour": "18:00", "dayOfWeek": "5", "startHour": "06:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Öffentliche Toiletten am Parkplatz „Centre Opéra Broglie“"}}]',
    "Mo-Sa 06:00-18:00",
  ],
  [
    "Toilettes publiques parking Austerlitz",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "18:00", "dayOfWeek": "0", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "1", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "2", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "3", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "4", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "5", "startHour": "11:00"}, {"endHour": "18:00", "dayOfWeek": "6", "startHour": "11:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 11:00-18:00",
  ],
  [
    "Toilettes publiques Bowling (dans l'établissement du Bowling)",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "23:59", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "23:59", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 10:00-23:59",
  ],
  [
    "Toilette sèche (zoo orangerie)",
    '[{"endDate": "2024-09-30", "alwaysOpen": 1, "periodName": {"en_US": "Summer period", "es_ES": "Temporada de verano", "fr_FR": "Période estivale", "de_DE": "Sommerzeit"}, "startDate": "2024-06-02"}]',
    "unread",
  ],
  [
    "Toilettes publiques place Kléber",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "07:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}, {"endDate": "2055-12-31", "alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "JOURS FERIES"}, "startDate": "2025-01-01"}]',
    "Mo-Su 07:00-20:00",
  ],
  [
    "Toilettes publiques Europe",
    '[{"endDate": "2025-04-30", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"en_US": "Winter period", "es_ES": "Temporada de invierno", "fr_FR": "Période hivernale", "de_DE": "Winterzeit"}, "startDate": "2024-11-02"}, {"endDate": "2025-10-31", "alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "Période estivale"}, "startDate": "2025-05-02"}, {"endDate": "2025-12-31", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "JOURS FERIES"}, "startDate": "2024-01-01"}]',
    "unread",
  ],
  [
    "Toilettes publiques Étoile",
    '[{"alwaysOpen": 1, "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 00:00-24:00",
  ],
  [
    "Toilettes Marché Exes",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "14:00", "dayOfWeek": "2", "startHour": "05:00"}, {"endHour": "14:00", "dayOfWeek": "3", "startHour": "05:00"}, {"endHour": "14:00", "dayOfWeek": "4", "startHour": "05:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "We-Fr 05:00-14:00",
  ],
  [
    "Toilettes publiques parc de Pourtalès",
    '[{"endDate": "2024-09-30", "alwaysOpen": 1, "periodName": {"fr_FR": "Période estivale"}, "startDate": "2024-06-02"}]',
    "unread",
  ],
  [
    "Toilettes publiques square Louise Weiss",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "21:00", "dayOfWeek": "0", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "1", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "2", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "3", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "4", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "5", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "6", "startHour": "11:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 11:00-21:00",
  ],
  [
    "Toilettes publiques place du Château",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "07:00"}], "periodName": {"en_US": "Usual opening hours", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 07:00-20:00",
  ],
  [
    "Toilettes automatique Bowling 2",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "22:30", "dayOfWeek": "0", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "1", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "2", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "3", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "4", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "5", "startHour": "06:30"}, {"endHour": "22:30", "dayOfWeek": "6", "startHour": "06:30"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 06:30-22:30",
  ],
  [
    "Toilettes publiques Marché Neudorf",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "13:30", "dayOfWeek": "1", "startHour": "06:00"}, {"endHour": "13:30", "dayOfWeek": "5", "startHour": "06:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Tu,Sa 06:00-13:30",
  ],
  [
    "Toilettes publiques Jardin des Deux Rives",
    '[{"endDate": "2026-04-30", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"en_US": "Winter period", "es_ES": "Temporada de invierno", "fr_FR": "Période hivernale", "de_DE": "Winterzeit"}, "startDate": "2025-11-02"}, {"endDate": "2026-10-31", "alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "Saison estivale"}, "startDate": "2026-05-02"}, {"endDate": "2055-12-31", "alwaysOpen": 0, "schedules": [{"endHour": "17:00", "dayOfWeek": "0", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "1", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "2", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "3", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "4", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "5", "startHour": "10:00"}, {"endHour": "17:00", "dayOfWeek": "6", "startHour": "10:00"}], "periodName": {"fr_FR": "JOURS FERIES"}, "startDate": "2024-01-01"}]',
    "unread",
  ],
  [
    "Toilettes publiques Barrage Vauban",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "5", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "6", "startHour": "07:00"}], "periodName": {"en_US": "Public toilets at the Vauban Dam", "es_ES": "Aseos públicos de la presa de Vauban", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 07:00-20:00",
  ],
  [
    "Toilettes de la piscine du Wacken",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "20:00", "dayOfWeek": "0", "startHour": "07:00"}, {"endHour": "14:30", "dayOfWeek": "1", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "1", "startHour": "16:00"}, {"endHour": "20:00", "dayOfWeek": "2", "startHour": "07:00"}, {"endHour": "14:30", "dayOfWeek": "3", "startHour": "07:00"}, {"endHour": "20:00", "dayOfWeek": "3", "startHour": "16:00"}, {"endHour": "20:00", "dayOfWeek": "4", "startHour": "07:00"}, {"endHour": "18:00", "dayOfWeek": "5", "startHour": "08:00"}, {"endHour": "16:00", "dayOfWeek": "6", "startHour": "08:00"}], "periodName": {"fr_FR": "Horaires habituels"}}]',
    "Mo,We,Fr 07:00-20:00; Tu,Th 07:00-14:30,16:00-20:00; Sa 08:00-18:00; Su 08:00-16:00",
  ],
  [
    "Toilettes Raphaël",
    '[{"alwaysOpen": 1, "periodName": {"en_US": "Usual opening hours", "es_ES": "Aseos Raphaël", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 00:00-24:00",
  ],
  [
    "Toilettes publiques place Broglie",
    '[{"endDate": "2025-12-24", "alwaysOpen": 0, "schedules": [{"endHour": "21:00", "dayOfWeek": "0", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "1", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "2", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "3", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "4", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "5", "startHour": "11:00"}, {"endHour": "21:00", "dayOfWeek": "6", "startHour": "11:00"}], "periodName": {"en_US": "Christmas market opening hours", "es_ES": "Horario del mercado navideño", "fr_FR": "Horaires marché de Noël", "de_DE": "Öffnungszeiten des Weihnachtsmarkts"}, "startDate": "2025-11-26"}]',
    "unread",
  ],
  [
    "Toilettes publiques Mairie de Schiltigheim",
    '[{"alwaysOpen": 0, "schedules": [{"endHour": "13:30", "dayOfWeek": "3", "startHour": "06:00"}], "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Th 06:00-13:30",
  ],
  [
    "Toilettes P+R Wolfisheim",
    '[{"alwaysOpen": 1, "periodName": {"en_US": "Usual opening hours", "es_ES": "Horario habitual", "fr_FR": "Horaires habituels", "de_DE": "Übliche Öffnungszeiten"}}]',
    "Mo-Su 00:00-24:00",
  ],
];
