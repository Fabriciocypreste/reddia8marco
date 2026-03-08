import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Media } from '../types';
import { logger } from '../utils/logger';
import { getCatalogWithFilters } from '../services/supabaseService';
import { getCatalogSettings } from '../services/catalogService';
import { sanitizeMediaList } from '../utils/mediaUtils';
import { fetchTMDBCatalog } from '../services/tmdbCatalog';
import { removeDuplicates, organizeByGenre, sortByRating } from '../utils/catalogUtils';

interface CatalogState {
  movies: Media[];
  series: Media[];
  trendingMovies: Media[];
  trendingSeries: Media[];
  moviesByGenre: Map<string, Media[]>;
  seriesByGenre: Map<string, Media[]>;
  loading: boolean;
  reload: () => void;
}

const CatalogContext = createContext<CatalogState>({
  movies: [], series: [], trendingMovies: [], trendingSeries: [],
  moviesByGenre: new Map(), seriesByGenre: new Map(),
  loading: true, reload: () => { },
});

export const useCatalog = () => useContext(CatalogContext);

const CACHE_KEY = 'redx-catalog-cache';
const CACHE_TTL = 30 * 60 * 1000;

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [movies, setMovies] = useState<Media[]>([]);
  const [series, setSeries] = useState<Media[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<Media[]>([]);
  const [trendingSeries, setTrendingSeries] = useState<Media[]>([]);
  const [moviesByGenre, setMoviesByGenre] = useState<Map<string, Media[]>>(new Map());
  const [seriesByGenre, setSeriesByGenre] = useState<Map<string, Media[]>>(new Map());
  const [loading, setLoading] = useState(true);

  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLoadingRef = useRef(false);

  const applyCatalog = useCallback((cleanMovies: Media[], cleanSeries: Media[], tMovies?: Media[], tSeries?: Media[]) => {
    setMovies(cleanMovies);
    setSeries(cleanSeries);

    // Se vierem as tendências reais do TMDB via API, usamos elas. 
    // Caso contrário, fallback para o que tem no banco de dados.
    const finalTrendingMovies = (tMovies && tMovies.length > 0) ? tMovies : [...cleanMovies].sort(sortByRating).slice(0, 20);
    const finalTrendingSeries = (tSeries && tSeries.length > 0) ? tSeries : [...cleanSeries].sort(sortByRating).slice(0, 20);

    logger.log(`📊 [CatalogContext] Trending: ${finalTrendingMovies.length} filmes, ${finalTrendingSeries.length} séries (TMDB: ${tMovies?.length || 0}, Fallback DB: ${finalTrendingMovies.length > 0 && (!tMovies || tMovies.length === 0) ? 'SIM' : 'NÃO'})`);

    setTrendingMovies(finalTrendingMovies);
    setTrendingSeries(finalTrendingSeries);

    setMoviesByGenre(organizeByGenre(cleanMovies));
    setSeriesByGenre(organizeByGenre(cleanSeries));
  }, []);

  const loadData = useCallback(async () => {
    const isMounted = { current: true };

    // Timeout de segurança: 15 segundos para carregar tudo
    isLoadingRef.current = true;
    const timeoutId = setTimeout(() => {
      if (isLoadingRef.current && isMounted.current) {
        logger.error('❌ [CatalogContext] Timeout de carga atingido (15s). Forçando interrupção.');
        setLoading(false);
        isLoadingRef.current = false;
      }
    }, 15000);
    loadingTimeoutRef.current = timeoutId;

    try {
      let usedCache = false;
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const { movies: cm, series: cs, timestamp } = JSON.parse(cached);
          if (cm?.length > 0 && Date.now() - timestamp < CACHE_TTL) {
            const cachedMovies = cm.map((m: any) => ({ ...m, type: 'movie' as const })) as Media[];
            const cachedSeries = cs.map((s: any) => ({ ...s, type: 'series' as const })) as Media[];
            applyCatalog(cachedMovies, cachedSeries);
            setLoading(false);
            usedCache = true;
          }
        }
      } catch (cacheErr) {
        logger.warn('⚠️ [CatalogContext] Erro ao ler cache:', cacheErr);
      }

      const settings = await getCatalogSettings();
      logger.log('🔍 [CatalogContext] Configurações do catálogo:', settings);

      const filters: any = settings ? {
        minYear: settings.min_year || 2018,
        maxYear: settings.max_year,
        genres: settings.selected_genres,
        contentType: settings.content_type
      } : { minYear: 2018 };

      logger.log('🔍 [CatalogContext] Aplicando filtros:', filters);
      const { movies: dbMovies, series: dbSeries } = await getCatalogWithFilters(filters);

      logger.log(`📦 [CatalogContext] DB Original: ${dbMovies?.length || 0} filmes, ${dbSeries?.length || 0} séries`);

      let dbMoviesTyped = (dbMovies || []).map(m => ({ ...m, type: 'movie' as const })) as Media[];
      let dbSeriesTyped = (dbSeries || []).map(s => ({ ...s, type: 'series' as const })) as Media[];

      // FALLBACK 1: Se o filtro for muito restritivo, tentar 2015
      if ((dbMoviesTyped.length < 5 && dbSeriesTyped.length < 5) && filters.minYear > 2015) {
        logger.warn('⚠️ [CatalogContext] Filtro muito restritivo. Tentando carregar desde 2015...');
        const fallback = await getCatalogWithFilters({ minYear: 2015 });
        dbMoviesTyped = (fallback.movies || []).map(m => ({ ...m, type: 'movie' as const })) as Media[];
        dbSeriesTyped = (fallback.series || []).map(s => ({ ...s, type: 'series' as const })) as Media[];
        logger.log(`📦 [CatalogContext] Fallback 2015: ${dbMoviesTyped.length} filmes, ${dbSeriesTyped.length} séries`);
      }

      // FALLBACK 2: Se ainda assim estiver vazio, carregar TUDO (Emergency)
      if (dbMoviesTyped.length === 0 && dbSeriesTyped.length === 0) {
        logger.warn('🚨 [CatalogContext] Catálogo vazio! Carregando tudo sem filtros.');
        const emergency = await getCatalogWithFilters({});
        dbMoviesTyped = (emergency.movies || []).map(m => ({ ...m, type: 'movie' as const })) as Media[];
        dbSeriesTyped = (emergency.series || []).map(s => ({ ...s, type: 'series' as const })) as Media[];
      }

      dbMoviesTyped = removeDuplicates(dbMoviesTyped);
      dbSeriesTyped = removeDuplicates(dbSeriesTyped);

      const cleanMovies = sanitizeMediaList(dbMoviesTyped);
      const cleanSeries = sanitizeMediaList(dbSeriesTyped);

      logger.log(`✨ [CatalogContext] Catálogo Sanitizado: ${cleanMovies.length} filmes, ${cleanSeries.length} séries`);

      // --- ENRIQUECIMENTO COM TMDB API ---
      try {
        const { trendingMovies: tMovies, trendingSeries: tSeries, enrichedMovies, enrichedSeries } = await fetchTMDBCatalog(cleanMovies, cleanSeries);

        logger.log(`🚀 [CatalogContext] Final: ${enrichedMovies.length} filmes, ${enrichedSeries.length} séries, ${tMovies.length} trending`);
        applyCatalog(enrichedMovies, enrichedSeries, tMovies, tSeries);

        try {
          const cacheData = {
            movies: enrichedMovies.slice(0, 500),
            series: enrichedSeries.slice(0, 500),
            timestamp: Date.now(),
          };
          localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
        } catch (cacheWriteErr) {
          logger.warn('⚠️ [CatalogContext] Erro ao escrever cache:', cacheWriteErr);
        }

      } catch (tmdbErr) {
        logger.error('❌ [CatalogContext] Erro ao enriquecer com TMDB. Usando dados puros do DB.', tmdbErr);
        // Fallback: usar dados sem enriquecimento
        applyCatalog(cleanMovies, cleanSeries, [], []);
      }

    } catch (error) {
      logger.error('❌ [CatalogContext] Erro crítico ao carregar catálogo:', error);
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
      if (timeoutId) clearTimeout(timeoutId);
    }

    return () => { isMounted.current = false; };
  }, [applyCatalog]);

  useEffect(() => {
    const promise = loadData();
    let cleanup: (() => void) | undefined;
    promise.then(fn => { cleanup = fn; });
    return () => { cleanup?.(); };
  }, [loadData]);

  const value = useMemo(() => ({
    movies, series, trendingMovies, trendingSeries,
    moviesByGenre, seriesByGenre, loading, reload: loadData,
  }), [movies, series, trendingMovies, trendingSeries, moviesByGenre, seriesByGenre, loading, loadData]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};
