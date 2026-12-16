import { useMemo } from "react";
import { useI18n } from "../i18n";
import { CURRICULUM_JOBS } from "./curriculum";
import { PROFILE, SOCIAL_LINKS } from "./portfolioData";
import { ABOUT_FACETS } from "./sobreMi";

// Junta los datos fijos (portfolioData.js) con los textos del idioma actual.
export function buildPortfolio(t) {
	const profile = { ...PROFILE };

	const socialLinks = SOCIAL_LINKS.map((link) => ({
		...link,
		label: t.links?.[link.id] ?? link.id,
	}));

	// Facetas de "Sobre mí": números e imágenes + textos (t.facets, por id).
	const facets = ABOUT_FACETS.map((facet) => {
		const text = t.facets?.[facet.id] ?? {};
		return {
			...facet,
			name: text.name ?? facet.id.toUpperCase(),
			title: text.title ?? "",
			branch: text.branch ?? "",
			tools: (Array.isArray(text.tools) ? text.tools : []).filter(Boolean).slice(0, 9),
			counterLabels: [text.counters?.[0] ?? "", text.counters?.[1] ?? ""],
			skills: facet.skills.map((skill) => ({ ...skill, label: text.skills?.[skill.id] ?? skill.id })),
		};
	});

	// Trabajos del "Currículum": números e imágenes + textos (t.jobs, por id).
	const jobs = CURRICULUM_JOBS.map((job) => {
		const text = t.jobs?.[job.id] ?? {};
		return {
			...job,
			title: text.title ?? job.id,
			company: text.company ?? "",
			description: text.description ?? "",
			positions: job.positions.map((position) => ({
				...position,
				name: text.positions?.[position.id]?.name ?? position.id,
				activities: text.positions?.[position.id]?.activities ?? "",
			})),
		};
	});

	return { profile, socialLinks, facets, jobs };
}

export function usePortfolio() {
	const { t } = useI18n();
	return useMemo(() => buildPortfolio(t), [t]);
}
