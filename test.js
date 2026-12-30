/* Tests that need no mirror and no internet. Run: node --test test.js */
const test = require("node:test");
const assert = require("node:assert");
const Calendar = require("./borders-calendar.js");

// At noon, on a longitude that suits the computer's own time zone, so it is daylight wherever the tests run
const lon = -new Date(2027, 0, 1).getTimezoneOffset() / 4;
const place = { "northern hemisphere": { lat: 51.48, lon }, "southern hemisphere": { lat: -33.87, lon }, swedish: { lat: 59, lon }, nordic: { lat: 59, lon } };
const settings = (name) => ({ schedule: Calendar.calendars[name], trainDays: [], ...place[name] });
const check = (name, expected) => {
	for (const [month, day, border] of expected) {
		assert.equal(Calendar.pick(new Date(2027, month - 1, day, 12), settings(name)).border, border, `${name}, day ${day} of month ${month}`);
	}
};

test("Midsummer Eve is the Friday from 19 to 25 June", () => {
	const eves = { 2024: 21, 2025: 20, 2026: 19, 2027: 25, 2028: 23 };
	for (const [year, day] of Object.entries(eves)) assert.equal(Calendar.dayNumber(Calendar.midsummerEve(Number(year))), 600 + day);
});

test("the northern calendar, at the first and last day of every period", () => {
	check("northern hemisphere", [
		[12, 1, "garland"], [12, 13, "garland"], [12, 14, "xmas"], [12, 30, "xmas"], [12, 31, "newyear"], [1, 1, "newyear"], [1, 2, "xmas"], [1, 6, "xmas"],
		[1, 7, "frost"], [2, 9, "frost"], [2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "frost"], [2, 28, "frost"],
		[3, 1, "weather"], [3, 12, "weather"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "weather"], [3, 21, "weather"], [3, 22, "easter"], [3, 29, "easter"], [3, 30, "weather"], [3, 31, "weather"], [4, 1, "blossom"], [4, 30, "blossom"], [5, 1, "weather"],
		[6, 18, "weather"], [6, 19, "midsummer"], [6, 25, "midsummer"], [6, 26, "weather"], [7, 1, "fireflies"], [7, 31, "fireflies"], [8, 1, "weather"],
		[8, 31, "weather"], [9, 1, "autumn"], [10, 17, "autumn"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"],
		[11, 1, "autumn"], [11, 30, "autumn"]
	]);
	assert.equal(Calendar.pick(new Date(2028, 1, 29, 12), settings("northern hemisphere")).border, "frost");
});

test("the southern calendar, at the first and last day of every period", () => {
	check("southern hemisphere", [
		[12, 1, "garland"], [12, 13, "garland"], [12, 14, "xmas"], [12, 31, "newyear"], [1, 1, "newyear"], [1, 6, "xmas"], [1, 7, "fireflies"], [1, 31, "fireflies"], [2, 1, "weather"],
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "weather"], [3, 1, "autumn"], [3, 12, "autumn"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "autumn"], [3, 21, "autumn"], [3, 22, "easter"], [3, 29, "easter"], [3, 30, "autumn"], [5, 31, "autumn"], [6, 1, "weather"],
		[7, 6, "weather"], [7, 7, "frost"], [8, 31, "frost"], [9, 1, "weather"], [9, 15, "blossom"], [10, 14, "blossom"], [10, 15, "weather"], [10, 17, "weather"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"], [11, 1, "weather"]
	]);
});

test("the calendar follows the latitude, unless one is chosen", () => {
	assert.equal(Calendar.calendarName("auto", 51), "northern hemisphere");
	assert.equal(Calendar.calendarName("auto", -34), "southern hemisphere");
	assert.equal(Calendar.calendarName("auto", null), "northern hemisphere");
	assert.equal(Calendar.calendarName("swedish", -34), "swedish");
	assert.equal(Calendar.calendarName("southern hemisphere", 51), "southern hemisphere");
	// The names from version 1.1.0 still work
	assert.equal(Calendar.calendarName("northern", -34), "northern hemisphere");
	assert.equal(Calendar.calendarName("southern", 51), "southern hemisphere");
});

test("the Swedish calendar, at the first and last day of every period", () => {
	check("swedish", [
		[12, 1, "garland"], [12, 12, "garland"], [12, 13, "candles"], [12, 14, "xmas"], [12, 30, "xmas"], [12, 31, "newyear"],
		[1, 1, "newyear"], [1, 2, "xmas"], [1, 13, "xmas"], [1, 14, "frost"], [2, 9, "frost"],
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "frost"], [2, 28, "frost"], [3, 1, "weather"], [3, 12, "weather"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "weather"], [3, 22, "easter"], [3, 29, "easter"], [3, 30, "weather"],
		[4, 19, "weather"], [4, 20, "blossom"], [5, 15, "blossom"], [5, 16, "weather"], [6, 5, "weather"], [6, 6, "flags"], [6, 7, "weather"],
		[6, 20, "weather"], [6, 21, "midsummer"], [6, 25, "midsummer"], [6, 27, "midsummer"], [6, 28, "weather"], [7, 1, "fireflies"], [7, 31, "fireflies"], [8, 1, "weather"],
		[8, 31, "weather"], [9, 1, "autumn"], [10, 17, "autumn"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"],
		[11, 1, "autumn"], [11, 30, "autumn"]
	]);
});

test("the moving days", () => {
	const check = (name, days) => {
		for (const [year, day] of Object.entries(days)) assert.equal(Calendar.parseDay(name, Number(year)), day, `${name} ${year}`);
	};
	check("easter", { 2024: 331, 2025: 420, 2026: 405, 2027: 328, 2028: 416, 2038: 425, 2285: 322 });	// the last two are the latest and the earliest there can be
	check("thanksgiving-usa", { 2024: 1128, 2026: 1126, 2027: 1125, 2028: 1123, 2029: 1122 });
	check("thanksgiving-canada", { 2024: 1014, 2026: 1012, 2027: 1011, 2028: 1009, 2029: 1008 });
	check("advent", { 2023: 1203, 2026: 1129, 2027: 1128, 2028: 1203, 2033: 1127 });	// 2023 and 2033: the latest and the earliest there can be
	check("lunar-new-year", { 2027: 206, 2028: 126, 2030: 203, 2034: 219, 2036: 128 });
	check("holi", { 2027: 322, 2029: 301, 2032: 327, 2036: 312 });
	assert.equal(Calendar.parseDay("holi-1", 2029), 228);	// into the month before
	assert.equal(Calendar.parseDay("holi-1", 2032), 326);
	check("diwali", { 2027: 1029, 2028: 1017, 2031: 1114, 2036: 1018 });
	assert.equal(Calendar.parseDay("diwali-1", 2027), 1028);
	assert.equal(Calendar.parseDay("lunar-new-year+2", 2033), 202);	// into the next month
	assert.equal(Calendar.parseDay("easter-6", 2027), 322);
	assert.equal(Calendar.parseDay("easter+4", 2027), 401);
	assert.equal(Calendar.parseDay("thanksgiving-usa-6", 2027), 1119);
	for (const wrong of ["easter-", "Easter", "thanksgiving", "christmas", "constructor", "easter 6", "-6"]) assert.equal(Calendar.parseDay(wrong, 2027), null, wrong);
});

// The calendar of a place, with the holidays of a country before it
const withHolidays = (country, name) => ({ ...settings(name), schedule: [...Calendar.holidays[country], ...Calendar.calendars[name]] });

test("the holidays of every country, at the first and last day", () => {
	const days = {
		canada: [[6, 30, "weather"], [7, 1, "flags"], [7, 2, "fireflies"], [10, 4, "autumn"], [10, 5, "harvest"], [10, 11, "harvest"], [10, 12, "autumn"]],
		denmark: [[6, 4, "weather"], [6, 5, "flags"], [6, 6, "weather"], [6, 19, "midsummer"], [6, 25, "midsummer"], [6, 26, "weather"], [12, 13, "candles"]],
		finland: [[6, 20, "weather"], [6, 21, "midsummer"], [6, 27, "midsummer"], [6, 28, "weather"], [12, 5, "garland"], [12, 6, "flags"], [12, 7, "garland"]],
		france: [[7, 13, "fireflies"], [7, 14, "flags"], [7, 15, "fireflies"]],
		norway: [[5, 16, "weather"], [5, 17, "flags"], [5, 18, "weather"], [6, 18, "weather"], [6, 19, "midsummer"], [6, 25, "midsummer"], [6, 26, "weather"], [12, 12, "garland"], [12, 13, "candles"], [12, 14, "xmas"]],
		sweden: [[6, 5, "weather"], [6, 6, "flags"], [6, 7, "weather"], [6, 21, "midsummer"], [6, 27, "midsummer"], [12, 13, "candles"]],
		uk: [[11, 4, "autumn"], [11, 5, "autumn"], [11, 6, "autumn"]],	// only fireworks, after dark
		usa: [[7, 3, "fireflies"], [7, 4, "flags"], [7, 5, "fireflies"], [11, 18, "autumn"], [11, 19, "harvest"], [11, 25, "harvest"], [11, 26, "autumn"]],
		advent: [[11, 27, "autumn"], [11, 28, "advent"], [11, 29, "autumn"], [12, 4, "garland"], [12, 5, "advent"], [12, 6, "garland"], [12, 12, "advent"], [12, 13, "garland"], [12, 18, "xmas"], [12, 19, "advent"], [12, 20, "xmas"], [12, 26, "xmas"]],
		diwali: [[10, 27, "halloween"], [10, 28, "diwali"], [10, 29, "diwali"], [10, 30, "halloween"]],
		holi: [[3, 20, "weather"], [3, 21, "holi"], [3, 22, "holi"], [3, 23, "easter"]],	// it goes before the week of Easter
		"lunar-new-year": [[2, 4, "frost"], [2, 5, "lunarnewyear"], [2, 8, "lunarnewyear"], [2, 9, "frost"]]
	};
	assert.deepEqual(Object.keys(days), Object.keys(Calendar.holidays));
	for (const [country, list] of Object.entries(days)) {
		const calendar = withHolidays(country, ["denmark", "finland", "norway", "sweden"].includes(country) ? "nordic" : "northern hemisphere");
		for (const [month, day, border] of list) {
			const found = Calendar.pick(new Date(2027, month - 1, day, 12), calendar);
			assert.equal(found.border, border, `${country}, day ${day} of month ${month}`);
			assert.equal(found.country, border === "flags" ? country : undefined);
		}
	}
});

test("the days that follow the moon are close to a new moon, or a full moon for Holi, and unknown after the list", () => {
	for (const [name, days] of Object.entries(Calendar.moonDays)) {
		assert.deepEqual(Object.keys(days), ["2027", "2028", "2029", "2030", "2031", "2032", "2033", "2034", "2035", "2036"]);
		assert.ok(days[Calendar.sampleYear]);
		for (const [year, text] of Object.entries(days)) {
			const phase = Calendar.moonPhase(new Date(`${year}-${text}T12:00:00Z`));
			const off = name === "holi" ? Math.abs(phase - 0.5) : Math.min(phase, 1 - phase);
			assert.ok(off * 29.53 < 2, `${name} ${year}: ${phase}`);	// moonPhase() is right to within a day, and Diwali can be the evening before
		}
		const late = { ...settings("northern hemisphere"), schedule: [...Calendar.holidays[name], { border: "weather" }] };
		assert.equal(Calendar.parseDay(name, 2037), null);
		for (const day = new Date(2037, 0, 1, 12); day.getFullYear() < 2038; day.setDate(day.getDate() + 1)) assert.equal(Calendar.pick(day, late).border, "weather");
		// One day unknown, in a line that ends on a fixed day
		assert.equal(Calendar.fits({ from: name, to: "12-31" }, new Date(2037, 11, 1)), false);
		assert.equal(Calendar.fits({ from: "01-01", to: name }, new Date(2037, 0, 5)), false);
	}
});

test("Advent: four Sundays in every year, never after Christmas Eve, with one candle more each time", () => {
	const calendar = withHolidays("advent", "nordic");
	for (let year = 2026; year < 2060; year++) {
		const found = [];
		for (const day = new Date(year, 10, 1, 12); day.getFullYear() === year; day.setDate(day.getDate() + 1)) {
			if (Calendar.pick(day, calendar).border === "advent") found.push([day.getDay(), Calendar.dayNumber(day), Calendar.adventCandles(day)]);
		}
		assert.deepEqual(found.map(([weekday,, candles]) => [weekday, candles]), [[0, 1], [0, 2], [0, 3], [0, 4]], String(year));
		assert.ok(found[0][1] >= 1127 && found[3][1] >= 1218 && found[3][1] <= 1224, String(year));
	}
	const candles = (...date) => Calendar.adventCandles(new Date(...date));
	assert.deepEqual([candles(2027, 10, 28, 0, 0), candles(2027, 11, 4, 23, 59), candles(2027, 11, 5, 0, 0), candles(2027, 11, 31), candles(2027, 6, 1)], [1, 1, 2, 4, 4]);
});

test("fireworks after dark, with the flags or the season before it", () => {
	// In the computer's own time, on a longitude that suits it
	const uk = (day, hour) => Calendar.pick(new Date(2027, 10, day, hour), withHolidays("uk", "northern hemisphere"));
	assert.deepEqual(uk(5, 14), { border: "autumn", presents: false });
	assert.deepEqual(uk(5, 20), { border: "fireworks", presents: false, country: "uk" });
	assert.deepEqual(uk(6, 20), { border: "autumn", presents: false });
	const usa = { ...withHolidays("usa", "northern hemisphere"), lat: 40 };
	assert.deepEqual(Calendar.pick(new Date(2027, 6, 4, 12), usa), { border: "flags", presents: false, country: "usa" });
	assert.deepEqual(Calendar.pick(new Date(2027, 6, 4, 23), usa), { border: "fireworks", presents: false, country: "usa" });
	const france = { ...withHolidays("france", "northern hemisphere"), lat: 47 };
	assert.deepEqual(Calendar.pick(new Date(2027, 6, 14, 23, 30), france), { border: "fireworks", presents: false, country: "france" });
	// A daily border that takes over has no country
	const all = { ...usa, daily: { during: "all", borders: ["lanterns"], bedtime: 1350 } };
	assert.equal(Calendar.pick(new Date(2027, 6, 4, 23, 0), all).country, undefined);
	assert.equal(Calendar.pick(new Date(2027, 6, 4, 23, 0), all).border, "lanterns");
});

test("every day of ten years has a border", () => {
	for (const name of Object.keys(Calendar.calendars)) {
		for (const day = new Date(2026, 0, 1, 12); day.getFullYear() < 2036; day.setDate(day.getDate() + 1)) {
			assert.ok(Calendar.names.includes(Calendar.pick(day, settings(name)).border), `${name} ${day}`);
		}
	}
});

test("the sun is highest at 90 degrees minus the distance between the latitude and the sun", () => {
	// On the longest and shortest days the sun is straight above latitude 23.44, north or south
	const highest = (day, lat) => {
		let height = -90;
		for (let minute = 0; minute < 24 * 60; minute++) height = Math.max(height, Calendar.sunHeight(new Date(Date.parse(`${day}T00:00:00Z`) + minute * 60000), lat, 0));
		return height;
	};
	const cases = [["2027-06-21", 51.48, 23.44], ["2027-12-22", 51.48, -23.44], ["2027-06-21", -33.87, 23.44], ["2027-12-22", -33.87, -23.44]];
	for (const [day, lat, sun] of cases) assert.ok(Math.abs(highest(day, lat) - (90 - Math.abs(lat - sun))) < 0.1, `${day} at ${lat}`);
	// Greenwich: the sun is highest close to 12:00 UTC, and up at 12:00 but not at 00:00
	assert.ok(Calendar.sunHeight(new Date("2027-03-20T12:00:00Z"), 51.48, 0) > 38);
	assert.ok(Calendar.sunHeight(new Date("2027-03-20T00:00:00Z"), 51.48, 0) < -38);
});

test("aurora only after dark", () => {
	const at = (text, lat) => {
		const date = new Date(text);
		return Calendar.pick(date, { ...settings("northern hemisphere"), lat, lon: 0 }).border;
	};
	assert.equal(at("2027-05-10T22:30:00Z", 51.48), "aurora");
	assert.equal(at("2027-05-10T16:00:00Z", 51.48), "weather");
	assert.equal(at("2027-06-10T00:00:00Z", 51.48), "aurora");
	assert.equal(at("2027-06-10T00:00:00Z", 60), "weather");	// far north, dusk lasts all night
	assert.equal(at("2027-10-10T21:30:00Z", 51.48), "autumn");	// the season goes first
});

test("train days", () => {
	assert.equal(Calendar.parseTrainDay("03-07"), 307);
	assert.equal(Calendar.parseTrainDay("00 17 4 JAN *"), 104);
	assert.equal(Calendar.parseTrainDay("45 59 23 31 dec *"), 1231);
	assert.equal(Calendar.parseTrainDay("0 8 9 11 *"), 1109);
	for (const wrong of ["", "15 7 * * *", "0 8 1,2 JAN *", "0 8 40 JAN *", "0 8 1 13 *", "nonsense", undefined]) assert.equal(Calendar.parseTrainDay(wrong), null, wrong);
	const birthday = { ...settings("northern hemisphere"), trainDays: [104] };
	assert.deepEqual(Calendar.pick(new Date(2027, 0, 4), birthday), { border: "railway", presents: true });
	assert.deepEqual(Calendar.pick(new Date(2027, 0, 5), birthday), { border: "xmas", presents: false });
});

test("the demo shows every border, the train twice, and the flags and fireworks of every country", () => {
	const list = Calendar.demoList();
	assert.deepEqual([...new Set(list.map((entry) => entry.border))], Calendar.names);
	for (const [border, countries] of Object.entries(Calendar.countries)) assert.deepEqual(list.filter((entry) => entry.border === border).map((entry) => entry.country), countries);
	const extra = Object.values(Calendar.countries).flat().length - Object.keys(Calendar.countries).length;
	assert.equal(list.length, Calendar.names.length + 1 + extra);
	assert.deepEqual(list.filter((entry) => entry.border === "railway").map((entry) => entry.presents), [false, true]);
});

test("mistakes in the schedule are found", () => {
	for (const entry of [...Object.values(Calendar.calendars), ...Object.values(Calendar.holidays)].flat()) assert.equal(Calendar.problem(entry, true), null);
	assert.match(Calendar.problem({ border: "frots" }, true), /unknown border/);
	assert.match(Calendar.problem({ border: "frost", from: "01-01" }, true), /together/);
	assert.match(Calendar.problem({ border: "frost", from: "1 Jan", to: "01-31" }, true), /can't read/);
	assert.match(Calendar.problem({ border: "aurora", dark: true }, false), /lat and lon/);
	assert.match(Calendar.problem(undefined, true), /unknown border/);
	assert.match(Calendar.problem({ border: "flags", country: "mars" }, true), /no country "mars".*only canada/);
	assert.match(Calendar.problem({ border: "frost", country: "usa" }, true), /no country "usa"/);
	assert.equal(Calendar.problem({ border: "flags" }, true), null);
});

const daily = { during: "seasons", borders: Calendar.daily, bedtime: 1350 };	// 22:30
// The borders of one day, minute by minute, without repeats: ["stars", "frost", "sunrise", ...]
const wholeDay = (month, day, name, changes = {}) => {
	const list = [];
	for (let minute = 0; minute < 1440; minute++) {
		const { border } = Calendar.pick(new Date(2027, month - 1, day, 0, minute), { ...settings(name), daily: { ...daily, ...changes } });
		if (list.at(-1) !== border) list.push(border);
	}
	return list;
};

test("sunrise and sunset, to within 3 minutes", () => {
	const near = (time, text) => assert.ok(Math.abs(time - Date.parse(text)) < 3 * 60000, `${new Date(time).toISOString()} is not close to ${text}`);
	const greenwich = Calendar.sunTimes(new Date("2027-03-20T15:00:00Z"), 51.48, 0);
	near(greenwich.rise, "2027-03-20T06:04:00Z");
	near(greenwich.set, "2027-03-20T18:13:00Z");
	// Half a day apart around noon, whichever moment of the day is asked for
	for (const hour of ["01", "11", "13", "23"]) {
		const { rise, set } = Calendar.sunTimes(new Date(`2027-06-21T${hour}:30:00Z`), 51.48, 0);
		assert.ok(rise < set && set - rise > 16 * 3600000 && set - rise < 17 * 3600000);
	}
	assert.deepEqual(Calendar.sunTimes(new Date("2027-12-22T12:00:00Z"), 70, 20), { rise: null, set: null });	// polar night
	assert.deepEqual(Calendar.sunTimes(new Date("2027-06-21T12:00:00Z"), 70, 20), { rise: null, set: null });	// midnight sun
});

test("the daily borders share the day with the season", () => {
	assert.deepEqual(wholeDay(10, 10, "northern hemisphere"), ["stars", "autumn", "sunrise", "dew", "autumn", "sunset", "autumn", "lanterns", "stars"]);
	assert.deepEqual(wholeDay(1, 20, "swedish"), ["stars", "frost", "sunrise", "frost", "sunset", "frost", "lanterns", "stars"]);
	assert.deepEqual(wholeDay(4, 25, "northern hemisphere").filter((name) => name !== "stars"), ["blossom", "sunrise", "dew", "blossom", "sunset", "blossom", "lanterns"]);
	const free = wholeDay(3, 20, "northern hemisphere");
	for (const name of ["aurora", "stars", "weather", "sunrise", "sunset", "lanterns"]) assert.ok(free.includes(name), name);
	assert.ok(!free.includes("dew"));	// too early in the year
});

test("the holidays keep the whole day, unless daily is all", () => {
	for (const [month, day, border] of [[12, 24, "xmas"], [12, 31, "newyear"], [2, 14, "valentine"], [3, 17, "clover"], [10, 20, "spiderweb"], [10, 31, "halloween"]]) {
		assert.deepEqual(wholeDay(month, day, "northern hemisphere"), [border]);
		assert.ok(wholeDay(month, day, "northern hemisphere", { during: "all" }).includes("sunrise"), border);
	}
	assert.deepEqual(wholeDay(10, 10, "northern hemisphere", { during: "never" }), ["autumn"]);
	const birthday = { ...settings("northern hemisphere"), trainDays: [1010], daily: { ...daily, during: "all" } };
	assert.equal(Calendar.pick(new Date(2027, 9, 10, 22), birthday).border, "railway");
});

test("only the chosen daily borders, and only the lanterns without a place", () => {
	assert.deepEqual(wholeDay(10, 10, "northern hemisphere", { borders: ["sunset"] }), ["autumn", "sunset", "autumn"]);
	const noPlace = { schedule: [{ border: "autumn" }], lat: null, lon: null, daily };
	assert.equal(Calendar.pick(new Date(2027, 9, 10, 22), noPlace).border, "lanterns");
	assert.equal(Calendar.pick(new Date(2027, 9, 10, 23), noPlace).border, "autumn");
});

test("the times of the daily borders", () => {
	const at = (month, day, hour, minute, changes = {}) => Calendar.pick(new Date(2027, month - 1, day, hour, minute), { ...settings("northern hemisphere"), daily: { ...daily, ...changes } });
	// Sunrise and sunset: from 10 minutes before the real moment to 30 minutes after, also when that is very early
	const { lat } = place["northern hemisphere"];
	const { rise, set } = Calendar.sunTimes(new Date(2027, 4, 10, 12), lat, lon);
	const after = (time, minutes) => Calendar.pick(new Date(time + minutes * 60000), { ...settings("northern hemisphere"), daily });
	for (const [time, border] of [[rise, "sunrise"], [set, "sunset"]]) {
		assert.notEqual(after(time, -11).border, border);
		for (const minutes of [-10, 0, 29]) assert.equal(after(time, minutes).border, border);
		assert.notEqual(after(time, 30).border, border);
		assert.deepEqual([after(time, 0).start, after(time, 0).end], [time - 10 * 60000, time + 30 * 60000]);
	}
	assert.equal(after(rise, 30).border, "dew");
	assert.equal(after(rise, 149).border, "dew");
	assert.equal(after(rise, 150).border, "weather");
	// Lanterns until bedtime, also when that is after midnight
	assert.equal(at(10, 10, 21, 49).border, "autumn");
	assert.equal(at(10, 10, 21, 50).border, "lanterns");
	assert.equal(at(10, 10, 22, 29).border, "lanterns");
	assert.equal(at(10, 10, 22, 30).border, "stars");
	assert.equal(at(10, 10, 23, 50, { bedtime: 30 }).border, "lanterns");
	assert.equal(at(10, 11, 0, 29, { bedtime: 30 }).border, "lanterns");
	assert.equal(at(10, 11, 0, 31, { bedtime: 30 }).border, "stars");
	// An hour later in summer, from 16 May to 31 August
	for (const [month, day, isLater] of [[5, 15, false], [5, 16, true], [7, 10, true], [8, 31, true], [9, 1, false]]) {
		assert.equal(at(month, day, 22, 20).border === "lanterns", !isLater, `22:20, day ${day} of month ${month}`);
		assert.equal(at(month, day, 23, 20).border === "lanterns", isLater, `23:20, day ${day} of month ${month}`);
	}
	assert.equal(at(7, 11, 0, 50, { bedtime: 0 }).border, "lanterns");
	const south = (month) => Calendar.pick(new Date(2027, month - 1, 20, 23, 20), { ...settings("southern hemisphere"), daily }).border;
	assert.equal(south(1), "lanterns");
	assert.notEqual(south(7), "lanterns");
});

test("dew only in spring and autumn, half a year later in the south", () => {
	const dewMonths = (name) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((month) => wholeDay(month, 12, name).includes("dew"));
	assert.deepEqual(dewMonths("northern hemisphere"), [4, 5, 9, 10]);
	assert.deepEqual(dewMonths("swedish"), [4, 5, 9, 10]);
	assert.deepEqual(dewMonths("southern hemisphere"), [3, 4, 10, 11]);
});

test("moon phases and times", () => {
	const phase = (text) => Calendar.moonPhase(new Date(text));
	assert.ok(Math.abs(phase("2026-08-12T17:37:00Z") - 0.5) > 0.46);	// new moon, the solar eclipse over Spain
	assert.ok(Math.abs(phase("2025-09-07T18:09:00Z") - 0.5) < 0.04);	// full moon, with a lunar eclipse
	assert.equal(Calendar.parseTime("06:30"), 390);
	assert.equal(Calendar.parseTime("0:15"), 15);
	for (const wrong of ["24:00", "12:60", "half past six", 630, undefined]) assert.equal(Calendar.parseTime(wrong), null);
});
