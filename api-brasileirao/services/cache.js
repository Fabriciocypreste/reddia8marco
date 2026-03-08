/**
 * Sistema de Cache usando PostgreSQL (Supabase)
 * Evita scraping repetido e melhora performance
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * Obtém dados do cache
 */
export async function getCache(key) {
  try {
    const { data, error } = await supabase
      .from('api_cache')
      .select('data, expires_at')
      .eq('cache_key', key)
      .single();

    if (error || !data) return null;

    // Verificar se expirou
    const now = new Date();
    const expiresAt = new Date(data.expires_at);

    if (now > expiresAt) {
      // Cache expirado, deletar
      await deleteCache(key);
      return null;
    }

    console.log(`✅ Cache HIT: ${key}`);
    return data.data;

  } catch (error) {
    console.error(`❌ Erro ao ler cache ${key}:`, error.message);
    return null;
  }
}

/**
 * Salva dados no cache
 */
export async function setCache(key, data, ttlMinutes = 60) {
  try {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

    const { error } = await supabase
      .from('api_cache')
      .upsert({
        cache_key: key,
        data: data,
        expires_at: expiresAt.toISOString(),
        updated_at: now.toISOString()
      }, {
        onConflict: 'cache_key'
      });

    if (error) throw error;

    console.log(`✅ Cache SET: ${key} (TTL: ${ttlMinutes}min)`);
    return true;

  } catch (error) {
    console.error(`❌ Erro ao salvar cache ${key}:`, error.message);
    return false;
  }
}

/**
 * Deleta cache específico
 */
export async function deleteCache(key) {
  try {
    await supabase
      .from('api_cache')
      .delete()
      .eq('cache_key', key);

    console.log(`🗑️ Cache DELETED: ${key}`);
    return true;

  } catch (error) {
    console.error(`❌ Erro ao deletar cache ${key}:`, error.message);
    return false;
  }
}

/**
 * Limpa cache expirado
 */
export async function cleanExpiredCache() {
  try {
    const now = new Date().toISOString();

    const { error } = await supabase
      .from('api_cache')
      .delete()
      .lt('expires_at', now);

    if (error) throw error;

    console.log('🧹 Cache expirado limpo');
    return true;

  } catch (error) {
    console.error('❌ Erro ao limpar cache:', error.message);
    return false;
  }
}

/**
 * Wrapper para cache com fallback
 */
export async function withCache(key, ttlMinutes, fetchFunction) {
  // Tentar obter do cache
  const cached = await getCache(key);
  if (cached) return cached;

  // Cache miss, executar função
  console.log(`⚠️ Cache MISS: ${key} - Executando fetch...`);
  const data = await fetchFunction();

  // Salvar no cache
  if (data) {
    await setCache(key, data, ttlMinutes);
  }

  return data;
}
