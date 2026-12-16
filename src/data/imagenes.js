// Resuelve las imágenes que se eligen en portfolioData.js: el nombre de un
// archivo de una carpeta de src/assets/ o una URL pública https://.
//   images: el resultado de import.meta.glob(..., { eager: true, query: "?url", import: "default" })
//   dir:    la carpeta usada en ese glob, p. ej. "../assets/redes/"
// Devuelve imageUrl(valor, respaldo, dónde):
//   "mi-imagen.png" -> URL del archivo local; "https://..." -> tal cual;
//   vacío -> respaldo; archivo inexistente -> respaldo, con aviso en la consola.
export function makeImageResolver(images, dir) {
	const folder = dir.replace(/^\.\.\//, "src/");
	return function imageUrl(value, fallback, where) {
		if (!value) return fallback;
		const text = String(value).trim();
		if (/^https?:\/\//i.test(text)) return text;
		const local = images[dir + text.replace(/^\.?\//, "")];
		if (local) return local;
		const available = Object.keys(images).map((key) => key.slice(dir.length));
		console.warn(
			`[portfolioData.js] ${where}: no existe "${text}" en ${folder} ` +
				`(hay: ${available.join(", ") || "ninguna imagen"}). Se usa la de ejemplo.`,
		);
		return fallback;
	};
}
