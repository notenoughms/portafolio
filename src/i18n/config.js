// Idiomas disponibles. El primer tramo de la URL decide el idioma:
// /es/about, /en/about, /fr/about. Para agregar uno, crea su archivo
// (p. ej. de.js copiando es.js), impórtalo en ./index.js y súmalo aquí.
export const LANGUAGES = ["es", "en", "fr"];

// Idioma de respaldo: se usa cuando el navegador no prefiere ninguno de los
// anteriores, y rellena cualquier texto que falte en otro idioma.
export const DEFAULT_LANG = "es";

// Nombre de cada idioma en su propio idioma (tooltip del selector).
export const LANGUAGE_NAMES = {
	es: "Español",
	en: "English",
	fr: "Français",
};

export function isLanguage(value) {
	return LANGUAGES.includes(value);
}

// "/en/about" -> "en"; "/about" -> null
export function getLangFromPath(pathname) {
	const first = (pathname || "/").split("/")[1];
	return isLanguage(first) ? first : null;
}

// Quita el idioma de la ruta: "/en/about" -> "/about", "/en" -> "/"
export function stripLang(pathname) {
	const lang = getLangFromPath(pathname);
	if (!lang) return pathname || "/";
	const rest = pathname.slice(lang.length + 1);
	return rest === "" ? "/" : rest;
}

// Pone el idioma a una ruta: ("fr", "/about") -> "/fr/about"; ("fr", "/") -> "/fr"
export function localizePath(lang, path = "/") {
	const clean = path.startsWith("/") ? path : `/${path}`;
	return clean === "/" ? `/${lang}` : `/${lang}${clean}`;
}

// Idioma elegido en la página Ajustes (se guarda en el navegador).
const LANG_STORAGE_KEY = "persona3:lang";

export function rememberLanguage(lang) {
	try {
		window.localStorage.setItem(LANG_STORAGE_KEY, lang);
	} catch {
		// Sin almacenamiento (modo privado, cookies bloqueadas): no se recuerda.
	}
}

function rememberedLanguage() {
	try {
		const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
		return isLanguage(saved) ? saved : null;
	} catch {
		return null;
	}
}

// Idioma para las direcciones sin idioma ("/", "/about"...): el elegido en
// Ajustes; si no hay, el preferido del navegador; si no, el de respaldo.
export function detectLanguage() {
	const saved = rememberedLanguage();
	if (saved) return saved;
	if (typeof navigator === "undefined") return DEFAULT_LANG;
	const preferred = navigator.languages?.length
		? navigator.languages
		: [navigator.language];
	for (const tag of preferred) {
		const base = String(tag || "")
			.toLowerCase()
			.split("-")[0];
		if (isLanguage(base)) return base;
	}
	return DEFAULT_LANG;
}

// Rellena {variables} de un texto: fill("Hola {name}", { name: "Ana" })
export function fill(template, values = {}) {
	return String(template ?? "").replace(/\{(\w+)\}/g, (match, key) =>
		values[key] !== undefined ? values[key] : match,
	);
}
