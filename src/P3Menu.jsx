import { useState, useEffect } from "react";
import HelpBar from "./components/HelpBar";
import { useI18n } from "./i18n";
import { focusedControlHandles } from "./lib/keys";
import { usePersonaSfx } from "./lib/usePersonaSfx";

// Opciones del menú. Sus textos están en src/i18n (menu.items y
// menu.descriptions) con el mismo id.
// rotate: giro de la palabra en grados (negativo = sube hacia la derecha).
// shift: corrimiento horizontal en em, para la cascada desordenada.
// tint: tono de cian cuando no está seleccionada.
const ITEMS = [
	{ id: "about", page: "about", rotate: -9, shift: 0, tint: "#5fd8ff" },
	{ id: "resume", page: "resume", rotate: -5, shift: 0.45, tint: "#47c9f5" },
	{ id: "socials", page: "socials", rotate: -11, shift: 0.15, tint: "#7ce2ff" },
	{ id: "calendar", page: "calendar", rotate: -7, shift: 0.6, tint: "#52d0fa" },
	{ id: "settings", page: "settings", rotate: -4, shift: 0.25, tint: "#9be8ff" },
];

export default function P3Menu({ onNavigate }) {
	const [active, setActive] = useState(0);
	const [mounted, setMounted] = useState(false);
	const [animKey, setAnimKey] = useState(0);
	const { playHover, playConfirm } = usePersonaSfx();
	const { t } = useI18n();
	const menu = t.menu;
	const current = ITEMS[active];
	const description = menu.descriptions?.[current.id];

	const activate = (idx) => {
		if (idx !== active) playHover();
		setActive(idx);
		setAnimKey((k) => k + 1);
	};

	useEffect(() => {
		const timer = setTimeout(() => setMounted(true), 1000);
		return () => clearTimeout(timer);
	}, []);

	// Botón Acción (tecla ENTER): abre la opción seleccionada.
	const confirm = () => {
		playConfirm();
		onNavigate?.(ITEMS[active].page);
	};

	useEffect(() => {
		const onKey = (e) => {
			const key = e.key.toLowerCase();
			if (e.key === "ArrowUp" || key === "w" || key === "z") {
				activate(Math.max(0, active - 1));
			}
			if (e.key === "ArrowDown" || key === "s") {
				activate(Math.min(ITEMS.length - 1, active + 1));
			}
			if ((e.key === "Enter" || e.key === " ") && !focusedControlHandles(e)) {
				e.preventDefault();
				confirm();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [active, playConfirm]);

	return (
		<>
			<style>{`
        .p3-overlay {
          position: absolute;
          inset: 0;
          z-index: 10;
          overflow: hidden;
          pointer-events: none;
        }

        /* ── Recuadro blanco de arriba a la izquierda ── */
        .p3-status {
          position: absolute;
          top: 5.2vh;
          left: 8.6vw;
          z-index: 3;
          min-width: clamp(150px, 13vw, 240px);
          max-width: clamp(200px, 24vw, 340px);
          padding: 0.45em 0.75em 0.4em;
          background: #ffffff;
          border: 1px solid #1b1b22;
          box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.22);
          font-family: 'Montserrat', sans-serif;
          color: #111;
          opacity: 0;
          transform: translateY(-8px);
          transition: opacity 0.4s ease 0.4s, transform 0.4s ease 0.4s;
        }
        .p3-status.mounted { opacity: 1; transform: none; }
        .p3-status-value {
          font-size: clamp(17px, 1.9vw, 28px);
          font-weight: 500;
          line-height: 1.1;
        }
        .p3-status-label {
          margin-top: 3px;
          font-size: clamp(9px, 0.8vw, 12px);
          font-weight: 700;
          font-style: italic;
        }

        /* ── Opciones: cascada de palabras encimadas y giradas ── */
        .p3-menu {
          position: absolute;
          left: 41vw;
          top: 54%;
          transform: translateY(-50%);
          z-index: 4;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          font-size: min(9.5vh, 5.2vw);
          pointer-events: all;
        }

        .p3-row {
          position: relative;
          display: block;
          margin-left: var(--shift);
          margin-top: -0.22em;
          text-decoration: none;
          cursor: pointer;
          outline: none;
          opacity: 0;
          transform: translateX(0.6em);
          transition: opacity 0.38s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .p3-row:first-child { margin-top: 0; }
        .p3-row.mounted { opacity: 1; transform: none; }
        .p3-row.active { z-index: 2; }

        .p3-word {
          --pad: 0.12em 0.55em 0.08em 0.15em;
          /* cuña blanca: delgada a la izquierda, ancha a la derecha */
          --wedge: polygon(0% 72%, 100% 0%, 94% 100%);
          position: relative;
          display: inline-block;
          padding: var(--pad);
          transform: rotate(var(--rot));
          transform-origin: left center;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .p3-row.active .p3-word {
          transform: rotate(calc(var(--rot) - 3deg)) scale(1.14);
        }

        .p3-label {
          display: block;
          font-family: 'Montserrat', sans-serif;
          font-style: italic;
          font-weight: 900;
          letter-spacing: -0.035em;
          line-height: 0.86;
          white-space: nowrap;
          text-transform: uppercase;
          user-select: none;
        }
        .p3-label-dark {
          position: relative;
          z-index: 3;
          color: var(--tint);
          text-shadow: 0 0.04em 0 rgba(0, 30, 110, 0.35);
          transition: color 0.12s ease;
        }
        .p3-row:hover:not(.active) .p3-label-dark { color: #b7f2ff; }
        .p3-row.active .p3-label-dark { color: #0a0a10; text-shadow: none; }

        /* misma palabra en rojo, recortada por la cuña */
        .p3-label-bright {
          position: absolute;
          inset: 0;
          z-index: 4;
          padding: var(--pad);
          color: #ff2323;
          clip-path: var(--wedge);
          opacity: 0;
          transition: opacity 0.12s ease;
        }
        .p3-row.active .p3-label-bright { opacity: 1; }

        .p3-highlight,
        .p3-shadow-tri {
          position: absolute;
          inset: 0;
          clip-path: var(--wedge);
          transform-origin: left center;
          pointer-events: none;
        }
        .p3-highlight {
          z-index: 2;
          background: #ffffff;
          transform: scaleX(0);
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .p3-row.active .p3-highlight { transform: scaleX(1); }

        @keyframes p3-shadow-pop {
          0%   { transform: translate(0.08em, 0.07em) scaleX(0); }
          60%  { transform: translate(0.11em, 0.1em) scaleX(1.08); }
          100% { transform: translate(0.08em, 0.07em) scaleX(1); }
        }
        .p3-shadow-tri {
          z-index: 1;
          background: #ff4f8b;
          transform: translate(0.08em, 0.07em) scaleX(0);
        }
        .p3-shadow-tri.pop {
          animation: p3-shadow-pop 0.28s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        /* (El menú inferior derecho es components/HelpBar.) */

        /* ── Pantallas verticales (celular, tablet de pie) ── */
        @media (max-aspect-ratio: 3/4) {
          .p3-status { left: 6vw; top: 3vh; }
          .p3-menu {
            left: 28vw;
            top: 50%;
            /* las opciones de 10 letras (CURRÍCULUM, CALENDARIO) tienen que caber seleccionadas */
            font-size: min(6.4vw, 6.5vh);
          }
          .p3-row { margin-left: calc(var(--shift) * 0.5); }
        }
      `}</style>

			<div className="p3-overlay">
				<div className={`p3-status${mounted ? " mounted" : ""}`}>
					<div className="p3-status-value">{menu.status.value}</div>
					<div className="p3-status-label">{menu.status.label}</div>
				</div>

				<nav className="p3-menu" aria-label={menu.navLabel}>
					{ITEMS.map((item, i) => {
						const isActive = active === i;
						const label = menu.items[item.id];

						return (
							<a
								key={item.id}
								href="#"
								className={`p3-row${isActive ? " active" : ""}${mounted ? " mounted" : ""}`}
								style={{
									"--rot": `${item.rotate}deg`,
									"--shift": `${item.shift}em`,
									"--tint": item.tint,
									transitionDelay: mounted ? `${i * 80}ms` : "0ms",
								}}
								onClick={(e) => {
									e.preventDefault();
									playConfirm();
									onNavigate?.(item.page);
								}}
								onMouseEnter={() => activate(i)}
								onFocus={() => activate(i)}
								aria-current={isActive ? "page" : undefined}>
								<span className="p3-word">
									<span
										key={isActive ? `pop-${animKey}` : "idle"}
										className={`p3-shadow-tri${isActive ? " pop" : ""}`}
									/>
									<span className="p3-highlight" />
									<span className="p3-label p3-label-dark">{label}</span>
									<span className="p3-label p3-label-bright" aria-hidden="true">
										{label}
									</span>
								</span>
							</a>
						);
					})}
				</nav>

				<HelpBar
					visible={mounted}
					descKey={current.id}
					title={description?.title}
					subtitle={description?.subtitle}
					hints={menu.hints}
					actionButton={{ text: menu.confirm, onClick: confirm }}
				/>
			</div>
		</>
	);
}
