# Changelog

## 1.5.1 (not released yet)

- Fixed: after a fault in the graphics, a large black box could stay in front of all modules until the next border or a restart. Seen once, on a
  Raspberry Pi 4, with the same code in MMM-Ambience. The moving layer is now wiped completely for every picture, so a fault like that is gone with
  the next one
- Preview page: the text no longer overlaps in a low window, and all buttons can be reached there. Nothing changes on the mirror

## 1.5.0 (2026-12-31)

- Four new borders for holidays that move, which makes thirty: `advent`, `diwali`, `holi` and `lunarnewyear`. They are off until you choose them, for
  example with `holidays: ["advent", "diwali", "holi", "lunar-new-year"]`. Without that, nothing changes, except that the demo is longer
- Advent comes only on the four Sundays before Christmas, with one more candle each time
- `advent`, `diwali`, `holi` and `lunar-new-year` can be used as moving days in your own calendar, such as `from: "diwali-1"`

## 1.4.0 (2026-12-27)

- Fixed: `SEASONAL_BORDER_SET` with more than about 25 days in `minutes` ended at once. Any number works now
- New file `config.schema.json`, which describes the settings for editors and other programs
- Tests for the messages, the settings and the drawing of every border. [TESTING.md](TESTING.md) says what is tested, and what isn't
- The README credits the sources of the maple leaf and the British flag

The borders look the same as before.

## 1.3.1 (2026-12-23)

Nothing changes on the mirror. This version follows the suggestions of MagicMirror's module check.

- The README has a "Configuration" section
- ESLint checks the code, and Dependabot keeps it up to date. Both are only for development

## 1.3.0 (2026-12-23)

- Four new borders, which makes twenty-six: `flags`, `fireworks`, `harvest` and `easter`
- The flags are of Canada, Denmark, Finland, France, Norway, Sweden, the UK and the USA, or all together. The fireworks have the
  colours of Canada, France, the UK or the USA
- New setting `holidays`, for the days of these eight countries, and for your own days. You no longer have to copy the whole
  calendar to add one day
- The buttons of the preview page are in groups, with the flags and the fireworks apart from the seasons
- `easter` is in all the calendars, from the Monday before Easter to Easter Monday. If you use a built-in calendar, these days change by themselves
- New calendar `nordic`, with a later spring and a longer Christmas. `swedish` is the same with the holidays of Sweden, and now has flags on 6 June
- Your own calendar can use `easter`, `thanksgiving-usa` and `thanksgiving-canada`, as it could with `midsummer`
- Smaller to download: most of the pictures of the README are now in a repository of their own

## 1.2.0 (2026-12-23)

- `clover`, for St Patrick's Day, 13–17 March in all three calendars. Its four-leaf clovers light up in gold
- Five daily borders, which makes twenty-two. They come for a part of the day and then give the mirror back to the season: `sunrise`,
  `dew`, `sunset`, `lanterns` and `stars`
- They are mixed with the long seasons and the days without a season. The holidays keep the whole day.
  Set `daily: { during: "never" }` to go back to how it was, or `"all"` to mix them with the holidays too
- `SEASONAL_BORDER_SET` with `minutes` plays a daily border once, spread over that time, such as a sunrise at 07:00
- The calendars `northern` and `southern` are now called `northern hemisphere` and `southern hemisphere`. The old names still work
- New setting `daily`, also for the bedtime and which of the five you want

## 1.1.0 (2026-12-23)

- Four new borders, which makes sixteen:
  - `spiderweb`: webs that are spun thread by thread, 18–24 October
  - `newyear`: streamers and champagne, 31 December and 1 January
  - `blossom`: cherry blossom that grows branch by branch and loses its petals, in spring
  - `fireflies`: a summer night
- They are in all three calendars. If you use a built-in calendar, these days change by themselves
- New settings `spiderweb` and `blossom`, which work like `frost`
- The mode list on the test page works for the frost, the spiderwebs and the blossom

## 1.0.0

First version.

- Twelve drawn borders: aurora, frost, railway, coloured and warm white lights, garland, candles, valentine,
  midsummer, autumn, halloween and weather
- Three calendars: northern, southern and Swedish, or your own
- Frost that grows and melts, in four modes
- A demo that shows all the borders in turn, and a test page for the browser
