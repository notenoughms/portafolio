import { useEffect, useRef, useState } from "react";
import { addBox, createPlayer, loadLottieJson, loadLottiePlayer, warnFailed } from "../lib/lottie";

// Reproduce en bucle una animación Lottie (JSON exportado de After Effects con
// Bodymovin, de LottieFiles, o convertido con scripts/svg-animado-a-lottie.mjs).
// El reproductor (lottie-web, versión SVG) se descarga solo en las páginas que
// lo usan, y la animación aparece con un fundido cuando ya está lista.
//   src:           URL del .json del bucle
//   introSrc:      (opcional) animación que se reproduce una sola vez antes del
//                  bucle, solo la primera vez que se muestra en cada carga de la
//                  página (al abrirla o recargarla; no al volver desde otra).
//   width, height: tamaño esperado del lienzo; si no coincide, avisa en consola.
//   splitAfter:    (opcional) nombre del último trazo que va detrás de
//                  `between` (en las animaciones convertidas, el id del <path>
//                  del HTML: "p2"...). Ese trazo y todo lo que se dibuja antes
//                  queda detrás; lo demás, delante. Son dos copias de la misma
//                  animación que avanzan juntas. Si no existe, `between` va
//                  encima de todo (con aviso en la consola).
//   between:       lo que se dibuja entre esas dos partes (p. ej. un texto).
// Con "reducir movimiento" activado en el sistema no hay intro y el bucle se
// queda en su primer cuadro.

// Intros ya mostradas en esta carga de la página.
const playedIntros = new Set();

export default function LottieAnimation({ src, introSrc, width, height, splitAfter = null, between = null, className = "" }) {
	const backRef = useRef(null);
	const frontRef = useRef(null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		const back = backRef.current;
		const front = frontRef.current;
		if (!src || !back || !front) return undefined;
		let cancelled = false;
		let loop = null;
		let intro = null;
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const wantsIntro = Boolean(introSrc) && !playedIntros.has(introSrc) && !reduceMotion.matches;

		Promise.all([
			loadLottieJson(src, width, height),
			wantsIntro
				? loadLottieJson(introSrc, width, height).catch((error) => {
						warnFailed(introSrc, error);
						return null;
					})
				: null,
			loadLottiePlayer(),
		])
			.then(([loopData, introData, lottie]) => {
				if (cancelled) return;
				const loopBoxes = [addBox(back), addBox(front)];
				loop = createPlayer(lottie, loopData, {
					back: loopBoxes[0],
					front: loopBoxes[1],
					splitAfter,
					loop: true,
					autoplay: !introData && !reduceMotion.matches,
				});
				if (introData) {
					// La intro tapa el bucle (detenido en su primer cuadro) y al
					// terminar le cede el lugar.
					playedIntros.add(introSrc);
					loopBoxes.forEach((box) => (box.style.visibility = "hidden"));
					const introBoxes = [addBox(back), addBox(front)];
					intro = createPlayer(lottie, introData, {
						back: introBoxes[0],
						front: introBoxes[1],
						splitAfter,
						loop: false,
						autoplay: true,
					});
					intro.addEventListener("complete", () => {
						loopBoxes.forEach((box) => (box.style.visibility = ""));
						loop.play();
						intro.destroy();
						intro = null;
						introBoxes.forEach((box) => box.remove());
					});
				}
				setReady(true);
			})
			.catch((error) => {
				if (!cancelled) warnFailed(src, error);
			});

		const onMotionChange = () => {
			if (!loop || intro) return;
			if (reduceMotion.matches) loop.goToAndStop(0, true);
			else loop.play();
		};
		reduceMotion.addEventListener("change", onMotionChange);

		return () => {
			cancelled = true;
			reduceMotion.removeEventListener("change", onMotionChange);
			intro?.destroy();
			loop?.destroy();
			back.replaceChildren();
			front.replaceChildren();
		};
	}, [src, introSrc, width, height, splitAfter]);

	const fade = { position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 0.4s ease" };
	return (
		<div className={`lottie-animation ${className}`.trim()} aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
			<div ref={backRef} style={fade} />
			{between}
			<div ref={frontRef} style={fade} />
		</div>
	);
}
