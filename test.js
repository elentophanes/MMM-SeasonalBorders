/* Tests that need no mirror and no internet. Run: node --test test.js */
const test = require("node:test");
const assert = require("node:assert");
const Calendar = require("./borders-calendar.js");

// At noon, on a longitude that suits the computer's own time zone, so it is daylight wherever the tests run
const lon = -new Date(2027, 0, 1).getTimezoneOffset() / 4;
const place = { northern: { lat: 51.48, lon }, southern: { lat: -33.87, lon }, swedish: { lat: 59, lon } };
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
	check("northern", [
		[12, 1, "garland"], [12, 13, "garland"], [12, 14, "xmas"], [12, 30, "xmas"], [12, 31, "newyear"], [1, 1, "newyear"], [1, 2, "xmas"], [1, 6, "xmas"],
		[1, 7, "frost"], [2, 9, "frost"], [2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "frost"], [2, 28, "frost"],
		[3, 1, "weather"], [3, 31, "weather"], [4, 1, "blossom"], [4, 30, "blossom"], [5, 1, "weather"],
		[6, 18, "weather"], [6, 19, "midsummer"], [6, 25, "midsummer"], [6, 26, "weather"], [7, 1, "fireflies"], [7, 31, "fireflies"], [8, 1, "weather"],
		[8, 31, "weather"], [9, 1, "autumn"], [10, 17, "autumn"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"],
		[11, 1, "autumn"], [11, 30, "autumn"]
	]);
	assert.equal(Calendar.pick(new Date(2028, 1, 29, 12), settings("northern")).border, "frost");
});

test("the southern calendar, at the first and last day of every period", () => {
	check("southern", [
		[12, 1, "garland"], [12, 13, "garland"], [12, 14, "xmas"], [12, 31, "newyear"], [1, 1, "newyear"], [1, 6, "xmas"], [1, 7, "fireflies"], [1, 31, "fireflies"], [2, 1, "weather"],
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "weather"], [3, 1, "autumn"], [5, 31, "autumn"], [6, 1, "weather"],
		[7, 6, "weather"], [7, 7, "frost"], [8, 31, "frost"], [9, 1, "weather"], [9, 15, "blossom"], [10, 14, "blossom"], [10, 15, "weather"], [10, 17, "weather"], [10, 18, "spiderweb"], [10, 24, "spiderweb"], [10, 25, "halloween"], [10, 31, "halloween"], [11, 1, "weather"]
	]);
});

test("the calendar follows the latitude, unless one is chosen", () => {
	assert.equal(Calendar.calendarName("auto", 51), "northern");
	assert.equal(Calendar.calendarName("auto", -34), "southern");
	assert.equal(Calendar.calendarName("auto", null), "northern");
	assert.equal(Calendar.calendarName("swedish", -34), "swedish");
});

test("the Swedish calendar, at the first and last day of every period", () => {
	check("swedish", [
		[12, 1, "garland"], [12, 12, "garland"], [12, 13, "candles"], [12, 14, "xmas"], [12, 30, "xmas"], [12, 31, "newyear"],
		[1, 1, "newyear"], [1, 2, "xmas"], [1, 13, "xmas"], [1, 14, "frost"], [2, 9, "frost"],
		[2, 10, "valentine"], [2, 14, "valentine"], [2, 15, "frost"], [2, 28, "frost"], [3, 1, "weather"],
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
		return Calendar.pick(date, { ...settings("northern"), lat, lon: 0 }).border;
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
	const birthday = { ...settings("northern"), trainDays: [104] };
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
