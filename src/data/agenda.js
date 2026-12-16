// Lee src/data/agenda.json (eventos y notas del calendario) y lo deja listo
// para la página. Para agregar actividades solo hay que editar el JSON; si algo
// está mal escrito, aquí se avisa en la consola del navegador y se omite.
import agenda from "./agenda.json";

// Banners locales: cualquier imagen dentro de src/assets/banners-calendario/
// (también en subcarpetas). Vite les da su URL final al compilar.
const BANNER_DIR = "../assets/banners-calendario/";
const LOCAL_BANNERS = import.meta.glob(
	"../assets/banners-calendario/**/*.{png,jpg,jpeg,webp,avif,gif,svg}",
	{ eager: true, query: "?url", import: "default" },
);

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function warn(message) {
	console.warn(`[agenda.json] ${message}`);
}

// "mi-evento.jpg" -> URL del archivo local; "https://..." -> se usa tal cual.
function bannerUrl(value, where) {
	if (!value) return null;
	const text = String(value).trim();
	if (/^https?:\/\//i.test(text)) return text;
	const local = LOCAL_BANNERS[BANNER_DIR + text.replace(/^\.?\//, "")];
	if (local) return local;
	const available = Object.keys(LOCAL_BANNERS).map((key) => key.slice(BANNER_DIR.length));
	warn(
		`${where}: no existe "${text}" en src/assets/banners-calendario/ ` +
			`(hay: ${available.join(", ") || "ninguna imagen"}). La tarjeta va sin imagen.`,
	);
	return null;
}

export const AGENDA_CARDS = (agenda.eventos ?? []).flatMap((evento, index) => {
	const where = `eventos[${index}]`;
	if (!DATE_PATTERN.test(evento?.fecha ?? "")) {
		warn(`${where}: "fecha" debe ir como AAAA-MM-DD; se omite el evento.`);
		return [];
	}
	let until;
	if (evento.hasta) {
		if (DATE_PATTERN.test(evento.hasta)) until = evento.hasta;
		else warn(`${where}: "hasta" debe ir como AAAA-MM-DD; se ignora.`);
	}
	return [
		{
			date: evento.fecha,
			until,
			time: evento.hora,
			title: evento.titulo ?? "",
			banner: bannerUrl(evento.banner, where),
		},
	];
});

export const DAY_NOTES = Object.fromEntries(
	Object.entries(agenda.notas ?? {}).filter(([fecha, notas]) => {
		if (!DATE_PATTERN.test(fecha)) {
			warn(`notas: "${fecha}" no es una fecha AAAA-MM-DD; se omite.`);
			return false;
		}
		if (!Array.isArray(notas)) {
			warn(`notas["${fecha}"] debe ser una lista: ["nota 1", "nota 2"]; se omite.`);
			return false;
		}
		return true;
	}),
);
