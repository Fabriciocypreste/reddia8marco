
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Media, CastMember } from '../types';
import { VideoOff, X, Rewind, Pause, Play, FastForward, Volume2, VolumeX, Maximize, SkipForward, Wifi, WifiOff, ArrowLeft, Users } from 'lucide-react';
import { getTrailer, fetchSeriesCredits, getLogo, getImageUrl } from '../services/tmdb';
import { userService } from '../services/userService';
import { getStreamUrl } from '../services/streamService';
import { logger } from '../utils/logger';
import { useSpatialNav } from '../hooks/useSpatialNavigation';
import SubtitleManager, { SubtitleOverlay, useSubtitles } from '../components/VideoPlayer/SubtitleManager';

interface PlayerProps {
  media: Media;
  onClose: () => void;
  nextEpisode?: {
    title: string;
    season: number;
    episode: number;
    stream_url?: string;
  } | null;
  onPlayNext?: () => void;
}

/** Vinheta sempre toca antes de cada conteúdo para mascarar o tempo de
 * carregamento do servidor (~4s). Removido o flag "once per session". */

const Player: React.FC<PlayerProps> = ({ media, onClose, nextEpisode, onPlayNext }) => {
  // Disable SpatialNav — Player has own arrow key handlers (seek, volume)
  const { setEnabled } = useSpatialNav();
  useEffect(() => {
    setEnabled(false);
    return () => setEnabled(true);
  }, [setEnabled]);

  // TV Box: esconder Aurora e sinalizar página ativa (evita overlay + dispatch de teclas)
  useEffect(() => {
    document.documentElement.setAttribute('data-page', 'player');
    (window as any).__playerActive = true;
    return () => {
      document.documentElement.removeAttribute('data-page');
      (window as any).__playerActive = false;
    };
  }, []);


  // ═══ VINHETA / INTRO — toca antes de CADA filme/série ═══
  const [showIntro, setShowIntro] = useState(true);
  const [introUrl, setIntroUrl] = useState<string | null>(null);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);

  // ═══ ESTADOS ═══
  const [showControls, setShowControls] = useState(true);
  const [fallbackTrailer, setFallbackTrailer] = useState<string | null>(null);
  const [loadingFallback, setLoadingFallback] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true); // true inicial para autoplay funcionar
  const [savedProgress, setSavedProgress] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showResumeToast, setShowResumeToast] = useState(false);
  const [showNextEpisode, setShowNextEpisode] = useState(false);
  const [nextEpisodeCountdown, setNextEpisodeCountdown] = useState(10);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [volume, setVolume] = useState(1);
  const [streamError, setStreamError] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [alternativeUrl, setAlternativeUrl] = useState<string | null>(null);
  const [cast, setCast] = useState<CastMember[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const triedAlternative = useRef(false);
  const mp4RetryCountRef = useRef(0);
  const MP4_MAX_RETRIES = 3;

  const [isStreamBuffering, setIsStreamBuffering] = useState(false);
  const [showSubtitleMenu, setShowSubtitleMenu] = useState(false);
  const [showCastOverlay, setShowCastOverlay] = useState(false);
  const [showEpisodePanel, setShowEpisodePanel] = useState(false);


  // ═══ REFS ═══
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const retryButtonRef = useRef<HTMLButtonElement | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextEpTimeoutRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAppliedResume = useRef(false);
  const preloadTriggeredRef = useRef(false);

  const tmdbId = media.tmdb_id || media.id;

  // ═══ LEGENDAS ═══
  const {
    tracks: subtitleTracks,
    activeTrackId: activeSubtitleId,
    currentCue,
    style: subtitleStyle,
    loadFromFile: loadSubtitleFile,
    removeTrack: removeSubtitleTrack,
    selectTrack: selectSubtitle,
    updateStyle: updateSubtitleStyle,
    resetStyle: resetSubtitleStyle,
  } = useSubtitles({ videoRef });

  // ═══════════════════════════════════════════════════════
  // 1. RESTORE — Buscar progresso salvo ao montar
  // ═══════════════════════════════════════════════════════
  useEffect(() => {
    if (tmdbId) {
      userService.getProgress(tmdbId).then(seconds => {
        if (seconds > 10) {
          setSavedProgress(seconds);
          logger.log(`[Player] ▶ Progresso salvo: ${formatTime(seconds)}`);
        }
      }).catch((err) => logger.warn('[Player] getProgress falhou:', err));
    }
  }, [tmdbId]);

  // ═══════════════════════════════════════════════════════
  // 2. AUTO-SAVE — Heartbeat a cada 30s (TV Box otimizado)
  // ═══════════════════════════════════════════════════════
  useEffect(() => {
    if (!media.stream_url || !tmdbId) return;

    progressIntervalRef.current = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        const ct = videoRef.current.currentTime;
        const dur = videoRef.current.duration;
        const percentage = dur > 0 ? ct / dur : 0;

        // ⚡ FILTRO: Não salvar se < 10s ou > 95%
        if (ct > 10 && percentage < 0.95) {
          userService.saveProgress(
            tmdbId, media.type, ct,
            isFinite(dur) ? dur : undefined
          ).catch(() => { });
        }

        // Se chegou a 95%, marcar como concluído (limpa progresso)
        if (percentage >= 0.95 && !hasReachedEnd) {
          setHasReachedEnd(true);
          userService.saveProgress(
            tmdbId, media.type, 0,
            isFinite(dur) ? dur : undefined
          ).catch(() => { });
          logger.log('[Player] ✓ Conteúdo concluído (>95%)');
        }
      }
    }, 30000);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (nextEpTimeoutRef.current) clearInterval(nextEpTimeoutRef.current);

      // Remove src to prevent leaks
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }

      // Salvar progresso final ao desmontar
      if (videoRef.current && tmdbId) {
        const ft = videoRef.current.currentTime;
        const dur = videoRef.current.duration;
        const pct = dur > 0 ? ft / dur : 0;
        if (ft > 10 && pct < 0.95) {
          userService.saveProgress(tmdbId, media.type, ft, isFinite(dur) ? dur : undefined);
        }
      }
    };
  }, [media.stream_url, tmdbId, media.type, hasReachedEnd]);


  // ═══════════════════════════════════════════════════════
  // 4. FALLBACK — Buscar trailer se não tem stream_url OU se URL falhou
  // ═══════════════════════════════════════════════════════
  const mediaStreamUrl = media.stream_url;
  const mediaTmdbId = media.tmdb_id;
  const mediaType = media.type;
  const mediaTitle = media.title;

  useEffect(() => {
    const hasWorkingStream = (mediaStreamUrl || alternativeUrl) && !streamError;
    const needsFallback = !hasWorkingStream && mediaTmdbId && mediaTmdbId > 0;

    if (needsFallback && !fallbackTrailer) {
      setLoadingFallback(true);
      getTrailer(mediaTmdbId, mediaType)
        .then(key => setFallbackTrailer(key || null))
        .catch((err) => { logger.warn('[Player] getTrailer falhou:', err); setFallbackTrailer(null); })
        .finally(() => setLoadingFallback(false));
    }
  }, [mediaStreamUrl, mediaTmdbId, mediaType, streamError, alternativeUrl, fallbackTrailer]);

  // Se o `stream_url` for do YouTube, não usar o YouTube como fonte principal.
  const youtubeCheckRef = useRef(false);
  useEffect(() => {
    const url = mediaStreamUrl;
    const isYouTube = !!url && (url.includes('youtube') || url.includes('youtu.be'));
    if (!isYouTube || youtubeCheckRef.current) return;
    youtubeCheckRef.current = true;
    // reset state
    setAlternativeUrl(null);
    setStreamError(false);
    setLoadingFallback(true);
    (async () => {
      try {
        const alt = await getStreamUrl(mediaTitle, mediaType, mediaTmdbId);
        if (alt && !alt.includes('youtube')) {
          logger.log('[Player] Substituindo YouTube por URL real encontrada:', alt);
          setAlternativeUrl(alt);
          setStreamError(false);
        } else {
          logger.log('[Player] Nenhuma URL real encontrada para substituir YouTube — usando trailer fallback');
          setStreamError(true);
          setIsPlaying(false);
        }
      } catch (e) {
        logger.warn('[Player] Erro ao buscar URL alternativa para YouTube:', e);
        setStreamError(true);
        setIsPlaying(false);
      } finally {
        setLoadingFallback(false);
      }
    })();
  }, [mediaStreamUrl, mediaTitle, mediaType, mediaTmdbId]);

  // ═══════════════════════════════════════════════════════
  // FETCH DETAILS — Cast & Logo (se não vier na prop media)
  // ═══════════════════════════════════════════════════════
  useEffect(() => {
    const numericId = typeof media.tmdb_id === 'number'
      ? media.tmdb_id
      : Number(String(media.id).match(/\d+/)?.[0] || 0);

    if (!numericId) return;

    fetchSeriesCredits(numericId, media.type)
      .then(credits => {
        if (credits?.cast) setCast(credits.cast.slice(0, 10));
      })
      .catch((err) => logger.warn('[Player] fetchSeriesCredits falhou:', err));
  }, [media.tmdb_id, media.id, media.type]);

  useEffect(() => {
    const mediaLogo = media.logo_url || null;
    setLogoUrl(mediaLogo);

    const numericId = typeof media.tmdb_id === 'number'
      ? media.tmdb_id
      : Number(String(media.id).match(/\d+/)?.[0] || 0);

    if (!numericId || mediaLogo) return;

    let cancelled = false;
    getLogo(numericId, media.type)
      .then(url => {
        if (!cancelled && url) setLogoUrl(url);
      })
      .catch((err) => logger.warn('[Player] getLogo falhou:', err));

    return () => { cancelled = true; };
  }, [media.tmdb_id, media.id, media.type, media.logo_url]);

  const isVideoStream = useCallback((url?: string | null) => {
    if (!url) return false;
    if (/\.(m3u8|mp4|m4v|webm|ogg|avi|mov|wmv|flv|mkv)(\?|$)/i.test(url)) return true;
    if (/\/stream|\/video|\/play|\/media|\/content/i.test(url)) return true;
    if (/^https?:\/\/[^\/]+\//i.test(url) && !/\.[a-z]{2,4}(\?|$)/i.test(url.split('?')[0])) return true;
    return false;
  }, []);

  const handleVideoError = useCallback(async () => {
    const v = videoRef.current;
    const error = v?.error;
    const failedUrl = alternativeUrl || media.stream_url;

    logger.warn(`[Player] ✗ Stream falhou (Url: ${failedUrl?.substring(0, 60)}...)`);
    if (error) {
      logger.error(`[Player] Erro Nativo HTML5: Código ${error.code} | Mensagem: ${error.message || 'Desconhecida'}`);
    }

    if (mp4RetryCountRef.current < MP4_MAX_RETRIES) {
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      mp4RetryCountRef.current++;
      const attempt = mp4RetryCountRef.current;
      const delay = 1500 * attempt;
      logger.log(`[Player] 🔄 Retry MP4 ${attempt}/${MP4_MAX_RETRIES} em ${delay}ms...`);

      retryTimeoutRef.current = setTimeout(() => {
        retryTimeoutRef.current = null;
        if (v && failedUrl) {
          v.src = failedUrl;
          v.load();
        }
      }, delay);
      return;
    }

    mp4RetryCountRef.current = 0;

    if (!triedAlternative.current && media.title) {
      triedAlternative.current = true;
      try {
        const altUrl = await getStreamUrl(media.title, media.type, media.tmdb_id);
        if (altUrl && altUrl !== media.stream_url && altUrl !== alternativeUrl) {
          setAlternativeUrl(altUrl);
          setStreamError(false);
          setConnectionError(false);
          return;
        }
      } catch { }
    }

    setStreamError(true);
    setConnectionError(isVideoStream(failedUrl));
    setIsPlaying(false);
  }, [media.stream_url, media.title, media.type, media.tmdb_id, alternativeUrl, isVideoStream]);

  useEffect(() => {
    if (connectionError) {
      setTimeout(() => { retryButtonRef.current?.focus(); }, 0);
    }
  }, [connectionError]);

  useEffect(() => {
    const url = sessionStorage.getItem('redx-intro-url') || '/vinheta.mp4';
    setIntroUrl(url);
  }, []);

  const skipIntro = useCallback(() => {
    setShowIntro(false);
    if (introVideoRef.current) {
      introVideoRef.current.pause();
      introVideoRef.current.src = '';
    }
  }, []);

  // 🛡️ Segurança: se a vinheta travar (sem onEnded/onError), pula após timeout longo
  useEffect(() => {
    if (!showIntro) return;
    const timeoutMs = 12000;
    const t = setTimeout(() => {
      logger.warn(`[Vinheta] Segurança: timeout atingido (${timeoutMs / 1000}s) - forçando transição`);
      skipIntro();
    }, timeoutMs);
    return () => clearTimeout(t);
  }, [showIntro, skipIntro]);

  // ⚡ AUTO-PLAY CENTRAL: Inicia o vídeo principal quando a vinheta termina
  useEffect(() => {
    const canPlayMain = !showIntro;

    if (canPlayMain && videoRef.current) {
      const v = videoRef.current;
      logger.log('[Player] 🎬 Iniciando conteúdo principal...');
      v.muted = false;
      v.volume = Math.max(0.35, v.volume || 1);
      setIsMuted(false);
      setVolume(v.volume);
      if (v.paused) {
        v.play().catch(err => {
          logger.warn('[Player] ⚠️ Falha no autoplay:', err);
        });
      }
      setShowControls(false);
    }
  }, [showIntro]);



  useEffect(() => {
    // Vinheta toca antes de cada conteúdo novo
    setShowIntro(true);
    setShowControls(true);
    setCurrentTime(0);
    setDuration(0);
    setStreamError(false);
    setConnectionError(false);
    setFallbackTrailer(null);
    setAlternativeUrl(null);
    setShowNextEpisode(false);
    setNextEpisodeCountdown(10);
    triedAlternative.current = false;
    mp4RetryCountRef.current = 0;
    hasAppliedResume.current = false;
    youtubeCheckRef.current = false;
  }, [media.id, media.tmdb_id, media.stream_url, media.type]);

  // CONTROLES: visíveis APENAS quando pausado
  useEffect(() => {
    setShowControls(!isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (!showControls) return;
    const t = setTimeout(() => {
      const first = containerRef.current?.querySelector<HTMLElement>('[data-player-control]');
      if (first) first.focus();
    }, 100);
    return () => clearTimeout(t);
  }, [showControls]);

  useEffect(() => {
    const t = setTimeout(() => {
      const first = containerRef.current?.querySelector<HTMLElement>('[data-player-control]');
      first?.focus();
    }, 220);
    return () => clearTimeout(t);
  }, []);

  const handleClose = useCallback(() => {
    if (videoRef.current && tmdbId) {
      const ft = videoRef.current.currentTime;
      const dur = videoRef.current.duration;
      const pct = dur > 0 ? ft / dur : 0;
      if (ft > 10 && pct < 0.95) {
        userService.saveProgress(tmdbId, media.type, ft, isFinite(dur) ? dur : undefined);
      }
    }
    onClose();
  }, [tmdbId, media.type, onClose]);

  // Player é HTML5 puro — sem ExoPlayer nativo

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) containerRef.current.requestFullscreen().catch(() => { });
    else document.exitFullscreen();
  }, []);

  const toggleMute = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  }, []);

  const adjustVolume = useCallback((delta: number) => {
    if (videoRef.current) {
      const newVol = Math.max(0, Math.min(1, videoRef.current.volume + delta));
      videoRef.current.volume = newVol;
      setVolume(newVol);
      setIsMuted(newVol === 0);
    }
  }, []);

  const handleVideoEnded = useCallback(() => {
    setIsPlaying(false);
    if (media.type === 'series' && nextEpisode && onPlayNext) onPlayNext();
    else handleClose();
  }, [nextEpisode, onPlayNext, media.type, handleClose]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // ── VINHETA ATIVA: bloquear todos os controles do player ──
      // Qualquer tecla durante a vinheta seria direcionada ao vídeo principal
      // (oculto) ou fecharia o player antes da hora. Consumimos o evento sem
      // fazer nada — a vinheta segue até onEnded naturalmente.
      // Enter/Space permitem pular a vinheta intencionalmente.
      if (showIntro) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === ' ') {
          skipIntro();
        }
        return;
      }

      // ── PLAYER NORMAL: controles abaixo ──
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'Back') {
        e.preventDefault();
        if (showEpisodePanel) setShowEpisodePanel(false);
        else if (showSubtitleMenu) setShowSubtitleMenu(false);
        else if (showCastOverlay) setShowCastOverlay(false);
        else handleClose();
        return;
      }
      if (!videoRef.current) return;
      switch (e.key) {
        case 'Enter':
        case ' ':
        case 'MediaPlayPause':
          e.preventDefault();
          videoRef.current.paused ? videoRef.current.play() : videoRef.current.pause();
          break;
        case 'MediaStop':
          e.preventDefault();
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
          break;
        case 'ArrowLeft':
        case 'MediaRewind':
          e.preventDefault();
          videoRef.current.currentTime -= 10;
          break;
        case 'ArrowRight':
        case 'MediaFastForward':
        case 'MediaTrackNext':
          e.preventDefault();
          videoRef.current.currentTime += 10;
          break;
        case 'ArrowUp':
        case 'AudioVolumeUp':
          e.preventDefault();
          adjustVolume(0.1);
          break;
        case 'ArrowDown':
        case 'AudioVolumeDown':
          e.preventDefault();
          adjustVolume(-0.1);
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleClose, adjustVolume, showSubtitleMenu, showCastOverlay, showEpisodePanel, showIntro, skipIntro]);

  // Botão Back hardware Android (Capacitor) → rota via evento redx-native-back
  // Sem este handler, o Capacitor chamaria navigate(-1) sem salvar progresso.
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault(); // cancela evento → goBackInsideApp() pula navigate(-1)
      handleClose();
    };
    window.addEventListener('redx-native-back', handler);
    return () => window.removeEventListener('redx-native-back', handler);
  }, [handleClose]);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);
    }
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (v) v.paused ? v.play() : v.pause();
  }, []);

  const ensureAudio = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted) v.muted = false;
    if (!v.volume || v.volume === 0) v.volume = 0.5;
    setIsMuted(false);
  }, []);

  const handleCanPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (savedProgress > 10 && !hasAppliedResume.current) {
      hasAppliedResume.current = true;
      v.currentTime = savedProgress;
      setShowResumeToast(true);
      setTimeout(() => setShowResumeToast(false), 3000);
    }
    // Garantir reprodução — durante a vinheta o vídeo está muted; autoplay é sempre permitido
    if (v.paused) {
      v.play().catch(() => {});
    }
    if (!showIntro) {
      const targetVolume = Math.max(0.35, v.volume || 1);
      v.muted = false;
      v.volume = targetVolume;
      setVolume(targetVolume);
      setIsMuted(false);
    }
  }, [savedProgress, showIntro]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const onFirstInteraction = () => {
      ensureAudio();
      window.removeEventListener('keydown', onFirstInteraction, true);
      window.removeEventListener('mousedown', onFirstInteraction, true);
      window.removeEventListener('touchstart', onFirstInteraction, true);
    };
    window.addEventListener('keydown', onFirstInteraction, true);
    window.addEventListener('mousedown', onFirstInteraction, true);
    window.addEventListener('touchstart', onFirstInteraction, true);
    return () => {
      window.removeEventListener('keydown', onFirstInteraction, true);
      window.removeEventListener('mousedown', onFirstInteraction, true);
      window.removeEventListener('touchstart', onFirstInteraction, true);
    };
  }, [ensureAudio]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = pct * duration;
  }, [duration]);

  const activeUrl = alternativeUrl || media.stream_url || null;
  const isMP4 = !!activeUrl && /\.(mp4|m4v|webm|ogg)(\?|$)/i.test(activeUrl);

  const formatTime = (s: number) => {
    if (!isFinite(s) || s < 0) return '0:00';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  };

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  // ── Carregamento de Vídeo HTML5 nativo ──
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeUrl || streamError || activeUrl.includes('youtube')) return;

    if (activeUrl.includes('supabase')) video.crossOrigin = 'anonymous';
    else video.removeAttribute('crossorigin');

    logger.log('[Player] Carregando vídeo HTML5:', activeUrl);
    video.src = activeUrl;
    video.load();
    // Iniciar reprodução muda imediatamente — garante pré-buffer durante a vinheta.
    // Muted bypassa a política de autoplay do Android WebView mesmo após o gesto expirar.
    video.play().catch(() => {});

    return () => {
      if (video) {
        video.pause();
        video.src = '';
        video.load();
      }
    };
  }, [activeUrl, streamError]);

  const playerContent = (
    <div
      ref={containerRef}
      className="redx-player-viewport group text-white select-none"
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1000, backgroundColor: 'transparent' }}
    >
      {/*
       * Vinheta e vídeo principal usam position:fixed + z-index específico.
       * Isso tira os vídeos de todos os stacking contexts CSS, resolvendo
       * tela preta no Android WebView em TV Boxes.
       * z-index: 99990 = vídeo / 99995 = vinheta / 99999 = controles UI
       */}

      {/* ── VINHETA: position:fixed isolado via Portal para document.body ── */}
      {showIntro && createPortal(
        <video
          ref={introVideoRef}
          src={introUrl || '/vinheta.mp4'}
          autoPlay
          muted
          playsInline
          className="redx-player-vinheta-portal"
          preload="auto"
          style={{
            position: 'fixed', top: 0, left: 0,
            width: '100vw', height: '100vh',
            zIndex: 100000,
            objectFit: 'contain',
            display: 'block',
            /* Fundo preto — cobre completamente o vídeo principal durante a
             * vinheta e evita transparência que causaria tela preta GPS na TV */
            backgroundColor: 'black',
          }}
          onEnded={skipIntro}
          onError={(e) => { logger.warn('[Vinheta] Erro ao carregar - pulando:', e); skipIntro(); }}
          onCanPlay={() => logger.log('[Vinheta] Pronta para reproduzir')}
        />,
        document.body
      )}

      {/* ── VÍDEO PRINCIPAL: position:fixed isolado via Portal para document.body ── */}
      {activeUrl && !streamError && !activeUrl.includes('youtube') && createPortal(
        <video
          key={`player-video-${retryToken}`}
          ref={videoRef}
          autoPlay
          muted={isMuted}
          playsInline
          className="redx-player-main-video-portal"
          preload="auto"
          controls={false}
          disablePictureInPicture
          style={{
            position: 'fixed', top: 0, left: 0,
            width: '100vw', height: '100vh',
            /* zIndex: 5 fica abaixo da vinheta (10) mas acima do fundo do app.
             * NUNCA usar display:none — no Android WebView o GPU perde o
             * compositor layer e causa tela preta ao voltar para display:block.
             * Usar opacity:0 mantém o decoder ativo enquanto a vinheta toca. */
            zIndex: 5,
            objectFit: 'contain',
            opacity: showIntro ? 0 : 1,
            transition: 'opacity 0.2s ease',
            /* Fundo preto garante que barras do letterbox (objectFit:contain)
             * apareçam como preto, não como transparente/branco no WebView */
            backgroundColor: 'black',
          }}
          onCanPlay={handleCanPlay}
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={handleVideoEnded}
          onError={handleVideoError}
          onWaiting={() => setIsStreamBuffering(true)}
          onPlaying={() => setIsStreamBuffering(false)}
        />,
        document.body
      )}

      {/* ── FALLBACKS / ERROS / YOUTUBE ── */}
      {(!activeUrl || streamError || activeUrl.includes('youtube')) && (
        <div className="absolute inset-0 flex items-center justify-center bg-black" style={{ zIndex: 50 }}>
          {connectionError ? (
            <div className="text-center space-y-6">
              <VideoOff className="w-20 h-20 text-[#A855F7] mx-auto" />
              <p className="text-2xl font-black uppercase tracking-widest">Erro no Stream</p>
              <button ref={retryButtonRef} onClick={() => { setStreamError(false); setConnectionError(false); setRetryToken(t => t + 1); }} className="px-10 py-4 bg-white text-black font-black rounded-2xl">Tentar Novamente</button>
            </div>
          ) : loadingFallback ? (
            <div className="w-16 h-16 border-4 border-[#A855F7] border-t-transparent rounded-full animate-spin" />
          ) : fallbackTrailer ? (
            <iframe className="redx-player-video" src={`https://www.youtube.com/embed/${fallbackTrailer}?autoplay=1`} allow="autoplay" />
          ) : (
            <p className="text-white/40 font-bold uppercase tracking-widest">Conteúdo Indisponível</p>
          )}
        </div>
      )}

      {/* ── CONTROLES (z-100, acima dos vídeos) — Fundo 100% transparente ── */}
      <div className={`absolute inset-0 transition-opacity duration-500 ${showControls && !showIntro ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} style={{ zIndex: 100, backgroundColor: 'transparent' }}>
        <div className="redx-player-topbar absolute top-0 inset-x-0 flex justify-between items-start bg-black/40 pointer-events-auto">
          <button data-player-control onClick={handleClose} title="Fechar Player" className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-black/60">
            <ArrowLeft size={24} />
          </button>
          <div className="text-right">
            <p className="text-[10px] text-[#A855F7] font-black uppercase tracking-[0.4em]">Redflix TV</p>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={media.title}
                className="max-h-10.5 max-w-80 w-auto object-contain object-right ml-auto drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]"
              />
            ) : (
              <h2 className="text-2xl font-black uppercase italic tracking-tighter text-white">{media.title}</h2>
            )}
          </div>
        </div>

        {isStreamBuffering && !showIntro && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 z-100">
            <div className="w-16 h-16 border-4 border-[#A855F7]/20 border-t-[#A855F7] rounded-full animate-spin mb-6" />
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse">Carregando Stream</p>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="redx-player-center-controls flex items-center pointer-events-auto">
            <button data-player-control onClick={() => { if (videoRef.current) videoRef.current.currentTime -= 10; }} className="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center bg-white/5">
              <Rewind size={32} />
            </button>
            <button data-player-control onClick={togglePlay} className="w-32 h-32 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 transition-all">
              {isPlaying ? <Pause size={48} fill="black" /> : <Play size={48} fill="black" className="ml-2" />}
            </button>
            <button data-player-control onClick={() => { if (videoRef.current) videoRef.current.currentTime += 10; }} className="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center bg-white/5">
              <FastForward size={32} />
            </button>
          </div>
        </div>

        <div className="redx-player-bottombar absolute bottom-0 inset-x-0 bg-black/40 pointer-events-auto">
          <div className="redx-player-control-shell w-full space-y-3 px-6 pb-6 pt-4">
            {/* BARRA DE PROGRESSO */}
            <div className="flex items-center gap-3 text-[10px] font-bold text-white/50 uppercase tracking-widest">
              <span className="tabular-nums">{formatTime(currentTime)}</span>
              <div className="flex-1 h-1.5 bg-white/20 rounded-full relative cursor-pointer" onClick={handleSeek}>
                <div className="absolute inset-y-0 left-0 bg-[#A855F7] rounded-full" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="tabular-nums">{formatTime(duration)}</span>
            </div>

            {/* CONTROLES INFERIORES */}
            <div className="flex justify-between items-center">
              {/* ESQUERDA: volume + seek */}
              <div className="flex gap-5 items-center">
                <button onClick={toggleMute} title="Mute" className="text-white/60 hover:text-white transition-colors">
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <button onClick={() => { if (videoRef.current) videoRef.current.currentTime -= 10; }} title="-10s" className="text-white/60 hover:text-white transition-colors flex items-center gap-1">
                  <Rewind size={18} />
                  <span className="text-[9px] font-black">10</span>
                </button>
                <button onClick={() => { if (videoRef.current) videoRef.current.currentTime += 10; }} title="+10s" className="text-white/60 hover:text-white transition-colors flex items-center gap-1">
                  <FastForward size={18} />
                  <span className="text-[9px] font-black">10</span>
                </button>
              </div>

              {/* CENTRO: título */}
              <span className="text-white/30 text-[10px] font-black uppercase tracking-widest truncate max-w-50 hidden md:block">
                {media.title}
              </span>

              {/* DIREITA: próximo ep + episódios + legendas + fullscreen */}
              <div className="flex gap-4 items-center">
                {nextEpisode && onPlayNext && (
                  <button onClick={onPlayNext} title="Próximo episódio" className="text-white/60 hover:text-white transition-colors flex items-center gap-1">
                    <SkipForward size={20} />
                  </button>
                )}
                {media.type === 'series' && (
                  <button
                    onClick={() => setShowEpisodePanel(v => !v)}
                    title="Episódios"
                    className={`transition-colors flex items-center gap-1 ${showEpisodePanel ? 'text-[#A855F7]' : 'text-white/60 hover:text-white'}`}
                  >
                    {/* ícone lista */}
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="7" width="20" height="15" rx="2" />
                      <path d="M16 3H8M12 3v4" />
                    </svg>
                  </button>
                )}
                <button onClick={() => setShowSubtitleMenu(true)} title="Legendas" className="text-white/60 hover:text-white transition-colors">
                  {/* ícone CC */}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M7 12h4M15 12h2M7 16h2M13 16h4" />
                  </svg>
                </button>
                <button onClick={toggleFullscreen} title="Tela cheia" className="text-white/60 hover:text-white transition-colors">
                  <Maximize size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PAINEL LATERAL DE EPISÓDIOS */}
      {showEpisodePanel && media.type === 'series' && (
        <div className="absolute right-0 inset-y-0 z-150 w-90 bg-black/95 flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <button onClick={() => setShowEpisodePanel(false)} title="Voltar" className="text-white/60 hover:text-white">
                <ArrowLeft size={20} />
              </button>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">
                {nextEpisode ? `Temporada ${nextEpisode.season}` : media.title}
              </h3>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {nextEpisode && (
              <div className="border-b border-white/5">
                <button
                  onClick={() => { onPlayNext?.(); setShowEpisodePanel(false); }}
                  className="w-full flex items-center gap-4 px-6 py-5 hover:bg-white/5 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-[#A855F7]/20 border border-[#A855F7]/30 flex items-center justify-center shrink-0">
                    <SkipForward size={16} className="text-[#A855F7]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-0.5">
                      T{nextEpisode.season} Ep {nextEpisode.episode}
                    </p>
                    <p className="text-sm font-black text-white truncate">{nextEpisode.title}</p>
                  </div>
                  <div className="ml-auto shrink-0">
                    <span className="text-[9px] bg-[#A855F7] text-white font-black px-2 py-0.5 rounded uppercase tracking-wider">Próximo</span>
                  </div>
                </button>
              </div>
            )}
            {/* Episódio atual */}
            <div className="px-6 py-5 bg-white/5">
              <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-0.5">
                Reproduzindo agora
              </p>
              <p className="text-sm font-black text-white truncate">{media.title}</p>
              {duration > 0 && (
                <div className="mt-2 h-1 bg-white/10 rounded-full">
                  <div className="h-full bg-[#A855F7] rounded-full" style={{ width: `${progressPct}%` }} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showResumeToast && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-2 rounded-full font-black text-[10px] uppercase tracking-widest shadow-2xl z-150">
          Retomando de {formatTime(savedProgress)}
        </div>
      )}

      {showSubtitleMenu && (
        <div className="absolute inset-0 z-200">
          <SubtitleManager
            tracks={subtitleTracks}
            activeTrackId={activeSubtitleId}
            style={subtitleStyle}
            onSelectTrack={selectSubtitle}
            onLoadFile={loadSubtitleFile}
            onRemoveTrack={removeSubtitleTrack}
            onUpdateStyle={updateSubtitleStyle}
            onResetStyle={resetSubtitleStyle}
            isOpen={showSubtitleMenu}
            onToggle={() => setShowSubtitleMenu(false)}
          />
        </div>
      )}

      {showCastOverlay && (
        <div className="absolute inset-0 z-200 bg-black/95 p-12 overflow-x-auto flex flex-col items-center justify-center" onClick={() => setShowCastOverlay(false)}>
          <h2 className="text-3xl font-black uppercase italic tracking-tighter text-[#A855F7] mb-12">Elenco</h2>
          <div className="flex gap-8 max-w-7xl no-scrollbar">
            {cast.map(actor => (
              <div key={actor.id} className="min-w-35 text-center space-y-4">
                <img src={getImageUrl(actor.profile_path, 'w200')} className="w-32 h-32 rounded-full object-cover border-4 border-white/10" />
                <p className="text-white font-black text-xs uppercase">{actor.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <SubtitleOverlay cue={currentCue} style={subtitleStyle} />
    </div>
  );

  return createPortal(playerContent, document.body);
};

export default Player;
