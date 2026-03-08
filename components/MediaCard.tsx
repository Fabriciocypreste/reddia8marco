import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Media } from '../types';
import { getMediaDetailsByID, getImageUrl } from '@/services/tmdb';
import { getCurrentToken } from '@/services/tmdbKeys';
import { tmdbSync } from '@/services/tmdbSync';
import { userService } from '@/services/userService';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Plus, Check, Clock, Info, Volume2, VolumeX } from 'lucide-react';
import { getMediaPoster, PLACEHOLDER_POSTER } from '@/utils/mediaUtils';
import { playNavigateSound, playSelectSound, playBackSound } from '@/utils/soundEffects';

interface MediaCardProps {
  media: Media;
  onClick: () => void;
  onPlay?: () => void;
  size?: 'sm' | 'md' | 'lg';
  colIndex?: number;
  /** Desativa expansão no hover (ex: página Lista) */
  disableHover?: boolean;
}

/**
 * MediaCard — Netflix/Apple TV Style (TV Box Remote)
 * ════════════════════════════════════════════════════
 * Retraído: Poster vertical
 * Expandido (focus D-Pad ou hover): Backdrop + Logo + 4 botões glass
 * TV Box: Enter entra no modo botões, ← → navega, Enter executa, Back sai
 */
const MediaCard: React.FC<MediaCardProps> = React.memo(({ media, onClick, onPlay, size = 'md', colIndex = 0, disableHover = false }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [backdropUrl, setBackdropUrl] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [backdropLoaded, setBackdropLoaded] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  // Library states (Supabase)
  const [inWatchlist, setInWatchlist] = useState(false);
  const [inWatchLater, setInWatchLater] = useState(false);
  const [isTogglingList, setIsTogglingList] = useState(false);
  const [isTogglingLater, setIsTogglingLater] = useState(false);
  // TV Box: modo de navegação pelos botões internos
  const [buttonMode, setButtonMode] = useState(false);
  const [activeBtn, setActiveBtn] = useState(0);
  const hoverTimeoutRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Total de botões: Assistir, Detalhes, Lista, Depois
  const TOTAL_BTNS = 4;

  // Check library status on mount
  useEffect(() => {
    const tmdbId = media.tmdb_id || media.id;
    if (tmdbId) {
      userService.checkStatus(tmdbId).then(status => {
        setInWatchlist(status.inWatchlist);
        setInWatchLater(status.inWatchLater);
      }).catch(() => { });
    }
  }, [media.tmdb_id, media.id]);

  // Toggle Watchlist
  const handleToggleWatchlist = useCallback(async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isTogglingList) return;
    const tmdbId = media.tmdb_id || media.id;
    if (!tmdbId) return;
    setIsTogglingList(true);
    setInWatchlist(prev => !prev); // optimistic
    try {
      const result = await userService.toggleLibraryItem(tmdbId, media.type === 'series' ? 'tv' : 'movie', 'watchlist');
      if (result === 'auth_required') setInWatchlist(prev => !prev);
    } catch { setInWatchlist(prev => !prev); }
    finally { setIsTogglingList(false); }
  }, [media, isTogglingList]);

  // Toggle Watch Later
  const handleToggleWatchLater = useCallback(async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isTogglingLater) return;
    const tmdbId = media.tmdb_id || media.id;
    if (!tmdbId) return;
    setIsTogglingLater(true);
    setInWatchLater(prev => !prev); // optimistic
    try {
      const result = await userService.toggleLibraryItem(tmdbId, media.type === 'series' ? 'tv' : 'movie', 'watch_later');
      if (result === 'auth_required') setInWatchLater(prev => !prev);
    } catch { setInWatchLater(prev => !prev); }
    finally { setIsTogglingLater(false); }
  }, [media, isTogglingLater]);

  // Card ativo = hover (mouse) OU focus (D-Pad controle remoto) — desativado se disableHover
  const isActive = !disableHover && (isHovered || isFocused);
  const poster = getMediaPoster(media);

  // Card sizing — Slim padrão
  const cardWidth = 160;
  const cardHeight = 240;
  const expandedWidth = Math.round(cardHeight * 16 / 9);

  // ─── Preload: Trailer + Logo + Backdrop ───────────────────────
  const preloadContent = useCallback(async () => {
    if (hasLoaded) return;
    try {
      let tmdbId = media.tmdb_id && media.tmdb_id > 0 ? media.tmdb_id : null;

      // Se não tem tmdb_id, buscar pelo título no TMDB
      if (!tmdbId && media.title) {
        const searchType = media.type === 'series' ? 'tv' : 'movie';
        const searchRes = await fetch(
          `https://api.themoviedb.org/3/search/${searchType}?query=${encodeURIComponent(media.title)}&language=pt-BR`,
          { headers: { Authorization: `Bearer ${import.meta.env.VITE_TMDB_READ_TOKEN}` } }
        );
        const searchData = await searchRes.json();
        if (searchData.results && searchData.results.length > 0) {
          tmdbId = searchData.results[0].id;
        }
      }

      if (!tmdbId) { setHasLoaded(true); return; }

      // Auto-Cura: se o ID falhar, tmdbSync corrige no banco automaticamente
      const details = await tmdbSync.getOrFixDetails(
        { ...media, tmdb_id: tmdbId },
        media.type === 'series' ? 'tv' : 'movie'
      ) || await getMediaDetailsByID(tmdbId, media.type);
      setHasLoaded(true);
      if (!details) return;

      if (details.trailer) setTrailerKey(details.trailer);
      if (details.logo) setLogoUrl(details.logo);
      if (details.backdrop) setBackdropUrl(details.backdrop);
    } catch {
      setHasLoaded(true);
    }
  }, [media.tmdb_id, media.type, media.title, hasLoaded]);

  const handleMouseEnter = useCallback(() => {
    if (disableHover) return;
    hoverTimeoutRef.current = window.setTimeout(() => {
      setIsHovered(true);
      preloadContent();
    }, 400);
  }, [preloadContent, disableHover]);

  const handleMouseLeave = useCallback(() => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsHovered(false);
    setButtonMode(false);
    setActiveBtn(0);
  }, []);

  const handleFocus = useCallback(() => {
    if (disableHover) return;
    setIsFocused(true);
    preloadContent();
  }, [preloadContent, disableHover]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    setButtonMode(false);
    setActiveBtn(0);
  }, []);

  // ─── Navegação ─────────────────────────────────────────────────
  const goToWatch = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (onPlay) { onPlay(); return; }
    // Rota /watch não existe — fallback para Details (onClick)
    onClick();
  }, [onClick, onPlay]);

  const goToDetails = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    onClick();
  }, [onClick]);

  // Executar ação do botão ativo
  const executeButton = useCallback((idx: number) => {
    playSelectSound();
    switch (idx) {
      case 0: goToWatch(); break;       // Assistir
      case 1: goToDetails(); break;     // Detalhes
      case 2: handleToggleWatchlist(); break; // Lista
      case 3: handleToggleWatchLater(); break; // Depois
    }
  }, [goToWatch, goToDetails, handleToggleWatchlist, handleToggleWatchLater]);

  // ─── Controle Remoto D-Pad ─────────────────────────────────────
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (buttonMode) {
      // Modo botões: ← → navega entre botões, Enter executa, Back sai
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          e.stopPropagation();
          playNavigateSound();
          setActiveBtn(prev => Math.max(0, prev - 1));
          break;
        case 'ArrowRight':
          e.preventDefault();
          e.stopPropagation();
          playNavigateSound();
          setActiveBtn(prev => Math.min(TOTAL_BTNS - 1, prev + 1));
          break;
        case 'ArrowUp':
        case 'ArrowDown':
          // Sai do modo botões — NÃO previne propagação para que o spatial nav mova o foco
          setButtonMode(false);
          setActiveBtn(0);
          // Não chama e.preventDefault/stopPropagation — spatial nav cuida da navegação
          return;
        case 'Enter':
          e.preventDefault();
          e.stopPropagation();
          executeButton(activeBtn);
          break;
        case 'Escape':
        case 'Backspace':
          e.preventDefault();
          e.stopPropagation();
          playBackSound();
          setButtonMode(false);
          setActiveBtn(0);
          break;
      }
    } else {
      // Modo normal: Enter abre Detalhes diretamente (UX TV Box — 1 clique = detalhes)
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        playSelectSound();
        onClick();
      }
    }
  }, [buttonMode, activeBtn, executeButton]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`relative shrink-0 outline-none ${isActive ? 'z-50' : ''}`}
      style={{
        width: isActive ? `${expandedWidth}px` : `${cardWidth}px`,
        height: `${cardHeight}px`,
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        transformOrigin: 'top left',
      }}
      tabIndex={0}
      data-nav-item
      data-nav-col={colIndex}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <motion.div
        layout
        className={`absolute top-0 left-0 h-full bg-[#0a0a0a] rounded-2xl overflow-hidden cursor-pointer
          ${isActive ? 'z-50' : ''}
          transition-all duration-300 ease-out`}
        style={{ width: isActive ? expandedWidth : cardWidth, height: cardHeight }}
        onClick={onClick}
      >
        {/* ═══ POSTER visionOS (Estado Retraído) ═══ */}
        <div className={`absolute inset-0 transition-opacity duration-500 ${(isActive && backdropLoaded) ? 'opacity-0' : 'opacity-100'}`}>
          {/* Glass frame container */}
          <div className="absolute inset-0 rounded-2xl overflow-hidden">
            <img
              src={poster}
              alt={media.title}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={(e) => {
                const el = e.currentTarget;
                if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
              }}
            />
            {/* Gradiente mínimo na base — poster totalmente visível */}
            <div className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
          </div>
          {/* Borda sutil — sem sombra/glow */}
          <div className="absolute inset-0 rounded-2xl border border-white/6 pointer-events-none" />
        </div>

        {/* Focus ring (TV) — borda quando focado pelo D-Pad */}
        {isFocused && !buttonMode && (
          <>
            {/* Anel externo pulsante */}
            <div className="absolute rounded-2xl pointer-events-none z-30"
              style={{
                inset: '-3px',
                border: '3px solid rgba(168, 85, 247, 0.9)',
                boxShadow: '0 0 0 1px rgba(168,85,247,0.4), 0 0 20px rgba(168,85,247,0.7), 0 0 40px rgba(168,85,247,0.4), 0 0 60px rgba(168,85,247,0.2)',
                borderRadius: 'inherit',
              }}
            />
            {/* Overlay de brilho interno */}
            <div className="absolute inset-0 rounded-2xl pointer-events-none z-29"
              style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.15) 0%, transparent 60%)', borderRadius: 'inherit' }}
            />
          </>
        )}

        {/* ═══ EXPANDIDO (Focus/Hover) — Estilo Cinematic ═══ */}
        <AnimatePresence>
          {isActive && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col justify-end rounded-2xl"
            >
              {/* ── FUNDO: Backdrop cinematic ── */}
              <div className="absolute inset-0 w-full h-full overflow-hidden">
                {(backdropUrl || media.backdrop) ? (
                  <img
                    src={backdropUrl || media.backdrop || ''}
                    alt={media.title}
                    onLoad={() => setBackdropLoaded(true)}
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                    }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 w-full h-full bg-black/20">
                    <img
                      src={poster}
                      alt={media.title}
                      onLoad={() => setBackdropLoaded(true)}
                      onError={(e) => {
                        const el = e.currentTarget;
                        if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                      }}
                      className="absolute inset-0 w-full h-full object-contain blur-sm opacity-60"
                    />
                  </div>
                )}
                {/* Gradiente mínimo — legibilidade do texto sem cobrir a imagem */}
                <div className="absolute inset-0 bg-linear-to-t from-black/45 via-black/10 to-transparent z-10 pointer-events-none" />
                <div className="absolute inset-0 bg-linear-to-r from-black/25 to-transparent z-10 pointer-events-none" />

                {/* Botão Mute (mouse only) */}
                {trailerKey && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                    className="absolute top-2 right-2 z-30 p-1.5 bg-black/50 border border-white/20 rounded-full text-white hover:bg-white/20 transition-colors"
                    tabIndex={-1}
                  >
                    {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                  </button>
                )}
              </div>

              {/* ── CONTEÚDO SOBREPOSTO ── */}
              <div className="relative z-30 p-3 pb-2.5 flex flex-col justify-end gap-2">
                {/* Logo / Título do filme — sempre logo quando disponível */}
                <div className="flex items-end mb-0.5">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={media.title}
                      className="max-h-8 max-w-[55%] object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  ) : (
                    <h3 className="text-[13px] font-black uppercase tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] line-clamp-1 leading-tight">
                      {media.title}
                    </h3>
                  )}
                </div>

                {/* Botões de ação — glass transparente com backdrop-blur */}
                <div className="flex items-center gap-1.5">
                  {/* ▶ ASSISTIR — glass com borda branca */}
                  <button
                    onClick={goToWatch}
                    tabIndex={-1}
                    className={`py-1.5 px-3 rounded-lg text-white font-bold uppercase tracking-wider text-[9px]
                      flex items-center gap-1.5
                      transition-all duration-200 ease-out
                      ${buttonMode && activeBtn === 0
                        ? 'border-2 border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                        : 'border border-white/60'
                      }`}
                    style={{
                      backgroundColor: buttonMode && activeBtn === 0 ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <Play size={10} fill="currentColor" /> Assistir
                  </button>

                  {/* Detalhes — glass pill */}
                  <button
                    onClick={goToDetails}
                    tabIndex={-1}
                    className={`py-1.5 px-2.5 rounded-lg text-white font-bold uppercase tracking-wider text-[9px]
                      flex items-center gap-1
                      transition-all duration-200 ease-out
                      ${buttonMode && activeBtn === 1
                        ? 'border-2 border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                        : 'border border-transparent'
                      }`}
                    style={{
                      backgroundColor: buttonMode && activeBtn === 1 ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                    }}
                    title="Detalhes"
                  >
                    <Info size={10} strokeWidth={2.5} /> Detalhes
                  </button>

                  {/* Minha Lista — glass pill (toggle) */}
                  <button
                    onClick={handleToggleWatchlist}
                    tabIndex={-1}
                    className={`py-1.5 px-2.5 rounded-lg font-bold uppercase tracking-wider text-[9px]
                      flex items-center gap-1
                      transition-all duration-200 ease-out
                      ${buttonMode && activeBtn === 2
                        ? 'border-2 border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                        : 'border border-transparent'
                      }
                      ${inWatchlist
                        ? 'text-green-400'
                        : 'text-white'
                      }`}
                    style={{
                      backgroundColor: buttonMode && activeBtn === 2
                        ? 'rgba(255,255,255,0.25)'
                        : inWatchlist ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)',
                    }}
                    title={inWatchlist ? 'Remover da Lista' : 'Minha Lista'}
                  >
                    {inWatchlist ? <Check size={10} strokeWidth={2.5} /> : <Plus size={10} strokeWidth={2.5} />}
                    {inWatchlist ? 'Na Lista' : 'Lista'}
                  </button>

                  {/* Assistir Depois — glass pill (toggle) */}
                  <button
                    onClick={handleToggleWatchLater}
                    tabIndex={-1}
                    className={`py-1.5 px-2.5 rounded-lg font-bold uppercase tracking-wider text-[9px]
                      flex items-center gap-1
                      transition-all duration-200 ease-out
                      ${buttonMode && activeBtn === 3
                        ? 'border-2 border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
                        : 'border border-transparent'
                      }
                      ${inWatchLater
                        ? 'text-blue-400'
                        : 'text-white'
                      }`}
                    style={{
                      backgroundColor: buttonMode && activeBtn === 3
                        ? 'rgba(255,255,255,0.25)'
                        : inWatchLater ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.08)',
                    }}
                    title={inWatchLater ? 'Remover' : 'Ver Depois'}
                  >
                    <Clock size={10} strokeWidth={2.5} />
                    {inWatchLater ? 'Salvo' : 'Depois'}
                  </button>
                </div>

                {/* Dica de navegação (TV Box) — aparece no modo botões */}
                {buttonMode && (
                  <div className="text-center mt-0.5">
                    <span className="text-[7px] text-white/30 font-bold uppercase tracking-[0.2em]">
                      ← → navegar · OK selecionar · VOLTAR sair
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
});

MediaCard.displayName = 'MediaCard';
export default MediaCard;
