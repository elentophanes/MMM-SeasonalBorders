/* Runs the module on a pretend page, to measure how much work it is. Nothing is painted, so this finds code that has become
   slower, but not pictures that are slow to paint. That only shows on the mirror itself.

     node perf-draw.js borders   10 seconds of every border
     node perf-draw.js mirror    goes on until it is stopped, at the speed of a mirror. Another border every 5 seconds
     node --expose-gc perf-draw.js memory    fails if something stays in memory: 20 changes to every border, played fast

   perf_check.json has the limits, for the author's own tool that measures the time, the processor and the memory. */
const Calendar = require("./borders-calendar.js");
const { start } = require("./pretend-mirror.js");

const grow = { growTime: 5 };
const open = () => start({ lat: 51.48, lon: 0, frost: grow, spiderweb: grow, blossom: grow });

function change (page, turn) {
	page.canvases.length = 0;	// the pretend page remembers every canvas, and a browser doesn't
	for (const lines of Object.values(page.log)) lines.length = 0;
	page.send("SEASONAL_BORDER_SET", { border: Calendar.names[turn % Calendar.names.length] });
}

const kinds = {
	borders () {
		const page = open();
		page.send("WEATHER_UPDATED", { currentWeather: { temperature: -5 } });
		for (const turn of Calendar.names.keys()) {
			change(page, turn);
			const before = page.painted();
			page.wait(11500);	// 1.5 seconds to fade, and then 10 seconds
			if (page.painted() === before) throw new Error(`Nothing is drawn: ${page.border()}`);
		}
	},
	mirror () {
		const page = open(), pace = 30;
		let number = 0;
		setInterval(() => {
			if (number % (5 * pace) === 0) change(page, number / (5 * pace));
			number++;
			page.wait(1000 / pace);
		}, 1000 / pace);
	},
	// Only what is still in use after cleaning up. The memory of the whole program says little: Node reserves more and more
	// in the first half hour, and then stops
	memory () {
		if (!globalThis.gc) throw new Error("Start this one with: node --expose-gc");
		const page = open(), warmUp = 5 * Calendar.names.length, round = 20 * Calendar.names.length, used = [];
		for (let turn = 0; turn <= warmUp + round; turn++) {
			change(page, turn);
			page.wait(1700);	// fades, and draws a few pictures
			if (turn !== warmUp && turn !== warmUp + round) continue;
			globalThis.gc();
			used.push(process.memoryUsage().heapUsed / 2 ** 20);
		}
		const growth = used[1] - used[0], text = `${used.map((mb) => mb.toFixed(1)).join(" to ")} MB in use, after ${round} changes`;
		if (growth > 2) throw new Error(`Something stays in memory: ${text}`);
		console.log(text);
	}
};

const kind = process.argv[2];
if (!Object.hasOwn(kinds, kind)) throw new Error(`Use one of: ${Object.keys(kinds).join(", ")}`);
kinds[kind]();
