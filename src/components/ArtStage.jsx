import { useViewportSize } from "../lib/useViewportSize";

// Escala para cubrir la ventana con un lienzo de width × height, recortando
// lo que sobre alrededor del punto de enfoque [x, y] (en px del lienzo).
function cover({ w, h }, width, height, [focusX, focusY]) {
	const scale = Math.max(0.05, Math.max(w / width, h / height));
	const offset = (view, size, focus) =>
		Math.min(0, Math.max(view - size * scale, view / 2 - focus * scale));
	return { scale, x: offset(w, width, focusX), y: offset(h, height, focusY) };
}

// Capa de fondo que llena la ventana con un lienzo fijo (p. ej. 1920 × 1080):
// lo que va dentro se posiciona en píxeles de ese lienzo, como en la animación.
// También deja en variables de CSS qué parte del lienzo se ve (en px del
// lienzo), para lo que deba medirse desde los bordes de la ventana:
// --view-left, --view-top, --view-w y --view-h.
export default function ArtStage({ width, height, focus, background, className = "", children }) {
	const viewport = useViewportSize();
	const { scale, x, y } = cover(viewport, width, height, focus ?? [width / 2, height / 2]);
	return (
		<div
			className={`art-stage ${className}`.trim()}
			aria-hidden="true"
			style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", background }}>
			<div
				style={{
					position: "absolute",
					left: 0,
					top: 0,
					width,
					height,
					transformOrigin: "0 0",
					transform: `translate(${x}px, ${y}px) scale(${scale})`,
					"--view-left": `${-x / scale}px`,
					"--view-top": `${-y / scale}px`,
					"--view-w": `${viewport.w / scale}px`,
					"--view-h": `${viewport.h / scale}px`,
				}}>
				{children}
			</div>
		</div>
	);
}
