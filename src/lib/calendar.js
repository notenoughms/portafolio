// Cálculos del calendario: cuadrícula del mes (lunes primero), días festivos
// oficiales de México y fases lunares. Los meses van de 0 (enero) a 11.
// Las fechas se manejan como objetos { year, month, day } o como claves
// "AAAA-MM-DD", que se pueden comparar como texto.

// Zona horaria en la que se decide en qué día cae cada fase lunar.
export const MOON_TIME_ZONE = "America/Mexico_City";

export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;

const pad = (value, size = 2) => String(value).padStart(size, "0");

// setUTCFullYear evita que los años 0-99 se conviertan en 1900-1999.
function utcDate(year, month, day) {
	const date = new Date(0);
	date.setUTCFullYear(year, month, day);
	return date;
}

export function dateKey({ year, month, day }) {
	return `${pad(year, 4)}-${pad(month + 1)}-${pad(day)}`;
}

export function parseDateKey(key) {
	const match = /^(\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(String(key ?? "").trim());
	if (!match) return null;
	return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
}

export function daysInMonth(year, month) {
	return utcDate(year, month + 1, 0).getUTCDate();
}

// 0 = lunes ... 6 = domingo
export function weekdayIndex({ year, month, day }) {
	return (utcDate(year, month, day).getUTCDay() + 6) % 7;
}

export function isWeekend(date) {
	return weekdayIndex(date) >= 5;
}

export function addDays({ year, month, day }, amount) {
	const date = utcDate(year, month, day + amount);
	return {
		year: date.getUTCFullYear(),
		month: date.getUTCMonth(),
		day: date.getUTCDate(),
	};
}

export function addMonths({ year, month }, amount) {
	const total = year * 12 + month + amount;
	return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

// Mismo día en otro mes/año; si no existe (31 de abril), el último del mes.
export function clampDay(year, month, day) {
	return { year, month, day: Math.min(day, daysInMonth(year, month)) };
}

export function formatDate({ year, month, day }) {
	return `${pad(day)}/${pad(month + 1)}/${pad(year, 4)}`;
}

export function todayDate() {
	const now = new Date();
	return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

// Semanas del mes: filas de 7 celdas (lunes a domingo) con el día o null.
export function monthGrid(year, month) {
	const first = weekdayIndex({ year, month, day: 1 });
	const total = daysInMonth(year, month);
	const cells = [
		...Array.from({ length: first }, () => null),
		...Array.from({ length: total }, (_, i) => i + 1),
	];
	while (cells.length % 7) cells.push(null);
	const weeks = [];
	for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
	return weeks;
}

// ---------------------------------------------------------------------------
// Días festivos oficiales de México: días de descanso obligatorio del
// artículo 74 de la Ley Federal del Trabajo. Desde 2006 tres de ellos se
// recorren al lunes; desde 2024 el cambio de gobierno es el 1 de octubre
// (antes, el 1 de diciembre). No incluye jornadas electorales.
// ---------------------------------------------------------------------------

function nthMonday(year, month, n) {
	const firstWeekday = weekdayIndex({ year, month, day: 1 });
	const firstMonday = 1 + ((7 - firstWeekday) % 7);
	return firstMonday + (n - 1) * 7;
}

const holidayCache = new Map();

// Devuelve un Map "AAAA-MM-DD" -> clave del festivo (ver calendar.holidays en src/i18n).
export function mexicanHolidays(year) {
	if (holidayCache.has(year)) return holidayCache.get(year);
	const list = new Map();
	const add = (month, day, id) => list.set(dateKey({ year, month, day }), id);

	add(0, 1, "newYear");
	if (year >= 2006) {
		add(1, nthMonday(year, 1, 1), "constitution");
		add(2, nthMonday(year, 2, 3), "juarez");
		add(10, nthMonday(year, 10, 3), "revolution");
	} else {
		add(1, 5, "constitution");
		add(2, 21, "juarez");
		add(10, 20, "revolution");
	}
	add(4, 1, "labor");
	add(8, 16, "independence");
	if (year >= 2024) {
		if ((year - 2024) % 6 === 0) add(9, 1, "transition");
	} else if (year >= 1934 && (year - 1934) % 6 === 0) {
		add(11, 1, "transition");
	}
	add(11, 25, "christmas");

	holidayCache.set(year, list);
	return list;
}

// ---------------------------------------------------------------------------
// Fases lunares (luna nueva, cuarto creciente, luna llena, cuarto menguante).
// Algoritmo de Jean Meeus, "Astronomical Algorithms", cap. 49: error de pocos
// minutos para años cercanos al actual. El instante se pasa a la fecha local
// de MOON_TIME_ZONE para saber en qué día cae.
// ---------------------------------------------------------------------------

const PHASES = ["new", "first", "full", "last"];
const rad = (degrees) => (degrees * Math.PI) / 180;

// Diferencia entre tiempo dinámico y tiempo universal, en segundos (aprox.).
function deltaTSeconds(year) {
	if (year >= 1986 && year <= 2050) {
		const t = year - 2000;
		return 62.92 + 0.32217 * t + 0.005589 * t * t;
	}
	const u = (year - 1820) / 100;
	return -20 + 32 * u * u;
}

// k entero = luna nueva; +0.25 cuarto creciente; +0.5 llena; +0.75 menguante.
export function moonPhaseJDE(k) {
	const T = k / 1236.85;
	const T2 = T * T;
	const T3 = T2 * T;
	const T4 = T3 * T;

	let jde =
		2451550.09766 +
		29.530588861 * k +
		0.00015437 * T2 -
		0.00000015 * T3 +
		0.00000000073 * T4;

	const E = 1 - 0.002516 * T - 0.0000074 * T2;
	const M = rad(2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3);
	const Mp = rad(
		201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4,
	);
	const F = rad(
		160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4,
	);
	const O = rad(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3);
	const { sin, cos } = Math;
	const fraction = Math.round((k - Math.floor(k)) * 4) % 4;

	if (fraction === 0 || fraction === 2) {
		const isNew = fraction === 0;
		jde +=
			(isNew ? -0.4072 : -0.40614) * sin(Mp) +
			(isNew ? 0.17241 : 0.17302) * E * sin(M) +
			(isNew ? 0.01608 : 0.01614) * sin(2 * Mp) +
			(isNew ? 0.01039 : 0.01043) * sin(2 * F) +
			(isNew ? 0.00739 : 0.00734) * E * sin(Mp - M) -
			(isNew ? 0.00514 : 0.00515) * E * sin(Mp + M) +
			(isNew ? 0.00208 : 0.00209) * E * E * sin(2 * M) -
			0.00111 * sin(Mp - 2 * F) -
			0.00057 * sin(Mp + 2 * F) +
			0.00056 * E * sin(2 * Mp + M) -
			0.00042 * sin(3 * Mp) +
			0.00042 * E * sin(M + 2 * F) +
			0.00038 * E * sin(M - 2 * F) -
			0.00024 * E * sin(2 * Mp - M) -
			0.00017 * sin(O) -
			0.00007 * sin(Mp + 2 * M) +
			0.00004 * sin(2 * Mp - 2 * F) +
			0.00004 * sin(3 * M) +
			0.00003 * sin(Mp + M - 2 * F) +
			0.00003 * sin(2 * Mp + 2 * F) -
			0.00003 * sin(Mp + M + 2 * F) +
			0.00003 * sin(Mp - M + 2 * F) -
			0.00002 * sin(Mp - M - 2 * F) -
			0.00002 * sin(3 * Mp + M) +
			0.00002 * sin(4 * Mp);
	} else {
		jde +=
			-0.62801 * sin(Mp) +
			0.17172 * E * sin(M) -
			0.01183 * E * sin(Mp + M) +
			0.00862 * sin(2 * Mp) +
			0.00804 * sin(2 * F) +
			0.00454 * E * sin(Mp - M) +
			0.00204 * E * E * sin(2 * M) -
			0.0018 * sin(Mp - 2 * F) -
			0.0007 * sin(Mp + 2 * F) -
			0.0004 * sin(3 * Mp) -
			0.00034 * E * sin(2 * Mp - M) +
			0.00032 * E * sin(M + 2 * F) +
			0.00032 * E * sin(M - 2 * F) -
			0.00028 * E * E * sin(Mp + 2 * M) +
			0.00027 * E * sin(2 * Mp + M) -
			0.00017 * sin(O) -
			0.00005 * sin(Mp - M - 2 * F) +
			0.00004 * sin(2 * Mp + 2 * F) -
			0.00004 * sin(Mp + M + 2 * F) +
			0.00004 * sin(Mp - 2 * M) +
			0.00003 * sin(Mp + M - 2 * F) +
			0.00003 * sin(3 * M) +
			0.00002 * sin(2 * Mp - 2 * F) +
			0.00002 * sin(Mp - M + 2 * F) -
			0.00002 * sin(3 * Mp + M);
		const W =
			0.00306 -
			0.00038 * E * cos(M) +
			0.00026 * cos(Mp) -
			0.00002 * cos(Mp - M) +
			0.00002 * cos(Mp + M) +
			0.00002 * cos(2 * F);
		jde += fraction === 1 ? W : -W;
	}

	const A = [
		[299.77 + 0.107408 * k - 0.009173 * T2, 0.000325],
		[251.88 + 0.016321 * k, 0.000165],
		[251.83 + 26.651886 * k, 0.000164],
		[349.42 + 36.412478 * k, 0.000126],
		[84.66 + 18.206239 * k, 0.00011],
		[141.74 + 53.303771 * k, 0.000062],
		[207.14 + 2.453732 * k, 0.00006],
		[154.84 + 7.30686 * k, 0.000056],
		[34.52 + 27.261239 * k, 0.000047],
		[207.19 + 0.121824 * k, 0.000042],
		[291.34 + 1.844379 * k, 0.00004],
		[161.72 + 24.198154 * k, 0.000037],
		[239.56 + 25.513099 * k, 0.000035],
		[331.55 + 3.592518 * k, 0.000023],
	];
	for (const [angle, coefficient] of A) jde += coefficient * sin(rad(angle));

	return jde;
}

// Instante (Date) de la fase k, en tiempo universal.
export function moonPhaseInstant(k) {
	const jde = moonPhaseJDE(k);
	const year = 2000 + k / 12.3685;
	const jd = jde - deltaTSeconds(year) / 86400;
	return new Date((jd - 2440587.5) * 86400000);
}

const zoneFormatters = new Map();
function localDateKey(instant, timeZone) {
	if (!zoneFormatters.has(timeZone)) {
		zoneFormatters.set(
			timeZone,
			new Intl.DateTimeFormat("en-CA", {
				timeZone,
				year: "numeric",
				month: "2-digit",
				day: "2-digit",
			}),
		);
	}
	const parts = zoneFormatters.get(timeZone).formatToParts(instant);
	const get = (type) => Number(parts.find((part) => part.type === type)?.value);
	return dateKey({ year: get("year"), month: get("month") - 1, day: get("day") });
}

const moonCache = new Map();

// Devuelve un Map "AAAA-MM-DD" -> "new" | "first" | "full" | "last".
export function moonPhases(year, timeZone = MOON_TIME_ZONE) {
	const cacheKey = `${year}|${timeZone}`;
	if (moonCache.has(cacheKey)) return moonCache.get(cacheKey);
	const phases = new Map();
	const prefix = `${pad(year, 4)}-`;
	const firstK = Math.floor((year - 2000) * 12.3685) - 1;
	const lastK = Math.ceil((year + 1 - 2000) * 12.3685) + 1;
	for (let k = firstK; k <= lastK; k++) {
		for (let quarter = 0; quarter < 4; quarter++) {
			const key = localDateKey(moonPhaseInstant(k + quarter / 4), timeZone);
			if (key.startsWith(prefix)) phases.set(key, PHASES[quarter]);
		}
	}
	moonCache.set(cacheKey, phases);
	return phases;
}
