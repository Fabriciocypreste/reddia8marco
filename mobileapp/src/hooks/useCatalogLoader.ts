/**
 * useCatalogLoader.ts — Hook responsável pelo carregamento, cache e atualização em
 * background do catálogo de filmes e séries.
 *
 * Extraído de LegacyApp.tsx para isolar a lógica de dados da lógica de UI.
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Media } from '../types';
import { getCatalogWithFilters } from '../services/supabaseService';
import { getCatalogSettings } from '../services/catalogService';
import { sanitizeMediaList } from '../utils/mediaUtils';
import { removeDuplicates, organizeByGenre, sortByRating } from '../utils/catalogUtils';
import { logger } from '../utils/logger';

const CACHE_KEY = 'redx-catalog-cache';
const CACHE_TTL = 2 * 60 * 60 * 1000; // 2 hours
const BACKGROUND_FETCH_MIN_AGE = 10 * 60 * 1000; // 10 min
const DEFAULT_CATALOG_MIN_YEAR = 2018;
const INITIAL_LIMIT = 30;

const resolveCatalogMinYear = (settings?: { min_year?: number } | null): number => {
  const raw = Number(settings?.min_year);
  return Number.isFinite(raw) && raw > 1900 ? raw : DEFAULT_CATALOG_MIN_YEAR;
};

interface UseCatalogLoaderOptions {
  userId: string | undefined;
  profileId: string | undefined;
  isTrial: boolean;
  authLoading: boolean;
  isAuthenticated: boolean;
  disabled?: boolean; // Desabilita carregamento quando não necessário
}

interface CatalogState {
  movies: Media[];
  series: Media[];
  loading: boolean;
  trendingMovies: Media[];
  trendingSeries: Media[];
  moviesByGenre: Map<string, Media[]>;
  seriesByGenre: Map<string, Media[]>;
}

export function useCatalogLoader({
  userId,
  profileId,
  isTrial,
  authLoading,
  isAuthenticated,
  disabled = false,
}: UseCatalogLoaderOptions): CatalogState {
  const [movies, setMovies] = useState<Media[]>([]);
  const [series, setSeries] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);

  const loadKeyRef = useRef<string>('');

  // PREFETCH DESABILITADO - Catálogo só carrega quando necessário
  // Evita carregar filmes/séries na página de Canais (LiveTV)
  const catalogPrefetchRef = useRef<Promise<{ movies: any[]; series: any[] }> | null>(null);

  const applyCatalog = useCallback((cleanMovies: Media[], cleanSeries: Media[]) => {
    setMovies(cleanMovies);
    setSeries(cleanSeries);
  }, []);

  useEffect(() => {
    if (disabled) {
      logger.log('⏸️ Catálogo desabilitado (página não requer filmes/séries)');
      setLoading(false);
      return;
    }

    logger.log('📦 Carregamento de catálogo:', {
      authLoading,
      isAuthenticated,
      hasProfile: !!profileId,
    });

    if (authLoading || !isAuthenticated || !profileId) {
      logger.log('⏸️ Não carregando catálogo - aguardando autenticação/perfil');
      setLoading(false);
      return;
    }

    const loadKey = `${userId ?? 'trial'}:${profileId ?? ''}`;
    logger.log('🔑 LoadKey:', loadKey, 'Current:', loadKeyRef.current);
    if (loadKeyRef.current === loadKey) {
      logger.log('⏭️ Catálogo já carregado para este usuário/perfil');
      return;
    }
    loadKeyRef.current = loadKey;
    logger.log('🚀 Iniciando carregamento de catálogo...');

    let cancelled = false;
    const timerId = 'Catálogo-' + Date.now();
    const safeSetLoading = (value: boolean) => { if (!cancelled) setLoading(value); };
    const safeApply = (m: Media[], s: Media[]) => { if (!cancelled) applyCatalog(m, s); };
    const loadTimeout = setTimeout(() => safeSetLoading(false), 8000);

    const loadData = async () => {
      try {
        logger.time(timerId);

        // Try cache first
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            const { movies: cm, series: cs, timestamp } = JSON.parse(cached);
            if (cm?.length > 0 && Date.now() - timestamp < CACHE_TTL) {
              const cachedMovies = cm.map((m: any) => ({ ...m, type: 'movie' as const })) as Media[];
              const cachedSeries = cs.map((s: any) => ({ ...s, type: 'series' as const })) as Media[];
              safeApply(cachedMovies, cachedSeries);
              safeSetLoading(false);
              try { logger.timeEnd(timerId); } catch { }

              if (Date.now() - timestamp < BACKGROUND_FETCH_MIN_AGE) {
                logger.log('[useCatalogLoader] Cache fresco (<10min), skip background fetch');
                return;
              }
            }
          }
        } catch { /* ignore cache errors */ }

        const prefetchResult = catalogPrefetchRef.current
          ? await catalogPrefetchRef.current
          : null;
        catalogPrefetchRef.current = null;

        const [catalogSettings, catalogData] = await Promise.all([
          getCatalogSettings(),
          prefetchResult
            ? Promise.resolve(prefetchResult)
            : getCatalogWithFilters({ minYear: DEFAULT_CATALOG_MIN_YEAR }, INITIAL_LIMIT),
        ]);

        if (cancelled) return;

        const { movies: dbMovies, series: dbSeries } = catalogData;
        logger.log(`📊 DB Response: ${dbMovies?.length || 0} movies, ${dbSeries?.length || 0} series`);

        const minYear = resolveCatalogMinYear(catalogSettings);

        let dbMoviesTyped = (dbMovies || []).map(m => ({ ...m, type: 'movie' as const })) as Media[];
        let dbSeriesTyped = (dbSeries || []).map(s => ({ ...s, type: 'series' as const })) as Media[];

        if (catalogSettings) {
          if (catalogSettings.min_year) {
            dbMoviesTyped = dbMoviesTyped.filter(m => !m.year || m.year >= minYear);
            dbSeriesTyped = dbSeriesTyped.filter(s => !s.year || s.year >= minYear);
          }
          if (catalogSettings.max_year) {
            dbMoviesTyped = dbMoviesTyped.filter(m => !m.year || m.year <= catalogSettings.max_year);
            dbSeriesTyped = dbSeriesTyped.filter(s => !s.year || s.year <= catalogSettings.max_year);
          }
          if (catalogSettings.selected_genres?.length) {
            const genreSet = new Set<string>(catalogSettings.selected_genres.map((g: string) => g.trim().toLowerCase()));
            dbMoviesTyped = dbMoviesTyped.filter(m => Array.isArray(m.genre) && m.genre.some((g: string) => genreSet.has(g.trim().toLowerCase())));
            dbSeriesTyped = dbSeriesTyped.filter(s => Array.isArray(s.genre) && s.genre.some((g: string) => genreSet.has(g.trim().toLowerCase())));
          }
          if (catalogSettings.content_type === 'movies') dbSeriesTyped = [];
          else if (catalogSettings.content_type === 'series') dbMoviesTyped = [];
        }

        dbMoviesTyped = removeDuplicates(dbMoviesTyped);
        dbSeriesTyped = removeDuplicates(dbSeriesTyped);

        const cleanMovies = sanitizeMediaList(dbMoviesTyped);
        const cleanSeries = sanitizeMediaList(dbSeriesTyped);

        logger.log(`✨ Final Cleanup: ${cleanMovies.length} movies, ${cleanSeries.length} series`);
        safeApply(cleanMovies, cleanSeries);

        if (cleanMovies.length > 0 || cleanSeries.length > 0) {
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({
              movies: cleanMovies.slice(0, 500),
              series: cleanSeries.slice(0, 500),
              timestamp: Date.now(),
            }));
          } catch { /* ignore storage full */ }
        } else if (dbMovies?.length > 0 || dbSeries?.length > 0) {
          logger.warn('⚠️ Dados retornados do banco mas filtrados pelo app. Verifique anos/gêneros selecionados.');
        }

        logger.timeEnd(timerId);

      } catch (err) {
        logger.error('❌ Erro ao carregar catálogo:', err);
        try { logger.timeEnd(timerId); } catch { }
      } finally {
        clearTimeout(loadTimeout);
        safeSetLoading(false);
      }
    };

    void loadData();

    return () => {
      cancelled = true;
      clearTimeout(loadTimeout);
    };
  }, [userId, profileId, authLoading, isAuthenticated, applyCatalog]);

  const trendingMovies = useMemo(() => [...movies].sort(sortByRating).slice(0, 20), [movies]);
  const trendingSeries = useMemo(() => [...series].sort(sortByRating).slice(0, 20), [series]);
  const moviesByGenre = useMemo(() => organizeByGenre(movies), [movies]);
  const seriesByGenre = useMemo(() => organizeByGenre(series), [series]);

  return { movies, series, loading, trendingMovies, trendingSeries, moviesByGenre, seriesByGenre };
}
