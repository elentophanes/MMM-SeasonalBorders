# What is tested, and what isn't

## Tested before every release

| What | How |
|---|---|
| Calendar, messages, settings, wrong input | `node --run test` |
| Every border can be drawn, in three screen sizes | `node --run test`, on a pretend canvas |
| No internet, no storage, no text used as page code | `node --run test` searches the code for it |
| Drawing hasn't become much slower, and memory stays low | `perf_check.json` has the limits, for the author's own tool on a PC |
| Nothing stays in memory | The same tool: 20 changes to every border, played fast. It compares the memory in use before and after |
| Code style and common mistakes | `node --run lint` |
| Passwords, personal data and risky code in the repository | the author's release check |

These run on a pretend page. The memory of the browser on a Raspberry Pi is not measured.

## Only checked by eye

- Whether the pictures look right: `preview.html`, and a real display.
- The speed on a Raspberry Pi. The check on the PC can't see how long a browser needs to paint.

## Left out, and why

| What | Why |
|---|---|
| Attacks from the internet | The module opens no connection, has no server part and asks for no password. |
| Harmful messages from other modules | MagicMirror lets every module run any code, so a harmful one doesn't need this module. Wrong values are tested. |
| Weaknesses in packages | The mirror needs none. ESLint, for developers, is followed by Dependabot. |
| Privacy rules, such as the GDPR | Nothing is collected, stored or sent. `lat` and `lon` are only used to calculate the sun and to choose the seasons of the northern or southern hemisphere. They stay in MagicMirror's configuration, and so do the days in `trainDays` and `holidays`, which can be birthdays. |
| Many users or much data | There is one page on one screen. Screens larger than 1920 x 1080 are not tested. |

## Known gap

**Flashing:** the guideline is at most three flashes a second (WCAG 2.3.1). The border with fireworks and the twinkling
lights are not measured. If someone who sees the mirror is sensitive to flashing light, leave them out.
