// =============================================================================
// TEXTOS EN INGLÉS
// Misma estructura que es.js. Lo que no esté aquí se toma de es.js.
// Los placeholders llevan "EN ·" para que se note qué falta traducir.
// =============================================================================

export default {
	meta: {
		title: "{name} | Persona Portfolio",
		description: "[EN · Descripción corta de tu portafolio para buscadores]",
	},

	common: {
		back: "Back",
		goBack: "Go back",
	},

	// ---------------------------------------------------------------------------
	// INTERFAZ
	// ---------------------------------------------------------------------------

	menu: {
		items: {
			about: "ABOUT ME",
			resume: "RESUME",
			socials: "SOCIALS",
			calendar: "CALENDAR",
			settings: "SETTINGS",
		},
		sideName: "{name}",
		status: {
			value: "[EN · TU ESTADO, p. ej. Available]",
			label: "current status",
		},
		descriptions: {
			about: { title: "Get to know me", subtitle: "Profile" },
			resume: { title: "Check my track record", subtitle: "Resume" },
			socials: { title: "Find me online", subtitle: "Links" },
			calendar: { title: "Check my schedule", subtitle: "Calendar" },
			settings: { title: "Adjust audio and language", subtitle: "Settings" },
		},
		hints: [{ key: "↑↓", text: "Navigate" }],
		confirm: "Confirm",
		navLabel: "Main menu",
	},

	about: {
		title: "About me",
		facetsLabel: "Facets",
		prev: "Previous facet (LB)",
		next: "Next facet (RB)",
		since: "since",
		tools: "Tools",
		branch: "FIELD",
		question: "Which facet do you want to know?",
		guide: "Guide",
		experience: "Experience",
		back: "Back",
		chartTitle: "EXPERIENCE",
		chartLabel: "Mastery of {facet}, from 0 to 10",
		level: "{level} out of 10",
		ranks: [
			{ from: 0, text: "Novice" },
			{ from: 2, text: "Apprentice" },
			{ from: 4, text: "Competent" },
			{ from: 6, text: "Advanced" },
			{ from: 8, text: "Expert" },
			{ from: 10, text: "Master" },
		],
	},

	resume: {
		title: "Resume",
		list: "LIST",
		banner: "CAREER",
		position: "POSITION",
		years: "YEARS",
		yearsLabel: "{years} years of experience",
		listLabel: "Jobs",
		positionsLabel: "Positions",
		prev: "Previous job (LB)",
		next: "Next job (RB)",
		question: "Which job do you want to view?",
		guide: "Guide",
		confirm: "Confirm",
		back: "Back",
	},

	socials: {
		title: "My Socials",
		ringTitle: "SOCIAL",
		listLabel: "Social networks",
		prev: "Previous network (LB)",
		next: "Next network (RB)",
		roles: { leader: "MAIN", party: "LINK" },
		level: "Lv",
		followers: "FL",
		question: "Which network do you want to visit?",
		guide: "Guide",
		visit: "Visit",
		back: "Back",
	},

	calendar: {
		title: "CALENDAR",
		yearLabel: "Year (type any year)",
		prevMonth: "Previous month",
		nextMonth: "Next month",
		weekdays: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
		weekdaysShort: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
		months: [
			"January", "February", "March", "April", "May", "June",
			"July", "August", "September", "October", "November", "December",
		],
		today: "TODAY",
		agenda: "Agenda",
		timeLabel: "Time",
		noCards: "No appointments this month",
		nothing: "Nothing in particular",
		holiday: "Holiday: {name}",
		moon: {
			new: "New moon",
			first: "First quarter",
			full: "Full moon",
			last: "Last quarter",
		},
		holidays: {
			newYear: "New Year's Day",
			constitution: "Constitution Day",
			juarez: "Benito Juárez's Birthday",
			labor: "Labor Day",
			independence: "Independence Day",
			transition: "Presidential Inauguration",
			revolution: "Revolution Day",
			christmas: "Christmas Day",
		},
		helpTitle: "My calendar",
		helpSubtitle: "Schedule",
		book: "Book an appointment",
		back: "Back",
		mailSubject: "Appointment on {date}",
	},

	settings: {
		title: "SETTINGS",
		audio: "AUDIO:",
		on: "ON",
		off: "OFF",
		language: "LANGUAGE:",
		languages: { es: "SPANISH", en: "ENGLISH", fr: "FRENCH" },
		previous: "Previous option",
		next: "Next option",
		help: {
			audio: "Turn sound effects on or off",
			language: "Change the page language",
		},
		helpSubtitle: "Settings",
		change: "Change",
		back: "Back",
	},

	// ---------------------------------------------------------------------------
	// TU CONTENIDO EN INGLÉS
	// ---------------------------------------------------------------------------

	facets: {
		fisico: {
			name: "PHYSICIST",
			title: "B.Sc. in Physics",
			branch: "Exact sciences",
			counters: ["Projects", "Courses"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		artista: {
			name: "ARTIST",
			title: "Artist and illustrator",
			branch: "Visual arts",
			counters: ["Works", "Exhibitions"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		programador: {
			name: "PROGRAMMER",
			title: "Programming technician",
			branch: "Technology",
			counters: ["Repositories", "Languages"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		linguista: {
			name: "LINGUIST",
			title: "Language constructor",
			branch: "Humanities",
			counters: ["Conlangs", "Languages"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
	},

	// company sale de es.js mientras no la cambies aquí.
	jobs: {
		"trabajo-1": {
			title: "[EN · PUESTO 1]",
			description:
				"[EN · Cómo es la empresa 1: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[EN · NOMBRE LARGO DEL PRIMER PUESTO]",
					activities: "[EN · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
				"puesto-2": {
					name: "[EN · NOMBRE LARGO DEL SEGUNDO PUESTO]",
					activities: "[EN · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-2": {
			title: "[EN · PUESTO 2]",
			description:
				"[EN · Cómo es la empresa 2: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[EN · NOMBRE LARGO DEL PUESTO]",
					activities: "[EN · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-3": {
			title: "[EN · PUESTO 3]",
			description:
				"[EN · Cómo es la empresa 3: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[EN · NOMBRE LARGO DEL PUESTO]",
					activities: "[EN · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-4": {
			title: "[EN · PUESTO 4]",
			description:
				"[EN · Cómo es la empresa 4: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[EN · NOMBRE LARGO DEL PUESTO]",
					activities: "[EN · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
	},

	links: {
		email: "Email",
	},
};
