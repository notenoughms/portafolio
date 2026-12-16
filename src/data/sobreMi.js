// Datos de "Sobre mí" ya resueltos: las facetas de FACETS (portfolioData.js)
// con sus imágenes convertidas en URLs y su nivel calculado.
// Los textos de cada faceta se agregan en usePortfolio.js.
import { makeImageResolver } from "./imagenes";
import { ABOUT_PHOTO, FACETS } from "./portfolioData";

const IMAGE_DIR = "../assets/sobre-mi/";
const LOCAL_IMAGES = import.meta.glob("../assets/sobre-mi/**/*.{png,jpg,jpeg,webp,avif,gif,svg}", {
	eager: true,
	query: "?url",
	import: "default",
});
const imageUrl = makeImageResolver(LOCAL_IMAGES, IMAGE_DIR);
const example = (file) => LOCAL_IMAGES[`${IMAGE_DIR}${file}`];

const DEFAULT_PHOTO = imageUrl(ABOUT_PHOTO?.src, example("foto-ejemplo.svg"), "ABOUT_PHOTO src");
const DEFAULT_ICONS = {
	label: example("icono-etiqueta-ejemplo.svg"),
	title: example("icono-titulo-ejemplo.svg"),
	branch: example("icono-rama-ejemplo.svg"),
};

function percent(value) {
	const number = Number(value);
	return Number.isFinite(number) ? Math.min(100, Math.max(0, number)) : 0;
}

function readFocus(focus) {
	if (!Array.isArray(focus) || focus.length !== 2 || !focus.every(Number.isFinite)) return [50, 25];
	return focus.map(percent);
}

const PHOTO_FOCUS = readFocus(ABOUT_PHOTO?.focus);

// Escala de la gráfica de habilidades: cada una va de 0 a 10.
export const SKILL_MAX = 10;

// Nivel de una habilidad: valoración propia de 0 a 10 (antes se llamaba years).
function readLevel(skill, facet) {
	const value = Number(skill.level ?? skill.years);
	if (!Number.isFinite(value) || value < 0 || value > SKILL_MAX) {
		console.warn(
			`[portfolioData.js] FACETS "${facet.id}" skill "${skill.id}": level va de 0 a ${SKILL_MAX}; ` +
				`tiene ${skill.level ?? skill.years}.`,
		);
	}
	return Math.min(SKILL_MAX, Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));
}

function readSkills(facet) {
	const skills = (facet.skills ?? []).filter((skill) => skill?.id);
	if (skills.length < 3 || skills.length > 5) {
		console.warn(
			`[portfolioData.js] FACETS "${facet.id}": la gráfica es para 3 a 5 habilidades y tiene ${skills.length}.` +
				(skills.length > 5 ? " Solo se muestran las primeras 5." : ""),
		);
	}
	return skills.slice(0, 5).map((skill) => ({
		id: skill.id,
		level: readLevel(skill, facet),
		icon: skill.icon ? imageUrl(skill.icon, null, `FACETS "${facet.id}" skill "${skill.id}" icon`) : null,
	}));
}

export const ABOUT_FACETS = FACETS.map((facet) => {
	const since = Number(facet.since);
	const where = `FACETS "${facet.id}"`;
	return {
		id: facet.id,
		since: facet.since !== "" && Number.isFinite(since) ? Math.round(since) : null,
		counters: [facet.counters?.[0] ?? null, facet.counters?.[1] ?? null],
		photo: { src: imageUrl(facet.photo, DEFAULT_PHOTO, `${where} photo`), focus: PHOTO_FOCUS },
		icons: {
			label: imageUrl(facet.icons?.label, DEFAULT_ICONS.label, `${where} icons.label`),
			title: imageUrl(facet.icons?.title, DEFAULT_ICONS.title, `${where} icons.title`),
			branch: imageUrl(facet.icons?.branch, DEFAULT_ICONS.branch, `${where} icons.branch`),
		},
		skills: readSkills(facet),
	};
});

