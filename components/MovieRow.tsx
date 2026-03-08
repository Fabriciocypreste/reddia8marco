import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Media } from '../types';
import { deduplicateMedia, getMediaPoster, getMediaBackdrop, PLACEHOLDER_POSTER } from '../utils/mediaUtils';
import { playSelectSound } from '../utils/soundEffects';
import { getTrailer } from '../services/tmdb';
import styles from './MovieRow.module.css';

interface MovieRowProps {
  title: string;
  items: Media[];
  onSelect: (media: Media) => void;
  onPlay?: (media: Media) => void;
  showProgress?: boolean;
  rowIndex?: number;
}

const CARD_HEIGHT = 250;
const CARD_WIDTH = 167;
const SLOT_EXPANDED_HEIGHT = CARD_HEIGHT;
const SLOT_EXPANDED_WIDTH = Math.round((SLOT_EXPANDED_HEIGHT * 16) / 9);
const SLOT_COLLAPSED_WIDTH = CARD_WIDTH;

const MovieRow: React.FC<MovieRowProps> = React.memo(({
  title,
  items,
  onSelect,
  onPlay,
  rowIndex = 0,
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLButtonElement>(null);

  const validItems = useMemo(() => deduplicateMedia(items), [items]);
  const [hoveredMovie, setHoveredMovie] = useState<Media | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const firstMovie = validItems[0] ?? null;
  const isSlotExpanded = isFocused || (hoveredMovie !== null);
  const currentSlotMovie = isSlotExpanded ? validItems[activeIndex] : firstMovie;

  const rowMovies = useMemo(() => {
    if (validItems.length <= 1) return [];
    const result: Media[] = [];
    for (let i = 1; i < validItems.length; i++) {
      result.push(validItems[(activeIndex + i) % validItems.length]);
    }
    return result;
  }, [validItems, activeIndex]);
  const renderedItems = rowMovies;

  const slotWidth = currentSlotMovie ? (isSlotExpanded ? SLOT_EXPANDED_WIDTH : SLOT_COLLAPSED_WIDTH) : 0;
  const slotHeight = isSlotExpanded ? SLOT_EXPANDED_HEIGHT : CARD_HEIGHT;

  const featuredBackdrop = currentSlotMovie ? getMediaBackdrop(currentSlotMovie) : '';
  const featuredLogo = currentSlotMovie?.logo_url || null;

  // ═══ TRAILER AUTO-PLAY (3s delay) ═══
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const trailerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trailerFetchRef = useRef<number>(0);

  // Buscar trailer quando o slot expande ou muda de filme
  useEffect(() => {
    const fetchId = ++trailerFetchRef.current;
    setTrailerKey(null);
    setShowTrailer(false);
    if (trailerTimerRef.current) { clearTimeout(trailerTimerRef.current); trailerTimerRef.current = null; }

    if (!isSlotExpanded || !currentSlotMovie) return;
    const tmdbId = currentSlotMovie.tmdb_id;
    if (!tmdbId) return;

    getTrailer(tmdbId, currentSlotMovie.type).then(key => {
      if (fetchId !== trailerFetchRef.current) return; // stale
      if (!key) return;
      setTrailerKey(key);
      trailerTimerRef.current = setTimeout(() => {
        if (fetchId === trailerFetchRef.current) setShowTrailer(true);
      }, 3000);
    }).catch(() => {});

    return () => {
      if (trailerTimerRef.current) { clearTimeout(trailerTimerRef.current); trailerTimerRef.current = null; }
    };
  }, [isSlotExpanded, currentSlotMovie]);

  // Limpar trailer quando slot fecha
  useEffect(() => {
    if (!isSlotExpanded) {
      setShowTrailer(false);
      setTrailerKey(null);
      if (trailerTimerRef.current) { clearTimeout(trailerTimerRef.current); trailerTimerRef.current = null; }
    }
  }, [isSlotExpanded]);

  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const handleCardEnter = useCallback((indexInRow: number) => {
    const absoluteIndex = (activeIndex + 1 + indexInRow) % validItems.length;
    setActiveIndex(absoluteIndex);
    setHoveredMovie(validItems[absoluteIndex]);
  }, [activeIndex, validItems]);

  const handleCardClick = useCallback((media: Media) => {
    playSelectSound();
    onSelect(media);
  }, [onSelect]);

  const handleSlotKeyDown = useCallback((event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      const nextIdx = (activeIndex + 1) % validItems.length;
      setActiveIndex(nextIdx);
      setHoveredMovie(validItems[nextIdx]);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      const prevIdx = (activeIndex - 1 + validItems.length) % validItems.length;
      setActiveIndex(prevIdx);
      setHoveredMovie(validItems[prevIdx]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (currentSlotMovie) handleCardClick(currentSlotMovie);
    }
  }, [activeIndex, validItems, currentSlotMovie, handleCardClick]);

  if (!currentSlotMovie) return null;

  return (
    <section
      ref={sectionRef}
      data-nav-row={rowIndex}
      className={styles.rowSection}
      onMouseLeave={() => {
        setHoveredMovie(null);
        if (!isFocused) setActiveIndex(0);
      }}
    >
      <h2 className={styles.rowTitle}>
        {title}
        <div className={styles.rowTitleLine} />
      </h2>

      <div
        className={styles.rowShell}
        style={{
          ['--movie-row-card-width' as string]: `${CARD_WIDTH}px`,
          ['--movie-row-card-height' as string]: `${CARD_HEIGHT}px`,
          ['--movie-row-slot-height' as string]: `${slotHeight}px`,
        }}
      >
        <button
          ref={slotRef}
          type="button"
          data-nav-item
          data-nav-col={0}
          data-nav-internal="true"
          className={`${styles.highlightSlot} ${isSlotExpanded ? styles.highlightSlotOpen : ''}`}
          style={{
            width: `${slotWidth}px`,
            minWidth: `${slotWidth}px`,
            maxWidth: `${slotWidth}px`,
            flexShrink: 0,
            zIndex: 10,
          }}
          onClick={() => handleCardClick(currentSlotMovie)}
          onFocus={() => {
            setIsFocused(true);
            setHoveredMovie(validItems[activeIndex]);
          }}
          onBlur={() => {
            setIsFocused(false);
            setHoveredMovie(null);
          }}
          onKeyDown={handleSlotKeyDown}
        >
          {isSlotExpanded ? (
            <article className={styles.horizontalCard}>
              {showTrailer && trailerKey ? (
                <div className={styles.trailerWrap}>
                  <iframe
                    className={styles.trailerIframe}
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerKey)}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&disablekb=1&fs=0&loop=1&playlist=${encodeURIComponent(trailerKey)}`}
                    allow="autoplay; encrypted-media"
                    title="Trailer"
                  />
                </div>
              ) : (
                <img
                  src={featuredBackdrop || PLACEHOLDER_POSTER}
                  alt={currentSlotMovie.title}
                  loading="lazy"
                  decoding="async"
                  className={styles.horizontalImage}
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                  }}
                />
              )}
              <div className={styles.horizontalOverlay} />
              {featuredLogo ? (
                <img
                  src={featuredLogo}
                  alt={currentSlotMovie.title}
                  className={styles.horizontalLogo}
                  loading="lazy"
                />
              ) : (
                <div className="absolute left-4 bottom-4 z-10">
                  <span className="text-xl font-bold text-white drop-shadow-lg">{currentSlotMovie.title}</span>
                </div>
              )}
            </article>
          ) : (
            <article className={styles.verticalFeaturedCard}>
              <img
                src={getMediaPoster(firstMovie)}
                alt={firstMovie.title}
                loading="lazy"
                decoding="async"
                className={styles.verticalFeaturedImage}
                onError={(e) => {
                  const el = e.currentTarget;
                  if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                }}
              />
            </article>
          )}
        </button>

        <div className={styles.trackWrapper}>
          <div ref={rowRef} data-nav-scroll className={styles.rowTrack}>
            {isVisible ? renderedItems.map((media, idx) => (
              <div key={`${media.id}-${idx}`} className={styles.cardWrap}>
                <button
                  type="button"
                  className={styles.card}
                  data-nav-item
                  data-nav-col={idx + 1}
                  onMouseEnter={() => handleCardEnter(idx)}
                  onClick={() => handleCardClick(media)}
                  onFocus={() => handleCardEnter(idx)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleCardClick(media);
                    }
                  }}
                >
                  <img
                    src={getMediaPoster(media)}
                    alt={media.title}
                    loading="lazy"
                    decoding="async"
                    className={styles.cardImage}
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (el.src !== PLACEHOLDER_POSTER) el.src = PLACEHOLDER_POSTER;
                    }}
                  />
                  <div className={styles.cardGradient} />
                </button>
              </div>
            )) : (
              <div className={styles.placeholder} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

MovieRow.displayName = 'MovieRow';
export default MovieRow;
