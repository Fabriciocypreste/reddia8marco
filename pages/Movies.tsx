import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Media } from '../types';
import MediaCard from '../components/MediaCard';
import HeroBanner from '../components/HeroBanner';
import StreamingPlatforms, { platforms } from '../components/StreamingPlatforms';
import PlatformFilterBanner from '../components/PlatformFilterBanner';
import MovieRow from '../components/MovieRow';
import GenreFilter from '../components/GenreFilter';
import { playSelectSound } from '../utils/soundEffects';
import { getProviderTmdbIds } from '../services/tmdb';

interface MoviesProps {
    movies: Media[];
    moviesByGenre: Map<string, Media[]>;
    trendingMovies: Media[];
    onSelectMedia: (media: Media) => void;
    onPlayMedia?: (media: Media) => void;
}

const COLS_PER_ROW = 6;

const Movies: React.FC<MoviesProps> = ({ movies, moviesByGenre, trendingMovies, onSelectMedia, onPlayMedia }) => {
    const [filter, setFilter] = useState<string | null>(null);
    const [genreFilter, setGenreFilter] = useState<string | null>(null);
    const [providerIds, setProviderIds] = useState<Set<number> | null>(null);
    const [loadingProvider, setLoadingProvider] = useState(false);

    const genres = useMemo(() => Array.from(moviesByGenre.keys()).sort(), [moviesByGenre]);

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

    const effectiveMovies = useMemo(() => {
        if (!genreFilter) return movies;
        return moviesByGenre.get(genreFilter) ?? movies.filter(m =>
            Array.isArray(m.genre) && m.genre.some(g => g.trim() === genreFilter)
        );
    }, [movies, moviesByGenre, genreFilter]);

    const effectiveMoviesByGenre = useMemo(() => {
        if (!genreFilter) return moviesByGenre;
        const items = moviesByGenre.get(genreFilter) ?? [];
        return items.length > 0 ? new Map([[genreFilter, items]]) : new Map<string, Media[]>();
    }, [moviesByGenre, genreFilter]);

    const effectiveTrendingMovies = useMemo(() => {
        if (!genreFilter) return trendingMovies;
        return [...effectiveMovies].sort((a, b) => (parseFloat(String(b.rating || '0')) - parseFloat(String(a.rating || '0')))).slice(0, 20);
    }, [trendingMovies, genreFilter, effectiveMovies]);

    // Mapeamento de nomes do componente → nomes reais no DB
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

    const filteredMovies = useMemo(() => {
        if (!filter) return null;
        // Prioridade 1: match por TMDB Discover (conteúdo disponível na plataforma no BR)
        if (providerIds !== null) {
            const byTmdb = effectiveMovies.filter(m => m.tmdb_id && providerIds.has(Number(m.tmdb_id)));
            if (byTmdb.length > 0) return byTmdb;
        }
        // Prioridade 2: campo 'platform' no banco de dados
        const aliases = platformAliases[filter] || [filter.toLowerCase()];
        return effectiveMovies.filter(m => {
            if (!m.platform) return false;
            const p = m.platform.toLowerCase();
            return aliases.some(alias => p.includes(alias));
        });
    }, [effectiveMovies, filter, providerIds, platformAliases]);

    const handleSelect = useCallback((m: Media) => onSelectMedia(m), [onSelectMedia]);

    const handleKeySelect = useCallback((e: React.KeyboardEvent, m: Media) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            playSelectSound();
            handleSelect(m);
        }
    }, [handleSelect]);

    const platform = platforms.find(p => p.name === filter);
    const brandColor = platform?.brandColor ?? null;

    return (
        <>
            <div className="relative z-10 w-full space-y-4 pb-20 animate-fade-in">
            {/* Banner no topo — filtro por plataforma OU Hero padrão */}
            {filter ? (
                <PlatformFilterBanner
                    platformName={filter}
                    onClearFilter={() => { playSelectSound(); setFilter(null); }}
                    onSelectPlatform={(name) => { playSelectSound(); setFilter(name); }}
                />
            ) : (
                <>
                    <div className="mt-0 relative w-full flex flex-col" style={{ height: '100vh', minHeight: '500px' }}>
                        {/* Título + Gêneros sobrepostos ao banner, 3cm abaixo do topo */}
                        <div className="absolute top-[3cm] left-0 right-0 z-20 px-8 md:px-12 flex items-center gap-4 pointer-events-none">
                            <h1 className="text-[1.575rem] md:text-[2.1rem] font-bold text-white tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">Filmes</h1>
                            <div className="pointer-events-auto">
                                <GenreFilter
                                    genres={genres}
                                    selectedGenre={genreFilter}
                                    onSelectGenre={setGenreFilter}
                                />
                            </div>
                        </div>
                        <div className="flex-1 min-h-0 overflow-hidden relative">
                            <HeroBanner
                                variant="glass"
                                mediaType="movie"
                                onPlayMedia={onPlayMedia}
                                onSelectMedia={onSelectMedia}
                                dbMedia={effectiveMovies}
                                onBackdropChange={() => {}}
                            />
                        </div>
                    </div>
                    <div
                        className="relative z-30 w-full flex items-center justify-center"
                        style={{ marginTop: '-94px' }}
                        data-nav-row="2"
                    >
                        <StreamingPlatforms onSelectPlatform={(name) => setFilter(name)} />
                    </div>
                </>
            )}

            <div className={`modern-home-content relative z-20 ${filter ? 'pt-0' : ''}`} style={!filter ? { marginTop: '76px' } : { marginTop: 'calc(76px - 3cm)' }}>

                {filter && platforms.find(p => p.name === filter) ? (
                    <section className="space-y-8 animate-in fade-in duration-1000">
                        <div className="px-12">
                        {loadingProvider ? (
                            <div className="flex justify-center py-40">
                                <div className="w-12 h-12 border-4 border-[#a855f7] border-t-transparent rounded-full animate-spin" />
                            </div>
                        ) : filteredMovies && filteredMovies.length > 0 ? (
                            <MovieRow
                                title="Filmes encontrados"
                                items={filteredMovies}
                                onSelect={handleSelect}
                                onPlay={onPlayMedia}
                                rowIndex={4}
                            />
                        ) : (
                            <div className="text-center py-40 opacity-20">
                                <p className="text-2xl font-black uppercase tracking-[0.5em]">Nenhum filme encontrado</p>
                            </div>
                        )}
                        </div>
                    </section>
                ) : filter ? (
                    <div className="px-12 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-8">
                        {filteredMovies?.map((m, idx) => {
                            const visualRow = Math.floor(idx / COLS_PER_ROW);
                            const colInRow = idx % COLS_PER_ROW;
                            return (
                                <div
                                    key={`${m.type}-${m.tmdb_id || m.id}`}
                                    data-nav-row={4 + visualRow}
                                    data-nav-item
                                    data-nav-col={colInRow}
                                    tabIndex={0}
                                    onKeyDown={(e) => handleKeySelect(e, m)}
                                    className="focus:outline-none focus:ring-2 focus:ring-white/35 rounded-xl"
                                >
                                    <MediaCard media={m} onClick={() => { playSelectSound(); handleSelect(m); }} onPlay={onPlayMedia ? () => onPlayMedia(m) : undefined} />
                                </div>
                            );
                        })}
                        {filteredMovies?.length === 0 && (
                            <div className="col-span-full text-center py-32 opacity-20">
                                <p className="text-2xl font-black uppercase tracking-[0.5em]">Nenhum filme encontrado</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {effectiveTrendingMovies.length > 0 && (
                            <MovieRow
                                title="🔥 Em Alta"
                                items={effectiveTrendingMovies}
                                onSelect={handleSelect}
                                onPlay={onPlayMedia}
                                rowIndex={4}
                            />
                        )}

                        {Array.from(effectiveMoviesByGenre.entries()).map(([genre, items], idx) => (
                            <MovieRow
                                key={genre}
                                title={genre}
                                items={items}
                                onSelect={handleSelect}
                                onPlay={onPlayMedia}
                                rowIndex={5 + idx}
                            />
                        ))}
                    </div>
                )}
            </div>
            </div>
        </>
    );
};

export default React.memo(Movies);
