import { useId } from "react";

// Dibuja capas de un diseño convertido con scripts/vectorcraft-a-json.mjs
// (p. ej. src/data/diseno-sobre-mi.json) como un SVG del tamaño de su mesa de
// trabajo. Lo que sale de la mesa (el sangrado) también se ve.
//   layers: nombres de las capas a dibujar, de atrás hacia adelante.
//   skip:   nombres de figuras que no se dibujan (la página pone otra cosa).
//   after:  { capa: nodo SVG } se dibuja justo encima de esa capa.
//   defs:   definiciones SVG extra (clipPath...).
//   clips:  { capa: { x, y, width, height } } recorta esa capa a un rectángulo
//           (p. ej. para que su sangrado no salga por un lado).
export default function VectorArt({ design, layers, skip = [], after = {}, defs = null, clips = {}, className = "" }) {
	const prefix = `va${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
	const paint = (value) => (value?.startsWith("url(#") ? `url(#${prefix}-${value.slice(5)}` : value ?? "none");
	const used = layers.map((name) => design.capas.find((layer) => layer.nombre === name)).filter(Boolean);

	return (
		<svg
			className={className}
			width={design.ancho}
			height={design.alto}
			viewBox={`0 0 ${design.ancho} ${design.alto}`}
			aria-hidden="true"
			focusable="false"
			// Solo es dibujo: los clics pasan a lo que está debajo (p. ej. LB/RB),
			// aunque el SVG cubra todo el lienzo.
			style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
			<defs>
				{design.degradados.map((gradient) => {
					const stops = gradient.paradas.map((stop, index) => (
						<stop key={index} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity} />
					));
					return gradient.tipo === "radial" ? (
						<radialGradient
							key={gradient.id}
							id={`${prefix}-${gradient.id}`}
							gradientUnits="userSpaceOnUse"
							cx={gradient.cx}
							cy={gradient.cy}
							r={gradient.r}>
							{stops}
						</radialGradient>
					) : (
						<linearGradient
							key={gradient.id}
							id={`${prefix}-${gradient.id}`}
							gradientUnits="userSpaceOnUse"
							x1={gradient.x1}
							y1={gradient.y1}
							x2={gradient.x2}
							y2={gradient.y2}>
							{stops}
						</linearGradient>
					);
				})}
				{used.map((layer, index) =>
					clips[layer.nombre] ? (
						<clipPath key={layer.nombre} id={`${prefix}-clip-${index}`}>
							<rect {...clips[layer.nombre]} />
						</clipPath>
					) : null,
				)}
				{defs}
			</defs>
			{used.map((layer, index) => (
				<g
					key={layer.nombre}
					data-capa={layer.nombre}
					clipPath={clips[layer.nombre] ? `url(#${prefix}-clip-${index})` : undefined}>
					{layer.elementos
						.filter((element) => !skip.includes(element.nombre))
						.map((element, index) => (
							<path
								key={index}
								d={element.d}
								fill={paint(element.relleno)}
								stroke={element.trazo ? paint(element.trazo) : undefined}
								strokeWidth={element.trazo ? element.grosor : undefined}
								opacity={element.opacidad}
							/>
						))}
					{after[layer.nombre] ?? null}
				</g>
			))}
		</svg>
	);
}
