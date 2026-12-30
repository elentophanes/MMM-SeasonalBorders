/* config.schema.json describes the settings for editors and other programs. These tests fail when it differs from the module.
   Run them with: node --run test */
const test = require("node:test");
const assert = require("node:assert");
const Calendar = require("./borders-calendar.js");
const { start } = require("./pretend-mirror.js");
const { properties, definitions } = require("./config.schema.json");

const plain = (value) => JSON.parse(JSON.stringify(value));	// objects from another page are never deepEqual
const sorted = (list) => [...list].sort();
const errors = (settings) => start({ lat: 51.48, lon: 0, ...settings }, { isDrawing: false }).log.error;
const accepts = (settings) => assert.deepEqual(errors(settings), [], JSON.stringify(settings));
const refuses = (settings) => assert.equal(errors(settings).length, 1, JSON.stringify(settings));
const borders = start({}, { isDrawing: false }).module;

test("the same settings, with the same defaults", () => {
	const defaults = Object.fromEntries(Object.entries(properties).map(([name, property]) => [name, property.default]));
	assert.deepEqual(defaults, plain(borders.defaults));
	const { brightness, renderScale } = properties;
	assert.deepEqual([brightness.minimum, brightness.maximum, renderScale.minimum, renderScale.maximum], [0, 1, 0.25, 1]);
});

test("the module accepts the values in the schema, and refuses others", () => {
	for (const calendar of properties.calendar.enum) accepts({ calendar });
	for (const border of definitions.border.enum) accepts({ border });
	for (const name of definitions.holidays.enum) accepts({ holidays: name });
	for (const country of definitions.country.enum) {
		accepts({ holidays: [country, { border: "flags", country, from: "easter-6", to: "12-24", dark: true }] });
	}
	for (const wrong of [{ calendar: "wrong" }, { border: "wrong" }, { holidays: "wrong" }, { holidays: [{ border: "wrong" }] }, { schedule: [{ border: "xmas", from: "13-01", to: "12-24" }] }]) refuses(wrong);
	for (const name of ["frost", "spiderweb", "blossom"]) {
		for (const mode of properties[name].properties.mode.enum) accepts({ [name]: { mode } });
		refuses({ [name]: { mode: "wrong" } });
	}
	for (const during of properties.daily.properties.during.enum) accepts({ daily: { during } });
	for (const daily of [{ during: "wrong" }, { borders: ["wrong"] }, { bedtime: "24:00" }]) refuses({ daily });
});

test("the same calendars, borders, countries and moving days", () => {
	assert.deepEqual(sorted(properties.calendar.enum), sorted(["auto", "northern", "southern", ...Object.keys(Calendar.calendars)]));
	assert.deepEqual(definitions.border.enum, [...Calendar.names, "none"]);
	assert.deepEqual(sorted(definitions.holidays.enum), sorted(Object.keys(Calendar.holidays)));
	for (const country of Object.values(Calendar.countries).flat()) assert.ok(definitions.country.enum.includes(country) && definitions.holidays.enum.includes(country), country);
	const day = new RegExp(definitions.day.pattern);
	for (const text of ["12-24", ...Object.keys(Calendar.movingDays), "easter-6", "midsummer+2"]) assert.ok(day.test(text) && Calendar.parseDay(text, 2027), text);
	for (const text of ["13-01", "12-32", "christmas", "1-1"]) assert.ok(!day.test(text) && !Calendar.parseDay(text, 2027), text);
	for (const line of [...Object.values(Calendar.calendars), ...Object.values(Calendar.holidays)].flat()) {
		for (const key of Object.keys(line)) assert.ok(definitions.line.properties[key], key);
		if (line.from) assert.ok(day.test(line.from) && day.test(line.to), line.from);
	}
});

test("the same settings for the borders that grow, and for the daily borders", () => {
	const defaults = (name) => Object.fromEntries(Object.entries(properties[name].properties).map(([key, value]) => [key, value.default ?? definitions.growTime.default]));
	for (const name of ["frost", "spiderweb", "blossom"]) assert.deepEqual(defaults(name), plain(borders[name]));
	const { bedtime, ...rest } = defaults("daily");
	assert.deepEqual({ ...rest, bedtime: Calendar.parseTime(bedtime) }, plain(borders.calendar.daily));
	assert.deepEqual(properties.daily.properties.borders.items.enum, Calendar.daily);
});
