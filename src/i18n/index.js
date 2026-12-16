import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { DEFAULT_LANG, getLangFromPath, localizePath } from "./config";
import es from "./es";
import en from "./en";
import fr from "./fr";

const RAW = { es, en, fr };

function isPlainObject(value) {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

// Mezcla dos diccionarios: lo que falte en `override` se toma de `base`.
// Las listas (habilidades, eventos...) se reemplazan completas, no se mezclan.
function mergeDeep(base, override) {
	if (override === undefined) return base;
	if (!isPlainObject(base) || !isPlainObject(override)) return override;
	const merged = { ...base };
	for (const key of Object.keys(override)) {
		merged[key] = mergeDeep(base[key], override[key]);
	}
	return merged;
}

// Cada idioma se completa con el de respaldo: si a en.js o fr.js les falta un
// texto, la página lo muestra en DEFAULT_LANG en vez de dejar un hueco.
const DICTIONARIES = Object.fromEntries(
	Object.entries(RAW).map(([lang, dictionary]) => [
		lang,
		lang === DEFAULT_LANG ? dictionary : mergeDeep(RAW[DEFAULT_LANG], dictionary),
	]),
);

export function getDictionary(lang) {
	return DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANG];
}

// Idioma actual (sale de la URL), sus textos (t) y path("/about") -> "/es/about".
export function useI18n() {
	const { pathname } = useLocation();
	const lang = getLangFromPath(pathname) ?? DEFAULT_LANG;

	return useMemo(
		() => ({
			lang,
			t: getDictionary(lang),
			path: (subPath = "/") => localizePath(lang, subPath),
		}),
		[lang],
	);
}
