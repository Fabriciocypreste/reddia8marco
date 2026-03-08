import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Media } from '../types';
import { playSelectSound } from '../utils/soundEffects';
import { extractYoutubeVideoId } from '../utils/youtubeUtils';
import { logger } from '../utils/logger';
import { getMediaDetailsByID, fetchPopularBanners, getLogo } from '../services/tmdb';
import { getHomeBanners, type HomeBanner } from '../services/supabaseService';
import { PLACEHOLDER_POSTER } from '../utils/mediaUtils';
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

const POSTER_DURATION = 4000;   // 4s poster antes do trailer
const TRAILER_DURATION = 10000; // 10s trailer (total 15s por item)
const LOGO_CACHE_KEY = 'redx-logo-cache-v4';

/** Banners locais por página: public/bannert — JPG = fundo, PNG = logo */
const LOCAL_BANNERS_HOME: Media[] = [
  {
    id: 'local-banner-1',
    title: 'Beast Games',
    type: 'series',
    tmdb_id: 505642,
    year: 2025,
    banner_url: '/bannert/beastgames.jpg',
    backdrop: '/bannert/beastgames.jpg',
    logo_url: '/bannert/beastgame-kigi.png',
    trailer_key: 'RUaoJQ4ZfLY',
    description: 'Após uma primeira temporada recordista, Beast Games está de volta! Com um prêmio de US$ 5 milhões que pode mudar vidas, MrBeast reúne 100 das pessoas mais fortes e 100 das mais inteligentes do mundo',
  },
];
const LOCAL_BANNERS_SERIES: Media[] = [
  {
    id: 'local-banner-series-1',
    title: 'Star Trek: Discovery',
    type: 'series',
    tmdb_id: 67198,
    year: 2017,
    banner_url: '/bannert/Star_Trek_Discovery_004.jpg',
    backdrop: '/bannert/Star_Trek_Discovery_004.jpg',
    logo_url: '/bannert/Star_Trek_Discovery_005-serie.png',
    description: 'Uma década antes de Kirk, Spock e a Enterprise, a USS Discovery descobre novos mundos e civilizações.',
  },
];
const LOCAL_BANNERS_MOVIES: Media[] = [
  {
    id: 'local-banner-movies-1',
    title: 'Tulsa King',
    type: 'series',
    tmdb_id: 103362,
    year: 2022,
    banner_url: '/bannert/Tulsa_King_004.jpg',
    backdrop: '/bannert/Tulsa_King_004.jpg',
    logo_url: '/bannert/Tulsa_King_005.png',
    description: 'Um mafioso de Nova York é libertado da prisão após 25 anos e enviado para Tulsa, Oklahoma.',
  },
];
const getLocalBanners = (mediaType: string): Media[] => {
  if (mediaType === 'tv') return LOCAL_BANNERS_SERIES;
  if (mediaType === 'movie') return LOCAL_BANNERS_MOVIES;
  return LOCAL_BANNERS_HOME;
};
const TRAILER_CACHE_KEY = 'redx-trailer-cache-v2';
const RELEASE_CACHE_KEY = 'redx-release-cache-v1';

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
  const [logoError, setLogoError] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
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

  // Banners: Kids = dbMedia (catálogo). Home/Filmes/Séries = TMDB fetchPopularBanners + Beast Games primeiro.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const homeBanners = mediaType === 'kids' ? [] : await getHomeBanners();
        let items: Media[] = [];

        if (mediaType === 'kids') {
          // Kids: APENAS dbMedia (catálogo do banco)
          if (dbMedia && dbMedia.length > 0) {
            items = dbMedia.filter(m => m && (m.backdrop || m.poster || m.banner_url)).slice(0, 12);
          }
        } else {
          // Home/Filmes/Séries: TMDB populares
          const tmdbType = mediaType === 'tv' ? 'tv' : mediaType === 'movie' ? 'movie' : 'all';
          items = await fetchPopularBanners(12, tmdbType);
        }

        if (cancelled) return;

        // Para não-Kids: banner local da página primeiro, depois TMDB
        const localBanners = getLocalBanners(mediaType);
        const withLocal = mediaType === 'kids' ? items : [...localBanners, ...items];

        if (withLocal.length > 0) {
          const reorderedItems = reorderByHomeBannerOrder(withLocal, homeBanners);
          const withOverrides = applyHomeBannerOverrides(reorderedItems, homeBanners);
          const finalItems = withOverrides;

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
          /* Pre-carregamento de trailers desativado */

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
            }).catch((err) => logger.warn('[HeroBanner] Falha ao carregar sinopse:', err));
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
  }, [dbMedia, mediaType, variant]);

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

  // Rotação: poster 5s → trailer 10s → próximo (15s total)
  useEffect(() => {
    if (bannerItems.length <= 0) return;
    setShowTrailer(false);
    const trailerT = setTimeout(() => setShowTrailer(true), POSTER_DURATION);
    const nextT = setTimeout(() => {
      if (bannerItems.length > 1) setCurrentIndex(prev => (prev + 1) % bannerItems.length);
    }, POSTER_DURATION + TRAILER_DURATION);
    return () => { clearTimeout(trailerT); clearTimeout(nextT); };
  }, [currentIndex, bannerItems.length]);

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
    if (!movie) { setLogoUrl(null); setTrailerKey(null); setLogoError(false); return; }

    const cacheKey = `${movie.tmdb_id}_${movie.type}`;
    setLogoError(false);

    if (movie.logo_url) setLogoUrl(movie.logo_url);
    else if (logoCache.current.has(cacheKey)) setLogoUrl(logoCache.current.get(cacheKey) || null);
    else setLogoUrl(null);

    const ytKey = extractYoutubeVideoId(movie.trailer_key || '') || movie.trailer_key;
    const imdbUrl = movie.trailer_url?.startsWith('http') && movie.trailer_url?.includes('imdb') ? movie.trailer_url : null;
    const key = imdbUrl || ytKey || trailerCache.current.get(cacheKey) || null;
    if (key) setTrailerKey(key);
    else setTrailerKey(null);

    const needsLogo = !movie.logo_url && !logoCache.current.has(cacheKey);
    const needsTrailer = !key && !trailerCache.current.has(cacheKey) && !imdbUrl;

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
        if (needsTrailer && details.trailer) {
          const tk = extractYoutubeVideoId(details.trailer) || details.trailer;
          trailerCache.current.set(cacheKey, tk);
          setTrailerKey(prev => prev || tk);
          try { localStorage.setItem(TRAILER_CACHE_KEY, JSON.stringify(Array.from(trailerCache.current.entries()))); } catch { }
        }
      }).catch(() => {
        if (needsLogo) logoCache.current.set(cacheKey, null);
      });
    }
  }, [currentIndex, bannerItems]);

  useEffect(() => {
    const movie = bannerItems[currentIndex];
    const url = movie?.backdrop || movie?.poster || '';
    if (url && onBackdropChange) onBackdropChange(url);
  }, [bannerItems, currentIndex, onBackdropChange]);

  if (loading || bannerItems.length === 0) {
    const isTVBox = typeof document !== 'undefined' && document.documentElement.classList.contains('tv-box-mode');
    return (
      <div className={`h-[calc(85vh+1cm)] bg-[#080808] flex items-center justify-center ${isTVBox ? '' : 'animate-pulse'}`} data-hero-banner>
        {isTVBox ? (
          <div className="w-full h-full max-w-[1920px] bg-white/5 rounded-lg" aria-hidden="true" />
        ) : (
          <div className="w-12 h-12 border-4 border-[#a855f7] border-t-transparent rounded-full animate-spin" />
        )}
      </div>
    );
  }

  const movie = bannerItems[currentIndex];
  const isBallerina = isBailarinaMedia(movie);
  // Backdrop (imagem de fundo horizontal) — nunca poster vertical
  const rawBackdrop = movie.banner_url || movie.backdrop || '';
  const backdropUrl = isBallerina && rawBackdrop.includes('image.tmdb.org') && !rawBackdrop.includes('/original/')
    ? rawBackdrop.replace(/\/w\d+\//, '/original/')
    : rawBackdrop;
  const imageUrl = backdropUrl;
  const releaseLabel = getReleaseLabel(movie) || releaseCache.current.get(`${Number(movie.tmdb_id)}_${movie.type}`) || null;

  const handleClick = () => {
    playSelectSound();
    if (onSelectMedia) onSelectMedia(movie);
    else if (onPlayMedia) onPlayMedia(movie);
  };

  /* const indicatorDuration = variant === 'glass' ? (BACKDROP_DURATION + TRAILER_DURATION) / 1000 : POSTER_DURATION / 1000; */

  const isTVBox = typeof document !== 'undefined' && document.documentElement.classList.contains('tv-box-mode');
  const transitionDuration = isTVBox ? 0.25 : (variant === 'glass' ? 0.8 : 0.5);

  return (
    <div className="absolute top-0 left-0 right-0 w-full h-full overflow-hidden z-0" data-hero-banner>
      {/* Banner responsivo: preenche tela inteira, adaptável a TVBox (16:9) e mobile */}
      <div className="relative h-full w-full overflow-hidden group" style={{ minHeight: '100%' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={`banner-${movie.id}-${currentIndex}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: transitionDuration, ease: 'easeInOut' }}
            className={`absolute inset-0 ${variant === 'default' ? 'cursor-pointer' : ''}`}
            onClick={variant === 'default' ? handleClick : undefined}
            onKeyDown={variant === 'default' ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } } : undefined}
            role={variant === 'default' ? 'button' : undefined}
            tabIndex={variant === 'default' ? 0 : undefined}
            aria-label={variant === 'default' ? `Ver detalhes de ${movie.title}` : undefined}
            data-nav-item={variant === 'default' ? true : undefined}
            data-nav-col={variant === 'default' ? 0 : undefined}
          >
            {/* Poster/backdrop — primeiros 5s */}
            <div className={`absolute inset-0 w-full h-full transition-opacity duration-700 overflow-hidden ${showTrailer && trailerKey ? 'opacity-0' : 'opacity-100'}`}>
              <img
                src={imageUrl || PLACEHOLDER_POSTER}
                alt={movie.title}
                className="w-full h-full object-cover"
                style={{
                  objectPosition: isBailarinaMedia(movie)
                    ? 'center calc(15% + 0.5cm)'
                    : 'center center',
                }}
                loading={currentIndex === 0 ? 'eager' : 'lazy'}
                onError={(e) => {
                  const el = e.currentTarget;
                  if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                }}
              />
            </div>

            {/* Trailer — após 5s, por 10s (YouTube ou IMDb) */}
            {showTrailer && trailerKey && (
              <div className="absolute inset-0 z-[5] overflow-hidden">
                <iframe
                  title={`Trailer de ${movie.title}`}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-auto h-auto aspect-video object-cover pointer-events-none scale-[1.3]"
                  src={trailerKey.startsWith('http') ? trailerKey : `https://www.youtube.com/embed/${extractYoutubeVideoId(trailerKey)}?autoplay=1&mute=1&controls=0&loop=1&playlist=${extractYoutubeVideoId(trailerKey)}&start=4&modestbranding=1&rel=0`}
                  frameBorder="0"
                  allow="autoplay; encrypted-media"
                />
              </div>
            )}

            {/* Gradientes sutis — legibilidade sem cobrir o banner */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-black/10 to-transparent z-20 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/8 to-transparent z-20 pointer-events-none" />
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
                height: '45%',
                background: 'linear-gradient(to top, rgba(9,9,18,0.35) 0%, rgba(9,9,18,0.15) 30%, transparent 70%)',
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
                <div className="w-[304px] max-w-[66vw]">
                  <div
                    className="rounded-[2rem] p-5 flex flex-col gap-2.5 min-h-[176px]"
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    }}
                  >
                    {/* 1. Logo no topo */}
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.2, duration: 0.7 }}
                      className="flex flex-col items-start w-full"
                    >
                      {logoUrl && !logoError ? (
                        <img
                          src={logoUrl}
                          alt={movie.title}
                          className="max-h-[45px] max-w-[208px] w-auto object-contain object-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]"
                          onError={() => setLogoError(true)}
                        />
                      ) : (
                        <h2 className="text-xl font-black text-white drop-shadow-2xl leading-tight tracking-wide uppercase">
                          {movie.title}
                        </h2>
                      )}
                    </motion.div>
                    {/* 2. Sinopse — texto legível */}
                    <p className="text-[10px] text-white/80 leading-relaxed line-clamp-3 w-full">
                      {movie.description || 'Sem sinopse.'}
                    </p>
                    {/* 3. Botões — Assistir (ROXO sólido) + Detalhes (outline) — igual screenshot */}
                    <motion.div
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                      className="flex gap-3 w-full mt-1"
                    >
                      <button
                        tabIndex={0}
                        data-nav-item
                        data-nav-col={0}
                        className="flex items-center justify-center gap-2 h-10 px-6 rounded-full font-bold text-sm text-white
                        hover:brightness-110 hover:scale-[1.03] active:scale-95
                        transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-purple-400/50"
                        style={{
                          background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 50%, #5B21B6 100%)',
                          boxShadow: '0 4px 20px rgba(124,58,237,0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
                        }}
                        onClick={() => { playSelectSound(); if (onPlayMedia) onPlayMedia(movie); else if (onSelectMedia) onSelectMedia(movie); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); if (onPlayMedia) onPlayMedia(movie); else if (onSelectMedia) onSelectMedia(movie); } }}
                      >
                        <Play size={14} fill="currentColor" /> Assistir
                      </button>
                      <button
                        tabIndex={0}
                        data-nav-item
                        data-nav-col={1}
                        className="flex items-center justify-center gap-2 h-10 px-6 rounded-full font-bold text-sm
                        text-white/90 border border-white/25
                        hover:bg-white/[0.12] hover:scale-[1.03] active:scale-95
                        transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                        style={{
                          background: 'rgba(255,255,255,0.08)',
                          boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
                        }}
                        onClick={() => { playSelectSound(); if (onSelectMedia) onSelectMedia(movie); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); playSelectSound(); if (onSelectMedia) onSelectMedia(movie); } }}
                      >
                        <Info size={14} strokeWidth={2} /> Detalhes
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
                {logoUrl && !logoError ? (
                  <img
                    src={logoUrl}
                    alt={movie.title}
                    className="max-h-[48px] max-w-[220px] w-auto object-contain drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]"
                    onError={() => setLogoError(true)}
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


      </div>
    </div>
  );
};

export default HeroBanner;
