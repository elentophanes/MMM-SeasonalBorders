/* Draws every border on a pretend canvas, which stops at a wrong number, colour or name. See pretend-canvas.js.
   Whether it looks right can only be seen in preview.html. Run the tests with: node --run test */
const test = require("node:test");
const assert = require("node:assert");
const Calendar = require("./borders-calendar.js");
const { openPage } = require("./pretend-canvas.js");

const sizes = [[1080, 1920], [1920, 1080], [800, 480]];	// upright, wide, and the small screen of a Raspberry Pi
const quick = { growTime: 5, regrowMinutes: 1, demo: { hold: 2, thaw: 3 } };	// grow, stay and go, all within the time of a test

/* Draw a border for "seconds", with "step" seconds between the pictures. Meanwhile a daily border goes from its start to its end,
   and the moon around once. state: what else the drawing gets */
function play (border, [width, height], { options = {}, state = {}, seconds = 24, step = 0.4 } = {}) {
	const page = openPage(["borders-draw.js"]), newCanvas = page.get("newCanvas");
	const still = newCanvas(width, height).getContext("2d"), moving = newCanvas(width, height).getContext("2d");
	const painter = page.get("createBorder")(border, still, width, height, { frost: quick, spiderweb: quick, blossom: quick, ...options });
	assert.ok(painter.fps >= 1 && painter.fps <= 60, `${painter.fps} pictures a second`);
	const before = moving.settings();
	for (let t = 0; t <= seconds; t += step) {
		const part = Math.min(1, t / (seconds - step));
		painter.draw(moving, t, { temperature: null, presents: false, progress: part, moon: part % 1, south: false, ...state });
		assert.deepEqual(moving.settings(), before, `the canvas isn't as it was after the picture at ${t.toFixed(1)} s`);
		assert.equal(still.saved.length, 0);
		const { opacity = 1 } = still.canvas.style;
		assert.ok(opacity >= 0 && opacity <= 1, `opacity ${opacity}`);
	}
	return { still: still.painted, moving: moving.painted };
}

for (const { border, country, presents } of Calendar.demoList()) {
	test(`draws ${[border, country, presents && "with presents"].filter(Boolean).join(" ")}`, () => {
		for (const size of sizes) {
			const painted = play(border, size, { options: { country }, state: { presents, temperature: 12 } });
			assert.ok(painted.still + painted.moving > 0, `nothing is drawn at ${size.join(" x ")}`);
		}
	});
}

test("draws the borders that grow in every mode, also when they start again", () => {
	for (const [border, modes] of Object.entries({ frost: ["once", "regrow", "cycle"], spiderweb: ["once", "regrow", "cycle"], blossom: ["once", "regrow", "cycle"] })) {
		for (const mode of modes) assert.ok(play(border, sizes[0], { options: { [border]: { ...quick, mode } } }).still > 0, `${border} ${mode}`);
	}
	// Without the demo: the real times, and long enough to go and come back
	for (const border of ["frost", "spiderweb", "blossom"]) play(border, sizes[2], { options: { [border]: { mode: "regrow", growTime: 50, regrowMinutes: 1 } }, seconds: 240, step: 2 });
	for (const border of ["frost", "spiderweb", "blossom"]) play(border, sizes[2], { options: { [border]: undefined } });	// their own defaults
});

test("draws the frost and the weather glow at every temperature, and without one", () => {
	for (const temperature of [null, -40, -10, -3, 0, 8, 25, 50]) {
		for (const border of ["frost", "weather"]) play(border, sizes[2], { options: { frost: { ...quick, mode: "temperature" } }, state: { temperature }, seconds: 40 });
	}
});

test("draws Advent with one to four candles, and with more or less than there are", () => {
	for (const candles of [1, 2, 3, 4, 0, 9, undefined]) assert.ok(play("advent", sizes[0], { options: { candles } }).moving > 0);
});

test("draws the dragon of Lunar New Year from one side to the other, also on a very wide screen", () => {
	for (const size of [[1080, 1920], [3840, 1080]]) assert.ok(play("lunarnewyear", size, { seconds: 130, step: 0.5 }).moving > 0);
});

test("the powder of Holi bursts at every moment, also after weeks", () => {
	for (const size of [[1080, 1920], [800, 480]]) assert.ok(play("holi", size, { seconds: 60, step: 0.1 }).moving > 0);
});

test("draws the moon on both sides of the world", () => {
	for (const south of [false, true]) assert.ok(play("stars", sizes[0], { state: { south } }).moving > 0);
});

test("still draws after two weeks", () => {
	for (const border of Calendar.names) {	// two weeks later, as on a mirror that is always on
		const page = openPage(["borders-draw.js"]), newCanvas = page.get("newCanvas"), still = newCanvas(800, 480).getContext("2d"), moving = newCanvas(800, 480).getContext("2d");
		const painter = page.get("createBorder")(border, still, 800, 480, {});
		for (const t of [0, 1, 1209600, 1209601]) painter.draw(moving, t, { temperature: 5, presents: true, progress: 0.5, moon: 0.5, south: false });
	}
});
