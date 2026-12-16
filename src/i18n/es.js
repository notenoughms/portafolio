// =============================================================================
// TEXTOS EN ESPAÑOL (idioma de respaldo)
// Todo lo que se lee en la página está aquí, en en.js y en fr.js.
// Tu nombre y tus enlaces, que no cambian con el idioma, van en
// src/data/portfolioData.js.
//
// Si a en.js o fr.js les falta algún texto, la página usa el de este archivo.
// {name} y {shortName} se reemplazan con los de portfolioData.js.
// =============================================================================

export default {
	// Pestaña del navegador y descripción para buscadores.
	meta: {
		title: "{name} | Portafolio Persona",
		description: "[Descripción corta de tu portafolio para buscadores]",
	},

	// Botones que aparecen en todas las páginas.
	common: {
		back: "Atrás",
		goBack: "Regresar",
	},

	// ---------------------------------------------------------------------------
	// INTERFAZ
	// ---------------------------------------------------------------------------

	// Menú principal.
	menu: {
		items: {
			about: "SOBRE MÍ",
			resume: "CURRÍCULUM",
			socials: "REDES",
			calendar: "CALENDARIO",
			settings: "AJUSTES",
		},
		// Columna vertical del borde izquierdo: número gris arriba y nombre negro
		// gigante debajo (se corta por abajo: caben unas 6 letras).
		// Si no los cambias en en.js o fr.js, se usan estos mismos.
		sideNumber: "01",
		sideName: "MAHDI",
		// Recuadro blanco de arriba a la izquierda: un dato corto y su etiqueta.
		status: {
			value: "México",
			label: "estatus",
		},
		// Abajo a la derecha: qué hace la opción seleccionada.
		descriptions: {
			about: { title: "Conoce quién soy", subtitle: "Perfil" },
			resume: { title: "Revisa mi trayectoria", subtitle: "Currículum" },
			socials: { title: "Encuéntrame en línea", subtitle: "Enlaces" },
			calendar: { title: "Consulta mi agenda", subtitle: "Calendario" },
			settings: { title: "Ajusta el audio y el idioma", subtitle: "Ajustes" },
		},
		hints: [{ key: "↑↓", text: "Moverse" }],
		// Botón Acción (tecla ENTER): abre la opción seleccionada.
		confirm: "Confirmar",
		navLabel: "Menú principal",
	},

	// Página "Sobre mí": una pantalla por faceta (sus textos van abajo, en
	// "facets"). El botón Acción abre la gráfica de años de experiencia.
	about: {
		title: "Sobre mí",
		facetsLabel: "Facetas",
		prev: "Anterior (LB)",
		next: "Siguiente (RB)",
		// Junto a tus nombres: el año de inicio ("desde 2014") y las herramientas.
		since: "desde",
		tools: "Herramientas",
		// Sobre el recuadro negro de en medio.
		branch: "RAMA",
		// Abajo a la derecha.
		question: "¿Qué faceta quieres conocer?",
		guide: "Guía",
		experience: "Experiencia",
		back: "Atrás",
		// Gráfica de habilidades (botón Acción): cada una con su nivel de 0 a 10.
		chartTitle: "EXPERIENCIA",
		chartLabel: "Dominio de {facet}, del 0 al 10",
		level: "{level} de 10",
		// Texto del recuadro negro de cada habilidad según su nivel: el último
		// cuyo "from" no pase del nivel de la habilidad.
		ranks: [
			{ from: 0, text: "Novato" },
			{ from: 2, text: "Aprendiz" },
			{ from: 4, text: "Competente" },
			{ from: 6, text: "Avanzado" },
			{ from: 8, text: "Experto" },
			{ from: 10, text: "Maestro" },
		],
	},

	// Página "Currículum": la LISTA de trabajos y, con el botón Acción, el
	// detalle del trabajo elegido. Los textos de cada trabajo van abajo, en "jobs".
	resume: {
		title: "Currículum",
		// Título de la lista de trabajos y de la lista de puestos del detalle.
		list: "LISTA",
		// Texto gris gigante junto a la lista y título grande del detalle.
		banner: "TRAYECTORIA",
		// Etiqueta junto al nombre del puesto, en el detalle.
		position: "PUESTO",
		// Junto al número de años de experiencia.
		years: "AÑOS",
		yearsLabel: "{years} años de experiencia",
		listLabel: "Trabajos",
		positionsLabel: "Puestos",
		prev: "Anterior (LB)",
		next: "Siguiente (RB)",
		// Abajo a la derecha.
		question: "¿Qué trabajo quieres ver?",
		guide: "Guía",
		confirm: "Confirmar",
		back: "Atrás",
	},

	// Página "Redes". Cada fila es una red de SOCIAL_LINKS
	// (src/data/portfolioData.js); su nombre va abajo, en "links".
	socials: {
		// Franja de arriba, entre LB y RB.
		title: "Mis redes",
		// Texto gris sobre el anillo blanco.
		ringTitle: "REDES",
		listLabel: "Redes sociales",
		prev: "Red anterior (LB)",
		next: "Red siguiente (RB)",
		// Etiqueta girada a la izquierda de cada fila: la primera y las demás.
		roles: { leader: "PRINCIPAL", party: "RED" },
		level: "Nv",
		// Seguidores: abreviatura de dos letras.
		followers: "SG",
		// Abajo a la derecha.
		question: "¿Qué red quieres visitar?",
		guide: "Guía",
		// Botón Acción (tecla ENTER): abre la red seleccionada.
		visit: "Visitar",
		back: "Atrás",
	},

	// Página "Calendario". Las citas y notas están en src/data/agenda.js.
	calendar: {
		title: "CALENDARIO",
		yearLabel: "Año (escribe cualquier año)",
		prevMonth: "Mes anterior",
		nextMonth: "Mes siguiente",
		// Lunes primero.
		weekdays: ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"],
		weekdaysShort: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"],
		months: [
			"Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
			"Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
		],
		today: "HOY",
		agenda: "Agenda",
		timeLabel: "Hora",
		noCards: "Sin citas este mes",
		nothing: "Nada en particular",
		holiday: "Día festivo: {name}",
		moon: {
			new: "Luna nueva",
			first: "Cuarto creciente",
			full: "Luna llena",
			last: "Cuarto menguante",
		},
		holidays: {
			newYear: "Año Nuevo",
			constitution: "Día de la Constitución",
			juarez: "Natalicio de Benito Juárez",
			labor: "Día del Trabajo",
			independence: "Día de la Independencia",
			transition: "Transmisión del Poder Ejecutivo Federal",
			revolution: "Día de la Revolución Mexicana",
			christmas: "Navidad",
		},
		helpTitle: "Mi calendario",
		helpSubtitle: "Cronograma",
		book: "Agendar cita",
		back: "Atrás",
		// Asunto del correo de "Agendar cita"; {date} = día seleccionado.
		mailSubject: "Cita para el {date}",
	},

	// Página "Ajustes": las dos opciones de la página.
	settings: {
		// Texto negro gigante que va en curva alrededor del disco azul.
		title: "AJUSTES",
		audio: "AUDIO:",
		on: "SÍ",
		off: "NO",
		language: "IDIOMA:",
		// Nombre de cada idioma en la opción IDIOMA.
		languages: { es: "ESPAÑOL", en: "INGLÉS", fr: "FRANCÉS" },
		previous: "Opción anterior",
		next: "Opción siguiente",
		// Abajo a la derecha, según la opción seleccionada.
		help: {
			audio: "Activa o silencia los efectos de sonido",
			language: "Cambia el idioma de la página",
		},
		helpSubtitle: "Ajustes",
		change: "Cambiar",
		back: "Atrás",
	},

	// ---------------------------------------------------------------------------
	// TU CONTENIDO (todo lo que está entre [CORCHETES] es para cambiarlo)
	// ---------------------------------------------------------------------------

	// Facetas de "Sobre mí", con el mismo id que en FACETS (portfolioData.js),
	// donde están los números, las fotos y los íconos.
	//   name:     texto de la etiqueta (abajo a la derecha).
	//   title:    título completo, junto a su ícono.
	//   branch:   rama a la que pertenece (bajo "RAMA").
	//   tools:    herramientas, junto al año de inicio: caben tres filas (unas 7
	//             u 8 cortas); las que no quepan no se ven. Si se llaman igual en
	//             todos los idiomas, basta con ponerlas aquí.
	//   counters: nombres de los dos números de abajo.
	//   skills:   nombre de cada una de las 5 habilidades de la gráfica
	//             (skill1 a skill5; sus años van en FACETS).
	// Las ramas, herramientas y contadores son ejemplos: cámbialos.
	facets: {
		fisico: {
			name: "FÍSICO",
			title: "Licenciado en física",
			branch: "Ciencias exactas",
			tools: ["Python", "LaTeX", "Mathematica"],
			counters: ["Proyectos", "Publicaciones"],
			skills: {
				skill1: "Espectroscopía",
				skill2: "Nanomateriales metálicos",
				skill3: "Física nuclear",
				skill4: "Simulaciones",
				skill5: "[...]"
			},
		},
		artista: {
			name: "ARTISTA",
			title: "Artista e ilustrador",
			branch: "Artes visuales",
			tools: ["Photoshop", "Illustrator", "Blender"],
			counters: ["Obras", "Exposiciones"],
			skills: {
				skill1: "Acuarela",
				skill2: "Digital",
				skill3: "Animación 2D",
				skill4: "Animación 3D",
				skill5: "Acrílica",
			},
		},
		programador: {
			name: "PROGRAMADOR",
			title: "Técnico en programación",
			branch: "Tecnología",
			tools: ["React", "Node.js", "PostgreSQL", "Docker", "Git"],
			counters: ["Repositorios", "Lenguajes"],
			skills: {
				skill1: "P.O. a Objetos",
				skill2: "Desarrollo web",
				skill3: "Base de datos",
				skill4: "Control de calidad"
			},
		},
		linguista: {
			name: "LINGÜISTA",
			title: "Constructor de lenguas",
			branch: "Humanidades",
			tools: ["Lexurgy", "conlang.app", "Obsidian"],
			counters: ["Lenguas", "Mundos"],
			skills: {
				skill1: "AFI",
				skill2: "Lingüística",
				skill3: "Lexicografía",
				skill4: "Dialectología",
				skill5: "Neografía",
			},
		},
	},

	// Trabajos del "Currículum", con el mismo id que en JOBS (portfolioData.js).
	//   title:       nombre del puesto o trabajo: en la LISTA y junto a "PUESTO".
	//   company:     empresa o lugar de trabajo: en la barra de cada fila y en
	//                la barra negra del detalle.
	//   description: cómo es el lugar de trabajo (el texto grande de la izquierda).
	//   positions:   por id (los de JOBS), el nombre largo de cada puesto (en
	//                azul, a la derecha) y lo que hacías en él (debajo).
	jobs: {
		"trabajo-1": {
			title: "Asist. de lab.",
			company: "UAM Iztapalapa",
			description:
				"Av. San Rafael Atlixco 186, Col. Leyes de Reforma 1ra Secc., Alcaldía Iztapalapa, C.P. 09340, Ciudad de México. AT-001 Laboratorio de fotónica y procesos ultrarrápidos. Se estudian materiales y procesos ópticos, con láseres de femtosegundo y espectroscopía.",
			positions: {
				"puesto-1": {
					name: "Asistente de laboratorio",
					activities: "Fabricación y caracterización de nanomateriales metálicos con los métodos de ablación láser, soutter coating y espectroscopía UV vis; así como la simulación de fenómenos electromagnéticos en nanoestructuras metálicas.",
				}
			},
		},
		"trabajo-2": {
			title: "Desarrollador Jr.",
			company: "oeste",
			description:
				"Av. Ejercito Nacional 373, Oficina 505, Col. Granada, C.P. 11520, Alcaldía Miguel Hidalgo. Desarrollo de soluciones y herramientas SIG y metodología BIM.",
			positions: {
				"puesto-1": {
					name: "Desarrollador de software",
					activities: "Desarrollo de herramientas laborales para cartografía y control de calidad en CAD y web. Desarrollo de herramientas de metodología BIM. Scrapping web para recolección de información geográfica y social.",
				},
				"puesto-2": {
					name: "Soporte técnico",
					activities: "Análisis y resolución de problemas técnicos en entornos de desarrollo y dibujo técnico.",
				}
			},
		},
	},

	// Nombre visible de cada enlace de SOCIAL_LINKS (portfolioData.js), por id.
	links: {
		github: "GitHub",
		linkedin: "LinkedIn",
		email: "Correo",
		otro: "[OTRA RED O SITIO]",
	},
};
