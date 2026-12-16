#!/usr/bin/env node
// Convierte un diseño fijo de VectorCraft (.vectorcraft) en un JSON de capas
// que la página dibuja como SVG (por ejemplo, src/data/diseno-sobre-mi.json).
//
//   node scripts/vectorcraft-a-json.mjs <entrada.vectorcraft> <salida.json> [--sangrado 1200]
//
// - Respeta el orden de capas y grupos (la primera capa del archivo es la de
//   hasta abajo). Las capas ocultas (como "ref") no se exportan.
// - Rellenos y trazos lisos o con degradado lineal/radial, opacidad, colores
//   RGB y grises. Los puntos medios de los degradados se aproximan con una
//   parada extra.
// - Sangrado: las orillas de las figuras que tocan el borde de la mesa de
//   trabajo se prolongan hacia afuera (siguiendo la inclinación de la figura
//   cuando se puede) para que la página no muestre cortes en ventanas que no
//   son 16:9.
// - Cada figura sin curvas guarda además sus "puntos", para que la página pueda
//   medirla (la etiqueta de Sobre mí, por ejemplo).
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const bleedIndex = args.indexOf("--sangrado");
const BLEED = bleedIndex >= 0 ? Number(args[bleedIndex + 1]) : 1200;
const [input, output] = args.filter((_, index) => bleedIndex < 0 || (index !== bleedIndex && index !== bleedIndex + 1));

if (!input || !output || !Number.isFinite(BLEED)) {
	console.error("Uso: node scripts/vectorcraft-a-json.mjs <entrada.vectorcraft> <salida.json> [--sangrado 1200]");
	process.exit(1);
}

const warnings = new Set();
const round = (value) => Math.round(value * 100) / 100;

// ── Lectura: JSON seguido de los binarios (imágenes y PDF incrustados) ──
function readVectorcraft(file) {
	const buffer = fs.readFileSync(file);
	const marker = Buffer.from("\n\u0000VCBLOBS\u0000", "latin1");
	const end = buffer.indexOf(marker);
	const json = JSON.parse(buffer.subarray(0, end >= 0 ? end : buffer.length).toString("utf8"));
	if (json.format !== "vectorcraft" || !json.document) throw new Error("no es un archivo .vectorcraft");
	return json.document;
}

// ── Colores ──
function hex(color) {
	if (!color) return "#000000";
	let r, g, b;
	if (color.model === "gray") {
		// k es la cantidad de tinta: 0 = blanco, 1 = negro.
		r = g = b = 1 - (color.k ?? 0);
	} else if (color.model === "rgb") {
		({ r, g, b } = color);
	} else {
		warnings.add(`modelo de color "${color.model}" no soportado: se usa negro`);
		r = g = b = 0;
	}
	const channel = (value) =>
		Math.round(Math.min(1, Math.max(0, value)) * 255)
			.toString(16)
			.padStart(2, "0");
	return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mix(a, b, t) {
	const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
	const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
	return `#${pa.map((value, i) => Math.round(value + (pb[i] - value) * t).toString(16).padStart(2, "0")).join("")}`;
}

const gradients = [];
function paint(paintSpec) {
	if (!paintSpec || paintSpec.type === "none") return null;
	if (paintSpec.type === "solid") return hex(paintSpec.color);
	if (paintSpec.type !== "gradient") {
		warnings.add(`pintura "${paintSpec.type}" no soportada`);
		return null;
	}
	const { gradient, geom } = paintSpec;
	const stops = [];
	gradient.stops.forEach((stop, index) => {
		const color = hex(stop.color);
		const opacity = stop.opacity ?? 1;
		stops.push({ offset: round(stop.offset), color, opacity: round(opacity) });
		const next = gradient.stops[index + 1];
		// Punto medio distinto de 0.5: parada extra con la mezcla al 50 %.
		if (next && Math.abs((stop.midpoint ?? 0.5) - 0.5) > 0.01) {
			stops.push({
				offset: round(stop.offset + (next.offset - stop.offset) * stop.midpoint),
				color: mix(color, hex(next.color), 0.5),
				opacity: round((opacity + (next.opacity ?? 1)) / 2),
			});
		}
	});
	const id = `g${gradients.length + 1}`;
	if (gradient.kind === "Radial") {
		const radius = Math.hypot(geom.end.x - geom.start.x, geom.end.y - geom.start.y);
		gradients.push({ id, tipo: "radial", cx: round(geom.start.x), cy: round(geom.start.y), r: round(radius), paradas: stops });
	} else {
		gradients.push({
			id,
			tipo: "lineal",
			x1: round(geom.start.x),
			y1: round(geom.start.y),
			x2: round(geom.end.x),
			y2: round(geom.end.y),
			paradas: stops,
		});
	}
	return `url(#${id})`;
}

// ── Sangrado ──
function makeBleed(rect) {
	const EPS = 1;
	const sides = [
		{ name: "izquierda", on: (p) => Math.abs(p[0] - rect.x0) < EPS, n: [-1, 0] },
		{ name: "derecha", on: (p) => Math.abs(p[0] - rect.x1) < EPS, n: [1, 0] },
		{ name: "arriba", on: (p) => Math.abs(p[1] - rect.y0) < EPS, n: [0, -1] },
		{ name: "abajo", on: (p) => Math.abs(p[1] - rect.y1) < EPS, n: [0, 1] },
	];
	const isCorner = (p) => sides.filter((side) => side.on(p)).length > 1;

	// Prolonga el punto P (de una orilla en el borde) hacia afuera: siguiendo
	// su otra arista si es recta, larga y va hacia afuera; si no, en
	// perpendicular al borde.
	function extend(P, other, straight, n) {
		const perpendicular = [P[0] + n[0] * BLEED, P[1] + n[1] * BLEED];
		if (!straight || isCorner(P)) return perpendicular;
		const dx = P[0] - other[0];
		const dy = P[1] - other[1];
		const length = Math.hypot(dx, dy);
		if (length < 120) return perpendicular;
		const ux = dx / length;
		const uy = dy / length;
		const outward = ux * n[0] + uy * n[1];
		if (outward < 0.25) return perpendicular;
		return [P[0] + (ux * BLEED) / outward, P[1] + (uy * BLEED) / outward];
	}

	function intersection(a, b, c, d) {
		const r = [b[0] - a[0], b[1] - a[1]];
		const s = [d[0] - c[0], d[1] - c[1]];
		const denominator = r[0] * s[1] - r[1] * s[0];
		if (Math.abs(denominator) < 1e-9) return null;
		const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / denominator;
		const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / denominator;
		if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) return null;
		return [a[0] + r[0] * t, a[1] + r[1] * t];
	}

	// anchors: [{p, in, out}] de un subtrazo cerrado. Devuelve los anclajes con
	// las orillas del borde empujadas hacia afuera.
	return function bleed(anchors) {
		if (!BLEED) return anchors;
		const count = anchors.length;
		const straight = (i, j) => !anchors[i].out && !anchors[j].in;
		const result = [];
		for (let i = 0; i < count; i++) {
			const j = (i + 1) % count;
			const A = anchors[i];
			const B = anchors[j];
			result.push(A);
			if (!straight(i, j)) continue;
			const side = sides.find((candidate) => candidate.on(A.p) && candidate.on(B.p));
			if (!side) continue;
			const before = (i - 1 + count) % count;
			const after = (j + 1) % count;
			let a2 = extend(A.p, anchors[before].p, straight(before, i), side.n);
			let b2 = extend(B.p, anchors[after].p, straight(j, after), side.n);
			const cross = intersection(A.p, a2, b2, B.p);
			if (cross) a2 = b2 = cross;
			result.push({ p: a2 });
			if (b2 !== a2) result.push({ p: b2 });
		}
		return result;
	};
}

// ── Trazos ──
function pathData(subpaths, closeOpen) {
	const fmt = (p) => `${round(p[0])} ${round(p[1])}`;
	return subpaths
		.map(({ anchors, closed }) => {
			if (!anchors.length) return "";
			let d = `M${fmt(anchors[0].p)}`;
			const segment = (a, b) =>
				a.out || b.in ? `C${fmt(a.out ?? a.p)} ${fmt(b.in ?? b.p)} ${fmt(b.p)}` : `L${fmt(b.p)}`;
			for (let i = 1; i < anchors.length; i++) d += segment(anchors[i - 1], anchors[i]);
			if (closed || closeOpen) {
				const last = anchors[anchors.length - 1];
				if (last.out || anchors[0].in) d += segment(last, anchors[0]);
				d += "Z";
			}
			return d;
		})
		.join("");
}

function convertPath(node, bleed, group) {
	const items = node.appearance?.items ?? [];
	const fillItem = items.find((item) => item.kind === "fill");
	const strokeItem = items.find((item) => item.kind === "stroke");
	const fill = paint(fillItem?.paint);
	const stroke = paint(strokeItem?.paint);
	if (!fill && !stroke) return null;

	const subpaths = node.kind.path.subpaths.map((subpath) => {
		const anchors = subpath.anchors.map((anchor) => ({ p: anchor.p, in: anchor.in, out: anchor.out }));
		// Los abiertos con relleno se cierran solos (como en el editor) si no
		// llevan trazo.
		const closed = subpath.closed || (fill && !stroke);
		return { anchors: closed ? bleed(anchors) : anchors, closed, original: anchors };
	});

	const element = { nombre: node.name ?? "" };
	if (group) element.grupo = group;
	element.d = pathData(subpaths, false);
	if (fill) element.relleno = fill;
	if (stroke) {
		element.trazo = stroke;
		element.grosor = strokeItem.width ?? 1;
	}
	if (node.opacity !== undefined && node.opacity !== 1) element.opacidad = round(node.opacity);
	if (node.blend_mode && node.blend_mode !== "Normal") warnings.add(`modo de fusión "${node.blend_mode}" ignorado`);
	// Puntos originales (sin sangrado) de las figuras sin curvas.
	const flat = subpaths.length === 1 && subpaths[0].original.every((anchor) => !anchor.in && !anchor.out);
	if (flat) element.puntos = subpaths[0].original.map((anchor) => [round(anchor.p[0]), round(anchor.p[1])]);
	return element;
}

function collect(node, bleed, out, group) {
	if (node.visible === false) return;
	const kind = node.kind ?? {};
	if (kind.type === "path") {
		const element = convertPath(node, bleed, group);
		if (element) out.push(element);
	} else if (kind.type === "group") {
		if (kind.clip) warnings.add(`el grupo "${node.name ?? node.id}" es de recorte: se exporta sin recortar`);
		for (const child of kind.children ?? []) collect(child, bleed, out, node.name || group);
	} else if (kind.type === "image" || kind.type === "text") {
		warnings.add(`"${kind.type}" no se exporta (${node.name ?? node.id})`);
	} else if (kind.type) {
		warnings.add(`elemento "${kind.type}" no soportado`);
	}
}

// ── Principal ──
const doc = readVectorcraft(input);
const artboard = doc.artboards?.[0]?.rect ?? { x0: 0, y0: 0, x1: 1920, y1: 1080 };
const bleed = makeBleed(artboard);
const layers = [];
for (const layer of doc.layers ?? []) {
	if (layer.visible === false) continue;
	const elements = [];
	for (const child of layer.kind?.children ?? []) collect(child, bleed, elements);
	layers.push({ nombre: layer.name ?? `capa-${layer.id}`, elementos: elements });
}

const result = {
	_info: `Generado desde ${path.basename(input)} con scripts/vectorcraft-a-json.mjs. No lo edites a mano: cambia el diseño y vuelve a convertirlo.`,
	ancho: round(artboard.x1 - artboard.x0),
	alto: round(artboard.y1 - artboard.y0),
	sangrado: BLEED,
	degradados: gradients,
	capas: layers,
};
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(result, null, "\t")}\n`);

console.log(`${output}: ${result.ancho}×${result.alto}, sangrado ${BLEED} px`);
for (const layer of layers) {
	console.log(`  ${layer.nombre}: ${layer.elementos.map((element) => element.nombre || "(sin nombre)").join(", ")}`);
}
for (const warning of warnings) console.warn(`  aviso: ${warning}`);
