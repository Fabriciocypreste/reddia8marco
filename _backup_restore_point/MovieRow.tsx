import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Media } from '../types';
import { deduplicateMedia, getMediaPoster, PLACEHOLDER_POSTER } from '../utils/mediaUtils';
import { playSelectSound } from '../utils/soundEffects';
import styles from './MovieRow.module.css';

interface MovieRowProps {
  title: string;
  items: Media[];
  onSelect: (media: Media) => void;
  onPlay?: (media: Media) => void;
  showProgress?: boolean;
  rowIndex?: number;
}

const INITIAL_SLICE = 12;
const SLICE_INCREMENT = 12;
const CARD_HEIGHT = 250;
const CARD_WIDTH = 167; // Proporção 2:3 real
const SLOT_EXPANDED_WIDTH = 400;
const SLOT_EXPANDED_HEIGHT = Math.round((SLOT_EXPANDED_WIDTH * 9) / 16); // 16:9 real
const SLOT_COLLAPSED_WIDTH = CARD_WIDTH;

const MovieRow: React.FC<MovieRowProps> = React.memo(({
  title,
  items,
  onSelect,
  showProgress,
  rowIndex = 0,
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLButtonElement>(null);

  const [hoveredMovie, setHoveredMovie] = useState<Media | null>(null);
  const [isVisible, setIsVisible] = useState(rowIndex <= 3);
  const [visibleCount, setVisibleCount] = useState(INITIAL_SLICE);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  const validItems = useMemo(() => {
    const deduped = deduplicateMedia(items);
    return deduped.filter((m) => {
      const poster = getMediaPoster(m);
      return poster !== PLACEHOLDER_POSTER || !!m.backdrop;
    });
  }, [items]);

  const firstMovie = validItems[0] ?? null;
  const isSlotExpanded = isFocused || (hoveredMovie !== null);

  // O Slot exibe sempre o filme selecionado pelo activeIndex
  const currentSlotMovie = isSlotExpanded ? validItems[activeIndex] : firstMovie;

  // A lista vertical agora exibe apenas o que vem DEPOIS do item atual no Slot
  const rowMovies = useMemo(() => validItems.slice(activeIndex + 1), [validItems, activeIndex]);
  const renderedItems = useMemo(() => rowMovies.slice(0, visibleCount), [rowMovies, visibleCount]);

  const slotWidth = currentSlotMovie ? (isSlotExpanded ? SLOT_EXPANDED_WIDTH : SLOT_COLLAPSED_WIDTH) : 0;
  const slotHeight = isSlotExpanded ? SLOT_EXPANDED_HEIGHT : CARD_HEIGHT;

  const featuredBackdrop = currentSlotMovie
    ? (currentSlotMovie.backdrop || currentSlotMovie.poster || getMediaPoster(currentSlotMovie))
    : '';
  const featuredLogo = currentSlotMovie?.logo_url || null;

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

  useEffect(() => {
    if (!isVisible || !sentinelRef.current || visibleCount >= rowMovies.length) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + SLICE_INCREMENT, rowMovies.length));
        }
      },
      { root: rowRef.current, rootMargin: '200px' }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [isVisible, visibleCount, rowMovies.length]);

  const handleCardEnter = useCallback((indexInRow: number) => {
    // indexInRow é o índice na lista visível (que começa em activeIndex + 1)
    const absoluteIndex = activeIndex + 1 + indexInRow;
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
      if (activeIndex < validItems.length - 1) {
        const nextIdx = activeIndex + 1;
        setActiveIndex(nextIdx);
        setHoveredMovie(validItems[nextIdx]);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      if (activeIndex > 0) {
        const prevIdx = activeIndex - 1;
        setActiveIndex(prevIdx);
        setHoveredMovie(validItems[prevIdx]);
      }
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
        if (!isFocused) {
          setActiveIndex(0);
        }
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
            zIndex: 10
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
              <img
                src={featuredBackdrop}
                alt={currentSlotMovie.title}
                className={styles.horizontalImage}
                loading="lazy"
              />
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
                className={styles.verticalFeaturedImage}
                loading="lazy"
              />
            </article>
          )}
        </button>

        <div className={styles.trackWrapper}>
          <div ref={rowRef} data-nav-scroll className={styles.rowTrack}>
            {isVisible ? renderedItems.map((media, idx) => {
              const poster = getMediaPoster(media);
              return (
                <div key={`${media.id}-${activeIndex}-${idx}`} className={styles.cardWrap}>
                  <div
                    className={styles.card}
                    onMouseEnter={() => handleCardEnter(idx)}
                    onClick={() => handleCardClick(media)}
                  >
                    <img src={poster} alt={media.title} className={styles.cardImage} loading="lazy" />
                    <div className={styles.cardGradient} />
                  </div>
                </div>
              );
            }) : (
              <div className={styles.placeholder} />
            )}
            {isVisible && visibleCount < rowMovies.length && (
              <div ref={sentinelRef} className={styles.sentinel} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

MovieRow.displayName = 'MovieRow';
export default MovieRow;
