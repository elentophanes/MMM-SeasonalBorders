/* Tests the module itself on a pretend page: the settings, the messages, the demo and hiding. Run them with: node --run test */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const Calendar = require("./borders-calendar.js");
const { start, files } = require("./pretend-mirror.js");

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
const place = { lat: 51.48, lon: 0 };	// Greenwich
const second = 1000, minute = 60 * second, day = 24 * 60 * minute;
const clover = { date: new Date(2027, 2, 15, 12) }, still = { ...clover, isDrawing: false };	// in the days of the clover

test("the border follows the calendar, also when the day changes", () => {
	const page = start({ daily: { during: "never" } }, { date: new Date(2027, 2, 17, 23, 58), isDrawing: false });
	assert.equal(page.border(), "clover");
	page.wait(5 * minute);
	assert.equal(page.border(), "weather");	// 18 March
	assert.deepEqual(page.log.error, []);
});

test("testDate goes before the clock", () => {
	assert.equal(start({ testDate: "2027-10-31" }, still).border(), "halloween");
	assert.equal(start({ testDate: "2027-02-14T12:30" }, still).border(), "valentine");
});

test("a message shows a border until the reset", () => {
	const page = start({}, still);
	page.send("SEASONAL_BORDER_SET", { border: "flags", country: "norway" });
	assert.deepEqual([page.border(), page.module.shown.country], ["flags", "norway"]);
	page.wait(40 * day);
	assert.equal(page.border(), "flags");
	page.send("SEASONAL_BORDER_RESET");
	assert.notEqual(page.border(), "flags");
});

test("a message with minutes ends by itself, and a new message starts its own time", () => {
	const page = start({ border: "frost" }, still);
	page.send("SEASONAL_BORDER_SET", { border: "xmas", minutes: 30 });
	page.wait(20 * minute);
	page.send("SEASONAL_BORDER_SET", { border: "newyear", minutes: 30 });
	page.wait(30 * minute - 1);
	assert.equal(page.border(), "newyear");
	page.wait(1);
	assert.equal(page.border(), "frost");
});

test("a message can last longer than a timer of the browser", () => {
	const page = start({ border: "frost" }, still);
	for (const days of [24, 25, 30, 60]) {
		page.send("SEASONAL_BORDER_SET", { border: "xmas", minutes: days * 24 * 60 });
		page.wait(days * day - 1);
		assert.equal(page.border(), "xmas", `${days} days`);
		page.wait(1);
		assert.equal(page.border(), "frost", `${days} days`);
	}
	page.send("SEASONAL_BORDER_SET", { border: "xmas", minutes: 60 * 24 * 60 });
	page.wait(30 * day);	// in the second part of the time, a new message still stops it
	page.send("SEASONAL_BORDER_SET", { border: "newyear" });
	page.wait(60 * day);
	assert.equal(page.border(), "newyear");
});

test("a daily border plays once, spread over the minutes of the message", () => {
	const page = start({ border: "frost" }, still);
	page.send("SEASONAL_BORDER_SET", { border: "sunrise", minutes: 40 });
	page.wait(20 * minute);
	assert.ok(Math.abs(page.module.progress() - 0.5) < 0.01);
	page.wait(20 * minute);
	assert.equal(page.border(), "frost");
});

test("a wrong message changes nothing, and is reported", () => {
	const page = start({ border: "frost" }, still);
	for (const payload of [undefined, null, {}, { border: "tinsel" }, { border: "toString" }]) page.send("SEASONAL_BORDER_SET", payload);
	assert.equal(page.border(), "frost");
	assert.equal(page.log.warn.length, 5);
	page.send("SOMETHING_ELSE", { border: "xmas" });
	assert.equal(page.border(), "frost");
});

test("the temperature comes from the current weather, in Celsius", () => {
	for (const [units, value, wanted] of [["metric", -4, -4], ["imperial", 14, -10]]) {
		const page = start({}, { ...still, units });
		page.send("WEATHER_UPDATED", { currentWeather: { temperature: value } });
		page.send("WEATHER_UPDATED", { currentWeather: null });
		page.send("WEATHER_UPDATED");
		assert.equal(Math.round(page.module.temperature), wanted);
	}
});

test("the demo shows every border with its name, and starts again", () => {
	const page = start({ border: "frost" }, still), list = Calendar.demoList();
	page.send("SEASONAL_BORDER_DEMO", { seconds: 10 });
	for (const [i, { border }] of [...list, list[0]].entries()) {
		page.wait(5 * second);
		assert.equal(page.border(), border);
		assert.ok(page.label().startsWith(`${i % list.length + 1}/${list.length} ${border}`), page.label());
		page.wait(5 * second);
	}
	page.send("SEASONAL_BORDER_RESET");
	page.wait(5 * second);
	assert.deepEqual([page.border(), page.label()], ["frost", ""]);
	assert.equal(start({ demo: 30 }, still).border(), list[0].border);
});

test("mistakes in the settings are reported, and the defaults are used", () => {
	const page = start({
		...place, calendar: "martian", border: "tinsel", holidays: ["atlantis"], trainDays: ["today"], schedule: [{ border: "nothing" }, { border: "candles" }],
		frost: { mode: "fast", growTime: "slow" }, daily: { during: "always", borders: "stars", bedtime: "late" }
	}, still);
	assert.equal(page.log.error.length, 9);
	assert.ok(page.log.error.every((text) => text.startsWith("[MMM-SeasonalBorders]")));
	assert.ok(page.log.error.every((text) => !text.includes("today")));	// train days can be private
	assert.equal(page.border(), "candles");
	assert.deepEqual({ ...page.module.frost }, { mode: "regrow", growTime: 50, regrowMinutes: 60 });
});

test("Advent, Diwali, Holi and Lunar New Year only come when they are chosen", () => {
	const holidays = ["advent", "diwali", "holi", "lunar-new-year"], daily = { during: "never" };
	for (const [testDate, border] of [["2027-02-05", "lunarnewyear"], ["2027-03-22", "holi"], ["2027-10-29", "diwali"], ["2027-11-28", "advent"]]) {
		const page = start({ testDate, holidays, daily }, still);
		assert.equal(page.border(), border);
		assert.deepEqual(page.log.error, []);
		assert.notEqual(start({ testDate, daily }, still).border(), border);
	}
	assert.equal(start({ testDate: "2027-11-29", holidays, daily }, still).border(), "autumn");	// the Monday after
});

test("one more candle burns from every Sunday of Advent, also when the border stays", () => {
	const page = start({ border: "advent" }, { date: new Date(2027, 10, 28, 12), isDrawing: false });	// the first Sunday
	const candles = [page.module.shown.candles];
	for (let week = 0; week < 3; week++) {
		page.wait(7 * day);
		candles.push(page.module.shown.candles);
	}
	assert.deepEqual(candles, [1, 2, 3, 4]);
});

test("without a place there is no aurora, and that is not an error", () => {
	const night = { date: new Date(2027, 2, 20, 23), isDrawing: false }, daily = { during: "never" };
	assert.equal(start({ daily }, night).border(), "weather");
	assert.equal(start({ ...place, daily }, night).border(), "aurora");
	assert.deepEqual(start({ daily }, night).log.error, []);
});

test("the module draws every border, also after another size", () => {
	const page = start({ frost: { growTime: 5 }, spiderweb: { growTime: 5 }, blossom: { growTime: 5 } }, clover);
	for (const { border, country, presents } of Calendar.demoList()) {
		page.send("SEASONAL_BORDER_SET", { border, country, presents });
		page.send("WEATHER_UPDATED", { currentWeather: { temperature: 12 } });
		page.wait(2 * second);
		const before = page.painted();
		page.resize(...border.length % 2 ? [1920, 1080] : [800, 480]);
		page.wait(3 * second);
		assert.ok(page.painted() > before, border);
		assert.equal(page.module.still.width, border.length % 2 ? 1920 : 800);
	}
	page.send("SEASONAL_BORDER_SET", { border: "none" });
	page.wait(2 * second);
	assert.deepEqual([page.module.still.width, page.module.moving.width], [0, 0]);	// frees the memory
	assert.deepEqual(page.log.error, []);
});

// A fault in the graphics can leave a canvas black. It has to be gone with the next picture, and not stay in the middle
test("the moving layer is wiped completely for every picture", () => {
	for (const [renderScale, size] of [[0.75, [1080, 1920]], [1, [1920, 1080]], [0.25, [801, 481]]]) {
		const page = start({ renderScale }, { ...clover, size });
		for (const border of Calendar.names.filter((name) => name !== "none")) {
			page.send("SEASONAL_BORDER_SET", { border });
			page.wait(2 * second);
			const { module } = page, { context, painter } = module, { draw } = painter, before = context.wiped;
			let pictures = 0;
			painter.draw = (...values) => {
				pictures++;
				draw.apply(painter, values);
			};
			page.wait(second);
			assert.ok(pictures > 0, border);
			assert.equal(context.wiped - before, pictures, `${border}, ${size}, ${renderScale}`);
		}
	}
});

test("nothing is drawn while the module is hidden", () => {
	const page = start({ border: "xmas" }, clover);
	page.wait(5 * second);
	page.module.suspend();
	const before = page.painted();
	page.wait(10 * second);
	assert.equal(page.painted(), before);
	page.module.resume();
	page.wait(second);
	assert.ok(page.painted() > before);
});

test("the module uses no internet, stores nothing, and never uses text as page code", () => {
	const forbidden = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|sendSocketNotification|localStorage|sessionStorage|indexedDB|cookie|innerHTML|outerHTML|insertAdjacentHTML|eval|Function|import)\b|document\.write|https?:/;
	const { module } = start({}, still);
	assert.deepEqual([...module.getScripts(), "MMM-SeasonalBorders.js"], files);
	for (const file of files) for (const [i, line] of read(file).split("\n").entries()) assert.doesNotMatch(line, forbidden, `${file}, line ${i + 1}`);
	assert.ok(!fs.existsSync(path.join(__dirname, "node_helper.js")), "there is a server part now: change TESTING.md");
	assert.equal(JSON.parse(read("package.json")).dependencies, undefined);
});

test("the performance check stops at a wrong word", () => {
	const wrong = spawnSync(process.execPath, ["perf-draw.js", "bordres"], { cwd: __dirname, encoding: "utf8" });
	assert.notEqual(wrong.status, 0);
	assert.match(wrong.stderr, /Use one of: borders, mirror, memory/);
});
