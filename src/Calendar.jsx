import { useEffect, useMemo, useRef, useState } from "react";
import HelpBar from "./components/HelpBar";
import { AGENDA_CARDS, DAY_NOTES } from "./data/agenda";
import { SOCIAL_LINKS } from "./data/portfolioData";
import { useI18n } from "./i18n";
import { DEFAULT_LANG, fill } from "./i18n/config";
import {
	addDays,
	addMonths,
	clampDay,
	dateKey,
	daysInMonth,
	formatDate,
	MAX_YEAR,
	MIN_YEAR,
	mexicanHolidays,
	monthGrid,
	moonPhases,
	parseDateKey,
	todayDate,
	weekdayIndex,
} from "./lib/calendar";
import { focusedControlHandles } from "./lib/keys";
import { usePersonaSfx } from "./lib/usePersonaSfx";
import { useSafeBackNavigation } from "./lib/useSafeBackNavigation";

// En pantallas horizontales la página es un lienzo de 1920×1080 (las medidas
// de la referencia) que se escala para caber en la ventana.
const STAGE_W = 1920;
const STAGE_H = 1080;

// Correo para "Agendar cita": el enlace "email" de src/data/portfolioData.js.
const EMAIL = (SOCIAL_LINKS.find((link) => link.id === "email")?.href ?? "").replace(
	/^mailto:/i,
	"",
);

function stageScale() {
	return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
}

// Texto simple o { es, en, fr } -> texto en el idioma actual.
function localized(value, lang) {
	if (value == null) return "";
	if (typeof value === "string") return value;
	return value[lang] ?? value[DEFAULT_LANG] ?? Object.values(value)[0] ?? "";
}

// "10:00 - 11:30" -> ¿de día (antes de las 18:00) y/o de noche (18:00 o más)?
function dayPeriods(time) {
	const hours = [...String(time ?? "").matchAll(/(\d{1,2})(?::(\d{2}))?/g)].map(
		(match) => Number(match[1]) + Number(match[2] ?? 0) / 60,
	);
	if (!hours.length) return { day: false, night: false };
	const start = hours[0];
	const end = hours[hours.length - 1];
	return { day: start < 18, night: start >= 18 || end >= 18 };
}

const CARDS = AGENDA_CARDS.map((card) => {
	const start = parseDateKey(card.date);
	if (!start) return null;
	const end = parseDateKey(card.until) ?? start;
	const startKey = dateKey(start);
	const endKey = dateKey(end) < startKey ? startKey : dateKey(end);
	return { ...card, start, startKey, endKey, ...dayPeriods(card.time) };
})
	.filter(Boolean)
	.sort((a, b) => a.startKey.localeCompare(b.startKey));

const shortDate = (key) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;

function SunIcon() {
	return (
		<svg viewBox="0 0 48 48" aria-hidden="true">
			<circle cx="24" cy="24" r="9" />
			<g strokeWidth="4" strokeLinecap="round">
				{[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
					<line
						key={angle}
						x1="24"
						y1="6"
						x2="24"
						y2="10"
						transform={`rotate(${angle} 24 24)`}
					/>
				))}
			</g>
		</svg>
	);
}

function MoonIcon() {
	return (
		<svg viewBox="0 0 48 48" aria-hidden="true">
			<path d="M30 5 A19 19 0 1 0 43 34 A15.5 15.5 0 0 1 30 5 Z" />
		</svg>
	);
}

function Chevron({ direction }) {
	return (
		<svg viewBox="0 0 40 48" aria-hidden="true" className="cal-chevron">
			<polygon
				points={direction === "left" ? "34,4 6,24 34,44 26,24" : "6,4 34,24 6,44 14,24"}
			/>
		</svg>
	);
}

export default function Calendar() {
	const { t, lang } = useI18n();
	const text = t.calendar;
	const { goBack } = useSafeBackNavigation("/");
	const { playHover, playConfirm, playBack, playInvalid } = usePersonaSfx();

	const [today] = useState(todayDate);
	const [selected, setSelected] = useState(today);
	const [yearDraft, setYearDraft] = useState(null); // texto mientras se escribe
	const [scale, setScale] = useState(stageScale);

	const { year, month } = selected;
	const todayKey = dateKey(today);
	const selectedKey = dateKey(selected);

	useEffect(() => {
		const onResize = () => setScale(stageScale());
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);

	// ── Datos del mes ──
	const weeks = useMemo(() => monthGrid(year, month), [year, month]);
	const holidays = useMemo(() => mexicanHolidays(year), [year]);
	const moons = useMemo(() => moonPhases(year), [year]);

	const monthStartKey = dateKey({ year, month, day: 1 });
	const monthEndKey = dateKey({ year, month, day: daysInMonth(year, month) });
	const monthCards = CARDS.filter(
		(card) => card.startKey <= monthEndKey && card.endKey >= monthStartKey,
	);

	// Líneas bajo los días de las citas de varios días (una por fila).
	const ranges = [];
	monthCards
		.filter((card) => card.endKey > card.startKey)
		.forEach((card, cardIndex) => {
			weeks.forEach((week, row) => {
				const cols = week
					.map((day, col) => (day ? { col, key: dateKey({ year, month, day }) } : null))
					.filter((cell) => cell && cell.key >= card.startKey && cell.key <= card.endKey)
					.map((cell) => cell.col);
				if (cols.length) {
					ranges.push({ row, from: cols[0], to: cols[cols.length - 1], cardIndex });
				}
			});
		});
	// Punto bajo el número: días con notas o con una cita de un solo día.
	const dotKeys = new Set([
		...Object.keys(DAY_NOTES),
		...monthCards.filter((card) => card.endKey === card.startKey).map((card) => card.startKey),
	]);

	// ── Notas del día seleccionado ──
	const bullets = [];
	const holidayId = holidays.get(selectedKey);
	if (holidayId) {
		bullets.push({
			type: "holiday",
			text: fill(text.holiday, { name: text.holidays[holidayId] }),
		});
	}
	const phase = moons.get(selectedKey);
	if (phase) bullets.push({ type: "moon", text: text.moon[phase] });
	(DAY_NOTES[selectedKey] ?? []).forEach((note) =>
		bullets.push({ type: "note", text: localized(note, lang) }),
	);

	const dateLabel = `${formatDate(selected)} (${text.weekdaysShort[weekdayIndex(selected)]})`;
	const mailHref = EMAIL
		? `mailto:${EMAIL}?subject=${encodeURIComponent(
				fill(text.mailSubject, { date: formatDate(selected) }),
			)}`
		: null;

	// ── Acciones ──
	const inRange = (date) => date.year >= MIN_YEAR && date.year <= MAX_YEAR;

	const selectDate = (date) => {
		if (!inRange(date)) {
			playInvalid();
			return;
		}
		if (dateKey(date) !== selectedKey) playHover();
		setSelected(date);
	};

	const changeMonth = (amount) => {
		const next = addMonths(selected, amount);
		if (!inRange(next)) {
			playInvalid();
			return;
		}
		playConfirm();
		setSelected(clampDay(next.year, next.month, selected.day));
	};

	const applyYear = (value) => {
		const nextYear = Number.parseInt(value, 10);
		if (!Number.isInteger(nextYear) || nextYear < MIN_YEAR || nextYear > MAX_YEAR) {
			return false;
		}
		if (nextYear !== year) {
			playConfirm();
			setSelected(clampDay(nextYear, month, selected.day));
		}
		return true;
	};

	// Botón Atrás (tecla ESC).
	const handleBack = () => {
		playBack();
		goBack();
	};

	// Botón Acción (tecla ENTER): abre el correo para agendar una cita.
	// Con el ratón lo abre el propio enlace; con el teclado, esta función.
	const bookAppointment = () => {
		if (!mailHref) return;
		playConfirm();
		window.location.href = mailHref;
	};

	// Teclado: flechas mueven el día; RePág/AvPág (o Q/E) cambian el mes;
	// ENTER = botón Acción; ESC (o Retroceso) = botón Atrás.
	const keyHandler = useRef(null);
	useEffect(() => {
		keyHandler.current = (e) => {
			if (e.target.closest?.("input, textarea")) return;
			if (e.key === "Enter") {
				if (focusedControlHandles(e)) return;
				e.preventDefault();
				bookAppointment();
				return;
			}
			const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
			const key = e.key.toLowerCase();
			if (moves[e.key] !== undefined) {
				e.preventDefault();
				selectDate(addDays(selected, moves[e.key]));
			} else if (e.key === "PageUp" || key === "q") {
				e.preventDefault();
				changeMonth(-1);
			} else if (e.key === "PageDown" || key === "e") {
				e.preventDefault();
				changeMonth(1);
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

	const prev = addMonths(selected, -1);
	const next = addMonths(selected, 1);
	const titleSize = Math.round(108 * Math.min(1, 8 / text.title.length));

	return (
		<div className="cal-root">
			<style>{CSS}</style>

			<div className="cal-stage" style={{ "--s": scale }}>
				<div className="cal-band" aria-hidden="true" />
				<div className="cal-disc" aria-hidden="true" />

				{/* ── Izquierda: calendario ── */}
				<section className="cal-left">
					<div className="cal-head">
						<h1 className="cal-title" style={{ "--title-size": `${titleSize}px` }}>
							{text.title}
						</h1>
						<input
							className="cal-year"
							type="text"
							inputMode="numeric"
							maxLength={4}
							aria-label={text.yearLabel}
							title={text.yearLabel}
							value={yearDraft ?? String(year)}
							onFocus={(e) => {
								setYearDraft(String(year));
								e.target.select();
							}}
							onChange={(e) => {
								const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
								setYearDraft(digits);
								if (digits.length === 4) applyYear(digits);
							}}
							onBlur={() => {
								if (yearDraft) applyYear(yearDraft);
								setYearDraft(null);
							}}
							onKeyDown={(e) => {
								e.stopPropagation();
								if (e.key === "Enter") e.currentTarget.blur();
								if (e.key === "Escape") {
									setYearDraft(String(year));
									e.currentTarget.blur();
								}
							}}
						/>
					</div>

					<div className="cal-months">
						<button
							type="button"
							className="cal-nav cal-nav-prev"
							onClick={() => changeMonth(-1)}
							aria-label={`${text.prevMonth}: ${text.months[prev.month]} ${prev.year}`}>
							<span className={`cal-nav-num${prev.month >= 9 ? " two" : ""}`}>
								{prev.month + 1}
							</span>
							<Chevron direction="left" />
							<span className="cal-nav-btn">LB</span>
						</button>

						<h2
							className={`cal-month${month >= 9 ? " two" : ""}`}
							aria-label={`${text.months[month]} ${year}`}>
							{month + 1}
						</h2>

						<button
							type="button"
							className="cal-nav cal-nav-next"
							onClick={() => changeMonth(1)}
							aria-label={`${text.nextMonth}: ${text.months[next.month]} ${next.year}`}>
							<span className="cal-nav-btn">RB</span>
							<Chevron direction="right" />
							<span className={`cal-nav-num${next.month >= 9 ? " two" : ""}`}>
								{next.month + 1}
							</span>
						</button>
					</div>

					<div className="cal-grid">
						<div className="cal-weekdays" aria-hidden="true">
							{text.weekdays.map((label, col) => (
								<span key={label} className={col >= 5 ? "weekend" : undefined}>
									{label}
								</span>
							))}
						</div>

						<div className="cal-weeks" role="grid" aria-label={`${text.months[month]} ${year}`}>
							{weeks.map((week, row) =>
								week.map((day, col) => {
									if (!day) return <span key={`${row}-${col}`} className="cal-empty" />;
									const date = { year, month, day };
									const key = dateKey(date);
									const holiday = holidays.get(key);
									const moon = moons.get(key);
									const isSelected = key === selectedKey;
									const isToday = key === todayKey;
									const labels = [
										`${day} ${text.months[month]} ${year}`,
										isToday && text.today,
										holiday && text.holidays[holiday],
										moon && text.moon[moon],
									].filter(Boolean);
									const classes = [
										"cal-day",
										col >= 5 && "weekend",
										key < todayKey && "past",
										isSelected && "selected",
										holiday && "holiday",
									]
										.filter(Boolean)
										.join(" ");

									return (
										<button
											key={key}
											type="button"
											role="gridcell"
											className={classes}
											aria-selected={isSelected}
											aria-label={labels.join(", ")}
											title={labels.slice(1).join(" · ") || undefined}
											onClick={() => selectDate(date)}>
											{moon ? <span className={`cal-moon ${moon}`} /> : null}
											{holiday ? <span className="cal-holiday" /> : null}
											{isSelected ? <span className="cal-triangle" /> : null}
											{isToday ? <span className="cal-today">{text.today}</span> : null}
											<span className="cal-num">{day}</span>
											{dotKeys.has(key) ? <span className="cal-dot" /> : null}
										</button>
									);
								}),
							)}

							{ranges.map((range) => (
								<span
									key={`${range.cardIndex}-${range.row}`}
									className="cal-range"
									style={{
										"--row": range.row,
										"--from": range.from,
										"--to": range.to,
									}}
								/>
							))}
						</div>
					</div>
				</section>

				{/* ── Derecha: agenda y notas ── */}
				<section className="cal-right">
					<h2 className="cal-agenda-title">{text.agenda}</h2>

					<div className="cal-cards">
						{monthCards.length ? (
							monthCards.map((card) => {
								const active = selectedKey >= card.startKey && selectedKey <= card.endKey;
								const span =
									card.startKey === card.endKey
										? shortDate(card.startKey)
										: `${shortDate(card.startKey)} – ${shortDate(card.endKey)}`;
								return (
									<button
										key={`${card.startKey}-${localized(card.title, DEFAULT_LANG)}`}
										type="button"
										className={`cal-card${active ? " active" : ""}${card.banner ? " has-banner" : ""}`}
										style={
											card.banner
												? { "--banner": `url("${card.banner.replace(/"/g, "%22")}")` }
												: undefined
										}
										onClick={() =>
											selectDate(
												card.startKey < monthStartKey ? { year, month, day: 1 } : card.start,
											)
										}>
										<span className="cal-card-icons">
											<span className={`cal-icon sun${card.day ? " on" : ""}`}>
												<SunIcon />
											</span>
											<span className={`cal-icon moon${card.night ? " on" : ""}`}>
												<MoonIcon />
											</span>
										</span>
										<span className="cal-card-body">
											<span className="cal-card-date">{span}</span>
											<span className="cal-card-title">{localized(card.title, lang)}</span>
											{card.time ? (
												<span className="cal-card-time">
													<span className="cal-pill">{text.timeLabel}</span>
													{card.time}
												</span>
											) : null}
										</span>
									</button>
								);
							})
						) : (
							<p className="cal-no-cards">{text.noCards}</p>
						)}
					</div>

					<div className="cal-datebar" aria-live="polite">
						{dateLabel}
					</div>

					<ul className="cal-notes">
						{bullets.length ? (
							bullets.map((bullet, i) => (
								<li key={i} className={bullet.type}>
									{bullet.text}
								</li>
							))
						) : (
							<li className="empty">{text.nothing}</li>
						)}
					</ul>
				</section>

			</div>

			{/* Abajo a la derecha: el mismo menú que la página principal,
			    fuera del lienzo escalado para quedar en la esquina de la pantalla. */}
			<HelpBar
				title={text.helpTitle}
				subtitle={text.helpSubtitle}
				actionButton={
					mailHref ? { text: text.book, href: mailHref, onClick: playConfirm } : null
				}
				backButton={{ text: text.back, onClick: handleBack }}
			/>
		</div>
	);
}

// Colores sólidos de la referencia (medidos en la captura a 1920×1080).
const CSS = `
  .cal-root {
    --blue: #0c45c6;
    --navy: #070946;
    --cyan: #36e2fd;
    --moon: #4f82f2;
    --orange: #f5961d;
    --pink: #ff6eb4;
    --card: #4f4c45;
    --cell: 110px;
    position: relative;
    width: 100vw;
    height: 100dvh;
    min-height: 100vh;
    overflow: hidden;
    background: #ffffff;
    font-family: 'Montserrat', sans-serif;
  }

  .cal-stage {
    position: absolute;
    top: 0;
    left: 0;
    width: ${STAGE_W}px;
    height: ${STAGE_H}px;
    transform: scale(var(--s, 1));
    transform-origin: top left;
  }

  /* Franja cian de arriba a la derecha: su diagonal pasa por (1340, 74) y (1920, 393) */
  .cal-band {
    position: absolute;
    left: 0;
    top: 0;
    width: 2700px;
    height: 900px;
    background: var(--cyan);
    clip-path: polygon(1200px 0, 2700px 0, 2700px 822px, 1340px 74px);
  }

  /* Disco azul: centro (438, 191), radio 911 */
  .cal-disc {
    position: absolute;
    left: -473px;
    top: -720px;
    width: 1822px;
    height: 1822px;
    border-radius: 50%;
    background: var(--blue);
  }

  .cal-left,
  .cal-right {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .cal-left > *,
  .cal-right > * { pointer-events: auto; }

  /* :where() deja esta limpieza sin prioridad, para que los colores y fondos
     de cada clase sí se apliquen. */
  :where(button.cal-nav, button.cal-day, button.cal-card) {
    font: inherit;
    border: 0;
    background: none;
    padding: 0;
    color: inherit;
    cursor: pointer;
    text-decoration: none;
  }

  /* ── Título y año ── */
  .cal-head {
    position: absolute;
    left: -6px;
    top: 6px;
    z-index: 3;
    display: inline-flex;
    flex-direction: column;
    align-items: flex-end;
  }
  .cal-title {
    margin: 0;
    font-size: var(--title-size, 108px);
    font-weight: 900;
    font-style: italic;
    line-height: 0.92;
    letter-spacing: -0.045em;
    color: #ffffff;
    white-space: nowrap;
  }
  .cal-year {
    width: 4.6em;
    margin-top: -2px;
    margin-right: -0.42em;
    padding: 0 0 2px;
    border: 0;
    border-bottom: 3px solid transparent;
    background: transparent;
    outline: none;
    font: italic 800 34px 'Montserrat', sans-serif;
    letter-spacing: 0.42em;
    text-align: right;
    color: #ffffff;
    caret-color: var(--cyan);
    cursor: text;
  }
  .cal-year:hover,
  .cal-year:focus { border-bottom-color: var(--cyan); }

  /* ── Meses ── */
  .cal-months > * { position: absolute; }
  .cal-month {
    left: 650px;
    top: -79px;
    z-index: 1;
    margin: 0;
    transform: translateX(-50%);
    font-size: 500px;
    font-weight: 900;
    font-style: italic;
    line-height: 1;
    letter-spacing: -0.06em;
    color: var(--navy);
    pointer-events: none;
    user-select: none;
  }
  .cal-month.two { font-size: 360px; top: 41px; }

  /* Meses vecinos. La flecha y el LB/RB van en posición fija (medida en la
     referencia); solo cambia el número, que crece hacia afuera alineado por su
     línea base. En Montserrat, con line-height 1, la línea base queda a 0.86em
     del borde superior: por eso los "top" restan 0.86em. */
  .cal-nav {
    top: 110px;
    z-index: 2;
    width: 330px;
    height: 210px;
  }
  .cal-nav > * { position: absolute; }
  .cal-nav-prev { left: 0; }
  .cal-nav-next { left: 790px; }
  .cal-nav-num {
    top: calc(190px - 0.86em); /* línea base en y = 300 del lienzo */
    font-size: 214px;
    font-weight: 900;
    font-style: italic;
    line-height: 1;
    letter-spacing: -0.06em;
    color: var(--navy);
    white-space: nowrap;
  }
  .cal-nav-num.two { font-size: 150px; }
  .cal-nav-prev .cal-nav-num { right: 155px; } /* termina en x = 175 */
  .cal-nav-next .cal-nav-num { left: 185px; } /* empieza en x = 975 */
  .cal-nav-btn {
    top: calc(155px - 0.86em); /* línea base en y = 265 */
    font-size: 107px;
    font-weight: 900;
    font-style: italic;
    line-height: 1;
    letter-spacing: -0.04em;
    color: #ffffff;
  }
  .cal-nav-prev .cal-nav-btn { left: 190px; }
  .cal-nav-next .cal-nav-btn { left: 15px; }
  .cal-chevron {
    top: 92px;
    z-index: 1;
    width: 50px;
    height: 60px;
    fill: #ff3b3b;
    stroke: #ffffff;
    stroke-width: 3;
    stroke-linejoin: round;
    transition: transform 0.15s ease;
  }
  .cal-nav-prev .cal-chevron { left: 140px; }
  .cal-nav-next .cal-chevron { left: 150px; }
  .cal-nav:hover .cal-chevron { transform: scale(1.18); }
  .cal-nav:focus-visible { outline: 4px solid var(--cyan); outline-offset: 4px; }

  /* ── Cuadrícula ── */
  .cal-grid {
    position: absolute;
    left: 177px;
    top: 287px;
    width: calc(var(--cell) * 7);
    z-index: 2;
  }
  .cal-weekdays {
    display: grid;
    grid-template-columns: repeat(7, var(--cell));
    height: 48px;
    align-items: center;
    justify-items: center;
    font-size: calc(var(--cell) * 0.35);
    font-weight: 900;
    letter-spacing: -0.01em;
    color: #ffffff;
  }
  .cal-weekdays .weekend { color: var(--cyan); }

  .cal-weeks {
    position: relative;
    display: grid;
    grid-template-columns: repeat(7, var(--cell));
    grid-auto-rows: var(--cell);
  }

  .cal-day {
    position: relative;
    display: grid;
    place-items: center;
    color: #ffffff;
  }
  .cal-day > span { position: absolute; }
  .cal-day.weekend { color: var(--cyan); }
  .cal-day.past { color: #9fb5f2; }
  .cal-day.weekend.past { color: #79c9e4; }
  .cal-day.holiday,
  .cal-day.holiday.past { color: #ffffff; }
  .cal-day.selected,
  .cal-day.selected.past { color: #0b0b14; }

  .cal-num {
    position: relative !important;
    z-index: 4;
    font-size: calc(var(--cell) * 0.56);
    font-weight: 700;
    font-style: italic;
    letter-spacing: -0.04em;
    line-height: 1;
    transition: transform 0.15s ease;
  }
  .cal-day:hover .cal-num { transform: scale(1.12); }
  .cal-day:focus-visible { outline: 3px solid var(--cyan); outline-offset: -6px; }

  /* Fases lunares: círculo detrás del número */
  .cal-moon {
    z-index: 1;
    width: calc(var(--cell) * 0.87);
    height: calc(var(--cell) * 0.87);
    border-radius: 50%;
    box-sizing: border-box;
    border: calc(var(--cell) * 0.035) solid var(--moon);
  }
  .cal-moon.full { background: var(--moon); }
  .cal-moon.first { background: linear-gradient(90deg, transparent 50%, var(--moon) 50%); }
  .cal-moon.last { background: linear-gradient(90deg, var(--moon) 50%, transparent 50%); }
  .cal-day.holiday .cal-moon {
    width: calc(var(--cell) * 1);
    height: calc(var(--cell) * 1);
  }

  /* Día festivo: círculo naranja */
  .cal-holiday {
    z-index: 2;
    width: calc(var(--cell) * 0.84);
    height: calc(var(--cell) * 0.84);
    border-radius: 50%;
    background: var(--orange);
  }

  /* Día seleccionado: triángulo rosa */
  .cal-triangle {
    z-index: 3;
    left: calc(50% - var(--cell) * 0.61);
    top: calc(50% - var(--cell) * 0.53);
    width: calc(var(--cell) * 1.23);
    height: calc(var(--cell) * 0.96);
    background: var(--pink);
    clip-path: polygon(54% 0, 100% 62%, 0 100%);
  }

  .cal-today {
    z-index: 5;
    top: calc(50% - var(--cell) * 0.48);
    font-size: calc(var(--cell) * 0.2);
    font-weight: 800;
    letter-spacing: 0.06em;
    color: #ffffff;
  }

  .cal-dot,
  .cal-range::before,
  .cal-range::after {
    width: calc(var(--cell) * 0.12);
    height: calc(var(--cell) * 0.12);
    border-radius: 50%;
    background: #ffffff;
  }
  .cal-dot {
    z-index: 4;
    top: calc(50% + var(--cell) * 0.28);
  }

  /* Línea bajo las citas de varios días */
  .cal-range {
    position: absolute;
    z-index: 4;
    left: calc(var(--cell) * (var(--from) + 0.5));
    width: calc(var(--cell) * (var(--to) - var(--from)));
    top: calc(var(--cell) * (var(--row) + 0.5) + var(--cell) * 0.34);
    height: calc(var(--cell) * 0.03);
    background: #ffffff;
    pointer-events: none;
  }
  .cal-range::before,
  .cal-range::after {
    content: "";
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
  }
  .cal-range::before { left: 0; }
  .cal-range::after { left: 100%; }

  /* ── Agenda ── */
  .cal-agenda-title {
    position: absolute;
    right: 22px;
    top: 22px;
    margin: 0;
    font-size: 128px;
    font-weight: 900;
    line-height: 0.8;
    letter-spacing: -0.05em;
    text-transform: uppercase;
    color: var(--navy);
  }

  .cal-cards {
    position: absolute;
    left: 1397px;
    top: 162px;
    width: 523px;
    max-height: 410px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    scrollbar-width: thin;
  }
  .cal-card {
    flex-shrink: 0;
    display: grid;
    grid-template-columns: 150px 1fr;
    align-items: center;
    min-height: 123px;
    padding: 10px 16px 10px 0;
    text-align: left;
    /* --shade: capa de color sobre el banner, para que el texto se lea.
       Sin banner se ve solo el color de fondo. */
    --shade: rgba(189, 186, 178, 0.82);
    background-color: #bdbab2;
    color: #f5f4f0;
    transition: background-color 0.15s ease;
  }
  .cal-card.active {
    --shade: rgba(28, 27, 24, 0.5);
    background-color: var(--card);
    color: #ffffff;
  }
  .cal-card:hover { --shade: rgba(141, 138, 130, 0.72); background-color: #8d8a82; }
  .cal-card.active:hover { --shade: rgba(28, 27, 24, 0.35); background-color: #5d5a52; }
  .cal-card:focus-visible { outline: 4px solid var(--cyan); outline-offset: -4px; }

  /* Banner de fondo (campo "banner" en src/data/agenda.json) */
  .cal-card.has-banner {
    background-image: linear-gradient(var(--shade), var(--shade)), var(--banner);
    background-size: cover;
    background-position: center;
  }
  .cal-card.has-banner .cal-card-body { text-shadow: 0 2px 0 rgba(0, 0, 0, 0.45); }

  .cal-card-icons {
    display: flex;
    justify-content: center;
    gap: 8px;
  }
  .cal-icon svg {
    display: block;
    width: 46px;
    height: 46px;
    fill: #8f8c84;
    stroke: #8f8c84;
  }
  .cal-card.active .cal-icon svg { fill: #6f6c64; stroke: #6f6c64; }
  .cal-icon.sun.on svg { fill: #f4f2ea; stroke: #f4f2ea; }
  .cal-icon.moon.on svg { fill: var(--cyan); stroke: var(--cyan); }

  .cal-card-body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
  .cal-card-date {
    font-size: 22px;
    font-weight: 700;
    font-style: italic;
    color: var(--cyan);
  }
  .cal-card:not(.active) .cal-card-date { color: #f5f4f0; }
  .cal-card-title {
    font-size: 44px;
    font-weight: 700;
    font-style: italic;
    line-height: 1.05;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
  }
  .cal-card-time {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 28px;
    font-weight: 700;
    font-style: italic;
  }
  .cal-pill {
    padding: 2px 8px;
    background: #ffffff;
    color: var(--card);
    font-size: 24px;
    font-style: normal;
    font-weight: 800;
  }
  .cal-no-cards {
    margin: 0;
    padding: 16px 0 0 6px;
    font: italic 34px Georgia, serif;
    color: #8a93a6;
  }

  .cal-datebar {
    position: absolute;
    left: 1200px;
    top: 591px;
    min-width: 265px;
    height: 47px;
    padding: 0 28px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--cyan);
    font: 700 34px Georgia, serif;
    color: var(--navy);
    white-space: nowrap;
  }

  .cal-notes {
    position: absolute;
    left: 1252px;
    top: 652px;
    width: 640px;
    max-height: 250px;
    overflow-y: auto;
    margin: 0;
    padding: 0;
    list-style: none;
    font: 36px/1.35 Georgia, serif;
    color: #6b7488;
  }
  .cal-notes li {
    position: relative;
    padding-left: 32px;
    margin-bottom: 6px;
  }
  .cal-notes li::before {
    content: "";
    position: absolute;
    left: 4px;
    top: 0.55em;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: currentColor;
  }
  .cal-notes li.holiday { color: #c96f05; }
  .cal-notes li.moon { color: var(--blue); }
  .cal-notes li.empty { color: #aab2c2; }

  /* ── Celular y pantallas verticales: todo en una columna ── */
  @media (max-width: 900px), (max-aspect-ratio: 1/1) {
    .cal-root {
      --cell: calc((100vw - 24px) / 7);
      overflow-y: auto;
    }
    .cal-stage {
      position: static;
      width: auto;
      height: auto;
      transform: none;
    }
    .cal-band,
    .cal-disc { display: none; }

    .cal-left,
    .cal-right { position: static; pointer-events: auto; }

    .cal-left {
      padding: 28px 12px 26px;
      background: var(--blue);
      border-radius: 0 0 40px 40px;
    }

    .cal-head {
      position: static;
      display: flex;
      align-items: flex-start;
    }
    .cal-title { font-size: min(11vw, 64px); }
    .cal-year {
      margin: 2px 0 0;
      font-size: min(6vw, 30px);
      text-align: left;
      width: 4.8em;
    }

    .cal-months {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 6px 0 4px;
    }
    .cal-months > * { position: static; }
    .cal-month,
    .cal-month.two {
      transform: none;
      font-size: min(30vw, 170px);
      line-height: 0.85;
    }
    .cal-nav {
      display: flex;
      align-items: flex-end;
      width: auto;
      height: auto;
    }
    .cal-nav > * { position: static; }
    .cal-nav-num { font-size: min(14vw, 80px); }
    .cal-nav-num.two { font-size: min(10vw, 60px); }
    .cal-nav-btn { font-size: min(7vw, 40px); }
    .cal-chevron { width: 22px; height: 28px; align-self: center; }
    .cal-nav-prev .cal-chevron { margin: 0 -2px 0 -10px; }
    .cal-nav-next .cal-chevron { margin: 0 -6px 0 2px; }

    .cal-grid {
      position: relative;
      left: auto;
      top: auto;
    }
    .cal-weekdays { height: 34px; font-size: calc(var(--cell) * 0.3); }

    .cal-right { padding: 22px 12px 0; }
    .cal-agenda-title {
      position: static;
      text-align: right;
      font-size: min(15vw, 90px);
    }
    .cal-cards {
      position: static;
      width: auto;
      max-height: none;
      margin-top: 12px;
    }
    .cal-card {
      grid-template-columns: 96px 1fr;
      min-height: 92px;
    }
    .cal-icon svg { width: 32px; height: 32px; }
    .cal-card-date { font-size: 15px; }
    .cal-card-title { font-size: 24px; }
    .cal-card-time { font-size: 17px; }
    .cal-pill { font-size: 14px; }
    .cal-no-cards { font-size: 20px; padding: 8px 0 0; }

    .cal-datebar {
      position: static;
      display: inline-flex;
      margin-top: 26px;
      height: 38px;
      min-width: 0;
      padding: 0 18px;
      font-size: 22px;
    }
    .cal-notes {
      position: static;
      width: auto;
      max-height: none;
      margin-top: 14px;
      font-size: 20px;
    }
    .cal-notes li { padding-left: 24px; }
    .cal-notes li::before { width: 9px; height: 9px; }

    /* El menú inferior derecho va al final de la columna */
    .cal-root .help-bar {
      position: static;
      padding-top: 30px;
      padding-bottom: 30px;
    }
  }
`;
