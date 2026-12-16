// Datos que NO cambian con el idioma: tu nombre, tus enlaces, números e imágenes.
// Todos los textos (facetas, trabajos, puestos, botones...) están en
// src/i18n/es.js, en.js y fr.js.
// Todo lo que está entre [CORCHETES] o dice TU-USUARIO / TU-SITIO /
// tu-correo@ejemplo.com es un placeholder: cámbialo por lo tuyo.

export const PROFILE = {
	// Nombre completo: título grande de "Sobre mí", pestaña del navegador y
	// texto vertical gigante del menú principal (menu.sideName en src/i18n).
	name: "Mahdi",
	// Nombre corto o apodo. Si tu nombre completo no cabe en el texto vertical
	// del menú (~15 letras), pon "{shortName}" en menu.sideName.
	shortName: "MAHDI",
	// "Sobre mí": tus nombres (arriba) y tus apellidos (abajo), junto al nivel.
	givenNames: "Alejandro Mahdi",
	familyNames: "Méndez Morales",
};

// ── Sobre mí ──
// Foto que va dentro del marco (enmascarada con su forma). Es la misma para
// todas las facetas, salvo las que tengan su propia "photo" abajo.
//   src:   URL pública que empiece con https:// o un archivo de
//          src/assets/sobre-mi/. Vacío = la silueta de ejemplo.
//   focus: punto [x, y] de la foto, en porcentaje, que queda a la vista al
//          recortarla (como object-position de CSS). [50, 0] = centrada arriba.
export const ABOUT_PHOTO = { src: "", focus: [50, 25] };

// Facetas de "Sobre mí", en este orden: LB/RB (o ← →) pasan de una a otra.
// Sus textos (nombre de la etiqueta, título, rama, herramientas, contadores y
// nombres de las habilidades) van en los archivos de idioma, bajo "facets",
// con el mismo id.
//   since:    año en que empezaste: junto a tus nombres dice "desde 2014".
//   counters: los dos números de abajo (sus nombres van en cada faceta).
//   photo:    otra foto solo para esta faceta (vacío = ABOUT_PHOTO).
//   icons:    label  = imagen sobre el cuadro de la etiqueta (≈ 108 × 108 px),
//             title  = ícono a la izquierda del título (≈ 90 × 90 px),
//             branch = ícono detrás de "RAMA" (≈ 380 × 196 px).
//   skills:   las 5 habilidades de la gráfica que abre el botón Acción, con
//             ids genéricos (skill1 a skill5); sus nombres van en los archivos
//             de idioma, bajo facets.<faceta>.skills.
//             level = qué tanto la dominas, de 0 a 10 (una valoración tuya:
//             el número grande del círculo, su rango y el polígono del centro);
//             icon (opcional) = imagen pequeña de su recuadro negro.
// photo e icons: URL https:// o archivo de src/assets/sobre-mi/.
// Vacío = imagen de ejemplo. Los números de ejemplo son arbitrarios.
export const FACETS = [
	{
		id: "fisico",
		since: 2026,
		counters: [2, 0],
		photo: "",
		icons: { label: "", title: "", branch: "" },
		skills: [
			{ id: "skill1", level: 8 },
			{ id: "skill2", level: 7 },
			{ id: "skill3", level: 5 },
			{ id: "skill4", level: 9 },
		],
	},
	{
		id: "artista",
		since: 2009,
		counters: [140, 2],
		photo: "",
		icons: { label: "", title: "", branch: "" },
		skills: [
			{ id: "skill1", level: 3 },
			{ id: "skill2", level: 10 },
			{ id: "skill3", level: 4 },
			{ id: "skill4", level: 2 },
			{ id: "skill5", level: 7 },
		],
	},
	{
		id: "programador",
		since: 2019,
		counters: [12, 5],
		photo: "",
		icons: { label: "", title: "", branch: "" },
		skills: [
			{ id: "skill1", level: 8 },
			{ id: "skill2", level: 10 },
			{ id: "skill3", level: 7 },
			{ id: "skill4", level: 5 },
		],
	},
	{
		id: "linguista",
		since: 2016,
		counters: [4, 3],
		photo: "",
		icons: { label: "", title: "", branch: "" },
		skills: [
			{ id: "skill1", level: 9 },
			{ id: "skill2", level: 5 },
			{ id: "skill3", level: 4 },
			{ id: "skill4", level: 3 },
			{ id: "skill5", level: 7 },
		],
	},
];

// Redes sociales: cada una es una fila de la página "Redes", en este orden.
// El nombre visible de cada una está en los archivos de idioma, bajo "links",
// con el mismo id.
//   href:      enlace (https:// o mailto:). El botón Acción (ENTER) lo abre.
//   level:     el número junto a "Nv". Por ahora es arbitrario.
//   followers: seguidores. La barra amarilla se llena en proporción a la red
//              que tenga más. null = no aplica (se muestra "—").
//   color:     color de la raya diagonal de la fila.
//   portrait:  ilustración de la fila (a la izquierda del nombre). Se ve a
//              200 × 85 px: hazla de 400 × 170 px.
//   glass:     imagen que se ve por el vidrio de la animación mientras esa red
//              está seleccionada (el hueco bajo la mano del personaje).
//              Proporción del vidrio: 510 × 268 px (hazla de 1020 × 536 px);
//              el recuadro está en src/data/animaciones.json.
// portrait y glass: el nombre de un archivo de src/assets/redes/ o una URL
// pública que empiece con https://. Vacío = la imagen de ejemplo.
export const SOCIAL_LINKS = [
	{
		id: "github",
		href: "https://github.com/TU-USUARIO",
		level: 16,
		followers: 146,
		color: "#5fd4ff",
		portrait: "",
		glass: "",
	},
	{
		id: "linkedin",
		href: "https://www.linkedin.com/in/TU-USUARIO/",
		level: 15,
		followers: 141,
		color: "#d94fd0",
		portrait: "",
		glass: "",
	},
	{
		id: "email",
		href: "mailto:tu-correo@ejemplo.com",
		level: 15,
		followers: null,
		color: "#4f5bd9",
		portrait: "",
		glass: "",
	},
	{
		id: "otro",
		href: "https://TU-SITIO.com",
		level: 12,
		followers: 117,
		color: "#ff9b3d",
		portrait: "",
		glass: "",
	},
];

// ── Currículum ──
// Trabajos de la página "Currículum", en este orden: el primero queda arriba
// de la LISTA. Sus textos (nombre del puesto, empresa, descripción del lugar y
// de cada puesto) van en los archivos de idioma, bajo "jobs", con el mismo id.
//   number:    número romano de su carta (0 = "0", 7 = "VII"). Sin number, el
//              lugar del trabajo en la lista: 0, I, II, III...
//   years:     años de experiencia: el número junto a "AÑOS" y las estrellas
//              (se rellena una por año, hasta 10).
//   card:      ilustración de la carta. Se ve a ≈ 177 × 261 px: hazla de
//              354 × 522 px. El número va encima, en la placa de abajo.
//   positions: los puestos que tuviste ahí (al menos uno). Con más de uno, el
//              detalle muestra la LISTA de puestos (↑↓ para cambiar).
//              portrait = tu retrato en ese puesto, a la derecha. Se ve a
//              ≈ 760 × 980 px, con fondo transparente.
// card y portrait: una URL pública que empiece con https:// o un archivo de
// src/assets/curriculum/. Vacío = la imagen de ejemplo.
export const JOBS = [
	{
		id: "trabajo-1",
		years: 2,
		card: "",
		positions: [
			{ id: "puesto-1", portrait: "" },
			{ id: "puesto-2", portrait: "" },
		],
	},
	{
		id: "trabajo-2",
		years: 1,
		card: "",
		positions: [{ id: "puesto-1", portrait: "" }],
	},
];
