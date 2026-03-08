import React, { useState, useEffect, useCallback } from 'react';
import { Page, UserProfile, Media } from './types';
import Navigation from './components/Navigation';
import { ErrorBoundary } from './components/ErrorBoundary';
// Lazy — primeira tela (Login) carrega sob demanda
const Login = React.lazy(() => import('./pages/Login'));
const Profiles = React.lazy(() => import('./pages/Profiles'));
import WhoIsWatching from './pages/WhoIsWatching';
import { useAuth } from './contexts/AuthContext';
import { logger } from './utils/logger';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { SpatialNavProvider, useSpatialNav } from './hooks/useSpatialNavigation';
import { playBackSound, playSelectSound, initAudio } from './utils/soundEffects';
import { useToast } from './components/Toast';
import { useCatalogLoader } from './hooks/useCatalogLoader';
import { useNextEpisode } from './hooks/useNextEpisode';
import { useExitConfirm } from './hooks/useExitConfirm';
import { getStreamUrl, getEpisodeStreamUrl } from './services/streamService';
import { getProfiles } from './services/profileService';
import { App as CapApp } from '@capacitor/app';

// Lazy page components
const Home = React.lazy(() => import('./pages/Home'));
const Movies = React.lazy(() => import('./pages/Movies'));
const Series = React.lazy(() => import('./pages/Series'));
const Kids = React.lazy(() => import('./pages/Kids'));
const MyList = React.lazy(() => import('./pages/MyList'));
const LiveTV = React.lazy(() => import('./pages/LiveTV'));
const Details = React.lazy(() => import('./pages/Details'));
const Player = React.lazy(() => import('./pages/Player'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Search = React.lazy(() => import('./pages/Search'));
const AdminDashboard = React.lazy(() => import('./pages/admin/Dashboard'));
const DebugPage = React.lazy(() => import('./pages/DebugPage'));

import { LoadingScreen } from './components/LoadingScreen';
import { LazyFallback } from './components/LazyFallback';

const ACTIVE_PROFILE_KEY = 'redx-active-profile';

const PATH_TO_PAGE: Record<string, Page> = {
  '/': Page.HOME,
  '/filmes': Page.MOVIES,
  '/series': Page.SERIES,
  '/kids': Page.KIDS,
  '/lista': Page.MY_LIST,
  '/busca': Page.SEARCH,
  '/search': Page.SEARCH,
};

const PAGE_TO_PATH: Partial<Record<Page, string>> = {
  [Page.HOME]: '/',
  [Page.MOVIES]: '/filmes',
  [Page.SERIES]: '/series',
  [Page.KIDS]: '/kids',
  [Page.MY_LIST]: '/lista',
  [Page.SEARCH]: '/search',
  [Page.LIVE]: '/canais',
  [Page.FUTEBOL]: '/futebol',
};

const PAGES_WITHOUT_URL_SYNC: Page[] = [Page.DETAILS, Page.PLAYER, Page.SETTINGS, Page.ADMIN];

function readPersistedProfile(): UserProfile | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch (e) {
    logger.warn('[LegacyApp] readPersistedProfile falhou:', e);
    return null;
  }
}

function persistProfile(profile: UserProfile | null): void {
  try {
    if (profile) sessionStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    else sessionStorage.removeItem(ACTIVE_PROFILE_KEY);
  } catch (e) {
    logger.warn('[LegacyApp] persistProfile falhou:', e);
  }
}

const LegacyAppInner: React.FC = () => {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const scrollPositions = React.useRef<Map<Page, number>>(new Map());
  const navStack = React.useRef<Page[]>([]);
  const restoredProfile = readPersistedProfile();
  const [currentPage, setCurrentPage] = useState<Page>(Page.LOGIN);
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(restoredProfile);
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const [previousPage, setPreviousPage] = useState<Page>(Page.HOME);
  const [settingsTarget, setSettingsTarget] = useState<{ tab?: string; subView?: string } | null>(null);
  const [profileView, setProfileView] = useState<'select' | 'manage' | 'add'>('select');
  const { savePosition, restorePosition, focusToFirstRow, setPosition } = useSpatialNav();
  const { showToast } = useToast();

  const {
    user,
    loading: authLoading,
    isProfileSelected,
    markProfileSelected,
    resetProfileSelection,
  } = useAuth();

  const routeNavigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlPlatform = searchParams.get('platform');

  // Sincronizar URL → currentPage (ex: /filmes → MOVIES) — apenas quando a URL muda (não quando currentPage muda)
  // Assim não sobrescreve a navegação ao clicar em Filmes/Séries/Kids
  useEffect(() => {
    if (authLoading || !user || !activeProfile || !isProfileSelected) return;
    const path = location.pathname.replace(/\/$/, '') || '/';
    const pageFromUrl = PATH_TO_PAGE[path];
    if (pageFromUrl) {
      setCurrentPage(pageFromUrl);
    }
  }, [location.pathname, authLoading, user, activeProfile, isProfileSelected]);

  // Atualizar perfil do Supabase (avatar pode ter mudado em Configurações)
  useEffect(() => {
    if (!user?.id || !activeProfile?.id || !isProfileSelected) return;
    getProfiles(user.id).then((profiles) => {
      const updated = profiles.find((p) => p.id === activeProfile.id);
      if (updated && (updated.avatar !== activeProfile.avatar || updated.name !== activeProfile.name)) {
        setActiveProfile(updated);
        persistProfile(updated);
      }
    }).catch(() => { });
  }, [user?.id, activeProfile?.id, activeProfile?.avatar, activeProfile?.name, isProfileSelected]);

  const isAuthenticated = !!(user);

  // ── Catalog ──────────────────────────────────────────────────────────────────
  // Desabilitar catálogo na página LIVE (Canais) - não precisa de filmes/séries
  const catalogDisabled = currentPage === Page.LIVE;

  const { movies, series, loading, trendingMovies, trendingSeries, moviesByGenre, seriesByGenre } =
    useCatalogLoader({
      userId: user?.id,
      profileId: activeProfile?.id,
      authLoading,
      isAuthenticated,
      disabled: catalogDisabled,
      currentPath: location.pathname,
    });

  // ── Next episode ─────────────────────────────────────────────────────────────
  const { nextEpisodeData, setNextEpisodeData } = useNextEpisode({
    currentPage,
    selectedMedia,
    userId: user?.id,
  });

  // ── Exit confirm ─────────────────────────────────────────────────────────────
  const { showExitConfirm, setShowExitConfirm, requestExit } =
    useExitConfirm({ currentPage, onBack: () => { } });

  // ── Auth effect: IDÊNTICO ao projeto de referência (src/LegacyApp.tsx) ──
  // Ref que espelha currentPage — permite leitura sem adicionar currentPage
  // como dependência reativa (evita re-execução do effect a cada navegação).
  const _authCurrentPageRef = React.useRef(currentPage);
  _authCurrentPageRef.current = currentPage;

  useEffect(() => {
    if (authLoading) return;
    const page = _authCurrentPageRef.current;

    // Sem user → forçar LOGIN
    if (!user) {
      persistProfile(null);
      if (activeProfile) setActiveProfile(null);
      if (isProfileSelected) resetProfileSelection();
      if (page !== Page.LOGIN) setCurrentPage(Page.LOGIN);
      return;
    }

    // Seleção de perfil
    const shouldForceProfileSelection = !isProfileSelected || !activeProfile;
    if (shouldForceProfileSelection) {
      if (!isProfileSelected && activeProfile) {
        persistProfile(null);
        setActiveProfile(null);
      }
      if (profileView !== 'select') setProfileView('select');
      if (page !== Page.PROFILES) setCurrentPage(Page.PROFILES);
      return;
    }

    // Com perfil selecionado, redirecionar de telas de auth
    if ([Page.LOGIN, Page.PROFILES, Page.PLANS].includes(page)) {
      setCurrentPage(activeProfile?.isKids ? Page.KIDS : Page.HOME);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, activeProfile, isProfileSelected, profileView, resetProfileSelection]);
  // ↑ currentPage intencionalmente omitido: _authCurrentPageRef.current fornece o valor
  //   sem tornar o effect reativo a cada mudança de página.

  const prevPageRef = React.useRef<Page>(currentPage);
  useEffect(() => {
    if (prevPageRef.current !== Page.PROFILES && currentPage === Page.PROFILES) {
      setProfileView('select');
    }
    prevPageRef.current = currentPage;
  }, [currentPage]);

  const pagesWithRows = [Page.LOGIN, Page.PLANS, Page.PROFILES, Page.HOME, Page.MOVIES, Page.SERIES, Page.KIDS, Page.MY_LIST, Page.LIVE, Page.SEARCH, Page.DETAILS];
  const pagesWithNav = [Page.HOME, Page.MOVIES, Page.SERIES, Page.KIDS, Page.MY_LIST, Page.SEARCH];
  useEffect(() => {
    if (!pagesWithRows.includes(currentPage)) return;
    const t = setTimeout(() => {
      if (currentPage === Page.DETAILS) {
        return;
      } else if (pagesWithNav.includes(currentPage)) {
        setPosition(0, 0); // Foca no menu (Início) em vez do Banner (Row 1)
      } else {
        focusToFirstRow();
      }
    }, 200);
    return () => clearTimeout(t);
  }, [currentPage, focusToFirstRow, setPosition]);

  const navigate = (page: Page, media: Media | null = null) => {
    if (page === Page.FUTEBOL) {
      routeNavigate('/futebol');
      return;
    }
    if (page === Page.LIVE) {
      routeNavigate('/canais');
      return;
    }
    const path = PAGE_TO_PATH[page];
    if (path) {
      routeNavigate(path);
    }
    if (media) setSelectedMedia(media);
    // Salvar scroll position da página atual
    scrollPositions.current.set(currentPage, window.scrollY);
    // Push na stack de navegação
    navStack.current.push(currentPage);
    if (navStack.current.length > 10) navStack.current.shift();
    setPreviousPage(currentPage);
    setCurrentPage(page);
  };

  useEffect(() => {
    const pagesWithBanner = [Page.HOME, Page.MOVIES, Page.SERIES, Page.KIDS, Page.MY_LIST, Page.SEARCH];
    if (pagesWithBanner.includes(currentPage)) {
      // Restaurar scroll position após conteúdo ser pintado (evita tela vazia ao voltar)
      const savedScroll = scrollPositions.current.get(currentPage) || 0;
      const doScroll = () => {
        scrollContainerRef.current?.scrollTo({ top: savedScroll, behavior: 'auto' });
        window.scrollTo({ top: savedScroll, behavior: 'auto' });
      };
      const id = requestAnimationFrame(() => requestAnimationFrame(doScroll));
      return () => cancelAnimationFrame(id);
    }
  }, [currentPage]);

  const handlePlayMedia = async (media: Media) => {
    logger.log(`[handlePlayMedia] "${media.title}" | stream_url: ${media.stream_url ? 'SIM' : 'NÃO'} | tmdb_id: ${media.tmdb_id}`);

    const openPlayer = (playbackMedia: Media, url: string) => {
      const streamUrl = String(url || '').trim();
      if (!streamUrl) {
        showToast(`"${playbackMedia.title}" não possui URL de stream configurada.`, 'error');
        return;
      }
      savePosition('player-return');
      setPreviousPage(currentPage);
      setSelectedMedia({ ...playbackMedia, stream_url: streamUrl });
      setCurrentPage(Page.PLAYER);
    };

    const directUrl = String(media.stream_url || '').trim();
    if (directUrl) {
      logger.log(`[handlePlayMedia] Abrindo stream direto: ${directUrl.substring(0, 80)}...`);
      openPlayer(media, directUrl);
      return;
    }

    let resolvedUrl: string | null = null;
    if (media.type === 'series') {
      const season = Number((media as any).season_number || 1);
      const episode = Number((media as any).episode_number || 1);
      resolvedUrl = await getEpisodeStreamUrl(media.title, season, episode, media.tmdb_id);
      if (resolvedUrl) {
        logger.log(`[handlePlayMedia] ✓ URL de episódio encontrada: ${resolvedUrl.substring(0, 80)}...`);
      }
    }

    if (!resolvedUrl) {
      logger.log(`[handlePlayMedia] Buscando stream_url no Supabase para: "${media.title}"`);
      resolvedUrl = await getStreamUrl(media.title, media.type, media.tmdb_id);
    }

    if (resolvedUrl) {
      logger.log(`[handlePlayMedia] ✓ stream_url encontrada no Supabase: ${resolvedUrl.substring(0, 80)}...`);
      openPlayer(media, resolvedUrl);
      return;
    }

    logger.warn(`[handlePlayMedia] ✗ Nenhuma stream_url encontrada para "${media.title}". Playback cancelado.`);
    playBackSound();
    showToast(`"${media.title}" não possui URL real no banco de dados.`, 'error');
  };

  const handlePlayNext = () => {
    if (!nextEpisodeData || !selectedMedia) return;
    const nextMedia: Media = {
      ...selectedMedia,
      title: nextEpisodeData.title,
      stream_url: nextEpisodeData.stream_url || '',
      season_number: nextEpisodeData.season,
      episode_number: nextEpisodeData.episode,
    } as Media;
    setNextEpisodeData(null);
    setSelectedMedia(nextMedia);
  };

  const handleLogin = () => {
    setProfileView('select');
  };

  const handleProfileSelect = (profile: UserProfile) => {
    persistProfile(profile);
    setActiveProfile(profile);
    markProfileSelected();
    setCurrentPage(profile.isKids ? Page.KIDS : Page.HOME);
  };


  const handleBackToPrevious = useCallback(() => {
    (window as any).__canExitApp = false;
    playBackSound();
    const homeFallback = activeProfile?.isKids ? Page.KIDS : Page.HOME;
    const invalidBase = [Page.LOGIN, Page.PLANS, Page.PROFILES, Page.PLAYER];

    // Usar navigation stack para back em cascata
    let target: Page | undefined;
    while (navStack.current.length > 0) {
      const candidate = navStack.current.pop()!;
      if (!invalidBase.includes(candidate) && candidate !== currentPage) {
        target = candidate;
        break;
      }
    }
    if (!target) target = homeFallback;

    setCurrentPage(target);
    setPreviousPage(target);
    if (currentPage === Page.PLAYER) {
      setNextEpisodeData(null);
      restorePosition('player-return');
    }
  }, [activeProfile?.isKids, currentPage, restorePosition]);

  const handleTVBack = useCallback(() => {
    playBackSound();
    switch (currentPage) {
      case Page.DETAILS:
      case Page.PLAYER:
        handleBackToPrevious();
        break;
      case Page.MOVIES:
      case Page.SERIES:
      case Page.LIVE:
      case Page.MY_LIST:
      case Page.KIDS:
      case Page.SETTINGS:
      case Page.SEARCH:
      case Page.ADMIN:
      case Page.DEBUG:
        setCurrentPage(Page.HOME);
        setShowExitConfirm(false);
        break;
      case Page.HOME:
        requestExit();
        break;
      case Page.PROFILES:
        // Se veio de dentro do app (troca de perfil), voltar para a página anterior
        if (previousPage !== Page.LOGIN && previousPage !== Page.PLANS && previousPage !== Page.PROFILES) {
          setCurrentPage(previousPage);
        } else {
          setCurrentPage(Page.LOGIN);
        }
        break;
      default:
        break;
    }
  }, [currentPage, showExitConfirm, handleBackToPrevious]);

  useEffect(() => {
    const initOnce = () => {
      initAudio();
      window.removeEventListener('keydown', initOnce);
      window.removeEventListener('click', initOnce);
    };
    window.addEventListener('keydown', initOnce, { once: true });
    window.addEventListener('click', initOnce, { once: true });

    (window as any).__canExitApp = false;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'Back') {
        if (e.defaultPrevented) return;
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (currentPage === Page.LIVE || currentPage === Page.PLAYER) return;
        e.preventDefault();
        handleTVBack();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentPage, activeProfile, showExitConfirm, previousPage, handleTVBack]);

  useEffect(() => {
    const handler = () => {
      if (currentPage === Page.DETAILS) handleBackToPrevious();
    };
    window.addEventListener('redx-details-back', handler);
    return () => window.removeEventListener('redx-details-back', handler);
  }, [currentPage, handleBackToPrevious]);

  // ═══ NATIVE BACK (Capacitor / Android TV remote) ═══
  // Intercepta o evento customizado despachado pelo App.tsx antes de minimizar
  useEffect(() => {
    const handler = (e: Event) => {
      // Sempre tratar back internamente — impede o app de minimizar/sair
      e.preventDefault();
      handleTVBack();
    };
    window.addEventListener('redx-native-back', handler);
    return () => window.removeEventListener('redx-native-back', handler);
  }, [handleTVBack]);

  // Evita setState dentro do render quando faltam dados obrigatórios de navegação.
  useEffect(() => {
    const requiresMedia = currentPage === Page.DETAILS || currentPage === Page.PLAYER;
    if (!requiresMedia || selectedMedia) return;
    setCurrentPage(activeProfile?.isKids ? Page.KIDS : Page.HOME);
  }, [currentPage, selectedMedia, activeProfile?.isKids]);

  // Safety timeout: libera LoadingScreen se catálogo não carregar em 15s
  // DEVE ficar ANTES de qualquer return condicional (Regras dos Hooks)
  const [catalogTimeout, setCatalogTimeout] = React.useState(false);
  React.useEffect(() => {
    if (!loading) { setCatalogTimeout(false); return; }
    const t = setTimeout(() => setCatalogTimeout(true), 15000);
    return () => clearTimeout(t);
  }, [loading]);

  // Durante auth loading: mostrar apenas LazyFallback neutro (evita tela errada com Kids/perfis)
  if (authLoading) {
    return <LazyFallback />;
  }

  const renderPage = () => {
    const needsCatalog = ![Page.LOGIN, Page.PROFILES, Page.PLANS, Page.LIVE].includes(currentPage);
    const hasCatalogData = (movies?.length ?? 0) > 0 || (series?.length ?? 0) > 0;
    if (loading && needsCatalog && !hasCatalogData && !catalogTimeout) {
      return <LoadingScreen text="Carregando catálogo" />;
    }

    switch (currentPage) {
      case Page.LOGIN:
        return (
          <React.Suspense fallback={<LazyFallback />}>
            <Login
              onLogin={handleLogin}
              onAdminAccess={() => {
                try {
                  localStorage.setItem('redx_post_login_redirect', '/admin');
                } catch {
                  // noop
                }
              }}
            />
          </React.Suspense>
        );
      case Page.PROFILES:
        return (
          <React.Suspense fallback={<LazyFallback />}>
            {profileView !== 'select' ? (
              <Profiles
                onSelect={handleProfileSelect}
                onBackToSelect={() => setProfileView('select')}
                initialEditMode={profileView === 'manage'}
                initialShowAddModal={profileView === 'add'}
              />
            ) : (
              <WhoIsWatching
                onSelect={handleProfileSelect}
                onAddProfile={() => setProfileView('add')}
                onManageProfiles={() => setProfileView('manage')}
              />
            )}
          </React.Suspense>
        );
      case Page.HOME:
        return <Home
          movies={movies ?? []}
          series={series ?? []}
          trendingMovies={trendingMovies ?? []}
          trendingSeries={trendingSeries ?? []}
          moviesByGenre={moviesByGenre ?? new Map()}
          seriesByGenre={seriesByGenre ?? new Map()}
          onSelectMedia={(m) => navigate(Page.DETAILS, m)}
          onPlayMedia={handlePlayMedia}
          initialPlatform={urlPlatform}
        />;
      case Page.MOVIES:
        return <Movies
          movies={movies ?? []}
          moviesByGenre={moviesByGenre ?? new Map()}
          trendingMovies={trendingMovies ?? []}
          onSelectMedia={(m) => navigate(Page.DETAILS, m)}
          onPlayMedia={handlePlayMedia}
        />;
      case Page.SERIES:
        return <Series
          series={series ?? []}
          seriesByGenre={seriesByGenre ?? new Map()}
          trendingSeries={trendingSeries ?? []}
          onSelectMedia={(m) => navigate(Page.DETAILS, m)}
          onPlayMedia={handlePlayMedia}
        />;
      case Page.KIDS:
        return <Kids movies={movies ?? []} series={series ?? []} onSelectMedia={(m) => navigate(Page.DETAILS, m)} onPlayMedia={handlePlayMedia} />;
      case Page.MY_LIST:
        return <MyList onSelectMedia={(m) => navigate(Page.DETAILS, m)} onPlayMedia={handlePlayMedia} />;
      case Page.LIVE:
        return <LiveTV onBack={handleTVBack} />;
      case Page.DETAILS:
        if (!selectedMedia) {
          return null;
        }
        (window as any).__redxBackFromDetails = handleBackToPrevious;
        return (
          <Details
            media={selectedMedia}
            onPlay={(mediaToPlay) => handlePlayMedia(mediaToPlay || selectedMedia)}
            onBack={handleBackToPrevious}
          />
        );
      case Page.PLAYER:
        if (!selectedMedia) {
          return null;
        }
        return (
          <ErrorBoundary
            fallback={(_error: Error) => {
              logger.warn('[LegacyApp] 💥 Crash mitigado originado no Player.tsx. Retornando em segurança.');
              setTimeout(() => handleBackToPrevious(), 500);
              return (
                <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
                  <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Recuperando Navegação...</p>
                </div>
              );
            }}
          >
            <Player
              media={selectedMedia}
              onClose={handleBackToPrevious}
              nextEpisode={nextEpisodeData}
              onPlayNext={handlePlayNext}
            />
          </ErrorBoundary>
        );
      case Page.ADMIN:
        return <AdminDashboard />;
      case Page.SETTINGS:
        return (
          <Settings
            onBack={() => { setCurrentPage(Page.HOME); setSettingsTarget(null); }}
            initialTab={settingsTarget?.tab}
            initialSubView={settingsTarget?.subView}
          />
        );
      case Page.SEARCH:
        return <Search onSelectMedia={(m) => navigate(Page.DETAILS, m)} onPlayMedia={handlePlayMedia} />;
      case Page.DEBUG:
        return (
          <React.Suspense fallback={<LazyFallback />}>
            <DebugPage />
          </React.Suspense>
        );
      default:
        return <Home movies={movies ?? []} series={series ?? []} trendingMovies={trendingMovies ?? []} trendingSeries={trendingSeries ?? []} moviesByGenre={moviesByGenre ?? new Map()} seriesByGenre={seriesByGenre ?? new Map()} onSelectMedia={(m) => navigate(Page.DETAILS, m)} initialPlatform={urlPlatform} />;
    }
  };

  const pageContent = renderPage();
  const wrappedPage = (
    <ErrorBoundary
      key={currentPage}
      onError={(error, errorInfo) => {
        logger.error('[LegacyApp] Erro capturado:', error?.message, error?.stack, errorInfo?.componentStack);
        if (typeof window !== 'undefined') {
          (window as any).__lastError = { error: String(error?.message), stack: error?.stack, componentStack: errorInfo?.componentStack };
        }
      }}
      fallback={(_error: Error) => (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B0F] p-8 text-white">
          <h2 className="text-xl font-bold mb-2">Erro na página</h2>
          <p className="text-white/60 text-sm text-center max-w-md mb-4">
            Ocorreu um erro ao carregar esta seção. Tente voltar ao início.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => { setCurrentPage(activeProfile?.isKids ? Page.KIDS : Page.HOME); }}
              className="px-6 py-3 rounded-xl font-bold bg-violet-600 hover:bg-violet-500 transition-colors"
            >
              Voltar ao Início
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl font-bold bg-white/10 hover:bg-white/20 transition-colors"
            >
              Recarregar
            </button>
          </div>
        </div>
      )}
    >
      {pageContent}
    </ErrorBoundary>
  );

  const showNav = ![Page.LOGIN, Page.PLANS, Page.PROFILES, Page.PLAYER, Page.DETAILS, Page.ADMIN, Page.SETTINGS, Page.LIVE].includes(currentPage);

  return (
    <div ref={scrollContainerRef} className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex flex-col items-center text-white">
      {showNav && (
        <header className="fixed top-0 left-0 right-0 z-50 flex items-center pointer-events-none bg-linear-to-b from-black/40 to-transparent pt-4 pb-12 px-12">
          <div className="w-full pointer-events-auto">
            <Navigation
              currentPage={currentPage}
              onNavigate={navigate}
              profile={activeProfile}
              user={user}
              onProfileClick={() => {
                persistProfile(null);
                setActiveProfile(null);
                resetProfileSelection();
                setProfileView('select');
                setCurrentPage(Page.PROFILES);
              }}
              onProfileMenuSelect={(tab, subView) => {
                if (tab === 'switch-profile') {
                  persistProfile(null);
                  setActiveProfile(null);
                  resetProfileSelection();
                  setProfileView('select');
                  setCurrentPage(Page.PROFILES);
                  return;
                }
                setSettingsTarget({ tab, subView });
                setCurrentPage(Page.SETTINGS);
              }}
            />
          </div>
        </header>
      )}

      <main className={`w-full flex-1 flex flex-col items-center ${[Page.LIVE, Page.DETAILS, Page.SETTINGS].includes(currentPage) ? 'p-0 pt-0' : 'p-0'}`}>
        <React.Suspense fallback={<LazyFallback />}>
          {wrappedPage}
        </React.Suspense>
      </main>

      {showExitConfirm && (
        <div id="exit-confirm-modal" className="fixed inset-0 z-9999 flex items-center justify-center bg-black/85" role="dialog" aria-modal="true" aria-labelledby="exit-confirm-title">
          <div className="bg-[#121217] border border-white/10 rounded-3xl p-8 max-w-sm mx-4 shadow-2xl" data-nav-row={0}>
            <p id="exit-confirm-title" className="text-lg font-bold text-white mb-6 text-center">
              Tem certeza que deseja sair?
            </p>
            <p className="text-sm text-white/50 mb-6 text-center">
              Pressione Voltar novamente ou selecione uma opção
            </p>
            <div className="flex gap-4">
              <button
                data-nav-item
                data-nav-col={0}
                onClick={() => {
                  playSelectSound();
                  setShowExitConfirm(false);
                }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); setShowExitConfirm(false); } }}
                tabIndex={0}
                className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-white"
              >
                Não
              </button>
              <button
                data-nav-item
                data-nav-col={1}
                onClick={() => {
                  playSelectSound();
                  setShowExitConfirm(false);
                  (window as any).__canExitApp = true;
                  try {
                    CapApp.exitApp();
                  } catch {
                    CapApp.minimizeApp?.();
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    playSelectSound();
                    setShowExitConfirm(false);
                    (window as any).__canExitApp = true;
                    try {
                      CapApp.exitApp();
                    } catch {
                      CapApp.minimizeApp?.();
                    }
                  }
                }}
                tabIndex={0}
                className="flex-1 py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-white/35"
              >
                Sim
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const LegacyApp: React.FC = () => (
  <SpatialNavProvider>
    <LegacyAppInner />
  </SpatialNavProvider>
);

export default LegacyApp;
