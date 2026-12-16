// Imágenes de la página "Redes": el retrato de cada fila y la imagen que se ve
// por el vidrio de la animación. Se eligen en SOCIAL_LINKS (portfolioData.js)
// con el nombre de un archivo de src/assets/redes/ o una URL https://.
import { makeImageResolver } from "./imagenes";
import { SOCIAL_LINKS } from "./portfolioData";

const IMAGE_DIR = "../assets/redes/";
const LOCAL_IMAGES = import.meta.glob("../assets/redes/**/*.{png,jpg,jpeg,webp,avif,gif,svg}", {
	eager: true,
	query: "?url",
	import: "default",
});
// "mi-imagen.png" -> URL del archivo local; "https://..." -> se usa tal cual;
// vacío o inexistente -> la imagen de ejemplo (con aviso en la consola).
const imageUrl = makeImageResolver(LOCAL_IMAGES, IMAGE_DIR);

const DEFAULT_PORTRAIT = LOCAL_IMAGES[`${IMAGE_DIR}retrato-ejemplo.svg`];
const DEFAULT_GLASS = LOCAL_IMAGES[`${IMAGE_DIR}vidrio-ejemplo.svg`];

// { [id de la red]: { portrait, glass } }
export const SOCIAL_ART = Object.fromEntries(
	SOCIAL_LINKS.map((link) => [
		link.id,
		{
			portrait: imageUrl(link.portrait, DEFAULT_PORTRAIT, `SOCIAL_LINKS "${link.id}" portrait`),
			glass: imageUrl(link.glass, DEFAULT_GLASS, `SOCIAL_LINKS "${link.id}" glass`),
		},
	]),
);
