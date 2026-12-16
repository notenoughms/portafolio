import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import FitText from "./components/FitText";
import HelpBar from "./components/HelpBar";
import VectorArt from "./components/VectorArt";
import design from "./data/diseno-sobre-mi.json";
import { SKILL_MAX } from "./data/sobreMi";
import { usePortfolio } from "./data/usePortfolio";
import { useI18n } from "./i18n";
import { fill } from "./i18n/config";
import { focusedControlHandles } from "./lib/keys";
import { MOBILE_QUERY, useMediaQuery } from "./lib/useMediaQuery";
import { usePersonaSfx } from "./lib/usePersonaSfx";
import { useSafeBackNavigation } from "./lib/useSafeBackNavigation";
import { useViewportSize } from "./lib/useViewportSize";
import "./AboutMe.css";

// Página "Sobre mí", copiada de la pantalla de estado de P3R.
// El fondo, el recuadro, el marco y la etiqueta salen del diseño
// animaciones/sobre-mí.vectorcraft, convertido a src/data/diseno-sobre-mi.json
// con scripts/vectorcraft-a-json.mjs. Todo va en un lienzo de 1920×1080 que
// cabe completo en la ventana; lo que sobra se llena con el sangrado del diseño.
// Los textos del recuadro se acomodan sobre la barra negra principal y la
// etiqueta sobre su figura, así que siguen al diseño si este cambia.
const STAGE_W = design.ancho;
const STAGE_H = design.alto;

// ── Medidas tomadas del diseño (con las de la referencia de respaldo) ──
function findShape(layer, name, fallback) {
	const shape = design.capas.find((item) => item.nombre === layer)?.elementos.find((item) => item.nombre === name);
	if (shape?.puntos?.length === 4) return shape;
	console.warn(`[diseno-sobre-mi.json] falta la figura "${name}" (capa "${layer}"): se usan las medidas originales.`);
	return { puntos: fallback, relleno: "#191919" };
}

// Rectángulo girado a partir de sus esquinas: arriba-izq., arriba-der., abajo-der.
function rotatedRect([topLeft, topRight, bottomRight]) {
	const angle = Math.atan2(topRight[1] - topLeft[1], topRight[0] - topLeft[0]);
	return {
		topLeft,
		topRight,
		angle: (angle * 180) / Math.PI,
		width: Math.hypot(topRight[0] - topLeft[0], topRight[1] - topLeft[1]),
		height: Math.hypot(bottomRight[0] - topRight[0], bottomRight[1] - topRight[1]),
	};
}

// Coordenadas de un punto medidas desde la esquina de un rectángulo girado.
function localPoint(rect, [x, y]) {
	const angle = (rect.angle * Math.PI) / 180;
	const dx = x - rect.topLeft[0];
	const dy = y - rect.topLeft[1];
	return [dx * Math.cos(angle) + dy * Math.sin(angle), -dx * Math.sin(angle) + dy * Math.cos(angle)];
}

const BAND = rotatedRect(
	findShape("recuadro", "barra-principal", [
		[0, 356.44],
		[1920.39, -35.68],
		[1920.39, 138.09],
		[0, 530.2],
	]).puntos,
);
const TAG_SHAPE = findShape("Etiqueta", "etiqueta", [
	[1431.17, 766.94],
	[1818.01, 732.78],
	[1829.3, 860.64],
	[1442.46, 894.8],
]);
const TAG = rotatedRect(TAG_SHAPE.puntos);
const TAG_ICON_SHAPE = findShape("Etiqueta", "ícono", [
	[1452.87, 775.46],
	[1560.03, 765.99],
	[1569.49, 873.15],
	[1462.33, 882.62],
]);
const TAG_ICON = { offset: localPoint(TAG, TAG_ICON_SHAPE.puntos[0]), size: rotatedRect(TAG_ICON_SHAPE.puntos).width };

// Marco: la foto se recorta con la forma de sus figuras (con sangrado) y se
// acomoda en el recuadro que ocupan dentro de la mesa de trabajo.
const FRAME_SHAPES = design.capas.find((layer) => layer.nombre === "Marco")?.elementos ?? [];
const FRAME_POINTS = FRAME_SHAPES.flatMap((shape) => shape.puntos ?? []);
const FRAME_BOX = FRAME_POINTS.length
	? {
			x0: Math.max(0, Math.min(...FRAME_POINTS.map((p) => p[0]))),
			y0: Math.max(0, Math.min(...FRAME_POINTS.map((p) => p[1]))),
			x1: Math.min(STAGE_W, Math.max(...FRAME_POINTS.map((p) => p[0]))),
			y1: Math.min(STAGE_H, Math.max(...FRAME_POINTS.map((p) => p[1]))),
		}
	: { x0: 840, y0: 0, x1: STAGE_W, y1: STAGE_H };

// Contadores (sobre la barra principal, en sus coordenadas): empiezan en
// u = 300 (igual que .ab-counters en AboutMe.css) y pueden ocupar todo el
// ancho hasta donde el marco de la foto cruza su renglón; solo se achican si
// aun así no caben.
const COUNTERS = { left: 300, top: 366, height: 92 };
function frameStartAt(v) {
	let start = Infinity;
	for (const shape of FRAME_SHAPES) {
		const points = shape.puntos?.map((point) => localPoint(BAND, point)) ?? [];
		points.forEach((a, index) => {
			const b = points[(index + 1) % points.length];
			if (a[1] === b[1] || (a[1] - v) * (b[1] - v) > 0) return;
			start = Math.min(start, a[0] + ((v - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
		});
	}
	return start;
}
const COUNTERS_MAX = Math.max(
	400,
	Math.min(frameStartAt(COUNTERS.top), frameStartAt(COUNTERS.top + COUNTERS.height), 1600) - COUNTERS.left - 16,
);

// En celular se ve solo la parte del marco (la derecha del diseño).
const MOBILE_CROP = { x0: 820, x1: STAGE_W, height: STAGE_H };

// Gráfica de experiencia (medidas de la segunda referencia): círculos
// alrededor de (1192, 600), el primero arriba, y los demás repartidos.
// Con 4 se giran un poco para que los nombres no choquen.
const CHART = { x: 1192, y: 600 };
const CIRCLE_LAYOUT = {
	3: { r: 195, d: 235, start: -78 },
	4: { r: 165, d: 245, start: -105 },
	5: { r: 142, d: 250, start: -78 },
};
const CIRCLE_COLORS = ["#4fabf3", "#1d55dd", "#3c93ec", "#2b76e6", "#62bdf7"];
const RINGS = [20, 36, 70, 106];
// Panel oscuro: su orilla izquierda baja de (1090, 0) a (0, 1010); arriba a
// la derecha deja ver el fondo, de (1660, 0) a (1920, 590).
const PANEL_POINTS = "1494.7,-375 2664.8,2280 -1370.6,2280";
// El recuadro queda tapado por el marco a la derecha: su sangrado solo sale
// por la izquierda (si no, asomaría en ventanas muy anchas).
const BAND_CLIP = {
	recuadro: {
		x: -design.sangrado,
		y: -design.sangrado,
		width: STAGE_W + design.sangrado,
		height: STAGE_H + 2 * design.sangrado,
	},
};

function chartCircles(count) {
	const layout = CIRCLE_LAYOUT[Math.min(5, Math.max(3, count))];
	return Array.from({ length: count }, (_, index) => {
		const degrees = layout.start + (index * 360) / count;
		const angle = (degrees * Math.PI) / 180;
		return {
			x: CHART.x + layout.d * Math.cos(angle),
			y: CHART.y + layout.d * Math.sin(angle),
			r: layout.r,
			angle,
			// Los de la izquierda llevan el nombre a la izquierda del número.
			side: Math.cos(angle) < -0.3 ? "left" : "right",
			color: CIRCLE_COLORS[index % CIRCLE_COLORS.length],
		};
	});
}

// Polígono central: cada punta apunta a su círculo y crece con los años.
function radarPoints(circles, skills) {
	return circles
		.map((circle, index) => {
			const reach = 34 + (128 * Math.min(skills[index].level, SKILL_MAX)) / SKILL_MAX;
			return `${(CHART.x + reach * Math.cos(circle.angle)).toFixed(1)},${(CHART.y + reach * Math.sin(circle.angle)).toFixed(1)}`;
		})
		.join(" ");
}

function rankFor(level, ranks) {
	let text = "";
	for (const rank of [...(ranks ?? [])].sort((a, b) => a.from - b.from)) {
		if (level >= rank.from) text = rank.text;
	}
	return text;
}

// 5 -> "005", con los ceros de la izquierda en gris claro (como en P3R).
function PaddedNumber({ value }) {
	if (value === null || value === undefined || value === "") return <span className="ab-counter-value">—</span>;
	const digits = String(Math.max(0, Math.round(Number(value) || 0))).padStart(3, "0");
	const zeros = digits.match(/^0+(?=\d)/)?.[0] ?? "";
	return (
		<span className="ab-counter-value">
			<span className="ab-zero">{zeros}</span>
			{digits.slice(zeros.length)}
		</span>
	);
}

// Número que cuenta desde 0 al abrir la gráfica.
function CountUp({ value, run, delay = 0 }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		const element = ref.current;
		if (!element) return undefined;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (!run || reduce || value === 0) {
			element.textContent = String(value);
			return undefined;
		}
		element.textContent = "0";
		const start = performance.now() + delay;
		let frame = requestAnimationFrame(function tick(now) {
			const t = Math.min(1, Math.max(0, (now - start) / 750));
			element.textContent = String(Math.round(value * (1 - (1 - t) ** 3)));
			if (t < 1) frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	}, [value, run, delay]);
	return <span ref={ref} />;
}

// Tamaño real de una imagen (para recortarla alrededor de su foco).
function useImageSize(src) {
	const [size, setSize] = useState(null);
	useEffect(() => {
		if (!src) return undefined;
		const image = new Image();
		image.onload = () => setSize({ src, w: image.naturalWidth, h: image.naturalHeight });
		image.src = src;
		return () => {
			image.onload = null;
		};
	}, [src]);
	return size?.src === src ? size : null;
}

function Chevron({ direction }) {
	return (
		<svg viewBox="0 0 40 48" aria-hidden="true" className="ab-chevron">
			<polygon points={direction === "left" ? "34,4 6,24 34,44 26,24" : "6,4 34,24 6,44 14,24"} />
		</svg>
	);
}

// LB ◎•• RB: cambian de faceta; los puntos dicen cuál es y llevan a cada una.
function ShiftRow({ facets, active, onSelect, disabled, text }) {
	// Tras un clic con el mouse (detail > 0) el botón suelta el foco: así ENTER
	// sigue siendo el botón Acción y no vuelve a "pulsar" LB/RB. Con el teclado
	// (Tab + ENTER, detail = 0) el foco se queda donde está.
	const pick = (index) => (event) => {
		onSelect(index);
		if (event.detail > 0) event.currentTarget.blur();
	};
	return (
		<div className={`ab-shift-row${disabled ? " is-disabled" : ""}`}>
			<button type="button" className="ab-shift" aria-label={text.prev} disabled={disabled} onClick={pick(active - 1)}>
				<Chevron direction="left" />
				<span className="ab-shift-key">LB</span>
			</button>
			<div className="ab-dots" role="group" aria-label={text.facetsLabel}>
				{facets.map((facet, index) => (
					<button
						key={facet.id}
						type="button"
						className={`ab-dot${index === active ? " active" : ""}`}
						aria-label={facet.name}
						aria-current={index === active ? "true" : undefined}
						disabled={disabled}
						onClick={pick(index)}
					/>
				))}
			</div>
			<button type="button" className="ab-shift" aria-label={text.next} disabled={disabled} onClick={pick(active + 1)}>
				<span className="ab-shift-key">RB</span>
				<Chevron direction="right" />
			</button>
		</div>
	);
}

// Textos de la faceta: sobre el recuadro girado (computadora) o como una
// tarjeta (celular). Las secciones son las franjas del diseño.
function FacetInfo({ facet, profile, text, mobile, width }) {
	const fit = (desktop, phone) => (mobile ? Math.max(120, width - phone) : desktop);
	const counters = facet.counters.map((value, index) => (
		<span key={index} className="ab-counter">
			<span className="ab-counter-label">{facet.counterLabels[index]}</span>
			<span className="ab-counter-dot" aria-hidden="true">
				·
			</span>
			<PaddedNumber value={value} />
		</span>
	));
	return (
		<div className="ab-info" key={facet.id}>
			<div className="ab-sec ab-sec-top">
				<div className="ab-name">
					<FitText max={fit(270, 150)}>{profile.givenNames}</FitText>
					<FitText max={fit(270, 150)}>{profile.familyNames}</FitText>
				</div>
				<span className="ab-slash" aria-hidden="true" />
				<div className="ab-since">
					<span className="ab-since-label">{text.since}</span>
					<span className="ab-since-value">{facet.since ?? "—"}</span>
				</div>
				{facet.tools.length ? (
					<div className="ab-tools">
						<span className="ab-tools-label">{text.tools}</span>
						<ul className="ab-tools-list">
							{facet.tools.map((tool) => (
								<li key={tool} className="ab-tool">
									<FitText max={fit(258, 90)}>{tool}</FitText>
								</li>
							))}
						</ul>
					</div>
				) : null}
			</div>

			<div className="ab-sec ab-sec-title">
				<img className="ab-title-icon" src={facet.icons.title} alt="" />
				<h2 className="ab-title-text">
					<FitText max={fit(600, 110)}>{facet.title}</FitText>
				</h2>
			</div>

			<div className="ab-sec ab-sec-branch">
				<img className="ab-branch-icon" src={facet.icons.branch} alt="" />
				<span className="ab-branch-label">{text.branch}</span>
				<span className="ab-branch-value">
					<FitText max={fit(460, 150)}>{facet.branch}</FitText>
				</span>
			</div>

			{/* Contadores: a lo ancho, hasta el marco de la foto (o la tarjeta, en celular) */}
			<div className="ab-sec ab-sec-counters">
				<div className="ab-counters">
					<FitText max={fit(COUNTERS_MAX, 36)}>{counters}</FitText>
				</div>
			</div>
		</div>
	);
}

// Círculos de la gráfica (en coordenadas del lienzo).
function ExperienceChart({ facet, open, text }) {
	const circles = chartCircles(facet.skills.length);
	const gradientId = `ab-radar-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
	return (
		<div className="ab-plot" aria-hidden="true">
			<svg className="ab-plot-svg" width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
				<defs>
					<linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
						<stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
						<stop offset="0.55" stopColor="#ffffff" stopOpacity="0.35" />
						<stop offset="1" stopColor="#ffffff" stopOpacity="0.7" />
					</linearGradient>
				</defs>
				{circles.map((circle, index) => (
					<circle
						key={`fill-${index}`}
						className="ab-circle"
						style={{ "--i": index, transformOrigin: `${circle.x}px ${circle.y}px` }}
						cx={circle.x}
						cy={circle.y}
						r={circle.r}
						fill={circle.color}
					/>
				))}
				{circles.map((circle, index) => (
					<g key={`rings-${index}`} className="ab-rings" style={{ "--i": index, transformOrigin: `${circle.x}px ${circle.y}px` }}>
						{RINGS.map((gap) => (
							<circle key={gap} cx={circle.x} cy={circle.y} r={circle.r + gap} />
						))}
					</g>
				))}
				<g className="ab-radar" style={{ transformOrigin: `${CHART.x}px ${CHART.y}px` }}>
					<polygon className="ab-radar-m" points={radarPoints(circles, facet.skills)} transform="translate(-5 3)" />
					<polygon className="ab-radar-c" points={radarPoints(circles, facet.skills)} transform="translate(5 -3)" />
					<polygon className="ab-radar-fill" points={radarPoints(circles, facet.skills)} fill={`url(#${gradientId})`} />
				</g>
			</svg>

			{circles.map((circle, index) => {
				const skill = facet.skills[index];
				return (
					<div
						key={skill.id}
						className={`ab-skill is-${circle.side}`}
						style={{
							left: circle.x,
							top: circle.y,
							"--r": `${circle.r}px`,
							"--i": index,
							"--digits": String(skill.level).length,
						}}>
						<div className="ab-skill-rot" style={{ transform: `rotate(${BAND.angle}deg)` }}>
							<span className="ab-skill-tag">
								{skill.icon ? <img className="ab-skill-icon" src={skill.icon} alt="" /> : <span className="ab-skill-accent" />}
								<span className="ab-skill-rank">{rankFor(skill.level, text.ranks)}</span>
							</span>
							<span className="ab-skill-years">
								<CountUp value={skill.level} run={open} delay={150 + index * 70} />
							</span>
							<span className="ab-skill-name">
								<FitText max={circle.r * (circle.side === "left" ? 1.9 : 2.25)}>{skill.label}</FitText>
							</span>
						</div>
					</div>
				);
			})}
		</div>
	);
}

// La gráfica en celular: el polígono pequeño junto al título y una lista de
// círculos en zigzag.
function MobileExperience({ facet, open, text }) {
	const circles = chartCircles(facet.skills.length);
	const reach = 170;
	return (
		<div className="ab-mx" aria-hidden="true">
			<div className="ab-mx-head">
				<div>
					<div className="ab-chart-title">{text.chartTitle}</div>
					<div className="ab-mx-sub">{facet.title}</div>
				</div>
				<svg className="ab-mx-radar" viewBox={`${CHART.x - 190} ${CHART.y - 190} 380 380`}>
					{circles.map((circle, index) => (
						<g key={index}>
							<line
								x1={CHART.x}
								y1={CHART.y}
								x2={CHART.x + reach * Math.cos(circle.angle)}
								y2={CHART.y + reach * Math.sin(circle.angle)}
							/>
							<circle
								cx={CHART.x + reach * Math.cos(circle.angle)}
								cy={CHART.y + reach * Math.sin(circle.angle)}
								r="16"
								fill={circle.color}
							/>
						</g>
					))}
					<polygon points={radarPoints(circles, facet.skills)} />
				</svg>
			</div>
			<ol className="ab-mx-list">
				{facet.skills.map((skill, index) => (
					<li key={skill.id} className="ab-mx-item" style={{ "--i": index, "--color": circles[index].color }}>
						<span className="ab-mx-circle">
							<CountUp value={skill.level} run={open} delay={150 + index * 70} />
						</span>
						<span className="ab-mx-text">
							<span className="ab-mx-name">{skill.label}</span>
							<span className="ab-mx-tag">
								{skill.icon ? <img className="ab-mx-icon" src={skill.icon} alt="" /> : <span className="ab-mx-accent" />}
								{rankFor(skill.level, text.ranks)}
							</span>
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}

export default function AboutMe() {
	const { t } = useI18n();
	const text = t.about;
	const { profile, facets } = usePortfolio();
	const { goBack } = useSafeBackNavigation("/");
	const { playHover, playConfirm, playBack } = usePersonaSfx();
	const viewport = useViewportSize();
	const mobile = useMediaQuery(MOBILE_QUERY);
	const [active, setActive] = useState(0);
	const [chartOpen, setChartOpen] = useState(false);
	const clipId = `ab-frame-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

	const count = facets.length;
	const facet = facets[active] ?? null;
	const photoSize = useImageSize(facet?.photo.src);

	// Elegir otra faceta (LB/RB y las flechas dan la vuelta al llegar al final).
	const select = (index) => {
		if (!count || chartOpen) return;
		const next = (index + count) % count;
		if (next !== active) playHover();
		setActive(next);
	};

	// Botón Acción (ENTER): gráfica de años de experiencia.
	const openChart = () => {
		if (!facet || chartOpen) return;
		playConfirm();
		setChartOpen(true);
	};

	// Botón Atrás (ESC): cierra la gráfica o regresa al menú.
	const handleBack = () => {
		playBack();
		if (chartOpen) setChartOpen(false);
		else goBack();
	};

	// Teclado: ← → ↑ ↓, Q/E, A/D, W/S, RePág/AvPág cambian de faceta;
	// ENTER (o Espacio) = botón Acción; ESC (o Retroceso) = botón Atrás.
	const keyHandler = useRef(null);
	useEffect(() => {
		keyHandler.current = (e) => {
			const key = e.key.toLowerCase();
			if ((e.key === "Enter" || e.key === " ") && focusedControlHandles(e)) return;
			if (e.key === "Escape" || e.key === "Backspace") {
				e.preventDefault();
				handleBack();
			} else if (chartOpen) {
				return;
			} else if (["arrowleft", "arrowup", "pageup", "q", "a", "w", "z"].includes(key)) {
				e.preventDefault();
				select(active - 1);
			} else if (["arrowright", "arrowdown", "pagedown", "e", "d", "s"].includes(key)) {
				e.preventDefault();
				select(active + 1);
			} else if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				openChart();
			}
		};
	});
	useEffect(() => {
		const listener = (e) => keyHandler.current?.(e);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	if (!facet) return <div className="ab-root" />;

	// Lienzo: en computadora cabe completo, centrado y pegado abajo; en
	// celular se ve solo el marco, a lo ancho. (Una ventana todavía sin
	// tamaño daría escala 0: se usa un mínimo.)
	let stage;
	if (mobile) {
		const cropWidth = MOBILE_CROP.x1 - MOBILE_CROP.x0;
		const scale = Math.max(0.05, Math.min(viewport.w / cropWidth, (viewport.h * 0.62) / MOBILE_CROP.height));
		const x = (viewport.w - cropWidth * scale) / 2 - MOBILE_CROP.x0 * scale;
		stage = { scale, x, y: 0, w: viewport.w, h: MOBILE_CROP.height * scale };
	} else {
		const scale = Math.max(0.05, Math.min(viewport.w / STAGE_W, viewport.h / STAGE_H));
		stage = { scale, x: (viewport.w - STAGE_W * scale) / 2, y: viewport.h - STAGE_H * scale, w: viewport.w, h: viewport.h };
	}
	const visible = {
		x0: -stage.x / stage.scale,
		y0: -stage.y / stage.scale,
		x1: (stage.w - stage.x) / stage.scale,
		y1: (stage.h - stage.y) / stage.scale,
	};

	// Foto: cubre el marco (y lo que se vea de su sangrado), con su foco a la vista.
	const photoBox = {
		x0: FRAME_BOX.x0,
		y0: Math.min(FRAME_BOX.y0, visible.y0),
		x1: Math.max(FRAME_BOX.x1, visible.x1),
		y1: Math.max(FRAME_BOX.y1, visible.y1),
	};
	const boxW = photoBox.x1 - photoBox.x0;
	const boxH = photoBox.y1 - photoBox.y0;
	let photo = { x: photoBox.x0, y: photoBox.y0, width: boxW, height: boxH, fit: "xMidYMid slice" };
	if (photoSize?.w && photoSize?.h) {
		const scale = Math.max(boxW / photoSize.w, boxH / photoSize.h);
		const width = photoSize.w * scale;
		const height = photoSize.h * scale;
		const [focusX, focusY] = facet.photo.focus;
		photo = {
			x: photoBox.x0 + ((boxW - width) * focusX) / 100,
			y: photoBox.y0 + ((boxH - height) * focusY) / 100,
			width,
			height,
			fit: "none",
		};
	}

	const shiftRow = <ShiftRow facets={facets} active={active} onSelect={select} disabled={chartOpen} text={text} />;
	const info = <FacetInfo facet={facet} profile={profile} text={text} mobile={mobile} width={viewport.w} />;

	const stageContent = (
		<div
			className="ab-stage"
			style={{ width: STAGE_W, height: STAGE_H, transform: `translate(${stage.x}px, ${stage.y}px) scale(${stage.scale})` }}>
			<VectorArt design={design} layers={["Fondo", "recuadro"]} clips={BAND_CLIP} />

			{mobile ? null : (
				<div
					className="ab-band"
					style={{ left: BAND.topLeft[0], top: BAND.topLeft[1], transform: `rotate(${BAND.angle}deg)` }}>
					{shiftRow}
					{info}
				</div>
			)}

			<VectorArt
				design={design}
				layers={["Marco", "Etiqueta"]}
				skip={["etiqueta", "ícono"]}
				defs={
					<clipPath id={clipId}>
						{FRAME_SHAPES.map((shape, index) => (
							<path key={index} d={shape.d} />
						))}
					</clipPath>
				}
				after={{
					Marco: (
						<image
							key={`${facet.id}-${facet.photo.src}`}
							className="ab-photo"
							href={facet.photo.src}
							x={photo.x}
							y={photo.y}
							width={photo.width}
							height={photo.height}
							preserveAspectRatio={photo.fit}
							clipPath={`url(#${clipId})`}
						/>
					),
				}}
			/>

			{/* Etiqueta: crece hacia la izquierda para que quepa el nombre */}
			<div className="ab-tag" style={{ left: TAG.topRight[0], top: TAG.topRight[1], transform: `rotate(${TAG.angle}deg)` }}>
				<div
					key={facet.id}
					className="ab-tag-box"
					style={{
						height: TAG.height,
						minWidth: TAG.width,
						background: TAG_SHAPE.relleno,
						paddingLeft: TAG_ICON.offset[0],
					}}>
					<img
						className="ab-tag-icon"
						src={facet.icons.label}
						alt=""
						style={{ width: TAG_ICON.size, height: TAG_ICON.size, marginTop: TAG_ICON.offset[1] }}
					/>
					<span className="ab-tag-text" style={{ lineHeight: `${TAG.height}px` }}>
						<FitText max={640}>{facet.name}</FitText>
					</span>
				</div>
			</div>

			{mobile ? null : (
				<div className={`ab-chart${chartOpen ? " open" : ""}`}>
					<svg className="ab-chart-back" width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
						<rect className="ab-chart-dim" x={-design.sangrado} y={-design.sangrado} width={STAGE_W + 2 * design.sangrado} height={STAGE_H + 2 * design.sangrado} />
						<polygon className="ab-chart-panel" points={PANEL_POINTS} />
					</svg>
					<ExperienceChart facet={facet} open={chartOpen} text={text} />
					<div
						className="ab-chart-title"
						aria-hidden="true"
						style={{ transform: `translate(-50%, -50%) rotate(${BAND.angle}deg)` }}>
						{text.chartTitle}
					</div>
				</div>
			)}
		</div>
	);

	const chartSummary = (
		<section className="ab-sr" aria-live="polite">
			{chartOpen ? (
				<>
					<h2>{fill(text.chartLabel, { facet: facet.title })}</h2>
					<ul>
						{facet.skills.map((skill) => (
							<li key={skill.id}>
								{skill.label}: {fill(text.level, { level: skill.level })} ({rankFor(skill.level, text.ranks)})
							</li>
						))}
					</ul>
				</>
			) : null}
		</section>
	);

	const helpBar = (
		<HelpBar
			title={chartOpen ? null : text.question}
			subtitle={text.guide}
			actionButton={chartOpen ? null : { text: text.experience, onClick: openChart }}
			backButton={{ text: text.back, onClick: handleBack }}
		/>
	);

	return (
		<div className={`ab-root${mobile ? " is-mobile" : ""}${chartOpen ? " chart-open" : ""}`}>
			<h1 className="ab-sr">
				{text.title}: {facet.name}
			</h1>
			{mobile ? (
				<div className="ab-scroll">
					{shiftRow}
					<div className="ab-art" style={{ height: stage.h }}>
						{stageContent}
					</div>
					{info}
					{chartOpen ? null : helpBar}
				</div>
			) : (
				<>
					{stageContent}
					{helpBar}
				</>
			)}

			{mobile ? (
				<div className={`ab-chart-mobile${chartOpen ? " open" : ""}`} aria-hidden={!chartOpen}>
					<MobileExperience facet={facet} open={chartOpen} text={text} />
					{chartOpen ? helpBar : null}
				</div>
			) : null}
			{chartSummary}
		</div>
	);
}
