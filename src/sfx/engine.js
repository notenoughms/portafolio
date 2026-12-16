// Motor de efectos de sonido (Web Audio). La lista de sonidos y sus archivos
// está en ./sounds.js; aquí no hace falta tocar nada para agregarlos.
import { SOUNDS } from "./sounds";

const STORAGE_KEY = "persona3:sfx-muted";

let context = null;
let muted = readMutedPreference();
const listeners = new Set();
const loading = new Map(); // url -> Promise<AudioBuffer | null>
const ready = new Map(); // url -> AudioBuffer | null (null = no cargó)
const lastPlayed = new Map(); // grupo -> momento de la última reproducción

// ---------------------------------------------------------------------------
// Silencio (lo controla el botón SONIDO)
// ---------------------------------------------------------------------------

function readMutedPreference() {
	try {
		return window.localStorage.getItem(STORAGE_KEY) === "1";
	} catch {
		return false;
	}
}

function saveMutedPreference(value) {
	try {
		window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
	} catch {
		// Sin almacenamiento (modo privado, cookies bloqueadas): no se recuerda.
	}
}

export function isMuted() {
	return muted;
}

export function setMuted(value) {
	muted = Boolean(value);
	saveMutedPreference(muted);
	listeners.forEach((listener) => listener());
	if (!muted) unlockAudio();
}

export function subscribeMuted(listener) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------

// Los navegadores no dejan sonar nada hasta que el usuario toca o teclea algo.
function userHasInteracted() {
	return navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
}

function getContext() {
	if (!context) {
		const AudioContextClass = window.AudioContext || window.webkitAudioContext;
		if (!AudioContextClass) return null;
		context = new AudioContextClass();
	}
	if (context.state === "suspended") {
		context.resume().catch(() => {});
	}
	return context;
}

function resolveUrl(file) {
	if (/^(https?:)?\/\//.test(file) || file.startsWith("/")) return file;
	return `${import.meta.env.BASE_URL}sfx/${file}`;
}

function loadBuffer(file) {
	const url = resolveUrl(file);
	if (loading.has(url)) return loading.get(url);

	const ctx = getContext();
	const promise = (ctx
		? fetch(url)
				.then((response) => {
					const type = response.headers.get("content-type") || "";
					if (!response.ok || type.includes("text/html")) {
						throw new Error("no existe en public/sfx/");
					}
					return response.arrayBuffer();
				})
				.then((data) => ctx.decodeAudioData(data))
		: Promise.resolve(null)
	)
		.catch((error) => {
			console.warn(`[sfx] No se pudo cargar ${url} (${error.message}); suena el tono de respaldo.`);
			return null;
		})
		.then((buffer) => {
			ready.set(url, buffer);
			return buffer;
		});

	loading.set(url, promise);
	return promise;
}

// Descarga y decodifica todos los archivos configurados (una sola vez).
export function preloadSounds() {
	for (const sound of Object.values(SOUNDS)) {
		if (sound.file) loadBuffer(sound.file);
	}
}

function unlockAudio() {
	if (muted || !userHasInteracted()) return;
	getContext();
	preloadSounds();
}

function playBuffer(buffer, volume = 1) {
	const ctx = getContext();
	if (!ctx) return;
	const source = ctx.createBufferSource();
	const gain = ctx.createGain();
	source.buffer = buffer;
	gain.gain.value = volume;
	source.connect(gain).connect(ctx.destination);
	source.start();
}

function playTones(tones) {
	const ctx = getContext();
	if (!ctx || !tones) return;
	for (const tone of tones) {
		const start = ctx.currentTime + (tone.delay ?? 0);
		const oscillator = ctx.createOscillator();
		const gain = ctx.createGain();
		oscillator.type = tone.type;
		oscillator.frequency.setValueAtTime(tone.frequency, start);
		gain.gain.setValueAtTime(0.0001, start);
		gain.gain.exponentialRampToValueAtTime(tone.gain, start + 0.01);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
		oscillator.connect(gain).connect(ctx.destination);
		oscillator.start(start);
		oscillator.stop(start + tone.duration);
	}
}

export function playSound(name) {
	if (muted || !userHasInteracted()) return;
	const sound = SOUNDS[name];
	if (!sound) return;

	const group = sound.group ?? name;
	const now = performance.now();
	if (now - (lastPlayed.get(group) ?? -Infinity) < (sound.cooldown ?? 0)) return;
	lastPlayed.set(group, now);

	if (sound.file) {
		const url = resolveUrl(sound.file);
		const buffer = ready.get(url);
		if (buffer) {
			playBuffer(buffer, sound.volume);
			return;
		}
		// Todavía cargando (o no cargó): esta vez suena el tono de respaldo.
		if (!ready.has(url)) loadBuffer(sound.file);
	}

	playTones(sound.tone);
}

// Activa el audio con la primera interacción y precarga los archivos.
// (En pantallas táctiles el navegador cuenta el gesto al soltar: pointerup/touchend.)
if (typeof window !== "undefined") {
	for (const type of ["pointerdown", "pointerup", "keydown", "touchend"]) {
		window.addEventListener(type, unlockAudio, { capture: true, passive: true });
	}
}
