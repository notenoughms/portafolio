import "./HelpBar.css";

// Flecha de la tecla ENTER (↵): baja y dobla a la izquierda.
function EnterArrow() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M17 6v5.5a2 2 0 0 1-2 2H7" />
			<path d="M10.5 10 7 13.5l3.5 3.5" />
		</svg>
	);
}

// Flecha de la tecla ESC (⎋): sale hacia arriba a la izquierda por un
// círculo abierto, el símbolo de "Escape" en los teclados.
function EscArrow() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M14 7.5a6 6 0 1 1-6.5 6.5" />
			<path d="M12 12 5.5 5.5" />
			<path d="M5.5 10.5v-5h5" />
		</svg>
	);
}

// Teclas de los dos botones fijos de la barra.
const ACTION_KEY = { name: "Enter", icon: <EnterArrow /> }; // botón Acción
const BACK_KEY = { name: "Esc", icon: <EscArrow /> }; // botón Atrás

// Menú inferior derecho, igual en todas las páginas que lo usan:
// una descripción con su subtítulo y línea, y debajo las teclas.
//   hints:        avisos sin acción, p. ej. [{ key: "↑↓", text: "Moverse" }]
//   actionButton: botón Acción (tecla ENTER): { text, href?, target?, onClick? }
//   backButton:   botón Atrás (tecla ESC):    { text, onClick? }
// Con href el botón es un enlace (target "_blank" lo abre en otra pestaña);
// con onClick, un botón; sin nada, solo un aviso.
// Cada página vincula además las teclas ENTER y ESC con esas mismas acciones.
//   descKey: cambia la clave para que la descripción vuelva a animarse.
//   visible: false la oculta (el menú principal la muestra tras su entrada).
export default function HelpBar({
	title,
	subtitle,
	hints = [],
	actionButton,
	backButton,
	descKey,
	visible = true,
	className = "",
}) {
	const items = [
		...hints.map((hint) => ({ ...hint, id: hint.key })),
		actionButton && { ...actionButton, key: ACTION_KEY, id: "action" },
		backButton && { ...backButton, key: BACK_KEY, id: "back" },
	].filter(Boolean);

	return (
		<div className={`help-bar${visible ? " visible" : ""} ${className}`.trim()}>
			{title ? (
				<div className="help-bar-desc" key={descKey ?? title}>
					<div className="help-bar-title">{title}</div>
					{subtitle ? <div className="help-bar-sub">{subtitle}</div> : null}
				</div>
			) : null}
			<div className="help-bar-keys">
				{items.map((item) => {
					const keycap =
						typeof item.key === "string" ? (
							<kbd className="help-bar-keycap">
								<span className="help-bar-keytext">{item.key}</span>
							</kbd>
						) : (
							<kbd className="help-bar-keycap is-icon" title={item.key.name}>
								{item.key.icon}
								<span className="help-bar-sr">{item.key.name}</span>
							</kbd>
						);
					const content = (
						<>
							{keycap}
							{item.text}
						</>
					);
					if (item.href) {
						return (
							<a
								key={item.id}
								className="help-bar-key is-action"
								href={item.href}
								target={item.target}
								rel={item.target === "_blank" ? "noopener noreferrer" : undefined}
								onClick={item.onClick}>
								{content}
							</a>
						);
					}
					if (item.onClick) {
						return (
							<button
								key={item.id}
								type="button"
								className="help-bar-key is-action"
								onClick={item.onClick}>
								{content}
							</button>
						);
					}
					return (
						<span key={item.id} className="help-bar-key">
							{content}
						</span>
					);
				})}
			</div>
		</div>
	);
}
