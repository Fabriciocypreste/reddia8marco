import { Channel } from '../types';
import { getAllChannels } from './supabaseService';
import { logger } from '../utils/logger';

const STORAGE_KEY = 'redx-channels-cache-v5';
const IDB_NAME = 'redx-channels-db';
const IDB_STORE = 'channels';
const STORAGE_TTL_MS = 2 * 60 * 60 * 1000; // 2 horas (aumentado para reduzir fetches)
const BG_REFRESH_MIN_INTERVAL_MS = 60 * 1000; // Evita spam de refresh em segundo plano

let cachedChannels: Channel[] = [];
let idbAvailable: boolean | null = null;
let inFlightLoad: Promise<Channel[]> | null = null;
let inFlightBackgroundRefresh: Promise<void> | null = null;
let lastBackgroundRefreshAt = 0;

function normalizeChannel(c: any): Channel {
    const name = c.name || c.nome || '';
    const logo = c.logo || c.logo_url || c.thumbnail || '';
    const category = c.category || c.genero || c.grupo || 'Geral';
    const streamUrl = c.stream_url || c.url || c.link || '';
    
    // Log apenas se não tiver logo
    if (!logo && name) {
        logger.warn(`[normalizeChannel] Canal "${name}" sem logo`);
    }
    
    if (!name && !streamUrl) {
        logger.warn('[normalizeChannel] Canal sem nome e sem URL:', JSON.stringify(c).substring(0, 200));
    }
    
    return {
        id: c.id,
        name,
        logo,
        category,
        stream_url: streamUrl,
        number: c.number || c.numero,
        is_premium: c.is_premium,
    };
}

function sortChannels(channels: Channel[]): Channel[] {
    return [...channels].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
}

function channelsAreEquivalent(a: Channel[], b: Channel[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        const left = a[i];
        const right = b[i];
        if (!left || !right) return false;
        if (
            left.id !== right.id ||
            left.name !== right.name ||
            left.stream_url !== right.stream_url ||
            left.category !== right.category ||
            left.logo !== right.logo
        ) {
            return false;
        }
    }
    return true;
}

async function fetchRemoteChannels(): Promise<Channel[]> {
    logger.log('[ChannelsService] Iniciando fetch de canais do Supabase...');
    const data = await getAllChannels();
    
    if (!data || data.length === 0) {
        logger.error('[ChannelsService] Nenhum canal retornado do Supabase!');
        return [];
    }
    
    logger.log(`[ChannelsService] ${data.length} canais recebidos do Supabase`);
    
    const all = (data || [])
        .map((c: any) => normalizeChannel(c))
        .filter((c: Channel) => String(c.id) !== '112');
    
    const withLogos = all.filter(c => c.logo).length;
    const withoutLogos = all.length - withLogos;
    
    logger.log(`[ChannelsService] Canais processados: ${all.length} total, ${withLogos} com logo, ${withoutLogos} sem logo`);
    
    return sortChannels(all);
}

function maybeRefreshInBackground(onFresh?: (channels: Channel[]) => void): void {
    if (inFlightBackgroundRefresh) return;
    const now = Date.now();
    if (now - lastBackgroundRefreshAt < BG_REFRESH_MIN_INTERVAL_MS) return;

    lastBackgroundRefreshAt = now;
    inFlightBackgroundRefresh = fetchRemoteChannels()
        .then((fresh) => {
            if (!fresh.length) return;
            if (channelsAreEquivalent(fresh, cachedChannels)) return;
            cachedChannels = fresh;
            saveToCache(fresh);
            onFresh?.(fresh);
        })
        .catch(() => { })
        .finally(() => {
            inFlightBackgroundRefresh = null;
        });
}

/* ─── IndexedDB (fallback para localStorage quando > 5MB) ─── */
function openIDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function loadFromIDB(): Promise<Channel[] | null> {
    try {
        const db = await openIDB();
        return new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const store = tx.objectStore(IDB_STORE);
            const req = store.get('data');
            req.onsuccess = () => {
                const result = req.result as { channels: Channel[]; ts: number } | undefined;
                if (!result?.channels?.length || !result?.ts) { resolve(null); return; }
                if (Date.now() - result.ts > STORAGE_TTL_MS) { resolve(null); return; }
                resolve(result.channels);
            };
            req.onerror = () => resolve(null);
        });
    } catch {
        return null;
    }
}

async function saveToIDB(channels: Channel[]): Promise<void> {
    try {
        const db = await openIDB();
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put({ channels, ts: Date.now() }, 'data');
    } catch {
        // IndexedDB indisponível
    }
}

function checkIDBAvailable(): boolean {
    if (idbAvailable !== null) return idbAvailable;
    try {
        idbAvailable = typeof indexedDB !== 'undefined';
    } catch {
        idbAvailable = false;
    }
    return idbAvailable;
}

/* ─── localStorage (fallback síncrono) ─── */
function loadFromLocalStorage(): Channel[] | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { channels: Channel[]; ts: number };
        if (!parsed.channels?.length || !parsed.ts) return null;
        if (Date.now() - parsed.ts > STORAGE_TTL_MS) return null;
        return parsed.channels;
    } catch {
        return null;
    }
}

function saveToLocalStorage(channels: Channel[]): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ channels, ts: Date.now() }));
    } catch {
        // localStorage cheio ou indisponível — tentar IndexedDB
        if (checkIDBAvailable()) saveToIDB(channels);
    }
}

/** Salva em ambos os storages para máxima disponibilidade */
function saveToCache(channels: Channel[]): void {
    saveToLocalStorage(channels);
    if (checkIDBAvailable()) saveToIDB(channels);
}

/** Retorna canais do cache de forma síncrona (para hidratação inicial). Prioriza memória, depois localStorage. */
export function getCachedChannelsSync(): Channel[] {
    if (cachedChannels.length > 0) return cachedChannels;
    const fromStorage = loadFromLocalStorage();
    if (fromStorage?.length) {
        cachedChannels = fromStorage;
        return fromStorage;
    }
    return [];
}

/** Carrega canais do IndexedDB (async) — usado quando localStorage não tem dados */
async function loadFromAnyCache(): Promise<Channel[] | null> {
    // 1. Memória
    if (cachedChannels.length > 0) return cachedChannels;
    // 2. localStorage (síncrono)
    const fromLS = loadFromLocalStorage();
    if (fromLS?.length) return fromLS;
    // 3. IndexedDB (assíncrono)
    if (checkIDBAvailable()) {
        const fromIDB = await loadFromIDB();
        if (fromIDB?.length) return fromIDB;
    }
    return null;
}

export const channelsService = {
    loadChannels: async (onFresh?: (channels: Channel[]) => void): Promise<Channel[]> => {
        // 1. Memória (instantâneo)
        if (cachedChannels.length > 0) {
            onFresh?.(cachedChannels);
            maybeRefreshInBackground(onFresh);
            return cachedChannels;
        }

        // 2. Cache persistente (localStorage ou IndexedDB)
        const fromCache = await loadFromAnyCache();
        if (fromCache?.length) {
            cachedChannels = sortChannels(fromCache);
            onFresh?.(fromCache);
            maybeRefreshInBackground(onFresh);
            return cachedChannels;
        }

        // 3. Fetch do Supabase (primeira vez)
        if (inFlightLoad) {
            const pending = await inFlightLoad;
            onFresh?.(pending);
            return pending;
        }

        try {
            logger.log('[ChannelsService] Nenhum cache disponível, buscando do Supabase...');
            inFlightLoad = fetchRemoteChannels();
            const allChannels = await inFlightLoad;

            if (allChannels.length === 0) {
                logger.error('[ChannelsService] CRÍTICO: fetchRemoteChannels retornou array vazio!');
            }

            cachedChannels = allChannels;
            saveToCache(allChannels);
            onFresh?.(allChannels);
            return allChannels;
        } catch {
            return cachedChannels;
        }
    },

    getCategories: async (): Promise<string[]> => {
        const channels = await channelsService.loadChannels();
        return Array.from(new Set(channels.map((c) => c.category))).sort();
    },

    getChannelsByCategory: async (category: string): Promise<Channel[]> => {
        const channels = await channelsService.loadChannels();
        return channels.filter((c) => c.category === category);
    },

    searchChannels: async (query: string): Promise<Channel[]> => {
        const channels = await channelsService.loadChannels();
        const lowerQuery = query.toLowerCase();
        return channels.filter((c) => c.name.toLowerCase().includes(lowerQuery));
    },

    forceRefresh: async (onFresh?: (channels: Channel[]) => void): Promise<Channel[]> => {
        try {
            logger.log('[ChannelsService] Forçando refresh de canais...');
            const allChannels = await fetchRemoteChannels();
            if (allChannels.length > 0) {
                cachedChannels = allChannels;
                saveToCache(allChannels);
                onFresh?.(allChannels);
            }
            return allChannels;
        } catch (error) {
            logger.error('[ChannelsService] Erro no forceRefresh:', error);
            return cachedChannels;
        }
    }
};
