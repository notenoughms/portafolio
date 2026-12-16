import { useI18n } from "../i18n";
import { useSafeBackNavigation } from "../lib/useSafeBackNavigation";
import "./MobileBackButton.css";

export default function MobileBackButton({ onBeforeBack, label }) {
	const { t } = useI18n();
	const { goBack } = useSafeBackNavigation("/");
	const text = label ?? t.common.back;

	const handleBack = () => {
		onBeforeBack?.();
		goBack();
	};

	return (
		<button
			type="button"
			className="mobile-back-btn"
			onClick={handleBack}
			aria-label={t.common.goBack}
			title={text}>
			<span className="mobile-back-btn-arrow">◄</span>
			<span className="mobile-back-btn-label">{text}</span>
		</button>
	);
}
