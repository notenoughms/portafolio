import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
	DEFAULT_LANG,
	getLangFromPath,
	localizePath,
	stripLang,
} from "../i18n/config";

// fallbackPath va sin idioma ("/", "/socials"): se le pone el idioma actual.
export function useSafeBackNavigation(fallbackPath = "/") {
	const navigate = useNavigate();
	const location = useLocation();
	const lang = getLangFromPath(location.pathname) ?? DEFAULT_LANG;
	const fallback = localizePath(lang, stripLang(fallbackPath));

	const goBack = useCallback(() => {
		const hasHistory =
			typeof window !== "undefined" && window.history.length > 1;
		const currentPath = location.pathname;

		if (hasHistory) {
			navigate(-1);

			window.setTimeout(() => {
				const landedOn = window.location.pathname;
				if (landedOn === currentPath) {
					navigate(fallback, { replace: true });
					return;
				}
				// Si la página anterior estaba en otro idioma (se cambió con el
				// selector), se regresa a ella pero en el idioma actual.
				const landedLang = getLangFromPath(landedOn);
				if (landedLang && landedLang !== lang) {
					navigate(localizePath(lang, stripLang(landedOn)), { replace: true });
				}
			}, 140);

			return;
		}

		navigate(fallback, { replace: true });
	}, [fallback, lang, location.pathname, navigate]);

	return { goBack };
}
