// Convierte una animación exportada como HTML (un <svg> más un objeto
// `const DATA = {...}` con los keyframes de cada trazo, como
// animaciones/main-menu-loop.html) a un Lottie JSON que se ve igual.
//
// Uso:
//   node scripts/svg-animado-a-lottie.mjs <entrada.html> <salida.json> [--fps 30]
// Ejemplo:
//   node scripts/svg-animado-a-lottie.mjs animaciones/main-menu-loop.html public/animaciones/menu/main-menu-loop.json
//
// Qué entiende:
//   - <path> con fill (color o degradado lineal/radial), fill-rule, stroke,
//     stroke-width, stroke-linecap, stroke-linejoin, stroke-miterlimit y opacidades;
//   - <g> sin atributos (se aplanan) y <g mask="url(#...)">: la máscara se vuelve
//     máscara de capa (formas blancas suman, negras restan);
//   - <g clip-path="url(#...)">: el recorte se vuelve máscara de capa (regla nonzero);
//   - <g id="...">: va en su propia capa, con ese id como nombre;
//   - DATA.els: trazos que cambian de forma (tpl = comandos M/L/C/Z, kf = tiempos
//     en segundos, v = números de cada keyframe, e = curva de cada tramo,
//     tr = desplazamiento de DATA.eyes que se suma a todo el trazo; DATA.eyes
//     puede tener pistas con nombre o una sola pista { kf, v });
//   - DATA.els[].vis: opacidad { kf, v } de 0 a 1 (piezas que aparecen o desaparecen);
//   - DATA.ease: curvas cubic-bezier con nombre (null = lineal; sin "e", todo lineal).
// Lo que no entiende (transform, <rect>, <circle>, arcos...) lo avisa al final.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const fpsIndex = args.indexOf("--fps");
const FPS = fpsIndex >= 0 ? Number(args[fpsIndex + 1]) : 30;
const [input, output] = args.filter(
	(arg, index) => !arg.startsWith("--") && (fpsIndex < 0 || index !== fpsIndex + 1),
);
if (!input || !output || !Number.isFinite(FPS)) {
	console.error("Uso: node scripts/svg-animado-a-lottie.mjs <entrada.html> <salida.json> [--fps 30]");
	process.exit(1);
}

const html = readFileSync(input, "utf8");
const warnings = new Set();
const warn = (message) => warnings.add(message);
const r2 = (n) => Math.round(n * 100) / 100;

// ── Datos de animación ──────────────────────────────────────────────────────
const dataMatch = html.match(/const DATA = (\{.*?\});\s*\n/s);
const DATA = dataMatch ? JSON.parse(dataMatch[1]) : { dur: 0, ease: {}, eyes: {}, els: [] };
if (!dataMatch) warn("No encontré `const DATA = {...}`: la animación saldrá quieta.");
const ANIMATED = new Map((DATA.els ?? []).map((el) => [el.id, el]));
const DURATION = Number(DATA.dur) || 1;
const OP = r2(DURATION * FPS);
const frame = (seconds) => r2(seconds * FPS);

function easing(name) {
	const p = name ? DATA.ease?.[name] : null;
	if (name && !(name in (DATA.ease ?? {}))) warn(`Curva "${name}" desconocida: se usa lineal.`);
	if (!p) return { o: { x: 0, y: 0 }, i: { x: 1, y: 1 } };
	return { o: { x: p[0], y: p[1] }, i: { x: p[2], y: p[3] } };
}

// ── SVG ─────────────────────────────────────────────────────────────────────
const svgStart = html.indexOf("<svg");
const svgEnd = html.indexOf("</svg>");
if (svgStart < 0 || svgEnd < 0) {
	console.error("No encontré un <svg> en la entrada.");
	process.exit(1);
}

function parseAttrs(text) {
	const attrs = {};
	for (const match of text.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[match[1]] = match[2];
	return attrs;
}

function parseSvg(text) {
	const root = { tag: "#root", attrs: {}, children: [] };
	const stack = [root];
	for (const match of text.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
		const [, closing, tag, attrText, selfClosing] = match;
		if (closing) {
			stack.pop();
			continue;
		}
		const node = { tag, attrs: parseAttrs(attrText), children: [] };
		stack.at(-1).children.push(node);
		if (!selfClosing) stack.push(node);
	}
	return root.children[0];
}

const svg = parseSvg(html.slice(svgStart, svgEnd + 6));
const [vbX, vbY, W, H] = (svg.attrs.viewBox ?? "0 0 1920 1080").split(/[\s,]+/).map(Number);
if (vbX || vbY) warn("El viewBox no empieza en 0 0: el resultado puede quedar desplazado.");

const byId = new Map();
(function index(node) {
	if (node.attrs.id) byId.set(node.attrs.id, node);
	node.children.forEach(index);
})(svg);

// ── Colores y degradados ────────────────────────────────────────────────────
const NAMED = { white: "#ffffff", black: "#000000", red: "#ff0000", blue: "#0000ff", transparent: "#0000" };
function parseColor(value) {
	if (!value || value === "none") return null;
	let text = NAMED[value.trim().toLowerCase()] ?? value.trim();
	const rgb = text.match(/^rgba?\(([^)]+)\)$/i);
	if (rgb) {
		const [r, g, b, a = 1] = rgb[1].split(",").map((part) => parseFloat(part));
		return [r / 255, g / 255, b / 255, a];
	}
	if (/^#[0-9a-f]{3,4}$/i.test(text)) text = `#${[...text.slice(1)].map((c) => c + c).join("")}`;
	if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(text)) {
		const n = (i) => parseInt(text.slice(i, i + 2), 16) / 255;
		return [n(1), n(3), n(5), text.length === 9 ? n(7) : 1];
	}
	warn(`Color "${value}" no reconocido: se usa negro.`);
	return [0, 0, 0, 1];
}
const round4 = (color) => color.map((c) => Math.round(c * 10000) / 10000);

function gradient(id) {
	const node = byId.get(id);
	if (!node || !/Gradient$/.test(node.tag)) {
		warn(`Degradado "${id}" no encontrado.`);
		return null;
	}
	if (node.attrs.gradientUnits !== "userSpaceOnUse") {
		warn(`Degradado "${id}" sin gradientUnits="userSpaceOnUse": las coordenadas pueden no coincidir.`);
	}
	if (node.attrs.gradientTransform) warn(`Degradado "${id}" con gradientTransform: se ignora.`);
	const stops = node.children
		.filter((child) => child.tag === "stop")
		.map((stop) => {
			const offset = stop.attrs.offset ?? "0";
			const color = parseColor(stop.attrs["stop-color"] ?? "#000000");
			const opacity = Number(stop.attrs["stop-opacity"] ?? 1) * color[3];
			return { offset: offset.endsWith("%") ? parseFloat(offset) / 100 : Number(offset), color, opacity };
		});
	const colors = stops.flatMap((stop) => [stop.offset, ...round4(stop.color.slice(0, 3))]);
	const alphas = stops.some((stop) => stop.opacity < 1)
		? stops.flatMap((stop) => [stop.offset, stop.opacity])
		: [];
	const num = (name, fallback) => Number(node.attrs[name] ?? fallback);
	if (node.tag === "radialGradient") {
		const cx = num("cx", 0);
		const cy = num("cy", 0);
		return {
			t: 2,
			s: [cx, cy],
			e: [cx + num("r", 0), cy],
			g: { p: stops.length, k: { a: 0, k: [...colors, ...alphas] } },
		};
	}
	return {
		t: 1,
		s: [num("x1", 0), num("y1", 0)],
		e: [num("x2", 1), num("y2", 0)],
		g: { p: stops.length, k: { a: 0, k: [...colors, ...alphas] } },
	};
}

// ── Trazos ──────────────────────────────────────────────────────────────────
// Un "d" fijo -> comandos M/L/C/Z absolutos y sus números (como DATA.els).
function parseD(d) {
	const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
	let tpl = "";
	const nums = [];
	let i = 0;
	let cmd = "";
	let x = 0;
	let y = 0;
	let startX = 0;
	let startY = 0;
	let lastC2 = null;
	const next = () => Number(tokens[i++]);
	while (i < tokens.length) {
		if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
		const rel = cmd === cmd.toLowerCase();
		const ox = rel ? x : 0;
		const oy = rel ? y : 0;
		switch (cmd.toUpperCase()) {
			case "M":
				x = ox + next();
				y = oy + next();
				startX = x;
				startY = y;
				tpl += "M";
				nums.push(x, y);
				cmd = rel ? "l" : "L"; // pares siguientes = líneas
				lastC2 = null;
				break;
			case "L":
				x = ox + next();
				y = oy + next();
				tpl += "L";
				nums.push(x, y);
				lastC2 = null;
				break;
			case "H":
				x = ox + next();
				tpl += "L";
				nums.push(x, y);
				lastC2 = null;
				break;
			case "V":
				y = oy + next();
				tpl += "L";
				nums.push(x, y);
				lastC2 = null;
				break;
			case "C": {
				const c1 = [ox + next(), oy + next()];
				const c2 = [ox + next(), oy + next()];
				x = ox + next();
				y = oy + next();
				tpl += "C";
				nums.push(...c1, ...c2, x, y);
				lastC2 = c2;
				break;
			}
			case "S": {
				const c1 = lastC2 ? [2 * x - lastC2[0], 2 * y - lastC2[1]] : [x, y];
				const c2 = [ox + next(), oy + next()];
				x = ox + next();
				y = oy + next();
				tpl += "C";
				nums.push(...c1, ...c2, x, y);
				lastC2 = c2;
				break;
			}
			case "Q": {
				const q = [ox + next(), oy + next()];
				const end = [ox + next(), oy + next()];
				tpl += "C";
				nums.push(
					x + (2 / 3) * (q[0] - x),
					y + (2 / 3) * (q[1] - y),
					end[0] + (2 / 3) * (q[0] - end[0]),
					end[1] + (2 / 3) * (q[1] - end[1]),
					...end,
				);
				[x, y] = end;
				lastC2 = null;
				break;
			}
			case "Z":
				tpl += "Z";
				x = startX;
				y = startY;
				lastC2 = null;
				break;
			default:
				warn(`Comando de trazo "${cmd}" no soportado: se omite el resto de ese trazo.`);
				return { tpl, nums };
		}
	}
	return { tpl, nums };
}

// Comandos + números -> subtrazos de Lottie (vértices con tangentes relativas).
function subpaths(tpl, nums) {
	const subs = [];
	let current = null;
	let k = 0;
	const point = () => {
		const p = [nums[k], nums[k + 1]];
		k += 2;
		return p;
	};
	for (const c of tpl) {
		if (c === "M") {
			current = { c: false, v: [point()], i: [[0, 0]], o: [[0, 0]] };
			subs.push(current);
		} else if (c === "L") {
			current.v.push(point());
			current.i.push([0, 0]);
			current.o.push([0, 0]);
		} else if (c === "C") {
			const c1 = point();
			const c2 = point();
			const p = point();
			const last = current.v.at(-1);
			current.o[current.o.length - 1] = [c1[0] - last[0], c1[1] - last[1]];
			current.v.push(p);
			current.i.push([c2[0] - p[0], c2[1] - p[1]]);
			current.o.push([0, 0]);
		} else if (c === "Z") {
			current.c = true;
		}
	}
	return subs;
}

// En un trazo cerrado que vuelve a su primer punto, ese último vértice sobra:
// su tangente de entrada pasa al primero. Solo si pasa en todos los keyframes,
// para que todos tengan los mismos vértices.
function mergeClosingPoints(frames) {
	frames[0].forEach((_, s) => {
		const same = frames.every((subs) => {
			const sp = subs[s];
			if (!sp.c || sp.v.length < 3) return false;
			const [a, b] = [sp.v[0], sp.v.at(-1)];
			return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
		});
		if (!same) return;
		for (const subs of frames) {
			const sp = subs[s];
			sp.i[0] = sp.i.at(-1);
			sp.v.pop();
			sp.i.pop();
			sp.o.pop();
		}
	});
}

const lottieShape = (sp) => ({
	c: sp.c,
	v: sp.v.map((p) => p.map(r2)),
	i: sp.i.map((p) => p.map(r2)),
	o: sp.o.map((p) => p.map(r2)),
});

// Forma de cada subtrazo de un <path>: fija o con keyframes.
function pathShapes(node) {
	const id = node.attrs.id;
	const el = id ? ANIMATED.get(id) : null;
	if (!el) {
		const { tpl, nums } = parseD(node.attrs.d ?? "");
		const frames = [subpaths(tpl, nums)];
		mergeClosingPoints(frames);
		return frames[0].map((sp) => ({ a: 0, k: lottieShape(sp) }));
	}
	const frames = el.v.map((nums) => subpaths(el.tpl, nums));
	mergeClosingPoints(frames);
	return frames[0].map((_, s) => {
		const shapes = frames.map((subs) => lottieShape(subs[s]));
		const first = JSON.stringify(shapes[0]);
		if (shapes.every((shape) => JSON.stringify(shape) === first)) return { a: 0, k: shapes[0] };
		return {
			a: 1,
			k: el.kf.map((t, j) => ({
				t: frame(t),
				s: [shapes[j]],
				...(j < el.kf.length - 1 ? easing(el.e?.[j]) : {}),
			})),
		};
	});
}

// Desplazamiento de DATA.eyes. Dos formatos:
//   - varias pistas con nombre ({ nombre: { kf, v } }), con la curva "cara"
//     (main-menu-loop.html); cada trazo dice cuál usa en tr;
//   - una sola pista ({ kf, v }), lineal (redes-loop.html); tr es 1.
function eyeOffset(name) {
	if (Array.isArray(DATA.eyes?.kf)) {
		const track = DATA.eyes;
		return {
			a: 1,
			k: track.kf.map((t, j) => ({
				t: frame(t),
				s: track.v[j].map(r2),
				...(j < track.kf.length - 1 ? easing(null) : {}),
			})),
		};
	}
	const track = DATA.eyes?.[name];
	if (!track) {
		warn(`Desplazamiento "${name}" no encontrado.`);
		return { a: 0, k: [0, 0] };
	}
	return {
		a: 1,
		k: track.kf.map((t, j) => ({
			t: frame(t),
			s: track.v[j].map(r2),
			...(j < track.kf.length - 1 ? easing("cara") : {}),
		})),
	};
}

const still = (k) => ({ a: 0, k });
// opacity: un número (0 a 100) o una propiedad animada.
function groupTransform(position = still([0, 0]), opacity = 100) {
	return {
		ty: "tr",
		p: position,
		a: still([0, 0]),
		s: still([100, 100]),
		r: still(0),
		o: typeof opacity === "number" ? still(opacity) : opacity,
		sk: still(0),
		sa: still(0),
		nm: "Transformar",
	};
}

const LINECAP = { butt: 1, round: 2, square: 3 };
const LINEJOIN = { miter: 1, round: 2, bevel: 3 };

function paint(value, kind, attrs) {
	const opacity = Number(attrs[`${kind}-opacity`] ?? 1) * 100;
	const url = value?.match(/^url\(#([^)]+)\)$/);
	const base = { o: still(r2(opacity)), nm: kind === "fill" ? "Relleno" : "Trazo" };
	if (kind === "stroke") {
		Object.assign(base, {
			w: still(Number(attrs["stroke-width"] ?? 1)),
			lc: LINECAP[attrs["stroke-linecap"]] ?? 1,
			lj: LINEJOIN[attrs["stroke-linejoin"]] ?? 1,
			ml: Number(attrs["stroke-miterlimit"] ?? 4),
		});
	}
	if (url) {
		const grad = gradient(url[1]);
		if (!grad) return null;
		return {
			ty: kind === "fill" ? "gf" : "gs",
			...base,
			...(kind === "fill" ? { r: attrs["fill-rule"] === "evenodd" ? 2 : 1 } : {}),
			t: grad.t,
			s: still(grad.s),
			e: still(grad.e),
			g: grad.g,
			...(grad.t === 2 ? { h: still(0), a: still(0) } : {}),
		};
	}
	const color = parseColor(value);
	if (!color) return null;
	if (color[3] < 1) base.o = still(r2(opacity * color[3]));
	return {
		ty: kind === "fill" ? "fl" : "st",
		...base,
		c: still(round4(color)),
		...(kind === "fill" ? { r: attrs["fill-rule"] === "evenodd" ? 2 : 1 } : {}),
	};
}

// Opacidad de un trazo: fija, o con DATA.els[].vis = { kf, v } (piezas que
// aparecen o desaparecen con un desvanecido lineal; v va de 0 a 1).
function opacityOf(el, base) {
	const vis = el?.vis;
	if (!vis?.kf?.length) return base;
	return {
		a: 1,
		k: vis.kf.map((t, j) => ({
			t: frame(t),
			s: [r2(base * vis.v[j])],
			...(j < vis.kf.length - 1 ? easing(null) : {}),
		})),
	};
}

function pathGroup(node) {
	const { attrs } = node;
	if (attrs.transform) warn(`<path id="${attrs.id}"> tiene transform: se ignora.`);
	const el = attrs.id ? ANIMATED.get(attrs.id) : null;
	const shapes = pathShapes(node).map((ks, index) => ({ ty: "sh", nm: `trazo ${index + 1}`, ks }));
	// SVG pinta primero el relleno y luego el contorno; en Lottie va primero lo de arriba.
	const styles = [paint(attrs.stroke, "stroke", attrs), paint(attrs.fill ?? "#000000", "fill", attrs)];
	return {
		ty: "gr",
		nm: attrs.id ?? "trazo",
		it: [
			...shapes,
			...styles.filter(Boolean),
			groupTransform(el?.tr ? eyeOffset(el.tr) : undefined, opacityOf(el, r2(Number(attrs.opacity ?? 1) * 100))),
		],
	};
}

// Máscara de SVG (luminancia) -> máscaras de capa: blanco suma, negro resta.
function layerMasks(maskId) {
	const mask = byId.get(maskId);
	if (!mask) {
		warn(`Máscara "${maskId}" no encontrada.`);
		return [];
	}
	const props = [];
	(function collect(node) {
		for (const child of node.children) {
			if (child.tag === "g") collect(child);
			else if (child.tag === "path") {
				const el = child.attrs.id ? ANIMATED.get(child.attrs.id) : null;
				if (el?.tr) warn(`El trazo de máscara "${child.attrs.id}" sigue a un desplazamiento: se ignora el desplazamiento.`);
				const color = parseColor(child.attrs.fill ?? "#000000") ?? [0, 0, 0, 1];
				const light = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
				for (const pt of pathShapes(child)) {
					props.push({
						inv: false,
						mode: light >= 0.5 ? "a" : "s",
						pt,
						o: still(100),
						x: still(0),
						nm: child.attrs.id ?? "máscara",
					});
				}
			} else warn(`<${child.tag}> dentro de una máscara no se convierte.`);
		}
	})(mask);
	return props;
}

// clipPath -> máscaras de capa. Cada subtrazo suma si gira en el mismo sentido
// que el primero y resta si gira al revés (regla nonzero de SVG), en orden.
function signedArea(sp) {
	let area = 0;
	sp.v.forEach((p, k) => {
		const q = sp.v[(k + 1) % sp.v.length];
		area += p[0] * q[1] - q[0] * p[1];
	});
	return area / 2;
}
function clipMasks(clipId) {
	const clip = byId.get(clipId);
	if (!clip) {
		warn(`clipPath "${clipId}" no encontrado.`);
		return [];
	}
	const props = [];
	let firstSign = 0;
	(function collect(node) {
		for (const child of node.children) {
			if (child.tag === "g") collect(child);
			else if (child.tag === "path") {
				for (const pt of pathShapes(child)) {
					const shape = pt.a ? pt.k[0].s[0] : pt.k;
					const sign = Math.sign(signedArea(shape));
					if (!firstSign) firstSign = sign;
					props.push({
						inv: false,
						mode: sign === firstSign ? "a" : "s",
						pt,
						o: still(100),
						x: still(0),
						nm: child.attrs.id ?? "recorte",
					});
				}
			} else warn(`<${child.tag}> dentro de un clipPath no se convierte.`);
		}
	})(clip);
	return props;
}

// ── Capas ───────────────────────────────────────────────────────────────────
// Los trazos van en una capa de formas; cada <g mask> abre una capa aparte con
// sus máscaras. Todo en el orden del SVG (en Lottie, lo primero va arriba).
const layers = [];
let pending = [];
const layerTransform = (p = [0, 0, 0]) => ({
	o: still(100),
	r: still(0),
	p: still(p),
	a: still([0, 0, 0]),
	s: still([100, 100, 100]),
});
function pushLayer(items, masks, nm) {
	if (!items.length) return;
	layers.push({
		ddd: 0,
		ty: 4,
		nm,
		sr: 1,
		ks: layerTransform(),
		ao: 0,
		...(masks?.length ? { hasMask: true, masksProperties: masks } : {}),
		shapes: [...items].reverse(),
		ip: 0,
		op: OP,
		st: 0,
		bm: 0,
	});
}
function flush() {
	pushLayer(pending, null, `trazos ${layers.length + 1}`);
	pending = [];
}
// sink: lista donde van los trazos; null = la capa en curso (cambia con flush).
function walk(node, sink, insideMask) {
	for (const child of node.children) {
		const { tag, attrs } = child;
		if (["defs", "title", "desc", "metadata", "style"].includes(tag)) continue;
		if (tag === "g") {
			if (attrs.transform) warn("Hay <g> con transform: se ignora.");
			if (attrs.opacity) warn("Hay <g> con opacity: se ignora.");
			const mask = attrs.mask?.match(/^url\(#([^)]+)\)$/)?.[1];
			const clip = attrs["clip-path"]?.match(/^url\(#([^)]+)\)$/)?.[1];
			if ((mask || clip) && !insideMask) {
				flush();
				const items = [];
				walk(child, items, true);
				if (mask && clip) warn("Un <g> con mask y clip-path a la vez: se usa solo la máscara.");
				pushLayer(items, mask ? layerMasks(mask) : clipMasks(clip), mask ? `máscara ${mask}` : `recorte ${clip}`);
				continue;
			}
			if (mask || clip) warn("Máscara o recorte dentro de otro: se ignora el interior.");
			// Un grupo con id va en su propia capa con ese nombre (así se puede mover
			// o quitar aparte, como "carta" y "antebrazo" en las del Currículum).
			if (attrs.id && !insideMask && !sink) {
				flush();
				const items = [];
				walk(child, items, true);
				pushLayer(items, null, attrs.id);
				continue;
			}
			walk(child, sink, insideMask);
		} else if (tag === "path") {
			(sink ?? pending).push(pathGroup(child));
		} else {
			warn(`<${tag}> no se convierte (solo <path> y <g>).`);
		}
	}
}
walk(svg, null, false);
flush();

const missing = [...ANIMATED.keys()].filter((id) => !byId.has(id));
if (missing.length) warn(`DATA anima trazos que no están en el SVG: ${missing.join(", ")}.`);

const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
const lottie = {
	v: "5.7.4",
	fr: FPS,
	ip: 0,
	op: OP,
	w: W,
	h: H,
	nm: title || "animación",
	ddd: 0,
	assets: [],
	layers: layers.reverse().map((layer, index) => ({ ...layer, ind: index + 1 })),
	markers: [],
};

mkdirSync(dirname(output), { recursive: true });
const json = JSON.stringify(lottie);
writeFileSync(output, json);
const paths = [...byId.values()].filter((node) => node.tag === "path").length;
console.log(
	`Listo: ${output} (${(json.length / 1024).toFixed(0)} KB) · ${W}×${H} · ${DURATION} s a ${FPS} fps · ` +
		`${paths} trazos (${ANIMATED.size} animados) · ${layers.length} capas`,
);
for (const message of warnings) console.warn(`Aviso: ${message}`);
