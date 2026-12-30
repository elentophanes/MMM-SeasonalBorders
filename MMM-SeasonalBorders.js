/* global BordersCalendar, createBorder */
/* MMM-SeasonalBorders: a drawn border around the mirror that changes with the season. */

Module.register("MMM-SeasonalBorders", {
	defaults: {
		calendar: "auto",	// "northern hemisphere", "southern hemisphere", "nordic" or "swedish". "auto" = one of the hemispheres, from lat
		holidays: [],	// the days of a country, such as "uk" or ["usa", "canada"], and your own days, see the README
		schedule: null,	// your own calendar, see the README. It replaces the one above
		trainDays: [],	// days with the train and presents: "MM-DD", or a MMM-ModuleScheduler schedule
		lat: null,	// where the mirror is, to know when it is dark
		lon: null,
		frost: {},	// how the frost behaves: mode, growTime and regrowMinutes, see the README
		spiderweb: {},	// the same settings for the spiderwebs
		blossom: {},	// and for the cherry blossom
		daily: {},	// sunrise, dew, sunset, lanterns and stars, for a part of the day, see the README
		border: null,	// always show this border, e.g. "frost". For testing
		demo: 0,	// seconds per border: shows them all in turn, with their names. 0 = off
		testDate: null,	// pretend it is this moment, e.g. "2027-06-25" or "2027-04-10T22:30"
		brightness: 0.8,	// 0 to 1
		renderScale: 0.75,	// 0.25 to 1, for the moving parts. Lower is lighter but softer
		maxFps: 30,	// only the train uses more than 24
		fadeTime: 1500	// ms, when one border replaces another
	},

	getScripts () {
		return [this.file("borders-calendar.js"), this.file("borders-draw.js")];
	},

	getStyles () {
		return [this.file("MMM-SeasonalBorders.css")];
	},

	start () {
		this.shown = null;	// the border on screen now
		this.override = null;	// set by a notification
		this.temperature = null;
		this.paused = false;
		this.clock = 0;	// seconds of animation

		const { schedule, trainDays, lat, lon, border } = this.config;
		let name = BordersCalendar.calendarName(this.config.calendar, lat);
		if (!Object.hasOwn(BordersCalendar.calendars, name)) {
			Log.error(`[MMM-SeasonalBorders] Unknown calendar "${name}". Use auto, ${Object.keys(BordersCalendar.calendars).join(", ")}.`);
			name = BordersCalendar.calendarName("auto", lat);
		}
		const hasPlace = Number.isFinite(lat) && Number.isFinite(lon);
		this.calendar = { lat, lon };
		const own = [...[this.config.holidays].flat(), ...(schedule ?? [])];	// written by the user, so mistakes are errors
		this.calendar.schedule = [...this.holidayLines(), ...(schedule ?? BordersCalendar.calendars[name])].filter((entry) => {
			if (!own.includes(entry) && entry.dark && !hasPlace) {
				Log.info(`[MMM-SeasonalBorders] No ${entry.border}, because lat and lon are not set.`);
				return false;
			}
			const problem = BordersCalendar.problem(entry, hasPlace);
			if (problem) Log.error(`[MMM-SeasonalBorders] Skipped a line of the schedule: ${problem}.`);
			return !problem;
		});
		this.calendar.daily = this.dailySettings();
		// The dates can be private (birthdays), so they are not written to the log
		this.calendar.trainDays = trainDays.map((text) => BordersCalendar.parseTrainDay(text)).filter((day, i) => {
			if (!day) Log.error(`[MMM-SeasonalBorders] Can't read a day and month in trainDays, number ${i + 1}.`);
			return day;
		});
		if (border && !this.isBorder(border)) {
			Log.error(`[MMM-SeasonalBorders] Unknown border "${border}". Use one of: ${BordersCalendar.names.join(", ")}.`);
			this.config.border = null;
		}

		this.frost = this.growSettings("frost", ["once", "regrow", "temperature", "cycle"]);
		this.spiderweb = this.growSettings("spiderweb", ["once", "regrow", "cycle"]);
		this.blossom = this.growSettings("blossom", ["once", "regrow", "cycle"], 20);

		setInterval(() => this.refresh(), 60 * 1000);
		this.startDemo(this.config.demo);
		window.addEventListener("resize", () => {
			clearTimeout(this.resizeTimer);
			this.resizeTimer = setTimeout(() => this.build(), 300);
		});
	},

	// The setting "holidays" as lines of a calendar. A text is a country or a holiday, and anything else is a line already
	holidayLines () {
		const { holidays } = BordersCalendar;
		return [this.config.holidays ?? []].flat().flatMap((item) => {
			if (typeof item !== "string") return [item];
			const country = item.trim().toLowerCase();
			if (Object.hasOwn(holidays, country)) return holidays[country];
			Log.error(`[MMM-SeasonalBorders] Unknown holidays "${item}". Use one or more of: ${Object.keys(holidays).join(", ")}.`);
			return [];
		});
	},

	// The settings of a border that grows, with mistakes replaced by the defaults
	growSettings (name, modes, regrowMinutes = 60) {
		const settings = { mode: "regrow", growTime: 50, regrowMinutes, ...this.config[name] };
		if (!modes.includes(settings.mode)) {
			Log.error(`[MMM-SeasonalBorders] Unknown ${name} mode "${settings.mode}". Use one of: ${modes.join(", ")}.`);
			settings.mode = "regrow";
		}
		// "||": also when it isn't a number
		settings.growTime = Math.max(5, Number(settings.growTime) || 50);
		settings.regrowMinutes = Math.max(1, Number(settings.regrowMinutes) || regrowMinutes);
		return settings;
	},

	// The settings of the daily borders, with mistakes replaced by the defaults, and the bedtime in minutes after midnight
	dailySettings () {
		const defaults = { during: "seasons", borders: BordersCalendar.daily, bedtime: "22:30" };
		const settings = { ...defaults, ...this.config.daily };
		const ways = ["seasons", "all", "never"];
		if (!ways.includes(settings.during)) {
			Log.error(`[MMM-SeasonalBorders] Unknown daily "during": "${settings.during}". Use one of: ${ways.join(", ")}.`);
			settings.during = defaults.during;
		}
		if (!Array.isArray(settings.borders) || settings.borders.some((name) => !BordersCalendar.daily.includes(name))) {
			Log.error(`[MMM-SeasonalBorders] daily "borders" must be a list of: ${BordersCalendar.daily.join(", ")}.`);
			settings.borders = defaults.borders;
		}
		const bedtime = BordersCalendar.parseTime(settings.bedtime);
		if (bedtime === null) Log.error(`[MMM-SeasonalBorders] Can't read the daily "bedtime": "${settings.bedtime}". Use for example "${defaults.bedtime}".`);
		settings.bedtime = bedtime ?? BordersCalendar.parseTime(defaults.bedtime);
		return settings;
	},

	isBorder (name) {
		return name === "none" || BordersCalendar.names.includes(name);
	},

	notificationReceived (notification, payload) {
		if (notification === "WEATHER_UPDATED") {
			// The hourly and forecast entries send this too, without current weather
			const value = payload?.currentWeather?.temperature;
			if (Number.isFinite(value)) this.temperature = config.units === "imperial" ? (value - 32) * 5 / 9 : value;
		} else if (notification === "SEASONAL_BORDER_SET") {
			if (!this.isBorder(payload?.border)) {
				Log.warn(`[MMM-SeasonalBorders] SEASONAL_BORDER_SET with an unknown border: ${payload?.border}`);
				return;
			}
			this.override = { border: payload.border, presents: payload.presents, country: payload.country };
			clearTimeout(this.overrideTimer);
			if (payload.minutes > 0) {
				const length = payload.minutes * 60 * 1000;
				this.endOverrideAfter(length);
				// A daily border plays once, spread over these minutes
				if (BordersCalendar.daily.includes(payload.border)) Object.assign(this.override, { start: Date.now(), end: Date.now() + length });
			}
			this.refresh();
		} else if (notification === "SEASONAL_BORDER_RESET") {
			this.startDemo(0);
			this.clearOverride();
		} else if (notification === "SEASONAL_BORDER_DEMO") {
			this.startDemo(payload?.seconds ?? 30);
			this.clearOverride();
		}
	},

	// Show every border in turn. 0 stops it
	startDemo (seconds) {
		clearInterval(this.demoTimer);
		this.demo = null;
		if (!(seconds > 0)) return;
		seconds = Math.max(5, seconds);	// at least 5 seconds, to leave time for the fading
		this.demo = { list: BordersCalendar.demoList(), index: 0, seconds };
		this.demoTimer = setInterval(() => {
			this.demo.index = (this.demo.index + 1) % this.demo.list.length;
			this.refresh();
		}, seconds * 1000);
	},

	// A timer of the browser can't hold more than almost 25 days, and ends at once when it gets more, so a longer time goes in parts
	endOverrideAfter (ms) {
		const part = Math.min(ms, 2 ** 31 - 1);
		this.overrideTimer = setTimeout(() => ms > part ? this.endOverrideAfter(ms - part) : this.clearOverride(), part);
	},

	clearOverride () {
		clearTimeout(this.overrideTimer);
		this.override = null;
		this.refresh();
	},

	now () {
		const { testDate } = this.config;
		if (!testDate) return new Date(Date.now());
		return new Date(testDate.includes("T") ? testDate : `${testDate}T12:00`);	// without a time, JavaScript assumes UTC
	},

	getDom () {
		// Built once and kept. The borders change inside it, without updateDom()
		if (!this.wrapper) {
			this.wrapper = document.createElement("div");
			this.wrapper.className = "seasonal-borders";
			this.wrapper.style.transition = `opacity ${this.config.fadeTime}ms`;
			this.still = document.createElement("canvas");	// painted once
			this.moving = document.createElement("canvas");	// painted again for every frame
			this.label = document.createElement("div");	// the name, only in the demo
			this.label.className = "seasonal-borders-label";
			this.wrapper.append(this.still, this.moving, this.label);
			setTimeout(() => this.refresh(), 0);	// after MagicMirror has put it on the page
		}
		return this.wrapper;
	},

	// Look at the calendar, and change the border if needed
	refresh () {
		if (!this.wrapper) return;
		const wanted = BordersCalendar.pick(this.now(), this.calendar);
		// A border that is chosen by hand has no start and end, unless it came with a number of minutes. See progress()
		if (this.config.border || this.demo || this.override) {
			delete wanted.start;
			delete wanted.country;
		}
		if (this.config.border) wanted.border = this.config.border;
		if (this.demo) Object.assign(wanted, this.demo.list[this.demo.index]);
		if (this.override) {
			wanted.border = this.override.border;
			wanted.presents = this.override.presents ?? wanted.presents;
			wanted.country = this.override.country;
			wanted.start = this.override.start;
			wanted.end = this.override.end;
		}
		if (wanted.border === "advent") wanted.candles = BordersCalendar.adventCandles(this.now());
		// Presents only make a difference to the train. The same daily border can come again with other times
		if (this.shown?.border === wanted.border && this.shown.country === wanted.country && this.shown.start === wanted.start && this.shown.candles === wanted.candles && (wanted.border !== "railway" || this.shown.presents === wanted.presents)) {
			this.showLabel();	// the demo may have started or stopped on this same border
			return;
		}
		const wasEmpty = !this.shown || this.shown.border === "none";
		this.shown = wanted;
		Log.info(`[MMM-SeasonalBorders] Border: ${wanted.border}${wanted.country ? ` ${wanted.country}` : ""}`);
		this.wrapper.style.opacity = 0;
		clearTimeout(this.fadeTimer);
		this.fadeTimer = setTimeout(() => this.build(), wasEmpty ? 50 : this.config.fadeTime);
	},

	// In the demo: number and name, such as "3/13 railway". Otherwise empty, and then the CSS hides it
	showLabel () {
		const { border, presents, country } = this.shown;
		this.label.textContent = this.demo && !this.override
			? `${this.demo.index + 1}/${this.demo.list.length} ${border}${country ? ` ${country}` : ""}${border === "railway" && presents ? " with presents" : ""}`
			: "";
	},

	// How far a daily border has come, from 0 to 1. By the clock, or in 40 seconds when it was chosen by hand
	progress () {
		const { start, end, isChosen, seconds, builtAt } = this.playing;
		if (start !== undefined) return Math.min(1, Math.max(0, ((isChosen ? Date.now() : this.now()) - start) / (end - start)));
		return Math.min(1, ((this.clock - builtAt) % (seconds + 4)) / seconds);	// 4 seconds at the end, and then again
	},

	build () {
		this.stop();
		this.painter = null;
		if (!this.shown) return;
		// Kept until the next build, because this border is still being drawn while it fades out for the next one
		this.playing = {
			...this.shown,
			isChosen: Boolean(this.override),
			seconds: this.demo && !this.override ? Math.max(2, this.demo.seconds - 3) : 40,
			builtAt: this.clock
		};
		this.showLabel();
		const width = window.innerWidth;
		const height = window.innerHeight;
		const scale = Math.min(1, Math.max(0.25, this.config.renderScale));
		const isEmpty = this.shown.border === "none";
		// Setting the size also clears a canvas. 0 frees its memory
		this.still.width = isEmpty ? 0 : width;
		this.still.height = isEmpty ? 0 : height;
		this.moving.width = isEmpty ? 0 : Math.round(width * scale);
		this.moving.height = isEmpty ? 0 : Math.round(height * scale);
		this.still.style.opacity = 1;
		if (isEmpty) return;

		this.context = this.moving.getContext("2d");
		this.context.scale(scale, scale);	// from here on everything is in screen pixels
		this.size = { width, height };
		const frost = { ...this.frost };
		const spiderweb = { ...this.spiderweb };
		const blossom = { ...this.blossom };
		if (this.demo && !this.override) {
			// Grow, hold and melt must all fit in one turn. 3 seconds go to the fading and to working out the pattern
			const time = Math.max(2, this.demo.seconds - 3);
			for (const settings of [frost, spiderweb, blossom]) {
				settings.growTime = Math.min(settings.growTime, time * 0.5);
				settings.demo = { hold: time * 0.15, thaw: Math.min(10, time * 0.35) };
			}
		}
		this.painter = createBorder(this.shown.border, this.still.getContext("2d"), width, height, { frost, spiderweb, blossom, country: this.shown.country, candles: this.shown.candles });
		this.wrapper.style.opacity = this.config.brightness;
		this.play();
	},

	play () {
		if (this.running || this.paused || !this.painter) return;
		this.running = true;
		this.last = performance.now();
		this.nextFrame();
	},

	stop () {
		this.running = false;
		clearTimeout(this.frameTimer);
		cancelAnimationFrame(this.frameRequest);
	},

	// Wait for the time of one frame, then for the screen. No work is done in between
	nextFrame () {
		if (!this.running) return;
		this.frameRequest = requestAnimationFrame((now) => {
			this.clock += Math.min(Math.max(now - this.last, 0) / 1000, 0.5);
			this.last = now;
			const { width, height } = this.size;
			const band = 110;	// nothing is drawn further from the edge, so only this part needs clearing
			this.context.clearRect(0, 0, width, band);
			this.context.clearRect(0, height - band, width, band);
			this.context.clearRect(0, band, band, height - 2 * band);
			this.context.clearRect(width - band, band, band, height - 2 * band);
			this.painter.draw(this.context, this.clock, {
				temperature: this.temperature,
				presents: this.playing.presents,
				progress: this.progress(),
				moon: BordersCalendar.moonPhase(this.now()),
				south: this.config.lat < 0
			});
			const fps = Math.max(1, Math.min(this.painter.fps, this.config.maxFps));
			this.frameTimer = setTimeout(() => this.nextFrame(), 1000 / fps - 8);	// 8 ms: about the average wait for the screen
		});
	},

	// MagicMirror calls these when the module is hidden and shown
	suspend () {
		this.paused = true;
		this.stop();
	},

	resume () {
		this.paused = false;
		this.play();
	}
});
