// Carga de animaciones Lottie (JSON), compartida por LottieAnimation y
// LottieSequence. El reproductor (lottie-web, versión SVG) se descarga solo en
// las páginas que lo usan.

export const loadLottiePlayer = () =>
	import("lottie-web/build/player/esm/lottie_svg.min.js").then((module) => module.default);

// Las imágenes sueltas de un Lottie (carpeta images/ junto al .json) se
// buscan respecto al .json, no respecto a la página.
function fixAssetPaths(data, src) {
	const base = new URL(".", new URL(src, window.location.href)).href;
	for (const asset of data.assets ?? []) {
		if (!asset.p || asset.e === 1 || asset.layers) continue;
		if (/^(data:|https?:|\/)/i.test(asset.p) || /^(https?:|\/)/i.test(asset.u ?? "")) continue;
		asset.u = base + (asset.u ?? "");
	}
}

export async function loadLottieJson(src, width, height) {
	const response = await fetch(src);
	if (!response.ok) throw new Error(`respondió ${response.status}`);
	// Un archivo que no existe regresa la página (index.html), no un 404.
	if (/html/i.test(response.headers.get("content-type") ?? "")) throw new Error("el archivo no existe");
	const data = await response.json();
	if (!Array.isArray(data?.layers) || !data.w || !data.h) {
		throw new Error("no parece un Lottie (le faltan w, h o layers)");
	}
	if ((width && data.w !== width) || (height && data.h !== height)) {
		console.warn(
			`[animación] ${src} mide ${data.w} × ${data.h} y se esperaba ${width} × ${height}: ` +
				"puede no coincidir con lo que la rodea.",
		);
	}
	fixAssetPaths(data, src);
	return data;
}

export const warnFailed = (src, error) =>
	console.warn(`[animación] No se pudo cargar ${src}: ${error.message}. La página sigue sin ella.`);

// Caja que ocupa todo su contenedor, para una animación.
export function addBox(host) {
	const box = document.createElement("div");
	box.style.cssText = "position:absolute;inset:0";
	host.append(box);
	return box;
}

// Capas de detrás y de delante al partir después del trazo `name` (o del
// primero de una lista de nombres que exista). En Lottie lo primero de cada
// lista va arriba: capas de arriba abajo y, dentro de cada capa de formas,
// grupos de arriba abajo. La capa que tiene ese trazo se parte en dos. null si
// no hay un trazo con ese nombre.
function splitLayers(layers, name) {
	const names = Array.isArray(name) ? name : [name];
	for (let i = layers.length - 1; i >= 0; i--) {
		const index = layers[i].shapes?.findIndex((shape) => names.includes(shape.nm)) ?? -1;
		if (index < 0) continue;
		const above = layers[i].shapes.slice(0, index);
		return {
			behind: [{ ...layers[i], shapes: layers[i].shapes.slice(index) }, ...layers.slice(i + 1)],
			ahead: [...layers.slice(0, i), ...(above.length ? [{ ...layers[i], shapes: above }] : [])],
		};
	}
	return null;
}

// Una animación, entera o partida en dos copias (detrás y delante) que
// avanzan juntas: la de delante copia el cuadro de la de detrás.
//   back, front: cajas (addBox) para cada copia
//   splitAfter:  nombre (o lista de nombres) del último trazo que va detrás
//                (null = sin partir)
//   drop:        nombres de capas que no se dibujan (p. ej. "carta")
// Devuelve algo que se usa como una animación de lottie-web (play, pause,
// goToAndStop, goToAndPlay, setDirection, totalFrames, eventos, destroy).
export function createPlayer(lottie, data, { back, front, splitAfter = null, drop = [], loop, autoplay }) {
	const settings = { renderer: "svg", rendererSettings: { preserveAspectRatio: "xMidYMid meet" } };
	const layers = drop.length ? data.layers.filter((layer) => !drop.includes(layer.nm)) : data.layers;
	const load = (container, list, play) => {
		const copy = structuredClone({ ...data, layers: [] });
		copy.layers = structuredClone(list);
		return lottie.loadAnimation({ ...settings, container, loop, autoplay: play, animationData: copy });
	};
	const parts = splitAfter ? splitLayers(layers, splitAfter) : null;
	if (splitAfter && !parts) {
		console.warn(`[animación] No hay un trazo "${[splitAfter].flat().join("\", \"")}" donde partirla: lo de en medio va encima.`);
	}
	if (!parts) return load(back, layers, autoplay);
	const behind = load(back, parts.behind, autoplay);
	const ahead = load(front, parts.ahead, false);
	behind.addEventListener("enterFrame", () => ahead.goToAndStop(behind.currentFrame, true));
	return {
		get totalFrames() {
			return behind.totalFrames;
		},
		play: () => behind.play(),
		pause: () => behind.pause(),
		setDirection: (direction) => behind.setDirection(direction),
		goToAndPlay: (value, isFrame) => behind.goToAndPlay(value, isFrame),
		goToAndStop: (value, isFrame) => {
			behind.goToAndStop(value, isFrame);
			ahead.goToAndStop(value, isFrame);
		},
		addEventListener: (name, callback) => behind.addEventListener(name, callback),
		removeEventListener: (name, callback) => behind.removeEventListener(name, callback),
		destroy: () => {
			behind.destroy();
			ahead.destroy();
		},
	};
}
