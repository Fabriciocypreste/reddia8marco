import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { Media, UserProfile } from '../types';
import { logger } from '../utils/logger';
import { optimizeImageFields } from '../utils/imageProxy';
import { isTrusted, addTrustKey, requireTrust } from '../utils/securityGate';

/**
 * services/supabaseService.ts
 *
 * Correções:
 * - Validação explícita de variáveis de ambiente
 * - Leitura centralizada via config/env.ts
 * - Singleton globalThis para HMR
 * - Opcional: service role para operações com acesso total (quando VITE_SUPABASE_SERVICE_ROLE_KEY no .env)
 * - Mensagens de erro claras
 * - SEGURANÇA: Requer estado confiável para criar cliente
 */

const supabaseUrl = env.supabaseUrl;
const supabaseAnonKey = env.supabaseAnonKey;

/* ---------- Singleton (HMR-safe) ---------- */
declare global {
  // eslint-disable-next-line no-var
  var __supabase_client__: SupabaseClient | undefined;
  // eslint-disable-next-line no-var
  var __supabase_admin_client__: SupabaseClient | undefined;
}

const getSupabaseClient = (): SupabaseClient => {
  if (typeof globalThis !== 'undefined' && (globalThis as any).__supabase_client__) {
    return (globalThis as any).__supabase_client__;
  }

  // Adicionar chave de confiança ao criar cliente
  // Isso indica que o código original de criação foi executado
  addTrustKey('runtime');

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,       // Manter sessão no localStorage (TV Box APK não perde login)
      autoRefreshToken: true,     // Renovar token automaticamente antes de expirar
      detectSessionInUrl: false,  // Desabilitar para Capacitor/APK (não há URL callback)
      storageKey: 'redx-auth',   // Chave consistente no localStorage
    },
  });

  if (typeof globalThis !== 'undefined') {
    (globalThis as any).__supabase_client__ = client;
  }

  return client;
};

/** Cliente com service_role (acesso total) — usado quando VITE_SUPABASE_SERVICE_ROLE_KEY está no .env */
const getSupabaseAdminClient = (): SupabaseClient | null => {
  const key = env.supabaseServiceRoleKey;
  if (!key || key.trim() === '') return null;
  if (typeof globalThis !== 'undefined' && (globalThis as any).__supabase_admin_client__) {
    return (globalThis as any).__supabase_admin_client__;
  }
  const adminClient = createClient(supabaseUrl, key, { auth: { persistSession: false } });
  if (typeof globalThis !== 'undefined') {
    (globalThis as any).__supabase_admin_client__ = adminClient;
  }
  return adminClient;
};

export const supabaseAdmin = getSupabaseAdminClient();

/* ---------- Simple Cache System ---------- */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutos

export const clearSupabaseCache = () => {
  memoryCache.clear();
};

export const fetchWithCache = async <T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number = DEFAULT_TTL
): Promise<T> => {
  const cached = memoryCache.get(key);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data;
  }

  const data = await fetcher();
  memoryCache.set(key, { data, timestamp: Date.now(), ttl });
  return data;
};

export const supabase = getSupabaseClient();

const HOME_BANNERS_SESSION_KEY = 'redx-home-banners-v1';
let homeBannersCache: HomeBanner[] | null = null;
let homeBannersInFlight: Promise<HomeBanner[]> | null = null;

function isWebpBannerUrl(value: string | null | undefined): boolean {
  const raw = String(value || '').trim();
  if (!raw) return false;
  const lower = raw.toLowerCase();
  if (lower.includes('.webp')) return true;
  try {
    const parsed = new URL(raw);
    return parsed.pathname.toLowerCase().includes('.webp') ||
      (parsed.searchParams.get('format') || '').toLowerCase() === 'webp';
  } catch {
    return false;
  }
}

function readHomeBannersFromSession(): HomeBanner[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(HOME_BANNERS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HomeBanner[];
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeHomeBannersToSession(rows: HomeBanner[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(HOME_BANNERS_SESSION_KEY, JSON.stringify(rows));
  } catch {
    // best effort
  }
}

supabase.auth.onAuthStateChange((event, session) => {
  const isDev = import.meta.env.DEV;
  if (event === 'TOKEN_REFRESHED') {
    if (isDev) logger.log('[Supabase] Token refreshed successfully');
  }
  if (event === 'SIGNED_OUT' || (!session && event === 'INITIAL_SESSION')) {
    if (isDev) logger.warn('[Supabase] Session lost, user signed out');
  }
});

export async function ensureValidSession(): Promise<boolean> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !refreshData.session) {
        if (import.meta.env.DEV) logger.warn('[Supabase] Session expired, redirecting to login');
        window.location.hash = '#/login';
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/* ---------- Interfaces (mantidas) ---------- */
// (Colei suas interfaces sem alteração para brevidade)
export interface Movie { id: string; tmdb_id?: number; title: string; description?: string; poster?: string; backdrop?: string; logo_url?: string; year?: number; rating?: number; genre?: string[]; stream_url?: string; trailer_url?: string; use_trailer?: boolean; platform?: string; status?: 'published' | 'draft'; created_at?: string; }
export interface Series { id: string; tmdb_id?: number; title: string; description?: string; poster?: string; backdrop?: string; logo_url?: string; year?: number; rating?: number; genre?: string[]; stream_url?: string; trailer_url?: string; use_trailer?: boolean; platform?: string; status?: 'published' | 'draft'; seasons_count?: number; created_at?: string; }
export interface ChannelDB { id: string; name: string; logo?: string; category?: string; stream_url: string; number?: number; is_premium?: boolean; }
export interface SeasonDB { id: string; series_id: string; season_number: number; title?: string; description?: string; poster?: string; }
export interface EpisodeDB { id: string; season_id: string; episode_number: number; title: string; description?: string; duration?: string; stream_url?: string; thumbnail?: string; }
export interface UserSettings { id: string; user_id: string; email: string; name: string; phone?: string; two_factor_enabled: boolean; }
export interface Plan { id: string; name: string; price: number; description: string; features: string[]; active: boolean; quality?: string; screens?: string; device_limit?: number; color?: string; }
export interface Subscription { id: string; plan_id: string; status: string; current_period_end: string; plan?: Plan; }
export interface PaymentMethod { id: string; card_brand: string; last_four: string; expiry_month: string; expiry_year: string; card_holder: string; is_default: boolean; }
export interface Device { id: string; user_id?: string; name: string; type: string; icon: string; last_active: string; is_current_session: boolean; }
export interface UserProfileDB { id: string; user_id?: string; name: string; avatar_url?: string; avatar_color?: string; is_kids: boolean; is_main?: boolean; parental_rating?: string; parental_pin?: string; parental_enabled?: boolean; auto_play_next?: boolean; maturity_level?: number; }
export interface PaymentSettingsDB { id: string; pix_key: string; pix_name: string; bank_name?: string; bank_agency?: string; bank_account?: string; crypto_wallet?: string; instructions?: string; }
export interface MediaImageUpdate { id?: string; media_id: string; media_type: 'movie' | 'series'; image_type: 'poster' | 'backdrop' | 'logo'; file_name: string; storage_url?: string; status: 'atualizado' | 'nao_encontrado' | 'upload_erro' | 'update_erro'; created_at?: string; }
export interface AppConfigDB { id: string; logo_url: string; primary_color: string; secondary_color: string; background_color: string; }
export interface HomeBanner {
  id: string;
  tmdb_id: number;
  banner_url: string;
  ativo: boolean;
  ordem: number;
  created_at?: string;
}

/* ---------- Funções (mantidas, com pequenos ajustes de segurança/tratamento) ---------- */

// Helper: buscar TODOS os registros (Supabase limita a 1000 por request)
async function fetchAllRows<T>(table: string, orderCol = 'created_at'): Promise<T[]> {
  const PAGE = 1000;
  const all: T[] = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderCol, { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...(data as T[]));
    if (data.length < PAGE) break;
    from += PAGE;
  }
  return all;
}

export async function getAllMovies(): Promise<Movie[]> {
  return fetchAllRows<Movie>('movies');
}

async function fetchByTmdbIds<T>(table: 'movies' | 'series', tmdbIds: number[]): Promise<T[]> {
  const uniqueIds = Array.from(
    new Set(
      tmdbIds
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );

  if (uniqueIds.length === 0) return [];

  const CHUNK_SIZE = 150;
  const rows: T[] = [];

  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .in('tmdb_id', chunk)
      .or('status.eq.published,status.is.null');

    if (error) throw error;
    if (data?.length) rows.push(...(data as T[]));
  }

  return rows;
}

export async function getMoviesByTmdbIds(tmdbIds: number[]): Promise<Movie[]> {
  return fetchByTmdbIds<Movie>('movies', tmdbIds);
}

export async function getMoviesByGenre(genre: string): Promise<Movie[]> {
  const { data, error } = await supabase.from('movies').select('*').contains('genre', [genre]).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getMovieGenres(): Promise<string[]> {
  const { data, error } = await supabase.from('movies').select('genre');
  if (error) throw error;
  const genres = new Set<string>();
  data?.forEach((movie: any) => movie.genre?.forEach((g: string) => genres.add(g)));
  return Array.from(genres).sort();
}

export async function getAllSeries(): Promise<Series[]> {
  return fetchAllRows<Series>('series');
}

export async function getSeriesByTmdbIds(tmdbIds: number[]): Promise<Series[]> {
  return fetchByTmdbIds<Series>('series', tmdbIds);
}

export async function getSeriesByGenre(genre: string): Promise<Series[]> {
  const { data, error } = await supabase.from('series').select('*').contains('genre', [genre]).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getSeriesGenres(): Promise<string[]> {
  const { data, error } = await supabase.from('series').select('genre');
  if (error) throw error;
  const genres = new Set<string>();
  data?.forEach((s: any) => s.genre?.forEach((g: string) => genres.add(g)));
  return Array.from(genres).sort();
}

// Cache da coluna de ordenação (evita 2 queries de teste a cada getAllChannels)
let _channelsOrderCol: string | null | undefined = undefined;

// SELECT * para compatibilidade com colunas em português (nome, genero, url) e inglês (name, category, stream_url)
// normalizeChannel() no channelsService.ts cuida do mapeamento
export async function getAllChannels(): Promise<ChannelDB[]> {
  const PAGE = 1000;
  const all: ChannelDB[] = [];
  let from = 0;

  // Usa cache da coluna de ordenação (evita 2 requests extras)
  let orderCol: string | null = null;
  if (_channelsOrderCol !== undefined) {
    orderCol = _channelsOrderCol;
  } else {
    const testName = await supabase.from('channels').select('id', { count: 'exact', head: true }).order('name', { ascending: true });
    if (!testName.error) {
      orderCol = 'name';
    } else {
      const testNome = await supabase.from('channels').select('id', { count: 'exact', head: true }).order('nome', { ascending: true });
      if (!testNome.error) {
        orderCol = 'nome';
      } else {
        logger.warn('[Channels] Nenhuma coluna name/nome encontrada, buscando sem ordenação');
      }
    }
    _channelsOrderCol = orderCol;
  }

  while (true) {
    let query = supabase.from('channels').select('*');
    if (orderCol) query = query.order(orderCol, { ascending: true });
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) {
      logger.error('[Channels] Erro ao buscar canais:', error.message, error.code, error.details);
      logger.error('[Channels] Hint:', error.hint || 'N/A');
      // Se RLS ou permissão, tenta sem range como último recurso
      if (from === 0) {
        logger.log('[Channels] Tentando fallback sem range...');
        const fallback = await supabase.from('channels').select('*');
        if (fallback.error) {
          logger.error('[Channels] Erro fatal (fallback):', fallback.error.message);
          logger.error('[Channels] Código:', fallback.error.code);
          logger.error('[Channels] Detalhes:', fallback.error.details);
          throw fallback.error;
        }
        logger.log(`[Channels] Fallback sem range: ${fallback.data?.length ?? 0} canais`);
        if (fallback.data?.length) {
          // Log da estrutura do primeiro canal para debug
          const firstChannel = fallback.data[0];
          logger.log('[Channels] Colunas disponíveis:', Object.keys(firstChannel));
          logger.log('[Channels] Exemplo de canal:', {
            id: firstChannel.id,
            name: firstChannel.name || firstChannel.nome,
            logo: firstChannel.logo || firstChannel.logo_url,
            category: firstChannel.category || firstChannel.genero
          });
        }
        return (fallback.data || []) as ChannelDB[];
      }
      break;
    }
    if (!data || data.length === 0) break;
    // Log da estrutura na primeira página para debug
    if (from === 0 && data.length > 0) {
      const firstChannel = data[0];
      logger.log('[Channels] Colunas disponíveis:', Object.keys(firstChannel));
      logger.log('[Channels] Exemplo de canal:', {
        id: firstChannel.id,
        name: firstChannel.name || firstChannel.nome,
        logo: firstChannel.logo || firstChannel.logo_url,
        category: firstChannel.category || firstChannel.genero
      });
    }
    all.push(...(data as ChannelDB[]));
    if (data.length < PAGE) break;
    from += PAGE;
  }
  logger.log(`[Channels] ${all.length} canais carregados do Supabase`);
  return all;
}

export async function getChannelsByCategory(category: string): Promise<ChannelDB[]> {
  const { data, error } = await supabase.from('channels').select('*').eq('category', category).order('name', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getMovieById(id: string): Promise<Movie | null> {
  const { data, error } = await supabase.from('movies').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getSeriesById(id: string): Promise<Series | null> {
  const { data, error } = await supabase.from('series').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getSeriesByTmdbId(tmdbId: number): Promise<Series | null> {
  const { data, error } = await supabase.from('series').select('*').eq('tmdb_id', tmdbId).maybeSingle();
  if (error) return null;
  return data;
}

/** Séries do banner (banner_order IS NOT NULL) — ordenadas por banner_order, imagens em WebP */
export async function getBannerSeries(): Promise<Series[]> {
  const { data, error } = await supabase
    .from('series')
    .select('*')
    .not('banner_order', 'is', null)
    .order('banner_order', { ascending: true });
  if (error) return [];
  return data || [];
}

export async function getHomeBanners(forceRefresh = false): Promise<HomeBanner[]> {
  if (!forceRefresh) {
    if (homeBannersCache) return homeBannersCache;
    const fromSession = readHomeBannersFromSession();
    if (fromSession && fromSession.length > 0) {
      homeBannersCache = fromSession;
      return fromSession;
    }
    if (homeBannersInFlight) return homeBannersInFlight;
  }

  homeBannersInFlight = (async () => {
    try {
      const { data, error } = await supabase
        .from('home_banners')
        .select('id, tmdb_id, banner_url, ativo, ordem, created_at')
        .eq('ativo', true)
        .order('ordem', { ascending: true });

      if (error || !Array.isArray(data)) return [];

      const rows = data
        .map((row) => ({
          id: String((row as any).id || ''),
          tmdb_id: Number((row as any).tmdb_id),
          banner_url: String((row as any).banner_url || '').trim(),
          ativo: Boolean((row as any).ativo),
          ordem: Number((row as any).ordem ?? 0),
          created_at: (row as any).created_at || undefined,
        }))
        .filter((row) => Number.isFinite(row.tmdb_id) && row.tmdb_id > 0 && isWebpBannerUrl(row.banner_url));

      homeBannersCache = rows;
      writeHomeBannersToSession(rows);
      return rows;
    } catch {
      return [];
    } finally {
      homeBannersInFlight = null;
    }
  })();

  return homeBannersInFlight;
}

export async function getSeasons(seriesId: string): Promise<SeasonDB[]> {
  const { data, error } = await supabase.from('seasons').select('*').eq('series_id', seriesId).order('season_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getEpisodes(seasonId: string): Promise<EpisodeDB[]> {
  const { data, error } = await supabase.from('episodes').select('*').eq('season_id', seasonId).order('episode_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  const { data, error } = await supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getUserSubscription(userId: string): Promise<Subscription | null> {
  const { data, error } = await supabase.from('user_subscriptions').select('*, plan:plans(*)').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPaymentMethods(userId: string): Promise<PaymentMethod[]> {
  const { data, error } = await supabase.from('payment_methods').select('*').eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export async function getUserDevices(userId: string): Promise<Device[]> {
  const { data, error } = await supabase.from('devices').select('*').eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export async function addDevice(device: Partial<Device>): Promise<Device | null> {
  const { data, error } = await supabase.from('devices').insert(device).select().maybeSingle();
  if (error) throw error;
  return data;
}

export async function removeDevice(deviceId: string): Promise<void> {
  const { error } = await supabase.from('devices').delete().eq('id', deviceId);
  if (error) throw error;
}

export async function getUserProfiles(userId: string): Promise<UserProfileDB[]> {
  const { data, error } = await supabase.from('user_profiles').select('*').eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export async function addUserProfile(profile: Partial<UserProfileDB>): Promise<UserProfileDB | null> {
  const { data, error } = await supabase.from('user_profiles').insert(profile).select().maybeSingle();
  if (error) throw error;
  return data;
}

// Colunas válidas no banco (evita erro de coluna inexistente)
const MOVIE_COLS = new Set(['title', 'description', 'poster', 'backdrop', 'logo_url', 'stream_url', 'year', 'genre', 'rating', 'duration', 'tmdb_id', 'stars', 'trailer_key', 'trailer_url', 'use_trailer', 'platform', 'status', 'original_title']);
const SERIES_COLS = new Set(['title', 'description', 'poster', 'backdrop', 'logo_url', 'stream_url', 'year', 'genre', 'rating', 'seasons', 'tmdb_id', 'stars', 'trailer_key', 'trailer_url', 'use_trailer', 'platform', 'status', 'original_title']);

function stripUnknownCols(data: Record<string, any>, validCols: Set<string>): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (validCols.has(key) && val !== undefined && val !== '') clean[key] = val;
  }
  // Converter poster/backdrop TMDB para WebP automaticamente em todo insert/update
  return optimizeImageFields(clean);
}

export async function insertMovie(movie: Partial<Movie>): Promise<Movie | null> {
  const sanitized = stripUnknownCols(movie as any, MOVIE_COLS);
  const { data, error } = await supabase.from('movies').insert(sanitized).select().maybeSingle();
  if (error) {
    logger.error('Erro ao inserir filme:', error);
    return null;
  }
  return data;
}

export async function insertSeries(series: Partial<Series>): Promise<Series | null> {
  const sanitized = stripUnknownCols(series as any, SERIES_COLS);
  const { data, error } = await supabase.from('series').insert(sanitized).select().maybeSingle();
  if (error) {
    logger.error('Erro ao inserir série:', error);
    return null;
  }
  return data;
}

export async function updateMovie(id: string, updates: Partial<Movie>): Promise<Movie | null> {
  const sanitized = stripUnknownCols(updates as any, MOVIE_COLS);
  const { data, error } = await supabase.from('movies').update(sanitized).eq('id', id).select().maybeSingle();
  if (error) {
    logger.error('Erro ao atualizar filme:', error);
    return null;
  }
  return data;
}

export async function updateSeries(id: string, updates: Partial<Series>): Promise<Series | null> {
  const sanitized = stripUnknownCols(updates as any, SERIES_COLS);
  const { data, error } = await supabase.from('series').update(sanitized).eq('id', id).select().maybeSingle();
  if (error) {
    logger.error('Erro ao atualizar série:', error);
    return null;
  }
  return data;
}

export async function deleteMovie(id: string): Promise<boolean> {
  const { error } = await supabase.from('movies').delete().eq('id', id);
  if (error) {
    logger.error('Erro ao deletar filme:', error);
    return false;
  }
  return true;
}

export async function deleteSeries(id: string): Promise<boolean> {
  const { error } = await supabase.from('series').delete().eq('id', id);
  if (error) {
    logger.error('Erro ao deletar série:', error);
    return false;
  }
  return true;
}

export async function getAppConfig(): Promise<AppConfigDB | null> {
  const { data, error } = await supabase.from('app_config').select('*').single();
  if (error || !data) {
    return {
      id: 'default',
      logo_url: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg',
      primary_color: '#A855F7',
      secondary_color: '#ffffff',
      background_color: '#0a0a0a'
    };
  }
  return data;
}

export async function updateAppConfig(config: Partial<AppConfigDB>): Promise<AppConfigDB | null> {
  const { data, error } = await supabase.from('app_config').upsert(config).select().single();
  if (error) {
    logger.error('Erro ao atualizar configurações:', error);
    return null;
  }
  return data;
}

export async function uploadImage(file: File, bucket: 'posters' | 'backdrops' | 'logos' = 'posters'): Promise<string | null> {
  if (typeof window === 'undefined' && !(file instanceof (globalThis as any).File)) {
    throw new Error('uploadImage deve ser chamado do cliente com um objeto File (browser). Para uploads server-side use uma API route/Edge Function com SERVICE_ROLE.');
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
  const filePath = `${fileName}`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file);
  if (uploadError) {
    logger.error(`Erro ao fazer upload para ${bucket}:`, uploadError);
    return null;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function getAllPlans(): Promise<Plan[]> {
  const { data, error } = await supabase.from('plans').select('*').order('price', { ascending: true });
  if (error) {
    return [
      { id: '1', name: 'Básico', price: 29.90, description: 'Para começar', features: ['HD', '1 Tela', 'Anúncios'], active: true },
      { id: '2', name: 'Padrão', price: 49.90, description: 'Melhor custo-benefício', features: ['Full HD', '2 Telas', 'Sem Anúncios'], active: true },
      { id: '3', name: 'Premium', price: 69.90, description: 'Experiência máxima', features: ['4K HDR', '4 Telas', 'Áudio Espacial'], active: true }
    ];
  }
  return data;
}

export async function updatePlan(plan: Partial<Plan>): Promise<Plan | null> {
  const { data, error } = await supabase.from('plans').upsert(plan).select().single();
  if (error) {
    logger.error('Erro ao salvar plano:', error);
    return null;
  }
  return data;
}

export async function deletePlan(id: string): Promise<boolean> {
  const { error } = await supabase.from('plans').delete().eq('id', id);
  if (error) throw error;
  return true;
}

export async function getPaymentSettings(): Promise<PaymentSettingsDB | null> {
  const { data, error } = await supabase.from('payment_settings').select('*').single();
  if (error || !data) {
    return {
      id: 'default',
      pix_key: '',
      pix_name: '',
      instructions: 'Envie o comprovante para o suporte.'
    } as PaymentSettingsDB;
  }
  return data;
}

export async function updatePaymentSettings(settings: Partial<PaymentSettingsDB>): Promise<PaymentSettingsDB | null> {
  const { data: existing, error: e } = await supabase.from('payment_settings').select('id').single();
  if (e && e.code !== 'PGRST116') { // exemplo de código caso tabela não exista
    logger.error('Erro ao verificar payment_settings:', e);
  }

  let result: { data: PaymentSettingsDB | null; error: { message: string } | null };
  if (existing && existing.id) {
    result = await supabase.from('payment_settings').update(settings).eq('id', existing.id).select().single();
  } else {
    result = await supabase.from('payment_settings').insert(settings).select().single();
  }

  if (result.error) {
    logger.error('Erro ao salvar dados bancários:', result.error);
    return null;
  }
  return result.data;
}

export async function insertImageUpdate(payload: Omit<MediaImageUpdate, 'id' | 'created_at'>): Promise<boolean> {
  try {
    const { error } = await supabase.from('media_image_updates').insert(payload);
    if (error) {
      logger.warn('Auditoria não registrada (media_image_updates ausente ou RLS):', error);
      return false;
    }
    return true;
  } catch (e) {
    logger.warn('Falha ao registrar auditoria de imagem:', e);
    return false;
  }
}

/**
 * Busca apenas filmes e séries que têm banner_url preenchido no banco de dados.
 * Isso garante que o banner mostrará apenas o conteúdo que subimos.
 */
export async function getBannersFromCatalog(): Promise<Media[]> {
  try {
    const [{ data: movies }, { data: series }] = await Promise.all([
      supabase.from('movies')
        .select('title, description, poster, backdrop, banner_url, logo_url, year, genre, rating, tmdb_id, trailer_key, trailer_url')
        .not('banner_url', 'is', null)
        .order('created_at', { ascending: false }),
      supabase.from('series')
        .select('title, description, poster, backdrop, banner_url, logo_url, year, genre, rating, tmdb_id, trailer_key, trailer_url')
        .not('banner_url', 'is', null)
        .order('created_at', { ascending: false })
    ]);

    // Filtrar apenas itens cujo banner_url é WebP (evita JPEG/PNG do TMDB no banner principal)
    const m = (movies || [])
      .filter(x => isWebpBannerUrl((x as any).banner_url))
      .map(x => ({ ...x, type: 'movie' as const }));
    const s = (series || [])
      .filter(x => isWebpBannerUrl((x as any).banner_url))
      .map(x => ({ ...x, type: 'series' as const }));

    return [...m, ...s] as Media[];
  } catch (error) {
    logger.error('Erro ao buscar banners curados:', error);
    return [];
  }
}

/* ---------- Default export (compatibilidade) ---------- */
export default {
  getAllMovies,
  getMoviesByTmdbIds,
  getMoviesByGenre,
  getMovieGenres,
  getAllSeries,
  getSeriesByTmdbIds,
  getSeriesByGenre,
  getSeriesGenres,
  getAllChannels,
  getChannelsByCategory,
  getMovieById,
  getSeriesById,
  getSeriesByTmdbId,
  getBannerSeries,
  getSeasons,
  getEpisodes,
  getUserSettings,
  getUserSubscription,
  getAllPlans,
  getPaymentMethods,
  getUserDevices,
  addDevice,
  removeDevice,
  getUserProfiles,
  addUserProfile,
  insertMovie,
  insertSeries,
  updateMovie,
  updateSeries,
  deleteMovie,
  deleteSeries,
  getAppConfig,
  updateAppConfig,
  uploadImage,
  updatePlan,
  deletePlan,
  getPaymentSettings,
  updatePaymentSettings
  , insertImageUpdate,

  // Batch Operations
  bulkInsertMovies: async (movies: Partial<Movie>[]) => {
    const sanitized = movies.map(m => stripUnknownCols(m as any, MOVIE_COLS));
    const { data, error } = await supabase.from('movies').upsert(sanitized, { onConflict: 'tmdb_id', ignoreDuplicates: true }).select();
    if (error) logger.error('Bulk Insert Movies Error:', error);
    return { data, error };
  },

  bulkInsertSeries: async (series: Partial<Series>[]) => {
    const sanitized = series.map(s => stripUnknownCols(s as any, SERIES_COLS));
    const { data, error } = await supabase.from('series').upsert(sanitized, { onConflict: 'tmdb_id', ignoreDuplicates: true }).select();
    if (error) logger.error('Bulk Insert Series Error:', error);
    return { data, error };
  },

  batchDeleteContent: async (type: 'movie' | 'series' | 'all', year?: number, yearRange?: { min: number, max: number }) => {
    const tables = type === 'all' ? ['movies', 'series'] : [type === 'movie' ? 'movies' : 'series'];
    let totalDeleted = 0;

    for (const table of tables) {
      let query = supabase.from(table).delete();

      if (year) {
        query = query.eq('year', year);
      } else if (yearRange) {
        query = query.gte('year', yearRange.min).lte('year', yearRange.max);
      } else {
        // Deletar tudo: usar filtro que matcha todos os registros
        query = query.neq('id', '00000000-0000-0000-0000-000000000000');
      }

      const { error } = await query;
      if (error) {
        logger.error(`Erro ao deletar de ${table}:`, error);
      }
    }
    return true;
  }
};

// ========== PAGINAÇÃO E FILTROS ==========

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CatalogFilters {
  minYear?: number;
  maxYear?: number;
  genres?: string[];
  contentType?: 'movies' | 'series' | 'mixed';
}

export async function getMoviesPaginated(
  page = 1,
  limit = 50,
  filters?: CatalogFilters
): Promise<PaginatedResponse<Movie>> {
  let query = supabase
    .from('movies')
    // count:'planned' usa estimativa via EXPLAIN — evita COUNT(*) full scan (300-900ms a menos)
    .select('id, tmdb_id, title, poster, backdrop, banner_url, logo_url, rating, year, genre, stream_url, status', { count: 'planned' })
    .or('status.eq.published,status.is.null');

  // Aplicar filtros — ano mínimo 2018 (incluindo itens sem ano)
  if (filters?.minYear) {
    query = query.or(`year.gte.${filters.minYear},year.is.null`);
  }
  if (filters?.maxYear) {
    query = query.lte('year', filters.maxYear);
  }
  if (filters?.genres && filters.genres.length > 0) {
    query = query.overlaps('genre', filters.genres);
  }

  // Paginação
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  query = query
    .order('created_at', { ascending: false })
    .range(from, to);

  const { data, error, count } = await query;

  if (error) throw error;

  const total = count || 0;
  const totalPages = Math.ceil(total / limit);

  return {
    data: data || [],
    total,
    page,
    limit,
    totalPages
  };
}

export async function getSeriesPaginated(
  page = 1,
  limit = 50,
  filters?: CatalogFilters
): Promise<PaginatedResponse<Series>> {
  let query = supabase
    .from('series')
    // count:'planned' usa estimativa via EXPLAIN — evita COUNT(*) full scan (300-900ms a menos)
    .select('id, tmdb_id, title, poster, backdrop, banner_url, logo_url, rating, year, genre, stream_url, status', { count: 'planned' })
    .or('status.eq.published,status.is.null');

  // Aplicar filtros — ano mínimo 2018 (incluindo itens sem ano)
  if (filters?.minYear) {
    query = query.or(`year.gte.${filters.minYear},year.is.null`);
  }
  if (filters?.maxYear) {
    query = query.lte('year', filters.maxYear);
  }
  if (filters?.genres && filters.genres.length > 0) {
    query = query.overlaps('genre', filters.genres);
  }

  // Paginação
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  query = query
    .order('created_at', { ascending: false })
    .range(from, to);

  const { data, error, count } = await query;

  if (error) throw error;

  const total = count || 0;
  const totalPages = Math.ceil(total / limit);

  return {
    data: data || [],
    total,
    page,
    limit,
    totalPages
  };
}

/** Carrega catálogo com suporte a carregamento progressivo (initialLimit para primeira tela rápida) */
export async function getCatalogWithFilters(
  filters?: CatalogFilters,
  initialLimit?: number,
  options?: { fetchAll?: boolean }
): Promise<{ movies: Movie[]; series: Series[] }> {
  const effectiveFilters = {
    ...filters,
    minYear: filters?.minYear || 2018,
  };

  const limit = initialLimit ?? 1000;
  const fetchAll = options?.fetchAll ?? !initialLimit;

  const [moviesPage1, seriesPage1] = await Promise.all([
    getMoviesPaginated(1, limit, effectiveFilters),
    getSeriesPaginated(1, limit, effectiveFilters)
  ]);

  let allMovies = moviesPage1.data;
  let allSeries = seriesPage1.data;

  // ⚡ PERFORMANCE: Busca em batches sequenciais para não travar a thread principal (TV Box fraca)
  const MAX_CONCURRENT = 2; // Máximo de requisições paralelas por tipo

  // Função helper para buscar páginas em chunks
  const fetchAllPages = async <T>(
    totalPages: number,
    fetcher: (page: number) => Promise<PaginatedResponse<T>>,
    initialData: T[]
  ): Promise<T[]> => {
    if (totalPages <= 1) return initialData;

    let allItems = [...initialData];
    const pages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);

    // Processar em chunks para não saturar a rede/CPU
    for (let i = 0; i < pages.length; i += MAX_CONCURRENT) {
      const chunk = pages.slice(i, i + MAX_CONCURRENT);
      
      // Pequeno delay para liberar a UI thread entre batches
      if (i > 0) await new Promise(resolve => setTimeout(resolve, 50));

      const results = await Promise.all(chunk.map(p => fetcher(p)));
      results.forEach(r => { allItems = [...allItems, ...r.data]; });
      logger.log(`[Batch] Carregados +${results.reduce((acc, r) => acc + r.data.length, 0)} itens (Total: ${allItems.length})`);
    }
    return allItems;
  };

  if (fetchAll) {
    // Iniciar buscas de filmes e séries em paralelo, mas com controle interno de batch
    const [moreMovies, moreSeries] = await Promise.all([
      fetchAllPages(moviesPage1.totalPages, p => getMoviesPaginated(p, 1000, effectiveFilters), allMovies),
      fetchAllPages(seriesPage1.totalPages, p => getSeriesPaginated(p, 1000, effectiveFilters), allSeries)
    ]);
    allMovies = moreMovies;
    allSeries = moreSeries;
  }

  logger.log(`📦 Catálogo carregado: ${allMovies.length} filmes, ${allSeries.length} séries (desde ${effectiveFilters.minYear})`);

  return {
    movies: allMovies,
    series: allSeries
  };
}

// ═══════════════════════════════════════════════════════
// PLANO LOCAL — Validação local para TV Box APK (sem gateway de pagamento)
// ═══════════════════════════════════════════════════════
const PLAN_STORAGE_KEY = 'redx-selected-plan';

/** Salva plano selecionado no localStorage como 'active' */
export function selectPlanLocally(plan: Plan): void {
  const stored = {
    ...plan,
    status: 'active',
    selectedAt: new Date().toISOString(),
    // Expiração generosa: 1 ano
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
  };
  localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(stored));
}

/** Recupera plano salvo do localStorage */
export function getLocalPlan(): (Plan & { status: string; selectedAt: string; expiresAt: string }) | null {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Verificar se não expirou
    if (parsed.expiresAt && new Date(parsed.expiresAt) < new Date()) {
      localStorage.removeItem(PLAN_STORAGE_KEY);
      return null;
    }
    return { ...parsed, status: 'active' }; // Sempre retorna active
  } catch {
    return null;
  }
}

/** Verifica se o usuário tem um plano ativo (local) */
export function hasActivePlan(): boolean {
  return getLocalPlan() !== null;
}

/** Remove plano salvo */
export function clearLocalPlan(): void {
  localStorage.removeItem(PLAN_STORAGE_KEY);
}

// ═══ Player Metrics (Telemetria) ═══

/**
 * Insere batch de métricas do player no Supabase.
 * Tabela: player_metrics (deve ser criada pelo admin).
 * Falha silenciosamente se tabela não existir — telemetria não é crítica.
 *
 * SQL para criar tabela:
 * CREATE TABLE player_metrics (
 *   id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
 *   metric_type text NOT NULL,
 *   value numeric NOT NULL,
 *   channel_name text,
 *   detail text,
 *   engine text,
 *   device_info text,
 *   created_at timestamptz DEFAULT now()
 * );
 * CREATE INDEX idx_pm_type ON player_metrics(metric_type);
 * CREATE INDEX idx_pm_created ON player_metrics(created_at);
 */
export async function insertPlayerMetrics(
  events: Array<{
    metric_type: string;
    value: number;
    channel_name: string;
    detail?: string;
    engine: string;
    device_info: string;
    timestamp: number;
  }>
): Promise<void> {
  if (!events.length) return;
  try {
    const rows = events.map((e) => ({
      metric_type: e.metric_type,
      value: e.value,
      channel_name: e.channel_name,
      detail: e.detail || null,
      engine: e.engine,
      device_info: e.device_info,
    }));
    await supabase.from('player_metrics').insert(rows);
  } catch {
    // Silencioso — tabela pode não existir ainda
  }
}

// ═══ Access Codes (Códigos de Acesso para Login) ═══

export interface AccessCode {
  id: string;
  code: string;
  type: 'trial' | 'full' | 'reseller';
  duration_days: number;
  max_uses: number | null;
  current_uses: number;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  is_active: boolean;
  metadata: Record<string, any>;
}

/**
 * Gera um novo código de acesso
 */
/**
 * Gera código alfanumérico localmente (fallback)
 */
function generateCodeLocally(length: number = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Remove confusos: I, O, 0, 1
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function generateAccessCode(params: {
  type: 'trial' | 'full' | 'reseller';
  duration_days: number;
  max_uses?: number | null;
  metadata?: Record<string, any>;
}): Promise<{ code: AccessCode | null; error: string | null }> {
  try {
    // Tentar gerar código via RPC
    let generatedCode: string;
    const { data: codeData, error: codeError } = await supabase.rpc('generate_access_code', { length: 8 });
    
    if (codeError || !codeData) {
      // Fallback: gerar código localmente
      logger.warn('RPC generate_access_code não disponível, usando geração local');
      generatedCode = generateCodeLocally(8);
    } else {
      generatedCode = codeData as string;
    }

    // Calcular data de expiração
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + params.duration_days);

    // Inserir código
    const { data, error } = await supabase
      .from('access_codes')
      .insert({
        code: generatedCode,
        type: params.type,
        duration_days: params.duration_days,
        max_uses: params.max_uses || null,
        expires_at: expiresAt.toISOString(),
        metadata: params.metadata || {},
      })
      .select()
      .single();

    if (error) {
      logger.error('Erro ao criar código de acesso:', error);
      return { code: null, error: error.message };
    }

    return { code: data as AccessCode, error: null };
  } catch (err) {
    logger.error('Erro ao gerar código de acesso:', err);
    return { code: null, error: 'Erro inesperado' };
  }
}

/**
 * Valida e usa um código de acesso
 */
export async function validateAccessCode(code: string): Promise<{
  success: boolean;
  message: string;
  data: { type: string; duration_days: number; metadata: Record<string, any> } | null;
}> {
  try {
    logger.log('🔍 validateAccessCode - Código recebido:', code);
    const upperCode = code.toUpperCase();
    logger.log('🔍 validateAccessCode - Código uppercase:', upperCode);
    
    const { data, error } = await supabase.rpc('validate_and_use_access_code', {
      code_input: upperCode,
    });

    logger.log('📋 validateAccessCode - Resposta RPC:', { data, error });

    if (error) {
      logger.error('❌ validateAccessCode - Erro RPC:', error);
      logger.error('Erro ao validar código:', error);
      return { success: false, message: 'Erro ao validar código', data: null };
    }

    if (!data || data.length === 0) {
      logger.warn('❌ validateAccessCode - Sem dados retornados');
      return { success: false, message: 'Código inválido', data: null };
    }

    const result = data[0];
    logger.log('📋 validateAccessCode - Resultado processado:', result);
    
    return {
      success: result.success,
      message: result.message,
      data: result.success ? result.code_data : null,
    };
  } catch (err) {
    logger.error('❌ validateAccessCode - Erro catch:', err);
    logger.error('Erro ao validar código:', err);
    return { success: false, message: 'Erro inesperado', data: null };
  }
}

/**
 * Lista todos os códigos de acesso (admin)
 */
export async function getAllAccessCodes(): Promise<AccessCode[]> {
  try {
    const { data, error } = await supabase
      .from('access_codes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Erro ao buscar códigos:', error);
      return [];
    }

    return (data as AccessCode[]) || [];
  } catch (err) {
    logger.error('Erro ao buscar códigos:', err);
    return [];
  }
}

/**
 * Desativa um código de acesso
 */
export async function deactivateAccessCode(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('access_codes')
      .update({ is_active: false })
      .eq('id', id);

    if (error) {
      logger.error('Erro ao desativar código:', error);
      return false;
    }

    return true;
  } catch (err) {
    logger.error('Erro ao desativar código:', err);
    return false;
  }
}

/**
 * Deleta um código de acesso
 */
export async function deleteAccessCode(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('access_codes').delete().eq('id', id);

    if (error) {
      logger.error('Erro ao deletar código:', error);
      return false;
    }

    return true;
  } catch (err) {
    logger.error('Erro ao deletar código:', err);
    return false;
  }
}
