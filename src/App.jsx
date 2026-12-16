import { useEffect } from "react";
import {
	Navigate,
	Outlet,
	Routes,
	Route,
	useLocation,
	useNavigate,
	useParams,
} from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import P3Menu from "./P3Menu";
import ResumePage from "./ResumePage";
import PageTransition from "./PageTransition";
import Socials from "./Socials";
import AboutMe from "./AboutMe";
import Calendar from "./Calendar";
import Settings from "./Settings";
import ArtStage from "./components/ArtStage";
import LottieAnimation from "./components/LottieAnimation";
import MenuSide from "./components/MenuSide";
import { sceneFor } from "./data/animaciones";
import { PROFILE } from "./data/portfolioData";
import { useI18n } from "./i18n";
import {
	detectLanguage,
	fill,
	isLanguage,
	localizePath,
	stripLang,
} from "./i18n/config";
import { MOBILE_QUERY, useMediaQuery } from "./lib/useMediaQuery";
import "./App.css";

// Fondo animado del menú principal: animación Lottie de src/data/animaciones.json
// ("menu"), con su intro opcional al abrir o recargar la página.
const MENU_SCENE = sceneFor("menu");

// De atrás hacia adelante: fondo de la animación, número y nombre (MenuSide)
// y el resto de la animación (el personaje); dónde se parte la animación lo
// dice "debajoDelTexto" en animaciones.json.
function MenuBackground() {
	const mobile = useMediaQuery(MOBILE_QUERY);
	const variant = (mobile && MENU_SCENE.vertical) || MENU_SCENE.horizontal;
	return (
		<>
			{/* Blanco, por si la animación deja algo transparente; sin animación,
			    el degradado azul. */}
			<div className={variant ? "menu-background-white" : "menu-background-empty"} />
			<ArtStage width={variant?.width ?? 1920} height={variant?.height ?? 1080} focus={variant?.focus}>
				{variant ? (
					<LottieAnimation
						key={variant.src}
						src={variant.src}
						introSrc={variant.intro}
						width={variant.width}
						height={variant.height}
						splitAfter={variant.textBelow}
						between={<MenuSide />}
					/>
				) : (
					<MenuSide />
				)}
			</ArtStage>
		</>
	);
}

function MenuScreen() {
	const navigate = useNavigate();
	const { path } = useI18n();
	return (
		<div id="menu-screen">
			<MenuBackground />
			<P3Menu onNavigate={(page) => navigate(path(`/${page}`))} />
		</div>
	);
}

// Rutas sin idioma ("/", "/about"...) o con uno que no existe: se manda al
// idioma preferido del navegador conservando la página.
function RedirectToLanguage() {
	const location = useLocation();
	return (
		<Navigate
			to={localizePath(detectLanguage(), stripLang(location.pathname))}
			replace
		/>
	);
}

function LanguageLayout() {
	const { lang } = useParams();
	if (!isLanguage(lang)) return <RedirectToLanguage />;
	return <Outlet />;
}

// <html lang>, título de la pestaña y meta description según el idioma.
function DocumentLanguage() {
	const { lang, t } = useI18n();

	useEffect(() => {
		document.documentElement.lang = lang;
		document.title = fill(t.meta.title, PROFILE);
		document
			.querySelector('meta[name="description"]')
			?.setAttribute("content", fill(t.meta.description, PROFILE));
	}, [lang, t]);

	return null;
}

function AnimatedRoutes() {
	const location = useLocation();
	const { lang } = useI18n();
	return (
		<AnimatePresence mode="wait">
			<Routes location={location} key={location.pathname}>
				<Route path="/:lang" element={<LanguageLayout />}>
					<Route
						index
						element={
							<PageTransition>
								<MenuScreen />
							</PageTransition>
						}
					/>
					<Route
						path="about"
						element={
							<PageTransition variant="about">
								<AboutMe />
							</PageTransition>
						}
					/>
					<Route
						path="resume"
						element={
							<PageTransition variant="resume">
								<ResumePage />
							</PageTransition>
						}
					/>
					<Route
						path="socials"
						element={
							<PageTransition variant="socials">
								<Socials />
							</PageTransition>
						}
					/>
					<Route
						path="calendar"
						element={
							<PageTransition>
								<Calendar />
							</PageTransition>
						}
					/>
					<Route
						path="settings"
						element={
							<PageTransition>
								<Settings />
							</PageTransition>
						}
					/>
					{/* Página que no existe dentro de un idioma: al menú de ese idioma. */}
					<Route
						path="*"
						element={<Navigate to={localizePath(lang, "/")} replace />}
					/>
				</Route>
				<Route path="*" element={<RedirectToLanguage />} />
			</Routes>
		</AnimatePresence>
	);
}

export default function App() {
	return (
		<>
			<DocumentLanguage />
			<AnimatedRoutes />
		</>
	);
}
