import type { Case } from "../hours-cases.ts";

const ALL = "Mo-Su";

/** Real strings from the Brisbane list of 2026-12-26. Answers worked out by hand first. */
export const CASES: Case[] = [
  ["en", "OPEN: 24 hours", `${ALL} 00:00-24:00`],
  ["en", "OPEN: Daylight hours", "Mo-Su sunrise-sunset"],
  ["en", "OPEN: Variable hours", "unread"],
  ["en", "OPEN: Venue hours", "unread"],
  ["en", "Currently closed", "unread"],
  ["en", "OPEN: 5am-10pm", `${ALL} 05:00-22:00`],
  ["en", "OPEN: 6:30am-6:30pm", `${ALL} 06:30-18:30`],
  ["en", "OPEN: 3:45am-10pm", `${ALL} 03:45-22:00`],
  ["en", "OPEN: 7am-11pm", `${ALL} 07:00-23:00`],
  ["en", "OPEN: Mon-Sat 7am-9pm, Sun 9am-6pm", "Mo-Sa 07:00-21:00; Su 09:00-18:00"],
  ["en", "OPEN: Sun 9am-6pm, Mon-Sat 7am-9pm", "Mo-Sa 07:00-21:00; Su 09:00-18:00"],
  ["en", "OPEN: Mon-Fri 5:20am-11:56am", "Mo-Fr 05:20-11:56"],
  [
    "en",
    "OPEN: Mon-Wed 5:30am-12:30pm, Thu 5:30am-10am, Fri 5:30am-10:30am",
    "Mo-We 05:30-12:30; Th 05:30-10:00; Fr 05:30-10:30",
  ],
  ["en", "OPEN: Mon-Fri 5:15am-6:30pm, Sat 6am-3pm", "Mo-Fr 05:15-18:30; Sa 06:00-15:00"],
  [
    "en",
    "OPEN: Mon-Thu 5:15am-12:15pm, Fri 5:15am-10:15pm",
    "Mo-Th 05:15-12:15; Fr 05:15-22:15",
  ],
  [
    "en",
    "OPEN: Sat 5:15am-2:15pm, Mon-Fri 5am-6:21pm",
    "Sa 05:15-14:15; Mo-Fr 05:00-18:21",
  ],
  [
    "en",
    "OPEN: Mon-Wed,Fri 9am-5:30pm, Thu 9am-9pm, Sat 9am-5pm, Sun 10am-4pm",
    "Mo-We,Fr 09:00-17:30; Th 09:00-21:00; Sa 09:00-17:00; Su 10:00-16:00",
  ],
  [
    "en",
    "OPEN: Thu 6:05am-10:30am, Mon-Wed,Fri 6:05am-12:41pm, Fri 6:05am-12:41pm",
    "Th 06:05-10:30; Mo-We,Fr 06:05-12:41",
  ],
  [
    "en",
    "OPEN: Mon-Thu 5:15am-12am, Sun 6:30am-1:30pm, Fri 5:15am-1am, Sat 5:30am-1am",
    "Mo-Th 05:15-24:00; Su 06:30-13:30; Fr 05:15-01:00; Sa 05:30-01:00",
  ],
  [
    "en",
    "OPEN: Mon-Thu 6:05am-12am, Fri-Sat 6am-1:20am",
    "Mo-Th 06:05-24:00; Fr-Sa 06:00-01:20",
  ],
  [
    "en",
    "OPEN: Fri 4:45am-2am, Sun 5:15am-11:45pm, Mon-Thu 4:45am-1am, Sat 5:15am-2am",
    "Fr 04:45-02:00; Su 05:15-23:45; Mo-Th 04:45-01:00; Sa 05:15-02:00",
  ],
  [
    "en",
    "OPEN: Apr-Aug 6am-10pm, Sep-Mar 4:30am-11pm",
    "Apr-Aug Mo-Su 06:00-22:00; Sep-Mar Mo-Su 04:30-23:00",
  ],
  [
    "en",
    "OPEN: Sun-Thu 6am-10pm, Fri-Sat 5am-1am",
    "Su-Th 06:00-22:00; Fr-Sa 05:00-01:00",
  ],
  // By hand: Thursday 08:30-21:00 and the rest as written. The reader refuses a string that
  // names a day twice with different hours, which is the safe side.
  ["en", "OPEN: Thu 8:30am-9pm, Sat-Sun 9am-6pm, Mon-Fri 9am-9pm", "unread"],
  ["en", "OPEN: Mon-Fri 6:30am-5pm, Sat 9am-3pm", "Mo-Fr 06:30-17:00; Sa 09:00-15:00"],
  ["en", "OPEN: Mon-Fri 7am-10am", "Mo-Fr 07:00-10:00"],
  ["en", "OPEN: Sun 10am-4pm", "Su 10:00-16:00"],
  [
    "en",
    "OPEN: Mon-Fri 8am-9pm, Sat 8am-5pm, Sun 8am-6pm",
    "Mo-Fr 08:00-21:00; Sa 08:00-17:00; Su 08:00-18:00",
  ],
  [
    "en",
    "OPEN: Mon-Thu 4:30am-12:30am, Fri 4:30am-1:30am, Sat 4:15am-1:30am, Sun 4:15am-11:45pm",
    "Mo-Th 04:30-00:30; Fr 04:30-01:30; Sa 04:15-01:30; Su 04:15-23:45",
  ],
];
