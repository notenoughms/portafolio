import { PROFILE } from "../data/portfolioData";
import { useI18n } from "../i18n";
import { fill } from "../i18n/config";

// Columna vertical del borde izquierdo del menú principal: el número gris y,
// a continuación, el nombre negro, del mismo tamaño y en un solo renglón
// (menu.sideNumber y menu.sideName en src/i18n). Va dentro del lienzo de la
// animación, entre su fondo y el personaje ("debajoDelTexto" en
// src/data/animaciones.json), así que se escala y se recorta con ella.
export default function MenuSide() {
	const { t } = useI18n();
	return (
		<div className="menu-side" aria-hidden="true">
			<style>{CSS}</style>
			<span className="menu-side-line">
				<span className="menu-side-number">{t.menu.sideNumber}</span>
				<span className="menu-side-name">{fill(t.menu.sideName, PROFILE)}</span>
			</span>
		</div>
	);
}

// Se mide desde los bordes de la ventana (las variables --view-* de ArtStage
// dicen qué parte del lienzo se ve). --u es la centésima parte del alto de la
// ventana (1vh), o 0.45 en pantallas verticales. La línea donde caen las
// puntas de las letras está a 25.4 --u del borde izquierdo. El texto se
// escribe en horizontal y se gira 90° a la derecha: la parte de arriba de las
// letras mira a la derecha y se lee de arriba abajo. Con line-height 1, en
// Anton la parte de arriba de mayúsculas y números queda a 0.055em del borde
// de la caja; por eso se suma 0.055em. Lo que no cabe se corta por abajo.
const CSS = `
  .menu-side {
    position: absolute;
    inset: 0;
    overflow: hidden;
    user-select: none;
    pointer-events: none;
  }
  .menu-side-line {
    --u: calc(var(--view-h, 1080px) / 100);
    position: absolute;
    top: calc(var(--view-top, 0px) + 2 * var(--u));
    left: calc(var(--view-left, 0px) + 25.4 * var(--u) + 0.055em);
    transform: rotate(90deg);
    transform-origin: top left;
    white-space: nowrap;
    font-family: 'Anton', sans-serif;
    font-size: calc(30 * var(--u));
    line-height: 1;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .menu-side-number {
    margin-right: 0.1em;
    color: rgba(150, 150, 160, 0.9);
  }
  .menu-side-name {
    color: #07070b;
  }
  @media (max-aspect-ratio: 3/4) {
    .menu-side-line { --u: calc(var(--view-h, 1080px) * 0.45 / 100); }
  }
`;
