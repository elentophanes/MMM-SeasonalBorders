/* Which border belongs to which day, and to which part of the day. No drawing code here, so the tests can use this file without a mirror. */
const BordersCalendar = {
	names: ["aurora", "frost", "railway", "xmas", "lights", "garland", "candles", "newyear", "valentine", "clover", "blossom", "midsummer", "fireflies", "autumn", "halloween", "spiderweb", "weather", "flags", "fireworks", "harvest", "easter", "lunarnewyear", "holi", "diwali", "advent", "sunrise", "dew", "sunset", "lanterns", "stars"],

	// These come for a part of the day, and then the border of the season is back
	daily: ["sunrise", "dew", "sunset", "lanterns", "stars"],
	// The borders that share their day with them. The others are for holidays, and stay all day
	shares: ["frost", "blossom", "fireflies", "autumn", "aurora", "weather"],

	// These two look different in every country. Without a country, or with another one, they are a mix
	countries: {
		flags: ["canada", "denmark", "finland", "france", "norway", "sweden", "uk", "usa"],
		fireworks: ["canada", "france", "uk", "usa"]
	},

	// The first line that fits is used, so special days come before long periods.
	// from/to: "MM-DD", or a moving day (see movingDays) plus or minus a number of days, such as "easter-6". No dates = all year.
	// dark: true = only after dark. country: for the flags and the fireworks
	calendars: {
		"northern hemisphere": [
			{ border: "garland", from: "12-01", to: "12-13" },
			{ border: "newyear", from: "12-31", to: "01-01" },	// before xmas, which covers the same days
			{ border: "xmas", from: "12-14", to: "01-06" },	// until Epiphany. "lights" is the same in warm white
			{ border: "valentine", from: "02-10", to: "02-14" },	// before frost, which covers the same days
			{ border: "frost", from: "01-07", to: "02-29" },
			{ border: "clover", from: "03-13", to: "03-17" },	// until St Patrick's Day
			{ border: "easter", from: "easter-6", to: "easter+1" },	// Monday to Easter Monday
			{ border: "blossom", from: "04-01", to: "04-30" },
			{ border: "midsummer", from: "06-19", to: "06-25" },	// around the longest day
			{ border: "fireflies", from: "07-01", to: "07-31" },
			{ border: "spiderweb", from: "10-18", to: "10-24" },
			{ border: "halloween", from: "10-25", to: "10-31" },
			{ border: "autumn", from: "09-01", to: "11-30" },
			{ border: "aurora", dark: true },
			{ border: "weather" }
		],
		// The holidays are on the same dates, the seasons half a year later. The longest day is close to Christmas
		"southern hemisphere": [
			{ border: "garland", from: "12-01", to: "12-13" },
			{ border: "newyear", from: "12-31", to: "01-01" },
			{ border: "xmas", from: "12-14", to: "01-06" },
			{ border: "fireflies", from: "01-07", to: "01-31" },
			{ border: "valentine", from: "02-10", to: "02-14" },
			{ border: "clover", from: "03-13", to: "03-17" },	// until St Patrick's Day. Before autumn, which covers the same days
			{ border: "easter", from: "easter-6", to: "easter+1" },	// Monday to Easter Monday
			{ border: "autumn", from: "03-01", to: "05-31" },
			{ border: "frost", from: "07-07", to: "08-31" },
			{ border: "blossom", from: "09-15", to: "10-14" },
			{ border: "spiderweb", from: "10-18", to: "10-24" },
			{ border: "halloween", from: "10-25", to: "10-31" },
			{ border: "aurora", dark: true },
			{ border: "weather" }
		],
		// A later spring and a longer Christmas. Lucia and midsummer come with the holidays of a country
		nordic: [
			{ border: "garland", from: "12-01", to: "12-13" },
			{ border: "newyear", from: "12-31", to: "01-01" },
			{ border: "xmas", from: "12-14", to: "01-13" },	// until Knut
			{ border: "valentine", from: "02-10", to: "02-14" },
			{ border: "frost", from: "01-14", to: "02-29" },
			{ border: "clover", from: "03-13", to: "03-17" },	// until St Patrick's Day
			{ border: "easter", from: "easter-6", to: "easter+1" },	// Monday to Easter Monday
			{ border: "blossom", from: "04-20", to: "05-15" },
			{ border: "fireflies", from: "07-01", to: "07-31" },
			{ border: "spiderweb", from: "10-18", to: "10-24" },
			{ border: "halloween", from: "10-25", to: "10-31" },
			{ border: "autumn", from: "09-01", to: "11-30" },
			{ border: "aurora", dark: true },
			{ border: "weather" }
		]
		// "swedish" is added at the end of this file
	},

	// The days of one country, and at the end the holidays of many countries. They go before the calendar
	holidays: {
		canada: [
			{ border: "fireworks", country: "canada", from: "07-01", to: "07-01", dark: true },	// Canada Day
			{ border: "flags", country: "canada", from: "07-01", to: "07-01" },
			{ border: "harvest", from: "thanksgiving-canada-6", to: "thanksgiving-canada" }
		],
		denmark: [
			{ border: "flags", country: "denmark", from: "06-05", to: "06-05" },	// Constitution Day
			{ border: "midsummer", from: "06-19", to: "06-25" },	// around Sankthans, 23 June
			{ border: "candles", from: "12-13", to: "12-13" }	// Lucia
		],
		finland: [
			{ border: "midsummer", from: "midsummer-4", to: "midsummer+2" },	// Juhannus is in the same weekend as in Sweden
			{ border: "flags", country: "finland", from: "12-06", to: "12-06" }	// Independence Day
		],
		france: [
			{ border: "fireworks", country: "france", from: "07-14", to: "07-14", dark: true },	// the national day
			{ border: "flags", country: "france", from: "07-14", to: "07-14" }
		],
		norway: [
			{ border: "flags", country: "norway", from: "05-17", to: "05-17" },	// Constitution Day
			{ border: "midsummer", from: "06-19", to: "06-25" },	// around Sankthans, 23 June
			{ border: "candles", from: "12-13", to: "12-13" }	// Lucia
		],
		sweden: [
			{ border: "flags", country: "sweden", from: "06-06", to: "06-06" },	// National Day
			{ border: "midsummer", from: "midsummer-4", to: "midsummer+2" },	// Monday to Sunday
			{ border: "candles", from: "12-13", to: "12-13" }	// Lucia
		],
		uk: [	// it has no national day, so no flags
			{ border: "fireworks", country: "uk", from: "11-05", to: "11-05", dark: true }	// Bonfire Night
		],
		usa: [
			{ border: "fireworks", country: "usa", from: "07-04", to: "07-04", dark: true },	// Independence Day
			{ border: "flags", country: "usa", from: "07-04", to: "07-04" },
			{ border: "harvest", from: "thanksgiving-usa-6", to: "thanksgiving-usa" }
		],
		advent: [	// only the four Sundays before Christmas
			{ border: "advent", from: "advent", to: "advent" },
			{ border: "advent", from: "advent+7", to: "advent+7" },
			{ border: "advent", from: "advent+14", to: "advent+14" },
			{ border: "advent", from: "advent+21", to: "advent+21" }
		],
		diwali: [{ border: "diwali", from: "diwali-1", to: "diwali" }],
		holi: [{ border: "holi", from: "holi-1", to: "holi" }],	// the evening of the bonfire, and the day of the colours
		"lunar-new-year": [{ border: "lunarnewyear", from: "lunar-new-year-1", to: "lunar-new-year+2" }]	// New Year's Eve and three days
	},

	// Three days that follow the moon, as a list. Compared with published calendars, and calculated from the new and the full moon.
	// Lunar New Year: the date in China. The new moon of 2027 is at 23:57 in Beijing, and that is why some programs are a day late.
	// Diwali: Lakshmi Puja, for Delhi. Holi: the day of the colours in Delhi, after the evening of the bonfire (Holika Dahan)
	moonDays: {
		"lunar-new-year": { 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23", 2032: "02-11", 2033: "01-31", 2034: "02-19", 2035: "02-08", 2036: "01-28" },
		diwali: { 2027: "10-29", 2028: "10-17", 2029: "11-05", 2030: "10-26", 2031: "11-14", 2032: "11-02", 2033: "10-22", 2034: "11-10", 2035: "10-30", 2036: "10-18" },
		holi: { 2027: "03-22", 2028: "03-11", 2029: "03-01", 2030: "03-20", 2031: "03-09", 2032: "03-27", 2033: "03-16", 2034: "03-05", 2035: "03-24", 2036: "03-12" }
	},
	sampleYear: 2027,	// to see whether a date can be read at all. It has to be in all lists

	// "auto" follows the latitude. Without one it is the northern hemisphere. "northern" and "southern" are the names from version 1.1.0
	calendarName (name, lat) {
		if (name === "auto") name = lat < 0 ? "southern" : "northern";
		return name === "northern" || name === "southern" ? `${name} hemisphere` : name;
	},

	// Month and day as one number that can be compared: 31 December = 1231
	dayNumber (date) {
		return (date.getMonth() + 1) * 100 + date.getDate();
	},

	// Midsummer Eve in Sweden is the Friday between 19 and 25 June
	midsummerEve (year) {
		const weekday = new Date(year, 5, 19).getDay();	// months count from 0, so 5 = June. Friday = 5
		return new Date(year, 5, 19 + (5 - weekday + 7) % 7);
	},

	// Easter Sunday in the Gregorian calendar, by the method of Meeus, Jones and Butcher
	easterSunday (year) {
		const a = year % 19, b = Math.floor(year / 100), c = year % 100;
		const g = Math.floor((8 * b + 13) / 25);
		const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;	// days from 21 March to the full moon
		const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;	// and on to the Sunday
		const m = Math.floor((a + 11 * h + 22 * l) / 451);
		const n = h + l - 7 * m + 114;
		return new Date(year, Math.floor(n / 31) - 1, n % 31 + 1);
	},

	// Such as the 4th Thursday of November. month counts from 0, and weekday from 0 = Sunday
	nthWeekday (year, month, weekday, n) {
		const first = new Date(year, month, 1).getDay();
		return new Date(year, month, 1 + (weekday - first + 7) % 7 + 7 * (n - 1));
	},

	// The first Sunday of Advent. The fourth one is the last Sunday before Christmas Day, so it can be Christmas Eve
	firstAdvent (year) {
		return new Date(year, 11, 24 - new Date(year, 11, 24).getDay() - 21);
	},

	// How many candles burn: one more from every Sunday. All four when it isn't Advent, for a border that is chosen by hand
	adventCandles (date) {
		const weeks = Math.floor((date - this.firstAdvent(date.getFullYear())) / (7 * 86400000));
		return weeks < 0 ? 4 : Math.min(4, weeks + 1);
	},

	// A day from the list, or null in a year that isn't there
	moonDay (name, year) {
		const text = this.moonDays[name][year];
		return text ? new Date(year, Number(text.slice(0, 2)) - 1, Number(text.slice(3))) : null;
	},

	// The days that move from year to year, as they are written in a calendar
	movingDays: {
		advent: (year) => BordersCalendar.firstAdvent(year),
		diwali: (year) => BordersCalendar.moonDay("diwali", year),
		holi: (year) => BordersCalendar.moonDay("holi", year),
		"lunar-new-year": (year) => BordersCalendar.moonDay("lunar-new-year", year),
		midsummer: (year) => BordersCalendar.midsummerEve(year),
		easter: (year) => BordersCalendar.easterSunday(year),
		"thanksgiving-canada": (year) => BordersCalendar.nthWeekday(year, 9, 1, 2),	// the 2nd Monday of October
		"thanksgiving-usa": (year) => BordersCalendar.nthWeekday(year, 10, 4, 4)	// the 4th Thursday of November
	},

	// "12-13" or "midsummer-4" to a day number, or null if it can't be read, or isn't known for that year
	parseDay (text, year) {
		const fixed = (/^(\d\d)-(\d\d)$/).exec(text);
		if (fixed) {
			const [month, day] = [Number(fixed[1]), Number(fixed[2])];
			return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? month * 100 + day : null;
		}
		const moving = (/^([a-z-]*[a-z])([+-]\d+)?$/).exec(text);
		if (!moving || !Object.hasOwn(this.movingDays, moving[1])) return null;
		const date = this.movingDays[moving[1]](year);
		if (!date) return null;
		date.setDate(date.getDate() + Number(moving[2] ?? 0));	// a ?? b: b when a is missing
		return this.dayNumber(date);
	},

	// A train day: "MM-DD", or a schedule as used by MMM-ModuleScheduler, e.g. "00 17 4 JAN *"
	parseTrainDay (text) {
		const simple = this.parseDay(text, 2000);
		if (simple) return simple;
		const fields = String(text).trim().split(/\s+/);
		if (fields.length !== 5 && fields.length !== 6) return null;
		const [day, month] = fields.slice(-3, -1);	// the third and second from the end
		const names = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
		const number = names.indexOf(month.toUpperCase()) + 1 || Number(month);
		// A "*" would mean every day, so only real numbers are accepted
		if (!(/^\d+$/).test(day) || !(number >= 1 && number <= 12)) return null;
		return this.parseDay(`${String(number).padStart(2, "0")}-${day.padStart(2, "0")}`, 2000);
	},

	// What is wrong with this line of the schedule? Returns a text, or null when it is fine
	problem (entry, hasPlace) {
		if (!this.names.includes(entry?.border) && entry?.border !== "none") return `unknown border "${entry?.border}"`;
		if ((entry.from === undefined) !== (entry.to === undefined)) return "from and to are needed together";
		for (const text of [entry.from, entry.to]) {
			if (text !== undefined && this.parseDay(text, this.sampleYear) === null) return `can't read the date "${text}"`;
		}
		if (entry.dark && !hasPlace) return "dark needs lat and lon";
		const countries = this.countries[entry.border];
		if (entry.country !== undefined && !countries?.includes(entry.country)) return `no country "${entry.country}" for the border "${entry.border}"${countries ? `, only ${countries.join(", ")}` : ""}`;
		return null;
	},

	fits (entry, date) {
		if (entry.from === undefined) return true;
		const [today, from, to] = [this.dayNumber(date), this.parseDay(entry.from, date.getFullYear()), this.parseDay(entry.to, date.getFullYear())];
		if (from === null || to === null) return false;	// Diwali, Holi and Lunar New Year, in a year that isn't in the list
		return from <= to ? today >= from && today <= to : today >= from || today <= to;	// the second one crosses New Year
	},

	// Height of the sun in degrees, negative below the horizon. Good to a fraction of a degree.
	// Formula: Astronomical Almanac, low precision
	sunHeight (date, lat, lon) {
		const rad = Math.PI / 180;
		const d = date.getTime() / 86400000 - 10957.5;	// days since 1 January 2000, 12:00 UTC
		const g = (357.528 + 0.9856003 * d) * rad;
		const lambda = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
		const tilt = 23.439 * rad;
		const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda));
		const ascension = Math.atan2(Math.cos(tilt) * Math.sin(lambda), Math.cos(lambda));
		const hour = (280.46062 + 360.98564737 * d + lon) * rad - ascension;
		return Math.asin(Math.sin(lat * rad) * Math.sin(declination) + Math.cos(lat * rad) * Math.cos(declination) * Math.cos(hour)) / rad;
	},

	isDark (date, lat, lon) {
		return this.sunHeight(date, lat, lon) < -8;	// at -6 the sky is still blue. Far north it never gets this dark in summer
	},

	// Sunrise and sunset around the noon that is closest to this moment, in milliseconds. null when the sun stays up or down
	sunTimes (date, lat, lon) {
		const day = 86400000;
		const noon = (Math.round(date.getTime() / day + lon / 360 - 0.5) + 0.5 - lon / 360) * day;
		const isUp = (time) => this.sunHeight(new Date(time), lat, lon) > -0.83;	// the upper edge of the sun, bent by the air
		const walk = (step) => {
			if (!isUp(noon)) return null;
			for (let minute = 1; minute <= 720; minute++) if (!isUp(noon + step * minute * 60000)) return noon + step * minute * 60000;
			return null;
		};
		return { rise: walk(-1), set: walk(1) };
	},

	// Age of the moon: 0 = new, 0.5 = full. Counted from the new moon of 6 January 2000, right to within a day
	moonPhase (date) {
		const phase = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588;
		return phase - Math.floor(phase);
	},

	// "22:30" to minutes after midnight, or null if it can't be read
	parseTime (text) {
		const parts = (/^(\d\d?):(\d\d)$/).exec(text);
		return parts && Number(parts[1]) < 24 && Number(parts[2]) < 60 ? Number(parts[1]) * 60 + Number(parts[2]) : null;
	},

	// The daily border for this moment, with its start and end, or null. season = the border it would replace
	pickDaily (date, season, { daily, lat, lon }) {
		const time = date.getTime();
		const minutes = (count) => count * 60000;
		const slot = (border, start, length) => {
			const fits = daily.borders.includes(border) && time >= start && time < start + minutes(length);
			return fits ? { border, start, end: start + minutes(length) } : null;
		};
		const clock = (day, minute) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute).getTime();
		const hasPlace = Number.isFinite(lat) && Number.isFinite(lon);
		const { rise, set } = hasPlace ? this.sunTimes(date, lat, lon) : { rise: null, set: null };

		// The bedtime of this evening, or before noon that of the evening before. It may be after midnight
		const evening = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getHours() < 12 ? 1 : 0));
		// An hour later in summer, 16 May to 31 August, or half a year later in the south. Otherwise the sunset would come in between
		const seasonDay = ((evening.getMonth() + (lat < 0 ? 6 : 0)) % 12 + 1) * 100 + evening.getDate();
		const isSummer = seasonDay >= 516 && seasonDay <= 831;
		const bedtime = clock(evening, daily.bedtime + (daily.bedtime < 720 ? 1440 : 0) + (isSummer ? 60 : 0));

		// Both run from 10 minutes before the real moment to 30 minutes after. The drawn sun crosses the horizon about halfway
		let found = set === null ? null : slot("sunset", set - minutes(10), 40);
		if (!found && rise !== null) {
			const start = rise - minutes(10);
			// Dew comes in spring and autumn: April, May, September and October. In the south the seasons are half a year later
			const month = (date.getMonth() + (lat < 0 ? 6 : 0)) % 12 + 1;
			const hasDew = [4, 5, 9, 10].includes(month) && season !== "frost";
			found = slot("sunrise", start, 40) ?? (hasDew ? slot("dew", start + minutes(40), 120) : null);
		}
		found ??= slot("lanterns", bedtime - minutes(40), 40);
		if (!found && hasPlace && daily.borders.includes("stars") && this.isDark(date, lat, lon)) {
			// Every other hour instead of the aurora. In a season only after bedtime
			if (season === "aurora" ? date.getHours() % 2 === 1 : time >= bedtime) found = { border: "stars" };
		}
		return found;
	},

	// Every border once, for the demo, but the train both without and with presents, and the flags and fireworks of every country
	demoList () {
		return this.names.flatMap((border) => {
			if (border === "railway") return [false, true].map((presents) => ({ border, presents }));
			return this.countries[border]?.map((country) => ({ border, country, presents: false })) ?? [{ border, presents: false }];
		});
	},

	// The border for this moment: { border, presents }, a country for the flags and fireworks, and start and end for the daily ones that have them.
	// The train carries presents on train days and in December. Without "daily" there are only seasons
	pick (date, { schedule, trainDays = [], lat, lon, daily = null }) {
		if (trainDays.includes(this.dayNumber(date))) return { border: "railway", presents: true };
		const entry = schedule.find((line) => this.fits(line, date) && (!line.dark || this.isDark(date, lat, lon)));
		const season = entry?.border ?? "none";
		const isShared = daily && (daily.during === "all" ? season !== "none" : daily.during === "seasons" && this.shares.includes(season));
		const found = isShared ? this.pickDaily(date, season, { daily, lat, lon }) : null;
		return { border: season, presents: date.getMonth() === 11, ...(entry?.country && !found ? { country: entry.country } : null), ...found };
	}
};
BordersCalendar.calendars.swedish = [...BordersCalendar.holidays.sweden, ...BordersCalendar.calendars.nordic];

// The tests load this file with require(); on the mirror page there is no "module"
if (typeof module !== "undefined") module.exports = BordersCalendar;
