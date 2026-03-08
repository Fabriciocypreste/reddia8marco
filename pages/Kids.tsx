import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Media } from '../types';
import MovieRow from '../components/MovieRow';
import HeroBanner from '../components/HeroBanner';
import StreamingPlatforms, { platforms } from '../components/StreamingPlatforms';
import PlatformFilterBanner from '../components/PlatformFilterBanner';
import { playSelectSound } from '../utils/soundEffects';
import { getProviderTmdbIds } from '../services/tmdb';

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

// ─── Critérios de conteúdo kids (banco de dados) ──────────────────
const KIDS_GENRES = [
  'Animação', 'Animation', 'Anim', 'Família', 'Family', 'Kids', 'Infantil',
  'Aventura', 'Adventure', 'Fantasia', 'Fantasy', 'Comédia', 'Comedy',
  'Desenho', 'Cartoon', 'Desenhos animados',
];

const KIDS_PLATFORMS = ['disney', 'disney+', 'disney plus', 'disney junior', 'discovery kids'];

function isKidsContent(m: Media): boolean {
  const genreMatch = m.genre && Array.isArray(m.genre) &&
    m.genre.some(g => KIDS_GENRES.some(kg => (g || '').toLowerCase().includes(kg.toLowerCase())));
  const platformMatch = m.platform && KIDS_PLATFORMS.some(kp =>
    (m.platform || '').toLowerCase().includes(kp.toLowerCase())
  );
  return !!(genreMatch || platformMatch);
}

// ─── Main Kids Page ──────────────────────────────────────────────
const platformAliases: Record<string, string[]> = {
  'Netflix': ['netflix'],
  'Prime Video': ['amazon prime video', 'prime video', 'amazon video'],
  'Disney+': ['disney plus', 'disney+'],
  'Max': ['hbo max', 'max'],
  'Globoplay': ['globoplay'],
  'Apple TV+': ['apple tv', 'apple tv+', 'apple tv store'],
  'Paramount+': ['paramount plus', 'paramount+'],
  'HBO Max': ['hbo max'],
  'Pluto TV': ['pluto tv'],
  'Crunchyroll': ['crunchyroll'],
  'Claro Video': ['claro video', 'claro tv'],
  'Warner Bros': ['warner'],
};

const Kids: React.FC<KidsProps> = ({ movies, series = [], onSelectMedia, onPlayMedia }) => {
  const [filter, setFilter] = useState<string | null>(null);
  const [providerIds, setProviderIds] = useState<Set<number> | null>(null);
  const [loadingProvider, setLoadingProvider] = useState(false);

  // Buscar IDs TMDB do provedor para filtrar conteúdo real da plataforma
  useEffect(() => {
    if (!filter) { setProviderIds(null); return; }
    const platform = platforms.find(p => p.name === filter);
    if (!platform?.id) {
      setProviderIds(null);
      return;
    }
    let cancelled = false;
    setLoadingProvider(true);
    setProviderIds(null);
    getProviderTmdbIds(platform.id).then(ids => {
      if (!cancelled) { setProviderIds(ids); setLoadingProvider(false); }
    }).catch(() => {
      if (!cancelled) { setProviderIds(new Set()); setLoadingProvider(false); }
    });
    return () => { cancelled = true; };
  }, [filter]);

  const enableFloatingMotion = false; // Desativado: background estático para compatibilidade com controle/TV Box

  const allContent = useMemo(() => [...movies, ...series], [movies, series]);

  const kidsContent = useMemo(() => allContent.filter(isKidsContent), [allContent]);

  const kidsMovies = useMemo(() => kidsContent.filter(m => m.type === 'movie'), [kidsContent]);
  const kidsSeries = useMemo(() => kidsContent.filter(m => m.type === 'series'), [kidsContent]);
  const animations = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('anim'))), [kidsContent]);
  const adventure = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('avent') || g.toLowerCase().includes('adventure'))), [kidsContent]);
  const family = useMemo(() => kidsContent.filter(m => m.genre?.some(g => g.toLowerCase().includes('famíl') || g.toLowerCase().includes('family'))), [kidsContent]);

  const heroItems = useMemo(() => {
    const items = animations.filter(m => m.backdrop && m.poster);
    return items.slice(0, 8);
  }, [animations]);

  const filteredKidsContent = useMemo(() => {
    if (!filter) return null;
    // Prioridade 1: match por TMDB Discover (conteúdo disponível na plataforma no BR)
    if (providerIds !== null) {
      const byTmdb = kidsContent.filter(m => m.tmdb_id && providerIds.has(Number(m.tmdb_id)));
      if (byTmdb.length > 0) return byTmdb;
    }
    // Prioridade 2: campo 'platform' no banco de dados
    const aliases = platformAliases[filter] || [filter.toLowerCase()];
    return kidsContent.filter(m => {
      if (!m.platform) return false;
      const p = m.platform.toLowerCase();
      return aliases.some(alias => p.includes(alias));
    });
  }, [kidsContent, filter, providerIds]);

  const handleSelect = useCallback((m: Media) => onSelectMedia(m), [onSelectMedia]);

  const platform = platforms.find(p => p.name === filter);
  const brandColor = platform?.brandColor ?? null;

  return (
    <>
      <div className="relative w-full min-h-screen overflow-hidden">
        {floatingItems.map((item, i) => (
          <FloatingElement key={i} {...item} animated={enableFloatingMotion} />
        ))}

        <div className="relative z-10 w-full space-y-4 pb-20 animate-fade-in">
          {/* Banner no topo — filtro por plataforma OU Hero padrão */}
          {filter ? (
            <PlatformFilterBanner
              platformName={filter}
              onClearFilter={() => { playSelectSound(); setFilter(null); }}
              onSelectPlatform={(name) => { playSelectSound(); setFilter(name); }}
            />
          ) : kidsContent.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] px-6 text-center">
              <p className="text-xl font-bold text-white/80 mb-2">Nenhum conteúdo infantil no catálogo</p>
              <p className="text-sm text-white/50 max-w-md">Adicione filmes e séries kids no banco de dados (gêneros: Animação, Família, Kids, etc. ou plataforma Disney/Discovery Kids).</p>
            </div>
          ) : heroItems.length > 0 ? (
            <>
              <div className="flex flex-col w-full relative min-h-screen">
                <div className="flex-1 min-h-0 overflow-hidden relative" data-nav-row={1}>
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
              <div
                className="relative z-30 w-full flex items-center justify-center"
                style={{ marginTop: '-94px' }}
                data-nav-row="2"
              >
                <StreamingPlatforms onSelectPlatform={(name) => { playSelectSound(); setFilter(name); }} />
              </div>
            </>
          ) : null}

          {/* Conteúdo com filtro */}
          {filter && (
            <section className="space-y-8 pb-20" style={{ marginTop: 'calc(76px - 3cm)' }}>
              <div className="px-6 md:px-12">
            {loadingProvider ? (
              <div className="flex justify-center py-40">
                <div className="w-12 h-12 border-4 border-[#a855f7] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredKidsContent && filteredKidsContent.length > 0 ? (
              <MovieRow
                title={`Conteúdo ${filter} no Kids`}
                items={filteredKidsContent}
                onSelect={handleSelect}
                onPlay={onPlayMedia}
                rowIndex={3}
              />
            ) : (
              <div className="text-center py-20 text-white/50">
                <p className="text-xl font-bold">Nenhum conteúdo encontrado para {filter}</p>
              </div>
            )}
              </div>
            </section>
          )}

          {!filter && kidsContent.length > 0 && (
        <div className="modern-home-content relative z-20 space-y-4" style={{ marginTop: '76px' }}>
          <MovieRow
              title="🌟 Populares no Kids"
              items={kidsContent.slice(0, 20)}
              onSelect={handleSelect}
              onPlay={onPlayMedia}
              rowIndex={1}
            />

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
        )}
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
    </>
  );
};

export default React.memo(Kids);
