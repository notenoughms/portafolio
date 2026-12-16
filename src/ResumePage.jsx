import { useEffect, useRef, useState } from "react";
import ArtStage from "./components/ArtStage";
import FitText from "./components/FitText";
import HelpBar from "./components/HelpBar";
import LottieSequence from "./components/LottieSequence";
import { sequenceFor } from "./data/animaciones";
import { MAX_STARS } from "./data/curriculum";
import { usePortfolio } from "./data/usePortfolio";
import { useI18n } from "./i18n";
import { fill } from "./i18n/config";
import { focusedControlHandles } from "./lib/keys";
import { MOBILE_QUERY, useMediaQuery } from "./lib/useMediaQuery";
import { usePersonaSfx } from "./lib/usePersonaSfx";
import { useSafeBackNavigation } from "./lib/useSafeBackNavigation";
import { useViewportSize } from "./lib/useViewportSize";
import "./ResumePage.css";

// Página "Currículum", copiada de los vínculos sociales de P3R.
//   - LISTA: una fila por trabajo (JOBS en portfolioData.js). El personaje
//     sostiene la carta (animación "lista" de src/data/animaciones.json).
//   - Detalle (botón Acción): la lista sale por el borde más cercano, el
//     personaje suelta la carta ("soltar") y entra el detalle del trabajo; la
//     carta flota y se mece mientras el personaje la muestra ("detalle").
//     LB/RB cambian de trabajo (la carta gira) y ↑↓ de puesto si hay varios.
// La interfaz va en lienzos de 1920×1080 que caben completos en la ventana:
// lo de la izquierda pegado a la izquierda y lo de la derecha a la derecha.
// El fondo, el personaje y la carta cubren la ventana (ArtStage).
const STAGE_W = 1920;
const STAGE_H = 1080;
const SEQUENCE = sequenceFor("curriculum");
// Carta del trabajo si animaciones.json no dice dónde va: donde la deja
// animaciones/currículum-transición.html.
const DEFAULT_CARD = { x: 888, y: 141, width: 193, height: 273, rotate: 0, layer: null };
const DEFAULT_FOCUS = [1000, 540];
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

// Duraciones en ms (las mismas que en ResumePage.css).
const MS = {
	out: 420, // una pantalla sale por los bordes
	flip: 640, // la carta gira al cambiar de trabajo (a la mitad cambian los textos)
	enter: 500, // después de la mitad del giro, los textos nuevos entran
	shift: 400, // cambio de puesto (solo lo de la derecha)
	hide: 420, // la carta se voltea antes de volver a la mano
	portrait: 520, // un retrato se desvanece mientras llega el otro
};
const duration = (value, reduce) => (reduce ? 0 : value);

// Filas de la LISTA: 5 a la vista, cada una 150 px más abajo y 25 px más a la
// derecha (sus bordes van inclinados 9.5°, como en la referencia).
const ROW = { top: 255, pitch: 150, left: 82, step: 25, visible: 5 };

// En celular las barras del detalle (lienzo de 880 px de ancho, de y = 130 a
// y = 405) se escalan al ancho de la pantalla.
const MOBILE_HEAD = { width: 880, top: 130, bottom: 405 };

const wrap = (index, count) => ((index % count) + count) % count;

function Chevron({ direction }) {
	return (
		<svg viewBox="0 0 40 48" aria-hidden="true" className="cv-chevron">
			<polygon points={direction === "left" ? "34,4 6,24 34,44 26,24" : "6,4 34,24 6,44 14,24"} />
		</svg>
	);
}

// Cartita de cada fila con su número romano.
function CardIcon({ numeral }) {
	return (
		<svg className="cv-card-icon" viewBox="0 0 64 92" aria-hidden="true">
			<rect className="cv-card-icon-body" x="4" y="4" width="56" height="84" rx="7" />
			<path className="cv-card-icon-curl" d="M4 66 Q17 68 21 88 H11 Q4 88 4 81 Z" />
			<text x="32" y="55" textAnchor="middle" textLength={numeral.length > 2 ? 48 : undefined} lengthAdjust="spacingAndGlyphs">
				{numeral}
			</text>
		</svg>
	);
}

const STAR_POINTS = "12,1.5 14.9,8.6 22.5,9.2 16.7,14.1 18.5,21.6 12,17.6 5.5,21.6 7.3,14.1 1.5,9.2 9.1,8.6";
function Stars({ count }) {
	return (
		<span className="cv-stars" aria-hidden="true">
			{Array.from({ length: MAX_STARS }, (_, index) => (
				<svg key={index} viewBox="0 0 24 24" className={index < count ? "is-on" : undefined} style={{ "--s": index }}>
					<polygon points={STAR_POINTS} />
				</svg>
			))}
		</span>
	);
}

// Carta del trabajo. mode: "reveal" (aparece y se voltea al frente), "flip"
// (gira una vuelta para cambiar de trabajo) o "hide" (se voltea al reverso).
// El reverso es del mismo color que la carta de las animaciones (#678bc8), así
// que no se nota cuando esta toma el lugar de aquella. Medidas: 200 × 284.
function JobCard({ job, card, className = "", style }) {
	return (
		<div className={`cv-card ${className}`.trim()} style={style} aria-hidden="true">
			<div className="cv-card-float">
				<div key={card.key} className={`cv-card-turn is-${card.mode}`}>
					<div className="cv-card-face cv-card-front">
						<img className="cv-card-art" src={job.card} alt="" />
						<svg className="cv-card-art-svg" viewBox="0 0 200 284" preserveAspectRatio="none">
							<path
								className="cv-card-frame"
								fillRule="evenodd"
								d="M8 0H192A8 8 0 0 1 200 8V276A8 8 0 0 1 192 284H8A8 8 0 0 1 0 276V8A8 8 0 0 1 8 0ZM16 12A4 4 0 0 0 12 16V268A4 4 0 0 0 16 272H184A4 4 0 0 0 188 268V16A4 4 0 0 0 184 12Z"
							/>
							<rect className="cv-card-line" x="12" y="12" width="176" height="260" rx="4" />
							<path className="cv-card-plaque" d="M12 256H50C56 226 144 226 150 256H188V272H12Z" />
						</svg>
						<span className="cv-card-numeral">{job.numeral}</span>
					</div>
					<div className="cv-card-face cv-card-back" />
				</div>
			</div>
		</div>
	);
}

// Título gris gigante de la LISTA, sobre la franja blanca de la animación y
// detrás del personaje ("debajoDelTexto" en animaciones.json).
function ListBanner({ text, leaving }) {
	return (
		<div className={`cv-banner-art${leaving ? " is-out" : ""}`}>
			<div className="cv-banner-text">{text}</div>
		</div>
	);
}

// Destellos de agua del fondo.
function Caustics() {
	return (
		<svg className="cv-caustics" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} width={STAGE_W} height={STAGE_H} aria-hidden="true">
			<defs>
				<filter id="cv-blur" x="-20%" y="-50%" width="140%" height="200%">
					<feGaussianBlur stdDeviation="18" />
				</filter>
			</defs>
			<g filter="url(#cv-blur)">
				<ellipse cx="260" cy="70" rx="260" ry="34" />
				<ellipse cx="760" cy="40" rx="200" ry="26" />
				<ellipse cx="520" cy="140" rx="150" ry="22" />
				<ellipse cx="1180" cy="90" rx="240" ry="30" />
				<ellipse cx="140" cy="230" rx="120" ry="18" />
			</g>
		</svg>
	);
}

// LB / RB del detalle.
function ShiftButtons({ text, onPrev, onNext, disabled }) {
	const press = (action) => (event) => {
		action();
		// Tras un clic con el mouse el botón suelta el foco (ENTER no lo vuelve a pulsar).
		if (event.detail > 0) event.currentTarget.blur();
	};
	return (
		<div className="cv-shift-row cv-in-left">
			<button type="button" className="cv-shift cv-shift-prev" aria-label={text.prev} disabled={disabled} onClick={press(onPrev)}>
				<Chevron direction="left" />
				<span className="cv-shift-key">LB</span>
			</button>
			<button type="button" className="cv-shift cv-shift-next" aria-label={text.next} disabled={disabled} onClick={press(onNext)}>
				<span className="cv-shift-key">RB</span>
				<Chevron direction="right" />
			</button>
		</div>
	);
}

// LISTA de puestos dentro de un trabajo (solo si hay más de uno).
function PositionList({ job, selected, onSelect, text, fitMax }) {
	return (
		<div className="cv-positions">
			<span className="cv-positions-title">{text.list}</span>
			<ul className="cv-positions-list" aria-label={text.positionsLabel}>
				{job.positions.map((item, index) => (
					<li key={item.id}>
						<button
							type="button"
							className={`cv-position${index === selected ? " active" : ""}`}
							aria-current={index === selected ? "true" : undefined}
							onClick={(event) => {
								onSelect(index);
								if (event.detail > 0) event.currentTarget.blur();
							}}>
							<FitText max={fitMax}>{item.name}</FitText>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

export default function ResumePage() {
	const { t } = useI18n();
	const text = t.resume;
	const { jobs } = usePortfolio();
	const { goBack } = useSafeBackNavigation("/");
	const { playHover, playConfirm, playBack } = usePersonaSfx();
	const viewport = useViewportSize();
	const mobile = useMediaQuery(MOBILE_QUERY);
	const reduce = useMediaQuery(REDUCE_QUERY);

	const count = jobs.length;
	const [screen, setScreen] = useState("list"); // "list" | "detail"
	const [leaving, setLeaving] = useState(false); // la pantalla sale por los bordes
	const [character, setCharacter] = useState("list"); // etapa del personaje (LottieSequence)
	const [card, setCard] = useState(null); // carta flotante: null | { mode, key }
	const [active, setActive] = useState(0); // trabajo elegido
	const [position, setPosition] = useState(0); // puesto elegido dentro del trabajo
	const [shown, setShown] = useState({ job: 0, position: 0 }); // lo que dicen los textos
	const [cardJob, setCardJob] = useState(0); // lo que muestra el frente de la carta
	const [swap, setSwap] = useState(null); // cambio en curso: { key, kind, job, position }
	const [outgoing, setOutgoing] = useState(null); // retrato que se desvanece
	const swapCount = useRef(0);
	const scrollRef = useRef(null);

	// Personaje: la animación vertical en celular (si existe); si no, la horizontal.
	const variant = (mobile && SEQUENCE.vertical) || SEQUENCE.horizontal;
	const cardRect = SEQUENCE.horizontal?.card ?? DEFAULT_CARD;
	const locked = leaving || character === "release" || character === "return";

	const textJob = jobs[shown.job] ?? jobs[0];
	const textPosition = textJob?.positions[shown.position] ?? textJob?.positions[0];
	const targetJob = jobs[active] ?? jobs[0];
	const targetPosition = targetJob?.positions[position] ?? targetJob?.positions[0];
	const portrait = targetJob ? { key: `${targetJob.id}/${targetPosition.id}`, src: targetPosition.portrait } : null;

	// ── LISTA ──
	const selectRow = (index) => {
		if (!count || screen !== "list" || locked) return;
		const next = wrap(index, count);
		if (next !== active) playHover();
		setActive(next);
	};

	// Botón Acción: la lista sale, el personaje suelta la carta y entra el detalle.
	const openDetail = () => {
		if (!count || screen !== "list" || locked) return;
		playConfirm();
		setPosition(0);
		setShown({ job: active, position: 0 });
		setCardJob(active);
		setSwap(null);
		setOutgoing(null);
		setLeaving(true);
		setCharacter("release");
	};

	// ── Detalle ──
	const changeJob = (index) => {
		if (screen !== "detail" || locked || count < 2) return;
		const next = wrap(index, count);
		if (next === active) return;
		playHover();
		const key = ++swapCount.current;
		setOutgoing({ key, src: portrait.src });
		setActive(next);
		setPosition(0);
		// phase "out": salen los textos; "in": entran los nuevos. dir: 1 con RB, -1 con LB.
		setSwap({ key, kind: "job", phase: "out", dir: index < active ? -1 : 1, job: next, position: 0 });
		if (card) setCard({ mode: "flip", key });
	};

	const changePosition = (index) => {
		// Mientras cambia de trabajo (LB/RB) no se cambia de puesto.
		if (screen !== "detail" || locked || swap?.kind === "job") return;
		const total = targetJob.positions.length;
		if (total < 2) return;
		const next = wrap(index, total);
		if (next === position) return;
		playHover();
		const key = ++swapCount.current;
		setOutgoing({ key, src: portrait.src });
		setPosition(next);
		setSwap({ key, kind: "position", job: active, position: next });
	};

	// Botón Atrás: del detalle a la lista; de la lista al menú.
	const handleBack = () => {
		if (locked) return;
		playBack();
		if (screen === "detail") {
			setLeaving(true);
			setCard((current) => current && { ...current, mode: "hide" });
		} else {
			goBack();
		}
	};

	// La animación del personaje terminó de soltar la carta o de recogerla.
	const onCharacterDone = (stage) => {
		if (stage === "release") {
			setCharacter("detail");
			setCard({ mode: "reveal", key: 0 });
		} else {
			setCharacter("list");
		}
	};

	// Cuando la pantalla termina de salir entra la otra (al regresar, la carta
	// ya volteada vuelve a la mano: "soltar" al revés).
	useEffect(() => {
		if (!leaving) return undefined;
		const toDetail = screen === "list";
		const id = setTimeout(
			() => {
				setLeaving(false);
				if (toDetail) {
					setScreen("detail");
				} else {
					setScreen("list");
					setCard(null);
					setCharacter("return");
				}
			},
			duration(toDetail ? MS.out : Math.max(MS.out, MS.hide), reduce),
		);
		return () => clearTimeout(id);
	}, [leaving, screen, reduce]);

	// En celular cada pantalla empieza desde arriba.
	useEffect(() => {
		if (scrollRef.current) scrollRef.current.scrollTop = 0;
	}, [screen]);

	// Cambio de trabajo: los textos salen y, a la mitad del giro (la carta de
	// canto), cambian el frente de la carta y los textos, que entran. Cambio de
	// puesto: solo lo de la derecha se corre y se corrige al final.
	useEffect(() => {
		if (!swap) return undefined;
		let id;
		if (swap.kind === "job" && swap.phase === "out") {
			id = setTimeout(() => {
				setCardJob(swap.job);
				setShown({ job: swap.job, position: swap.position });
				setSwap({ ...swap, phase: "in" });
			}, duration(MS.flip / 2, reduce));
		} else if (swap.kind === "job") {
			id = setTimeout(() => setSwap(null), duration(MS.enter, reduce));
		} else {
			id = setTimeout(() => {
				setShown({ job: swap.job, position: swap.position });
				setSwap(null);
			}, duration(MS.shift, reduce));
		}
		return () => clearTimeout(id);
	}, [swap, reduce]);

	useEffect(() => {
		if (!outgoing) return undefined;
		const id = setTimeout(() => setOutgoing(null), duration(MS.portrait, reduce));
		return () => clearTimeout(id);
	}, [outgoing, reduce]);

	// Teclado. LISTA: ↑↓ (W/S, Q/E...) eligen; ENTER (o Espacio) = botón Acción.
	// Detalle: ←→, Q/E, A/D, RePág/AvPág = LB/RB; ↑↓ (W/S) cambian de puesto.
	// ESC (o Retroceso) = botón Atrás.
	const keyHandler = useRef(null);
	useEffect(() => {
		keyHandler.current = (e) => {
			const key = e.key.toLowerCase();
			if ((e.key === "Enter" || e.key === " ") && focusedControlHandles(e)) return;
			if (e.key === "Escape" || e.key === "Backspace") {
				e.preventDefault();
				handleBack();
				return;
			}
			const prev = ["arrowleft", "arrowup", "pageup", "q", "a", "w", "z"].includes(key);
			const next = ["arrowright", "arrowdown", "pagedown", "e", "d", "s"].includes(key);
			if (screen === "list") {
				if (prev || next) {
					e.preventDefault();
					selectRow(active + (prev ? -1 : 1));
				} else if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					openDetail();
				}
				return;
			}
			if (["arrowleft", "pageup", "q", "a"].includes(key)) {
				e.preventDefault();
				changeJob(active - 1);
			} else if (["arrowright", "pagedown", "e", "d"].includes(key)) {
				e.preventDefault();
				changeJob(active + 1);
			} else if (["arrowup", "w", "z"].includes(key)) {
				e.preventDefault();
				changePosition(position - 1);
			} else if (["arrowdown", "s"].includes(key)) {
				e.preventDefault();
				changePosition(position + 1);
			}
		};
	});
	useEffect(() => {
		const listener = (e) => keyHandler.current?.(e);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	// Lienzos de la interfaz: caben completos; el izquierdo pegado a la
	// izquierda y el derecho a la derecha, centrados en vertical.
	const scale = Math.max(0.05, Math.min(viewport.w / STAGE_W, viewport.h / STAGE_H));
	const offsetY = (viewport.h - STAGE_H * scale) / 2;
	const leftStage = { transform: `translate(0px, ${offsetY}px) scale(${scale})` };
	const rightStage = { transform: `translate(${viewport.w - STAGE_W * scale}px, ${offsetY}px) scale(${scale})` };

	const showCard = card && jobs[cardJob];
	const art = (
		<ArtStage
			width={variant?.width ?? STAGE_W}
			height={variant?.height ?? STAGE_H}
			focus={variant?.focus ?? DEFAULT_FOCUS}
			className="cv-art">
			<div className="cv-art-bg" />
			<Caustics />
			<LottieSequence
				list={variant?.list}
				release={variant?.release}
				detail={variant?.detail}
				width={variant?.width}
				height={variant?.height}
				stage={character}
				onDone={onCharacterDone}
				splitAfter={variant?.textBelow}
				dropInDetail={cardRect.layer}
				between={
					screen === "list" && variant?.orientation !== "vertical" ? (
						<ListBanner text={text.banner} leaving={leaving} />
					) : null
				}
			/>
			{showCard && !mobile ? (
				<JobCard
					job={jobs[cardJob]}
					card={card}
					style={{
						left: cardRect.x,
						top: cardRect.y,
						width: cardRect.width,
						height: cardRect.height,
						transform: `rotate(${cardRect.rotate}deg)`,
					}}
				/>
			) : null}
		</ArtStage>
	);

	if (!count || !textJob) {
		return (
			<div className={`cv-root${mobile ? " is-mobile" : ""}`}>
				{art}
				<HelpBar backButton={{ text: text.back, onClick: handleBack }} />
			</div>
		);
	}

	// ── LISTA ──
	const firstRow = Math.min(Math.max(0, active - 2), Math.max(0, count - ROW.visible));
	const rows = (
		<ol className="cv-list" aria-label={text.listLabel}>
			{jobs.map((item, index) => {
				const slot = index - firstRow;
				const inView = mobile || (slot >= 0 && slot < ROW.visible);
				const isActive = index === active;
				const place = mobile ? null : { top: ROW.top + slot * ROW.pitch, left: ROW.left + slot * ROW.step };
				return (
					<li
						key={item.id}
						className={`cv-row${isActive ? " active" : ""}${inView ? "" : " is-hidden"}`}
						style={{ "--i": mobile ? index : Math.max(0, slot), ...place }}>
						<button
							type="button"
							className="cv-row-button"
							tabIndex={inView ? 0 : -1}
							aria-current={isActive ? "true" : undefined}
							onPointerEnter={(event) => {
								if (event.pointerType === "mouse") selectRow(index);
							}}
							onFocus={(event) => {
								if (event.currentTarget.matches(":focus-visible")) selectRow(index);
							}}
							onClick={() => {
								// En pantallas táctiles el primer toque solo elige la fila.
								if (!isActive) selectRow(index);
								else openDetail();
							}}>
							<span className="cv-row-edge" aria-hidden="true" />
							<span className="cv-row-bg" aria-hidden="true" />
							<CardIcon numeral={item.numeral} />
							<span className="cv-row-name">
								<FitText max={mobile ? 180 : 270}>{item.title}</FitText>
							</span>
							<span className="cv-row-years">
								<span className="cv-row-years-label">{text.years}</span>
								<span className="cv-row-years-value">{item.years}</span>
							</span>
							<span className="cv-row-bar">
								<FitText max={mobile ? 300 : 490}>{item.company}</FitText>
							</span>
						</button>
					</li>
				);
			})}
		</ol>
	);
	const scrollbar =
		!mobile && count > ROW.visible ? (
			<div className="cv-scrollbar" aria-hidden="true">
				<span
					className="cv-scrollbar-thumb"
					style={{ top: `${(firstRow / count) * 100}%`, height: `${(ROW.visible / count) * 100}%` }}
				/>
			</div>
		) : null;

	// ── Detalle ──
	// Fase del cambio de trabajo ("out" o "in"): reinicia las animaciones de los textos.
	const jobPhase = swap?.kind === "job" ? swap.phase : null;
	const jobKey = jobPhase ? `${swap.key}-${jobPhase}` : "fijo";
	const jobClass = jobPhase ? ` is-${jobPhase}` : "";
	const jobStyle = jobPhase ? { "--dir": swap.dir } : undefined;
	const positionsCursor = shown.job === active ? position : shown.position;
	const head = (
		<div className="cv-head cv-in-left">
			<svg className="cv-head-shapes" width="900" height="420" viewBox="0 0 900 420" aria-hidden="true">
				<polygon className="cv-head-white" points="-60,146 852,146 793,395 -60,395" />
				<polygon className="cv-head-black" points="-60,146 832,146 816,250 -60,250" />
			</svg>
			<div key={`head-${jobKey}`} className={`cv-head-text${jobClass}`} style={jobStyle}>
				<p className="cv-company">
					<FitText max={660}>{textJob.company}</FitText>
				</p>
				<span className="cv-tag">
					<span>{text.position}</span>
				</span>
				<h2 className="cv-job-title">
					<FitText max={300}>{textJob.title}</FitText>
				</h2>
				<span className="cv-years-label">{text.years}</span>
				<span className="cv-years-value">
					<FitText max={210}>{textJob.years}</FitText>
				</span>
				<Stars count={textJob.stars} />
			</div>
		</div>
	);
	const leftColumn = (
		<div className="cv-left-column cv-in-left">
			<div key={`left-${jobKey}`} className={`cv-left-text${jobClass}`} style={jobStyle}>
				<p className="cv-description">{textJob.description}</p>
				{textJob.positions.length > 1 ? (
					<PositionList
						job={textJob}
						selected={positionsCursor}
						onSelect={changePosition}
						text={text}
						fitMax={mobile ? 232 : 310}
					/>
				) : null}
			</div>
		</div>
	);
	const portraits = (
		<div className="cv-portraits cv-in-right">
			{outgoing ? <img key={`out-${outgoing.key}`} className="cv-portrait is-leaving" src={outgoing.src} alt="" /> : null}
			<img key={portrait.key} className={`cv-portrait${outgoing ? " is-arriving" : ""}`} src={portrait.src} alt="" />
		</div>
	);
	const box = (
		<div className="cv-box-wrap cv-in-right">
			<div
				key={swap ? `box-${swap.key}-${swap.phase ?? "puesto"}` : "box"}
				className={`cv-box${jobPhase ? ` is-job-${jobPhase}` : swap ? " is-drifting" : ""}`}>
				<svg className="cv-box-accent" viewBox="0 0 400 80" aria-hidden="true">
					<polygon points="10,70 362,6 304,72" />
				</svg>
				<h3 className="cv-position-name">
					<FitText max={mobile ? 300 : 680}>{textPosition.name}</FitText>
				</h3>
				<p className="cv-position-text">{textPosition.activities}</p>
			</div>
		</div>
	);
	const shift = (
		<ShiftButtons
			text={text}
			disabled={count < 2}
			onPrev={() => changeJob(active - 1)}
			onNext={() => changeJob(active + 1)}
		/>
	);
	const banner = (
		<h1 className="cv-banner cv-in-left">
			<FitText max={mobile ? 330 : 800}>{text.banner}</FitText>
		</h1>
	);

	const helpBar =
		screen === "list" ? (
			<HelpBar
				title={text.question}
				subtitle={text.guide}
				actionButton={{ text: text.confirm, onClick: openDetail }}
				backButton={{ text: text.back, onClick: handleBack }}
			/>
		) : (
			<HelpBar backButton={{ text: text.back, onClick: handleBack }} />
		);

	const summary = (
		<p className="cv-sr" aria-live="polite">
			{screen === "detail"
				? `${textJob.title}, ${textJob.company}. ${fill(text.yearsLabel, { years: textJob.years })}. ${textPosition.name}.`
				: ""}
		</p>
	);

	const screenClass = `cv-screen cv-${screen}-screen${leaving ? " is-out" : ""}`;

	if (mobile) {
		// Las barras del detalle se ven igual que en computadora, escaladas al ancho.
		const headScale = viewport.w / MOBILE_HEAD.width;
		const mobileHead = (
			<div className="cv-m-fit" style={{ height: (MOBILE_HEAD.bottom - MOBILE_HEAD.top) * headScale }}>
				<div
					className="cv-m-fit-inner"
					style={{
						width: MOBILE_HEAD.width,
						height: MOBILE_HEAD.bottom,
						transform: `scale(${headScale}) translateY(${-MOBILE_HEAD.top}px)`,
					}}>
					{head}
				</div>
			</div>
		);
		return (
			<div className="cv-root is-mobile">
				{art}
				<div ref={scrollRef} className={`cv-scroll ${screenClass}`}>
					{screen === "list" ? (
						<>
							<h1 className="cv-list-title cv-in-left">{text.list}</h1>
							{rows}
						</>
					) : (
						<>
							{shift}
							{banner}
							{mobileHead}
							{showCard ? <JobCard job={jobs[cardJob]} card={card} className="cv-card-inline" /> : <div className="cv-card-spacer" />}
							{leftColumn}
							<div className="cv-right-mobile">
								{portraits}
								{box}
							</div>
						</>
					)}
					{helpBar}
				</div>
				{summary}
			</div>
		);
	}

	return (
		<div className="cv-root">
			{art}
			{screen === "list" ? (
				<div className={screenClass}>
					<div className="cv-stage" style={leftStage}>
						<h1 className="cv-list-title cv-in-left">{text.list}</h1>
						{rows}
						{scrollbar}
					</div>
				</div>
			) : (
				<div className={screenClass}>
					<div className="cv-stage" style={rightStage}>
						{portraits}
						{box}
					</div>
					<div className="cv-stage" style={leftStage}>
						{banner}
						{head}
						{leftColumn}
						{shift}
					</div>
				</div>
			)}
			{helpBar}
			{summary}
		</div>
	);
}
