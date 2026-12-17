import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import './index.css';
import './styles/liquidGlass.css';
import './styles/uiStyles.css';
import './styles/v118Polish.css';
import './styles/liquidGlassVideo.css';
import './styles/liquidVideoExact.css';
import './styles/liquidTransitions.css';
import './styles/v119LayoutAndMotion.css';
import './styles/v119RefTypographySpacing.css';
import './styles/v1110AntiSlopLayout.css';
import './styles/v1110LiquidAndScroll.css';
import './styles/v1110CleanGlass.css';
import './styles/v1110-topbar-and-stagger.css';
import './styles/v1111-liquid-scroll.css';
import './styles/v1111-exam-consent-modal.css';

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
