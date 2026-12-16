// Trabajos de la página "Currículum" (JOBS en portfolioData.js): resuelve sus
// imágenes, el número romano de cada carta y cuántas estrellas se rellenan.
// Los textos se juntan en usePortfolio.js.
import { makeImageResolver } from "./imagenes";
import { JOBS } from "./portfolioData";

// Estrellas debajo del nombre del puesto: una por año de experiencia.
export const MAX_STARS = 10;

const IMAGE_DIR = "../assets/curriculum/";
const LOCAL_IMAGES = import.meta.glob("../assets/curriculum/**/*.{png,jpg,jpeg,webp,avif,gif,svg}", {
	eager: true,
	query: "?url",
	import: "default",
});
const imageUrl = makeImageResolver(LOCAL_IMAGES, IMAGE_DIR);

const DEFAULT_CARD = LOCAL_IMAGES[`${IMAGE_DIR}carta-ejemplo.svg`];
const DEFAULT_PORTRAIT = LOCAL_IMAGES[`${IMAGE_DIR}retrato-ejemplo.svg`];

function warn(message) {
	console.warn(`[portfolioData.js] ${message}`);
}

// 0 -> "0", 4 -> "IV", 7 -> "VII", 21 -> "XXI".
const ROMAN = [
	[1000, "M"],
	[900, "CM"],
	[500, "D"],
	[400, "CD"],
	[100, "C"],
	[90, "XC"],
	[50, "L"],
	[40, "XL"],
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"],
];
export function romanNumeral(value) {
	let rest = Math.floor(value);
	if (rest <= 0) return "0";
	let text = "";
	for (const [amount, symbol] of ROMAN) {
		while (rest >= amount) {
			text += symbol;
			rest -= amount;
		}
	}
	return text;
}

export const CURRICULUM_JOBS = JOBS.map((job, index) => {
	const where = `JOBS "${job.id}"`;
	let years = Number(job.years);
	if (!Number.isFinite(years) || years < 0) {
		warn(`${where}: years debe ser un número de 0 en adelante; se usa 0.`);
		years = 0;
	}
	let number = index;
	if (job.number !== undefined && job.number !== null && job.number !== "") {
		if (Number.isInteger(Number(job.number)) && Number(job.number) >= 0) number = Number(job.number);
		else warn(`${where}: number debe ser un entero de 0 en adelante; se usa ${index}.`);
	}
	let positions = Array.isArray(job.positions) ? job.positions.filter((position) => position?.id) : [];
	if (!positions.length) {
		warn(`${where}: le falta al menos un puesto en positions.`);
		positions = [{ id: "puesto" }];
	}
	return {
		id: job.id,
		number,
		numeral: romanNumeral(number),
		years,
		stars: Math.min(MAX_STARS, Math.floor(years)),
		card: imageUrl(job.card, DEFAULT_CARD, `${where} card`),
		positions: positions.map((position) => ({
			id: position.id,
			portrait: imageUrl(position.portrait, DEFAULT_PORTRAIT, `${where} puesto "${position.id}" portrait`),
		})),
	};
});
