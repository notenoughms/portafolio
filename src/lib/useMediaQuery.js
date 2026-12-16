import { useCallback, useSyncExternalStore } from "react";

// Celular o pantalla vertical: la misma condición que usan los estilos de las páginas.
export const MOBILE_QUERY = "(max-width: 900px), (max-aspect-ratio: 1/1)";

// true mientras la ventana cumpla la media query, p. ej. "(max-width: 900px)".
export function useMediaQuery(query) {
	const subscribe = useCallback(
		(notify) => {
			const list = window.matchMedia(query);
			list.addEventListener("change", notify);
			return () => list.removeEventListener("change", notify);
		},
		[query],
	);
	return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
