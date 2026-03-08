import { logger } from '../utils/logger';
/**
 * TMDB API — Rotação de chaves (API limitada)
 * Alterna entre tokens quando atinge rate limit (429).
 */

function readTokensFromEnv(): string[] {
  const single = (import.meta.env.VITE_TMDB_READ_TOKEN as string | undefined)?.trim();
  const pool = (import.meta.env.VITE_TMDB_READ_TOKENS as string | undefined)
    ?.split(',')
    .map((token) => token.trim())
    .filter(Boolean) || [];

  const tokens = [...pool, ...(single ? [single] : [])];
  return Array.from(new Set(tokens));
}

/** Tokens de leitura (Bearer) vindos exclusivamente do ambiente */
const READ_TOKENS: string[] = readTokensFromEnv();

// Persiste o índice em sessionStorage para que rate-limit em um token não seja
// esquecido após reload — o index é retomado de onde parou na mesma sessão
const TMDB_INDEX_KEY = 'redx_tmdb_token_index';

function loadSavedIndex(): number {
  try {
    const saved = sessionStorage.getItem(TMDB_INDEX_KEY);
    if (saved !== null) {
      const idx = parseInt(saved, 10);
      if (!isNaN(idx) && idx >= 0 && idx < READ_TOKENS.length) return idx;
    }
  } catch { /* ignore */ }
  return 0;
}

let currentIndex = loadSavedIndex();

/** Retorna o token atual (round-robin para distribuir carga) */
export function getCurrentToken(): string {
  if (READ_TOKENS.length === 0) {
    throw new Error('TMDB: Nenhum token configurado. Defina VITE_TMDB_READ_TOKEN no .env');
  }
  return READ_TOKENS[currentIndex];
}

/** Avança para o próximo token (chamado em 429) */
export function nextToken(): void {
  currentIndex = (currentIndex + 1) % READ_TOKENS.length;
  try { sessionStorage.setItem(TMDB_INDEX_KEY, String(currentIndex)); } catch { /* ignore */ }
  logger.warn(`[TMDB] Rate limit — alternando para token ${currentIndex + 1}/${READ_TOKENS.length}`);
}

/** Headers para fetch TMDB com o token atual */
export function getFetchOptions(): { method: string; headers: Record<string, string> } {
  return {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${getCurrentToken()}`,
    },
  };
}

/** Quantidade de tokens disponíveis */
export function getTokenCount(): number {
  return READ_TOKENS.length;
}

/** Token exclusivo para a Home (banners) — evita consumir o pool do resto do app */
const HOME_TOKEN = (import.meta.env.VITE_TMDB_READ_TOKEN_HOME as string | undefined)?.trim() || '';

/** Headers para fetch TMDB usando APENAS o token da Home */
export function getFetchOptionsForHome(): { method: string; headers: Record<string, string> } | null {
  if (!HOME_TOKEN) return null;
  return {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${HOME_TOKEN}`,
    },
  };
}

/** Indica se há token dedicado para a Home */
export function hasHomeToken(): boolean {
  return HOME_TOKEN.length > 0;
}
