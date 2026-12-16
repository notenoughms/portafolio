// =============================================================================
// TEXTOS EN FRANCÉS
// Misma estructura que es.js. Lo que no esté aquí se toma de es.js.
// Los placeholders llevan "FR ·" para que se note qué falta traducir.
// =============================================================================

export default {
	meta: {
		title: "{name} | Portfolio Persona",
		description: "[FR · Descripción corta de tu portafolio para buscadores]",
	},

	common: {
		back: "Retour",
		goBack: "Revenir en arrière",
	},

	// ---------------------------------------------------------------------------
	// INTERFAZ
	// ---------------------------------------------------------------------------

	menu: {
		items: {
			about: "À PROPOS",
			resume: "PARCOURS",
			socials: "RÉSEAUX",
			calendar: "CALENDRIER",
			settings: "RÉGLAGES",
		},
		sideName: "{name}",
		status: {
			value: "[FR · TU ESTADO, p. ej. Disponible]",
			label: "statut actuel",
		},
		descriptions: {
			about: { title: "Faire connaissance", subtitle: "Profil" },
			resume: { title: "Voir mon parcours", subtitle: "Parcours" },
			socials: { title: "Me retrouver en ligne", subtitle: "Liens" },
			calendar: { title: "Voir mon agenda", subtitle: "Calendrier" },
			settings: { title: "Régler le son et la langue", subtitle: "Réglages" },
		},
		hints: [{ key: "↑↓", text: "Naviguer" }],
		confirm: "Valider",
		navLabel: "Menu principal",
	},

	about: {
		title: "À propos",
		facetsLabel: "Facettes",
		prev: "Facette précédente (LB)",
		next: "Facette suivante (RB)",
		since: "depuis",
		tools: "Outils",
		branch: "DOMAINE",
		question: "Quelle facette veux-tu découvrir ?",
		guide: "Guide",
		experience: "Expérience",
		back: "Retour",
		chartTitle: "EXPÉRIENCE",
		chartLabel: "Maîtrise de {facet}, de 0 à 10",
		level: "{level} sur 10",
		ranks: [
			{ from: 0, text: "Novice" },
			{ from: 2, text: "Apprenti" },
			{ from: 4, text: "Compétent" },
			{ from: 6, text: "Avancé" },
			{ from: 8, text: "Expert" },
			{ from: 10, text: "Maître" },
		],
	},

	resume: {
		title: "CV",
		list: "LISTE",
		banner: "PARCOURS",
		position: "POSTE",
		years: "ANS",
		yearsLabel: "{years} ans d'expérience",
		listLabel: "Emplois",
		positionsLabel: "Postes",
		prev: "Emploi précédent (LB)",
		next: "Emploi suivant (RB)",
		question: "Quel emploi veux-tu voir ?",
		guide: "Guide",
		confirm: "Confirmer",
		back: "Retour",
	},

	socials: {
		title: "Mes réseaux",
		ringTitle: "RÉSEAUX",
		listLabel: "Réseaux sociaux",
		prev: "Réseau précédent (LB)",
		next: "Réseau suivant (RB)",
		roles: { leader: "PRINCIPAL", party: "RÉSEAU" },
		level: "Nv",
		followers: "AB",
		question: "Quel réseau veux-tu visiter ?",
		guide: "Guide",
		visit: "Visiter",
		back: "Retour",
	},

	calendar: {
		title: "CALENDRIER",
		yearLabel: "Année (tapez n'importe quelle année)",
		prevMonth: "Mois précédent",
		nextMonth: "Mois suivant",
		weekdays: ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"],
		weekdaysShort: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"],
		months: [
			"Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
			"Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
		],
		today: "AUJ.",
		agenda: "Agenda",
		timeLabel: "Heure",
		noCards: "Aucun rendez-vous ce mois-ci",
		nothing: "Rien de particulier",
		holiday: "Jour férié : {name}",
		moon: {
			new: "Nouvelle lune",
			first: "Premier quartier",
			full: "Pleine lune",
			last: "Dernier quartier",
		},
		holidays: {
			newYear: "Jour de l'An",
			constitution: "Jour de la Constitution",
			juarez: "Anniversaire de Benito Juárez",
			labor: "Fête du Travail",
			independence: "Fête de l'Indépendance",
			transition: "Investiture présidentielle",
			revolution: "Jour de la Révolution",
			christmas: "Noël",
		},
		helpTitle: "Mon calendrier",
		helpSubtitle: "Planning",
		book: "Prendre rendez-vous",
		back: "Retour",
		mailSubject: "Rendez-vous le {date}",
	},

	settings: {
		title: "RÉGLAGES",
		audio: "AUDIO :",
		on: "OUI",
		off: "NON",
		language: "LANGUE :",
		languages: { es: "ESPAGNOL", en: "ANGLAIS", fr: "FRANÇAIS" },
		previous: "Option précédente",
		next: "Option suivante",
		help: {
			audio: "Activer ou couper les effets sonores",
			language: "Changer la langue de la page",
		},
		helpSubtitle: "Réglages",
		change: "Changer",
		back: "Retour",
	},

	// ---------------------------------------------------------------------------
	// TU CONTENIDO EN FRANCÉS
	// ---------------------------------------------------------------------------

	facets: {
		fisico: {
			name: "PHYSICIEN",
			title: "Licencié en physique",
			branch: "Sciences exactes",
			counters: ["Projets", "Cours"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		artista: {
			name: "ARTISTE",
			title: "Artiste et illustrateur",
			branch: "Arts visuels",
			counters: ["Œuvres", "Expositions"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		programador: {
			name: "PROGRAMMEUR",
			title: "Technicien en programmation",
			branch: "Technologie",
			counters: ["Dépôts", "Langages"],
			skills: {
				skill1: "[...]",
				skill2: "[...]",
				skill3: "[...]",
				skill4: "[...]",
				skill5: "[...]",
			},
		},
		linguista: {
			name: "LINGUISTE",
			title: "Créateur de langues",
			branch: "Sciences humaines",
			counters: ["Langues", "Idiomes"],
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
			title: "[FR · PUESTO 1]",
			description:
				"[FR · Cómo es la empresa 1: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[FR · NOMBRE LARGO DEL PRIMER PUESTO]",
					activities: "[FR · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
				"puesto-2": {
					name: "[FR · NOMBRE LARGO DEL SEGUNDO PUESTO]",
					activities: "[FR · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-2": {
			title: "[FR · PUESTO 2]",
			description:
				"[FR · Cómo es la empresa 2: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[FR · NOMBRE LARGO DEL PUESTO]",
					activities: "[FR · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-3": {
			title: "[FR · PUESTO 3]",
			description:
				"[FR · Cómo es la empresa 3: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[FR · NOMBRE LARGO DEL PUESTO]",
					activities: "[FR · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
		"trabajo-4": {
			title: "[FR · PUESTO 4]",
			description:
				"[FR · Cómo es la empresa 4: a qué se dedica, dónde está y cómo es trabajar ahí, en 2 o 3 frases]",
			positions: {
				"puesto-1": {
					name: "[FR · NOMBRE LARGO DEL PUESTO]",
					activities: "[FR · Qué hacías en este puesto y con qué herramientas, en 2 o 3 frases]",
				},
			},
		},
	},

	links: {
		email: "E-mail",
	},
};
