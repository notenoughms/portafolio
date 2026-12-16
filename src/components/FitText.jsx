import { useLayoutEffect, useRef } from "react";

// Texto de una línea que se angosta (como las letras condensadas de P3R) si
// mide más de `max` píxeles, en vez de partirse o salirse de su lugar.
// Vuelve a medirse cuando cambia el texto o termina de cargar la fuente.
export default function FitText({ max, className = "", children }) {
	const box = useRef(null);
	const text = useRef(null);

	useLayoutEffect(() => {
		const outer = box.current;
		const inner = text.current;
		if (!outer || !inner) return undefined;
		const fit = () => {
			const width = inner.offsetWidth;
			const scale = max && width > max ? max / width : 1;
			inner.style.transform = scale < 1 ? `scaleX(${scale})` : "";
			outer.style.width = `${width * scale}px`;
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(inner);
		let active = true;
		document.fonts?.ready.then(() => active && fit());
		return () => {
			active = false;
			observer.disconnect();
		};
	}, [max, children]);

	return (
		<span ref={box} className={`fit-text ${className}`.trim()} style={{ display: "inline-block", maxWidth: "none" }}>
			<span ref={text} style={{ display: "inline-block", whiteSpace: "nowrap", transformOrigin: "0 50%" }}>
				{children}
			</span>
		</span>
	);
}
