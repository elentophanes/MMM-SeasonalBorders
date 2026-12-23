/* Draws the borders.

   createBorder(name, still, W, H, options) paints the parts that never move on the canvas "still", once, and returns
   { fps, draw(c, t, { temperature, presents, progress, moon, south }) } for the moving parts: c is the other canvas, t the time in seconds.
   Everything stays within 110 px of the edge, and almost everything within 60 px, clear of the text. */
const TAU = Math.PI * 2;
const newCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Seeded random numbers, so every reload draws the same frost.
function seeded(seed) {
	return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function createBorder(name, still, W, H, options = {}) {
	/* ---------- Aurora: computed in cells of 10 px, then stretched, so it is soft and light ---------- */
	function makeAurora() {
		const S = 10, w = Math.ceil(W / S), h = Math.ceil(H / S), small = newCanvas(w, h), sc = small.getContext("2d");
		const img = sc.createImageData(w, h), band = [];
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const px = (x + .5) * S, py = (y + .5) * S, d = Math.max(0, Math.min(px, py, W - px, H - py));
			if (d < 90) band.push([(y * w + x) * 4, px, py, d]);
		}
		return { fps: 12, draw(c, t) {
			for (const [i, x, y, d] of band) {
				const wave = Math.sin(x * .006 + t * .21) + Math.sin(y * .0045 - t * .17) + Math.sin((x + y) * .003 + t * .11);
				const depth = 27 + 6 * wave;
				const rays = .78 + .22 * Math.sin((x + y) * .045 + 2 * Math.sin(t * .13 + y * .004));
				const a = Math.exp(-Math.pow(d / depth, 1.5)) * rays * (.75 + .1 * wave);
				// Green, drifting to violet, with violet always stronger on the inner side
				const v = clamp(.35 + .35 * Math.sin((x - y) * .0028 + t * .09) + d / 130, 0, 1);
				img.data[i] = 40 + 115 * v;
				img.data[i + 1] = 235 - 165 * v;
				img.data[i + 2] = 140 + 100 * v;
				img.data[i + 3] = 255 * clamp(a, 0, 1);
			}
			sc.putImageData(img, 0, 0);
			c.imageSmoothingQuality = "high";
			c.drawImage(small, 0, 0, w * S, h * S);
		} };
	}

	/* ---------- Frost: fern crystals that grow, then only glints move ----------
	   mode "once": grows and stays. "regrow": melts and grows again in a new pattern every regrowMinutes.
	   "temperature": thin around 0 degrees, thick at -10 or colder. "cycle": melts and grows all the time. */
	function makeFrost({ mode = "regrow", growTime = 50, regrowMinutes = 60, demo = null } = {}) {
		const THAW = demo?.thaw ?? 10;		// seconds to melt
		const HOLD = demo?.hold ?? (mode === "cycle" ? 30 : regrowMinutes * 60);		// seconds fully grown, before it melts
		const LEVELS = 4;				// steps between thin and thick, so a small change in temperature does nothing
		const HAZE_STEPS = 12, BIN = .01;
		const lc = still;
		let phase = "wait", since = null, round = 0, level = LEVELS;
		let amount, reach, rnd, planting, bins, near, glints = [], next, haze, melted = 0, drops = [];
		// A soft round brush that takes frost away instead of adding it
		const HOLE = 18, hole = newCanvas(2 * HOLE, 2 * HOLE), hc = hole.getContext("2d");
		const soft = hc.createRadialGradient(HOLE, HOLE, 0, HOLE, HOLE, HOLE);
		soft.addColorStop(0, "rgba(0,0,0,.85)"); soft.addColorStop(.5, "rgba(0,0,0,.5)"); soft.addColorStop(1, "rgba(0,0,0,0)");
		hc.fillStyle = soft; hc.fillRect(0, 0, 2 * HOLE, 2 * HOLE);
		const edge = (x, y) => Math.min(x, y, W - x, H - y);

		// The lines are kept in bins by the moment they appear, so nothing needs sorting
		function fern(x, y, ang, len, born, depth) {
			const step = depth ? 4 : 5, n = Math.floor(len / step), bend = (rnd() - .5) * (depth ? .06 : .09);
			for (let i = 0; i < n; i++) {
				const x2 = x + Math.cos(ang) * step, y2 = y + Math.sin(ang) * step;
				const fade = 1 - i / n, from = edge(x, y);
				const a = [.7, .5, .4][depth] * clamp(1 - (edge(x2, y2) - 26 * reach) / (40 * reach), 0, 1);		// gone by 66 px, so it stays off the text
				const bin = Math.floor(born / BIN);
				if (a > .01) (bins[bin] ??= []).push({ x, y, x2, y2, lw: [1.3, .8, .6][depth] * (.4 + fade), a });
				if (from > 3 && from < 48 * reach) near.push({ x, y, bin });
				if (depth < 2 && i > 0 && (depth ? i % 2 === 0 : true)) {
					const l = len * (depth ? .4 : .3) * fade * (.4 + rnd() * .9);
					for (const side of [-1, 1]) if (l > step) fern(x2, y2, ang + side * 1.047, l, born + .01, depth + 1);
				}
				x = x2; y = y2; ang += bend; born += .008;
			}
		}
		// A generator: it stops at every "yield", so the work can be spread over many frames
		function* plant() {
			// Four edges: origin, direction along the edge, and direction inwards
			const edges = [[0, 0, 1, 0, 0, 1, W], [0, H, 1, 0, 0, -1, W], [0, 0, 0, 1, 1, 0, H], [W, 0, 0, 1, -1, 0, H]];
			for (const [ox, oy, ax, ay, ix, iy, L] of edges) {
				for (let s = 0; s < L; s += (9 + rnd() * 17) / (.7 + .3 * amount)) {
					const corner = Math.min(s, L - s), close = Math.exp(-corner / 260);
					const dir = (s < L / 2 ? 1 : -1) * (rnd() < .3 ? -1 : 1), lean = .15 + rnd() * 1.3;	// lean away from the corner
					const dx = ax * dir * Math.cos(lean) + ix * Math.sin(lean);
					const dy = ay * dir * Math.cos(lean) + iy * Math.sin(lean);
					fern(ox + ax * s, oy + ay * s, Math.atan2(dy, dx), (34 + 100 * close * (.6 + rnd() * .6) + rnd() * 18) * reach, corner / 1300, 0);
					yield;
				}
			}
		}
		function begin() {
			lc.clearRect(0, 0, W, H);
			lc.canvas.style.opacity = 1;
			lc.lineCap = "round";
			amount = level / LEVELS;
			reach = .4 + .6 * amount;
			rnd = seeded(4242 + 977 * round++);		// another seed is another pattern
			bins = []; near = []; glints = []; next = 0; haze = 0;
			planting = plant();
		}
		function grow(k) {
			for (; next < bins.length && next <= k * bins.length; next++) {
				for (const s of bins[next] ?? []) {
					lc.strokeStyle = `rgba(205,232,250,${s.a})`; lc.lineWidth = s.lw;
					lc.beginPath(); lc.moveTo(s.x, s.y); lc.lineTo(s.x2, s.y2); lc.stroke();
				}
				bins[next] = null;		// painted: free the memory
			}
			// A faint icy haze, built up in thin steps while the crystals grow
			const D = 38 * reach;
			for (; haze < HAZE_STEPS && haze / HAZE_STEPS <= k; haze++) {
				for (const [x0, y0, x1, y1] of [[0, 0, 0, D], [0, H, 0, H - D], [0, 0, D, 0], [W, 0, W - D, 0]]) {
					const g = lc.createLinearGradient(x0, y0, x1, y1), a = .034 * (.4 + .6 * amount);
					g.addColorStop(0, `rgba(150,195,225,${a})`); g.addColorStop(1, "rgba(150,195,225,0)");
					lc.fillStyle = g;
					lc.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || W, Math.abs(y1 - y0) || H);
				}
			}
		}
		// Melt up to k (0 to 1): holes open at the tips first, and the melting line moves out to the edge
		function melt(k) {
			const deepest = 72 * reach, line = deepest * Math.max(0, 1 - 1.15 * k);
			lc.globalCompositeOperation = "destination-out";
			for (let n = Math.round(PERIM * 1.1 * (k - melted)); n > 0; n--) {
				const p = along(rnd() * PERIM, line + rnd() * (deepest - line));
				if (edge(p.x, p.y) < line) continue;		// near a corner: still frozen, as seen from the other side
				lc.drawImage(hole, p.x - HOLE, p.y - HOLE);
			}
			lc.globalCompositeOperation = "source-over";
			melted = k;
		}
		// Drops of water that run down the sides, each at its own moment of the melting
		function drawDrops(c, k) {
			const base = c.globalAlpha;
			for (const d of drops) {
				const u = (k - d.from) / .35;
				if (u <= 0 || u >= 1) continue;
				const y = d.y + d.run * u * u, tail = 4 + 26 * u;
				c.globalAlpha = base * Math.min(1, 5 * u, 4 * (1 - u));
				c.fillStyle = "rgba(170,215,240,.28)"; c.fillRect(d.x - .8, y - tail, 1.6, tail);
				c.fillStyle = "rgba(190,226,246,.85)"; c.beginPath(); c.ellipse(d.x, y, 2.4, 3.8, 0, 0, TAU); c.fill();
				c.fillStyle = "#fff"; c.beginPath(); c.arc(d.x - .8, y - 1, .9, 0, TAU); c.fill();
			}
			c.globalAlpha = base;
		}
		return { fps: 12, draw(c, t, { temperature }) {
			since ??= t;
			const go = (name) => { phase = name; since = t; };
			const wanted = mode === "temperature" && temperature !== null ? clamp(-temperature / 10, 0, 1) * LEVELS : null;
			let k = phase === "grow" ? (t - since) / growTime : 1, shown = 1;

			if (phase === "wait") {
				if (mode === "temperature" && wanted === null && t - since < 30) return;	// the weather is still loading
				level = wanted === null ? LEVELS : Math.round(wanted);
				begin();
				go("plant");
			}
			if (phase === "plant") {
				const stop = performance.now() + 6;		// at most about 6 ms of work per frame
				let done = false;
				while (!done && performance.now() < stop) done = planting.next().done;
				if (!done) return;
				glints = Array.from({ length: Math.round(70 * (.3 + .7 * amount)) }, () => ({ ...near[Math.floor(rnd() * near.length)], p: rnd() * TAU, v: .3 + rnd() * .6 }));
				near = [];
				go("grow");
				k = 0;
			}
			if (phase === "grow") {
				grow(k);
				if (k >= 1) go("full");
			}
			if (phase === "grow" || phase === "full") {
				const age = phase === "full" ? t - since : 0;
				const due = (mode === "cycle" || mode === "regrow") && age > HOLD;
				// More than half a step past the border between two levels, so it doesn't go back and forth
				if (due || (wanted !== null && Math.abs(wanted - level) > .75)) {
					go("thaw");
					melted = 0;
					drops = Array.from({ length: Math.round(H / 45) }, (_, i) => {
						const x = 5 + rnd() * 42 * reach;
						return { x: i % 2 ? W - x : x, y: rnd() * H, run: 60 + rnd() * 160, from: rnd() * .6 };
					});
				}
			}
			if (phase === "thaw") {
				const m = (t - since) / THAW;
				if (m >= 1) { lc.clearRect(0, 0, W, H); glints = []; go("wait"); return; }
				melt(m);
				drawDrops(c, m);
				shown = Math.max(0, 1 - 2 * m);		// the glints go first
				lc.canvas.style.opacity = clamp((1 - m) / .15, 0, 1);		// the last remains fade away
			}

			c.fillStyle = "#fff";
			const base = c.globalAlpha;
			for (const g of glints) {
				if (g.bin >= next) continue;		// this crystal has not grown yet
				const a = Math.pow(Math.max(0, Math.sin(t * g.v + g.p)), 10) * shown;
				if (a < .03) continue;
				const r = 1 + 5 * a;
				c.globalAlpha = base * a;
				c.fillRect(g.x - r, g.y - .6, 2 * r, 1.2);
				c.fillRect(g.x - .6, g.y - r, 1.2, 2 * r);
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Railway: plan view, each vehicle carried by two bogies on the track ---------- */
	function makeRailway() {
		const M = 24, R = 48, a = W - 2 * (M + R), b = H - 2 * (M + R), q = R * Math.PI / 2;
		const LEN = 2 * a + 2 * b + 4 * q, SPEED = 62, GAUGE = 6;
		// Clockwise from the top left. Returns x, y and heading at distance s.
		function at(s) {
			s = ((s % LEN) + LEN) % LEN;
			const sides = [[M + R, M, 0, a], [W - M, M + R, 1, b], [W - M - R, H - M, 2, a], [M, H - M - R, 3, b]];
			for (const [x, y, k, l] of sides) {
				const h = k * Math.PI / 2, cx = Math.cos(h), cy = Math.sin(h);
				if (s < l) return { x: x + cx * s, y: y + cy * s, h };
				s -= l;
				if (s < q) {
					const g = s / R, ex = x + cx * l, ey = y + cy * l;
					return { x: ex + cx * R * Math.sin(g) - cy * R * (1 - Math.cos(g)), y: ey + cy * R * Math.sin(g) + cx * R * (1 - Math.cos(g)), h: h + g };
				}
				s -= q;
			}
			return { x: M + R, y: M, h: 0 };
		}
		const tc = still;
		const n = Math.round(LEN / 11);
		tc.strokeStyle = "#5b4636"; tc.lineWidth = 4;
		for (let i = 0; i < n; i++) {
			const p = at(i * LEN / n), nx = -Math.sin(p.h) * 11, ny = Math.cos(p.h) * 11;
			tc.beginPath(); tc.moveTo(p.x - nx, p.y - ny); tc.lineTo(p.x + nx, p.y + ny); tc.stroke();
		}
		tc.strokeStyle = "#a9b0b8"; tc.lineWidth = 1.8;
		for (const o of [-GAUGE, GAUGE]) {
			tc.beginPath();
			tc.roundRect(M - o, M - o, W - 2 * (M - o), H - 2 * (M - o), R + o);
			tc.stroke();
		}
		const signals = [.09, .31, .59, .81].map(f => f * LEN);

		const box = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
		function loco(c, L) {
			box(c, -L / 2, -12, L, 24, 5, "#d9591c");
			box(c, -L / 2 + 6, -8, L - 12, 16, 2, "#8d959c");			// roof
			c.fillStyle = "#1c2530"; c.fillRect(L / 2 - 5, -8, 3, 16); c.fillRect(-L / 2 + 2, -8, 3, 16);
			c.strokeStyle = "#2e3338"; c.lineWidth = 1.6;				// pantographs
			for (const x of [-15, 15]) { c.beginPath(); c.moveTo(x - 7, 0); c.lineTo(x, -6); c.lineTo(x + 7, 0); c.lineTo(x, 6); c.closePath(); c.moveTo(x, -9); c.lineTo(x, 9); c.stroke(); }
		}
		function coach(c, L, i) {
			box(c, -L / 2, -11.5, L, 23, 3, i % 2 ? "#8c2f2a" : "#2d5f8a");
			box(c, -L / 2 + 2, -7.5, L - 4, 15, 2, "#6f767d");
			c.fillStyle = "#ffd98a";
			for (let x = -L / 2 + 8; x < L / 2 - 8; x += 11) { c.fillRect(x, -10.6, 6, 2); c.fillRect(x, 8.6, 6, 2); }
		}
		function wagon(c, L, i) {
			box(c, -L / 2, -11.5, L, 23, 2, "#6d4a30");
			box(c, -L / 2 + 3, -8.5, L - 6, 17, 1, "#2f2118");
			const col = [["#c8322f", "#ffe08a"], ["#2f8f4e", "#ffffff"], ["#3a6fc4", "#ffe08a"], ["#d8a531", "#b3261e"]];
			for (let k = 0; k < 3; k++) {
				const [f, r] = col[(k + i) % 4], w = 13 + (k * 7 + i * 3) % 4, x = -L / 2 + 6 + k * 18, y = -w / 2 + ((k + i) % 2 ? 1 : -1);
				c.fillStyle = f; c.fillRect(x, y, w, w);
				c.fillStyle = r; c.fillRect(x + w / 2 - 1.2, y, 2.4, w); c.fillRect(x, y + w / 2 - 1.2, w, 2.4);
			}
		}
		return { fps: 30, draw(c, t, { presents }) {
			const L = 66, PITCH = 72, CARS = 6, head = t * SPEED + 260;
			for (const s of signals) {		// red while the train is in the section, otherwise green
				const p = at(s), behind = ((head - s) % LEN + LEN) % LEN, red = behind < 900;
				const x = p.x - Math.sin(p.h) * 21, y = p.y + Math.cos(p.h) * 21, col = red ? "#ff4338" : "#3fe07a";
				c.fillStyle = col; const base = c.globalAlpha;
				c.globalAlpha = base * .25; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill();
				c.globalAlpha = base; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill();
			}
			const f = at(head + L / 2);
			c.save(); c.translate(f.x, f.y); c.rotate(f.h);		// headlight
			const g = c.createLinearGradient(0, 0, 130, 0);
			g.addColorStop(0, "rgba(255,240,190,.55)"); g.addColorStop(1, "rgba(255,240,190,0)");
			c.fillStyle = g; c.beginPath(); c.moveTo(0, -5); c.lineTo(130, -20); c.lineTo(130, 20); c.lineTo(0, 5); c.fill();
			c.restore();
			for (let i = CARS - 1; i >= 0; i--) {
				const mid = head - i * PITCH, p1 = at(mid - L * .32), p2 = at(mid + L * .32);
				c.save();
				c.translate((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
				c.rotate(Math.atan2(p2.y - p1.y, p2.x - p1.x));
				c.fillStyle = "#3a3f45"; c.fillRect(-PITCH / 2 - 1, -1.5, PITCH + 2, 3);		// couplings
				i === 0 ? loco(c, L) : presents ? wagon(c, L, i) : coach(c, L, i);
				c.restore();
			}
		} };
	}

	/* ---------- Shared helpers for the borders below ---------- */
	const PERIM = 2 * (W + H);
	// Point on the very edge of the mirror, clockwise from the top left. h = heading, (nx, ny) = inwards.
	function along(s, depth = 0) {
		s = ((s % PERIM) + PERIM) % PERIM;
		let x, y, k;
		if (s < W) { x = s; y = 0; k = 0; }
		else if (s < W + H) { x = W; y = s - W; k = 1; }
		else if (s < 2 * W + H) { x = 2 * W + H - s; y = H; k = 2; }
		else { x = 0; y = PERIM - s; k = 3; }
		const h = k * Math.PI / 2, nx = [0, -1, 0, 1][k], ny = [1, 0, -1, 0][k];
		return { x: x + nx * depth, y: y + ny * depth, h };
	}
	function glowSprite(rgb, r) {
		const g = newCanvas(2 * r, 2 * r), gc = g.getContext("2d"), f = gc.createRadialGradient(r, r, 0, r, r, r);
		f.addColorStop(0, `rgba(${rgb},.75)`); f.addColorStop(.3, `rgba(${rgb},.28)`); f.addColorStop(1, `rgba(${rgb},0)`);
		gc.fillStyle = f; gc.fillRect(0, 0, 2 * r, 2 * r);
		return g;
	}
	// Draw something at a place and angle, then restore the canvas
	function placed(c, x, y, ang, fn) { c.save(); c.translate(x, y); c.rotate(ang); fn(c); c.restore(); }
	// Pine needles along the edge from s0 to s1
	function needles(c, rnd, s0, s1, depth) {
		c.lineCap = "round";
		for (let s = s0; s < s1; s += 1.6) {
			const p = along(s, depth + 5 * Math.sin(s * .031) + (rnd() - .5) * 7);
			for (const side of [-1, 1]) {
				const a = p.h + side * (.35 + rnd() * .8), l = 9 + rnd() * 11;
				c.strokeStyle = `hsl(${128 + rnd() * 28},${34 + rnd() * 18}%,${12 + rnd() * 23}%)`;
				c.lineWidth = 1 + rnd() * .9;
				c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + Math.cos(a) * l, p.y + Math.sin(a) * l); c.stroke();
			}
		}
	}

	// A spider, seen from above. Its head points down when the angle is 0
	function spider(c, x, y, ang, t) {
		placed(c, x, y, ang, c => {
			c.strokeStyle = "#a58fc4"; c.lineWidth = 1.5;
			for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
				const k = (i - 1.5) * 4.5 + Math.sin(t * 3 + i) * .8;
				c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 8, k - 3); c.lineTo(d * 12, k + 4); c.stroke();
			}
			c.fillStyle = "#8569ad"; c.beginPath(); c.ellipse(0, -1, 5, 7, 0, 0, TAU); c.fill();
			c.beginPath(); c.arc(0, 7, 3.4, 0, TAU); c.fill();
		});
	}

	/* ---------- String lights, in any colours ---------- */
	function makeLights(colours, { speed = .5, low = .7, skip = () => false } = {}) {
		const lc = still, bulbs = [];
		const glows = colours.map(rgb => glowSprite(rgb, 38));
		let from = 0, n = 0;
		for (const [side, L] of [W, H, W, H].entries()) {
			const count = Math.round(L / 66), gap = L / count;
			for (let i = 0; i < count; i++) {
				const s = from + (i + .5) * gap, mid = along(s, 34), k = n++ % colours.length;
				if (skip(mid.x, mid.y)) continue;
				const a = along(s - gap / 2 + .01, 7), b = along(s + gap / 2 - .01, 7), q = along(s, 35);
				lc.strokeStyle = "#26382b"; lc.lineWidth = 2;
				lc.beginPath(); lc.moveTo(a.x, a.y); lc.quadraticCurveTo(q.x, q.y, b.x, b.y); lc.stroke();
				if (side % 2 && (i === 0 || i === count - 1)) continue;	// the top and bottom already have a bulb in each corner
				const p = along(s, 20);
				placed(lc, p.x, p.y, p.h, c => {
					c.fillStyle = "#3a4a3e"; c.fillRect(-3, -1, 6, 7);
					c.fillStyle = `rgb(${colours[k]})`; c.beginPath(); c.ellipse(0, 14, 5, 8.5, 0, 0, TAU); c.fill();
					c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.ellipse(-1, 14, 2, 4.5, 0, 0, TAU); c.fill();
				});
				bulbs.push({ x: mid.x, y: mid.y, g: glows[k], p: n * 2.4 });
			}
			from += L;
		}
		return { fps: 10, draw(c, t) {
			const base = c.globalAlpha;
			for (const b of bulbs) {
				c.globalAlpha = base * (low + (1 - low) * (.5 + .5 * Math.sin(t * speed + b.p)));
				c.drawImage(b.g, b.x - 38, b.y - 38);
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Pine garland with berries and small lights ---------- */
	function makeGarland() {
		const rnd = seeded(77), lc = still, lights = [], glow = glowSprite("255,205,120", 24);
		needles(lc, rnd, 0, PERIM, 15);
		for (let s = 50; s < PERIM; s += 105 + rnd() * 50) {
			for (let i = 0; i < 3; i++) {
				const p = along(s + (i - 1) * 9, 17 + (i % 2) * 9);
				lc.fillStyle = "#b3202a"; lc.beginPath(); lc.arc(p.x, p.y, 5.5, 0, TAU); lc.fill();
				lc.fillStyle = "rgba(255,210,210,.8)"; lc.beginPath(); lc.arc(p.x - 1.7, p.y - 1.7, 1.4, 0, TAU); lc.fill();
			}
		}
		for (let s = 25; s < PERIM; s += 58) lights.push({ ...along(s, 12 + rnd() * 14), p: rnd() * TAU });
		for (const x of [30, W - 30]) placed(lc, x, 28, 0, c => {		// bows in the top corners
			c.fillStyle = "#a81e28"; c.strokeStyle = "#6e0f18"; c.lineWidth = 1.5;
			for (const d of [-1, 1]) {
				c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 10, -18, d * 27, -14, d * 23, 1); c.bezierCurveTo(d * 24, 12, d * 10, 9, 0, 0); c.fill(); c.stroke();
				c.beginPath(); c.moveTo(0, 2); c.lineTo(d * 15, 25); c.lineTo(d * 7, 24); c.closePath(); c.fill();
			}
			c.fillStyle = "#cf3540"; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill();
		});
		return { fps: 10, draw(c, t) {
			const base = c.globalAlpha;
			for (const l of lights) {
				c.globalAlpha = base * (.55 + .45 * Math.sin(t * .7 + l.p));
				c.drawImage(glow, l.x - 24, l.y - 24);
				c.fillStyle = "#fff0c8"; c.beginPath(); c.arc(l.x, l.y, 2.2, 0, TAU); c.fill();
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Candles along the bottom only ---------- */
	function makeCandles() {
		const rnd = seeded(31), lc = still, flames = [], glow = glowSprite("255,170,70", 62);
		for (let i = 0; i < 15; i++) {
			const x = 36 + i * (W - 72) / 14, h = 15 + rnd() * 11, top = H - 8 - h;
			const g = lc.createLinearGradient(x - 7, 0, x + 7, 0);
			g.addColorStop(0, "#b9a98d"); g.addColorStop(.4, "#f4ead6"); g.addColorStop(1, "#9c8c72");
			lc.fillStyle = g; lc.beginPath(); lc.roundRect(x - 7, top, 14, h + 8, 2); lc.fill();
			lc.strokeStyle = "#33271c"; lc.lineWidth = 1.5; lc.beginPath(); lc.moveTo(x, top); lc.lineTo(x, top - 4); lc.stroke();
			flames.push({ x, y: top - 3, p: rnd() * 50 });
		}
		needles(lc, rnd, W + H, 2 * W + H, 5);
		return { fps: 20, draw(c, t) {
			const base = c.globalAlpha;
			for (const f of flames) {
				// Three unrelated speeds added together look like a natural flicker
				const u = t + f.p, fl = .82 + .08 * Math.sin(u * 5.1) + .06 * Math.sin(u * 8.7) + .04 * Math.sin(u * 13.3);
				c.globalAlpha = base * fl * .8;
				c.drawImage(glow, f.x - 62, f.y - 70);
				c.globalAlpha = base;
				placed(c, f.x, f.y, .09 * Math.sin(u * 1.7), c => {
					const flame = (w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(w * .5, -h * .6, w, -h * .1, 0, 1); c.bezierCurveTo(-w, -h * .1, -w * .5, -h * .6, 0, -h); c.fill(); };
					flame(7, 19 * fl, "#ff9a2e"); flame(4.6, 13 * fl, "#ffe28a"); flame(2.4, 7 * fl, "#fffbe8");
				});
			}
		} };
	}

	/* ---------- Valentine: rose vines, with small hearts that beat ---------- */
	function makeValentine() {
		const rnd = seeded(214), lc = still, hearts = [], BEAT = 3;		// seconds between heartbeats
		const vineDepth = (s) => 17 + 7 * Math.sin(s * .021);
		const crossing = (s) => 17 - 7 * Math.sin(s * .021);		// the second stem mirrors the first, so they twine

		lc.lineCap = "round";
		for (const [depth, col, w] of [[crossing, "#1d4526", 2.2], [vineDepth, "#2f6637", 3]]) {
			lc.strokeStyle = col; lc.lineWidth = w;
			let from = 0;
			for (const L of [W, H, W, H]) {		// one line per side; the corner roses cover the ends
				lc.beginPath();
				for (let d = 0; d < L; d += 6) { const p = along(from + d, depth(from + d)); d ? lc.lineTo(p.x, p.y) : lc.moveTo(p.x, p.y); }
				lc.stroke();
				from += L;
			}
		}
		for (let s = 20; s < PERIM; s += 24 + rnd() * 20) {		// thorns
			const p = along(s, vineDepth(s)), side = rnd() < .5 ? -1 : 1;
			placed(lc, p.x, p.y, p.h, c => { c.fillStyle = "#6b4a34"; c.beginPath(); c.moveTo(-2.5, side); c.lineTo(1.5, side * 7); c.lineTo(2.5, side); c.fill(); });
		}
		function leaf(c, l) {
			c.fillStyle = `hsl(${128 + rnd() * 18},${34 + rnd() * 14}%,${17 + rnd() * 13}%)`;
			c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .2, -l * .5, l * .7, -l * .42, l, 0); c.bezierCurveTo(l * .7, l * .42, l * .2, l * .5, 0, 0); c.fill();
			c.strokeStyle = "rgba(170,210,160,.35)"; c.lineWidth = .8;
			c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .9, 0);
			for (const f of [.3, .55]) for (const d of [-1, 1]) { c.moveTo(l * f, 0); c.lineTo(l * (f + .2), d * l * .22); }
			c.stroke();
		}
		// Rose leaves grow in threes on one stalk
		function sprig(x, y, ang, l) {
			placed(lc, x, y, ang, c => {
				c.strokeStyle = "#2f6637"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .6, 0); c.stroke();
				for (const [at, turn, size] of [[.3, -1, .75], [.3, 1, .75], [.55, 0, 1]]) placed(c, l * at, 0, turn, c => leaf(c, l * size));
			});
		}
		for (let s = 14; s < PERIM; s += 20 + rnd() * 12) {
			const p = along(s, vineDepth(s));
			sprig(p.x, p.y, p.h + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .6), 13 + rnd() * 4);
		}

		// A rose from above: rings of petals, each ring smaller and turned, and a spiral in the middle
		function rose(x, y, r, [hue, sat, light]) {
			placed(lc, x, y, rnd() * TAU, c => {
				for (const [ring, [size, petals]] of [[1, 6], [.76, 5], [.54, 5], [.34, 3]].entries()) {
					for (let i = 0; i < petals; i++) {
						placed(c, 0, 0, i * TAU / petals + ring * .7, c => {
							const at = r * size * .52, pr = r * size * .5, g = c.createRadialGradient(0, 0, r * size * .25, 0, 0, r * size);
							g.addColorStop(0, `hsl(${hue},${sat}%,${light * .42}%)`);
							g.addColorStop(.75, `hsl(${hue},${sat}%,${light * (.8 + ring * .07)}%)`);
							g.addColorStop(1, `hsl(${hue},${sat}%,${light * (1.15 + ring * .07)}%)`);
							c.fillStyle = g; c.strokeStyle = `hsla(${hue},${sat}%,${light * .3}%,.7)`; c.lineWidth = .8;
							c.beginPath(); c.ellipse(at, 0, pr, pr * 1.2, 0, 0, TAU); c.fill(); c.stroke();
						});
					}
				}
				c.strokeStyle = `hsl(${hue},${sat}%,${light * .35}%)`; c.lineWidth = Math.max(.9, r * .06);
				c.beginPath();
				for (let a = 0; a < 2.2 * TAU; a += .3) { const q = r * .021 * a; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
				c.stroke();
			});
		}
		function bud(x, y, ang, [hue, sat, light]) {
			placed(lc, x, y, ang, c => {
				c.strokeStyle = "#2f6637"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 0); c.stroke();
				c.fillStyle = `hsl(${hue},${sat}%,${light}%)`; c.beginPath(); c.moveTo(8, 0); c.bezierCurveTo(10, -9, 19, -7, 24, 0); c.bezierCurveTo(19, 7, 10, 9, 8, 0); c.fill();
				c.fillStyle = `hsl(${hue},${sat}%,${light * .62}%)`; c.beginPath(); c.moveTo(10, 4); c.quadraticCurveTo(17, 1, 24, 0); c.quadraticCurveTo(17, 8, 10, 4); c.fill();
				c.fillStyle = "#35703d"; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(10, d * 9, 18, d * 6); c.quadraticCurveTo(12, d * 2, 6, 0); c.fill(); }
			});
		}
		const RED = [354, 78, 42], DEEP = [348, 80, 31], PINK = [342, 66, 62], sideColours = [RED, PINK, DEEP];

		let from = 0, n = 0;
		for (const [side, L] of [W, H, W, H].entries()) {
			const count = Math.round(L / 180), gap = L / count;
			for (let i = 0; i < count; i++) {
				if (i) {		// the corners get their own roses below
					const s = from + i * gap, p = along(s, vineDepth(s) + 3);
					rose(p.x, p.y, 14 + rnd() * 4, sideColours[n++ % 3]);
				}
				const first = i === 0, last = i === count - 1;
				if (!first && !last) {
					const b = from + (i + .25 + .5 * (i % 2)) * gap, q = along(b, vineDepth(b));
					bud(q.x, q.y, q.h + .55, sideColours[(n + 1) % 3]);
				}
				// The heart hangs from a tendril, except along the bottom, where it stands among the leaves.
				// The first and last one of each side move away from the corner roses
				const s = from + (i + .5) * gap + 36 * (first - last), v = along(s, vineDepth(s)), h = along(s, side === 2 ? 36 : 42);
				if (side % 2) h.y += 26;
				if (side !== 2) {
					lc.strokeStyle = "#4d8a50"; lc.lineWidth = 1.3;
					lc.beginPath(); lc.moveTo(v.x, v.y); lc.quadraticCurveTo(h.x, v.y, h.x, h.y - 5); lc.stroke();
				}
				hearts.push({ x: h.x, y: h.y, p: hearts.length * .37, pink: hearts.length % 3 === 1 });
			}
			from += L;
		}
		for (const [x, dx] of [[0, 1], [W, -1]]) for (const [y, dy] of [[0, 1], [H, -1]]) {
			for (const [a, b, turn] of [[62, 46, .5], [46, 62, 1.1], [92, 24, .15], [24, 92, 1.42]]) sprig(x + dx * a * .6, y + dy * b * .6, Math.atan2(dy * Math.sin(turn), dx * Math.cos(turn)), 20);
			rose(x + dx * 74, y + dy * 21, 16, PINK);
			rose(x + dx * 21, y + dy * 74, 16, DEEP);
			rose(x + dx * 32, y + dy * 32, 29, RED);
		}

		const glows = [glowSprite("255,50,80", 28), glowSprite("255,130,170", 28)];
		const pulse = (u, at) => Math.exp(-Math.pow((u - at) / .09, 2));
		return { fps: 20, draw(c, t) {
			const base = c.globalAlpha;
			for (const h of hearts) {
				// Two quick beats and a rest, a little later for each heart, so it travels around the mirror
				const u = (((t - h.p) % BEAT) + BEAT) % BEAT, k = pulse(u, .3) + .65 * pulse(u, .62);
				c.globalAlpha = base * (.4 + .55 * k);
				c.drawImage(glows[h.pink ? 1 : 0], h.x - 28, h.y - 28);
				c.globalAlpha = base;
				placed(c, h.x, h.y, 0, c => {
					const z = 1 + .16 * k; c.scale(z, z);
					c.fillStyle = h.pink ? "#f0709a" : "#e0243f";
					c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-13, 0, -10, -9, -4.8, -8.5); c.bezierCurveTo(-2, -8.3, -.6, -6.5, 0, -4.8);
					c.bezierCurveTo(.6, -6.5, 2, -8.3, 4.8, -8.5); c.bezierCurveTo(10, -9, 13, 0, 0, 9); c.fill();
					c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.ellipse(-4.6, -4.6, 2.2, 1.4, -.6, 0, TAU); c.fill();
				});
			}
		} };
	}

	/* ---------- St Patrick's Day: a bed of clover, where the four-leaf ones light up in gold, one after the other ---------- */
	function makeClover() {
		const rnd = seeded(317), lc = still, swaying = [], lucky = [], R = 40, TURN = 3.5;		// seconds per lucky clover
		// One leaf, from its stalk outwards: a heart with a pale mark, as on real clover
		function leaflet(c, [hue, sat, light]) {
			const g = c.createLinearGradient(0, 0, R, 0);
			g.addColorStop(0, `hsl(${hue},${sat}%,${light * .55}%)`); g.addColorStop(1, `hsl(${hue},${sat}%,${light * 1.15}%)`);
			c.fillStyle = g; c.strokeStyle = `hsl(${hue},${sat}%,${light * .28}%)`; c.lineWidth = 2.6;		// a dark rim, so the leaves stay apart
			c.beginPath(); c.moveTo(1, 0);
			c.bezierCurveTo(R * .2, -R * .3, R * .42, -R * .62, R * .78, -R * .52); c.bezierCurveTo(R * 1.06, -R * .42, R * 1.02, -R * .1, R * .86, 0);
			c.bezierCurveTo(R * 1.02, R * .1, R * 1.06, R * .42, R * .78, R * .52); c.bezierCurveTo(R * .42, R * .62, R * .2, R * .3, 1, 0);
			c.fill(); c.stroke();
			c.strokeStyle = `hsla(${hue},${sat * .7}%,${Math.min(90, light * 2)}%,.55)`; c.lineWidth = 3; c.lineJoin = "round";
			c.beginPath(); c.moveTo(R * .42, -R * .36); c.quadraticCurveTo(R * .66, -R * .14, R * .62, 0); c.quadraticCurveTo(R * .66, R * .14, R * .42, R * .36); c.stroke();
			c.lineWidth = 1; c.beginPath(); c.moveTo(3, 0); c.lineTo(R * .82, 0); c.stroke();
		}
		// Every clover is drawn once and large. The ones on the mirror are small copies
		function clover(leaves, colour) {
			const sprite = newCanvas(2 * R + 8, 2 * R + 8), c = sprite.getContext("2d");
			for (let i = 0; i < leaves; i++) placed(c, R + 4, R + 4, i * TAU / leaves - TAU / 4, c => { c.scale(.96, leaves === 4 ? .84 : 1); leaflet(c, colour); });
			return sprite;
		}
		const stamp = (c, sprite, x, y, r, ang) => placed(c, x, y, ang, c => c.drawImage(sprite, -r, -r, 2 * r, 2 * r));
		const back = [[142, 50, 11], [150, 46, 10], [132, 44, 12]].map(col => clover(3, col));
		const front = [[132, 58, 34], [142, 56, 30], [118, 50, 38], [106, 48, 41]].map(col => clover(3, col));
		const pickOne = list => list[Math.floor(rnd() * list.length)];

		for (let s = 0; s < PERIM; s += 9) {		// the dark leaves behind
			const p = along(s + rnd() * 6, 2 + rnd() * 22);
			stamp(lc, pickOne(back), p.x, p.y, 10 + rnd() * 6, rnd() * TAU);
		}
		// White clover: a ball of many small petals that stand up in the middle and hang down around it
		function flower(x, y, r) {
			lc.fillStyle = "#4b6b45"; lc.beginPath(); lc.arc(x, y, r * .6, 0, TAU); lc.fill();
			for (const [d, n, l, col] of [[.62, 13, .42, "#b98d92"], [.5, 12, .42, "#d8bfbd"], [.34, 10, .38, "#e9ddd4"], [.17, 7, .32, "#f4eee2"], [0, 3, .24, "#fffdf4"]]) {
				for (let i = 0; i < n; i++) {
					const a = (i + .5 * rnd()) / n * TAU + d * 9, at = r * d * (.9 + .2 * rnd());
					placed(lc, x + Math.cos(a) * at, y + Math.sin(a) * at, a + .5 * (rnd() - .5), c => {
						c.fillStyle = col; c.strokeStyle = "rgba(90,70,66,.45)"; c.lineWidth = .6;
						c.beginPath(); c.ellipse(r * l * .4, 0, r * l * .62, r * .13, 0, 0, TAU); c.fill(); c.stroke();
					});
				}
			}
		}
		const isCorner = p => Math.min(p.x, W - p.x) < 60 && Math.min(p.y, H - p.y) < 60;
		const count = Math.max(8, Math.round(PERIM / 25)), gap = PERIM / count;
		let toFlower = 5, toLucky = 9;		// how many clovers until the next one
		const flowers = [];
		for (let i = 0; i < count; i++) {
			const p = along((i + .4 * rnd()) * gap, 12 + (i % 2) * 15 + rnd() * 6), r = 16 + rnd() * 6, free = !isCorner(p);
			if (--toFlower <= 0 && free) { flowers.push(p); toFlower = 11 + Math.floor(rnd() * 9); continue; }
			// The four-leaf ones are larger and stay clear of the edge, so they can be found
			if (--toLucky <= 0 && free) { const q = along(i * gap, 30); lucky.push({ x: q.x, y: q.y, r: 25, ang: rnd() * TAU }); toLucky = 12 + Math.floor(rnd() * 6); continue; }
			if (i % 3 === 0) swaying.push({ x: p.x, y: p.y, r, ang: rnd() * TAU, sprite: pickOne(front), p: rnd() * TAU, v: .5 + rnd() * .5 });
			else stamp(lc, pickOne(front), p.x, p.y, r, rnd() * TAU);
		}
		for (const p of flowers) flower(p.x, p.y, 14);

		const green = clover(4, [112, 60, 42]), gold = clover(4, [46, 95, 56]), glow = glowSprite("255,205,80", 46);
		return { fps: 20, draw(c, t) {
			const base = c.globalAlpha;
			for (const q of swaying) stamp(c, q.sprite, q.x, q.y, q.r, q.ang + .16 * Math.sin(t * q.v + q.p));
			for (const [i, q] of lucky.entries()) {
				// 0 = green, 1 = gold. Each one starts before the last one is green again
				const n = lucky.length * TURN, u = (((t - i * TURN) % n) + n) % n / (TURN * 1.5), k = u < 1 ? Math.sin(u * Math.PI) : 0;
				const r = q.r * (1 + .14 * k), ang = q.ang + .08 * Math.sin(t * .7 + i);
				if (k > 0) { c.globalAlpha = base * k * .75; c.drawImage(glow, q.x - 46, q.y - 46); }
				c.globalAlpha = base; stamp(c, green, q.x, q.y, r, ang);
				if (!k) continue;
				c.globalAlpha = base * k; stamp(c, gold, q.x, q.y, r, ang);
				c.fillStyle = "#fff6d0";
				for (let j = 0; j < 5; j++) {		// sparks that fly outwards
					const a = j * TAU / 5 + i, d = 12 + 26 * u, z = 4.5 * k, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d;
					c.fillRect(x - z, y - .7, 2 * z, 1.4); c.fillRect(x - .7, y - z, 1.4, 2 * z);
				}
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Midsummer garland: birch leaves and meadow flowers ---------- */
	function makeMidsummer() {
		const rnd = seeded(621), lc = still, flowers = [];
		for (let s = 0; s < PERIM; s += 6.5) {
			const p = along(s, 15 + 6 * Math.sin(s * .024) + (rnd() - .5) * 8), l = 14 + rnd() * 9;
			placed(lc, p.x, p.y, p.h + (rnd() < .5 ? -1 : 1) * (.3 + rnd() * .9), c => {
				c.fillStyle = `hsl(${88 + rnd() * 28},${38 + rnd() * 18}%,${22 + rnd() * 20}%)`;
				c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .4, -l * .48, l, 0); c.quadraticCurveTo(l * .4, l * .48, 0, 0); c.fill();
				c.strokeStyle = "rgba(210,235,170,.35)"; c.lineWidth = .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .85, 0); c.stroke();
			});
		}
		function flower(petals, len, wid, col, centre, rc, notch) {
			const f = newCanvas(40, 40), c = f.getContext("2d");
			c.translate(20, 20); c.fillStyle = col;
			for (let i = 0; i < petals; i++) {
				c.save(); c.rotate(i * TAU / petals); c.beginPath();
				if (notch) { c.moveTo(0, 0); c.lineTo(len, -wid); c.lineTo(len * .78, -wid * .3); c.lineTo(len * 1.08, 0); c.lineTo(len * .78, wid * .3); c.lineTo(len, wid); c.closePath(); }
				else c.ellipse(len * .58, 0, len * .5, wid, 0, 0, TAU);
				c.fill(); c.restore();
			}
			c.fillStyle = centre; c.beginPath(); c.arc(0, 0, rc, 0, TAU); c.fill();
			return f;
		}
		const kinds = [
			flower(13, 15, 2.6, "#f7f7f2", "#f2c230", 4.8),				// daisy
			flower(9, 14, 4.6, "#4668e0", "#2c2f86", 4, true),			// cornflower
			flower(5, 11, 5, "#ffd23c", "#d99a18", 3),					// buttercup
			flower(13, 15, 2.6, "#f7f7f2", "#f2c230", 4.8),
			flower(16, 10, 2.2, "#d877b0", "#b8508e", 4)				// clover
		];
		for (let s = 22, i = 0; s < PERIM; s += 43 + rnd() * 22, i++) flowers.push({ ...along(s, 17 + rnd() * 10), k: kinds[i % 5], p: rnd() * TAU, z: .85 + rnd() * .35 });
		return { fps: 15, draw(c, t) {
			for (const f of flowers) placed(c, f.x, f.y, f.p + .16 * Math.sin(t * .8 + f.p), c => { c.scale(f.z, f.z); c.drawImage(f.k, -20, -20); });
		} };
	}

	/* ---------- Autumn leaves in the lower corners, with a few falling down the sides ---------- */
	function makeAutumn() {
		const rnd = seeded(1014), lc = still;
		// Right half of a maple leaf, tip up. The left half is its mirror image.
		const half = [[0, -20], [4, -12], [9, -14], [8, -8], [18, -9], [14, -3], [17, 1], [8, 4], [9, 8], [1, 7]];
		const maple = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
		const cols = ["#c8451b", "#e07b1f", "#a8281e", "#d9a227", "#8c4a1d", "#e2602a"];
		const sprites = cols.flatMap((col, i) => [0, 1].map(kind => {
			const f = newCanvas(48, 48), c = f.getContext("2d");
			c.translate(24, 24); c.fillStyle = col; c.beginPath();
			if (kind) { c.moveTo(0, -18); c.bezierCurveTo(13, -9, 11, 8, 0, 12); c.bezierCurveTo(-11, 8, -13, -9, 0, -18); }
			else { maple.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
			c.fill();
			c.strokeStyle = "rgba(50,18,5,.6)"; c.lineWidth = 1; c.stroke();
			c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 19);
			if (!kind) { c.moveTo(0, 5); c.lineTo(12, -6); c.moveTo(0, 5); c.lineTo(-12, -6); }
			c.stroke();
			return f;
		}));
		const pick = () => sprites[Math.floor(rnd() * sprites.length)];
		for (let i = 0; i < 330; i++) {
			const right = rnd() < .5, up = rnd() < .42;
			const u = Math.min(-Math.log(1 - rnd()) * (up ? 130 : 230), up ? 620 : 540);	// thinner away from the corner
			const d = 4 + rnd() * 38 * Math.exp(-u / 420), z = .6 + rnd() * .45;
			const x = up ? d : u, y = H - (up ? u : d);
			placed(lc, right ? W - x : x, y, rnd() * TAU, c => { c.scale(z, z); c.drawImage(pick(), -24, -24); });
		}
		const fall = Array.from({ length: 9 }, (_, i) => ({ side: i % 2, y: rnd() * H, v: 38 + rnd() * 28, p: rnd() * TAU, k: pick() }));
		return { fps: 24, draw(c, t) {
			for (const f of fall) {
				const y = (f.y + f.v * t) % (H + 60) - 30, x = 28 + 14 * Math.sin(t * .9 + f.p);
				placed(c, f.side ? W - x : x, y, .9 * Math.sin(t * .7 + f.p) + f.p, c => {
					c.scale(.8 * (.35 + .65 * Math.abs(Math.cos(t * .8 + f.p))), .8);	// turning over as it falls
					c.drawImage(f.k, -24, -24);
				});
			}
		} };
	}

	/* ---------- Halloween: cobwebs, purple and orange lights, pumpkins and a spider ---------- */
	function makeHalloween() {
		const REACH = 180;
		const lights = makeLights(["255,120,20", "160,70,255"], {
			speed: .9, low: .45,
			skip: (x, y) => (y < REACH + 10 && (x < 60 || x > W - 60)) || (y < 60 && (x < REACH + 10 || x > W - REACH - 10)) || (y > H - 90 && (x < 75 || x > W - 75))
		});
		const lc = still;
		for (const right of [0, 1]) {
			lc.save(); if (right) { lc.translate(W, 0); lc.scale(-1, 1); }
			lc.strokeStyle = "rgba(215,220,230,.62)"; lc.lineWidth = 1.1;
			const N = 8, spokes = [];
			for (let i = 0; i <= N; i++) {
				// Long along the edges, short on the diagonal, so the web stays off the text
				const a = i / N * Math.PI / 2, r = Math.min(REACH, 45 / Math.max(.001, Math.min(Math.sin(a), Math.cos(a))));
				spokes.push([Math.cos(a) * r, Math.sin(a) * r]);
				lc.beginPath(); lc.moveTo(0, 0); lc.lineTo(...spokes[i]); lc.stroke();
			}
			for (let f = .16; f <= .97; f += .13) {
				lc.beginPath(); lc.moveTo(spokes[0][0] * f, spokes[0][1] * f);
				for (let i = 1; i <= N; i++) {
					const [x0, y0] = spokes[i - 1], [x, y] = spokes[i];
					lc.quadraticCurveTo((x0 + x) / 2 * f * .84, (y0 + y) / 2 * f * .84, x * f, y * f);
				}
				lc.stroke();
			}
			lc.restore();
		}
		const glow = glowSprite("255,150,30", 60);
		function pumpkin(c, x, y, fl) {
			const base = c.globalAlpha;
			c.globalAlpha = base * fl * .7; c.drawImage(glow, x - 60, y - 60); c.globalAlpha = base;
			placed(c, x, y, 0, c => {
				c.fillStyle = "#4b6b2a"; c.fillRect(-3, -25, 6, 9);
				for (const [dx, rx, col] of [[-14, 11, "#b9530f"], [14, 11, "#b9530f"], [-7, 11, "#d4651a"], [7, 11, "#d4651a"], [0, 9, "#e67a26"]]) {
					c.fillStyle = col; c.beginPath(); c.ellipse(dx, 0, rx, 18, 0, 0, TAU); c.fill();
				}
				c.fillStyle = `rgba(255,${Math.round(190 + 50 * fl)},90,${.6 + .4 * fl})`;
				for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 4, -3); c.lineTo(d * 13, -3); c.lineTo(d * 8.5, -10); c.fill(); }
				c.beginPath(); c.moveTo(-14, 3); c.lineTo(-7, 6); c.lineTo(-4, 3.5); c.lineTo(0, 6.5); c.lineTo(4, 3.5); c.lineTo(7, 6); c.lineTo(14, 3); c.quadraticCurveTo(0, 20, -14, 3); c.fill();
			});
		}
		return { fps: 20, draw(c, t) {
			lights.draw(c, t);
			for (const [x, p] of [[32, 0], [W - 32, 9]]) pumpkin(c, x, H - 24, .75 + .15 * Math.sin((t + p) * 5.3) + .1 * Math.sin((t + p) * 8.9));
			const y = 27 + 13 * Math.sin(t * .5), x = 150;		// the spider
			c.strokeStyle = "#cfd4dc"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke();
			spider(c, x, y, 0, t);
		} };
	}

	/* ---------- Spiderwebs that are spun thread by thread: first the spokes, then the spiral ----------
	   mode "once": spun once. "regrow": the threads break and new webs are spun every regrowMinutes. "cycle": all the time. */
	function makeSpiderweb({ mode = "regrow", growTime = 50, regrowMinutes = 60, demo = null } = {}) {
		const BREAK = demo?.thaw ?? 8;		// seconds for the old webs to fall apart
		const HOLD = demo?.hold ?? (mode === "cycle" ? 30 : regrowMinutes * 60);
		const DEEP = 62;		// the webs stay within this distance of the edge, off the text
		const SPIN = .6;		// each web takes this part of growTime. They don't all start together
		const lc = still, HOLE = 18, hole = newCanvas(2 * HOLE, 2 * HOLE), hc = hole.getContext("2d");
		const soft = hc.createRadialGradient(HOLE, HOLE, 0, HOLE, HOLE, HOLE);
		soft.addColorStop(0, "rgba(0,0,0,1)"); soft.addColorStop(.6, "rgba(0,0,0,.6)"); soft.addColorStop(1, "rgba(0,0,0,0)");
		hc.fillStyle = soft; hc.fillRect(0, 0, 2 * HOLE, 2 * HOLE);
		let phase = "wait", since = 0, round = 0, rnd, webs, spiders, dew, loose, broken;

		// One web. The tips of the spokes are relative to the hub, and place() turns such a point into a place on the mirror.
		// The result is a path of short steps in the order a spider walks it. Steps without a width only move the spider
		function spin(tips, place, closed, start) {
			const steps = [], N = tips.length;
			let at = [0, 0];
			const go = (to, width, alpha) => {
				const n = Math.max(1, Math.ceil(Math.hypot(to[0] - at[0], to[1] - at[1]) / 7)), from = at;
				for (let i = 1; i <= n; i++) {
					const a = place(...at);
					at = [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n];
					const b = place(...at);
					steps.push({ x: a.x, y: a.y, x2: b.x, y2: b.y, width, alpha });
				}
			};
			tips.forEach((tip, i) => {		// out along one spoke, and back to the hub along the next
				if (i % 2) { go(tip, 0); go([0, 0], 1.1, .62); } else go(tip, 1.1, .62);
			});
			if (N % 2) go([0, 0], 0);
			const point = (i, f) => tips[(i + N) % N].map(v => v * f);
			// Threads between two spokes hang in a little towards the hub
			const across = (i, j, f, g) => {
				const p = point(i, f), q = point(j, g), m = [(p[0] + q[0]) * .43, (p[1] + q[1]) * .43];
				for (let u = 1; u <= 4; u++) {
					const v = u / 4;
					go([0, 1].map(k => (1 - v) * (1 - v) * p[k] + 2 * v * (1 - v) * m[k] + v * v * q[k]), .9, .46);
				}
			};
			const size = Math.max(...tips.map(p => Math.hypot(...p))), gap = clamp(9 / size, .07, .16);
			if (closed) {
				go(point(0, .14), 0);
				for (let i = 0, f = .14; f < .96; i++) { const g = Math.min(.97, f + gap / N); across(i % N, (i + 1) % N, f, g); f = g; }
			} else {
				let i = 0, way = 1;		// a corner web has no full circle, so the spider turns around at the last spoke
				for (let f = .14; f < .98; f += gap) {
					go(point(i, f), 0);
					for (let k = 0; k < N - 1; k++, i += way) across(i, i + way, f, f);
					way = -way;
				}
			}
			for (const s of steps) if (s.width === .9 && rnd() < .035) dew.push({ x: s.x, y: s.y, step: s, p: rnd() * TAU, v: .3 + rnd() * .6 });
			return { steps, next: 0, start, hub: closed ? place(0, 0) : place(...point(Math.floor(N / 2), .42)), tip: place(...point(Math.floor(N / 2), .8)) };
		}
		function begin() {
			lc.clearRect(0, 0, W, H);
			lc.canvas.style.opacity = 1;
			rnd = seeded(1717 + 977 * round++);		// another seed is another pattern
			webs = []; dew = []; broken = 0;
			// The corners: long along the edges and short on the diagonal
			const reach = {};
			for (const [cx, cy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
				const a = Math.min(W * .3, 105 + rnd() * 75), b = Math.min(H * .3, 105 + rnd() * 75), N = 8, tips = [];
				reach[`${cx}${cy}`] = [a, b];
				for (let i = 0; i <= N; i++) {
					const ang = clamp((i + (rnd() - .5) * .35) / N, .012, .988) * Math.PI / 2, cos = Math.cos(ang), sin = Math.sin(ang);
					const r = Math.min(a / Math.max(cos, .01), b / Math.max(sin, .01), (DEEP - 14) / Math.min(cos, sin), Math.max(a, b));
					tips.push([cos * r, sin * r]);
				}
				webs.push(spin(tips, (x, y) => ({ x: cx ? W - x : x, y: cy ? H - y : y }), false, rnd() * .08));
			}
			// The sides, clockwise, from one corner web to the next: round webs, and half ones that hang from the edge
			const sides = [[0, W, reach["00"][0], reach["10"][0]], [W, H, reach["10"][1], reach["11"][1]], [W + H, W, reach["11"][0], reach["01"][0]], [2 * W + H, H, reach["01"][1], reach["00"][1]]];
			for (const [from, L, before, after] of sides) {
				const end = from + L - after;
				let s = from + before, last = s - 30;
				while (end - s > 60) {
					const half = Math.min((end - s) / 2, 34 + rnd() * 34), mid = s + half, tips = [], round = rnd() < .62;
					const d = round ? 29 + rnd() * 4 : 1, N = round ? 11 + Math.floor(rnd() * 4) : 9;
					for (let i = 0; i < N; i++) {
						const ang = round ? (i + (rnd() - .5) * .4) / N * TAU : (i + (i % (N - 1) ? (rnd() - .5) * .4 : 0)) / (N - 1) * Math.PI;
						const r = .86 + rnd() * .14;
						const y = Math.sin(ang) * r * (round ? (Math.sin(ang) > 0 ? DEEP - d : d) : DEEP - 6);
						tips.push([Math.cos(ang) * r * half, y]);
					}
					webs.push(spin(tips, (x, y) => along(mid + x, d + y), round, rnd() * (1 - SPIN)));
					// A loose thread from the web before this one, and one to the edge
					for (const [s0, d0, s1, d1, sag] of [[last, 26, mid - half * .8, 20 + rnd() * 20, 9], [mid + half * .7, 40, mid + half + 16, 0, 2]]) {
						const steps = [], at = u => along(s0 + (s1 - s0) * u, d0 + (d1 - d0) * u + sag * Math.sin(u * Math.PI));
						for (let i = 0; i < 12; i++) { const p = at(i / 12), q = at((i + 1) / 12); steps.push({ x: p.x, y: p.y, x2: q.x, y2: q.y, width: .9, alpha: .36 }); }
						webs.push({ steps, next: 0, start: rnd() * (1 - SPIN) });
					}
					last = mid + half * .8;
					s = mid + half + 4 + rnd() * 22;
				}
			}
			// A few of the webs have a spider: one in a corner, the others spread around the mirror
			const real = webs.filter(w => w.hub), others = real.slice(4), count = Math.min(others.length, Math.round(PERIM / 1500) + 1);
			spiders = [real[Math.floor(rnd() * 4)]];
			for (let i = 0; i < count; i++) spiders.push(others[Math.floor((i + rnd() * .9) * others.length / count)]);
			spiders = spiders.map(web => ({ web, x: web.hub.x, y: web.hub.y, ang: 0, p: rnd() * 40 }));
		}
		// Spin every web up to its part of k (0 to 1)
		function grow(k) {
			lc.lineCap = "round";
			for (const w of webs) {
				const until = clamp((k - w.start) / SPIN, 0, 1) * w.steps.length;
				for (; w.next < until; w.next++) {
					const s = w.steps[w.next];
					s.done = true;
					if (!s.width) continue;
					lc.strokeStyle = `rgba(214,222,236,${s.alpha})`; lc.lineWidth = s.width;
					lc.beginPath(); lc.moveTo(s.x, s.y); lc.lineTo(s.x2, s.y2); lc.stroke();
				}
			}
		}
		// The threads break in random places, up to k (0 to 1)
		function fallApart(k) {
			lc.globalCompositeOperation = "destination-out";
			for (let n = Math.round(PERIM * .55 * (k - broken)); n > 0; n--) {
				const p = along(rnd() * PERIM, rnd() * (DEEP + 6));
				lc.drawImage(hole, p.x - HOLE, p.y - HOLE);
			}
			lc.globalCompositeOperation = "source-over";
			broken = k;
		}
		// Walk towards a place, at most "far" pixels at a time, looking where it goes
		function walk(s, x, y, far) {
			const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
			if (d < .5) return;
			const turn = Math.atan2(dy, dx) - Math.PI / 2 - s.ang;
			s.ang += Math.atan2(Math.sin(turn), Math.cos(turn)) * .45;		// the short way around
			s.x += dx * Math.min(1, far / d); s.y += dy * Math.min(1, far / d);
		}
		let before = null;
		return { fps: 15, draw(c, t) {
			const dt = before === null ? 0 : Math.min(.5, t - before);
			before = t;
			const go = (name) => { phase = name; since = t; };
			if (phase === "wait") { begin(); go("grow"); }
			const age = t - since;
			let shown = 1;
			if (phase === "grow") {
				grow(age / growTime);
				if (age >= growTime) go("full");
			} else if (phase === "full" && mode !== "once" && age > HOLD) {
				go("break");
				// Pieces of thread that float down along the sides
				loose = Array.from({ length: Math.round(H / 60) }, (_, i) => ({ x: i % 2 ? W - 8 - rnd() * 40 : 8 + rnd() * 40, y: rnd() * H, from: rnd() * .6, run: 50 + rnd() * 90, p: rnd() * TAU, l: 7 + rnd() * 9 }));
			} else if (phase === "break") {
				const k = age / BREAK;
				if (k >= 1) { lc.clearRect(0, 0, W, H); go("wait"); return; }
				fallApart(k);
				lc.canvas.style.opacity = clamp((1 - k) / .2, 0, 1);
				shown = Math.max(0, 1 - 2 * k);
				const base = c.globalAlpha;
				c.strokeStyle = "rgb(214,222,236)"; c.lineWidth = 1;
				for (const l of loose) {
					const u = (k - l.from) / .4;
					if (u <= 0 || u >= 1) continue;
					c.globalAlpha = base * .6 * Math.min(1, 5 * u, 3 * (1 - u));
					placed(c, l.x + 6 * Math.sin(u * 7 + l.p), l.y + l.run * u, Math.sin(u * 5 + l.p), c => {
						c.beginPath(); c.moveTo(-l.l, 0); c.quadraticCurveTo(0, 7 * Math.sin(u * 6 + l.p), l.l, 0); c.stroke();
					});
				}
				c.globalAlpha = base;
			}

			// Drops of dew that catch the light
			c.fillStyle = "#fff";
			const base = c.globalAlpha;
			for (const g of dew) {
				if (!g.step.done) continue;
				const a = Math.pow(Math.max(0, Math.sin(t * g.v + g.p)), 8) * shown * .8;
				if (a < .03) continue;
				c.globalAlpha = base * a;
				c.beginPath(); c.arc(g.x, g.y, .8 + 1.1 * a, 0, TAU); c.fill();
			}
			c.globalAlpha = base;

			for (const s of spiders) {
				const w = s.web;
				if (phase === "break") {		// off the mirror, over the nearest edge
					const near = [[s.x, -20, s.y], [s.x, H + 20, H - s.y], [-20, s.y, s.x], [W + 20, s.y, W - s.x]].sort((a, b) => a[2] - b[2])[0];
					walk(s, near[0], near[1], 40 * dt);
				} else if (w.next === 0) continue;		// its web hasn't started
				else if (w.next < w.steps.length) {
					const step = w.steps[w.next - 1];
					walk(s, step.x2, step.y2, Infinity);
				} else {
					// Rest in the middle, and now and then have a look outside
					const out = (t + s.p) % 40 < 9;
					walk(s, out ? w.tip.x : w.hub.x, out ? w.tip.y : w.hub.y, 14 * dt);
				}
				spider(c, s.x, s.y, s.ang, t);
			}
		} };
	}

	/* ---------- Cherry blossom: branches grow from the corners, then the flowers open and lose petals ----------
	   mode "once": blooms once and stays. "regrow": all petals fall and it grows again every regrowMinutes. "cycle": all the time. */
	function makeBlossom({ mode = "regrow", growTime = 50, regrowMinutes = 20, demo = null } = {}) {
		const FALL = demo?.thaw ?? 30;		// seconds for all the petals to fall
		const HOLD = demo?.hold ?? (mode === "cycle" ? 30 : regrowMinutes * 60);
		const OPEN = Math.min(1.6, growTime * .15);		// seconds for one flower to open
		const lc = still, edge = (x, y) => Math.min(x, y, W - x, H - y);
		// The branches are also kept on their own, to repair the place where a flower was
		const bare = newCanvas(W, H), bc = bare.getContext("2d");
		let phase = "wait", since = 0, round = 0, rnd, wood, flowers, nextWood, nextFlower, petals, loose;

		const sprites = [["#fff4f7", "#f7b9cc"], ["#ffe6ee", "#f09ab7"], ["#fffafb", "#fad0dc"]].map(([tip, heart]) => {
			const R = 24, g = newCanvas(2 * R, 2 * R), gc = g.getContext("2d");
			gc.translate(R, R);
			const f = gc.createRadialGradient(0, 0, 2, 0, 0, R);
			f.addColorStop(0, heart); f.addColorStop(.75, tip); f.addColorStop(1, tip);
			for (let i = 0; i < 5; i++) {
				gc.save(); gc.rotate(i / 5 * TAU);
				gc.fillStyle = f; gc.strokeStyle = "rgba(190,90,125,.35)"; gc.lineWidth = 1;
				gc.beginPath(); gc.moveTo(0, 0);		// a petal with a small notch at the tip
				gc.bezierCurveTo(-13, -7, -11, -22, -3, -22.5); gc.lineTo(0, -19.5); gc.lineTo(3, -22.5); gc.bezierCurveTo(11, -22, 13, -7, 0, 0);
				gc.fill(); gc.stroke(); gc.restore();
			}
			for (let i = 0; i < 9; i++) {
				const a = i / 9 * TAU + .2, r = 6 + i % 2 * 2.5;
				gc.strokeStyle = "#d0557f"; gc.lineWidth = .9; gc.beginPath(); gc.moveTo(0, 0); gc.lineTo(Math.cos(a) * r, Math.sin(a) * r); gc.stroke();
				gc.fillStyle = "#f6cf62"; gc.beginPath(); gc.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4, 0, TAU); gc.fill();
			}
			return g;
		});
		const flower = (c, f, size = 1) => placed(c, f.x, f.y, f.a, c => c.drawImage(f.g, -f.r * size, -f.r * size, 2 * f.r * size, 2 * f.r * size));

		function bloom(x, y, born, r) {
			if (edge(x, y) > 53 || edge(x, y) < 3) return;
			flowers.push({ x, y, r, a: rnd() * TAU, born, g: sprites[Math.floor(rnd() * 3)] });
		}
		function twig(x, y, ang, len, width, born) {
			const n = Math.ceil(len / 5), bend = (rnd() - .5) * .16;
			for (let i = 0; i < n; i++) {
				const x2 = x + Math.cos(ang) * 5, y2 = y + Math.sin(ang) * 5;
				if (edge(x2, y2) > 52 || edge(x2, y2) < 2) break;
				born += .008;
				wood.push({ x, y, x2, y2, w: width * (1 - .7 * i / n), born });
				x = x2; y = y2; ang += bend;
				if (i > 1 && rnd() < .3) bloom(x + (rnd() - .5) * 9, y + (rnd() - .5) * 9, born + .06 + rnd() * .2, 7 + rnd() * 3.5);
			}
			for (let i = 0; i < 3; i++) bloom(x + (rnd() - .5) * 15, y + (rnd() - .5) * 15, born + .08 + rnd() * .2, 7.5 + rnd() * 4.5);
		}
		// One long branch along the edge, from a corner to about the middle of a side
		function bough(s0, way, len) {
			const n = Math.floor(len / 6), p1 = rnd() * TAU, p2 = rnd() * TAU;
			let last = along(s0 + way * 2, 3), wait = 4;
			for (let i = 1; i <= n; i++) {
				const s = s0 + way * (2 + i * 6), f = i / n;
				const p = along(s, 3 + (17 + 9 * Math.sin(s * .012 + p1) + 4 * Math.sin(s * .04 + p2)) * Math.min(1, i / 9));
				const born = f * .6;
				wood.push({ x: last.x, y: last.y, x2: p.x, y2: p.y, w: 1.6 + 5.4 * Math.pow(1 - f, .8), born });
				last = p;
				if (--wait <= 0) {
					wait = 4 + Math.floor(rnd() * 5);
					const side = rnd() < .62 ? 1 : -1;		// more twigs inwards than outwards
					twig(p.x, p.y, p.h + (way < 0 ? Math.PI : 0) + way * side * (.45 + rnd() * .6), 20 + rnd() * 34, 1.4 + 2 * (1 - f), born);
				}
				if (rnd() < .1) bloom(p.x + (rnd() - .5) * 12, p.y + (rnd() - .5) * 12, born + .1 + rnd() * .2, 7 + rnd() * 4);
			}
		}
		function begin() {
			lc.clearRect(0, 0, W, H); bc.clearRect(0, 0, W, H);
			lc.canvas.style.opacity = 1;
			rnd = seeded(2323 + 977 * round++);
			wood = []; flowers = []; loose = []; nextWood = nextFlower = 0;
			for (const [corner, forward, back] of [[0, W, H], [W, H, W], [W + H, W, H], [2 * W + H, H, W]]) {
				bough(corner, 1, forward * (.44 + rnd() * .1)); bough(corner, -1, back * (.44 + rnd() * .1));
			}
			for (const list of [wood, flowers]) list.sort((a, b) => a.born - b.born);
			petals = Array.from({ length: Math.round(H / 110) + 2 }, () => ({ until: 0 }));
		}
		function branch(c, w) {
			c.lineCap = "round";
			c.strokeStyle = "#5c4137"; c.lineWidth = w.w;
			c.beginPath(); c.moveTo(w.x, w.y); c.lineTo(w.x2, w.y2); c.stroke();
			c.strokeStyle = "rgba(168,128,108,.6)"; c.lineWidth = w.w * .3;		// light from above
			c.beginPath(); c.moveTo(w.x, w.y - w.w * .22); c.lineTo(w.x2, w.y2 - w.w * .22); c.stroke();
		}
		// Take one flower away: clear its place, and paint the branches and the other flowers there again
		function remove(f) {
			f.gone = true;
			const r = Math.ceil(f.r) + 1, x = Math.floor(f.x) - r, y = Math.floor(f.y) - r, size = 2 * r + 1;
			lc.save();
			lc.beginPath(); lc.rect(x, y, size, size); lc.clip();
			lc.clearRect(x, y, size, size);
			lc.drawImage(bare, 0, 0);
			for (const g of flowers) if (!g.gone && Math.abs(g.x - f.x) < r + g.r + 1 && Math.abs(g.y - f.y) < r + g.r + 1) flower(lc, g);
			lc.restore();
		}
		// A petal that lets go of flower f. It stays near the edge, so it doesn't fall in front of the text
		function letGo(f, t) {
			const side = f.x < 62 || f.x > W - 62;
			const run = side ? Math.min(H - f.y + 10, 130 + Math.random() * 260) : f.y < H / 2 ? Math.max(8, 60 - f.y) : H - f.y + 8;
			const speed = 26 + Math.random() * 20;
			return { x: f.x, y: f.y, run, from: t, until: t + run / speed, side, p: Math.random() * TAU, colour: Math.random() < .5 ? "#fbd3df" : "#f6b6ca" };
		}
		function petal(c, p, t) {
			const u = (t - p.from) / (p.until - p.from);
			if (!(u >= 0 && u < 1)) return;
			const age = t - p.from, base = c.globalAlpha;
			let x = p.x + 11 * Math.sin(age * 1.5 + p.p) - 11 * Math.sin(p.p);
			if (p.side) x = p.x < W / 2 ? clamp(x, 3, 60) : clamp(x, W - 60, W - 3);
			c.globalAlpha = base * Math.min(1, 6 * u, 4 * (1 - u)) * .95;
			placed(c, x, p.y + p.run * u, age * 1.2 + p.p, c => {
				c.scale(1, .45 + .5 * Math.abs(Math.sin(age * 1.9 + p.p)));		// turning over as it falls
				c.fillStyle = p.colour; c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-6, 1, -4, -5, 0, -4); c.bezierCurveTo(4, -5, 6, 1, 0, 5); c.fill();
			});
			c.globalAlpha = base;
		}
		return { fps: 15, draw(c, t) {
			const go = (name) => { phase = name; since = t; };
			if (phase === "wait") { begin(); go("grow"); }
			const age = t - since;
			if (phase === "grow") {
				const k = age / growTime;
				for (; nextWood < wood.length && wood[nextWood].born <= k; nextWood++) { branch(lc, wood[nextWood]); branch(bc, wood[nextWood]); }
				let opening = false;
				for (let i = nextFlower; i < flowers.length && flowers[i].born <= k; i++) {
					const f = flowers[i];
					f.from ??= t;
					const u = (t - f.from) / OPEN;
					if (u < 1) { flower(c, f, .25 + .75 * Math.sin(Math.max(0, u) * Math.PI / 2)); opening = true; }
					else if (!f.open) { flower(lc, f); f.open = true; }
					if (f.open && i === nextFlower) nextFlower++;
				}
				if (k >= 1 && !opening) go("full");
			} else if (phase === "full" && mode !== "once" && age > HOLD) {
				go("fall");
				for (const f of flowers) f.drop = rnd() * .75;
			} else if (phase === "fall") {
				const k = age / FALL;
				if (k >= 1) { go("wait"); lc.clearRect(0, 0, W, H); return; }
				for (const f of flowers) if (!f.gone && f.drop <= k) { remove(f); loose.push(letGo(f, t)); }
				loose = loose.filter(p => p.until > t);
				// At the end the branches fade out, together with the petals that are still in the air
				const fade = clamp((1 - k) / .15, 0, 1), base = c.globalAlpha;
				c.globalAlpha = base * fade;
				for (const p of loose) petal(c, p, t);
				c.globalAlpha = base;
				lc.canvas.style.opacity = fade;
			}
			// Now and then a petal, from any flower that is open
			for (const [i, p] of petals.entries()) {
				if (t >= p.until && phase !== "fall") {
					const f = flowers[Math.floor(Math.random() * flowers.length)];
					petals[i] = f?.open ? letGo(f, t + Math.random() * 3) : { until: t + 1 };
				}
				petal(c, petals[i], t);
			}
		} };
	}

	/* ---------- Summer night: grass, a moon and stars, and fireflies that wander along the edge ---------- */
	function makeFireflies() {
		const lc = still, rnd = seeded(7171);
		function blade(x, y, tall, lean, w, colour) {		// a curved blade of grass, pointed at the top
			lc.fillStyle = colour;
			lc.beginPath(); lc.moveTo(x - w, y); lc.quadraticCurveTo(x - w * .6, y - tall * .6, x + lean, y - tall);
			lc.quadraticCurveTo(x + w * .9, y - tall * .55, x + w, y); lc.fill();
		}
		const green = (light) => `hsl(${135 + rnd() * 35},${32 + rnd() * 16}%,${light + rnd() * 9}%)`;
		for (const [light, most] of [[11, 58], [18, 48], [25, 34]]) {		// from the back to the front
			for (let x = 0; x < W; x += 3 + rnd() * 5) {
				// Low in the middle, and tall reeds at both sides
				const side = Math.min(x, W - x), tall = side < 44 ? most + (1 - side / 44) * Math.min(420, H * .38) * (.3 + rnd() * .7) : most * (.45 + rnd() * .55);
				const lean = (rnd() - .5) * tall * .5, tip = side < 60 ? clamp(x + lean, x < W / 2 ? 2 : W - 58, x < W / 2 ? 58 : W - 2) - x : lean;
				blade(x, H + 2, tall, tip, 1.4 + rnd() * 1.6, green(light));
			}
		}
		// The moon: a disc with a bite taken out
		const m = newCanvas(120, 120), mc = m.getContext("2d");
		mc.fillStyle = "#f4ecc8"; mc.beginPath(); mc.arc(60, 60, 17, 0, TAU); mc.fill();
		mc.globalCompositeOperation = "destination-out"; mc.beginPath(); mc.arc(52, 55, 15, 0, TAU); mc.fill();
		const halo = glowSprite("240,232,190", 44);
		lc.globalAlpha = .45; lc.drawImage(halo, W - 36 - 44, 34 - 44); lc.globalAlpha = 1;
		lc.drawImage(m, W - 36 - 60, 34 - 60);
		const stars = [];
		for (let i = Math.round((W + H) / 26); i > 0; i--) {		// along the top, and thinning out down the sides
			const top = rnd() < W / (W + H), y = top ? 4 + rnd() * 52 : rnd() * rnd() * H * .6, x = top ? rnd() * W : rnd() < .5 ? 4 + rnd() * 50 : W - 4 - rnd() * 50;
			if (Math.hypot(x - W + 36, y - 34) > 30) stars.push({ x, y, r: .6 + rnd() * .9, p: rnd() * TAU, v: .4 + rnd() * 1.2 });
		}
		const glow = glowSprite("214,255,90", 22);
		const flies = Array.from({ length: Math.round(PERIM / 62) + 6 }, () => ({
			s: rnd() < .3 ? W + H + rnd() * W : rnd() * PERIM,		// some extra over the grass
			d: 20 + rnd() * 22, a: [rnd(), rnd(), rnd(), rnd()].map(v => v * TAU), v: .5 + rnd() * .6, blink: .55 + rnd() * .7
		}));
		return { fps: 15, draw(c, t) {
			const base = c.globalAlpha;
			c.fillStyle = "#dfe8ff";
			for (const s of stars) {
				c.globalAlpha = base * (.35 + .4 * (.5 + .5 * Math.sin(t * s.v + s.p)));
				c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill();
			}
			for (const f of flies) {
				const [a, b, e, g] = f.a, u = t * f.v;
				const p = along(f.s + 46 * Math.sin(u * .31 + a) + 17 * Math.sin(u * .83 + b), f.d + 11 * Math.sin(u * .57 + e) + 5 * Math.sin(u * 1.3 + g));
				const light = Math.pow(.5 + .5 * Math.sin(t * f.blink + g), 2.2);		// mostly dark, with slow flashes
				if (light < .02) continue;
				c.globalAlpha = base * light;
				c.drawImage(glow, p.x - 22, p.y - 22);
				c.fillStyle = "#fbffd6"; c.beginPath(); c.arc(p.x, p.y, 1.9, 0, TAU); c.fill();
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- New Year's Eve: gold and silver streamers, champagne, bubbles and small bursts of sparks ---------- */
	function makeNewYear() {
		const lc = still, rnd = seeded(3131);
		function star(c, x, y, r, a, light, dark) {
			placed(c, x, y, a, c => {
				for (let i = 0; i < 10; i++) {		// ten triangles, light and dark in turn, so it looks folded
					const p = (k) => [Math.sin(k * Math.PI / 5) * (k % 2 ? r * .42 : r), -Math.cos(k * Math.PI / 5) * (k % 2 ? r * .42 : r)];
					c.fillStyle = i % 2 ? dark : light;
					c.beginPath(); c.moveTo(0, 0); c.lineTo(...p(i)); c.lineTo(...p(i + 1)); c.fill();
				}
			});
		}
		const GOLD = ["#ffe08a", "#b98018"], SILVER = ["#f1f4fa", "#8d97a8"], glints = [];
		// Two twisted ribbons that wind around each other. The shade follows the twist
		let from = 0;
		for (const L of [W, H, W, H]) {
			const turns = Math.round((L - 60) / 74), step = TAU * turns / (L - 60);
			lc.lineCap = "round";
			for (const front of [0, 1]) for (const [hue, sat, light, shift] of [[43, 88, 36, 0], [218, 14, 46, Math.PI]]) {
				for (let s = 30; s < L - 30; s += 1.5) {
					const u = (s - 30) * step + shift, turn = Math.cos(u);
					if ((turn > 0) !== Boolean(front)) continue;		// the back half first, then the front half over it
					const a = along(from + s, 21 + 10 * Math.sin(u)), b = along(from + s + 1.6, 21 + 10 * Math.sin(u + 1.6 * step));
					lc.strokeStyle = `hsl(${hue},${sat}%,${light + 26 * turn}%)`; lc.lineWidth = 3.6 + 1.6 * turn;
					lc.beginPath(); lc.moveTo(a.x, a.y); lc.lineTo(b.x, b.y); lc.stroke();
					if (front && rnd() < .02) glints.push({ x: a.x, y: a.y, p: rnd() * TAU, v: .5 + rnd() });
				}
			}
			// Stars that hang from the streamers
			const count = Math.max(1, Math.round(L / 230));
			for (let i = 0; i < count; i++) {
				const p = along(from + (i + .5) * L / count, 40), r = 9 + rnd() * 4;
				star(lc, p.x, p.y, r, (rnd() - .5) * .6, ...(i % 2 ? SILVER : GOLD));
				glints.push({ x: p.x - r * .2, y: p.y - r * .3, p: rnd() * TAU, v: .6 + rnd() * .6 });
			}
			from += L;
		}
		for (const [x, y] of [[27, 27], [W - 27, 27]]) { star(lc, x, y, 23, .12, ...GOLD); glints.push({ x: x - 4, y: y - 6, p: x, v: .8 }); }
		// A glass of champagne in each lower corner, on a cleared place
		for (const right of [0, 1]) {
			lc.save(); if (right) { lc.translate(W, 0); lc.scale(-1, 1); }
			lc.clearRect(0, H - 108, 58, 108);
			lc.translate(29, H - 6); lc.rotate(.07);
			const wine = lc.createLinearGradient(0, -92, 0, -42);
			wine.addColorStop(0, "#ffe9a3"); wine.addColorStop(1, "#e2a531");
			const bowl = (top, half) => { lc.beginPath(); lc.moveTo(-half, top); lc.bezierCurveTo(-half - 1.5, -64, -8, -46, 0, -40); lc.bezierCurveTo(8, -46, half + 1.5, -64, half, top); };
			lc.fillStyle = wine; bowl(-84, 11.6); lc.closePath(); lc.fill();
			lc.fillStyle = "#fff6d8"; lc.beginPath(); lc.ellipse(0, -84, 11.6, 2.4, 0, 0, TAU); lc.fill();
			lc.strokeStyle = "rgba(225,236,248,.85)"; lc.lineWidth = 1.5;
			bowl(-98, 11); lc.stroke();
			lc.beginPath(); lc.ellipse(0, -98, 11, 2.3, 0, 0, TAU); lc.stroke();
			lc.beginPath(); lc.moveTo(0, -40); lc.lineTo(0, -3); lc.stroke();
			lc.beginPath(); lc.ellipse(0, -2, 13, 3, 0, 0, TAU); lc.stroke();
			lc.strokeStyle = "rgba(255,255,255,.55)"; lc.lineWidth = 2; lc.beginPath(); lc.moveTo(-7.5, -80); lc.quadraticCurveTo(-7.5, -64, -4.5, -55); lc.stroke();
			lc.restore();
		}
		const bubbles = Array.from({ length: Math.round(H / 34) }, (_, i) => ({ right: i % 2, x: 10 + rnd() * 42, r: 1.6 + rnd() * 3, time: 9 + rnd() * 8, p: rnd() * 20, w: rnd() * TAU }));
		const bursts = Array.from({ length: Math.round(PERIM / 1300) + 1 }, (_, i) => ({ time: 3.4 + rnd() * 2, p: rnd() * 5, seed: 100 + 37 * i }));
		const COLOURS = ["255,214,110", "235,240,250", "255,170,90", "255,235,190"];
		return { fps: 20, draw(c, t) {
			const base = c.globalAlpha;
			for (const b of bubbles) {		// from the glasses up along the sides
				const u = ((t + b.p) / b.time) % 1, y = H - 104 - (H - 120) * u, x = b.x + 4 * Math.sin(t * 1.7 + b.w);
				c.globalAlpha = base * .8 * Math.min(1, 12 * u, 6 * (1 - u));
				const px = b.right ? W - x : x, r = b.r * (.7 + .5 * u);
				c.strokeStyle = "#ffe7a8"; c.lineWidth = 1; c.beginPath(); c.arc(px, y, r, 0, TAU); c.stroke();
				c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(px - r * .35, y - r * .35, r * .28, 0, TAU); c.fill();
			}
			for (const b of bursts) {
				const n = Math.floor((t + b.p) / b.time), u = ((t + b.p) / b.time - n) * 2.2;		// dark for the rest of its turn
				if (u >= 1) continue;
				const r = seeded(b.seed + n * 131);
				r(); r();		// the first ones are too much alike
				const p = along(r() * PERIM, 33), rgb = COLOURS[Math.floor(r() * 4)], rays = 13, far = 1 - Math.pow(1 - u, 3);
				c.lineWidth = 1.7; c.lineCap = "round"; c.strokeStyle = `rgb(${rgb})`;
				c.globalAlpha = base * Math.min(1, 1.6 * (1 - u));
				for (let i = 0; i < rays; i++) {
					const a = (i + r() * .5) / rays * TAU, size = 19 + r() * 9, inner = size * Math.max(0, far - .3 * (1 - u) - .05), outer = size * far, drop = 7 * u * u;
					c.beginPath(); c.moveTo(p.x + Math.cos(a) * inner, p.y + Math.sin(a) * inner + drop * .7); c.lineTo(p.x + Math.cos(a) * outer, p.y + Math.sin(a) * outer + drop); c.stroke();
				}
			}
			c.fillStyle = "#fff";
			for (const g of glints) {
				const a = Math.pow(Math.max(0, Math.sin(t * g.v + g.p)), 12);
				if (a < .04) continue;
				const r = 1 + 5 * a;
				c.globalAlpha = base * a;
				c.fillRect(g.x - r, g.y - .6, 2 * r, 1.2); c.fillRect(g.x - .6, g.y - r, 1.2, 2 * r);
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Helpers for the daily borders. They get "progress", from 0 at the start of their time to 1 at the end ---------- */
	const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
	// A colour from a list of [position, red, green, blue]
	function ramp(stops, v) {
		v = clamp(v, stops[0][0], stops[stops.length - 1][0]);
		const i = Math.max(1, stops.findIndex(s => v <= s[0])), a = stops[i - 1], b = stops[i], u = (v - a[0]) / (b[0] - a[0]);
		return [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * u);
	}
	// A band of colour along the edges that fades inwards. deep = [top, bottom, sides]
	function edgeHaze(rgb, alpha, [top, bottom, sides]) {
		for (const [x0, y0, x1, y1] of [[0, 0, 0, top], [0, H, 0, H - bottom], [0, 0, sides, 0], [W, 0, W - sides, 0]]) {
			const g = still.createLinearGradient(x0, y0, x1, y1);
			g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
			still.fillStyle = g;
			still.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || W, Math.abs(y1 - y0) || H);
		}
	}

	/* ---------- Sunrise and sunset: the same sky, in opposite directions ---------- */
	function makeSun(rising) {
		const S = 10, w = Math.ceil(W / S), h = Math.ceil(H / S), small = newCanvas(w, h), sc = small.getContext("2d");
		const img = sc.createImageData(w, h), cells = [], rnd = seeded(rising ? 630 : 2130);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const px = (x + .5) * S, py = (y + .5) * S, side = Math.max(0, Math.min(px, W - px)), low = Math.max(0, H - py), near = Math.min(side, py, low);
			if (near > 95) continue;
			// Deep along the bottom, thin along the sides and the top
			const a = Math.max(Math.exp(-Math.pow(low / 58, 1.6)), Math.exp(-Math.pow(side / 26, 1.5)), Math.exp(-Math.pow(py / 24, 1.5))) * (1 - smooth(45, 95, near));
			cells.push({ i: (y * w + x) * 4, a, up: low / H, mid: 1 - Math.abs(px / W - .5) * 2, wave: (px + py) * .006 });
		}
		// From the horizon upwards
		const colours = rising
			? [[0, 255, 214, 130], [.1, 255, 140, 62], [.3, 226, 78, 84], [.6, 132, 62, 122], [1, 44, 46, 96]]
			: [[0, 255, 158, 48], [.1, 255, 92, 44], [.28, 214, 48, 92], [.55, 122, 40, 134], [1, 30, 28, 92]];
		const GLOW = 72;		// the sun rises to 36 px, so its glow ends at 108 px
		const sun = glowSprite(rising ? "255,214,140" : "255,130,60", GLOW), cloud = glowSprite(rising ? "255,190,150" : "255,140,120", 40);
		const clouds = Array.from({ length: Math.round(W / 120) }, () => ({ x: rnd() * W, y: H - 34 - rnd() * 50, l: 70 + rnd() * 120, v: 2 + rnd() * 3 }));
		const stars = Array.from({ length: Math.round((W + H * 1.1) / 29) }, () => ({ ...along(-H * .55 + rnd() * (W + H * 1.1), 5 + rnd() * rnd() * 60), r: .7 + rnd() * 1.1, p: rnd() * TAU, at: rnd() }));
		const birds = Array.from({ length: 6 }, (_, i) => ({ dx: -Math.abs(i - 2) * 34 - i * 5, dy: (i - 2) * 11, p: i * 1.3 }));
		return { fps: 15, draw(c, t, { progress }) {
			const light = rising ? progress : 1 - progress, base = c.globalAlpha;		// 0 = night, 1 = the sun is up
			const strength = smooth(0, .3, light) * (1 - .35 * smooth(.8, 1, light)), warm = .16 + .84 * smooth(.1, .85, light);
			for (const p of cells) {
				// In little light, the warm colours are pressed together at the horizon
				const [r, g, b] = ramp(colours, p.up / warm + .05 * (1 - p.mid));
				const reach = clamp(1.15 - p.up * (1.5 - 1.2 * light), 0, 1), drift = .9 + .1 * Math.sin(p.wave + t * .25);
				img.data[p.i] = r; img.data[p.i + 1] = g; img.data[p.i + 2] = b;
				img.data[p.i + 3] = 255 * clamp(p.a * drift * (.12 + .88 * strength) * reach, 0, 1);
			}
			sc.putImageData(img, 0, 0);
			c.imageSmoothingQuality = "high";
			c.drawImage(small, 0, 0, w * S, h * S);

			c.fillStyle = "#fff";
			const night = 1 - smooth(.12, .6, light);
			for (const s of stars) {
				if (s.at >= night) continue;
				c.globalAlpha = base * night * (.55 + .45 * Math.sin(t * .8 + s.p));
				c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill();
			}
			// The sun comes up at the lower left, and goes down at the lower right
			const x = W * (rising ? .3 : .7), y = H + 46 - 82 * smooth(.25, 1, light), R = 30;
			c.save();
			c.globalAlpha = base * smooth(.15, .5, light);
			c.drawImage(sun, x - GLOW, y - GLOW);
			const face = c.createLinearGradient(0, y - R, 0, y + R);
			face.addColorStop(0, rising ? "#fff6d8" : "#ffd27a"); face.addColorStop(1, rising ? "#ffc861" : "#ff5a2c");
			c.fillStyle = face; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
			c.restore();
			for (const q of clouds) {		// three soft streaks each, brightest near the sun
				const cx = (q.x + q.v * t) % (W + 300) - 150;
				c.globalAlpha = base * strength * (.5 + .5 * Math.exp(-Math.pow((cx - x) / 330, 2)));
				for (const [dx, dy, l, th] of [[0, 0, 1.5, 13], [.3, -7, .9, 11], [-.25, 6, 1, 9]]) c.drawImage(cloud, cx + (dx - l / 2) * q.l, q.y + dy - th, q.l * l, 2 * th);
			}
			if (rising && light > .3) {		// birds cross the top
				const fly = (t * 46) % (W + 900) - 250;
				c.globalAlpha = base * smooth(.3, .5, light); c.strokeStyle = "#f3d9c4"; c.lineWidth = 2.4; c.lineCap = "round";
				for (const b of birds) {
					const bx = fly + b.dx, by = 48 + b.dy + 4 * Math.sin(t * .9 + b.p), f = 6 * Math.sin(t * 6 + b.p);
					c.beginPath(); c.moveTo(bx - 12, by - f); c.quadraticCurveTo(bx - 5, by - 4 - f * .4, bx, by); c.quadraticCurveTo(bx + 5, by - 4 - f * .4, bx + 12, by - f); c.stroke();
				}
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Morning dew: drops on the glass, and on the grass along the bottom. They form, glint, and dry up ---------- */
	function makeDew() {
		const lc = still, rnd = seeded(515), shine = glowSprite("255,226,170", 26), drops = [];
		edgeHaze("150,190,180", .2, [46, 80, 46]);
		for (let i = Math.round(W / 4.7); i > 0; i--) {
			const x = rnd() * W, l = 22 + rnd() * 62 * (.55 + .45 * Math.pow(Math.sin(x * .013), 2)), lean = (rnd() - .5) * 40, wide = 1.6 + rnd() * 2;
			lc.fillStyle = `hsl(${96 + rnd() * 36},${32 + rnd() * 20}%,${15 + rnd() * 21}%)`;
			lc.beginPath(); lc.moveTo(x - wide, H); lc.quadraticCurveTo(x - wide * .5, H - l * .6, x + lean, H - l); lc.quadraticCurveTo(x + wide, H - l * .5, x + wide, H); lc.fill();
			if (rnd() < .3) drops.push({ x: x + lean, y: H - l + 3, r: 2.6 + rnd() * 2.2, at: rnd() * .6 });
		}
		// One drop, drawn once and large. Every drop on the screen is a small copy
		const R = 24, sprite = newCanvas(60, 60), sp = sprite.getContext("2d"), body = sp.createRadialGradient(30, 25, 2, 30, 30, 26);
		body.addColorStop(0, "rgba(120,170,175,.12)"); body.addColorStop(.7, "rgba(150,200,205,.3)"); body.addColorStop(1, "rgba(215,240,240,.75)");
		sp.fillStyle = body; sp.beginPath(); sp.arc(30, 30, R, 0, TAU); sp.fill();
		sp.strokeStyle = "rgba(255,238,205,.7)"; sp.lineWidth = 5; sp.beginPath(); sp.arc(30, 30, R * .68, .5, 1.9); sp.stroke();
		sp.fillStyle = "rgba(255,255,255,.95)"; sp.beginPath(); sp.arc(21, 20, 5, 0, TAU); sp.fill();
		const drop = (c, x, y, r, tall = 1.1) => { const z = r * 30 / R; c.drawImage(sprite, x - z, y - z * tall, 2 * z, 2 * z * tall); };

		for (let i = Math.round(PERIM / 9.4); i > 0; i--) {
			const p = along(rnd() * PERIM, 3 + 52 * Math.pow(rnd(), 1.9)), r = 1.3 + 5.6 * Math.pow(rnd(), 3);
			if (p.y > H - 70 || drops.some(d => Math.hypot(d.x - p.x, d.y - p.y) < d.r + r + 1.5)) continue;
			drops.push({ x: p.x, y: p.y, r, at: rnd() * .6 });
		}
		const glints = drops.filter(d => d.r > 3 && rnd() < .5).map(d => ({ ...d, p: rnd() * TAU, v: .3 + rnd() * .5 }));
		const runners = Array.from({ length: Math.max(2, Math.round(H / 270)) }, (_, i) => ({ x: i % 2 ? W - 9 - rnd() * 34 : 9 + rnd() * 34, y: 60 + rnd() * H * .5, wait: 7 + rnd() * 9, p: rnd() * 16, run: H * (.12 + rnd() * .2), w: rnd() * TAU }));
		return { fps: 15, draw(c, t, { progress }) {
			const base = c.globalAlpha, k = progress + .12, gone = smooth(.82, 1, progress);		// the sun dries them at the end
			for (const d of drops) {
				const z = smooth(d.at, d.at + .2, k) * (1 - smooth(d.at * .3, d.at * .3 + .7, gone));
				if (z > .05) drop(c, d.x, d.y, d.r * z);
			}
			c.fillStyle = "#fff8e4";
			for (const g of glints) {
				const a = Math.pow(Math.max(0, Math.sin(t * g.v + g.p)), 8) * smooth(g.at + .1, g.at + .3, k) * (1 - gone);
				if (a < .04) continue;
				c.globalAlpha = base * a * .8; c.drawImage(shine, g.x - 26, g.y - 26);
				c.globalAlpha = base * a;
				c.fillRect(g.x - 9 * a, g.y - .7, 18 * a, 1.4); c.fillRect(g.x - .7, g.y - 9 * a, 1.4, 18 * a);
			}
			c.globalAlpha = base;
			if (progress < .3 || gone > .3) return;
			for (const q of runners) {		// a drop grows heavy, and then runs down in 5 seconds
				const u = (t + q.p) % (q.wait + 5) - q.wait;
				if (u < 0) { if (u > -4) drop(c, q.x, q.y, 6.5 * (1 + u / 4)); continue; }
				const f = u / 5, y = q.y + q.run * f * f * (1.5 - .5 * f), tail = Math.min(y - q.y, 150), path = at => q.x + 3 * Math.sin(at * .03 + q.w);
				const g = c.createLinearGradient(0, y - tail, 0, y);
				g.addColorStop(0, "rgba(190,225,225,0)"); g.addColorStop(1, "rgba(200,232,232,.4)");
				c.globalAlpha = base * Math.min(1, 6 * (1 - f));
				c.strokeStyle = g; c.lineWidth = 4; c.beginPath();
				for (let s = y - tail; s <= y; s += 6) c.lineTo(path(s), s);
				c.stroke();
				drop(c, path(y), y, 6.5, 1.35);
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Lanterns: they light up one by one, and go out one by one until bedtime ---------- */
	function makeLanterns() {
		const lc = still, rnd = seeded(88), list = [], glow = glowSprite("255,168,72", 74), METAL = "#6b5c4b";
		function add(x, y) {		// x, y = the middle of the glass
			placed(lc, x, y, 0, c => {
				c.strokeStyle = "#8a7b68"; c.lineWidth = 1.8; c.beginPath(); c.arc(0, -21, 5, 0, TAU); c.stroke();
				c.fillStyle = METAL; c.beginPath(); c.moveTo(-5, -18); c.lineTo(5, -18); c.lineTo(13, -11); c.lineTo(-13, -11); c.fill();
				c.fillStyle = "rgba(120,130,140,.22)"; c.fillRect(-10, -11, 20, 24);
				c.strokeStyle = METAL; c.lineWidth = 2; c.strokeRect(-10, -11, 20, 24);
				c.fillStyle = METAL; c.fillRect(-13, 13, 26, 4);
				c.fillStyle = "#d9cdb6"; c.fillRect(-3, 4, 6, 9);
			});
			list.push({ x, y, p: rnd() * 50 });
		}
		function onHook(right, y) {
			const at = x => right ? W - x : x;
			lc.strokeStyle = METAL; lc.lineWidth = 3;
			lc.beginPath(); lc.moveTo(at(0), y - 34); lc.quadraticCurveTo(at(26), y - 38, at(30), y - 26); lc.stroke();
			add(at(30), y);
		}
		// From the lower left corner, up and all around
		const top = Math.min(200, H * .2), bottom = H - Math.min(230, H * .22), n = Math.max(2, Math.round((bottom - top) / 213) + 1);
		const m = Math.max(2, Math.round(W / 154)), gap = W / m, height = i => top + i * (bottom - top) / (n - 1);
		for (let i = n - 1; i >= 0; i--) onHook(false, height(i));
		lc.strokeStyle = "#4a3f34"; lc.lineWidth = 2;
		for (let i = 0; i < m; i++) { lc.beginPath(); lc.moveTo(i * gap, 6); lc.quadraticCurveTo((i + .5) * gap, 16, (i + 1) * gap, 6); lc.stroke(); }
		for (let i = 0; i < m; i++) add((i + .5) * gap, 37);
		for (let i = 0; i < n; i++) onHook(true, height(i));
		for (let i = m - 1; i >= 0; i--) add((i + .5) * gap, H - 20);
		return { fps: 15, draw(c, t, { progress }) {
			const base = c.globalAlpha;
			for (const [i, l] of list.entries()) {
				const turn = i / list.length * .36, on = smooth(turn, turn + .03, progress - .01) * (1 - smooth(turn + .6, turn + .63, progress));
				if (on <= 0) continue;
				const u = t + l.p, fl = .84 + .08 * Math.sin(u * 4.7) + .05 * Math.sin(u * 7.9) + .03 * Math.sin(u * 12.1);
				c.globalAlpha = base * on * fl; c.drawImage(glow, l.x - 74, l.y - 74);
				c.globalAlpha = base * on * .5; c.fillStyle = "#ffb050"; c.fillRect(l.x - 9, l.y - 10, 18, 22);
				c.globalAlpha = base * on;
				placed(c, l.x, l.y + 4, .1 * Math.sin(u * 1.6), c => {
					for (const [w, h, col] of [[5, 13 * fl, "#ff9a2e"], [3, 9 * fl, "#fff0b8"]]) {
						c.fillStyle = col; c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(w, -h * .4, w, 0, 0, 0); c.bezierCurveTo(-w, 0, -w, -h * .4, 0, -h); c.fill();
					}
				});
			}
			c.globalAlpha = base;
		} };
	}

	/* ---------- Starry night: twinkling stars, a shooting star now and then, and the moon as it is tonight ----------
	   moon: 0 = new, 0.5 = full. south: seen from the southern half of the world, where it is the other way around */
	function makeStars() {
		const lc = still, rnd = seeded(2300), big = [], tints = ["255,255,255", "200,218,255", "255,232,205"];
		edgeHaze("38,52,120", .42, [60, 60, 60]);
		const mx = W - 62, my = 62, R = 30, free = p => Math.hypot(p.x - mx, p.y - my) > R + 12;
		for (let i = Math.round(PERIM * .15); i > 0; i--) {
			const p = along(rnd() * PERIM, 2 + 72 * Math.pow(rnd(), 1.7));
			if (free(p)) { lc.fillStyle = `rgba(${tints[i % 3]},${.2 + rnd() * .5})`; lc.beginPath(); lc.arc(p.x, p.y, .5 + rnd() * .8, 0, TAU); lc.fill(); }
		}
		for (let i = Math.round(PERIM / 50); i > 0; i--) {
			const p = along(rnd() * PERIM, 5 + 58 * rnd());
			if (free(p)) big.push({ x: p.x, y: p.y, r: 1.1 + rnd() * 1.2, p: rnd() * TAU, v: .4 + rnd() * .9, col: `rgb(${tints[i % 3]})` });
		}
		const halo = glowSprite("190,205,245", 48), EVERY = 9;		// seconds between shooting stars
		return { fps: 15, draw(c, t, { moon, south }) {
			const base = c.globalAlpha;
			for (const s of big) {
				const a = .35 + .65 * Math.pow(.5 + .5 * Math.sin(t * s.v + s.p), 2);
				c.fillStyle = s.col;
				c.globalAlpha = base * a; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill();
				if (s.r > 2) { c.globalAlpha = base * a * .5; c.fillRect(s.x - 7, s.y - .4, 14, .8); c.fillRect(s.x - .4, s.y - 7, .8, 14); }
			}
			const u = (t % EVERY) / 1.1;
			if (u < 1) {		// down one of the sides, and slightly inwards
				const pick = seeded(Math.floor(t / EVERY) * 7919 % 1000003 + 13); pick();
				const left = pick() < .5, run = Math.min(420, H * .35), dir = left ? 1 : -1;
				const x = (left ? 14 : W - 14) + dir * 44 * u, y = 140 + pick() * (H - run - 200) + run * u, tx = x - dir * 14, ty = y - run * .32;
				const g = c.createLinearGradient(tx, ty, x, y);
				g.addColorStop(0, "rgba(200,220,255,0)"); g.addColorStop(1, "rgba(255,255,255,.95)");
				c.globalAlpha = base * Math.sin(u * Math.PI); c.strokeStyle = g; c.lineWidth = 2.4; c.lineCap = "round";
				c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke();
			}
			// The lit part lies between the round side and an ellipse that moves across the disc
			const lit = (1 - Math.cos(TAU * moon)) / 2, side = (moon < .5) === !south ? 1 : -1, inner = side * Math.cos(TAU * moon);
			c.globalAlpha = base * (.25 + .75 * lit); c.drawImage(halo, mx - 48, my - 48);
			c.globalAlpha = base;
			c.fillStyle = "#1a1e2a"; c.beginPath(); c.arc(mx, my, R, 0, TAU); c.fill();
			c.save(); c.beginPath();
			for (let i = 0; i <= 40; i++) c.lineTo(mx + side * Math.sin(i / 40 * Math.PI) * R, my - Math.cos(i / 40 * Math.PI) * R);
			for (let i = 40; i >= 0; i--) c.lineTo(mx + inner * Math.sin(i / 40 * Math.PI) * R, my - Math.cos(i / 40 * Math.PI) * R);
			c.closePath(); c.fillStyle = "#e9e6d8"; c.fill(); c.clip();
			c.fillStyle = "rgba(120,122,130,.38)";
			for (const [x, y, r] of [[-9, -9, 9], [4, -13, 6], [10, -4, 5], [-13, 6, 6], [3, 13, 4], [-3, 2, 4]]) { c.beginPath(); c.arc(mx + x, my + y, r, 0, TAU); c.fill(); }
			c.restore();
		} };
	}

	/* ---------- Weather glow, from purple when it is freezing to red when it is hot ---------- */
	const TEMPS = [[-25, "#d07dff"], [-15, "#947dff"], [-8, "#5490ff"], [0, "#33c6ff"], [5, "#2ee6b8"], [10, "#5fe35f"], [15, "#c3ec3f"], [20, "#ffe033"], [25, "#ffad2e"], [30, "#ff6a3d"], [36, "#ff3d6e"]];
	function tempColour(v) {
		const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
		v = clamp(v, TEMPS[0][0], TEMPS[TEMPS.length - 1][0]);
		const i = Math.max(1, TEMPS.findIndex(([d]) => d >= v)), [t0, c0] = TEMPS[i - 1], [t1, c1] = TEMPS[i];
		const a = rgb(c0), b = rgb(c1), k = (v - t0) / (t1 - t0);
		return a.map((x, j) => Math.round(x + (b[j] - x) * k));
	}
	function makeWeatherGlow() {
		const S = 6, w = Math.ceil(W / S), h = Math.ceil(H / S), small = newCanvas(w, h), sc = small.getContext("2d");
		let shown = null;
		return { fps: 8, draw(c, t, { temperature }) {
			if (temperature !== null && temperature !== shown) {
				shown = temperature;
				const img = sc.createImageData(w, h), [r, g, b] = tempColour(shown);
				for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
					const px = (x + .5) * S, py = (y + .5) * S, d = Math.max(0, Math.min(px, py, W - px, H - py)), i = (y * w + x) * 4;
					img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
					img.data[i + 3] = 255 * .85 * Math.exp(-Math.pow(d / 22, 1.2));
				}
				sc.putImageData(img, 0, 0);
				still.clearRect(0, 0, W, H);
				still.imageSmoothingQuality = "high";
				still.drawImage(small, 0, 0, w * S, h * S);
			}
			still.canvas.style.opacity = .82 + .18 * Math.sin(t * .6);		// slow breathing
		} };
	}

	const makers = {
		aurora: makeAurora,
		frost: () => makeFrost(options.frost),
		railway: makeRailway,
		// Red, yellow, green, blue, orange, purple: the colours of MMM-OverlayEffects
		xmas: () => makeLights(["255,59,48", "255,204,0", "52,199,89", "10,132,255", "255,149,0", "191,90,242"], { speed: .9, low: .45 }),
		lights: () => makeLights(["255,190,95"]),
		garland: makeGarland,
		candles: makeCandles,
		valentine: makeValentine,
		clover: makeClover,
		midsummer: makeMidsummer,
		autumn: makeAutumn,
		halloween: makeHalloween,
		spiderweb: () => makeSpiderweb(options.spiderweb),
		blossom: () => makeBlossom(options.blossom),
		fireflies: makeFireflies,
		newyear: makeNewYear,
		sunrise: () => makeSun(true),
		dew: makeDew,
		sunset: () => makeSun(false),
		lanterns: makeLanterns,
		stars: makeStars,
		weather: makeWeatherGlow
	};
	return makers[name]();
}
