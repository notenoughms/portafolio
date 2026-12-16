import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import HelpBar from "./components/HelpBar";
import { useI18n } from "./i18n";
import { LANGUAGES, localizePath, rememberLanguage, stripLang } from "./i18n/config";
import { focusedControlHandles } from "./lib/keys";
import { usePersonaSfx, useSoundMuted } from "./lib/usePersonaSfx";
import { useSafeBackNavigation } from "./lib/useSafeBackNavigation";

// En pantallas horizontales la página es un lienzo de 1920×1080 (las medidas
// de la referencia) que se escala para caber en la ventana.
const STAGE_W = 1920;
const STAGE_H = 1080;

// Disco azul: centro (1548, -40), radio 945 (medidos en la referencia).
const DISC = { x: 1548, y: -40, r: 945 };

// El título gigante va sobre un arco concéntrico al disco: la línea base a
// 1300 px del centro, empezando a 160° y avanzando en sentido antihorario,
// así las letras quedan "de pie" con la parte de arriba hacia el disco.
const ARC_RADIUS = 1300;
const ARC_START = 160;
function arcPoint(degrees) {
	const angle = (degrees * Math.PI) / 180;
	return `${(DISC.x + ARC_RADIUS * Math.cos(angle)).toFixed(1)} ${(DISC.y + ARC_RADIUS * Math.sin(angle)).toFixed(1)}`;
}
const ARC_PATH = `M ${arcPoint(ARC_START)} A ${ARC_RADIUS} ${ARC_RADIUS} 0 1 0 ${arcPoint(
	ARC_START - 180,
)} A ${ARC_RADIUS} ${ARC_RADIUS} 0 1 0 ${arcPoint(ARC_START)}`;

// Opciones: centro vertical, borde derecho (desde la derecha del lienzo), giro
// y tono cuando no están activas. Van alineadas a la derecha para que los
// textos largos ("LANGUE : ESPAGNOL") crezcan hacia dentro del disco.
const ROWS = [
	{ id: "audio", top: 175, right: 150, rotate: -7, tint: "#bee6ff" },
	{ id: "language", top: 360, right: 60, rotate: -9, tint: "#60d9fe" },
];

function stageScale() {
	return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
}

function Chevron({ direction }) {
	return (
		<svg viewBox="0 0 40 48" aria-hidden="true">
			<polygon
				points={direction === "left" ? "34,4 6,24 34,44 26,24" : "6,4 34,24 6,44 14,24"}
			/>
		</svg>
	);
}

export default function Settings() {
	const { t, lang } = useI18n();
	const text = t.settings;
	const location = useLocation();
	const navigate = useNavigate();
	const { goBack } = useSafeBackNavigation("/");
	const { playHover, playConfirm, playBack, playToggle } = usePersonaSfx();
	const [muted, setMuted] = useSoundMuted();
	// Al cambiar de idioma la página se vuelve a montar: se conserva la opción activa.
	const [active, setActive] = useState(() => (location.state?.focus === "language" ? 1 : 0));
	const [scale, setScale] = useState(stageScale);

	useEffect(() => {
		const onResize = () => setScale(stageScale());
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);

	const values = {
		audio: { current: muted ? text.off : text.on, options: [text.on, text.off] },
		language: {
			current: text.languages[lang],
			options: LANGUAGES.map((code) => text.languages[code]),
		},
	};

	const activate = (index) => {
		if (index !== active) playHover();
		setActive(index);
	};

	const changeAudio = () => {
		if (muted) {
			setMuted(false);
			playToggle();
		} else {
			playBack(); // suena antes de silenciar
			setMuted(true);
		}
	};

	const changeLanguage = (step) => {
		const index = LANGUAGES.indexOf(lang);
		const next = LANGUAGES[(index + step + LANGUAGES.length) % LANGUAGES.length];
		playConfirm();
		rememberLanguage(next);
		navigate(localizePath(next, stripLang(location.pathname)), {
			replace: true,
			state: { focus: "language" },
		});
	};

	// step: -1 = opción anterior, 1 = siguiente (en AUDIO solo hay dos: alterna).
	const change = (rowId, step) => {
		if (rowId === "audio") changeAudio();
		else changeLanguage(step);
	};

	// Botón Atrás (tecla ESC).
	const handleBack = () => {
		playBack();
		goBack();
	};

	// Botón Acción (tecla ENTER): cambia el valor de la opción seleccionada.
	const changeActive = () => change(ROWS[active].id, 1);

	// Teclado: ↑↓ eligen opción; ←→ cambian su valor;
	// ENTER (o Espacio) = botón Acción; ESC (o Retroceso) = botón Atrás.
	const keyHandler = useRef(null);
	useEffect(() => {
		keyHandler.current = (e) => {
			const key = e.key.toLowerCase();
			if ((e.key === "Enter" || e.key === " ") && focusedControlHandles(e)) return;
			if (e.key === "ArrowUp" || key === "w" || key === "z") {
				e.preventDefault();
				activate(Math.max(0, active - 1));
			} else if (e.key === "ArrowDown" || key === "s") {
				e.preventDefault();
				activate(Math.min(ROWS.length - 1, active + 1));
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				change(ROWS[active].id, -1);
			} else if (e.key === "ArrowRight") {
				e.preventDefault();
				change(ROWS[active].id, 1);
			} else if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				changeActive();
			} else if (e.key === "Escape" || e.key === "Backspace") {
				e.preventDefault();
				handleBack();
			}
		};
	});
	useEffect(() => {
		const listener = (e) => keyHandler.current?.(e);
		window.addEventListener("keydown", listener);
		return () => window.removeEventListener("keydown", listener);
	}, []);

	const activeRow = ROWS[active];

	return (
		<div className="set-root">
			<style>{CSS}</style>

			<div className="set-stage" style={{ "--s": scale }}>
				<svg
					className="set-arc"
					viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
					width={STAGE_W}
					height={STAGE_H}
					aria-hidden="true">
					<defs>
						<path id="set-arc-path" d={ARC_PATH} />
					</defs>
					<text>
						<textPath href="#set-arc-path">{text.title}</textPath>
					</text>
				</svg>
				<div className="set-disc" aria-hidden="true" />

				<h1 className="set-heading">{text.title}</h1>

				<div className="set-panel" role="list">
					{ROWS.map((row, index) => {
						const isActive = index === active;
						const value = values[row.id];
						const longest = Math.max(...value.options.map((option) => option.length));
						const label = row.id === "audio" ? text.audio : text.language;
						return (
							<div
								key={row.id}
								role="listitem"
								className={`set-row${isActive ? " active" : ""}`}
								style={{
									"--top": `${row.top}px`,
									"--right": `${row.right}px`,
									"--rot": `${row.rotate}deg`,
									"--tint": row.tint,
								}}
								onMouseEnter={() => activate(index)}>
								<span className="set-word">
									<span className="set-shadow-tri" />
									<span className="set-highlight" />
									<span className="set-text">
										<span className="set-label">{label}</span>
										<button
											type="button"
											className="set-arrow"
											aria-label={`${label} ${text.previous}`}
											onClick={() => {
												activate(index);
												change(row.id, -1);
											}}>
											<Chevron direction="left" />
										</button>
										<button
											type="button"
											className="set-value"
											style={{ "--chars": longest }}
											aria-label={`${label} ${value.current}`}
											onClick={() => {
												activate(index);
												change(row.id, 1);
											}}>
											{value.current}
										</button>
										<button
											type="button"
											className="set-arrow"
											aria-label={`${label} ${text.next}`}
											onClick={() => {
												activate(index);
												change(row.id, 1);
											}}>
											<Chevron direction="right" />
										</button>
									</span>
								</span>
							</div>
						);
					})}
				</div>

			</div>

			{/* Abajo a la derecha: el mismo menú que la página principal,
			    fuera del lienzo escalado para quedar en la esquina de la pantalla. */}
			<HelpBar
				descKey={activeRow.id}
				title={text.help[activeRow.id]}
				subtitle={text.helpSubtitle}
				actionButton={{ text: text.change, onClick: changeActive }}
				backButton={{ text: text.back, onClick: handleBack }}
			/>
		</div>
	);
}

// Colores sólidos medidos en la referencia (captura de 1920×1080).
const CSS = `
  .set-root {
    --disc: #06138c;
    --navy: #070946;
    --red: #ff1c03;
    --pink: #ff5fa8;
    position: relative;
    width: 100vw;
    height: 100dvh;
    min-height: 100vh;
    overflow: hidden;
    background: #ffffff;
    font-family: 'Montserrat', sans-serif;
  }

  .set-stage {
    position: absolute;
    top: 0;
    left: 0;
    width: ${STAGE_W}px;
    height: ${STAGE_H}px;
    transform: scale(var(--s, 1));
    transform-origin: top left;
  }

  /* Título gigante en curva, por debajo del disco */
  .set-arc {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
    pointer-events: none;
    user-select: none;
  }
  .set-arc text {
    font-family: 'Montserrat', sans-serif;
    font-size: 500px;
    font-weight: 900;
    letter-spacing: -0.02em;
    fill: #000000;
  }

  .set-disc {
    position: absolute;
    left: ${DISC.x - DISC.r}px;
    top: ${DISC.y - DISC.r}px;
    width: ${DISC.r * 2}px;
    height: ${DISC.r * 2}px;
    border-radius: 50%;
    background: var(--disc);
  }

  /* Solo en celular (en escritorio el título va en curva) */
  .set-heading { display: none; }

  .set-panel {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  /* ── Opciones ── */
  .set-row {
    position: absolute;
    right: var(--right);
    top: var(--top);
    transform: translateY(-50%);
    font-size: 82px;
    pointer-events: auto;
  }
  .set-row.active { z-index: 2; }

  .set-word {
    --pad: 0.2em 0.6em 0.14em 1em;
    /* cuña blanca: delgada a la izquierda, ancha a la derecha */
    --wedge: polygon(0% 62%, 100% 0%, 90% 100%);
    position: relative;
    display: inline-block;
    padding: var(--pad);
    transform: rotate(var(--rot));
    transform-origin: right center;
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .set-row.active .set-word {
    transform: rotate(calc(var(--rot) - 2deg)) scale(1.1);
  }

  .set-highlight,
  .set-shadow-tri {
    position: absolute;
    inset: 0;
    clip-path: var(--wedge);
    transform-origin: left center;
    pointer-events: none;
  }
  .set-highlight {
    z-index: 1;
    background: #ffffff;
    transform: scaleX(0);
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .set-shadow-tri {
    z-index: 0;
    background: var(--pink);
    transform: translate(0.06em, -0.06em) scaleX(0);
    transition: transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .set-row.active .set-highlight { transform: scaleX(1); }
  .set-row.active .set-shadow-tri { transform: translate(0.06em, -0.06em) scaleX(1); }

  .set-text {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 0.12em;
    font-style: italic;
    font-weight: 900;
    line-height: 0.9;
    letter-spacing: -0.035em;
    white-space: nowrap;
    text-transform: uppercase;
    color: var(--tint);
    text-shadow: 0 0.04em 0 #000a5c;
    transition: color 0.12s ease;
  }
  .set-row.active .set-text {
    color: var(--red);
    text-shadow: -0.08em 0.1em 0 #000000;
  }
  .set-label { margin-right: 0.18em; }

  .set-arrow,
  .set-value {
    font: inherit;
    color: inherit;
    letter-spacing: inherit;
    text-shadow: inherit;
    text-transform: inherit;
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }
  .set-value {
    min-width: calc(var(--chars) * 0.64em);
    text-align: center;
  }
  .set-arrow svg {
    display: block;
    width: 0.5em;
    height: 0.6em;
    fill: var(--red);
    stroke: #ffffff;
    stroke-width: 3;
    stroke-linejoin: round;
    transition: transform 0.15s ease;
  }
  .set-arrow:hover svg { transform: scale(1.2); }
  .set-arrow:focus-visible,
  .set-value:focus-visible { outline: 3px solid #60d9fe; outline-offset: 4px; }

  /* ── Celular y pantallas verticales ── */
  @media (max-width: 900px), (max-aspect-ratio: 1/1) {
    .set-root { overflow-y: auto; }
    .set-stage {
      position: static;
      width: auto;
      height: auto;
      transform: none;
      padding-bottom: 24px;
    }
    .set-arc,
    .set-disc { display: none; }

    .set-heading {
      display: block;
      margin: 48px 0 18px 12px;
      font-size: min(13vw, 96px);
      font-weight: 900;
      line-height: 0.9;
      letter-spacing: -0.04em;
      color: #000000;
      transform: rotate(-6deg);
      transform-origin: left;
      white-space: nowrap;
    }

    .set-panel {
      position: static;
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 34px;
      margin: 0 12px;
      padding: 48px 8px;
      border-radius: 36px;
      background: var(--disc);
    }
    .set-row {
      position: static;
      transform: none;
      font-size: min(6.4vw, 44px);
    }

    /* El menú inferior derecho va al final de la columna */
    .set-root .help-bar {
      position: static;
      padding-top: 28px;
      padding-bottom: 28px;
    }
  }
`;
