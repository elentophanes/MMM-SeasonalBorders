/* Which border belongs to which day. No drawing code here, so the tests can use this file without a mirror. */
const BordersCalendar = {
	names: ["aurora", "frost", "railway", "xmas", "lights", "garland", "candles", "newyear", "valentine", "blossom", "midsummer", "fireflies", "autumn", "halloween", "spiderweb", "weather"],

	// The first line that fits is used, so special days come before long periods.
	// from/to: "MM-DD", or "midsummer" (Midsummer Eve) plus or minus a number of days. No dates = all year.
	// dark: true = only after dark
	calendars: {
		northern: [
			{ border: "garland", from: "12-01", to: "12-13" },
			{ border: "newyear", from: "12-31", to: "01-01" },	// before xmas, which covers the same days
			{ border: "xmas", from: "12-14", to: "01-06" },	// until Epiphany. "lights" is the same in warm white
			{ border: "valentine", from: "02-10", to: "02-14" },	// before frost, which covers the same days
			{ border: "frost", from: "01-07", to: "02-29" },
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
		southern: [
			{ border: "garland", from: "12-01", to: "12-13" },
			{ border: "newyear", from: "12-31", to: "01-01" },
			{ border: "xmas", from: "12-14", to: "01-06" },
			{ border: "fireflies", from: "01-07", to: "01-31" },
			{ border: "valentine", from: "02-10", to: "02-14" },
			{ border: "autumn", from: "03-01", to: "05-31" },
			{ border: "frost", from: "07-07", to: "08-31" },
			{ border: "blossom", from: "09-15", to: "10-14" },
			{ border: "spiderweb", from: "10-18", to: "10-24" },
			{ border: "halloween", from: "10-25", to: "10-31" },
			{ border: "aurora", dark: true },
			{ border: "weather" }
		],
		swedish: [
			{ border: "garland", from: "12-01", to: "12-12" },
			{ border: "candles", from: "12-13", to: "12-13" },	// Lucia
			{ border: "newyear", from: "12-31", to: "01-01" },
			{ border: "xmas", from: "12-14", to: "01-13" },	// until Knut
			{ border: "valentine", from: "02-10", to: "02-14" },
			{ border: "frost", from: "01-14", to: "02-29" },
			{ border: "blossom", from: "04-20", to: "05-15" },
			{ border: "midsummer", from: "midsummer-4", to: "midsummer+2" },	// Monday to Sunday
			{ border: "fireflies", from: "07-01", to: "07-31" },
			{ border: "spiderweb", from: "10-18", to: "10-24" },
			{ border: "halloween", from: "10-25", to: "10-31" },
			{ border: "autumn", from: "09-01", to: "11-30" },
			{ border: "aurora", dark: true },
			{ border: "weather" }
		]
	},

	// "auto" follows the latitude. Without one it is northern
	calendarName (name, lat) {
		return name === "auto" ? (lat < 0 ? "southern" : "northern") : name;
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

	// "12-13" or "midsummer-4" to a day number, or null if it can't be read
	parseDay (text, year) {
		const fixed = (/^(\d\d)-(\d\d)$/).exec(text);
		if (fixed) {
			const [month, day] = [Number(fixed[1]), Number(fixed[2])];
			return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? month * 100 + day : null;
		}
		const moving = (/^midsummer([+-]\d+)?$/).exec(text);
		if (!moving) return null;
		const date = this.midsummerEve(year);
		date.setDate(date.getDate() + Number(moving[1] ?? 0));	// a ?? b: b when a is missing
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
			if (text !== undefined && this.parseDay(text, 2000) === null) return `can't read the date "${text}"`;
		}
		if (entry.dark && !hasPlace) return "dark needs lat and lon";
		return null;
	},

	fits (entry, date) {
		if (entry.from === undefined) return true;
		const [today, from, to] = [this.dayNumber(date), this.parseDay(entry.from, date.getFullYear()), this.parseDay(entry.to, date.getFullYear())];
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

	// Every border once, for the demo, and the train both without and with presents
	demoList () {
		return this.names.flatMap((border) => (border === "railway" ? [false, true] : [false]).map((presents) => ({ border, presents })));
	},

	// The border for this moment: { border, presents }. The train carries presents on train days and in December
	pick (date, { schedule, trainDays = [], lat, lon }) {
		if (trainDays.includes(this.dayNumber(date))) return { border: "railway", presents: true };
		const entry = schedule.find((line) => this.fits(line, date) && (!line.dark || this.isDark(date, lat, lon)));
		return { border: entry?.border ?? "none", presents: date.getMonth() === 11 };
	}
};

// The tests load this file with require(); on the mirror page there is no "module"
if (typeof module !== "undefined") module.exports = BordersCalendar;
