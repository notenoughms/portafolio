// Convierte las animaciones del Currículum exportadas como HTML
// (animaciones/currículum-sujetar.html, -transición.html y -mostrar.html) a
// Lottie. Los trazos que cambian de forma los convierte svg-animado-a-lottie.mjs;
// además, el HTML trae código propio que mueve la carta (y, en el formato
// viejo, gira el antebrazo). Este script copia ese movimiento a las capas
// "carta" y "antebrazo" (<g id="..."> del HTML).
//
// Uso:
//   node scripts/curriculum-a-lottie.mjs <entrada.html> <salida.json>
// Ejemplo:
//   node scripts/curriculum-a-lottie.mjs animaciones/currículum-transición.html public/animaciones/curriculum/transicion.json
//
// Entiende dos formatos de HTML:
//   - const ESCENA + const CARTA (el actual):
//       "sujetar":    el bucle tal cual (la carta va en la mano, sin moverla);
//       "transicion": una sola vez; en CARTA.dur segundos la carta sube
//                     (CARTA.mover), se endereza (CARTA.giro) y crece (CARTA.escala);
//       "mostrar":    bucle con la carta ya liberada, flotando (CARTA.flotar).
//   - const MODO + const AJUSTE (el anterior): además gira el antebrazo
//     alrededor del codo, y la flotación crece con la liberación.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
	console.error("Uso: node scripts/curriculum-a-lottie.mjs <entrada.html> <salida.json>");
	process.exit(1);
}

// 1) Los trazos, con el convertidor general.
const converter = join(dirname(fileURLToPath(import.meta.url)), "svg-animado-a-lottie.mjs");
process.stdout.write(execFileSync(process.execPath, [converter, input, output], { encoding: "utf8" }));

// 2) La escena y sus ajustes, del código del HTML (objetos literales de
//    JavaScript con comentarios, no JSON).
const html = readFileSync(input, "utf8");
const literal = (name) => {
	const text = html.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\});\\s*\\n`))?.[1];
	return text ? new Function(`return (${text});`)() : null;
};
const ESCENA = html.match(/const ESCENA = '([^']+)'/)?.[1];
const MODO = html.match(/const MODO = '([^']+)'/)?.[1];
const SCENES = ["sujetar", "transicion", "mostrar"];

const lottie = JSON.parse(readFileSync(output, "utf8"));
const FPS = lottie.fr;
const OP = lottie.op;
const r3 = (n) => Math.round(n * 1000) / 1000;

// Valor lineal entre keyframes (como lin() del HTML).
function lin(kf, values, t) {
	let i = 0;
	while (i < kf.length - 2 && t > kf[i + 1]) i++;
	const u = Math.min(1, Math.max(0, (t - kf[i]) / (kf[i + 1] - kf[i])));
	return values[i] + (values[i + 1] - values[i]) * u;
}

// Movimiento de la carta en el segundo t: desplazamiento, giro y escala
// alrededor de su centro. arm (solo formato viejo): pivote y giro del antebrazo.
let card = null;
let arm = null;
let scene;
if (ESCENA) {
	scene = ESCENA;
	const CARTA = literal("CARTA");
	if (!CARTA) {
		console.error("Hay `const ESCENA` pero no `const CARTA` en el HTML.");
		process.exit(1);
	}
	const progress = (t) => (ESCENA === "transicion" ? Math.min(1, t / CARTA.dur) : ESCENA === "mostrar" ? 1 : 0);
	const floats = ESCENA === "mostrar";
	const f = CARTA.flotar;
	card = {
		center: CARTA.centro,
		at: (t) => {
			const p = progress(t);
			return {
				dx: CARTA.mover[0] * p,
				dy: CARTA.mover[1] * p + (floats ? lin(f.kf, f.y, t % 2) : 0),
				r: CARTA.giro * p + (floats ? lin(f.kf, f.giro, t % 2) : 0),
				s: 1 + (CARTA.escala - 1) * p,
			};
		},
	};
} else if (MODO) {
	scene = MODO;
	const AJUSTE = literal("AJUSTE");
	if (!AJUSTE) {
		console.error("Hay `const MODO` pero no `const AJUSTE` en el HTML.");
		process.exit(1);
	}
	const progress = (t) =>
		MODO === "transicion" ? Math.min(1, t / AJUSTE.duracionLiberar) : MODO === "mostrar" ? 1 : 0;
	const f = AJUSTE.flotar;
	card = {
		center: AJUSTE.cartaCentro,
		at: (t) => {
			const p = progress(t);
			return {
				dx: AJUSTE.cartaMover[0] * p,
				dy: AJUSTE.cartaMover[1] * p + lin(f.kf, f.y, t % 2) * p,
				r: AJUSTE.cartaGiro * p + lin(f.kf, f.giro, t % 2) * p,
				s: 1 + (AJUSTE.cartaEscala - 1) * p,
			};
		},
	};
	arm = { pivot: AJUSTE.codo, angle: (t) => AJUSTE.giroBrazo * progress(t) };
} else {
	console.error("No encontré `const ESCENA` (ni `const MODO`) en el HTML.");
	process.exit(1);
}
if (!SCENES.includes(scene)) {
	console.error(`Escena "${scene}" desconocida (sujetar, transicion o mostrar).`);
	process.exit(1);
}

// Propiedad de Lottie: fija si no cambia; si no, un keyframe lineal por cuadro.
const LINEAR = (n) => ({ o: { x: Array(n).fill(0), y: Array(n).fill(0) }, i: { x: Array(n).fill(1), y: Array(n).fill(1) } });
function track(valueAt, spatial = false) {
	const frames = Array.from({ length: Math.round(OP) + 1 }, (_, k) => valueAt(k / FPS).map(r3));
	const first = JSON.stringify(frames[0]);
	// Fija: un número si es de una dimensión (rotación), si no la lista.
	if (frames.every((value) => JSON.stringify(value) === first)) {
		return { a: 0, k: frames[0].length === 1 ? frames[0][0] : frames[0] };
	}
	return {
		a: 1,
		k: frames.map((s, k) => {
			if (k === frames.length - 1) return { t: k, s };
			if (spatial) return { t: k, s, i: { x: 1, y: 1 }, o: { x: 0, y: 0 }, to: [0, 0, 0], ti: [0, 0, 0] };
			return { t: k, s, ...LINEAR(s.length) };
		}),
	};
}

const layerNamed = (name) => lottie.layers.find((item) => item.nm === name);
const moved = [];

// 3) Antebrazo (formato viejo): gira alrededor del codo.
if (arm) {
	const layer = layerNamed("antebrazo");
	if (!layer) {
		console.error('La animación no tiene el grupo <g id="antebrazo">.');
		process.exit(1);
	}
	const [ex, ey] = arm.pivot;
	layer.ks = {
		o: { a: 0, k: 100 },
		a: { a: 0, k: [ex, ey, 0] },
		p: { a: 0, k: [ex, ey, 0] },
		s: { a: 0, k: [100, 100, 100] },
		r: track((t) => [arm.angle(t)]),
	};
	moved.push("antebrazo");
}

// 4) Carta: se mueve, gira y crece alrededor de su centro. En "sujetar" la
//    carta del formato nuevo no es un grupo aparte (va en la mano): no hay nada
//    que mover.
const cardLayer = layerNamed("carta");
if (cardLayer) {
	const [cx, cy] = card.center;
	cardLayer.ks = {
		o: { a: 0, k: 100 },
		a: { a: 0, k: [cx, cy, 0] },
		p: track((t) => {
			const { dx, dy } = card.at(t);
			return [cx + dx, cy + dy, 0];
		}, true),
		r: track((t) => [card.at(t).r]),
		s: track((t) => {
			const scale = 100 * card.at(t).s;
			return [scale, scale, 100];
		}),
	};
	moved.push("carta");
} else if (scene !== "sujetar") {
	console.error('La animación no tiene el grupo <g id="carta">.');
	process.exit(1);
}

writeFileSync(output, JSON.stringify(lottie));
console.log(`Escena "${scene}": ${moved.length ? `movimiento en ${moved.join(" y ")}.` : "sin piezas que mover."}`);
