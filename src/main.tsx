import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import './index.css';
import './styles/uiStyles.css';
import './styles/v118Polish.css';
import './styles/liquidTransitions.css';
import './styles/v119LayoutAndMotion.css';
import './styles/v119RefTypographySpacing.css';
import './styles/v1110AntiSlopLayout.css';
import './styles/v1110LiquidAndScroll.css';
import './styles/v1110CleanGlass.css';
import './styles/v1110-topbar-and-stagger.css';
import './styles/v1111-liquid-scroll.css';
import './styles/v1111-exam-consent-modal.css';
import './styles/v1112-liquid-and-polish.css';
import './styles/liquidGlassIOS26.css';
import './styles/v1112-palette-harmony.css';
import './styles/v1112-exam-topbar-and-lock.css';
import './styles/v1114-ui-biasa-and-notch.css';
import './styles/v1115-liquid-glass-and-scroll-fix.css';
import './styles/v1116-final-polish.css';
import { applyFontChoice, loadFontChoice } from './config/fontOptions';

applyFontChoice(loadFontChoice());

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
