// =============================================================================
// EFECTOS DE SONIDO
// El botón SONIDO (arriba a la derecha) los activa y los silencia; la
// preferencia se guarda en el navegador de cada visitante.
//
// Para usar tus propios archivos:
//   1. Copia el audio a public/sfx/ (mp3, ogg o wav; cortos, de menos de 1 s).
//   2. Escribe su nombre en "file", p. ej. file: "hover.mp3".
//   3. Ajusta "volume" (0 a 1).
// Mientras "file" sea null, o si el archivo no carga, suena el tono
// sintetizado de "tone". Pon tone: null si prefieres silencio.
//
// cooldown: milisegundos mínimos entre dos reproducciones del mismo grupo,
// para que no se encimen al mover el cursor rápido.
// =============================================================================

export const SOUNDS = {
	// Pasar el cursor o moverse entre opciones (menú, currículum, redes).
	hover: {
		file: null,
		volume: 0.6,
		cooldown: 70,
		group: "hover",
		tone: [{ frequency: 780, duration: 0.06, type: "triangle", gain: 0.04 }],
	},

	// Abrir una página o un enlace.
	confirm: {
		file: null,
		volume: 0.8,
		cooldown: 60,
		group: "action",
		tone: [
			{ frequency: 420, duration: 0.05, type: "square", gain: 0.05 },
			{ frequency: 620, duration: 0.08, type: "triangle", gain: 0.045, delay: 0.035 },
		],
	},

	// Regresar a la página anterior.
	back: {
		file: null,
		volume: 0.8,
		cooldown: 80,
		group: "action",
		tone: [
			{ frequency: 360, duration: 0.06, type: "triangle", gain: 0.045 },
			{ frequency: 250, duration: 0.08, type: "sine", gain: 0.04, delay: 0.028 },
		],
	},

	// Acción no disponible (p. ej. un enlace vacío en Redes).
	invalid: {
		file: null,
		volume: 0.7,
		cooldown: 90,
		group: "action",
		tone: [{ frequency: 180, duration: 0.08, type: "square", gain: 0.03 }],
	},

	// Al activar el sonido con el botón SONIDO.
	toggle: {
		file: null,
		volume: 0.8,
		cooldown: 0,
		group: "toggle",
		tone: [
			{ frequency: 520, duration: 0.05, type: "triangle", gain: 0.045 },
			{ frequency: 780, duration: 0.07, type: "triangle", gain: 0.04, delay: 0.04 },
		],
	},
};
