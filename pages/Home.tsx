import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Media } from '../types';
import MovieRow from '../components/MovieRow';
import HeroBanner from '../components/HeroBanner';
import StreamingPlatforms, { platforms } from '../components/StreamingPlatforms';
import PlatformFilterBanner from '../components/PlatformFilterBanner';
import { Film, Tv } from 'lucide-react';
import { getProviderTmdbIds } from '../services/tmdb';

const ROW_HEIGHT = 366;
const VISIBLE_BUFFER = 3;

function useRowWindowing(totalRows: number, heroOffsetOverride?: number) {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: Math.max(totalRows - 1, VISIBLE_BUFFER * 2) });

  useEffect(() => {
    setVisibleRange({ start: 0, end: Math.max(totalRows - 1, VISIBLE_BUFFER * 2) });
  }, [totalRows]);

  useEffect(() => {
    let rafId = 0;
    let lastRun = 0;
    const DEBOUNCE_MS = 100;

    const handler = () => {
      const now = Date.now();
      if (now - lastRun < DEBOUNCE_MS) return;
      lastRun = now;

      rafId = requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const viewportH = window.innerHeight;
        const heroOffset = heroOffsetOverride ?? (viewportH * 0.85);
        let startRow = Math.max(0, Math.floor((scrollY - heroOffset) / ROW_HEIGHT) - VISIBLE_BUFFER);
        let endRow = Math.min(totalRows - 1, Math.ceil((scrollY + viewportH - heroOffset) / ROW_HEIGHT) + VISIBLE_BUFFER);
        // Evita start > end (conteúdo sumindo ao rolar além do fim)
        if (startRow > endRow) {
          startRow = 0;
          endRow = Math.min(totalRows - 1, VISIBLE_BUFFER * 2);
        }
        setVisibleRange(prev => {
          if (prev.start === startRow && prev.end === endRow) return prev;
          return { start: startRow, end: endRow };
        });
      });
    };
    window.addEventListener('scroll', handler, { passive: true });
    handler();
    return () => {
      window.removeEventListener('scroll', handler);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [totalRows, heroOffsetOverride]);

  return visibleRange;
}

interface RowDescriptor {
  key: string;
  title: string;
  items: Media[];
  rowIndex: number;
  type: 'row' | 'header';
  headerIcon?: 'film' | 'tv';
}

const CatalogRows: React.FC<{
  recentlyAdded: Media[];
  trendingMovies: Media[];
  trendingSeries: Media[];
  movieGenreEntries: [string, Media[]][];
  seriesGenreEntries: [string, Media[]][];
  movieGenreStartRow: number;
  seriesGenreStartRow: number;
  RECENTLY_ADDED_ROW: number;
  TRENDING_MOVIES_ROW: number;
  TRENDING_SERIES_ROW: number;
  onSelect: (m: Media) => void;
  onPlay?: (m: Media) => void;
}> = React.memo(({
  recentlyAdded, trendingMovies, trendingSeries,
  movieGenreEntries, seriesGenreEntries,
  movieGenreStartRow, seriesGenreStartRow,
  RECENTLY_ADDED_ROW, TRENDING_MOVIES_ROW, TRENDING_SERIES_ROW,
  onSelect, onPlay,
}) => {
  const allRows = useMemo(() => {
    const rows: RowDescriptor[] = [];
    if (recentlyAdded.length > 0) rows.push({ key: 'recent', title: 'Recém Adicionados', items: recentlyAdded, rowIndex: RECENTLY_ADDED_ROW, type: 'row' });
    if (trendingMovies.length > 0) rows.push({ key: 'trend-movies', title: 'Filmes em Alta', items: trendingMovies, rowIndex: TRENDING_MOVIES_ROW, type: 'row' });
    rows.push({ key: 'header-films', title: 'Filmes', items: [], rowIndex: -1, type: 'header', headerIcon: 'film' });
    movieGenreEntries.forEach(([genre, items], idx) => rows.push({ key: `movie-${genre}`, title: genre, items, rowIndex: movieGenreStartRow + idx, type: 'row' }));
    if (trendingSeries.length > 0) rows.push({ key: 'trend-series', title: 'Séries em Alta', items: trendingSeries, rowIndex: TRENDING_SERIES_ROW, type: 'row' });
    rows.push({ key: 'header-series', title: 'Séries', items: [], rowIndex: -1, type: 'header', headerIcon: 'tv' });
    seriesGenreEntries.forEach(([genre, items], idx) => rows.push({ key: `series-${genre}`, title: genre, items, rowIndex: seriesGenreStartRow + idx, type: 'row' }));
    return rows;
  }, [recentlyAdded, trendingMovies, trendingSeries, movieGenreEntries, seriesGenreEntries, movieGenreStartRow, seriesGenreStartRow, RECENTLY_ADDED_ROW, TRENDING_MOVIES_ROW, TRENDING_SERIES_ROW]);

  const { start, end } = useRowWindowing(allRows.length, window.innerHeight);

  return (
    <>
      {allRows.map((row, idx) => {
        const isVisible = idx >= start && idx <= end;
        if (row.type === 'header') {
          const Icon = row.headerIcon === 'film' ? Film : Tv;
          return (
            <div key={row.key} className="px-6 md:px-12 pt-8" data-nav-row={row.rowIndex}>
              <div className="flex items-center gap-4 mb-2">
                <Icon className="w-6 h-6 text-white/70" />
                <h2 className="text-2xl md:text-3xl font-black tracking-tight uppercase italic">{row.title}</h2>
                <div className="h-0.5 flex-1 bg-linear-to-r from-white/20 to-transparent" />
              </div>
            </div>
          );
        }
        if (!isVisible) {
          return <div key={row.key} style={{ height: `${ROW_HEIGHT}px` }} data-nav-row={row.rowIndex} />;
        }
        return (
          <MovieRow
            key={row.key}
            title={row.title}
            items={row.items}
            onSelect={onSelect}
            onPlay={onPlay}
            rowIndex={row.rowIndex}
          />
        );
      })}
    </>
  );
});

interface HomeProps {
  movies: Media[];
  series: Media[];
  trendingMovies: Media[];
  trendingSeries: Media[];
  moviesByGenre: Map<string, Media[]>;
  seriesByGenre: Map<string, Media[]>;
  onSelectMedia: (media: Media) => void;
  onPlayMedia?: (media: Media) => void;
  initialPlatform?: string | null;
}

const Home: React.FC<HomeProps> = ({
  movies, series,
  trendingMovies, trendingSeries,
  moviesByGenre, seriesByGenre,
  onSelectMedia,
  onPlayMedia,
  initialPlatform = null
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<string | null>(initialPlatform);

  const setFilterAndUrl = useCallback((name: string | null) => {
    setFilter(name);
    if (name) setSearchParams({ platform: name }, { replace: true });
    else setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  useEffect(() => {
    const urlPlatform = searchParams.get('platform');
    if (urlPlatform !== filter) setFilter(urlPlatform);
  }, [searchParams, filter]);

  const [_backdropUrl, setBackdropUrl] = useState<string>('');
  const [providerIds, setProviderIds] = useState<Set<number> | null>(null);
  const [loadingProvider, setLoadingProvider] = useState(false);

  const movieGenreEntries = useMemo(() => Array.from(moviesByGenre.entries()), [moviesByGenre]);
  const seriesGenreEntries = useMemo(() => Array.from(seriesByGenre.entries()), [seriesByGenre]);

  const allContent = useMemo(() => [...movies, ...series], [movies, series]);

  // Quando o filtro muda, busca os TMDB IDs do provedor via Discover API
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

  const platformAliases: Record<string, string[]> = useMemo(() => ({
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
  }), []);

  const filteredMedia = useMemo(() => {
    if (!filter) return null;
    if (providerIds !== null) {
      const dbByTmdb = allContent.filter(m => m.tmdb_id && providerIds.has(Number(m.tmdb_id)));
      if (dbByTmdb.length > 0) return dbByTmdb;
    }
    const aliases = platformAliases[filter] || [filter.toLowerCase()];
    return allContent.filter(m => {
      if (!m.platform) return false;
      const p = m.platform.toLowerCase();
      return aliases.some(alias => p.includes(alias));
    });
  }, [allContent, filter, providerIds, platformAliases]);

  // Separar conteúdo filtrado por tipo e gênero
  const filteredRows = useMemo(() => {
    if (!filteredMedia || filteredMedia.length === 0) return [];
    const fMovies = filteredMedia.filter(m => m.type === 'movie');
    const fSeries = filteredMedia.filter(m => m.type === 'series');

    const groupByGenre = (items: Media[]) => {
      const map = new Map<string, Media[]>();
      items.forEach(m => {
        const genres = m.genre && m.genre.length > 0 ? m.genre : ['Outros'];
        genres.forEach(g => {
          const list = map.get(g) || [];
          list.push(m);
          map.set(g, list);
        });
      });
      return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
    };

    const rows: { key: string; title: string; items: Media[]; type: 'row' | 'header'; headerIcon?: 'film' | 'tv' }[] = [];

    if (fMovies.length > 0) {
      rows.push({ key: 'fheader-films', title: 'Filmes', items: [], type: 'header', headerIcon: 'film' });
      rows.push({ key: 'fall-movies', title: 'Todos os Filmes', items: fMovies, type: 'row' });
      groupByGenre(fMovies).forEach(([genre, items]) => {
        if (items.length >= 2) rows.push({ key: `fmovie-${genre}`, title: genre, items, type: 'row' });
      });
    }
    if (fSeries.length > 0) {
      rows.push({ key: 'fheader-series', title: 'Séries', items: [], type: 'header', headerIcon: 'tv' });
      rows.push({ key: 'fall-series', title: 'Todas as Séries', items: fSeries, type: 'row' });
      groupByGenre(fSeries).forEach(([genre, items]) => {
        if (items.length >= 2) rows.push({ key: `fseries-${genre}`, title: genre, items, type: 'row' });
      });
    }
    return rows;
  }, [filteredMedia]);

  const handleSelectMedia = useCallback((m: Media) => onSelectMedia(m), [onSelectMedia]);

  const RECENTLY_ADDED_ROW = 3;
  const TRENDING_MOVIES_ROW = 4;
  const movieGenreStartRow = TRENDING_MOVIES_ROW + 1;
  const TRENDING_SERIES_ROW = movieGenreStartRow + movieGenreEntries.length;
  const seriesGenreStartRow = TRENDING_SERIES_ROW + 1;

  const recentlyAdded = useMemo(() => {
    return [...movies, ...series]
      .filter(m => m.stream_url)
      .slice(0, 20);
  }, [movies, series]);

  useEffect(() => {
    const t = setTimeout(() => {
      const firstMovie = document.querySelector('[data-nav-row="3"] [data-nav-item]') as HTMLElement | null;
      const fallback = document.querySelector('[data-nav-item]') as HTMLElement | null;
      (firstMovie || fallback)?.focus?.();
    }, 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <div className="relative z-10 w-full space-y-4 pb-20 animate-fade-in">
        {filter ? (
          <PlatformFilterBanner
            platformName={filter}
            onClearFilter={() => setFilterAndUrl(null)}
            onSelectPlatform={(name) => setFilterAndUrl(name)}
          />
        ) : (
          <>
            <div className="flex flex-col w-full relative min-h-screen">
              <div className="flex-1 min-h-0 overflow-hidden relative" data-nav-row="1">
                <HeroBanner
                  variant="glass"
                  onPlayMedia={onPlayMedia}
                  onSelectMedia={onSelectMedia}
                  dbMedia={allContent}
                  onBackdropChange={(url) => setBackdropUrl(url)}
                />
              </div>
            </div>
            <div
              className="relative z-30 w-full flex items-center justify-center"
              style={{ marginTop: '-94px' }}
              data-nav-row="2"
            >
              <StreamingPlatforms onSelectPlatform={(name) => setFilterAndUrl(name)} />
            </div>
          </>
        )}

        <div className="modern-home-content relative z-20" style={!filter ? { marginTop: 'calc(76px - 2cm)' } : { marginTop: 'calc(76px - 3cm)' }}>
          {filter && (
            <section className="space-y-4 pb-20">
              {loadingProvider ? (
                <div className="flex items-center justify-center py-40">
                  <div className="w-12 h-12 border-4 border-[#a855f7] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredRows.length > 0 ? (
                filteredRows.map((row, idx) => {
                  if (row.type === 'header') {
                    const Icon = row.headerIcon === 'film' ? Film : Tv;
                    return (
                      <div key={row.key} className="px-6 md:px-12 pt-8">
                        <div className="flex items-center gap-4 mb-2">
                          <Icon className="w-6 h-6 text-white/70" />
                          <h2 className="text-2xl md:text-3xl font-black tracking-tight uppercase italic">{row.title}</h2>
                          <div className="h-0.5 flex-1 bg-linear-to-r from-white/20 to-transparent" />
                        </div>
                      </div>
                    );
                  }
                  return (
                    <MovieRow
                      key={row.key}
                      title={row.title}
                      items={row.items}
                      onSelect={handleSelectMedia}
                      onPlay={onPlayMedia}
                      rowIndex={3 + idx}
                    />
                  );
                })
              ) : (
                <div className="text-center py-40 opacity-20">
                  <p className="text-2xl md:text-3xl font-black uppercase tracking-[0.6em] animate-pulse">Sinal não encontrado</p>
                </div>
              )}
            </section>
          )}

          {!filter && (
            <CatalogRows
              recentlyAdded={recentlyAdded}
              trendingMovies={trendingMovies}
              trendingSeries={trendingSeries}
              movieGenreEntries={movieGenreEntries}
              seriesGenreEntries={seriesGenreEntries}
              movieGenreStartRow={movieGenreStartRow}
              seriesGenreStartRow={seriesGenreStartRow}
              RECENTLY_ADDED_ROW={RECENTLY_ADDED_ROW}
              TRENDING_MOVIES_ROW={TRENDING_MOVIES_ROW}
              TRENDING_SERIES_ROW={TRENDING_SERIES_ROW}
              onSelect={handleSelectMedia}
              onPlay={onPlayMedia}
            />
          )}
        </div>
      </div>
    </>
  );
};

export default React.memo(Home);
