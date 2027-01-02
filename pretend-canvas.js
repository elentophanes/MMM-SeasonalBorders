/* A pretend page with a pretend canvas, to test the drawing code without a browser. The mirror doesn't use this file.

   It draws nothing, but looks at everything that is asked of it, and is stricter than a browser. A browser silently skips a
   line to "NaN" or a colour it can't read, and here that is an error. So it finds mistakes in the numbers, the colours and
   the names, but it can't tell whether the picture looks right. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const number = "\\s*[-+]?(\\d+\\.?\\d*|\\.\\d+)(e[-+]?\\d+)?\\s*";
const colour = new RegExp(`^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\\(${number},${number},${number}(,${number})?\\)|hsla?\\(${number},${number}%\\s*,${number}%\\s*(,${number})?\\))$`, "i");
const fail = (text) => { throw new Error(`canvas: ${text}`); };
const numbers = (name, values, count) => {
	if (values.length < count) fail(`${name}() needs ${count} numbers, and got ${values.length}`);
	for (const value of values) if (typeof value !== "boolean" && !Number.isFinite(value)) fail(`${name}(${values.join(", ")})`);
};
const checkColour = (name, value) => typeof value === "string" && colour.test(value) || fail(`${name} with the colour ${value}`);

class Gradient {
	addColorStop (at, value) {
		if (!(at >= 0 && at <= 1)) fail(`addColorStop() at ${at}`);
		checkColour("addColorStop()", value);
	}
}

class Path2D {
	constructor (text) {
		if (!(/^[Mm][-\d.\s,a-z]+$/i).test(text) || text.includes("NaN")) fail(`Path2D(${text})`);
	}
}

const oneOf = (...values) => (value) => values.includes(value);
const properties = {	// the value at the start, and what is allowed
	fillStyle: ["#000", (value) => value instanceof Gradient || checkColour("fillStyle", value)],
	strokeStyle: ["#000", (value) => value instanceof Gradient || checkColour("strokeStyle", value)],
	lineWidth: [1, (value) => Number.isFinite(value) && value > 0],
	lineCap: ["butt", oneOf("butt", "round", "square")],
	lineJoin: ["miter", oneOf("miter", "round", "bevel")],
	globalAlpha: [1, (value) => value >= 0 && value <= 1],
	globalCompositeOperation: ["source-over", oneOf("source-over", "source-atop", "destination-over", "destination-out", "destination-in", "lighter", "multiply", "screen")],
	font: ["10px sans-serif", (value) => (/^(\d+\.?\d*|\.\d+)px \S/).test(value) && parseFloat(value) > 0],
	textAlign: ["start", oneOf("start", "end", "left", "right", "center")],
	textBaseline: ["alphabetic", oneOf("top", "hanging", "middle", "alphabetic", "ideographic", "bottom")],
	imageSmoothingQuality: ["low", oneOf("low", "medium", "high")]
};

class Context {
	constructor (canvas) {
		Object.assign(this, { canvas, painted: 0, wiped: 0, mayCopyNothing: false });
		this.reset();
	}

	// As in a browser, where a new size of the canvas also takes away the scale, the clipping and the colours. The counters go on
	reset () {
		Object.assign(this, { isClipped: false, saved: [], matrix: [1, 0, 0, 1, 0, 0] });
		for (const [name, [value]] of Object.entries(properties)) this[name] = value;
	}

	// What has to be the same again after a picture, or the next one goes wrong
	settings () {
		return { saved: this.saved.length, matrix: this.matrix.map((value) => Math.round(value * 1e6) / 1e6 + 0), globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation };
	}

	save () {
		this.saved.push(Object.fromEntries([...Object.keys(properties), "matrix", "isClipped"].map((name) => [name, this[name]])));
	}

	restore () {
		Object.assign(this, this.saved.pop() ?? fail("restore() without save()"));
	}

	change (a, b, c, d, e, f) {
		const [A, B, C, D, E, F] = this.matrix;
		this.matrix = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
	}

	translate (...values) { numbers("translate", values, 2); this.change(1, 0, 0, 1, ...values); }
	scale (...values) { numbers("scale", values, 2); this.change(values[0], 0, 0, values[1], 0, 0); }
	rotate (...values) { numbers("rotate", values, 1); const s = Math.sin(values[0]), c = Math.cos(values[0]); this.change(c, s, -s, c, 0, 0); }
	setTransform (...values) { numbers("setTransform", values, 6); this.matrix = values; }
	beginPath () {}
	closePath () {}

	pathOrRule (name, values) {
		for (const value of values) if (!(value instanceof Path2D) && !["evenodd", "nonzero"].includes(value)) fail(`${name}(${value})`);
	}

	fill (...values) { this.pathOrRule("fill", values); this.painted++; }
	clip (...values) { this.pathOrRule("clip", values); this.isClipped = true; }
	stroke (...values) { this.pathOrRule("stroke", values); this.painted++; }

	createLinearGradient (...values) { numbers("createLinearGradient", values, 4); return new Gradient(); }
	createRadialGradient (...values) {
		numbers("createRadialGradient", values, 6);
		if (values[2] < 0 || values[5] < 0) fail(`createRadialGradient() with a radius below 0: ${values.join(", ")}`);
		return new Gradient();
	}

	createImageData (width, height) {
		if (!(width >= 1 && height >= 1)) fail(`createImageData(${width}, ${height})`);
		return { width, height, data: new Float64Array(Math.floor(width) * Math.floor(height) * 4) };	// a browser has whole numbers from 0 to 255 here, and changes anything else without a word
	}

	putImageData (image, ...values) {
		numbers("putImageData", values, 2);
		if (!image.data.every((value) => value >= 0 && value <= 255.01)) fail("putImageData() with something that isn't a number from 0 to 255");
		this.painted++;
	}

	// Does this clearRect() reach every corner of the canvas? A pixel of slack, for the rounding of the size
	wipesAll (x, y, width, height) {
		const [a, b, c, d, e, f] = this.matrix;
		return !this.isClipped && b === 0 && c === 0 && a * x + e <= 0 && d * y + f <= 0 && a * (x + width) + e >= this.canvas.width - 1 && d * (y + height) + f >= this.canvas.height - 1;
	}

	measureText (value) { return { width: String(value).length * parseFloat(this.font) / 2 }; }	// about right for letters
	fillText (value, ...values) {
		if (typeof value !== "string" || !value) fail(`fillText(${value})`);
		numbers("fillText", values, 2);
		this.painted++;
	}

	drawImage (image, ...values) {
		numbers("drawImage", values, 2);
		if (![2, 4, 8].includes(values.length)) fail(`drawImage() with ${values.length} numbers`);
		if (image?.naturalWidth > 0 && image.naturalHeight > 0) {	// a picture from a file, which the test makes up
			this.painted++;
			return;
		}
		if (!image?.getContext) fail(`drawImage(${image})`);
		if (!(image.width >= 1 && image.height >= 1)) fail(`drawImage() of a canvas without a size, ${image.width} x ${image.height}`);
		if (!this.mayCopyNothing && !image.getContext("2d").painted) fail("drawImage() of a canvas on which nothing is drawn");
		this.painted++;
	}
}

// The functions that only take numbers: how many, and which of them can't be below 0
const simple = { moveTo: [2], lineTo: [2], quadraticCurveTo: [4], bezierCurveTo: [6], rect: [4], clearRect: [4], arc: [5, 2], ellipse: [7, 2, 3], roundRect: [5, 4], fillRect: [4], strokeRect: [4] };
for (const [name, [count, ...radii]] of Object.entries(simple)) {
	Context.prototype[name] = function (...values) {
		numbers(name, values, count);
		for (const i of radii) if (values[i] < 0) fail(`${name}() with a radius below 0: ${values.join(", ")}`);
		if (name === "fillRect" || name === "strokeRect") this.painted++;
		if (name === "clearRect" && this.wipesAll(...values)) this.wiped++;
	};
}

const watch = {
	set (context, name, value) {
		if (!(name in context)) fail(`there is no "${name}"`);
		if (properties[name] && !properties[name][1](value)) fail(`${name} = ${value}`);
		context[name] = value;
		return true;
	}
};

const text = { set (style, name, value) { style[name] = String(value); return true; } };	// as in a browser: opacity 1 becomes "1"

// The few things of a page that the module uses. All canvases are remembered in the list
function element (tag, list) {
	const it = {
		tag, style: new Proxy({}, text), children: [], className: "", textContent: "", classList: { toggle () {} },
		append (...items) { for (const item of items) { item.remove(); item.parent = it; it.children.push(item); } },
		remove () { if (it.parent) it.parent.children = it.parent.children.filter((child) => child !== it); it.parent = null; },
		replaceChildren () { for (const child of [...it.children]) child.remove(); },
		querySelector: (name) => it.children.find((child) => `.${child.className}` === name) ?? null,
		get lastChild () { return it.children.at(-1); }
	};
	if (tag !== "canvas") return it;
	let context = null;
	list.push(it);
	const size = { width: 300, height: 150 };
	for (const name of Object.keys(size)) Object.defineProperty(it, name, { enumerable: true, get: () => size[name], set (value) {
		size[name] = value;
		context?.reset();
	} });
	return Object.assign(it, { getContext (kind) {
		if (kind !== "2d") fail(`getContext("${kind}")`);
		return context ??= new Proxy(new Context(it), watch);
	} });
}

/* Load these files in a new page, in this order, as the browser does. Returns { get, canvases }.
   get("name") is a function or constant of the files. "extra" are more things that the page has */
function openPage (files, extra = {}) {
	const canvases = [];
	let time = 0, seed = 1;
	const page = vm.createContext({
		Path2D,
		document: { createElement: (tag) => element(tag, canvases), body: element("body", canvases) },
		performance: { now: () => time += 0.05 },	// moves on with every look, for the code that stops after some time
		random: () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; },	// the same in every run
		...extra
	});
	vm.runInContext("Math.random = random;", page);
	for (const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname, file), "utf8"), page, { filename: file });
	return { get: (name) => vm.runInContext(name, page), canvases };
}

module.exports = { openPage };
