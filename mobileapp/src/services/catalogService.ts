
import { supabase } from './supabaseService';
import { logger } from '../utils/logger';

export interface CatalogSettings {
    id: number;
    min_year: number;
    max_year: number;
    selected_genres: string[];
    content_type: 'movies' | 'series' | 'mixed';
    updated_at?: string;
}

// Cache em memória — evita round-trip ao Supabase a cada acesso (settings mudam raramente)
const SETTINGS_CACHE_TTL = 10 * 60 * 1000; // 10 minutos
let settingsCache: { data: CatalogSettings; ts: number } | null = null;

export const getCatalogSettings = async (): Promise<CatalogSettings | null> => {
    if (settingsCache && Date.now() - settingsCache.ts < SETTINGS_CACHE_TTL) {
        return settingsCache.data;
    }
    const { data, error } = await supabase
        .from('catalog_settings')
        .select('*')
        .single();

    if (error) {
        logger.error('Error fetching catalog settings:', error);
        return null;
    }
    if (data) settingsCache = { data, ts: Date.now() };
    return data;
};

export const updateCatalogSettings = async (settings: Partial<CatalogSettings>) => {
    const { data, error } = await supabase
        .from('catalog_settings')
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq('id', 1)
        .select()
        .single();

    if (error) {
        logger.error('Error updating catalog settings:', error);
        throw error;
    }
    settingsCache = null; // invalida cache após update
    return data;
};
