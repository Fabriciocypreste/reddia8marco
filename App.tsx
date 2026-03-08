import React, { useCallback, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { AuthProvider } from './contexts/AuthContext';
import { ConfigProvider } from './contexts/ConfigContext';
import { ToastProvider } from './components/Toast';
import VinhetaPreloader from './components/VinhetaPreloader';
import LiveTVPreloader from './components/LiveTVPreloader';
import { enforceSecurityPolicy, startSecurityMonitoring } from './utils/deviceSecurity';
import { initAntiReverse } from './utils/antiReverse';
import { initAntiScraping } from './utils/antiScraping';
import { ErrorBoundary } from './components/ErrorBoundary';
const AdminRoute = React.lazy(() => import('./components/AdminRoute'));

// Lazy loaded — bundle principal mínimo
const LiveTV = React.lazy(() => import('./pages/LiveTV'));
const LegacyApp = React.lazy(() => import('./LegacyApp'));
const FutebolStandaloneRoute = React.lazy(() => import('./pages/Futebol'));
const FutebolTeamStandaloneRoute = React.lazy(() => import('./pages/FutebolTime'));
const DebugPage = React.lazy(() => import('./pages/DebugPage'));

type RemoteDir = 'up' | 'down' | 'left' | 'right';

function normalizeRemoteKey(event: KeyboardEvent): string {
  const key = event.key || '';
  if (key) {
    if (key === 'Up') return 'ArrowUp';
    if (key === 'Down') return 'ArrowDown';
    if (key === 'Left') return 'ArrowLeft';
    if (key === 'Right') return 'ArrowRight';
    if (key === 'OK' || key === 'Select') return 'Enter';
    if (key === 'Back') return 'Backspace';
    return key;
  }
  const code = event.keyCode || event.which || 0;
  switch (code) {
    case 19: return 'ArrowUp';
    case 20: return 'ArrowDown';
    case 21: return 'ArrowLeft';
    case 22: return 'ArrowRight';
    case 23: return 'Enter';
    case 66: return 'Enter';
    case 4: return 'Backspace';
    case 27: return 'Escape';
    case 67: return 'Backspace';
    default: return key;
  }
}

function isElementFocusable(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.hasAttribute('disabled')) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el.tabIndex < 0) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getDirectionalTarget(current: HTMLElement, direction: RemoteDir): HTMLElement | null {
  const candidates = Array.from(document.querySelectorAll('[data-nav-item], [data-nav-livetv-category], [data-player-control], [tabindex="0"]'))
    .filter(isElementFocusable)
    .filter((el) => el !== current);
  if (candidates.length === 0) return null;

  const currentRect = current.getBoundingClientRect();
  const cx = currentRect.left + currentRect.width / 2;
  const cy = currentRect.top + currentRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let lateral = 0;
    let valid = false;
    if (direction === 'up') {
      valid = dy < -2; primary = Math.abs(dy); lateral = Math.abs(dx);
    } else if (direction === 'down') {
      valid = dy > 2; primary = Math.abs(dy); lateral = Math.abs(dx);
    } else if (direction === 'left') {
      valid = dx < -2; primary = Math.abs(dx); lateral = Math.abs(dy);
    } else {
      valid = dx > 2; primary = Math.abs(dx); lateral = Math.abs(dy);
    }
    if (!valid) continue;

    const score = primary + (lateral * 2.4);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

const GlobalRemoteHandler: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const goBackInsideApp = useCallback(() => {
    const evt = new CustomEvent('redx-native-back', { cancelable: true });
    const wasHandled = !window.dispatchEvent(evt);
    if (wasHandled) return;
    const hasHistory = window.history.length > 1;
    if (hasHistory && location.pathname !== '/') {
      navigate(-1);
      return;
    }
    if (location.pathname !== '/') {
      navigate('/');
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    const focusFirstForRoute = () => {
      const selectors = location.pathname === '/canais'
        ? ['#chan-0', '[id^="chan-"]', '[data-nav-livetv-category]', '[tabindex="0"]']
        : ['[data-nav-row="3"] [data-nav-item]', '[data-nav-item]', '[tabindex="0"]'];
      for (const sel of selectors) {
        const el = document.querySelector(sel) as HTMLElement | null;
        if (el && typeof el.focus === 'function') {
          el.focus();
          return;
        }
      }
    };
    const t = setTimeout(focusFirstForRoute, 220);
    return () => clearTimeout(t);
  }, [location.pathname]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const key = normalizeRemoteKey(event);
      const isArrow = key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';
      const isEnter = key === 'Enter';
      const isBack = key === 'Escape' || key === 'Backspace';
      if (!isArrow && !isEnter && !isBack) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTextInput = !!target && (
        target.isContentEditable ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      );
      if (isTextInput && !isBack) return;

      // Player gerencia suas próprias teclas (Back via handleClose + redx-native-back).
      // Não interferir — chamar goBackInsideApp() aqui causaria dupla navegação.
      if ((window as any).__playerActive) return;

      // LiveTV usa capture-phase; Back via hardware é tratado por LiveTVWithChannelParam.
      if ((window as any).__livetvActive) {
        if (isBack) {
          event.preventDefault();
          event.stopPropagation();
          goBackInsideApp();
        }
        return;
      }

      if (isBack) {
        event.preventDefault();
        event.stopPropagation();
        goBackInsideApp();
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      if (!active) return;

      if (isEnter) {
        event.preventDefault();
        active.click?.();
        return;
      }

      if (isArrow) {
        const dir: RemoteDir =
          key === 'ArrowUp' ? 'up' :
            key === 'ArrowDown' ? 'down' :
              key === 'ArrowLeft' ? 'left' : 'right';
        const target = getDirectionalTarget(active, dir);
        if (target) {
          event.preventDefault();
          target.focus();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goBackInsideApp]);

  useEffect(() => {
    const backHandler = CapApp.addListener('backButton', ({ canGoBack }) => {
      const evt = new CustomEvent('redx-native-back', { cancelable: true });
      const wasHandled = !window.dispatchEvent(evt);
      if (wasHandled) return;

      if (canGoBack || window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/');
      }
    });
    return () => {
      backHandler.then(h => h.remove());
    };
  }, [navigate]);

  return null;
};

/** Wrapper que intercepta Back em /canais ANTES do LiveTV carregar — evita sair do app */
const LiveTVWithChannelParam: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const channel = searchParams.get('channel') || null;
  const goHome = React.useCallback(() => {
    if (location.pathname !== '/') navigate('/');
  }, [location.pathname, navigate]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      goHome();
    };
    window.addEventListener('redx-native-back', handler);
    return () => window.removeEventListener('redx-native-back', handler);
  }, [goHome]);

  return <LiveTV onBack={goHome} initialChannel={channel ?? undefined} />;
};

// Admin Pages — lazy loaded
const AdminDashboard = React.lazy(() => import('./pages/admin/Dashboard'));
const AdminSubscribers = React.lazy(() => import('./pages/admin/Subscribers'));
const AdminFinance = React.lazy(() => import('./pages/admin/Finance'));
const AdminIPTV = React.lazy(() => import('./pages/admin/IPTV'));
const AdminVOD = React.lazy(() => import('./pages/admin/VOD'));
const AdminResellers = React.lazy(() => import('./pages/admin/Resellers'));
const AdminSecurity = React.lazy(() => import('./pages/admin/Security'));
const AdminSettings = React.lazy(() => import('./pages/admin/Settings'));
const AdminCatalogControl = React.lazy(() => import('./pages/admin/CatalogControl'));
const AdminIngestion = React.lazy(() => import('./pages/admin/Ingestion'));
const StreamTester = React.lazy(() => import('./pages/admin/StreamTester'));
const AdminP2PSettings = React.lazy(() => import('./pages/admin/P2PSettings'));
const AdminAccessCodes = React.lazy(() => import('./pages/admin/AccessCodes'));

import { LazyFallback } from './components/LazyFallback';

const App: React.FC = () => {
  // Inicializar proteções de segurança
  useEffect(() => {
    let stopMonitoring: (() => void) | undefined;
    let stopAntiScraping: (() => void) | undefined;

    const initSecurity = async () => {
      try {
        // Verificar e aplicar política de segurança
        await enforceSecurityPolicy();

        // Iniciar proteções anti-reverse engineering (apenas em produção)
        initAntiReverse();

        // Iniciar proteção anti-scraping/bots
        stopAntiScraping = initAntiScraping();

        // Iniciar monitoramento contínuo (verifica a cada 30s)
        stopMonitoring = startSecurityMonitoring(30000);

        console.log('🔒 Proteções de segurança ativadas');
      } catch (error) {
        console.error('❌ Erro ao inicializar segurança:', error);
      }
    };

    initSecurity();

    return () => {
      if (stopMonitoring) stopMonitoring();
      if (stopAntiScraping) stopAntiScraping();
    };
  }, []);

  return (
    <ConfigProvider>
      <AuthProvider>
        <ToastProvider>
          <VinhetaPreloader />
          <LiveTVPreloader />
          <div className="redx-background" aria-hidden="true" />
          <ErrorBoundary
            onError={(err, info) => {
              console.error('[App] Erro global:', err?.message, info?.componentStack);
            }}
            fallback={(err: Error) => (
              <div className="fixed inset-0 z-9999 flex flex-col items-center justify-center bg-[#0B0B0F] p-8 text-white">
                <h2 className="text-xl font-bold mb-2">Erro ao carregar</h2>
                <p className="text-white/60 text-sm text-center max-w-md mb-4">Ocorreu um erro. Tente recarregar o app.</p>
                {err?.message && (
                  <p className="text-white/40 text-xs font-mono max-w-sm mb-4 px-3 py-2 bg-black/40 rounded text-center break-all">{err.message}</p>
                )}
                <button onClick={() => window.location.reload()} className="px-6 py-3 rounded-xl font-bold bg-violet-600 hover:bg-violet-500 transition-colors">Recarregar</button>
              </div>
            )}
          >
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <GlobalRemoteHandler />
            <Routes>
              <Route path="/admin" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminDashboard /></React.Suspense></AdminRoute>} />
              <Route path="/admin/subscribers" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminSubscribers /></React.Suspense></AdminRoute>} />
              <Route path="/admin/finance" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminFinance /></React.Suspense></AdminRoute>} />
              <Route path="/admin/iptv" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminIPTV /></React.Suspense></AdminRoute>} />
              <Route path="/admin/vod" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminVOD /></React.Suspense></AdminRoute>} />
              <Route path="/admin/resellers" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminResellers /></React.Suspense></AdminRoute>} />
              <Route path="/admin/security" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminSecurity /></React.Suspense></AdminRoute>} />
              <Route path="/admin/settings" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminSettings /></React.Suspense></AdminRoute>} />
              <Route path="/admin/catalog" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminCatalogControl /></React.Suspense></AdminRoute>} />
              <Route path="/admin/ingestion" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminIngestion /></React.Suspense></AdminRoute>} />
              <Route path="/admin/stream-test" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><StreamTester /></React.Suspense></AdminRoute>} />
              <Route path="/admin/p2p" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminP2PSettings /></React.Suspense></AdminRoute>} />
              <Route path="/admin/access-codes" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminAccessCodes /></React.Suspense></AdminRoute>} />
              <Route path="/search" element={<React.Suspense fallback={<LazyFallback />}><LegacyApp /></React.Suspense>} />
              <Route path="/canais" element={<ErrorBoundary><React.Suspense fallback={<LazyFallback />}><LiveTVWithChannelParam /></React.Suspense></ErrorBoundary>} />
              <Route path="/futebol" element={<React.Suspense fallback={<LazyFallback />}><FutebolStandaloneRoute /></React.Suspense>} />
              <Route path="/futebol/time/:teamId" element={<React.Suspense fallback={<LazyFallback />}><FutebolTeamStandaloneRoute /></React.Suspense>} />
              <Route path="/time/:id" element={<React.Suspense fallback={<LazyFallback />}><FutebolTeamStandaloneRoute /></React.Suspense>} />
              <Route path="/debug" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><DebugPage /></React.Suspense></AdminRoute>} />
              <Route path="/*" element={<React.Suspense fallback={<LazyFallback />}><LegacyApp /></React.Suspense>} />
            </Routes>
          </Router>
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </ConfigProvider>
  );
};

export default App;
