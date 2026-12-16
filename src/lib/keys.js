// ¿Esta tecla ya la atiende el control que tiene el foco?
// Los botones y enlaces se activan solos con ENTER (y los botones con Espacio),
// y en los campos de texto las teclas son para escribir. En esos casos el
// atajo de la página (botón Acción, botón Atrás...) no debe repetirse.
export function focusedControlHandles(event) {
	const control = event.target.closest?.("button, a[href], input, textarea, select");
	if (!control) return false;
	if (control.matches("input, textarea, select")) return true;
	if (event.key === "Enter") return true;
	return event.key === " " && control.matches("button");
}
