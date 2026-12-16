import { useEffect, useState } from "react";

// Tamaño de la ventana ({ w, h }), actualizado al cambiarla.
export function useViewportSize() {
	const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
	useEffect(() => {
		const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);
	return size;
}
