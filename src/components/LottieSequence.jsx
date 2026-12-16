import { useEffect, useRef, useState } from "react";
import { addBox, createPlayer, loadLottieJson, loadLottiePlayer, warnFailed } from "../lib/lottie";

// Tres animaciones Lottie encadenadas (Currículum):
//   list:    bucle de la primera pantalla
//   release: transición, una sola vez (hacia adelante al pasar al detalle y
//            hacia atrás al regresar)
//   detail:  bucle de la segunda pantalla
// stage dice cuál se ve: "list", "release" (adelante), "detail" o "return"
// (release al revés). Al terminar "release" o "return" se llama
// onDone(stage). Si esa animación falta (o aún no carga, o el sistema pide
// reducir el movimiento), onDone se llama enseguida.
//   splitAfter, between: como en LottieAnimation, `between` va entre los trazos
//                        de atrás (hasta splitAfter) y los de adelante.
//   dropInDetail:        nombre de una capa que no se dibuja en `detail`
//                        (la carta, que ahí pone la página).
export default function LottieSequence({
	list,
	release,
	detail,
	width,
	height,
	stage,
	onDone,
	splitAfter = null,
	between = null,
	dropInDetail = null,
	className = "",
}) {
	const backRef = useRef(null);
	const frontRef = useRef(null);
	const parts = useRef({});
	const [ready, setReady] = useState(false);
	const doneRef = useRef(onDone);
	useEffect(() => {
		doneRef.current = onDone;
	});

	// Carga las tres (las que haya) una sola vez.
	useEffect(() => {
		const back = backRef.current;
		const front = frontRef.current;
		const sources = Object.entries({ list, release, detail }).filter(([, src]) => src);
		if (!back || !front || !sources.length) return undefined;
		let cancelled = false;
		Promise.all([
			Promise.all(
				sources.map(([key, src]) =>
					loadLottieJson(src, width, height)
						.then((data) => [key, data])
						.catch((error) => {
							warnFailed(src, error);
							return [key, null];
						}),
				),
			),
			loadLottiePlayer(),
		])
			.then(([loaded, lottie]) => {
				if (cancelled) return;
				for (const [key, data] of loaded) {
					if (!data) continue;
					const boxes = [addBox(back), addBox(front)];
					boxes.forEach((box) => (box.style.visibility = "hidden"));
					const anim = createPlayer(lottie, data, {
						back: boxes[0],
						front: boxes[1],
						splitAfter,
						drop: key === "detail" && dropInDetail ? [dropInDetail] : [],
						loop: key !== "release",
						autoplay: false,
					});
					parts.current[key] = { anim, boxes };
				}
				setReady(true);
			})
			.catch((error) => warnFailed(sources.map(([, src]) => src).join(", "), error));
		const current = parts.current;
		return () => {
			cancelled = true;
			for (const { anim } of Object.values(current)) anim.destroy();
			parts.current = {};
			back.replaceChildren();
			front.replaceChildren();
		};
	}, [list, release, detail, width, height, splitAfter, dropInDetail]);

	// Muestra la animación de la etapa y reproduce la transición.
	const lastStage = useRef(null);
	useEffect(() => {
		const changed = lastStage.current !== stage;
		lastStage.current = stage;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const all = parts.current;
		const show = (part) => {
			for (const entry of Object.values(all)) {
				const visible = entry === part;
				entry.boxes.forEach((box) => (box.style.visibility = visible ? "" : "hidden"));
				if (!visible) entry.anim.pause();
			}
		};

		if (stage === "list" || stage === "detail") {
			const part = all[stage === "list" ? "list" : "detail"] ?? null;
			show(part);
			if (part) {
				if (reduce) part.anim.goToAndStop(0, true);
				else part.anim.play();
			}
			return undefined;
		}

		// "release" o "return": se atiende una sola vez por etapa (si la
		// animación termina de cargar a la mitad, ya se avisó que terminó).
		if (!changed) return undefined;
		const part = all.release;
		if (!part || reduce) {
			const next = all[stage === "release" ? "detail" : "list"];
			show(next ?? null);
			doneRef.current?.(stage);
			return undefined;
		}
		show(part);
		const { anim } = part;
		const finish = () => doneRef.current?.(stage);
		anim.addEventListener("complete", finish);
		if (stage === "release") {
			anim.setDirection(1);
			anim.goToAndPlay(0, true);
		} else {
			anim.setDirection(-1);
			anim.goToAndPlay(anim.totalFrames - 1, true);
		}
		return () => anim.removeEventListener("complete", finish);
	}, [stage, ready]);

	const fade = { position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 0.4s ease" };
	return (
		<div className={`lottie-sequence ${className}`.trim()} aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
			<div ref={backRef} style={fade} />
			{between}
			<div ref={frontRef} style={fade} />
		</div>
	);
}
