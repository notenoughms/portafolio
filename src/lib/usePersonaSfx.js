import { useSyncExternalStore } from "react";
import { isMuted, playSound, setMuted, subscribeMuted } from "../sfx/engine";

// Funciones estables (no cambian entre renders): se pueden usar en efectos
// sin volver a suscribir los listeners de teclado.
const SFX = {
	playHover: () => playSound("hover"),
	playConfirm: () => playSound("confirm"),
	playBack: () => playSound("back"),
	playInvalid: () => playSound("invalid"),
	playToggle: () => playSound("toggle"),
};

// Efectos de sonido de la interfaz. Los sonidos se configuran en src/sfx/sounds.js
// y el botón SONIDO decide si suenan o no.
export function usePersonaSfx() {
	return SFX;
}

// [silenciado, cambiar] para el botón SONIDO.
export function useSoundMuted() {
	const muted = useSyncExternalStore(subscribeMuted, isMuted, isMuted);
	return [muted, setMuted];
}
