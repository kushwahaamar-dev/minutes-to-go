import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/**
 * Real hours_of_operation strings from the Edmonton list of 2026-12-26: typed by hand by
 * different people, on a 24 hour clock for the most part. Answers worked out by hand first.
 * "unread" is for what no reader should guess: seasons without dates, "hours may vary", times
 * with no am or pm that run backwards.
 */
export const CASES: Case[] = [
  ["en", "9:00 to 21:00", `${ALL} 09:00-21:00`],
  ["en", "10:00-21:00", `${ALL} 10:00-21:00`],
  ["en", "09:00-21:00 daily", `${ALL} 09:00-21:00`],
  ["en", "09:00 - 21:00 Daily", `${ALL} 09:00-21:00`],
  ["en", "08:00-22:00 daily", `${ALL} 08:00-22:00`],
  ["en", "6:00-22:00 daily", `${ALL} 06:00-22:00`],
  ["en", "07:00 to 23.00 daily", `${ALL} 07:00-23:00`],
  ["en", "9:30 AM to 21:30 daily", `${ALL} 09:30-21:30`],
  ["en", "8 am - 8pm", `${ALL} 08:00-20:00`],
  ["en", "Mon-Sun 6:00 to 20:00", `${ALL} 06:00-20:00`],
  ["en", "Open 24/7.", `${ALL} 00:00-24:00`],
  [
    "en",
    "Mon-Thursday 10:00-21:00, Fri & Sat 10:00 to 18:00 Sun 10:00 to 17:00",
    "Mo-Th 10:00-21:00; Fr-Sa 10:00-18:00; Su 10:00-17:00",
  ],
  [
    "en",
    "Mon - Friday 09:00 to 21:00, Sat 09:00 to 18:00, Sun 10:00 to 17:00",
    "Mo-Fr 09:00-21:00; Sa 09:00-18:00; Su 10:00-17:00",
  ],
  [
    "en",
    "Mon,Wed,Fri & Sat 10:00 to 18:00 Tue & Thu 13:00 to 21:00 Sun 10:00 to 17:00",
    "Mo,We,Fr-Sa 10:00-18:00; Tu,Th 13:00-21:00; Su 10:00-17:00",
  ],
  [
    "en",
    "Mon-Fri 05:30-22:30 Sat-Sun 06:00-22:00",
    "Mo-Fr 05:30-22:30; Sa-Su 06:00-22:00",
  ],
  ["en", "Mon-Sat 06:30-9:00 Sunday 06:30-18:00", "Mo-Sa 06:30-09:00; Su 06:30-18:00"],
  [
    "en",
    "Mon-Friday 5:30-21:00\nSat - Sun 6:30-21:00",
    "Mo-Fr 05:30-21:00; Sa-Su 06:30-21:00",
  ],
  [
    "en",
    "Mon - Friday 06:00-13:00, 15:00-21:00 Sat 7:00-19:00 Sunday 7:00-18:00",
    "Mo-Fr 06:00-13:00,15:00-21:00; Sa 07:00-19:00; Su 07:00-18:00",
  ],
  [
    "en",
    "Mon-Tues 05:30-16:00, 17:30-22:00 Wed 5:30-22:00 Thurs-Fri  05:30-16:00, 17:30-22:00 Sat-Sun 06:00-17:30",
    "Mo-Tu 05:30-16:00,17:30-22:00; We 05:30-22:00; Th-Fr 05:30-16:00,17:30-22:00; Sa-Su 06:00-17:30",
  ],
  ["en", "Wed - Sunday 11:00-15:00", "We-Su 11:00-15:00"],
  [
    "en",
    "M-F 05:00-22:00, Sat & Sun 09:00-21:00 Holidays Closed",
    "Mo-Fr 05:00-22:00; Sa-Su 09:00-21:00 |ph=shut",
  ],
  [
    "en",
    "M-F 6:00-22:00, Sat & Sun 7-22:00 Holidays 8-20:00",
    "Mo-Fr 06:00-22:00; Sa-Su 07:00-22:00",
  ],
  [
    "en",
    "Mon-Fri 8:00-18:00 Sat-Sun & Holidays 10:00-18:00",
    "Mo-Fr 08:00-18:00; Sa-Su 10:00-18:00",
  ],
  [
    "en",
    "Monday-Friday 5:30am - 10:30 pm, Saturday - Sunday 6 am-10 pm, Stat Holidays 8 am- 8 pm",
    // By hand: weekdays and weekend as written, holidays unspecified. The reader does not know "Stat".
    "unread",
  ],
  [
    "en",
    "May 1 - Sept 30, Mon - Fri 16:00-22:00, Sat/Sun 08:00-22:00",
    // By hand: May to September, weekdays and weekends as written. The reader does not take dates with a day of the month.
    "unread",
  ],
  ["en", "Mon-Sun 06:00 AM. to 10.00 PM. Hours may vary.", "unread"],
  ["en", "6:00 to 22.00. Hours may vary.", "unread"],
  ["en", "09:00 to 21:00 Summer, 09:00-22:00 Winter", "unread"],
  ["en", "Summer: Mon-Sun 09:00 to 21:00. Closed during Winter", "unread"],
  ["en", "09:00 to 21:00 Daily in summer", "unread"],
  ["en", "08:00-21:00 summer, 8:00-20:30 Winter", "unread"],
  ["en", "May-Oct 9:30 to 18:00 Oct-May 9:30 to16:00", "unread"],
  ["en", "Summer only", "unread"],
  ["en", "April 1st to October 31; Dec to March", "unread"],
  ["en", "Open Park Hours", "unread"],
  ["en", "Variable hours - Only open during ice bookings", "unread"],
  ["en", "Pool entrance by payment only", "unread"],
  ["en", "Temporary Closed", "unread"],
  ["en", "Permanently Closed", "unread"],
  ["en", "Pedway & washrooms currently closed to the public", "unread"],
  ["en", "9:00 to - 5:00 Monday- Friday", "unread"],
  [
    "en",
    "Mon-Thur 06:00 to 21:30 Fri 06:00 to 24:00 Sat 06:00 to 18:30 & 22:00 to 24:00 Sun 08:00 to 20:00 (Currently closed for renovation)",
    "unread",
  ],
  [
    "en",
    "Bathrooms in paid entry.  Mon - Tues 10:00-17:00, Wed Thursday16:00-22:00 Friday 10:00-17:00, Sat/Sun 9:00-17:00",
    "unread",
  ],
];
