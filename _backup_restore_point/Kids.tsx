
import React, { useMemo, useCallback } from 'react';
import { Media } from '../types';
import MovieRow from '../components/MovieRow';
import HeroBanner from '../components/HeroBanner';

interface KidsProps {
  movies: Media[];
  series?: Media[];
  onSelectMedia: (media: Media) => void;
  onPlayMedia?: (media: Media) => void;
}

// ─── Floating decorative elements ────────────────────────────────
const FloatingElement: React.FC<{ emoji: string; style: React.CSSProperties; delay: number; animated: boolean }> = ({ emoji, style, delay, animated }) => (
  <div
    className="absolute text-2xl md:text-3xl pointer-events-none select-none z-0"
    style={{
      ...style,
      animationName: animated ? 'kids-float' : undefined,
      animationDuration: animated ? `${6 + delay}s` : undefined,
      animationTimingFunction: animated ? 'ease-in-out' : undefined,
      animationIterationCount: animated ? 'infinite' : undefined,
      animationDelay: animated ? `${delay}s` : undefined,
      willChange: animated ? 'transform' : undefined,
    }}
  >
    {emoji}
  </div>
);

const floatingItems = [
  { emoji: '⭐', style: { top: '5%', left: '3%' }, delay: 0 },
  { emoji: '🫧', style: { top: '12%', right: '8%' }, delay: 1.5 },
  { emoji: '⭐', style: { top: '25%', right: '3%' }, delay: 0.8 },
  { emoji: '🫧', style: { top: '40%', left: '5%' }, delay: 2.2 },
  { emoji: '⭐', style: { top: '55%', right: '6%' }, delay: 1.2 },
  { emoji: '🫧', style: { top: '65%', left: '8%' }, delay: 3.0 },
  { emoji: '⭐', style: { top: '78%', right: '4%' }, delay: 0.5 },
  { emoji: '🫧', style: { top: '85%', left: '2%' }, delay: 2.0 },
  { emoji: '✨', style: { top: '15%', left: '45%' }, delay: 1.0 },
  { emoji: '✨', style: { top: '70%', right: '15%' }, delay: 2.5 },
];

// ─── Main Kids Page ──────────────────────────────────────────────
const Kids: React.FC<KidsProps> = ({ movies, series = [], onSelectMedia, onPlayMedia }) => {
  const enableFloatingMotion = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return (navigator.hardwareConcurrency || 2) >= 6;
  }, []);

  const allContent = useMemo(() => [...movies, ...series], [movies, series]);

  const kidsGenres = useMemo(() => ['Animação', 'Animation', 'Família', 'Family', 'Comédia', 'Comedy', 'Kids', 'Aventura', 'Adventure', 'Fantasia', 'Fantasy', 'Infantil'], []);

  const kidsContent = useMemo(() => {
    const filtered = allContent.filter(m => {
      if (!m.genre || !Array.isArray(m.genre)) return false;
      return m.genre.some(g => kidsGenres.some(kg => g.toLowerCase().includes(kg.toLowerCase())));
    });
    return filtered.length > 0 ? filtered : allContent.slice(0, 50);
  }, [allContent, kidsGenres]);

  const kidsMovies = useMemo(() => kidsContent.filter(m => m.type === 'movie'), [kidsContent]);
  const kidsSeries = useMemo(() => kidsContent.filter(m => m.type === 'series'), [kidsContent]);
  const animations = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('anim'))), [kidsContent]);
  const adventure = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('avent') || g.toLowerCase().includes('adventure'))), [kidsContent]);
  const family = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('famíl') || g.toLowerCase().includes('family'))), [kidsContent]);

  const heroItems = useMemo(() => {
    const items = animations.filter(m => m.backdrop && m.poster);
    return items.slice(0, 8);
  }, [animations]);

  const handleSelect = useCallback((m: Media) => onSelectMedia(m), [onSelectMedia]);

  return (
    <div className="relative w-full min-h-screen overflow-hidden">

      {/* Fundo: redx-background (TV Box safe — sem blur) */}
      {floatingItems.map((item, i) => (
        <FloatingElement key={i} {...item} animated={enableFloatingMotion} />
      ))}

      <div className="relative z-10 w-full pb-20 animate-fade-in">
        {heroItems.length > 0 && (
          <div className="mt-0 relative z-0 w-full flex flex-col" style={{ height: '100vh', minHeight: '100vh' }}>
            <div className="flex-1 min-h-0 overflow-hidden relative" data-nav-row={0}>
              <HeroBanner
                variant="glass"
                mediaType="kids"
                dbMedia={heroItems}
                onPlayMedia={onPlayMedia}
                onSelectMedia={onSelectMedia}
                onBackdropChange={() => {}}
              />
            </div>
          </div>
        )}

        <div className="modern-home-content relative z-20 space-y-4" style={{ marginTop: '76px' }}>
          {kidsContent.length > 0 && (
            <MovieRow
              title="🌟 Populares no Kids"
              items={kidsContent.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={1}
            />
          )}

          {animations.length > 0 && (
            <MovieRow
              title="🎨 Animações Incríveis"
              items={animations.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={2}
            />
          )}

          {adventure.length > 0 && (
            <MovieRow
              title="🗺️ Aventuras Mágicas"
              items={adventure.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={3}
            />
          )}

          {family.length > 0 && (
            <MovieRow
              title="👨‍👩‍👧‍👦 Para Toda Família"
              items={family.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={4}
            />
          )}

          {kidsSeries.length > 0 && (
            <MovieRow
              title="📺 Séries para Crianças"
              items={kidsSeries.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={5}
            />
          )}

          {kidsMovies.length > 0 && (
            <MovieRow
              title="🎬 Filmes Infantis"
              items={kidsMovies.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={6}
            />
          )}

          {kidsContent.length > 36 && (
            <MovieRow
              title="🌈 Mais para Explorar"
              items={kidsContent.slice(36, 56)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={7}
            />
          )}
        </div>
      </div>
      <style>{`
        @keyframes kids-float {
          0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
          25% { transform: translate3d(0, -12px, 0) rotate(6deg) scale(1.06); }
          50% { transform: translate3d(0, 2px, 0) rotate(-4deg) scale(0.98); }
          75% { transform: translate3d(0, 10px, 0) rotate(3deg) scale(1.03); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default React.memo(Kids);
