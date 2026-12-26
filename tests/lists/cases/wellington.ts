import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/**
 * The text the adapter hands the reader: the list's open_hours with the lines about changing
 * rooms and the leading "Public toilets" taken out and the <br> breaks joined with "; ". The
 * list holds only 23 distinct open_hours strings, so there are 22 here, not 25: the variants
 * with a changing-room line collapse into plain ones. The adapter test runs 25 real rows.
 * Answers worked out by hand first.
 */
export const CASES: Case[] = [
  ["en", "7am-9pm", `${ALL} 07:00-21:00`],
  ["en", "24 hours", `${ALL} 00:00-24:00`],
  ["en", "7am-11pm", `${ALL} 07:00-23:00`],
  ["en", "6am-9pm", `${ALL} 06:00-21:00`],
  ["en", "7am-10pm", `${ALL} 07:00-22:00`],
  ["en", "7am-7pm", `${ALL} 07:00-19:00`],
  ["en", "6am-10pm", `${ALL} 06:00-22:00`],
  ["en", "6am-Midnight", `${ALL} 06:00-24:00`],
  ["en", "10am-5:30pm", `${ALL} 10:00-17:30`],
  [
    "en",
    "Monday-Wednesday: 24 hours; Thursday-Sunday: 7am-9pm",
    "Mo-We 00:00-24:00; Th-Su 07:00-21:00",
  ],
  [
    "en",
    "Monday-Friday: 9am-4pm; Weekends: 10am-3pm; Weekends, 30 April-1 September: closed",
    "unread",
  ],
  ["en", "7am-7pm (winter); 7am-9pm (summer)", "unread"],
  ["en", "6am-7pm (winter); 6am-9pm (summer)", "unread"],
  ["en", "6am-7pm (winter); 7am-9pm (summer)", "unread"],
  ["en", "7am-6pm (winter); 7am-9pm (summer)", "unread"],
  ["en", "7am-9pm (winter); 6am-10pm (summer)", "unread"],
  ["en", "7am-9pm summer during daylight-saving time; Closed winter", "unread"],
  ["en", "One cubicle 24 hours; One cubicle 7am-9pm", "unread"],
  [
    "en",
    "Three cubicles open 24 hours; Three cubicles open 7am-9pm; Urinal room open 24 hours",
    "unread",
  ],
  ["en", "Three cubicles 7am-11pm; Two cubicles 24 hours", "unread"],
  [
    "en",
    "Monday-Thursday: 7:30am-6pm; Friday: 7:30am-7pm; Saturday: 8am-4pm; Sunday: 10am-4pm; One 24 hour cubicle",
    "unread",
  ],
  [
    "en",
    "Closed until June 2027 due to Civic Square refurbishment works. The nearest public toilet is across the road at Whairepo Lagoon, 29 Jervois Street.",
    "unread",
  ],
];
