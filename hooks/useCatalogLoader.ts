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
import { enrichPlatformFromTmdbBackground } from '../services/platformEnrichment';
import { enrichWithTMDB } from '../services/tmdbCatalog';
import { sanitizeMediaList, PLACEHOLDER_POSTER } from '../utils/mediaUtils';
import { removeDuplicates, organizeByGenre, sortByRating } from '../utils/catalogUtils';
import { logger } from '../utils/logger';

const CACHE_KEY = 'redx-catalog-cache';
const CACHE_VERSION = 2; // v2: enriquecimento TMDB para posters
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
  authLoading: boolean;
  isAuthenticated: boolean;
  disabled?: boolean; // Desabilita carregamento quando não necessário
  /** Path atual — ao navegar de volta para página de catálogo, força revalidação se sem dados */
  currentPath?: string;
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

const CATALOG_PATHS = ['/', '/filmes', '/series', '/kids', '/lista', '/busca', '/search'];

export function useCatalogLoader({
  userId,
  profileId,
  authLoading,
  isAuthenticated,
  disabled = false,
  currentPath = '/',
}: UseCatalogLoaderOptions): CatalogState {
  const [movies, setMovies] = useState<Media[]>([]);
  const [series, setSeries] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);

  const loadKeyRef = useRef<string>('');
  const hadDataRef = useRef(false);

  // PREFETCH DESABILITADO - Catálogo só carrega quando necessário
  // Evita carregar filmes/séries na página de Canais (LiveTV)
  const catalogPrefetchRef = useRef<Promise<{ movies: any[]; series: any[] }> | null>(null);

  const applyCatalog = useCallback((cleanMovies: Media[], cleanSeries: Media[]) => {
    setMovies(cleanMovies);
    setSeries(cleanSeries);
    if (cleanMovies.length > 0 || cleanSeries.length > 0) hadDataRef.current = true;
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
      currentPath,
    });

    if (authLoading) {
      logger.log('⏸️ Não carregando catálogo - aguardando auth config resolver');
      setLoading(false);
      return;
    }

    const loadKey = `${userId ?? 'trial'}:${profileId ?? ''}`;
    const isCatalogPath = CATALOG_PATHS.includes(currentPath.replace(/\/$/, '') || '/');
    const skipForSameKey = loadKeyRef.current === loadKey;
    const needsReload = !hadDataRef.current;
    if (skipForSameKey && !needsReload) {
      logger.log('⏭️ Catálogo já carregado para este usuário/perfil');
      setLoading(false);
      return;
    }
    if (skipForSameKey && needsReload && isCatalogPath) {
      logger.log('🔄 Catálogo vazio ao voltar para página de catálogo — recarregando');
      loadKeyRef.current = '';
    }
    loadKeyRef.current = loadKey;
    setLoading(true);
    logger.log('🚀 Iniciando carregamento de catálogo...');

    let cancelled = false;
    const timerId = 'Catálogo-' + Date.now();
    const safeSetLoading = (value: boolean) => { if (!cancelled) setLoading(value); };
    const safeApply = (m: Media[], s: Media[]) => { if (!cancelled) applyCatalog(m, s); };
    const loadTimeout = setTimeout(() => safeSetLoading(false), 8000);

    const loadData = async () => {
      try {
        logger.time(timerId);

        // Exibir cache imediatamente (mesmo se expirado) para abrir o site na hora
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            const { movies: cm, series: cs, timestamp } = JSON.parse(cached);
            if (cm?.length > 0 || cs?.length > 0) {
              const cachedMovies = sanitizeMediaList((cm || []).map((m: any) => ({ ...m, type: 'movie' as const })) as Media[]);
              const cachedSeries = sanitizeMediaList((cs || []).map((s: any) => ({ ...s, type: 'series' as const })) as Media[]);
              safeApply(cachedMovies, cachedSeries);
              safeSetLoading(false);
              logger.log('[useCatalogLoader] Cache exibido imediatamente');
              if (Date.now() - timestamp < CACHE_TTL && Date.now() - timestamp < BACKGROUND_FETCH_MIN_AGE) {
                logger.log('[useCatalogLoader] Cache fresco (<10min), skip fetch');
                try { logger.timeEnd(timerId); } catch { }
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

        // Exibir catálogo IMEDIATAMENTE (dados do Supabase)
        const cleanMovies = sanitizeMediaList(dbMoviesTyped);
        const cleanSeries = sanitizeMediaList(dbSeriesTyped);
        logger.log(`✨ Catálogo exibido: ${cleanMovies.length} filmes, ${cleanSeries.length} séries`);
        safeApply(cleanMovies, cleanSeries);
        safeSetLoading(false);

        // Enriquecimento de posters em background (itens sem imagem)
        const needsPoster = (m: Media) => !m.poster || m.poster === PLACEHOLDER_POSTER || m.poster.includes('undefined') || m.poster.includes('null');
        const toEnrichMovies = cleanMovies.filter(needsPoster).slice(0, 50);
        const toEnrichSeries = cleanSeries.filter(needsPoster).slice(0, 50);
        if (toEnrichMovies.length > 0 || toEnrichSeries.length > 0) {
          enrichWithTMDB([...toEnrichMovies, ...toEnrichSeries]).then((enriched) => {
            if (cancelled) return;
            const enrichedMap = new Map(enriched.map(e => [e.id, e]));
            const mergedMovies = cleanMovies.map(m => enrichedMap.get(m.id) || m);
            const mergedSeries = cleanSeries.map(s => enrichedMap.get(s.id) || s);
            safeApply(mergedMovies, mergedSeries);
            logger.log(`[Catalog] ${enriched.length} itens enriquecidos com poster TMDB`);
          }).catch(() => {});
        }

        // Enriquecimento de plataforma em background (não bloqueia)
        enrichPlatformFromTmdbBackground(cleanMovies, cleanSeries, (result) => {
          if (result.updated > 0) {
            logger.log(`[Catalog] ${result.updated} itens atualizados com plataforma no Supabase`);
            try {
              localStorage.removeItem(CACHE_KEY);
            } catch { /* ignore */ }
          }
        });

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
  }, [userId, profileId, authLoading, isAuthenticated, disabled, currentPath, applyCatalog]);

  const trendingMovies = useMemo(() => [...movies].sort(sortByRating).slice(0, 20), [movies]);
  const trendingSeries = useMemo(() => [...series].sort(sortByRating).slice(0, 20), [series]);
  const moviesByGenre = useMemo(() => organizeByGenre(movies), [movies]);
  const seriesByGenre = useMemo(() => organizeByGenre(series), [series]);

  return { movies, series, loading, trendingMovies, trendingSeries, moviesByGenre, seriesByGenre };
}
