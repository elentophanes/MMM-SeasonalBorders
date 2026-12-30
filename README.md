# MMM-SeasonalBorders

A [MagicMirror²](https://magicmirror.builders/) module that draws an animated border around the mirror, and
changes it with the season: Christmas lights, frost that grows and melts, roses and hearts, clover, autumn leaves,
cobwebs, aurora and more. Some also follow the day: a sunrise in the morning, lanterns before bedtime and a starry night.

## Through the year

![The seasonal borders in motion, one after the other](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/demo.gif)

The frost, the spiderwebs and the blossom are sped up here: on the mirror they grow in 50 seconds, and stay for an hour (the blossom for 20 minutes). Nineteen seasonal borders side by side:

![Nineteen seasonal borders: xmas, lights, garland, candles, newyear, frost, valentine, clover, easter, blossom, midsummer, fireflies, autumn, harvest, spiderweb, halloween, railway, aurora and weather](screenshot.png)

[When each one shows](#calendars)

Four more are for [Advent, Diwali, Holi and Lunar New Year](#advent-diwali-holi-and-lunar-new-year). They only come when you choose them.

## Through the day

![The daily borders in motion: sunrise, dew, sunset, lanterns and stars](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/daily.gif)

Five borders come for a part of the day, and then the border of the season is back. They are sped up here too: on the mirror the sunrise, the sunset and the lanterns take 40 minutes each, and the dew 2 hours. The moon is the one you see outside tonight. Each of them at three moments:

![The five daily borders at three moments: sunrise, dew, sunset, lanterns, and stars with a crescent, half and full moon](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/daily.png)

[When each one shows](#daily-borders)

## Flags

![The flags in motion, one country after the other](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/flags.gif)

The flags of eight countries, for their national days, or all of them together:

![The flags border for Canada, Denmark, Finland, France, Norway, Sweden, the UK and the USA, and with all the flags together](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/flags.png)

[When they show](#flags-and-fireworks)

## Fireworks

![The fireworks in motion, one country after the other](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/fireworks.gif)

In the colours of four countries, or in many colours for your own parties. The UK has a bonfire:

![The fireworks border for Canada, France, the UK with a bonfire, and the USA, and in many colours](https://raw.githubusercontent.com/elentophanes/Mirror-Modules-Media/main/fireworks.png)

[When they show](#flags-and-fireworks)

## About

Everything is drawn by the module itself. It needs no API key, no internet and no packages.

This is a hobby project, without promised support. It runs on a Raspberry Pi 4 with MagicMirror
2.38, and ran there with 2.30 before that.

## Try it first

**[Open the live preview](https://elentophanes.github.io/MMM-SeasonalBorders/preview.html)** in your browser. It runs the
real module without a mirror, with a button for every border and one for the demo, which shows them all in turn.
The same page is in the files as `preview.html`, and also works without internet.

Settings can go in the address, for example
[`preview.html?border=frost&brightness=1`](https://elentophanes.github.io/MMM-SeasonalBorders/preview.html?border=frost&brightness=1) or
[`preview.html?testDate=2027-10-31`](https://elentophanes.github.io/MMM-SeasonalBorders/preview.html?testDate=2027-10-31). The page uses Greenwich to know when it is dark. For another place, add
`lat` and `lon`.

## Installation

```bash
cd ~/MagicMirror/modules
git clone https://github.com/elentophanes/MMM-SeasonalBorders
```

## Configuration

Add the module to `config/config.js`, and restart MagicMirror:

```js
{
	module: "MMM-SeasonalBorders",
	position: "fullscreen_above",
	config: {
		lat: 51.48,	// where your mirror is
		lon: 0
	}
},
```

## Update

```bash
cd ~/MagicMirror/modules/MMM-SeasonalBorders
git pull
```

Then restart MagicMirror.

## Settings

All of them are optional.

| Setting | Default | What it does |
|---|---|---|
| `lat`, `lon` | none | Where the mirror is. Used to know when it is dark, and which half of the world you are in. Without them there is no aurora |
| `calendar` | `"auto"` | `"northern hemisphere"`, `"southern hemisphere"`, `"nordic"` or `"swedish"`, see below. `"auto"` chooses the hemisphere from `lat` |
| `holidays` | `[]` | The days of a country, Advent, Diwali, Holi and Lunar New Year, and your own days, see below: `"uk"` or `["usa", "diwali"]` |
| `schedule` | none | Your own calendar, see below |
| `trainDays` | `[]` | Days with the `railway` border and presents on the wagons, such as birthdays: `["03-07"]` is 7 March |
| `frost` | see below | How the frost grows |
| `spiderweb` | see below | How the spiderwebs grow |
| `blossom` | see below | How the cherry blossom grows |
| `daily` | see below | The borders for a part of the day, such as the sunrise |
| `border` | `null` | Always show this border |
| `demo` | `0` | Seconds per border: shows them all in turn, see below. `0` = off |
| `testDate` | `null` | Pretend it is this moment: `"2027-10-31"` or `"2027-04-10T22:30"` |
| `brightness` | `0.8` | 0 to 1 |
| `renderScale` | `0.75` | 0.25 to 1, for the moving parts. Lower is lighter for the computer but softer |
| `maxFps` | `30` | Pictures per second. Lower this first if the animation isn't smooth |
| `fadeTime` | `1500` | Milliseconds, when one border replaces another |

`trainDays` also accepts a schedule in the style of MMM-ModuleScheduler, such as `"00 17 7 MAR *"`. Only the day and
month are used.

Mistakes in the settings are skipped and written to the browser log, in lines with `[MMM-SeasonalBorders]`.

`config.schema.json` describes all settings for editors and other programs. MagicMirror itself doesn't need it.

## Calendars

The first line that fits today is used. `trainDays` go before all of them, and then the [holidays](#holidays).

| Border | `northern hemisphere` | `southern hemisphere` | `nordic` |
|---|---|---|---|
| `garland` | 1–13 December | 1–13 December | 1–13 December |
| `xmas`: coloured lights | 14 December – 6 January | 14 December – 6 January | 14 December – 13 January |
| `newyear`: streamers and champagne | 31 December – 1 January | 31 December – 1 January | 31 December – 1 January |
| `valentine`: roses and hearts | 10–14 February | 10–14 February | 10–14 February |
| `clover`: for St Patrick's Day. The four-leaf ones light up in gold | 13–17 March | 13–17 March | 13–17 March |
| `easter`: painted eggs, spring flowers, chicks and a rabbit | The Monday before Easter – Easter Monday | The same | The same |
| `frost` | 7 January – end of February | 7 July – 31 August | 14 January – end of February |
| `blossom`: cherry blossom | April | 15 September – 14 October | 20 April – 15 May |
| `midsummer`: leaves and flowers | 19–25 June | | |
| `fireflies`: a summer night | July | 7–31 January | July |
| `spiderweb` | 18–24 October | 18–24 October | 18–24 October |
| `halloween` | 25–31 October | 25–31 October | 25–31 October |
| `autumn` | September – November | March – May | September – November |
| `aurora` | Other days, after dark | Other days, after dark | Other days, after dark |
| `weather` | Other days | Other days | Other days |

`swedish` is `nordic` with the holidays of Sweden.

Two borders are in none of the calendars: `lights`, the same as `xmas` in warm white, and `railway`, which comes on
`trainDays`. The flags, the fireworks, the harvest, the candles, and the borders for Advent, Diwali, Holi and Lunar New Year
come with the holidays below.

"After dark" means that the sun is more than 8° below the horizon. The date is checked every minute.

The five daily borders are not in the table: they come for a part of the day, see [Daily borders](#daily-borders).

`weather` is a glow in the colour of the temperature outside, from purple when it is freezing to red when it is
hot. It gets the temperature from the built-in `weather` module (`type: "current"`), and stays empty without it.

### Holidays

```js
holidays: ["usa", "canada"],
```

These go before the calendar, so you keep the seasons around them:

| Country | Days |
|---|---|
| `"canada"` | Canada Day, 1 July: `flags`, and `fireworks` after dark. The week up to Thanksgiving, the 2nd Monday of October: `harvest` |
| `"denmark"` | Constitution Day, 5 June: `flags`. 19–25 June: `midsummer`. 13 December, Lucia: `candles`. Goes well with the calendar `"nordic"` |
| `"finland"` | Independence Day, 6 December: `flags`. The week of Midsummer Eve: `midsummer`. Goes well with the calendar `"nordic"` |
| `"france"` | 14 July: `flags`, and `fireworks` after dark |
| `"norway"` | 17 May: `flags`. 19–25 June: `midsummer`. 13 December, Lucia: `candles`. Goes well with the calendar `"nordic"` |
| `"sweden"` | 6 June: `flags`. The week of Midsummer Eve: `midsummer`. 13 December, Lucia: `candles`. Already in the calendar `"swedish"` |
| `"uk"` | Bonfire Night, 5 November: `fireworks` after dark, with a bonfire |
| `"usa"` | 4 July: `flags`, and `fireworks` after dark. The week up to Thanksgiving, the 4th Thursday of November: `harvest` |

The fireworks need `lat` and `lon`, to know when it is dark.

Your own days can be in the same list. They are written as in your own calendar:

```js
holidays: [
	"uk",
	{ border: "fireworks", from: "08-20", to: "08-20", dark: true },	// a birthday
	{ border: "flags", country: "norway", from: "09-10", to: "09-12" }	// visitors from Norway
],
```

### Advent, Diwali, Holi and Lunar New Year

These four have a border of their own, and are off until you choose them with `holidays`. You can mix them with countries:

```js
holidays: ["sweden", "advent", "diwali", "holi", "lunar-new-year"],
```

| `holidays` | Border | When |
|---|---|---|
| `"advent"` | `advent`: paper stars, straw ornaments and four candles, with one more burning each time | Only on the four Sundays before Christmas. On the days between, the calendar goes on |
| `"diwali"` | `diwali`: marigold garlands, rangoli patterns and clay lamps | The day of Lakshmi Puja and the day before, as in Delhi: 28 and 29 October 2027 |
| `"holi"` | `holi`: splashes of paint, handprints, plates of coloured powder, and clouds of colour that burst | The day of the colours and the day before, with the bonfire, as in Delhi: 21 and 22 March 2027 |
| `"lunar-new-year"` | `lunarnewyear`: red lanterns, firecrackers, plum blossom, and a dragon that comes by | New Year's Eve and the first three days, as in China: 5 to 8 February 2027 |

- When two holidays fall on the same day, the first one in the list goes first.
- The flowers and lanterns of `lunarnewyear` can cover text or a QR code close to the edge of the screen.
- The dates of Diwali, Holi and Lunar New Year are in the module for 2027 to 2036. In other years these three don't come.
- Diwali and Holi can be a day earlier or later where you live, and Lunar New Year in Korea or Vietnam. For other days, use a line of your own:
  `{ border: "diwali", from: "10-30", to: "10-31" }`.

Do you celebrate one of these, and is something not right? Please open an [issue](https://github.com/elentophanes/MMM-SeasonalBorders/issues).

### Flags and fireworks

These two borders look different for every `country`:

| `country` | `flags` | `fireworks` |
|---|---|---|
| `"canada"` | 1 July | 1 July |
| `"denmark"` | 5 June | |
| `"finland"` | 6 December | |
| `"france"` | 14 July | 14 July |
| `"norway"` | 17 May | |
| `"sweden"` | 6 June | |
| `"uk"` | On your own days | 5 November, with a bonfire |
| `"usa"` | 4 July | 4 July |
| Without `country` | All eight flags together | Many colours |

The dates are the ones in `holidays`. The UK has no national day, so its flags only come on the days you choose:

```js
holidays: ["uk", { border: "flags", country: "uk", from: "06-12", to: "06-12" }],
```

### Your own calendar

```js
schedule: [
	{ border: "lights", from: "12-01", to: "01-06" },	// month-day. May cross New Year
	{ border: "easter", from: "easter-6", to: "easter+1" },	// days around a day that moves
	{ border: "aurora", dark: true },	// only after dark
	{ border: "none" }
]
```

It replaces the whole built-in calendar, but not the `holidays`. Put short periods above long ones that cover the same
days. The days that move are `easter`, `midsummer` (the Swedish Midsummer Eve), `thanksgiving-usa`, `thanksgiving-canada`,
`advent` (the first Sunday), `diwali`, `holi` and `lunar-new-year`, with or without a number of days before or after.

## Daily borders

These share the day with the season. Each one has its time, and then the border of the season is back.

| Border | When |
|---|---|
| `sunrise` | From 10 minutes before the real sunrise to 30 minutes after |
| `dew`: morning dew | 2 hours after `sunrise`, in spring and autumn: April, May, September and October (in the south October, November, March and April). Not with `frost` |
| `sunset` | From 10 minutes before the real sunset to 30 minutes after |
| `lanterns` | The last 40 minutes before bedtime. The last one goes out at bedtime. In summer an hour later, because of the late sunset: 16 May – 31 August (in the south 16 November – end of February) |
| `stars`: a starry night, with the moon as it is tonight | After bedtime, while it is dark. On days without a season it takes turns with `aurora`, an hour each |

```js
daily: { during: "seasons", bedtime: "22:30" },
```

| `during` | What it does |
|---|---|
| `"seasons"` | Mixes them with `frost`, `blossom`, `fireflies`, `autumn`, `aurora` and `weather`. The holidays keep the whole day. The default |
| `"all"` | Mixes them with the holidays too. Only the train on `trainDays` keeps the whole day |
| `"never"` | No daily borders |

To have only some of them, add a list: `borders: ["sunrise", "sunset"]`. They need `lat` and `lon`, except the lanterns.
The frost, the webs and the blossom grow again when they come back.

If you choose one yourself, with `border` or a line in your own calendar, it plays in 40 seconds and starts again. With
a [notification](#notifications) you can choose how many minutes it takes.

## Frost

```js
frost: { mode: "regrow", growTime: 50, regrowMinutes: 60 },
```

| `mode` | What the frost does |
|---|---|
| `"once"` | Grows once and stays |
| `"regrow"` | Melts and grows again in a new pattern, `regrowMinutes` after it was fully grown. The default |
| `"temperature"` | Follows the temperature outside: thin at 0 °C and above, and thickest at −10 °C or below. It melts and grows again when the temperature has changed by about 2 °C |
| `"cycle"` | Melts and grows all the time |

`growTime` is in seconds, at least 5. Settings you leave out keep the values above. `"temperature"` needs the
built-in `weather` module (`type: "current"`); without it, the frost is thick.

## Spiderwebs

```js
spiderweb: { mode: "regrow", growTime: 50, regrowMinutes: 60 },
```

Spiders spin webs all around the mirror, thread by thread. The settings work as for the frost, with the modes `"once"`,
`"regrow"` and `"cycle"`. Instead of melting, the threads break, and then the spiders start again in a new pattern.

## Cherry blossom

```js
blossom: { mode: "regrow", growTime: 50, regrowMinutes: 20 },
```

Branches grow from the corners, and their flowers open and lose a petal now and then. The modes are the same as for the
spiderwebs. After 20 minutes all the petals fall, which takes 30 seconds, and then it grows again in a new pattern.

## Demo: see all the borders on the mirror

Set `demo: 30` and restart the mirror. Every border is shown for 30 seconds, with its name at the bottom, and
the flags and fireworks once for every country. Then it starts again. Set `demo: 0` and restart to go back to the calendar. The frost, webs and blossom are faster in the demo, so
you also see them disappear in the modes that do. The minimum is 5, but give it at least 12.

## Together with MMM-OverlayEffects

[MMM-OverlayEffects](https://github.com/bl8demast3r/MMM-OverlayEffects) adds falling snow and other effects, and
goes well with the borders. Turn off its own lights and webs, so they aren't drawn twice
(`snow: { showLights: false }`, `santas: { showLights: false }`, `enabledEffects: { spiderwebs: false }`). Put
MMM-SeasonalBorders above it in the config, so the snow falls in front.

## Notifications

Other modules can send these:

| Notification | Payload | What it does |
|---|---|---|
| `SEASONAL_BORDER_SET` | `{ border: "railway", presents: true, minutes: 30 }` | Shows a border. Without `minutes`, until the reset or a restart. For the flags and fireworks you can add `country: "usa"` |
| `SEASONAL_BORDER_DEMO` | `{ seconds: 30 }` | Shows all the borders in turn, until the reset or a restart |
| `SEASONAL_BORDER_RESET` | none | Stops the demo or the chosen border, and goes back to the calendar |

A chosen border goes before the calendar, the train days and the daily borders. After a restart it is gone.

A daily border plays once, spread over the `minutes` you give it. With
[MMM-ModuleScheduler](https://github.com/ianperrin/MMM-ModuleScheduler) you can have a sunrise at 07:00
from Monday to Friday, whatever the real sun does. In summer the real one comes long before you are up:

```js
notification_schedule: [
	{ notification: "SEASONAL_BORDER_SET", schedule: "00 07 * * 1-5", payload: { border: "sunrise", minutes: 40 } }
]
```

## Files and tests

| File | What it is |
|---|---|
| `borders-calendar.js` | Which border on which day, and at which time |
| `borders-draw.js` | The drawings |
| `MMM-SeasonalBorders.js` | Settings, fading and animation |
| `preview.html` | The test page, see "Try it first" |
| `config.schema.json` | The settings, described for editors and other programs |
| `test.js` | Tests for the calendars |
| `test-*.js` | Tests for the settings, the messages and the drawings |
| `pretend-*.js` | A pretend page for those tests |
| `perf-draw.js`, `perf_check.json` | Measure whether the drawing has become slower |
| `TESTING.md` | What is tested, and what isn't |
| `screenshot.png` | The picture for MagicMirror's module list |
| `demo.gif` | An older animation, kept because the forum post links to it. Don't remove or rename it |

The other pictures are in [Mirror-Modules-Media](https://github.com/elentophanes/Mirror-Modules-Media).

Run the tests with `node --run test`. To check the code with ESLint, run `npm install` once and then `node --run lint`.
The module itself needs no packages.

## Credits

The coloured Christmas lights (`xmas`) are inspired by
[MMM-OverlayEffects](https://github.com/bl8demast3r/MMM-OverlayEffects) by bl8demast3r (MIT), and use its six
colours. The drawing code was written for this module.

The maple leaf on the Canadian flag and in the `harvest` border comes from
[Flag of Canada (Pantone).svg](https://commons.wikimedia.org/wiki/File:Flag_of_Canada_(Pantone).svg) on Wikimedia Commons
(public domain). The flag was designed by George F. G. Stanley. The British flag follows
[Flag of the United Kingdom (1-2).svg](https://commons.wikimedia.org/wiki/File:Flag_of_the_United_Kingdom_(1-2).svg) by
Zscout370 (public domain).

Designed and tested by Elentophanes. The code was written with the help of Claude, an AI model by Anthropic.

## Licence

MIT, see [LICENSE](LICENSE).
