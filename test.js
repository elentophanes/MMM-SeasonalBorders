/* Tests that need no mirror and no internet. Run: node --test test.js */
const test = require("node:test");
const assert = require("node:assert");
const Calendar = require("./borders-calendar.js");

// At noon, on a longitude that suits the computer's own time zone, so it is daylight wherever the tests run
const lon = -new Date(2027, 0, 1).getTimezoneOffset() / 4;
const place = { "northern hemisphere": { lat: 51.48, lon }, "southern hemisphere": { lat: -33.87, lon }, swedish: { lat: 59, lon } };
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
		[3, 1, "weather"], [3, 12, "weather"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "weather"], [3, 31, "weather"], [4, 1, "blossom"], [4, 30, "blossom"], [5, 1, "weather"],
		[6, 18, "weather"], [6, 19, "midsummer"], [6, 25, "midsummer"], [6, 26, "weather"], [7, 1, "fireflies"], [7, 31, "fireflies"], [8, 1, "weather"],
		[8, 31, "weather"], [9, 1, "autumn"], [10, 17, "autumn"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"],
		[11, 1, "autumn"], [11, 30, "autumn"]
	]);
	assert.equal(Calendar.pick(new Date(2028, 1, 29, 12), settings("northern hemisphere")).border, "frost");
});

test("the southern calendar, at the first and last day of every period", () => {
	check("southern hemisphere", [
		[12, 1, "garland"], [12, 13, "garland"], [12, 14, "xmas"], [12, 31, "newyear"], [1, 1, "newyear"], [1, 6, "xmas"], [1, 7, "fireflies"], [1, 31, "fireflies"], [2, 1, "weather"],
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "weather"], [3, 1, "autumn"], [3, 12, "autumn"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "autumn"], [5, 31, "autumn"], [6, 1, "weather"],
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
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "frost"], [2, 28, "frost"], [3, 1, "weather"], [3, 12, "weather"], [3, 13, "clover"], [3, 17, "clover"], [3, 18, "weather"],
		[4, 19, "weather"], [4, 20, "blossom"], [5, 15, "blossom"], [5, 16, "weather"],
		[6, 20, "weather"], [6, 21, "midsummer"], [6, 25, "midsummer"], [6, 27, "midsummer"], [6, 28, "weather"], [7, 1, "fireflies"], [7, 31, "fireflies"], [8, 1, "weather"],
		[8, 31, "weather"], [9, 1, "autumn"], [10, 17, "autumn"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"],
		[11, 1, "autumn"], [11, 30, "autumn"]
	]);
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

test("the demo shows every border, and the train twice", () => {
	const list = Calendar.demoList();
	assert.deepEqual([...new Set(list.map((entry) => entry.border))], Calendar.names);
	assert.equal(list.length, Calendar.names.length + 1);
	assert.deepEqual(list.filter((entry) => entry.border === "railway").map((entry) => entry.presents), [false, true]);
});

test("mistakes in the schedule are found", () => {
	for (const entry of Object.values(Calendar.calendars).flat()) assert.equal(Calendar.problem(entry, true), null);
	assert.match(Calendar.problem({ border: "frots" }, true), /unknown border/);
	assert.match(Calendar.problem({ border: "frost", from: "01-01" }, true), /together/);
	assert.match(Calendar.problem({ border: "frost", from: "1 Jan", to: "01-31" }, true), /can't read/);
	assert.match(Calendar.problem({ border: "aurora", dark: true }, false), /lat and lon/);
	assert.match(Calendar.problem(undefined, true), /unknown border/);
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
