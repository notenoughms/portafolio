import { useEffect, useRef, useState } from "react";
import ArtStage from "./components/ArtStage";
import HelpBar from "./components/HelpBar";
import LottieAnimation from "./components/LottieAnimation";
import { sceneFor } from "./data/animaciones";
import { SOCIAL_ART } from "./data/redes";
import { usePortfolio } from "./data/usePortfolio";
import { useI18n } from "./i18n";
import { focusedControlHandles } from "./lib/keys";
import { MOBILE_QUERY, useMediaQuery } from "./lib/useMediaQuery";
import { usePersonaSfx } from "./lib/usePersonaSfx";
import { useSafeBackNavigation } from "./lib/useSafeBackNavigation";
import { useViewportSize } from "./lib/useViewportSize";

// Página "Redes", copiada de la pantalla de estado del equipo de P3R.
// En pantallas horizontales hay dos lienzos de 1920×1080 (las medidas de la
// referencia):
//   - el de arte (imagen del vidrio, animación Lottie con su anillo y el texto
//     del anillo) cubre toda la ventana, recortándose si hace falta;
//   - el de la interfaz (franja LB/RB y filas) cabe completo en la ventana.
const STAGE_W = 1920;
const STAGE_H = 1080;
const SCENE = sceneFor("redes");

// El texto gris del anillo va sobre un arco concéntrico al anillo de la
// animación ("anillo" en animaciones.json): empieza en el ángulo "inicio" y
// avanza en sentido antihorario, así baja por el lado izquierdo con la parte
// de arriba de las letras hacia el centro.
function ringTextPath({ x, y, radius, start }) {
	const point = (degrees) => {
		const angle = (degrees * Math.PI) / 180;
		return `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y + radius * Math.sin(angle)).toFixed(1)}`;
	};
	return `M ${point(start)} A ${radius} ${radius} 0 1 0 ${point(start - 180)} A ${radius} ${radius} 0 1 0 ${point(start)}`;
}

// Punto del lienzo de arte que se mantiene a la vista al recortarlo, si
// animaciones.json no dice otro ("enfoque"): el personaje (a la derecha en
// horizontal, al centro en vertical).
const ART_FOCUS = { horizontal: [1300, 540], vertical: [540, 960] };

// Filas: la primera en y = 472 (como en la referencia), una cada 90 px. Si
// hay muchas redes, la lista sube para no salirse por abajo.
const ROW_PITCH = 90;
function listTop(count) {
	return Math.max(110, Math.min(472, 1000 - count * ROW_PITCH));
}

function isWebLink(href) {
	return /^https?:\/\//i.test(href ?? "");
}

// 146 -> "146"; 12 345 -> "12.3 mil" / "12.3K" / "12,3 k" (según el idioma).
function formatFollowers(value, lang) {
	if (value === null || value === undefined || value === "") return "—";
	const number = Number(value);
	if (!Number.isFinite(number)) return "—";
	if (number < 10000) return new Intl.NumberFormat(lang).format(number);
	return new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(number);
}

// Nombres largos se achican (y pueden ir en dos renglones).
function nameSize(label) {
	return Math.max(18, Math.min(34, Math.floor(300 / Math.max(1, label.length))));
}

function Chevron({ direction }) {
	return (
		<svg viewBox="0 0 40 48" aria-hidden="true" className="rs-chevron">
			<polygon points={direction === "left" ? "34,4 6,24 34,44 26,24" : "6,4 34,24 6,44 14,24"} />
		</svg>
	);
}

export default function Socials() {
	const { t, lang } = useI18n();
	const text = t.socials;
	const { socialLinks } = usePortfolio();
	const { goBack } = useSafeBackNavigation("/");
	const { playHover, playConfirm, playBack } = usePersonaSfx();
	const [active, setActive] = useState(0);
	const viewport = useViewportSize();
	const mobile = useMediaQuery(MOBILE_QUERY);

	const count = socialLinks.length;
	const current = socialLinks[active] ?? null;
	const maxFollowers = Math.max(0, ...socialLinks.map((link) => Number(link.followers) || 0));

	// Animación: la vertical en celular (si existe); si no, la horizontal.
	const variant = (mobile && SCENE.vertical) || SCENE.horizontal;
	const orientation = variant?.orientation ?? "horizontal";
	const artWidth = variant?.width ?? STAGE_W;
	const artHeight = variant?.height ?? STAGE_H;
	const glassImage = current ? SOCIAL_ART[current.id]?.glass : null;
	const contain = Math.min(viewport.w / STAGE_W, viewport.h / STAGE_H);

	// Elegir otra red (LB/RB y ↑↓ dan la vuelta al llegar al final).
	const select = (index) => {
		if (!count) return;
		const next = (index + count) % count;
		if (next !== active) playHover();
		setActive(next);
	};

	// Botón Acción (tecla ENTER): abre la red seleccionada.
	const openCurrent = () => {
		if (!current?.href) return;
		playConfirm();
		if (isWebLink(current.href)) window.open(current.href, "_blank", "noopener,noreferrer");
		else window.location.href = current.href;
	};

	// Botón Atrás (tecla ESC).
	const handleBack = () => {
		playBack();
		goBack();
	};

	// Teclado: ↑↓ (W/Z/S) y LB/RB (Q/E, RePág/AvPág) cambian de red;
	// ENTER (o Espacio) = botón Acción; ESC (o Retroceso) = botón Atrás.
	const keyHandler = useRef(null);
	useEffect(() => {
		keyHandler.current = (e) => {
			const key = e.key.toLowerCase();
			if ((e.key === "Enter" || e.key === " ") && focusedControlHandles(e)) return;
			if (e.key === "ArrowUp" || e.key === "PageUp" || key === "w" || key === "z" || key === "q") {
				e.preventDefault();
				select(active - 1);
			} else if (e.key === "ArrowDown" || e.key === "PageDown" || key === "s" || key === "e") {
				e.preventDefault();
				select(active + 1);
			} else if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				openCurrent();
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

	return (
		<div className="rs-root">
			<style>{CSS}</style>

			{/* Arte: imagen del vidrio y animación, con el texto del anillo entre
			    sus capas de atrás (fondo y anillo) y las de adelante (personaje) */}
			<ArtStage width={artWidth} height={artHeight} focus={variant?.focus ?? ART_FOCUS[orientation]}>
				{variant?.glass && glassImage ? (
					<img
						key={current.id}
						className="rs-glass"
						src={glassImage}
						alt=""
						style={{
							left: variant.glass.x,
							top: variant.glass.y,
							width: variant.glass.width,
							height: variant.glass.height,
							clipPath: variant.glass.shape,
						}}
					/>
				) : null}

				{variant ? (
					<LottieAnimation
						key={variant.src}
						src={variant.src}
						introSrc={variant.intro}
						width={variant.width}
						height={variant.height}
						splitAfter={variant.textBelow}
						between={
							variant.ring ? (
								<svg
									className="rs-ring"
									viewBox={`0 0 ${variant.width} ${variant.height}`}
									width={variant.width}
									height={variant.height}>
									<defs>
										<path id="rs-ring-path" d={ringTextPath(variant.ring)} />
									</defs>
									<text>
										<textPath href="#rs-ring-path">{text.ringTitle}</textPath>
									</text>
								</svg>
							) : null
						}
					/>
				) : null}
			</ArtStage>

			<div className="rs-scroll">
				<div className="rs-stage" style={{ "--s": contain }}>
					{/* Franja de arriba: LB / título / RB */}
					<div className="rs-band">
						<div className="rs-band-strip" aria-hidden="true" />
						<div className="rs-band-content">
							<button
								type="button"
								className="rs-shift"
								aria-label={text.prev}
								onClick={() => select(active - 1)}>
								<Chevron direction="left" />
								<span className="rs-shift-key">LB</span>
							</button>
							<h1 className="rs-band-title">{text.title}</h1>
							<button
								type="button"
								className="rs-shift"
								aria-label={text.next}
								onClick={() => select(active + 1)}>
								<span className="rs-shift-key">RB</span>
								<Chevron direction="right" />
							</button>
						</div>
					</div>

					{/* Filas: una por red */}
					<ol className="rs-list" aria-label={text.listLabel} style={{ "--top": `${listTop(count)}px` }}>
						{socialLinks.map((link, index) => {
							const isActive = index === active;
							const web = isWebLink(link.href);
							const followers = Number(link.followers);
							const fill =
								maxFollowers > 0 && Number.isFinite(followers) && link.followers !== null
									? Math.max(0.04, followers / maxFollowers)
									: 0;
							return (
								<li
									key={link.id}
									className={`rs-item${isActive ? " active" : ""}`}
									style={{ "--i": index, "--accent": link.color ?? "#5fd4ff" }}>
									<a
										className="rs-row"
										href={link.href}
										target={web ? "_blank" : undefined}
										rel={web ? "noopener noreferrer" : undefined}
										aria-current={isActive ? "true" : undefined}
										onPointerEnter={(e) => {
											if (e.pointerType === "mouse") select(index);
										}}
										onFocus={() => select(index)}
										onClick={(e) => {
											// En pantallas táctiles el primer toque solo elige la red.
											if (!isActive) {
												e.preventDefault();
												select(index);
												return;
											}
											playConfirm();
										}}>
										<span className="rs-red" aria-hidden="true" />
										<span className="rs-base" aria-hidden="true" />
										<span className="rs-fill" aria-hidden="true" />
										<span className="rs-art-clip" aria-hidden="true">
											<span className="rs-role">
												{index === 0 ? text.roles.leader : text.roles.party}
											</span>
											<img className="rs-portrait" src={SOCIAL_ART[link.id]?.portrait} alt="" />
										</span>
										<span className="rs-name" style={{ "--name-size": `${nameSize(link.label)}px` }}>
											{link.label}
										</span>
										<span className="rs-slash" aria-hidden="true" />
										<span className="rs-level">
											<span className="rs-level-label">{text.level}</span>
											<span className="rs-level-value">{link.level ?? "—"}</span>
										</span>
										<span className="rs-fol">
											<span className="rs-fol-label">{text.followers}</span>
											<span className="rs-fol-value">{formatFollowers(link.followers, lang)}</span>
											<span className="rs-fol-bar" aria-hidden="true">
												<span style={{ width: `${fill * 100}%` }} />
											</span>
										</span>
									</a>
								</li>
							);
						})}
					</ol>
				</div>

				{/* Abajo a la derecha: el mismo menú que la página principal */}
				<HelpBar
					title={text.question}
					subtitle={text.guide}
					actionButton={
						current
							? {
									text: text.visit,
									href: current.href,
									target: isWebLink(current.href) ? "_blank" : undefined,
									onClick: playConfirm,
								}
							: null
					}
					backButton={{ text: text.back, onClick: handleBack }}
				/>
			</div>
		</div>
	);
}

// Colores medidos en la referencia (captura de 1920×1080).
const CSS = `
  .rs-root {
    --navy: #070946;
    --red: #f0302c;
    --yellow: #fde632;
    position: relative;
    width: 100vw;
    height: 100dvh;
    min-height: 100vh;
    overflow: hidden;
    background: linear-gradient(180deg, #2ad8ff 0%, #0e78d8 28%, #0232b8 75%, #0120b3 100%);
    font-family: 'Montserrat', sans-serif;
  }

  /* ── Arte (dentro de ArtStage) ── */
  .rs-ring {
    position: absolute;
    left: 0;
    top: 0;
    overflow: visible;
  }
  .rs-ring text {
    font-family: 'Montserrat', sans-serif;
    font-size: 125px;
    font-weight: 800;
    letter-spacing: 0.02em;
    fill: #b3b3b3;
  }
  @keyframes rs-fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  .rs-glass {
    position: absolute;
    object-fit: cover;
    animation: rs-fade 0.3s ease both;
  }

  /* ── Interfaz ── */
  .rs-scroll {
    position: absolute;
    inset: 0;
    z-index: 1;
    overflow: hidden;
  }
  .rs-stage {
    position: absolute;
    left: 0;
    top: 0;
    width: ${STAGE_W}px;
    height: ${STAGE_H}px;
    transform: scale(var(--s, 1));
    transform-origin: 0 0;
    pointer-events: none;
  }
  .rs-stage button,
  .rs-stage a { pointer-events: auto; }

  /* Franja LB / título / RB, inclinada como en la referencia */
  .rs-band {
    position: absolute;
    left: 800px;
    top: 140px;
    width: 1500px;
    height: 150px;
    transform: rotate(-13.4deg);
    transform-origin: 0 50%;
  }
  .rs-band-strip {
    position: absolute;
    inset: 22px 0;
    background: rgba(33, 50, 90, 0.6);
    clip-path: polygon(48px 0, 100% 0, 100% 100%, 0 100%);
  }
  .rs-band-content {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding-left: 58px;
  }
  .rs-shift {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .rs-shift:focus-visible { outline: 4px solid #60d9fe; outline-offset: 4px; }
  .rs-shift-key {
    font-size: 106px;
    font-weight: 900;
    font-style: italic;
    line-height: 1;
    letter-spacing: -0.04em;
    color: #ffffff;
    -webkit-text-stroke: 0.08em #000000;
    paint-order: stroke fill;
  }
  .rs-chevron {
    width: 46px;
    height: 56px;
    fill: var(--red);
    stroke: #ffffff;
    stroke-width: 3;
    stroke-linejoin: round;
    transition: transform 0.15s ease;
  }
  .rs-shift:hover .rs-chevron { transform: scale(1.18); }
  .rs-band-title {
    margin: 0 30px;
    font-size: 46px;
    font-weight: 600;
    letter-spacing: 0.01em;
    white-space: nowrap;
    color: #ffffff;
    text-shadow: 0 2px 0 rgba(7, 9, 70, 0.35);
  }

  /* ── Filas ── */
  @keyframes rs-row-in {
    from { transform: translateX(-102%); }
    to { transform: none; }
  }
  .rs-list {
    position: absolute;
    left: 0;
    top: var(--top);
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rs-item {
    --fill-top: 213px;
    --fill-bottom: 186px;
    position: relative;
    width: 855px;
    height: 85px;
    transition: width 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    animation: rs-row-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: calc(var(--i) * 70ms + 80ms);
  }
  .rs-item.active { width: 894px; }

  .rs-row {
    position: absolute;
    inset: 0;
    display: block;
    color: #ffffff;
    text-decoration: none;
    outline: none;
  }
  .rs-row:focus-visible .rs-base { box-shadow: inset 0 0 0 4px #60d9fe; }

  .rs-red,
  .rs-base,
  .rs-fill {
    position: absolute;
    inset: 0;
  }
  /* Borde rojo de la fila elegida: arriba y a la derecha */
  .rs-red {
    top: -5px;
    right: -6px;
    background: var(--red);
    clip-path: polygon(calc(var(--fill-top) - 4px) 0, 100% 0, calc(100% - 15px) 100%, calc(var(--fill-bottom) - 4px) 100%);
    opacity: 0;
    transition: opacity 0.15s ease;
  }
  .rs-item.active .rs-red { opacity: 1; }
  .rs-base {
    background: #000000;
    clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%);
  }
  /* Parte blanca de la fila elegida: entra desde la derecha */
  .rs-fill {
    background: #ffffff;
    clip-path: polygon(100% 0, 100% 0, calc(100% - 13px) 100%, calc(100% - 13px) 100%);
    transition: clip-path 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .rs-item.active .rs-fill {
    clip-path: polygon(var(--fill-top) 0, 100% 0, calc(100% - 13px) 100%, var(--fill-bottom) 100%);
  }

  .rs-art-clip {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 345px;
    overflow: hidden;
  }
  .rs-role {
    position: absolute;
    left: 4px;
    top: 50%;
    font-family: 'Anton', sans-serif;
    font-size: 58px;
    line-height: 1;
    letter-spacing: 0.01em;
    white-space: nowrap;
    color: #ffffff;
    transform: translateY(-50%) rotate(-33deg);
    transform-origin: left center;
  }
  .rs-portrait {
    position: absolute;
    left: 140px;
    top: 0;
    width: 200px;
    height: 100%;
    object-fit: cover;
    clip-path: polygon(30px 0, 100% 0, calc(100% - 30px) 100%, 0 100%);
  }

  .rs-name {
    position: absolute;
    left: 330px;
    top: 50%;
    width: 170px;
    transform: translateY(-50%);
    font-size: var(--name-size);
    font-weight: 600;
    line-height: 1.05;
    text-align: center;
    overflow-wrap: anywhere;
    transition: color 0.15s ease;
  }
  .rs-slash {
    position: absolute;
    left: 524px;
    top: 11px;
    width: 3px;
    height: 64px;
    background: var(--accent);
    transform: rotate(28deg);
  }

  .rs-level,
  .rs-fol {
    font-style: italic;
    transition: color 0.15s ease;
  }
  .rs-level {
    position: absolute;
    left: 546px;
    bottom: 12px;
    display: flex;
    align-items: baseline;
    gap: 7px;
    line-height: 1;
  }
  .rs-level-label { font-size: 17px; font-weight: 700; }
  .rs-level-value { font-size: 44px; font-weight: 500; }

  .rs-fol {
    position: absolute;
    left: 638px;
    top: 0;
    bottom: 0;
    width: 195px;
    color: var(--yellow);
  }
  .rs-fol-label {
    position: absolute;
    left: 0;
    bottom: 27px;
    font-size: 17px;
    font-weight: 700;
    line-height: 1;
  }
  .rs-fol-value {
    position: absolute;
    left: 34px;
    bottom: 19px;
    font-size: 50px;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
  }
  .rs-fol-bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 11px;
    height: 7px;
    background: rgba(255, 255, 255, 0.16);
    box-shadow: 0 3px 0 #000000;
  }
  .rs-fol-bar > span {
    display: block;
    height: 100%;
    background: var(--yellow);
    transition: width 0.3s ease;
  }

  /* Fila elegida: texto oscuro sobre blanco */
  .rs-item.active .rs-name,
  .rs-item.active .rs-level,
  .rs-item.active .rs-fol { color: #111111; }
  .rs-item.active .rs-fol-bar { background: rgba(0, 0, 0, 0.12); }
  .rs-item.active .rs-fol-bar > span { background: #f2d530; }

  /* ── Celular y pantallas verticales ── */
  @media (max-width: 900px), (max-aspect-ratio: 1/1) {
    .rs-scroll { overflow-y: auto; }
    .rs-stage {
      position: static;
      width: auto;
      height: auto;
      transform: none;
      padding-top: 18px;
    }
    .rs-band {
      position: relative;
      left: auto;
      top: auto;
      width: auto;
      height: auto;
      margin: 0 10px;
      transform: none;
    }
    .rs-band-strip {
      inset: 0;
      clip-path: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%);
    }
    .rs-band-content {
      position: relative;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 20px;
    }
    .rs-shift-key { font-size: min(9vw, 44px); }
    .rs-chevron { width: 20px; height: 26px; }
    .rs-band-title {
      margin: 0;
      font-size: min(4.8vw, 24px);
      white-space: normal;
      text-align: center;
    }

    .rs-list {
      position: relative;
      top: auto;
      margin: 22px 0 0;
      gap: 6px;
    }
    .rs-item {
      --fill-top: 128px;
      --fill-bottom: 110px;
      width: calc(100% - 26px);
      height: 72px;
    }
    .rs-item.active { width: calc(100% - 6px); }
    .rs-row {
      display: flex;
      align-items: center;
      padding-right: 26px;
    }
    .rs-art-clip {
      position: relative;
      flex: none;
      width: 150px;
      height: 100%;
    }
    .rs-role { font-size: 38px; }
    .rs-portrait {
      left: 58px;
      width: 92px;
      clip-path: polygon(16px 0, 100% 0, calc(100% - 16px) 100%, 0 100%);
    }
    .rs-name {
      position: relative;
      left: auto;
      top: auto;
      flex: 1;
      min-width: 0;
      width: auto;
      transform: none;
      padding: 0 8px;
      font-size: min(var(--name-size), 4.6vw);
      text-align: left;
    }
    .rs-slash { display: none; }
    .rs-level {
      position: relative;
      left: auto;
      bottom: auto;
      flex: none;
      gap: 4px;
    }
    .rs-level-label { font-size: 11px; }
    .rs-level-value { font-size: 24px; }
    .rs-fol {
      position: relative;
      left: auto;
      flex: none;
      width: min(24vw, 120px);
      height: 100%;
      margin-left: 12px;
    }
    .rs-fol-label { bottom: 25px; font-size: 11px; }
    .rs-fol-value { left: 20px; bottom: 19px; font-size: 26px; }
    .rs-fol-bar { bottom: 12px; height: 5px; }

    /* El menú inferior derecho va al final de la columna */
    .rs-root .help-bar {
      position: static;
      padding-top: 28px;
      padding-bottom: 28px;
    }
  }
`;
