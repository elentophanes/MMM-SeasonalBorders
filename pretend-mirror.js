/* Runs the whole module on a pretend page, for the tests and the performance check. The mirror doesn't use this file.
   See pretend-canvas.js for what the pretend canvas can and can't find. */
const fs = require("node:fs");
const path = require("node:path");
const { openPage } = require("./pretend-canvas.js");

const files = ["borders-calendar.js", "borders-draw.js", "MMM-SeasonalBorders.js"];
const longestTimer = 2 ** 31 - 1;	// ms, almost 25 days. A browser can't hold more, and then calls the function at once

/* Start the module. Time only passes with wait().
   date: the clock at the start. isDrawing: false skips the pictures, to let months pass in a test */
function start (settings = {}, { date = new Date(2027, 2, 25, 12), units = "metric", size = [1080, 1920], isDrawing = true } = {}) {
	const log = { info: [], warn: [], error: [] }, timers = new Map(), listeners = {}, begin = date.getTime();
	let definition, time = 0, id = 0, looks = 0;
	const add = (run, ms, every) => {
		const length = ms > longestTimer ? 1 : Math.max(1, ms);
		timers.set(++id, { run, at: time + length, every: every && length });
		return id;
	};
	const stop = (number) => { timers.delete(number); };
	const now = () => time + (looks += 0.0001);	// moves on with every look, for the code that stops after some time
	const window = { innerWidth: size[0], innerHeight: size[1], addEventListener: (name, run) => { listeners[name] = run; } };
	const page = openPage(files.slice(0, 2), {
		window,
		config: { units },
		Module: { register: (name, module) => { definition = module; } },
		Log: Object.fromEntries(Object.entries(log).map(([kind, lines]) => [kind, (...words) => lines.push(words.join(" "))])),
		performance: { now },
		pretendNow: () => begin + time,
		setTimeout: (run, ms) => add(run, ms, false),
		setInterval: (run, ms) => add(run, ms, true),
		clearTimeout: stop,
		clearInterval: stop,
		requestAnimationFrame: (run) => isDrawing ? add(() => run(now()), 1000 / 60, false) : 0,
		cancelAnimationFrame: stop
	});
	page.get("Date.now = pretendNow");
	page.get(fs.readFileSync(path.join(__dirname, files[2]), "utf8"));	// after the clock is set
	const module = Object.assign(Object.create(definition), { config: { ...definition.defaults, ...settings }, file: (file) => file });
	const wait = (ms) => {
		const end = time + ms;
		for (;;) {
			let next = null;
			for (const entry of timers) if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry;
			if (!next) break;
			const [number, timer] = next;
			time = timer.at;
			if (timer.every) timer.at += timer.every;
			else timers.delete(number);
			timer.run();
		}
		time = end;
	};
	module.start();
	module.getDom();
	wait(100);
	return {
		module, log, timers, wait, canvases: page.canvases,
		border: () => module.shown.border,
		label: () => module.label.textContent,
		painted: () => module.still.getContext("2d").painted + module.moving.getContext("2d").painted,
		send: (...message) => module.notificationReceived(...message),
		resize (width, height) {
			Object.assign(window, { innerWidth: width, innerHeight: height });
			listeners.resize();
		}
	};
}

module.exports = { start, files };
