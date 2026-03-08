import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Media } from '../types';
import { playSelectSound } from '../utils/soundEffects';
import { extractYoutubeVideoId } from '../utils/youtubeUtils';
import { logger } from '../utils/logger';
import { getMediaDetailsByID, getLogo, getTrailer, TRAILER_OVERRIDES, fetchPopularBanners, fetchMovieById } from '../services/tmdb';
import { getHomeBanners, type HomeBanner } from '../services/supabaseService';
import { Play, Info } from 'lucide-react';

interface HeroBannerProps {
  mediaType?: 'movie' | 'tv' | 'all' | 'kids';
  onPlayMedia?: (media: Media) => void;
  onSelectMedia?: (media: Media) => void;
  dbMedia?: Media[];
  onBackdropChange?: (url: string) => void;
  /** Estilo Kids: card de vidro com logo + 4 botões (Assistir, +, Relógio, Info) e trailer */
  variant?: 'default' | 'glass';
}

const POSTER_DURATION = 6000;   // 6s por poster — transição silenciosa (variant default)
const BACKDROP_DURATION = 5000;  // 5s backdrop antes do trailer (variant glass)
const TRAILER_DURATION = 15000;  // 15s trailer (variant glass)
const LOGO_CACHE_KEY = 'redx-logo-cache-v4';
const TRAILER_CACHE_KEY = 'redx-trailer-cache-v2';
const RELEASE_CACHE_KEY = 'redx-release-cache-v1';

/* TV Box safe: sem backdrop-filter (substitui visionGlass) */
const tvSafeGlass = (opacity = 0.12) => ({
  background: `rgba(255, 255, 255, ${opacity})`,
  border: '1px solid rgba(255, 255, 255, 0.12)',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
});

const normalizeText = (value?: string | null) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const extractYear = (value?: string | null): string | null => {
  if (!value) return null;
  const match = String(value).match(/\d{4}/);
  return match ? match[0] : null;
};

const RELEASE_OVERRIDES: Record<number, string> = {
  541671: '2025', // From the World of John Wick: Ballerina
};

const getReleaseLabel = (media: Media): string | null => {
  const tmdbId = Number(media.tmdb_id);
  if (Number.isFinite(tmdbId) && RELEASE_OVERRIDES[tmdbId]) {
    return RELEASE_OVERRIDES[tmdbId];
  }
  if (typeof media.year === 'number' && Number.isFinite(media.year)) {
    return String(media.year);
  }
  const inferred = extractYear(media.release_date) || extractYear(media.first_air_date);
  if (inferred) return inferred;
  if (isBailarinaMedia(media)) return RELEASE_OVERRIDES[541671];
  return null;
};

const parseReleaseYear = (value?: string | number | null): string | null => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 1900) {
    return String(Math.trunc(value));
  }
  if (typeof value === 'string') {
    const match = value.match(/\d{4}/);
    return match ? match[0] : null;
  }
  return null;
};

const parseSynopsis = (value?: string | null): string | null => {
  if (!value) return null;
  const clean = value.trim();
  return clean.length > 0 ? clean : null;
};

const isBailarinaMedia = (media?: Media | null) => {
  if (!media) return false;
  const tmdbId = Number(media.tmdb_id);
  if (tmdbId === 541671) return true; // From the World of John Wick: Ballerina
  const title = normalizeText(media.title);
  const original = normalizeText((media as any).original_title);
  return title.includes('bailarina') || title.includes('ballerina') || original.includes('bailarina') || original.includes('ballerina');
};

const useTmdbDetailsCache = () => {
  const cacheRef = React.useRef<Map<string, Promise<any>>>(new Map());
  return React.useCallback((tmdbId: number, type: 'movie' | 'series') => {
    const key = `${tmdbId}_${type}`;
    let promise = cacheRef.current.get(key);
    if (!promise) {
      promise = getMediaDetailsByID(tmdbId, type).catch(() => null);
      cacheRef.current.set(key, promise);
    }
    return promise;
  }, []);
};

const prioritizeBailarinaFirst = (items: Media[], dbMedia?: Media[]) => {
  const ballerina = items.find(isBailarinaMedia) || (dbMedia || []).find(isBailarinaMedia);
  if (!ballerina) return items;
  const otherItems = items.filter(i => !isBailarinaMedia(i));
  return [ballerina, ...otherItems];
};

const applyHomeBannerOverrides = (items: Media[], homeBanners: HomeBanner[]): Media[] => {
  if (!homeBanners.length) return items;

  const bannerByTmdbId = new Map<number, string>();
  homeBanners.forEach((banner) => {
    const tmdbId = Number(banner.tmdb_id);
    if (!Number.isFinite(tmdbId) || tmdbId <= 0) return;
    bannerByTmdbId.set(tmdbId, banner.banner_url);
  });

  if (bannerByTmdbId.size === 0) return items;

  return items.map((item) => {
    const tmdbId = Number(item.tmdb_id);
    if (!Number.isFinite(tmdbId) || tmdbId <= 0) return item;
    const bannerUrl = bannerByTmdbId.get(tmdbId);
    if (!bannerUrl) return item;
    return {
      ...item,
      banner_url: bannerUrl,
      backdrop: bannerUrl,
    };
  });
};

const reorderByHomeBannerOrder = (items: Media[], homeBanners: HomeBanner[]): Media[] => {
  if (!homeBanners.length || items.length === 0) return items;

  const itemByTmdbId = new Map<number, Media>();
  items.forEach((item) => {
    const tmdbId = Number(item.tmdb_id);
    if (!Number.isFinite(tmdbId) || tmdbId <= 0) return;
    itemByTmdbId.set(tmdbId, item);
  });

  const ordered: Media[] = [];
  const used = new Set<number>();

  homeBanners.forEach((banner) => {
    const tmdbId = Number(banner.tmdb_id);
    const found = itemByTmdbId.get(tmdbId);
    if (!found) return;
    ordered.push(found);
    used.add(tmdbId);
  });

  items.forEach((item) => {
    const tmdbId = Number(item.tmdb_id);
    if (Number.isFinite(tmdbId) && tmdbId > 0 && used.has(tmdbId)) return;
    ordered.push(item);
  });

  return ordered;
};

/**
 * HeroBanner — variant default: logo + release, clique abre detalhes.
 * variant glass: card de vidro com logo + 4 botões (igual Kids), trailer após 5s.
 */
const HeroBanner: React.FC<HeroBannerProps> = ({ mediaType = 'all', onPlayMedia, onSelectMedia, dbMedia, onBackdropChange, variant = 'default' }) => {
  const [bannerItems, setBannerItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const getCachedDetails = useTmdbDetailsCache();

  const logoCache = useRef<Map<string, string | null>>(new Map());
  const trailerCache = useRef<Map<string, string | null>>(new Map());
  const releaseCache = useRef<Map<string, string | null>>(new Map());

  useEffect(() => {
    try {
      const savedLogo = localStorage.getItem(LOGO_CACHE_KEY);
      const arrLogo = savedLogo ? JSON.parse(savedLogo) as [string, string | null][] : [];
      logoCache.current = Array.isArray(arrLogo) ? new Map(arrLogo) : new Map();
      const savedTrailers = localStorage.getItem(TRAILER_CACHE_KEY);
      const arrTrailers = savedTrailers ? JSON.parse(savedTrailers) as [string, string | null][] : [];
      if (Array.isArray(arrTrailers)) {
        arrTrailers.forEach(([k, v]) => {
          const valid = v ? (extractYoutubeVideoId(v) || v) : null;
          if (valid && extractYoutubeVideoId(valid)) trailerCache.current.set(k, valid);
        });
      }
      const savedReleases = localStorage.getItem(RELEASE_CACHE_KEY);
      const arrReleases = savedReleases ? JSON.parse(savedReleases) as [string, string | null][] : [];
      releaseCache.current = Array.isArray(arrReleases) ? new Map(arrReleases) : new Map();
    } catch { logoCache.current = new Map(); }
  }, []);

  // Banners via API TMDB — populares/bem avaliados, sempre convertidos em WebP via proxy
  // Ballerina (541671) fixo como 1º banner
  useEffect(() => {
    let cancelled = false;
    const BALLERINA_TMDB_ID = 541671;

    const load = async () => {
      setLoading(true);
      try {
        const homeBanners = mediaType === 'kids' ? [] : await getHomeBanners();
        let items: Media[] = [];

        if (mediaType === 'kids' && dbMedia && dbMedia.length > 0) {
          items = dbMedia.filter(m => m && (m.backdrop || m.poster)).slice(0, 12);
        } else {
          // Buscar populares do TMDB (já retorna com WebP via proxy)
          const tmdbType = mediaType === 'tv' ? 'tv' : mediaType === 'movie' ? 'movie' : 'all';
          items = await fetchPopularBanners(12, tmdbType);
        }

        if (cancelled) return;

        if (items.length > 0) {
          const reorderedItems = reorderByHomeBannerOrder(items, homeBanners);
          const withOverrides = applyHomeBannerOverrides(reorderedItems, homeBanners);

          // Garantir Ballerina como 1º banner (buscar da API se não estiver na lista)
          let finalItems = withOverrides;
          const hasBallerina = finalItems.some(m => Number(m.tmdb_id) === BALLERINA_TMDB_ID);
          if (!hasBallerina && mediaType !== 'kids') {
            const ballerina = await fetchMovieById(BALLERINA_TMDB_ID);
            if (ballerina && !cancelled) {
              finalItems = [ballerina, ...finalItems.slice(0, 11)];
            }
          } else {
            finalItems = prioritizeBailarinaFirst(finalItems, dbMedia);
          }

          if (cancelled) return;

          const withCachedRelease = finalItems.map((m) => {
            if (getReleaseLabel(m)) return m;
            const key = `${Number(m.tmdb_id)}_${m.type}`;
            const cachedYear = releaseCache.current.get(key);
            const yearNum = cachedYear ? Number(cachedYear) : NaN;
            if (!Number.isFinite(yearNum) || yearNum < 1900) return m;
            return { ...m, year: yearNum };
          });
          setBannerItems(withCachedRelease);
          setCurrentIndex(0);

          // Pré-carregar trailers (variant glass)
          if (variant === 'glass') {
            finalItems.forEach(m => {
              if (!m.tmdb_id || Number(m.tmdb_id) <= 0) return;
              const key = `${m.tmdb_id}_${m.type}`;
              if (trailerCache.current.has(key)) return;
              const override = TRAILER_OVERRIDES[Number(m.tmdb_id)];
              if (override) {
                trailerCache.current.set(key, override);
                return;
              }
              const raw = m.trailer_key || (m as any).trailer_url;
              const fromMedia = raw ? extractYoutubeVideoId(raw) : null;
              if (fromMedia) trailerCache.current.set(key, fromMedia);
              else {
                getCachedDetails(Number(m.tmdb_id), m.type as 'movie' | 'series').then(d => {
                  const t = d?.trailer || null;
                  const valid = t ? extractYoutubeVideoId(t) || null : null;
                  trailerCache.current.set(key, valid);
                  try { localStorage.setItem(TRAILER_CACHE_KEY, JSON.stringify(Array.from(trailerCache.current.entries()))); } catch { }
                }).catch(() => trailerCache.current.set(key, null));
              }
            });
          }

          // Buscar release/sinopse faltantes (max 3 chamadas)
          const missingReleaseItems = finalItems.filter((m) => {
            const needsRelease = !getReleaseLabel(m);
            const needsSynopsis = !parseSynopsis(m.description);
            if (!needsRelease && !needsSynopsis) return false;
            const tmdbId = Number(m.tmdb_id);
            return Number.isFinite(tmdbId) && tmdbId > 0;
          });
          const uniqueMissing = new Map<string, { tmdbId: number; type: 'movie' | 'series' }>();
          missingReleaseItems.forEach((m) => {
            const tmdbId = Number(m.tmdb_id);
            const key = `${tmdbId}_${m.type}`;
            if (!uniqueMissing.has(key)) uniqueMissing.set(key, { tmdbId, type: m.type });
          });

          if (uniqueMissing.size > 0) {
            const entries = Array.from(uniqueMissing.entries()).slice(0, 3);
            Promise.all(
              entries.map(async ([key, payload]) => {
                try {
                  const details = await getMediaDetailsByID(payload.tmdbId, payload.type);
                  return {
                    key,
                    year: parseReleaseYear(details?.year),
                    description: parseSynopsis(details?.description),
                  };
                } catch {
                  return { key, year: null, description: null };
                }
              })
            ).then((results) => {
              if (cancelled) return;
              const releaseUpdates = new Map<string, string>();
              const synopsisUpdates = new Map<string, string>();
              results.forEach(({ key, year, description }) => {
                if (year) releaseUpdates.set(key, year);
                if (description) synopsisUpdates.set(key, description);
              });
              if (releaseUpdates.size === 0 && synopsisUpdates.size === 0) return;

              releaseUpdates.forEach((year, key) => {
                releaseCache.current.set(key, year);
              });
              try {
                localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify(Array.from(releaseCache.current.entries())));
              } catch { }

              setBannerItems((prev) => prev.map((item) => {
                const key = `${Number(item.tmdb_id)}_${item.type}`;
                let nextItem = item;

                const year = releaseUpdates.get(key);
                const yearNum = year ? Number(year) : NaN;
                if (!getReleaseLabel(item) && Number.isFinite(yearNum) && yearNum >= 1900) {
                  nextItem = { ...nextItem, year: yearNum };
                }

                const synopsis = synopsisUpdates.get(key);
                if (!parseSynopsis(nextItem.description) && synopsis) {
                  nextItem = { ...nextItem, description: synopsis };
                }

                return nextItem;
              }));
            }).catch(() => { });
          }
        }
      } catch (err) {
        logger.error('[HeroBanner] Erro ao carregar banners do TMDB:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [dbMedia?.length, mediaType, variant]);

  // ⚡ PERFORMANCE: Preload imagens dos próximos banners para evitar flash branco
  useEffect(() => {
    if (!bannerItems.length) return;
    const preloadCount = Math.min(3, bannerItems.length);
    for (let i = 0; i < preloadCount; i++) {
      const item = bannerItems[i];
      const url = item.banner_url || item.backdrop || item.poster;
      if (url) {
        const img = new Image();
        img.src = url;
      }
    }
  }, [bannerItems]);

  // Transição: default 6s; glass 5s backdrop + 15s trailer
  useEffect(() => {
    if (bannerItems.length <= 0) return;
    if (variant === 'glass') {
      setShowTrailer(false);
      const trailerT = setTimeout(() => setShowTrailer(true), BACKDROP_DURATION);
      const nextT = setTimeout(() => {
        if (bannerItems.length > 1) setCurrentIndex(prev => (prev + 1) % bannerItems.length);
      }, BACKDROP_DURATION + TRAILER_DURATION);
      return () => { clearTimeout(trailerT); clearTimeout(nextT); };
    }
    const t = setTimeout(() => setCurrentIndex(prev => (prev + 1) % bannerItems.length), POSTER_DURATION);
    return () => clearTimeout(t);
  }, [currentIndex, bannerItems.length, variant]);

  // ⚡ PERFORMANCE: Preload do próximo banner quando transição ocorre
  useEffect(() => {
    if (!bannerItems.length) return;
    const nextIdx = (currentIndex + 1) % bannerItems.length;
    const next = bannerItems[nextIdx];
    const url = next?.banner_url || next?.backdrop || next?.poster;
    if (url) { const img = new Image(); img.src = url; }
  }, [currentIndex, bannerItems]);

  // Buscar logo + trailer do TMDB para o item atual
  useEffect(() => {
    const movie = bannerItems[currentIndex];
    if (!movie) { setLogoUrl(null); setTrailerKey(null); return; }

    const cacheKey = `${movie.tmdb_id}_${movie.type}`;

    if (movie.logo_url) setLogoUrl(movie.logo_url);
    else if (logoCache.current.has(cacheKey)) setLogoUrl(logoCache.current.get(cacheKey) || null);
    else setLogoUrl(null);

    // Trailer: override > media > cache > TMDB (sempre ID válido via extractYoutubeVideoId)
    const override = movie.tmdb_id ? TRAILER_OVERRIDES[Number(movie.tmdb_id)] : undefined;
    const rawKey = override || movie.trailer_key || (movie as any).trailer_url;
    const fromMedia = rawKey ? extractYoutubeVideoId(rawKey) : null;
    if (fromMedia) setTrailerKey(fromMedia);
    else if (trailerCache.current.has(cacheKey)) {
      const cached = trailerCache.current.get(cacheKey);
      const validCached = cached ? extractYoutubeVideoId(cached) || null : null;
      setTrailerKey(validCached);
    } else setTrailerKey(null);

    const needsLogo = !movie.logo_url && !logoCache.current.has(cacheKey);
    const needsTrailer = variant === 'glass' && !override && !fromMedia && !trailerCache.current.has(cacheKey);

  if ((needsLogo || needsTrailer) && movie.tmdb_id && Number(movie.tmdb_id) > 0) {
    const tmdbId = Number(movie.tmdb_id);
    const mType = movie.type as 'movie' | 'series';
    getCachedDetails(tmdbId, mType).then(async details => {
        if (!details) return;
        if (needsLogo) {
          let logo = details.logo || null;
          if (!logo) logo = (await getLogo(tmdbId, mType)) || null;
          logoCache.current.set(cacheKey, logo);
          setLogoUrl(prev => prev || logo);
          try { localStorage.setItem(LOGO_CACHE_KEY, JSON.stringify(Array.from(logoCache.current.entries()))); } catch { }
        }
        if (needsTrailer) {
          const trailer = details.trailer || (await getTrailer(tmdbId, mType)) || null;
          const validId = trailer ? extractYoutubeVideoId(trailer) || null : null;
          trailerCache.current.set(cacheKey, validId);
          setTrailerKey(prev => prev || validId);
          try { localStorage.setItem(TRAILER_CACHE_KEY, JSON.stringify(Array.from(trailerCache.current.entries()))); } catch { }
        }
      }).catch(() => {
        if (needsLogo) logoCache.current.set(cacheKey, null);
        if (needsTrailer) trailerCache.current.set(cacheKey, null);
      });
    }
  }, [currentIndex, bannerItems, variant]);

  useEffect(() => {
    const movie = bannerItems[currentIndex];
    const url = movie?.backdrop || movie?.poster || '';
    if (url && onBackdropChange) onBackdropChange(url);
  }, [bannerItems, currentIndex, onBackdropChange]);

  if (loading || bannerItems.length === 0) {
    return (
      <div className="h-[calc(85vh+1cm)] bg-[#080808] animate-pulse flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#a855f7] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const movie = bannerItems[currentIndex];
  const backdropUrl = movie.banner_url || movie.backdrop || movie.poster || '';
  const releaseLabel = getReleaseLabel(movie) || releaseCache.current.get(`${Number(movie.tmdb_id)}_${movie.type}`) || null;

  const handleClick = () => {
    playSelectSound();
    if (onSelectMedia) onSelectMedia(movie);
    else if (onPlayMedia) onPlayMedia(movie);
  };

  const indicatorDuration = variant === 'glass' ? (BACKDROP_DURATION + TRAILER_DURATION) / 1000 : POSTER_DURATION / 1000;

  return (
    <div className="absolute top-0 left-0 right-0 w-full h-full overflow-hidden z-0">
      {/* Banner responsivo: preenche tela inteira, adaptável a TVBox (16:9) e mobile */}
      <div className="relative h-full w-full overflow-hidden bg-black group" style={{ minHeight: '100%' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={`banner-${movie.id}-${currentIndex}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: variant === 'glass' ? 0.8 : 0.5, ease: 'easeInOut' }}
            className={`absolute inset-0 ${variant === 'default' ? 'cursor-pointer' : ''}`}
            onClick={variant === 'default' ? handleClick : undefined}
            onKeyDown={variant === 'default' ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } } : undefined}
            role={variant === 'default' ? 'button' : undefined}
            tabIndex={variant === 'default' ? 0 : undefined}
            aria-label={variant === 'default' ? `Ver detalhes de ${movie.title}` : undefined}
            data-nav-item={variant === 'default' ? true : undefined}
            data-nav-col={variant === 'default' ? 0 : undefined}
          >
            {/* Imagem de fundo */}
            <div className="absolute inset-0 w-full h-full">
              <img
                src={backdropUrl}
                alt={movie.title}
                className="w-full h-full object-cover"
                style={{
                  objectPosition: isBailarinaMedia(movie)
                    ? 'center calc(15% + 0.5cm)'
                    : 'center calc(50% + 0.5cm)',
                }}
                loading={currentIndex === 0 ? 'eager' : 'lazy'}
              />
            </div>

            {/* Trailer — preenche o banner total, responsivo (sem centralização) */}
            {variant === 'glass' && showTrailer && trailerKey && extractYoutubeVideoId(trailerKey) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.2 }}
                className="absolute inset-0 z-10 overflow-hidden"
              >
                <iframe
                  title={`Trailer ${movie.title}`}
                  className="absolute inset-0 w-full h-full border-0 pointer-events-none"
                  style={{
                    width: '100vw',
                    height: '56.25vw', /* 16:9 */
                    minHeight: '100%',
                    minWidth: '177.78vh', /* 16:9 inverso */
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                  }}
                  src={`https://www.youtube.com/embed/${extractYoutubeVideoId(trailerKey)!}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${extractYoutubeVideoId(trailerKey)!}&modestbranding=1&iv_load_policy=3&disablekb=1`}
                  frameBorder="0"
                  allow="autoplay; encrypted-media"
                />
                <div className="absolute inset-0 bg-black/30" />
              </motion.div>
            )}

            {/* Gradientes laterais e superiores */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-20" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-20" />
            {/* Efeito esfumaçado canto esquerdo — paleta REDx (#0B0618, #140A2E, #2A1158, #4C1D95, #6D28D9) por trás da logo e botões */}
            <div
              className="absolute inset-0 w-[55%] h-full z-20 pointer-events-none"
              style={{
                background: 'radial-gradient(ellipse 140% 180% at 0% 85%, rgba(109,40,217,0.55) 0%, rgba(77,29,149,0.4) 20%, rgba(42,17,88,0.28) 40%, rgba(20,10,46,0.15) 60%, rgba(11,6,24,0.08) 75%, transparent 95%)',
              }}
            />
            {/* Efeito esfumaçado na borda inferior — transição suave para o background (#090912) */}
            <div
              className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none"
              style={{
                height: '50%',
                background: 'linear-gradient(to top, rgba(9,9,18,0.98) 0%, rgba(9,9,18,0.75) 25%, rgba(9,9,18,0.4) 50%, transparent 100%)',
              }}
            />

            {variant === 'glass' ? (
              /* Card de vidro — centralizado no banner */
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 left-0 z-30 flex items-center pl-12 pr-6"
              >
                <div className="w-[320px] max-w-[82vw]">
                  <div
                    className="rounded-2xl border border-white/[0.12] p-4 flex flex-col items-center gap-2 min-h-[176px]"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
                    }}
                  >
                    {/* 1. Logo no topo */}
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.2, duration: 0.7 }}
                      className="flex flex-col items-center w-full"
                    >
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt={movie.title}
                          className="max-h-[40px] max-w-[222px] w-auto object-contain object-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]"
                        />
                      ) : (
                        <h2 className="text-sm font-black text-white drop-shadow-2xl leading-tight tracking-wide uppercase text-center">
                          {movie.title}
                        </h2>
                      )}
                    </motion.div>
                    {/* 2. Release / sinopse embaixo da logo — metade do tamanho */}
                    <p className="text-[8px] text-white/70 uppercase tracking-[0.18em] text-center w-full">
                      {releaseLabel || '--'}
                    </p>
                    <p className="text-[8px] text-white/85 leading-snug line-clamp-3 text-center w-full">
                      {movie.description || 'Sem sinopse.'}
                    </p>
                    {/* 3. Botões embaixo — mesma altura e largura */}
                    <motion.div
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                      className="grid grid-cols-2 gap-1.5 w-full"
                    >
                      <button
                        tabIndex={0}
                        data-nav-item
                        data-nav-col={0}
                        className="flex items-center justify-center gap-1.5 h-8 rounded-lg font-bold text-xs text-white
                        hover:bg-white/[0.18] hover:scale-[1.02] active:scale-95
                        transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-white/35
                        bg-white/[0.14] border border-white/[0.18]"
                        style={{
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 2px 12px rgba(0,0,0,0.15)',
                        }}
                        onClick={() => { playSelectSound(); onPlayMedia ? onPlayMedia(movie) : onSelectMedia(movie); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); onPlayMedia ? onPlayMedia(movie) : onSelectMedia(movie); } }}
                      >
                        <Play size={12} fill="currentColor" /> Assistir
                      </button>
                      <button
                        tabIndex={0}
                        data-nav-item
                        data-nav-col={1}
                        className="flex items-center justify-center gap-1.5 h-8 rounded-lg font-bold text-xs
                        bg-white/[0.12] border border-white/[0.2] text-white
                        hover:bg-white/[0.2] hover:scale-[1.02] active:scale-95
                        transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                        onClick={() => { playSelectSound(); onSelectMedia(movie); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); onSelectMedia(movie); } }}
                      >
                        <Info size={12} strokeWidth={2} /> Detalhes
                      </button>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* Logo + Release — variant default */
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-12 left-12 z-20 flex flex-col gap-2 max-w-[280px]"
              >
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={movie.title}
                    className="max-h-[48px] max-w-[220px] w-auto object-contain drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]"
                  />
                ) : (
                  <h2 className="text-2xl font-black text-white drop-shadow-2xl leading-tight tracking-wide uppercase">
                    {movie.title}
                  </h2>
                )}
                <p className="text-[10px] font-black tracking-[0.18em] uppercase text-white/70">
                  {releaseLabel || '--'}
                </p>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Indicadores */}
        <div className="absolute bottom-6 right-12 flex gap-2 z-30">
          {bannerItems.map((_, idx) => (
            <button
              key={idx}
              onClick={() => { if (variant === 'glass') setShowTrailer(false); setCurrentIndex(idx); }}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1 rounded-full transition-all duration-500 cursor-pointer ${idx === currentIndex ? 'w-8 bg-white' : 'w-1.5 bg-white/30'}`}
            >
              {idx === currentIndex && (
                <div
                  className="h-full rounded-full bg-[#E50914]"
                  style={{ animation: `banner-progress ${indicatorDuration}s linear forwards` }}
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
