# MMM-SeasonalBorders

A [MagicMirror²](https://magicmirror.builders/) module that draws an animated border around the mirror, and
changes it with the season: Christmas lights, frost that grows and melts, roses and hearts, autumn leaves,
cobwebs, aurora and more.

![The borders in motion, one after the other](demo.gif)

The frost, the spiderwebs and the blossom are sped up here: on the mirror they grow in 50 seconds, and stay for an hour (the blossom for 20 minutes). All sixteen borders side by side:

![All sixteen borders: xmas, lights, garland, candles, newyear, frost, valentine, blossom, midsummer, fireflies, autumn, spiderweb, halloween, railway, aurora and weather](screenshot.png)

Everything is drawn by the module itself. It needs no API key, no internet and no packages.

This is a hobby project, without promised support. It runs on a Raspberry Pi 4 with MagicMirror
2.30, and has been tested with MagicMirror 2.38 in a browser on a PC.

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

Add it to `config/config.js`, and restart MagicMirror:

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
| `calendar` | `"auto"` | `"northern"`, `"southern"` or `"swedish"`, see below. `"auto"` is northern or southern, from `lat` |
| `schedule` | none | Your own calendar, see below |
| `trainDays` | `[]` | Days with the `railway` border and presents on the wagons, such as birthdays: `["03-07"]` is 7 March |
| `frost` | see below | How the frost grows |
| `spiderweb` | see below | How the spiderwebs grow |
| `blossom` | see below | How the cherry blossom grows |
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

## Calendars

The first line that fits today is used, and `trainDays` go before all of them.

| Border | `northern` | `southern` | `swedish` |
|---|---|---|---|
| `garland` | 1–13 December | 1–13 December | 1–12 December |
| `candles` | | | 13 December (Lucia) |
| `xmas`: coloured lights | 14 December – 6 January | 14 December – 6 January | 14 December – 13 January |
| `newyear`: streamers and champagne | 31 December – 1 January | 31 December – 1 January | 31 December – 1 January |
| `valentine`: roses and hearts | 10–14 February | 10–14 February | 10–14 February |
| `frost` | 7 January – end of February | 7 July – 31 August | 14 January – end of February |
| `blossom`: cherry blossom | April | 15 September – 14 October | 20 April – 15 May |
| `midsummer`: leaves and flowers | 19–25 June | | The week of Midsummer Eve |
| `fireflies`: a summer night | July | 7–31 January | July |
| `spiderweb` | 18–24 October | 18–24 October | 18–24 October |
| `halloween` | 25–31 October | 25–31 October | 25–31 October |
| `autumn` | September – November | March – May | September – November |
| `aurora` | Other days, after dark | Other days, after dark | Other days, after dark |
| `weather` | Other days | Other days | Other days |

Two borders are in none of the calendars: `lights`, the same as `xmas` in warm white, and `railway`, which comes on
`trainDays`.

"After dark" means that the sun is more than 8° below the horizon. The date is checked every minute.

`weather` is a glow in the colour of the temperature outside, from purple when it is freezing to red when it is
hot. It gets the temperature from the built-in `weather` module (`type: "current"`), and stays empty without it.

### Your own calendar

```js
schedule: [
	{ border: "lights", from: "12-01", to: "01-06" },	// month-day. May cross New Year
	{ border: "midsummer", from: "midsummer-4", to: "midsummer+2" },	// days around the Swedish Midsummer Eve
	{ border: "aurora", dark: true },	// only after dark
	{ border: "none" }
]
```

It replaces the whole built-in calendar. Put short periods above long ones that cover the same days.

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
then it starts again. Set `demo: 0` and restart to go back to the calendar. The frost, webs and blossom are faster in the demo, so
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
| `SEASONAL_BORDER_SET` | `{ border: "railway", presents: true, minutes: 30 }` | Shows a border. Without `minutes`, until the reset or a restart |
| `SEASONAL_BORDER_DEMO` | `{ seconds: 30 }` | Shows all the borders in turn, until the reset or a restart |
| `SEASONAL_BORDER_RESET` | none | Stops the demo or the chosen border, and goes back to the calendar |

## Files and tests

| File | What it is |
|---|---|
| `borders-calendar.js` | Which border on which day |
| `borders-draw.js` | The drawings |
| `MMM-SeasonalBorders.js` | Settings, fading and animation |
| `preview.html` | The test page, see "Try it first" |
| `test.js` | Tests for the calendars |

Run the tests with `node --test test.js`.

## Credits

The coloured Christmas lights (`xmas`) are inspired by
[MMM-OverlayEffects](https://github.com/bl8demast3r/MMM-OverlayEffects) by bl8demast3r (MIT), and use its six
colours. The drawing code was written for this module.

Designed and tested by Elentophanes. The code was written with the help of Claude, an AI model by Anthropic.

## Licence

MIT, see [LICENSE](LICENSE).
