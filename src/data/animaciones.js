// Lee src/data/animaciones.json: qué animación Lottie usa cada página y dónde
// va el recuadro del vidrio. Si algo está mal escrito, avisa en la consola.
import animaciones from "./animaciones.json";

const SIZES = {
	horizontal: { width: 1920, height: 1080 },
	vertical: { width: 1080, height: 1920 },
};

function warn(message) {
	console.warn(`[animaciones.json] ${message}`);
}

// "redes/personaje.json" -> /animaciones/redes/personaje.json (carpeta public);
// "https://..." -> se usa tal cual.
function animationUrl(file) {
	const text = String(file).trim();
	if (/^https?:\/\//i.test(text)) return text;
	return `${import.meta.env.BASE_URL}animaciones/${text.replace(/^\.?\//, "")}`;
}

function readGlass(value, where) {
	if (!value) return null;
	const numbers = ["x", "y", "ancho", "alto"].map((key) => Number(value[key]));
	if (numbers.some((number) => !Number.isFinite(number))) {
		warn(`${where}.vidrio: x, y, ancho y alto deben ser números; se omite el vidrio.`);
		return null;
	}
	const [x, y, width, height] = numbers;
	return { x, y, width, height, shape: value.forma || undefined };
}

function readFocus(value, where) {
	if (!value) return undefined;
	if (Array.isArray(value) && value.length === 2 && value.every((n) => Number.isFinite(Number(n)))) {
		return value.map(Number);
	}
	warn(`${where}.enfoque debe ser [x, y]; se usa el centro.`);
	return undefined;
}

// "debajoDelTexto": un id o una lista de ids (se usa el primero que exista).
function readTextBelow(value) {
	if (!value) return null;
	const list = (Array.isArray(value) ? value : [value]).map(String).filter(Boolean);
	return list.length ? list : null;
}

// Texto del anillo (Redes): { x, y, radius, start }.
function readRing(value, where) {
	if (!value) return null;
	const center = Array.isArray(value.centro) ? value.centro.map(Number) : [];
	const radius = Number(value.radio);
	const start = Number(value.inicio ?? 0);
	if (center.length !== 2 || ![...center, radius, start].every(Number.isFinite) || radius <= 0) {
		warn(`${where}.anillo: centro debe ser [x, y] y radio e inicio, números; se omite el texto del anillo.`);
		return null;
	}
	return { x: center[0], y: center[1], radius, start };
}

function readVariant(page, orientation) {
	const where = `${page}.${orientation}`;
	const value = animaciones[page]?.[orientation];
	if (!value?.archivo) return null;
	return {
		orientation,
		...SIZES[orientation],
		src: animationUrl(value.archivo),
		intro: value.inicio ? animationUrl(value.inicio) : null,
		focus: readFocus(value.enfoque, where),
		glass: readGlass(value.vidrio, where),
		ring: readRing(value.anillo, where),
		textBelow: readTextBelow(value.debajoDelTexto),
	};
}

// { horizontal, vertical }: cada una con { orientation, width, height, src,
// intro, focus, glass, ring, textBelow } o null si no hay archivo. Sin horizontal, la
// página va sin animación.
export function sceneFor(page) {
	if (!animaciones[page]) warn(`no hay animaciones para "${page}".`);
	return {
		horizontal: readVariant(page, "horizontal"),
		vertical: readVariant(page, "vertical"),
	};
}

function readCard(value, where) {
	if (!value) return null;
	const numbers = ["x", "y", "ancho", "alto"].map((key) => Number(value[key]));
	const rotate = Number(value.giro ?? 0);
	if (numbers.some((number) => !Number.isFinite(number)) || !Number.isFinite(rotate)) {
		warn(`${where}.carta: x, y, ancho, alto y giro deben ser números; se usa la posición de la referencia.`);
		return null;
	}
	const [x, y, width, height] = numbers;
	return { x, y, width, height, rotate, layer: value.capa ? String(value.capa) : null };
}

function readSequence(page, orientation) {
	const where = `${page}.${orientation}`;
	const value = animaciones[page]?.[orientation];
	if (!value) return null;
	const url = (file) => (file ? animationUrl(file) : null);
	const sequence = {
		orientation,
		...SIZES[orientation],
		list: url(value.lista),
		release: url(value.soltar),
		detail: url(value.detalle),
		focus: readFocus(value.enfoque, where),
		card: readCard(value.carta, where),
		textBelow: readTextBelow(value.debajoDelTexto),
	};
	return sequence.list || sequence.release || sequence.detail || sequence.card ? sequence : null;
}

// Para páginas con varias animaciones encadenadas (Currículum): { horizontal,
// vertical }, cada una con { orientation, width, height, list, release,
// detail, focus, card, textBelow } (las que falten, null), o null si no hay nada.
export function sequenceFor(page) {
	if (!animaciones[page]) warn(`no hay animaciones para "${page}".`);
	return {
		horizontal: readSequence(page, "horizontal"),
		vertical: readSequence(page, "vertical"),
	};
}
